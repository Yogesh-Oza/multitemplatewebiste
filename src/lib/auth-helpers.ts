import { Session } from 'next-auth';

/**
 * Check if user has super admin access (either super_admin or super_admin_viewer)
 */
export function isSuperAdmin(session: Session | null): boolean {
  if (!session || !session.user) return false;
  const role = (session.user as any)?.role;
  return role === 'super_admin' || role === 'super_admin_viewer';
}

/**
 * Activity viewer: scoped to one district + sub-district, Activity Logs only
 */
export function isActivityViewer(session: Session | null): boolean {
  if (!session || !session.user) return false;
  return (session.user as any)?.role === 'activity_viewer';
}

/**
 * Can enter the super-admin UI shell (full SA roles + activity viewer)
 */
export function canAccessSuperAdminPanel(session: Session | null): boolean {
  return isSuperAdmin(session) || isActivityViewer(session);
}

/**
 * Can read activity logs API (full SA roles + activity viewer)
 */
export function canAccessActivityLogs(session: Session | null): boolean {
  return isSuperAdmin(session) || isActivityViewer(session);
}

/**
 * Forced location scope for activity_viewer (null for other roles)
 */
export function getActivityViewerScope(session: Session | null): {
  districtName: string;
  subDistrictName: string;
} | null {
  if (!isActivityViewer(session)) return null;
  const user = session!.user as any;
  const districtName = String(user?.districtName || '').trim();
  const subDistrictName = String(user?.subDistrictName || '').trim();
  if (!districtName || !subDistrictName) return null;
  return { districtName, subDistrictName };
}

/**
 * Check if user can perform delete operations (only full super_admin, not super_admin_viewer)
 */
export function canDelete(session: Session | null): boolean {
  if (!session || !session.user) return false;
  const role = (session.user as any)?.role;
  return role === 'super_admin';
}

/**
 * Get user role from session
 */
export function getUserRole(session: Session | null): string | null {
  if (!session || !session.user) return null;
  return (session.user as any)?.role || null;
}
