import { Navigate, Outlet, useLocation } from 'react-router';

import { useAuth } from '../auth/AuthContext';
import { can, type Permission } from '../auth/permissions';
import ForbiddenPage from '../pages/ForbiddenPage';

export function RequireAuth() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return <Outlet />;
}

export function RequirePermission({ permission }: { permission: Permission }) {
  const { user } = useAuth();
  return can(user?.role, permission) ? <Outlet /> : <ForbiddenPage />;
}
