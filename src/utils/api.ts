import type {
  AuthStatusResponse,
  AuthUser,
  PasswordResetRequestItem,
  UserPermissions,
} from '../types/auth';
import type {
  BackupPayload,
  RepairBillDraft,
  RepairBillRecord,
  SalesInvoiceDraft,
  SalesInvoiceRecord,
  ShopSettings,
} from '../types/billing';

const REMEMBERED_EMAIL_KEY = 'fsolution_remembered_email';
const REMEMBER_ME_PREF_KEY = 'fsolution_remember_me_pref';

let memoryCsrfToken = '';
let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export function getRememberedEmail(): { email: string; rememberMe: boolean } {
  try {
    const email = localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
    const rememberMe = localStorage.getItem(REMEMBER_ME_PREF_KEY) === 'true';
    return { email, rememberMe };
  } catch {
    return { email: '', rememberMe: false };
  }
}

export function saveRememberedEmail(email: string, rememberMe: boolean): void {
  try {
    if (rememberMe && email.trim()) {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim().toLowerCase());
      localStorage.setItem(REMEMBER_ME_PREF_KEY, 'true');
    } else {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim().toLowerCase());
      localStorage.setItem(REMEMBER_ME_PREF_KEY, 'false');
    }
  } catch {
    // Ignore storage errors
  }
}

function readCsrfCookie(): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith('fsol_csrf='));
  return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : '';
}

async function ensureCsrfToken(): Promise<string> {
  const fromCookie = readCsrfCookie();
  if (fromCookie) {
    memoryCsrfToken = fromCookie;
    return fromCookie;
  }
  if (memoryCsrfToken) {
    return memoryCsrfToken;
  }
  const status = await fetchAuthStatus();
  return status.csrfToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    skipUnauthorizedHandler?: boolean;
  } = {},
  retriedCsrf = false
): Promise<T> {
  const method = options.method || 'GET';
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };

  if (method !== 'GET') {
    headers['Content-Type'] = 'application/json';
    headers['X-CSRF-Token'] = await ensureCsrfToken();
  }

  const res = await fetch(path, {
    method,
    headers,
    credentials: 'include',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (res.status === 403 && !retriedCsrf && typeof data.error === 'string' && data.error.toLowerCase().includes('security token')) {
    memoryCsrfToken = '';
    await fetchAuthStatus();
    return apiRequest<T>(path, options, true);
  }

  if (res.status === 401 && !options.skipUnauthorizedHandler && unauthorizedHandler) {
    unauthorizedHandler();
  }

  if (!res.ok) {
    const msg =
      typeof data.error === 'string' && data.error
        ? data.error
        : `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }

  return data as unknown as T;
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  const res = await fetch('/api/auth/status', {
    method: 'GET',
    credentials: 'include',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  });
  const data = (await res.json()) as AuthStatusResponse;
  if (data.csrfToken) {
    memoryCsrfToken = data.csrfToken;
  }
  return data;
}

export async function setupAdminAccount(payload: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; email: string; recoveryKey: string }> {
  return apiRequest('/api/auth/setup', {
    method: 'POST',
    body: payload,
    skipUnauthorizedHandler: true,
  });
}

export async function loginAccount(payload: {
  email: string;
  password: string;
  rememberMe: boolean;
}): Promise<{ user: AuthUser }> {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: payload,
    skipUnauthorizedHandler: true,
  });
}

export async function logoutAccount(): Promise<void> {
  await apiRequest('/api/auth/logout', {
    method: 'POST',
    body: {},
    skipUnauthorizedHandler: true,
  });
}

export async function requestPasswordReset(email: string): Promise<{ ok: boolean; message: string }> {
  return apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { email },
    skipUnauthorizedHandler: true,
  });
}

export async function completePasswordReset(payload: {
  email: string;
  resetCode: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; newRecoveryKey?: string }> {
  return apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: payload,
    skipUnauthorizedHandler: true,
  });
}

export async function changeOwnPassword(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: boolean }> {
  return apiRequest('/api/auth/change-own-password', {
    method: 'POST',
    body: payload,
  });
}

// Admin user management
export async function fetchAdminUsers(): Promise<{
  users: AuthUser[];
  resetRequests: PasswordResetRequestItem[];
}> {
  return apiRequest('/api/admin/users');
}

export async function createStaffUser(payload: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  permissions: UserPermissions;
}): Promise<{ user: AuthUser }> {
  return apiRequest('/api/admin/users', {
    method: 'POST',
    body: payload,
  });
}

export async function updateStaffUser(
  id: string,
  payload: {
    fullName?: string;
    isActive?: boolean;
    permissions?: UserPermissions;
  }
): Promise<{ user: AuthUser }> {
  return apiRequest(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export async function adminSetUserPassword(
  id: string,
  payload: { newPassword: string; confirmPassword: string }
): Promise<{ ok: boolean }> {
  return apiRequest(`/api/admin/users/${encodeURIComponent(id)}/password`, {
    method: 'POST',
    body: payload,
  });
}

export async function adminIssueResetCode(
  id: string
): Promise<{ ok: boolean; resetCode: string; expiresAt: string }> {
  return apiRequest(`/api/admin/users/${encodeURIComponent(id)}/reset-code`, {
    method: 'POST',
    body: {},
  });
}

export async function deleteStaffUser(id: string): Promise<{ ok: boolean }> {
  return apiRequest(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Shop data APIs
export async function fetchShopBootstrap(): Promise<{
  settings: ShopSettings;
  salesInvoices: SalesInvoiceRecord[];
  repairBills: RepairBillRecord[];
}> {
  return apiRequest('/api/bootstrap');
}

export async function createServerSalesInvoice(
  draft: SalesInvoiceDraft
): Promise<{ invoice: SalesInvoiceRecord }> {
  return apiRequest('/api/invoices', {
    method: 'POST',
    body: draft,
  });
}

export async function deleteServerSalesInvoice(
  id: string
): Promise<{ ok: boolean; salesInvoices: SalesInvoiceRecord[] }> {
  return apiRequest(`/api/invoices/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function createServerRepairBill(
  draft: RepairBillDraft
): Promise<{ repair: RepairBillRecord }> {
  return apiRequest('/api/repairs', {
    method: 'POST',
    body: draft,
  });
}

export async function deleteServerRepairBill(
  id: string
): Promise<{ ok: boolean; repairBills: RepairBillRecord[] }> {
  return apiRequest(`/api/repairs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function saveServerSettings(
  settings: ShopSettings
): Promise<{ settings: ShopSettings }> {
  return apiRequest('/api/settings', {
    method: 'PUT',
    body: settings,
  });
}

export async function exportServerBackup(): Promise<BackupPayload> {
  return apiRequest('/api/backup/export');
}

export async function restoreServerBackup(payload: unknown): Promise<{
  settings: ShopSettings;
  salesInvoices: SalesInvoiceRecord[];
  repairBills: RepairBillRecord[];
}> {
  return apiRequest('/api/backup/restore', {
    method: 'POST',
    body: payload,
  });
}

export async function migrateLocalDataToServer(payload: BackupPayload): Promise<{
  settings: ShopSettings;
  salesInvoices: SalesInvoiceRecord[];
  repairBills: RepairBillRecord[];
}> {
  return apiRequest('/api/migration/import-local', {
    method: 'POST',
    body: payload,
  });
}
