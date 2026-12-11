export type UserRole = 'ADMIN' | 'STAFF';

export interface UserPermissions {
  viewDashboard: boolean;
  createInvoice: boolean;
  createRepair: boolean;
  viewInvoices: boolean;
  viewRepairs: boolean;
  exportPdfShare: boolean;
  deleteRecords: boolean;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  permissions: UserPermissions;
  createdAt: string;
  updatedAt: string;
}

export interface PasswordResetRequestItem {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  status: 'PENDING' | 'CODE_ISSUED' | 'COMPLETED' | 'CANCELLED';
  requestedAt: string;
  expiresAt: string | null;
}

export interface AuthStatusResponse {
  needsSetup: boolean;
  authenticated: boolean;
  user: AuthUser | null;
  csrfToken: string;
}

export const ADMIN_PERMISSIONS: UserPermissions = {
  viewDashboard: true,
  createInvoice: true,
  createRepair: true,
  viewInvoices: true,
  viewRepairs: true,
  exportPdfShare: true,
  deleteRecords: true,
};

export const DEFAULT_STAFF_PERMISSIONS: UserPermissions = {
  viewDashboard: true,
  createInvoice: true,
  createRepair: true,
  viewInvoices: true,
  viewRepairs: true,
  exportPdfShare: true,
  deleteRecords: false,
};
