import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { AuthUser } from '../types/auth';
import {
  completePasswordReset,
  getRememberedEmail,
  loginAccount,
  requestPasswordReset,
  saveRememberedEmail,
  setupAdminAccount,
} from '../utils/api';

export type AuthScreenMode = 'setup' | 'login' | 'forgot';

interface AuthShellProps {
  children: React.ReactNode;
  onViewWebsite?: () => void;
}

function AuthShell({ children, onViewWebsite }: AuthShellProps) {
  const { isInstalled, install } = usePWAInstall();

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#050505] text-white overflow-x-hidden">
      {/* Ambient MARCO-inspired orange & blue gradient lighting */}
      <div className="ambient-glow pointer-events-none fixed -top-24 -left-32 h-[420px] w-[420px] rounded-full bg-[#FF8C00]/18 blur-[130px]" />
      <div className="ambient-glow pointer-events-none fixed -bottom-24 -right-32 h-[420px] w-[420px] rounded-full bg-[#00BFFF]/18 blur-[130px]" />

      {/* Top Navigation */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <div className="flex items-center gap-3">
          <img
            src="/logo-small.png"
            alt="F Solution"
            className="h-10 w-10 rounded-xl border border-white/10 bg-black object-contain shrink-0"
          />
          <div>
            <span className="brand-gradient-text block text-base font-extrabold tracking-tight leading-tight">
              F Solution
            </span>
            <span className="block text-[11px] font-medium text-[#A1A1AA] leading-tight">
              The Mobile Technician
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {!isInstalled && (
            <button
              type="button"
              onClick={() => void install()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#00BFFF]/40 bg-[#101116] px-3.5 py-2 text-xs font-semibold text-[#00BFFF] transition hover:border-[#00BFFF] hover:bg-[#00BFFF]/15 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Download App</span>
            </button>
          )}
          {onViewWebsite && (
            <button
              type="button"
              onClick={onViewWebsite}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#101116] px-3.5 py-2 text-xs font-semibold text-neutral-200 transition hover:border-white/35 hover:text-white whitespace-nowrap"
            >
              <Globe className="h-3.5 w-3.5 text-[#FF8C00] shrink-0" />
              <span>Website</span>
            </button>
          )}
        </div>
      </header>

      {/* Centered Authentication Card Container */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-6 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-md"
        >
          <div className="pointer-events-none absolute -inset-0.5 rounded-[28px] bg-gradient-to-br from-[#FF8C00]/30 via-white/5 to-[#00BFFF]/30 blur-sm" />
          <div className="relative rounded-3xl border border-white/15 bg-[#101116] p-6 shadow-2xl sm:p-8">
            {children}
          </div>
        </motion.div>
      </main>

      <footer className="relative z-10 py-4 text-center text-xs text-neutral-500">
        F Solution – The Mobile Technician · Protected Shop Workspace
      </footer>
    </div>
  );
}

interface CreateAdminViewProps {
  onSetupComplete: (createdEmail: string) => void;
  onViewWebsite?: () => void;
}

export function CreateAdminView({ onSetupComplete, onViewWebsite }: CreateAdminViewProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [recoveryKey, setRecoveryKey] = useState('');
  const [copiedKey, setCopiedKey] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await setupAdminAccount({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
      });
      saveRememberedEmail(res.email, true);
      setRecoveryKey(res.recoveryKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create administrator account.');
    } finally {
      setSubmitting(false);
    }
  };

  if (recoveryKey) {
    return (
      <AuthShell onViewWebsite={onViewWebsite}>
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
            Admin Account Created
          </h1>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Save this one-time <strong className="text-white">Admin Recovery Key</strong> safely. You will need it if you ever reset your password.
          </p>
        </div>

        <div className="mt-6 rounded-2xl border border-[#FF8C00]/35 bg-[#050505] p-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF8C00]">
            One-Time Recovery Key
          </p>
          <p className="mt-2 select-all font-mono text-lg font-bold tracking-widest text-white">
            {recoveryKey}
          </p>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(recoveryKey);
              setCopiedKey(true);
              window.setTimeout(() => setCopiedKey(false), 2000);
            }}
            className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#101116] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-[#00BFFF]"
          >
            {copiedKey ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-[#00BFFF]" />}
            <span>{copiedKey ? 'Copied!' : 'Copy Recovery Key'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSetupComplete(email.trim().toLowerCase())}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl brand-orange-gradient px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#FF8C00]/25 transition hover:brightness-110 active:scale-[0.98]"
        >
          Continue to Login
        </button>
      </AuthShell>
    );
  }

  return (
    <AuthShell onViewWebsite={onViewWebsite}>
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#FF8C00]/30 bg-[#FF8C00]/10 text-[#FF8C00]">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
          Create Admin Account
        </h1>
        <p className="mt-1.5 text-sm text-[#A1A1AA]">
          First-time setup for your F Solution shop. Public registration is disabled once configured.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {error && (
          <div role="alert" className="rounded-xl border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 px-4 py-3 text-xs font-medium text-[#FF99AB]">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="setup-fullName" className="block text-xs font-semibold text-neutral-300 mb-1.5">
            Full Name
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              id="setup-fullName"
              type="text"
              required
              autoComplete="name"
              placeholder="Shop Owner Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
            />
          </div>
        </div>

        <div>
          <label htmlFor="setup-email" className="block text-xs font-semibold text-neutral-300 mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              id="setup-email"
              type="email"
              required
              autoComplete="email"
              placeholder="admin@yourshop.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
            />
          </div>
        </div>

        <div>
          <label htmlFor="setup-password" className="block text-xs font-semibold text-neutral-300 mb-1.5">
            Password (minimum 8 characters)
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              id="setup-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] pl-10 pr-11 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-neutral-400 hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="setup-confirm" className="block text-xs font-semibold text-neutral-300 mb-1.5">
            Confirm Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              id="setup-confirm"
              type={showConfirm ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] pl-10 pr-11 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-neutral-400 hover:text-white"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl brand-orange-gradient px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#FF8C00]/25 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
        >
          {submitting ? 'Creating Admin Account...' : 'Create Admin Account'}
        </button>
      </form>
    </AuthShell>
  );
}

interface LoginViewProps {
  initialEmail?: string;
  onLoginSuccess: (user: AuthUser) => void;
  onForgotPassword: () => void;
  onViewWebsite?: () => void;
}

export function LoginView({
  initialEmail,
  onLoginSuccess,
  onForgotPassword,
  onViewWebsite,
}: LoginViewProps) {
  const remembered = getRememberedEmail();
  const [email, setEmail] = useState(initialEmail || remembered.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(remembered.rememberMe);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const normalized = email.trim().toLowerCase();
      const res = await loginAccount({
        email: normalized,
        password,
        rememberMe,
      });
      saveRememberedEmail(normalized, rememberMe);
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell onViewWebsite={onViewWebsite}>
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00BFFF]/30 bg-[#00BFFF]/10 text-[#00BFFF]">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
          Sign In to F Solution
        </h1>
        <p className="mt-1.5 text-sm text-[#A1A1AA]">
          Authorized shop personnel only
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {error && (
          <div role="alert" className="rounded-xl border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 px-4 py-3 text-xs font-medium text-[#FF99AB]">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="block text-xs font-semibold text-neutral-300 mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              placeholder="name@yourshop.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="block text-xs font-semibold text-neutral-300 mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] pl-10 pr-11 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-neutral-400 hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-300 select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-[#050505] accent-[#FF8C00]"
            />
            <span>Remember Me</span>
          </label>

          <button
            type="button"
            onClick={onForgotPassword}
            className="text-xs font-semibold text-[#00BFFF] hover:underline"
          >
            Forgot Password?
          </button>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl brand-orange-gradient px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#FF8C00]/25 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
        >
          {submitting ? 'Signing In...' : 'Login'}
        </button>
      </form>
    </AuthShell>
  );
}

interface ForgotPasswordViewProps {
  onBackToLogin: () => void;
  onViewWebsite?: () => void;
}

export function ForgotPasswordView({ onBackToLogin, onViewWebsite }: ForgotPasswordViewProps) {
  const remembered = getRememberedEmail();
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [email, setEmail] = useState(remembered.email || '');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [newAdminRecoveryKey, setNewAdminRecoveryKey] = useState('');

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(email.trim().toLowerCase());
      setInfoMessage(res.message);
      setStep('verify');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit reset request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await completePasswordReset({
        email: email.trim().toLowerCase(),
        resetCode,
        newPassword,
        confirmPassword,
      });
      if (res.newRecoveryKey) {
        setNewAdminRecoveryKey(res.newRecoveryKey);
      } else {
        onBackToLogin();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (newAdminRecoveryKey) {
    return (
      <AuthShell onViewWebsite={onViewWebsite}>
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-white">Password Updated</h1>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            Your password has been reset. Save your rotated Admin Recovery Key below:
          </p>
        </div>

        <div className="mt-5 rounded-2xl border border-[#FF8C00]/35 bg-[#050505] p-4 text-center">
          <p className="select-all font-mono text-base font-bold tracking-widest text-white">
            {newAdminRecoveryKey}
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToLogin}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl brand-orange-gradient px-5 py-3 text-sm font-bold text-white"
        >
          Back to Login
        </button>
      </AuthShell>
    );
  }

  return (
    <AuthShell onViewWebsite={onViewWebsite}>
      <button
        type="button"
        onClick={onBackToLogin}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA] hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Login</span>
      </button>

      <div className="mt-4 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#FF8C00]/30 bg-[#FF8C00]/10 text-[#FF8C00]">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
          Reset Password
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
          {step === 'request'
            ? 'Request a reset or enter your Admin Recovery Key / Admin-issued reset code.'
            : 'Enter your Reset Code or Admin Recovery Key along with your new password.'}
        </p>
      </div>

      {step === 'request' ? (
        <form onSubmit={handleRequestReset} className="mt-6 space-y-4">
          {error && (
            <div role="alert" className="rounded-xl border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 px-4 py-3 text-xs font-medium text-[#FF99AB]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="forgot-email" className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Account Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
              <input
                id="forgot-email"
                type="email"
                required
                placeholder="name@yourshop.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl brand-orange-gradient px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            {submitting ? 'Submitting Request...' : 'Request Password Reset'}
          </button>

          <button
            type="button"
            onClick={() => setStep('verify')}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-white/15 bg-[#050505] px-4 py-2.5 text-xs font-semibold text-[#00BFFF] hover:border-[#00BFFF]/50"
          >
            I already have a Reset Code / Recovery Key
          </button>
        </form>
      ) : (
        <form onSubmit={handleCompleteReset} className="mt-6 space-y-4">
          {infoMessage && (
            <div className="rounded-xl border border-[#00BFFF]/30 bg-[#00BFFF]/10 px-4 py-3 text-xs leading-relaxed text-[#A1E6FF]">
              {infoMessage}
            </div>
          )}
          {error && (
            <div role="alert" className="rounded-xl border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 px-4 py-3 text-xs font-medium text-[#FF99AB]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="reset-email" className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Email Address
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-2.5 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reset-code" className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Reset Code or Admin Recovery Key
            </label>
            <input
              id="reset-code"
              type="text"
              required
              placeholder="XXXX-XXXX"
              value={resetCode}
              onChange={(e) => setResetCode(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-2.5 font-mono text-sm uppercase text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reset-new-pw" className="block text-xs font-semibold text-neutral-300 mb-1.5">
              New Password (min 8 chars)
            </label>
            <div className="relative">
              <input
                id="reset-new-pw"
                type={showNewPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 pr-11 py-2.5 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((v) => !v)}
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-neutral-400 hover:text-white"
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reset-confirm-pw" className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Confirm New Password
            </label>
            <input
              id="reset-confirm-pw"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-2.5 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl brand-orange-gradient px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            {submitting ? 'Updating Password...' : 'Reset Password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
