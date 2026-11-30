import { createBrowserRouter, Navigate } from 'react-router';
import { Layout } from './Layout';
import { RequireAuth } from './RequireAuth';
import { RouteErrorBoundary } from './ErrorBoundary';
import { LoginPage } from '@/features/auth/LoginPage';
import { OverviewPage } from '@/features/objectives/OverviewPage';
import { NewObjectivePage } from '@/features/objectives/NewObjectivePage';
import { EditObjectivePage } from '@/features/objectives/EditObjectivePage';
import { ObjectiveDetailPage } from '@/features/objectives/ObjectiveDetailPage';
import { YearsPage } from '@/features/review-years/YearsPage';
import { SettingsPage } from '@/features/reminders/SettingsPage';
import { ReminderPage } from '@/features/reminders/ReminderPage';

/** Routes — contracts/ui-routes.md */
export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage />, errorElement: <RouteErrorBoundary /> },
  {
    path: '/',
    element: (
      <RequireAuth>
        <Layout />
      </RequireAuth>
    ),
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <Navigate to="/objectives" replace /> },
      { path: 'objectives', element: <OverviewPage /> },
      { path: 'objectives/new', element: <NewObjectivePage /> },
      { path: 'objectives/:id', element: <ObjectiveDetailPage /> },
      { path: 'objectives/:id/edit', element: <EditObjectivePage /> },
      { path: 'years', element: <YearsPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'reminder', element: <ReminderPage /> },
      { path: '*', element: <Navigate to="/objectives" replace /> },
    ],
  },
]);
