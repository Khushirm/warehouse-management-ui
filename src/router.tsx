import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { LinearProgress } from '@mui/material';

import AppLayout from './components/AppLayout';
import { RequireAuth, RequirePermission } from './components/RouteGuards';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import WarehousePage from './pages/WarehousePage';

// Pages outside the main map are split out so the first load stays small.
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ShuttlePage = lazy(() => import('./pages/ShuttlePage'));
const UsersPage = lazy(() => import('./pages/UsersPage'));

const withSuspense = (node: ReactNode) => <Suspense fallback={<LinearProgress />}>{node}</Suspense>;

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/warehouse" replace /> },
          { path: 'warehouse', element: <WarehousePage /> },
          { path: 'shuttle', element: withSuspense(<ShuttlePage />) },
          {
            element: <RequirePermission permission="viewDashboard" />,
            children: [{ path: 'dashboard', element: withSuspense(<DashboardPage />) }],
          },
          {
            element: <RequirePermission permission="manageUsers" />,
            children: [{ path: 'users', element: withSuspense(<UsersPage />) }],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
