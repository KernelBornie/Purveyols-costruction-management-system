import { User, UserRole } from '../types';

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'approve' | 'upload' | 'download' | 'audit';
export type PermissionResource = 'tenders' | 'projects' | 'boqs' | 'payments' | 'operations' | 'audit_trail' | 'settings';

// Permission Matrix defining which roles can perform which actions on resources
const permissionsMatrix: Record<string, Partial<Record<PermissionResource, PermissionAction[]>>> = {
  administrator: {
    tenders: ['view', 'create', 'edit', 'delete', 'approve', 'upload', 'download'],
    projects: ['view', 'create', 'edit', 'delete', 'upload', 'download'],
    boqs: ['view', 'create', 'edit', 'delete', 'approve', 'upload', 'download'],
    payments: ['view', 'create', 'edit', 'delete', 'approve', 'upload', 'download'],
    operations: ['view', 'create', 'edit', 'delete', 'upload', 'download'],
    audit_trail: ['view', 'audit'],
    settings: ['view', 'edit']
  },
  admin: {
    tenders: ['view', 'create', 'edit', 'delete', 'approve', 'upload', 'download'],
    projects: ['view', 'create', 'edit', 'delete', 'upload', 'download'],
    boqs: ['view', 'create', 'edit', 'delete', 'approve', 'upload', 'download'],
    payments: ['view', 'create', 'edit', 'delete', 'approve', 'upload', 'download'],
    operations: ['view', 'create', 'edit', 'delete', 'upload', 'download'],
    audit_trail: ['view', 'audit'],
    settings: ['view', 'edit']
  },
  manager: {
    tenders: ['view', 'create', 'edit', 'approve', 'upload', 'download'],
    projects: ['view', 'create', 'edit', 'upload', 'download'],
    boqs: ['view', 'create', 'edit', 'approve', 'upload', 'download'],
    payments: ['view', 'approve', 'download'],
    operations: ['view', 'create', 'edit', 'upload', 'download'],
    audit_trail: ['view', 'audit'],
    settings: ['view']
  },
  director: {
    tenders: ['view', 'create', 'edit', 'approve', 'upload', 'download'],
    projects: ['view', 'create', 'edit', 'upload', 'download'],
    boqs: ['view', 'create', 'edit', 'approve', 'upload', 'download'],
    payments: ['view', 'approve', 'download'],
    operations: ['view', 'create', 'edit', 'upload', 'download'],
    audit_trail: ['view', 'audit'],
    settings: ['view']
  },
  'procurement officer': {
    tenders: ['view', 'create', 'edit', 'upload', 'download'],
    projects: ['view', 'create', 'edit', 'upload', 'download'],
    boqs: ['view', 'create', 'edit', 'upload', 'download'],
    payments: ['view'],
    operations: ['view', 'create', 'edit', 'upload', 'download'],
    audit_trail: ['view'],
    settings: []
  },
  'civil-engineer': {
    tenders: ['view', 'create', 'edit', 'upload', 'download'],
    projects: ['view', 'create', 'edit', 'upload', 'download'],
    boqs: ['view', 'create', 'edit', 'upload', 'download'],
    payments: ['view'],
    operations: ['view', 'create', 'edit', 'upload', 'download'],
    audit_trail: ['view'],
    settings: []
  },
  'finance officer': {
    tenders: ['view'],
    projects: ['view'],
    boqs: ['view'],
    payments: ['view', 'create', 'edit', 'approve', 'upload', 'download'],
    operations: ['view'],
    audit_trail: ['view', 'audit'],
    settings: []
  },
  accountant: {
    tenders: ['view'],
    projects: ['view'],
    boqs: ['view'],
    payments: ['view', 'create', 'edit', 'approve', 'upload', 'download'],
    operations: ['view'],
    audit_trail: ['view', 'audit'],
    settings: []
  },
  'view-only user': {
    tenders: ['view', 'download'],
    projects: ['view', 'download'],
    boqs: ['view', 'download'],
    payments: ['view', 'download'],
    operations: ['view', 'download'],
    audit_trail: [],
    settings: []
  },
  receptionist: {
    tenders: ['view', 'download'],
    projects: ['view', 'download'],
    boqs: ['view', 'download'],
    payments: ['view', 'download'],
    operations: ['view', 'download'],
    audit_trail: [],
    settings: []
  },
  foreman: {
    tenders: ['view', 'create', 'edit', 'upload', 'download'],
    projects: ['view', 'create', 'edit', 'upload', 'download'],
    boqs: ['view', 'create', 'edit', 'upload', 'download'],
    payments: ['view'],
    operations: ['view', 'create', 'edit', 'upload', 'download'],
    audit_trail: [],
    settings: []
  },
  safety: {
    tenders: ['view'],
    projects: ['view'],
    boqs: ['view'],
    payments: ['view'],
    operations: ['view', 'create', 'edit'],
    audit_trail: [],
    settings: []
  },
  driver: {
    tenders: ['view'],
    projects: ['view'],
    boqs: ['view'],
    payments: ['view'],
    operations: ['view', 'create', 'edit'],
    audit_trail: [],
    settings: []
  },
  'quantity-surveyor': {
    tenders: ['view', 'create', 'edit', 'upload', 'download'],
    projects: ['view', 'create', 'edit', 'upload', 'download'],
    boqs: ['view', 'create', 'edit', 'upload', 'download'],
    payments: ['view'],
    operations: ['view', 'create', 'edit', 'upload', 'download'],
    audit_trail: ['view'],
    settings: []
  },
  'procurement-officer': {
    tenders: ['view', 'create', 'edit', 'upload', 'download'],
    projects: ['view', 'create', 'edit', 'upload', 'download'],
    boqs: ['view', 'create', 'edit', 'upload', 'download'],
    payments: ['view'],
    operations: ['view', 'create', 'edit', 'upload', 'download'],
    audit_trail: ['view'],
    settings: []
  },
  'safety-officer': {
    tenders: ['view'],
    projects: ['view'],
    boqs: ['view'],
    payments: ['view'],
    operations: ['view', 'create', 'edit'],
    audit_trail: [],
    settings: []
  }
};

/**
 * Normalizes role string to lowercase for safe matching.
 */
export function normalizeRole(role: UserRole): string {
  return role ? role.toLowerCase() : 'view-only user';
}

/**
 * Checks if a user has a specific permission on a resource.
 */
export function hasPermission(user: User | null, action: PermissionAction, resource: PermissionResource): boolean {
  if (!user) return false;
  const roleKey = normalizeRole(user.role);
  const rolePermissions = permissionsMatrix[roleKey] || permissionsMatrix['view-only user'];
  const allowedActions = rolePermissions[resource] || [];
  return allowedActions.includes(action);
}

/**
 * Get human-readable role labels for UI presentation.
 */
export function getRoleLabel(role: UserRole): string {
  const norm = normalizeRole(role);
  return norm.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

/**
 * Check compatibility or equivalence with legacy roles to prevent any regressions
 * in existing code that does hardcoded checks for roles like 'admin', 'director', etc.
 */
export function isRoleCompatible(activeRole: UserRole, targetLegacyRoles: string[]): boolean {
  const norm = normalizeRole(activeRole);
  
  // Direct match
  if (targetLegacyRoles.includes(norm)) return true;

  // Map new role to its compatible target roles
  if (norm === 'administrator' && (targetLegacyRoles.includes('admin') || targetLegacyRoles.includes('director'))) return true;
  if (norm === 'manager' && (targetLegacyRoles.includes('director') || targetLegacyRoles.includes('civil-engineer'))) return true;
  if (norm === 'procurement officer' && (targetLegacyRoles.includes('civil-engineer') || targetLegacyRoles.includes('foreman'))) return true;
  if (norm === 'finance officer' && targetLegacyRoles.includes('accountant')) return true;
  if (norm === 'view-only user' && (targetLegacyRoles.includes('receptionist') || targetLegacyRoles.includes('driver'))) return true;
  if (norm === 'quantity-surveyor' && (targetLegacyRoles.includes('civil-engineer') || targetLegacyRoles.includes('foreman'))) return true;
  if (norm === 'procurement-officer' && (targetLegacyRoles.includes('civil-engineer') || targetLegacyRoles.includes('foreman') || targetLegacyRoles.includes('procurement officer'))) return true;
  if (norm === 'safety-officer' && (targetLegacyRoles.includes('safety') || targetLegacyRoles.includes('foreman'))) return true;

  // Admin and director can do everything that any lower legacy role can do
  if (['admin', 'administrator', 'director', 'manager'].includes(norm)) {
    // If target requires anything other than absolute owner privileges, top roles are compatible
    return true;
  }

  return false;
}
