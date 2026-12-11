import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import express from 'express';
import type { NextFunction, Request, Response, Router } from 'express';
import type {
  AuthUser,
  PasswordResetRequestItem,
  UserPermissions,
  UserRole,
} from '../src/types/auth.ts';
import { ADMIN_PERMISSIONS, DEFAULT_STAFF_PERMISSIONS } from '../src/types/auth.ts';
import { db, runInTransaction } from './db.ts';

const BCRYPT_ROUNDS = 12;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('F_Solution_Timing_Guard_2026!', 10);
const SESSION_COOKIE_NAME = 'fsol_sid';
const CSRF_COOKIE_NAME = 'fsol_csrf';
const SHORT_SESSION_MS = 12 * 60 * 60 * 1000; // 12 hours
const REMEMBER_SESSION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const RESET_CODE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
const MAX_LOGIN_ATTEMPTS = 5;
const MAX_RESET_ATTEMPTS = 5;

const CSRF_SIGNING_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface DbUserRow {
  id: string;
  full_name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  is_active: number;
  permissions_json: string;
  recovery_key_hash: string | null;
  created_at: string;
  updated_at: string;
}

interface DbSessionJoinRow extends DbUserRow {
  session_id: string;
  remember_me: number;
  expires_at: number;
}

interface DbRateLimitRow {
  attempt_key: string;
  count: number;
  first_attempt_at: number;
  locked_until: number;
}

interface DbResetJoinRow {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  status: PasswordResetRequestItem['status'];
  requested_at: number;
  expires_at: number | null;
}

function isHttpsRequest(req: Request): boolean {
  const proto = req.get('x-forwarded-proto');
  if (typeof proto === 'string') {
    return proto.split(',')[0].trim().toLowerCase() === 'https';
  }
  return req.secure;
}

function serializeCookie(
  name: string,
  value: string,
  options: {
    httpOnly: boolean;
    https: boolean;
    maxAgeSeconds?: number;
  }
): string {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/'];
  if (typeof options.maxAgeSeconds === 'number') {
    parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAgeSeconds))}`);
  }
  if (options.httpOnly) {
    parts.push('HttpOnly');
  }
  if (options.https) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

function setSessionCookie(
  req: Request,
  res: Response,
  rawToken: string,
  rememberMe: boolean
) {
  const https = isHttpsRequest(req);
  res.append(
    'Set-Cookie',
    serializeCookie(SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      https,
      maxAgeSeconds: rememberMe ? Math.floor(REMEMBER_SESSION_MS / 1000) : undefined,
    })
  );
}

function clearSessionCookie(req: Request, res: Response) {
  const https = isHttpsRequest(req);
  res.append(
    'Set-Cookie',
    serializeCookie(SESSION_COOKIE_NAME, '', {
      httpOnly: true,
      https,
      maxAgeSeconds: 0,
    })
  );
}

function signCsrfToken(nonce: string): string {
  const sig = crypto
    .createHmac('sha256', CSRF_SIGNING_SECRET)
    .update(nonce)
    .digest('hex');
  return `${nonce}.${sig}`;
}

function verifyCsrfTokenSignature(token: string): boolean {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;
  const nonce = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!nonce || !sig || nonce.length < 16 || sig.length !== 64) return false;
  const expected = crypto
    .createHmac('sha256', CSRF_SIGNING_SECRET)
    .update(nonce)
    .digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function ensureCsrfToken(req: Request, res: Response): string {
  const existing = typeof req.cookies?.[CSRF_COOKIE_NAME] === 'string'
    ? req.cookies[CSRF_COOKIE_NAME]
    : '';
  if (existing && verifyCsrfTokenSignature(existing)) {
    return existing;
  }
  const fresh = signCsrfToken(crypto.randomBytes(24).toString('hex'));
  res.append(
    'Set-Cookie',
    serializeCookie(CSRF_COOKIE_NAME, fresh, {
      httpOnly: false,
      https: isHttpsRequest(req),
      maxAgeSeconds: Math.floor(REMEMBER_SESSION_MS / 1000),
    })
  );
  return fresh;
}

export function verifyCsrf(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    next();
    return;
  }

  // Verify Origin / Referer host matches target host when provided
  const expectedHost = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const originHeader = req.get('origin') || req.get('referer');
  if (originHeader && expectedHost) {
    try {
      const originHost = new URL(originHeader).host.toLowerCase();
      if (originHost !== expectedHost) {
        res.status(403).json({ error: 'Cross-origin request blocked.' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
  }

  if (req.get('x-requested-with') !== 'XMLHttpRequest') {
    res.status(403).json({ error: 'Missing security request header.' });
    return;
  }

  const cookieToken =
    typeof req.cookies?.[CSRF_COOKIE_NAME] === 'string'
      ? req.cookies[CSRF_COOKIE_NAME]
      : '';
  const headerToken = req.get('x-csrf-token') || '';

  if (
    !cookieToken ||
    !headerToken ||
    cookieToken.length !== headerToken.length ||
    !verifyCsrfTokenSignature(cookieToken)
  ) {
    res.status(403).json({ error: 'Invalid or expired security token. Please refresh the page.' });
    return;
  }

  const a = Buffer.from(cookieToken, 'utf8');
  const b = Buffer.from(headerToken, 'utf8');
  if (!crypto.timingSafeEqual(a, b)) {
    res.status(403).json({ error: 'Security token mismatch. Please refresh the page.' });
    return;
  }

  next();
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function normalizeEmail(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

function isValidEmail(email: string): boolean {
  return email.length > 3 && email.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function sanitizePermissions(raw: unknown, role: UserRole): UserPermissions {
  if (role === 'ADMIN') {
    return { ...ADMIN_PERMISSIONS };
  }
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    viewDashboard:
      typeof obj.viewDashboard === 'boolean'
        ? obj.viewDashboard
        : DEFAULT_STAFF_PERMISSIONS.viewDashboard,
    createInvoice:
      typeof obj.createInvoice === 'boolean'
        ? obj.createInvoice
        : DEFAULT_STAFF_PERMISSIONS.createInvoice,
    createRepair:
      typeof obj.createRepair === 'boolean'
        ? obj.createRepair
        : DEFAULT_STAFF_PERMISSIONS.createRepair,
    viewInvoices:
      typeof obj.viewInvoices === 'boolean'
        ? obj.viewInvoices
        : DEFAULT_STAFF_PERMISSIONS.viewInvoices,
    viewRepairs:
      typeof obj.viewRepairs === 'boolean'
        ? obj.viewRepairs
        : DEFAULT_STAFF_PERMISSIONS.viewRepairs,
    exportPdfShare:
      typeof obj.exportPdfShare === 'boolean'
        ? obj.exportPdfShare
        : DEFAULT_STAFF_PERMISSIONS.exportPdfShare,
    deleteRecords:
      typeof obj.deleteRecords === 'boolean'
        ? obj.deleteRecords
        : DEFAULT_STAFF_PERMISSIONS.deleteRecords,
  };
}

function rowToAuthUser(row: DbUserRow): AuthUser {
  let parsedPerms: unknown = {};
  try {
    parsedPerms = JSON.parse(row.permissions_json);
  } catch {
    parsedPerms = {};
  }
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    isActive: row.is_active === 1,
    permissions: sanitizePermissions(parsedPerms, row.role),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function generateReadableCode(length = 16): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(length);
  let raw = '';
  for (let i = 0; i < length; i += 1) {
    raw += alphabet[bytes[i] % alphabet.length];
  }
  return raw.match(/.{1,4}/g)?.join('-') ?? raw;
}

function normalizeCodeInput(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() : '';
}

function getClientIp(req: Request): string {
  const forwarded = req.get('x-forwarded-for');
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function checkRateLimit(key: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const row = db
    .prepare('SELECT attempt_key, count, first_attempt_at, locked_until FROM login_attempts WHERE attempt_key = ?')
    .get(key) as DbRateLimitRow | undefined;

  if (!row) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (row.locked_until > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((row.locked_until - now) / 1000)),
    };
  }

  if (now - row.first_attempt_at > RATE_WINDOW_MS) {
    db.prepare('DELETE FROM login_attempts WHERE attempt_key = ?').run(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

function recordFailedAttempt(key: string, maxAttempts: number): { locked: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const row = db
    .prepare('SELECT attempt_key, count, first_attempt_at, locked_until FROM login_attempts WHERE attempt_key = ?')
    .get(key) as DbRateLimitRow | undefined;

  if (!row || now - row.first_attempt_at > RATE_WINDOW_MS) {
    db.prepare(
      'INSERT OR REPLACE INTO login_attempts (attempt_key, count, first_attempt_at, locked_until) VALUES (?, ?, ?, ?)'
    ).run(key, 1, now, 0);
    return { locked: false, retryAfterSeconds: 0 };
  }

  const nextCount = row.count + 1;
  const lockedUntil = nextCount >= maxAttempts ? now + LOCKOUT_MS : 0;
  db.prepare(
    'UPDATE login_attempts SET count = ?, locked_until = ? WHERE attempt_key = ?'
  ).run(nextCount, lockedUntil, key);

  return {
    locked: lockedUntil > now,
    retryAfterSeconds: lockedUntil > now ? Math.ceil(LOCKOUT_MS / 1000) : 0,
  };
}

function clearAttempts(key: string) {
  db.prepare('DELETE FROM login_attempts WHERE attempt_key = ?').run(key);
}

export function getAuthUserFromLocals(res: Response): AuthUser | null {
  return (res.locals.authUser as AuthUser | undefined) ?? null;
}

export function attachSession(req: Request, res: Response, next: NextFunction) {
  const rawSid =
    typeof req.cookies?.[SESSION_COOKIE_NAME] === 'string'
      ? req.cookies[SESSION_COOKIE_NAME]
      : '';

  if (!rawSid) {
    res.locals.authUser = null;
    next();
    return;
  }

  const tokenHash = hashSessionToken(rawSid);
  const now = Date.now();

  const row = db
    .prepare(
      `SELECT
         s.id AS session_id,
         s.remember_me,
         s.expires_at,
         u.id,
         u.full_name,
         u.email,
         u.password_hash,
         u.role,
         u.is_active,
         u.permissions_json,
         u.recovery_key_hash,
         u.created_at,
         u.updated_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as DbSessionJoinRow | undefined;

  if (!row) {
    res.locals.authUser = null;
    next();
    return;
  }

  if (row.expires_at <= now || row.is_active !== 1) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(row.session_id);
    clearSessionCookie(req, res);
    res.locals.authUser = null;
    next();
    return;
  }

  db.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?').run(now, row.session_id);
  res.locals.authUser = rowToAuthUser(row);
  res.locals.sessionId = row.session_id;
  next();
}

export function requireAuth(_req: Request, res: Response, next: NextFunction) {
  const user = getAuthUserFromLocals(res);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  next();
}

export function requireAdmin(_req: Request, res: Response, next: NextFunction) {
  const user = getAuthUserFromLocals(res);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (user.role !== 'ADMIN') {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  next();
}

export function requirePermission(permission: keyof UserPermissions) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const user = getAuthUserFromLocals(res);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (user.role === 'ADMIN' || user.permissions[permission]) {
      next();
      return;
    }
    res.status(403).json({ error: 'You do not have permission for this action.' });
  };
}

function getAdminCount(): number {
  const row = db
    .prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'ADMIN'")
    .get() as { cnt: number };
  return row.cnt;
}

export function createAuthRouter(): Router {
  const router = express.Router();

  // Check first-time setup & current session status + issue CSRF token
  router.get('/status', (req, res) => {
    const csrfToken = ensureCsrfToken(req, res);
    const needsSetup = getAdminCount() === 0;
    const user = getAuthUserFromLocals(res);
    res.json({
      needsSetup,
      authenticated: Boolean(user),
      user,
      csrfToken,
    });
  });

  // One-time initial Administrator account creation
  router.post('/setup', async (req, res) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (fullName.length < 2 || fullName.length > 100) {
      res.status(400).json({ error: 'Please enter a valid full name (2–100 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    if (getAdminCount() > 0) {
      res.status(403).json({ error: 'Administrator account already exists. Public setup is locked.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const rawRecoveryKey = generateReadableCode(16);
    const normalizedRecoveryKey = normalizeCodeInput(rawRecoveryKey);
    const recoveryKeyHash = await bcrypt.hash(normalizedRecoveryKey, BCRYPT_ROUNDS);

    const nowIso = new Date().toISOString();
    const userId = crypto.randomUUID();

    try {
      runInTransaction(() => {
        const countRow = db
          .prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'ADMIN'")
          .get() as { cnt: number };
        if (countRow.cnt > 0) {
          throw new Error('ADMIN_ALREADY_EXISTS');
        }

        const existingEmail = db
          .prepare('SELECT id FROM users WHERE email = ?')
          .get(email) as { id: string } | undefined;
        if (existingEmail) {
          throw new Error('EMAIL_EXISTS');
        }

        db.prepare(
          `INSERT INTO users (
            id, full_name, email, password_hash, role, is_active,
            permissions_json, recovery_key_hash, created_at, updated_at
          ) VALUES (?, ?, ?, ?, 'ADMIN', 1, ?, ?, ?, ?)`
        ).run(
          userId,
          fullName,
          email,
          passwordHash,
          JSON.stringify(ADMIN_PERMISSIONS),
          recoveryKeyHash,
          nowIso,
          nowIso
        );
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'ADMIN_ALREADY_EXISTS') {
        res.status(403).json({ error: 'Administrator account already exists.' });
        return;
      }
      if (msg === 'EMAIL_EXISTS') {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }
      res.status(500).json({ error: 'Could not complete administrator setup.' });
      return;
    }

    res.status(201).json({
      ok: true,
      email,
      recoveryKey: rawRecoveryKey,
    });
  });

  // Login with rate limiting, bcrypt comparison, and HTTP-only session cookie
  router.post('/login', async (req, res) => {
    if (getAdminCount() === 0) {
      res.status(403).json({ error: 'Initial administrator setup is required first.' });
      return;
    }

    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rememberMe = Boolean(req.body?.rememberMe);

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please enter your email address and password.' });
      return;
    }

    const rateKey = `login:${getClientIp(req)}|${email}`;
    const rate = checkRateLimit(rateKey);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many failed login attempts. Try again in ${Math.ceil(rate.retryAfterSeconds / 60)} minute(s).`,
        retryAfterSeconds: rate.retryAfterSeconds,
      });
      return;
    }

    const userRow = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as DbUserRow | undefined;

    const hashToCheck = userRow ? userRow.password_hash : DUMMY_PASSWORD_HASH;
    const passwordMatches = await bcrypt.compare(password, hashToCheck);

    if (!userRow || !passwordMatches) {
      const failed = recordFailedAttempt(rateKey, MAX_LOGIN_ATTEMPTS);
      if (failed.locked) {
        res.status(429).json({
          error: 'Too many failed login attempts. Account login is temporarily locked for 15 minutes.',
          retryAfterSeconds: failed.retryAfterSeconds,
        });
        return;
      }
      res.status(401).json({ error: 'Invalid email address or password.' });
      return;
    }

    if (userRow.is_active !== 1) {
      res.status(403).json({
        error: 'Your account has been deactivated by the administrator.',
      });
      return;
    }

    clearAttempts(rateKey);

    // Opportunistically clean expired sessions
    const now = Date.now();
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(rawToken);
    const sessionId = crypto.randomUUID();
    const ttlMs = rememberMe ? REMEMBER_SESSION_MS : SHORT_SESSION_MS;
    const expiresAt = now + ttlMs;
    const ua = String(req.get('user-agent') || '').slice(0, 240);

    db.prepare(
      `INSERT INTO sessions (id, token_hash, user_id, remember_me, expires_at, created_at, last_seen_at, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(sessionId, tokenHash, userRow.id, rememberMe ? 1 : 0, expiresAt, now, now, ua);

    setSessionCookie(req, res, rawToken, rememberMe);

    res.json({
      user: rowToAuthUser(userRow),
    });
  });

  // Logout & invalidate session server-side
  router.post('/logout', (req, res) => {
    const rawSid =
      typeof req.cookies?.[SESSION_COOKIE_NAME] === 'string'
        ? req.cookies[SESSION_COOKIE_NAME]
        : '';
    if (rawSid) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSessionToken(rawSid));
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Log a password reset request (non-enumerating)
  router.post('/forgot-password', (req, res) => {
    const email = normalizeEmail(req.body?.email);
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const rateKey = `forgot:${getClientIp(req)}`;
    const rate = checkRateLimit(rateKey);
    if (!rate.allowed) {
      res.status(429).json({
        error: 'Too many password reset requests. Please wait a few minutes before retrying.',
      });
      return;
    }
    recordFailedAttempt(rateKey, MAX_RESET_ATTEMPTS);

    const user = db
      .prepare('SELECT id, email, is_active FROM users WHERE email = ?')
      .get(email) as { id: string; email: string; is_active: number } | undefined;

    if (user && user.is_active === 1) {
      runInTransaction(() => {
        db.prepare(
          "UPDATE password_resets SET status = 'CANCELLED' WHERE user_id = ? AND status IN ('PENDING', 'CODE_ISSUED')"
        ).run(user.id);
        db.prepare(
          `INSERT INTO password_resets (id, user_id, email, status, code_hash, requested_at, expires_at)
           VALUES (?, ?, ?, 'PENDING', NULL, ?, NULL)`
        ).run(crypto.randomUUID(), user.id, user.email, Date.now());
      });
    }

    res.json({
      ok: true,
      message:
        'If an active account exists for that email, a reset request has been recorded. Staff can enter a reset code issued by the Admin, and Admins can reset using their Recovery Key.',
    });
  });

  // Complete password reset using either Admin Recovery Key or Admin-issued staff reset code
  router.post('/reset-password', async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const resetCodeRaw = normalizeCodeInput(req.body?.resetCode);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!resetCodeRaw || resetCodeRaw.length < 6) {
      res.status(400).json({ error: 'Please enter a valid reset code or admin recovery key.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const rateKey = `reset:${getClientIp(req)}|${email}`;
    const rate = checkRateLimit(rateKey);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many invalid reset attempts. Try again in ${Math.ceil(rate.retryAfterSeconds / 60)} minute(s).`,
      });
      return;
    }

    const userRow = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as DbUserRow | undefined;

    if (!userRow || userRow.is_active !== 1) {
      await bcrypt.compare(resetCodeRaw, DUMMY_PASSWORD_HASH);
      recordFailedAttempt(rateKey, MAX_RESET_ATTEMPTS);
      res.status(400).json({ error: 'Invalid or expired reset code.' });
      return;
    }

    let matchedViaRecoveryKey = false;
    let matchedResetId: string | null = null;

    if (userRow.role === 'ADMIN' && userRow.recovery_key_hash) {
      matchedViaRecoveryKey = await bcrypt.compare(resetCodeRaw, userRow.recovery_key_hash);
    }

    if (!matchedViaRecoveryKey) {
      const now = Date.now();
      const resetRow = db
        .prepare(
          `SELECT id, code_hash, expires_at
           FROM password_resets
           WHERE user_id = ? AND status = 'CODE_ISSUED' AND expires_at > ?
           ORDER BY requested_at DESC
           LIMIT 1`
        )
        .get(userRow.id, now) as { id: string; code_hash: string | null; expires_at: number } | undefined;

      if (resetRow && resetRow.code_hash) {
        const ok = await bcrypt.compare(resetCodeRaw, resetRow.code_hash);
        if (ok) {
          matchedResetId = resetRow.id;
        }
      }
    }

    if (!matchedViaRecoveryKey && !matchedResetId) {
      recordFailedAttempt(rateKey, MAX_RESET_ATTEMPTS);
      res.status(400).json({ error: 'Invalid or expired reset code.' });
      return;
    }

    clearAttempts(rateKey);
    const newPasswordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    const nowIso = new Date().toISOString();

    let nextRecoveryKey: string | undefined;
    let nextRecoveryHash = userRow.recovery_key_hash;
    if (matchedViaRecoveryKey) {
      nextRecoveryKey = generateReadableCode(16);
      nextRecoveryHash = await bcrypt.hash(normalizeCodeInput(nextRecoveryKey), BCRYPT_ROUNDS);
    }

    runInTransaction(() => {
      db.prepare(
        'UPDATE users SET password_hash = ?, recovery_key_hash = ?, updated_at = ? WHERE id = ?'
      ).run(newPasswordHash, nextRecoveryHash, nowIso, userRow.id);

      db.prepare(
        "UPDATE password_resets SET status = 'COMPLETED' WHERE user_id = ? AND status IN ('PENDING', 'CODE_ISSUED')"
      ).run(userRow.id);

      // Revoke all existing sessions for security
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userRow.id);
    });

    res.json({
      ok: true,
      newRecoveryKey: nextRecoveryKey,
    });
  });

  // Signed-in user changes their own password
  router.post('/change-own-password', requireAuth, async (req, res) => {
    const authUser = getAuthUserFromLocals(res)!;
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!currentPassword) {
      res.status(400).json({ error: 'Please enter your current password.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const row = db
      .prepare('SELECT password_hash FROM users WHERE id = ?')
      .get(authUser.id) as { password_hash: string } | undefined;

    if (!row || !(await bcrypt.compare(currentPassword, row.password_hash))) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const nextHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
      nextHash,
      new Date().toISOString(),
      authUser.id
    );

    res.json({ ok: true });
  });

  return router;
}

export function createAdminUsersRouter(): Router {
  const router = express.Router();
  router.use(requireAuth, requireAdmin);

  // List all users & active reset requests
  router.get('/users', (_req, res) => {
    const userRows = db
      .prepare('SELECT * FROM users ORDER BY CASE WHEN role = \'ADMIN\' THEN 0 ELSE 1 END, created_at ASC')
      .all() as unknown as DbUserRow[];

    const resetRows = db
      .prepare(
        `SELECT r.id, r.user_id, u.full_name, r.email, r.status, r.requested_at, r.expires_at
         FROM password_resets r
         JOIN users u ON u.id = r.user_id
         WHERE r.status IN ('PENDING', 'CODE_ISSUED')
         ORDER BY r.requested_at DESC`
      )
      .all() as unknown as DbResetJoinRow[];

    res.json({
      users: userRows.map(rowToAuthUser),
      resetRequests: resetRows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        fullName: r.full_name,
        email: r.email,
        status: r.status,
        requestedAt: new Date(r.requested_at).toISOString(),
        expiresAt: r.expires_at ? new Date(r.expires_at).toISOString() : null,
      })),
    });
  });

  // Add new staff user (never allows creating another ADMIN)
  router.post('/users', async (req, res) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';
    const permissions = sanitizePermissions(req.body?.permissions, 'STAFF');

    if (fullName.length < 2 || fullName.length > 100) {
      res.status(400).json({ error: 'Full name must be 2–100 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'A user with this email address already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const nowIso = new Date().toISOString();
    const id = crypto.randomUUID();

    db.prepare(
      `INSERT INTO users (
        id, full_name, email, password_hash, role, is_active,
        permissions_json, recovery_key_hash, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'STAFF', 1, ?, NULL, ?, ?)`
    ).run(id, fullName, email, passwordHash, JSON.stringify(permissions), nowIso, nowIso);

    const createdRow = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as DbUserRow;
    res.status(201).json({ user: rowToAuthUser(createdRow) });
  });

  // Update staff active status, full name, or permissions
  router.patch('/users/:id', (req, res) => {
    const authUser = getAuthUserFromLocals(res)!;
    const targetId = req.params.id;
    const targetRow = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(targetId) as unknown as DbUserRow | undefined;

    if (!targetRow) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    if (targetRow.role === 'ADMIN') {
      res.status(403).json({ error: 'Administrator role permissions and active status cannot be modified here.' });
      return;
    }

    if (targetId === authUser.id) {
      res.status(400).json({ error: 'You cannot deactivate your own account.' });
      return;
    }

    const nextFullName =
      typeof req.body?.fullName === 'string' && req.body.fullName.trim().length >= 2
        ? req.body.fullName.trim().slice(0, 100)
        : targetRow.full_name;
    const nextActive =
      typeof req.body?.isActive === 'boolean' ? req.body.isActive : targetRow.is_active === 1;
    const nextPermissions =
      req.body?.permissions !== undefined
        ? sanitizePermissions(req.body.permissions, 'STAFF')
        : rowToAuthUser(targetRow).permissions;
    const nowIso = new Date().toISOString();

    runInTransaction(() => {
      db.prepare(
        'UPDATE users SET full_name = ?, is_active = ?, permissions_json = ?, updated_at = ? WHERE id = ?'
      ).run(nextFullName, nextActive ? 1 : 0, JSON.stringify(nextPermissions), nowIso, targetId);

      if (!nextActive) {
        db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetId);
      }
    });

    const updatedRow = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(targetId) as unknown as DbUserRow;
    res.json({ user: rowToAuthUser(updatedRow) });
  });

  // Admin directly changes password for any user
  router.post('/users/:id/password', async (req, res) => {
    const targetId = req.params.id;
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const targetRow = db
      .prepare('SELECT id FROM users WHERE id = ?')
      .get(targetId) as { id: string } | undefined;
    if (!targetRow) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    const nowIso = new Date().toISOString();

    runInTransaction(() => {
      db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
        passwordHash,
        nowIso,
        targetId
      );
      db.prepare(
        "UPDATE password_resets SET status = 'COMPLETED' WHERE user_id = ? AND status IN ('PENDING', 'CODE_ISSUED')"
      ).run(targetId);
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetId);
    });

    res.json({ ok: true });
  });

  // Admin issues a one-time 15-minute reset code for a staff account
  router.post('/users/:id/reset-code', async (req, res) => {
    const targetId = req.params.id;
    const targetRow = db
      .prepare('SELECT id, email, role, is_active FROM users WHERE id = ?')
      .get(targetId) as
      | { id: string; email: string; role: UserRole; is_active: number }
      | undefined;

    if (!targetRow) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (targetRow.role === 'ADMIN') {
      res.status(400).json({ error: 'Administrators use their Recovery Key or direct password update.' });
      return;
    }

    const rawCode = generateReadableCode(8);
    const codeHash = await bcrypt.hash(normalizeCodeInput(rawCode), BCRYPT_ROUNDS);
    const now = Date.now();
    const expiresAt = now + RESET_CODE_TTL_MS;

    runInTransaction(() => {
      db.prepare(
        "UPDATE password_resets SET status = 'CANCELLED' WHERE user_id = ? AND status IN ('PENDING', 'CODE_ISSUED')"
      ).run(targetRow.id);
      db.prepare(
        `INSERT INTO password_resets (id, user_id, email, status, code_hash, requested_at, expires_at)
         VALUES (?, ?, ?, 'CODE_ISSUED', ?, ?, ?)`
      ).run(crypto.randomUUID(), targetRow.id, targetRow.email, codeHash, now, expiresAt);
    });

    res.json({
      ok: true,
      resetCode: rawCode,
      expiresAt: new Date(expiresAt).toISOString(),
    });
  });

  // Delete staff user (never deletes an ADMIN)
  router.delete('/users/:id', (req, res) => {
    const authUser = getAuthUserFromLocals(res)!;
    const targetId = req.params.id;
    if (targetId === authUser.id) {
      res.status(400).json({ error: 'You cannot delete your own account.' });
      return;
    }

    const targetRow = db
      .prepare('SELECT id, role FROM users WHERE id = ?')
      .get(targetId) as { id: string; role: UserRole } | undefined;

    if (!targetRow) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (targetRow.role === 'ADMIN') {
      res.status(403).json({ error: 'Administrator accounts cannot be deleted.' });
      return;
    }

    runInTransaction(() => {
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetId);
      db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(targetId);
      db.prepare('DELETE FROM users WHERE id = ?').run(targetId);
    });

    res.json({ ok: true });
  });

  return router;
}
