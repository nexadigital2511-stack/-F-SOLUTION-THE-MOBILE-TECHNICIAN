import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { AuthUser, PasswordResetRequestItem, UserPermissions } from '../types/auth';
import { DEFAULT_STAFF_PERMISSIONS } from '../types/auth';
import {
  adminIssueResetCode,
  adminSetUserPassword,
  createStaffUser,
  deleteStaffUser,
  fetchAdminUsers,
  updateStaffUser,
} from '../utils/api';

interface UserManagementViewProps {
  currentUser: AuthUser;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const PERMISSION_LABELS: { key: keyof UserPermissions; label: string; description: string }[] = [
  { key: 'viewDashboard', label: 'Dashboard & Reports', description: 'View shop KPIs and revenue summaries' },
  { key: 'createInvoice', label: 'Create Sales Invoices', description: 'Generate new mobile & accessory bills' },
  { key: 'createRepair', label: 'Create Repairing Bills', description: 'Log new mobile repair service bills' },
  { key: 'viewInvoices', label: 'Invoice History', description: 'Browse & search saved sales invoices' },
  { key: 'viewRepairs', label: 'Repairing History', description: 'Browse & search saved repair bills' },
  { key: 'exportPdfShare', label: 'PDF, Print & WhatsApp', description: 'Export A4 PDFs, print, and share receipts' },
  { key: 'deleteRecords', label: 'Delete Records', description: 'Remove saved invoices or repairing bills' },
];

export function UserManagementView({ currentUser, onNotify }: UserManagementViewProps) {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [resetRequests, setResetRequests] = useState<PasswordResetRequestItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Add New User state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [permissions, setPermissions] = useState<UserPermissions>({ ...DEFAULT_STAFF_PERMISSIONS });
  const [creating, setCreating] = useState(false);

  // Active modals
  const [passwordTarget, setPasswordTarget] = useState<AuthUser | null>(null);
  const [newUserPassword, setNewUserPassword] = useState('');
  const [confirmUserPassword, setConfirmUserPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [permissionsTarget, setPermissionsTarget] = useState<AuthUser | null>(null);
  const [editingPermissions, setEditingPermissions] = useState<UserPermissions>({
    ...DEFAULT_STAFF_PERMISSIONS,
  });
  const [savingPermissions, setSavingPermissions] = useState(false);

  const [issuedCodeInfo, setIssuedCodeInfo] = useState<{
    email: string;
    code: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AuthUser | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      const data = await fetchAdminUsers();
      setUsers(data.users);
      setResetRequests(data.resetRequests);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load user accounts', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      onNotify('Please enter a valid full name.', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      onNotify('Please enter a valid email address.', 'error');
      return;
    }
    if (password.length < 8) {
      onNotify('Password must be at least 8 characters.', 'error');
      return;
    }
    if (password !== confirmPassword) {
      onNotify('Passwords do not match.', 'error');
      return;
    }

    setCreating(true);
    try {
      const res = await createStaffUser({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
        permissions,
      });
      setUsers((prev) => [...prev, res.user]);
      setFullName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setPermissions({ ...DEFAULT_STAFF_PERMISSIONS });
      onNotify(`Staff account created for ${res.user.fullName}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not create user', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (user: AuthUser) => {
    try {
      const res = await updateStaffUser(user.id, { isActive: !user.isActive });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? res.user : u)));
      onNotify(`${user.fullName} ${res.user.isActive ? 'activated' : 'deactivated'}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update user status', 'error');
    }
  };

  const handleSavePermissions = async () => {
    if (!permissionsTarget) return;
    setSavingPermissions(true);
    try {
      const res = await updateStaffUser(permissionsTarget.id, {
        permissions: editingPermissions,
      });
      setUsers((prev) => prev.map((u) => (u.id === permissionsTarget.id ? res.user : u)));
      setPermissionsTarget(null);
      onNotify(`Permissions updated for ${res.user.fullName}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update permissions', 'error');
    } finally {
      setSavingPermissions(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordTarget) return;
    if (newUserPassword.length < 8) {
      onNotify('Password must be at least 8 characters.', 'error');
      return;
    }
    if (newUserPassword !== confirmUserPassword) {
      onNotify('Passwords do not match.', 'error');
      return;
    }

    setSavingPassword(true);
    try {
      await adminSetUserPassword(passwordTarget.id, {
        newPassword: newUserPassword,
        confirmPassword: confirmUserPassword,
      });
      setPasswordTarget(null);
      setNewUserPassword('');
      setConfirmUserPassword('');
      onNotify(`Password updated for ${passwordTarget.fullName}`);
      void loadUsers();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update password', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleIssueResetCode = async (user: AuthUser) => {
    try {
      const res = await adminIssueResetCode(user.id);
      setIssuedCodeInfo({ email: user.email, code: res.resetCode });
      void loadUsers();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not generate reset code', 'error');
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    try {
      await deleteStaffUser(deleteTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      onNotify(`${deleteTarget.fullName} deleted`);
      setDeleteTarget(null);
      void loadUsers();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete user', 'error');
    }
  };

  return (
    <div className="space-y-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8 lg:space-y-0">
      {/* Left Column: Add New Staff User */}
      <div className="lg:col-span-5">
        <form
          onSubmit={handleCreateUser}
          className="space-y-4 rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#FF8C00]/30 bg-[#FF8C00]/10 text-[#FF8C00] shrink-0">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Add New User</h2>
              <p className="text-xs text-[#A1A1AA]">
                Create an administrator-approved staff account
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="add-fullName" className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Full Name
            </label>
            <input
              id="add-fullName"
              type="text"
              required
              placeholder="Staff full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="add-email" className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
              <input
                id="add-email"
                type="email"
                required
                placeholder="staff@yourshop.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-white/15 bg-[#050505] pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="add-password" className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Set Password
              </label>
              <div className="relative">
                <input
                  id="add-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  placeholder="Min 8 chars"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 pr-10 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-neutral-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="add-confirm" className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Confirm Password
              </label>
              <input
                id="add-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                placeholder="Confirm"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-white/10">
            <p className="text-xs font-semibold text-neutral-200 mb-2.5">
              Staff Access Permissions
            </p>
            <div className="space-y-2">
              {PERMISSION_LABELS.map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/10 bg-[#050505] px-3 py-2.5 transition hover:border-white/25"
                >
                  <input
                    type="checkbox"
                    checked={permissions[item.key]}
                    onChange={(e) =>
                      setPermissions((prev) => ({
                        ...prev,
                        [item.key]: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded accent-[#FF8C00]"
                  />
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-white">{item.label}</span>
                    <span className="block text-[11px] text-[#A1A1AA]">{item.description}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl brand-orange-gradient px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#FF8C00]/20 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            <span>{creating ? 'Creating User...' : 'Create Staff Account'}</span>
          </button>
        </form>
      </div>

      {/* Right Column: User List & Password Reset Requests */}
      <div className="lg:col-span-7 space-y-5">
        {resetRequests.length > 0 && (
          <div className="rounded-2xl border border-[#FF8C00]/35 bg-[#FF8C00]/10 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#FF8C00]">
              <KeyRound className="h-4 w-4" />
              <span>Pending Password Reset Requests ({resetRequests.length})</span>
            </div>
            <div className="mt-3 space-y-2">
              {resetRequests.map((req) => {
                const target = users.find((u) => u.id === req.userId);
                return (
                  <div
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#050505] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{req.fullName}</p>
                      <p className="text-[#A1A1AA]">{req.email} · {req.status}</p>
                    </div>
                    {target && (
                      <div className="flex items-center gap-2">
                        {target.role === 'STAFF' && (
                          <button
                            type="button"
                            onClick={() => void handleIssueResetCode(target)}
                            className="rounded-lg border border-[#00BFFF]/40 bg-[#00BFFF]/10 px-3 py-1.5 font-semibold text-[#00BFFF] hover:bg-[#00BFFF]/20"
                          >
                            Generate Reset Code
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setPasswordTarget(target);
                            setNewUserPassword('');
                            setConfirmUserPassword('');
                          }}
                          className="rounded-lg brand-orange-gradient px-3 py-1.5 font-semibold text-white"
                        >
                          Set Password
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-[#00BFFF]" />
              <h2 className="text-lg font-bold text-white">Authorized Users ({users.length})</h2>
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-[#A1A1AA]">Loading user accounts...</div>
          ) : (
            <div className="space-y-3">
              {users.map((user) => {
                const isSelf = user.id === currentUser.id;
                const isAdmin = user.role === 'ADMIN';
                const enabledPermCount = Object.values(user.permissions).filter(Boolean).length;

                return (
                  <div
                    key={user.id}
                    className={`rounded-2xl border p-4 transition-colors ${
                      user.isActive
                        ? 'border-white/10 bg-[#050505]'
                        : 'border-white/5 bg-[#050505]/60 opacity-75'
                    }`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-white truncate">{user.fullName}</h3>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                              isAdmin
                                ? 'border border-[#FF8C00]/40 bg-[#FF8C00]/15 text-[#FF8C00]'
                                : 'border border-[#00BFFF]/40 bg-[#00BFFF]/15 text-[#00BFFF]'
                            }`}
                          >
                            {user.role}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                              user.isActive
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-red-500/15 text-red-400'
                            }`}
                          >
                            {user.isActive ? 'Active' : 'Inactive'}
                          </span>
                          {isSelf && (
                            <span className="text-[11px] font-semibold text-neutral-400">(You)</span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#A1A1AA] truncate">{user.email}</p>
                        {!isAdmin && (
                          <p className="mt-1.5 text-[11px] text-neutral-400">
                            Permissions: {enabledPermCount} of {PERMISSION_LABELS.length} enabled
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {!isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setPermissionsTarget(user);
                              setEditingPermissions({ ...user.permissions });
                            }}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#101116] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#00BFFF]"
                          >
                            <Shield className="h-3.5 w-3.5 text-[#00BFFF]" />
                            <span>Permissions</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setPasswordTarget(user);
                            setNewUserPassword('');
                            setConfirmUserPassword('');
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#101116] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#FF8C00]"
                        >
                          <Lock className="h-3.5 w-3.5 text-[#FF8C00]" />
                          <span>Change Password</span>
                        </button>

                        {!isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleIssueResetCode(user)}
                              title="Generate one-time reset code"
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#101116] px-3 py-1.5 text-xs font-semibold text-[#00BFFF] hover:border-[#00BFFF]"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              <span>Reset Code</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleToggleActive(user)}
                              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                                user.isActive
                                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                              }`}
                            >
                              {user.isActive ? (
                                <>
                                  <UserX className="h-3.5 w-3.5" />
                                  <span>Deactivate</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5" />
                                  <span>Activate</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(user)}
                              aria-label={`Delete ${user.fullName}`}
                              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[#FF4D6D]/30 bg-[#FF4D6D]/10 text-[#FF4D6D] hover:bg-[#FF4D6D]/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Edit Staff Permissions Modal */}
      {permissionsTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPermissionsTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#101116] p-6 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold">Staff Permissions</h3>
                <p className="text-xs text-[#A1A1AA]">{permissionsTarget.fullName} · {permissionsTarget.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setPermissionsTarget(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {PERMISSION_LABELS.map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/10 bg-[#050505] px-3 py-2.5"
                >
                  <input
                    type="checkbox"
                    checked={editingPermissions[item.key]}
                    onChange={(e) =>
                      setEditingPermissions((prev) => ({
                        ...prev,
                        [item.key]: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded accent-[#FF8C00]"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-white">{item.label}</span>
                    <span className="block text-[11px] text-[#A1A1AA]">{item.description}</span>
                  </div>
                </label>
              ))}
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPermissionsTarget(null)}
                className="min-h-[42px] rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingPermissions}
                onClick={() => void handleSavePermissions()}
                className="min-h-[42px] rounded-xl brand-orange-gradient px-5 py-2 text-xs font-bold text-white"
              >
                {savingPermissions ? 'Saving...' : 'Save Permissions'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {passwordTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPasswordTarget(null)}
        >
          <form
            onSubmit={handleChangePassword}
            className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#101116] p-6 text-white shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold">Change Password</h3>
                <p className="text-xs text-[#A1A1AA]">{passwordTarget.fullName}</p>
              </div>
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label htmlFor="admin-set-pw" className="block text-xs font-semibold text-neutral-300 mb-1.5">
                New Password (min 8 characters)
              </label>
              <input
                id="admin-set-pw"
                type="password"
                required
                minLength={8}
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-2.5 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-confirm-pw" className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Confirm New Password
              </label>
              <input
                id="admin-confirm-pw"
                type="password"
                required
                minLength={8}
                value={confirmUserPassword}
                onChange={(e) => setConfirmUserPassword(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-2.5 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                className="min-h-[42px] rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingPassword}
                className="min-h-[42px] rounded-xl brand-orange-gradient px-5 py-2 text-xs font-bold text-white"
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Issued Reset Code Modal */}
      {issuedCodeInfo && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setIssuedCodeInfo(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#101116] p-6 text-center text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold">One-Time Reset Code</h3>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Share this 15-minute reset code with <strong className="text-white">{issuedCodeInfo.email}</strong>
            </p>
            <div className="mt-4 rounded-xl border border-[#00BFFF]/35 bg-[#050505] p-4">
              <p className="select-all font-mono text-xl font-bold tracking-widest text-[#00BFFF]">
                {issuedCodeInfo.code}
              </p>
            </div>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(issuedCodeInfo.code);
                  setCopiedCode(true);
                  window.setTimeout(() => setCopiedCode(false), 2000);
                }}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#050505] text-xs font-semibold text-white"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIssuedCodeInfo(null)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl brand-orange-gradient text-xs font-bold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Staff Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#101116] p-6 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold">Delete Staff Account?</h3>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Permanently remove <strong className="text-white">{deleteTarget.fullName}</strong> ({deleteTarget.email})? They will immediately lose access.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[42px] rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteUser()}
                className="min-h-[42px] rounded-xl bg-[#FF4D6D] px-5 py-2 text-xs font-bold text-white"
              >
                Delete User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
