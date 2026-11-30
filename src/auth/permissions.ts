import type { Role } from '../api/types';

/**
 * UI mirror of the API's role rules. The API enforces these independently;
 * the UI uses them only to hide actions a user cannot perform.
 */
export const PERMISSIONS = {
  viewWarehouse: ['admin', 'auditor', 'technician'],
  viewShuttle: ['admin', 'auditor', 'technician'],
  operateStock: ['admin', 'technician'],
  viewDashboard: ['admin', 'auditor'],
  manageUsers: ['admin'],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | undefined, permission: Permission): boolean {
  return role !== undefined && (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Admin',
  auditor: 'Auditor',
  technician: 'Technician',
};
