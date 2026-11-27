import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { adminQueryClient } from './admin-pages/shared/query-client.ts';
import { ConfirmProvider, ToastProvider } from './shared/components/Toast.tsx';
import { RouteErrorPage } from './shared/components/RouteErrorPage.tsx';
import './styles.css';
const App = lazy(() => import('./public-pages/PublicApp.tsx'));
const AdminApp = lazy(() => import('./admin-pages/AdminApp.tsx'));

function RouteLoading() {
  return (
    <div className="grid min-h-[50vh] place-items-center font-mono text-muted" role="status">
      Loading page…
    </div>
  );
}

const router = createBrowserRouter([
  {
    path: '/admin/*',
    element: (
      <Suspense fallback={<RouteLoading />}>
        <AdminApp />
      </Suspense>
    ),
    errorElement: <RouteErrorPage />,
  },
  {
    path: '*',
    element: (
      <Suspense fallback={<RouteLoading />}>
        <App />
      </Suspense>
    ),
    errorElement: <RouteErrorPage />,
  },
]);

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('The application root element is missing.');

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <ToastProvider>
      <ConfirmProvider>
        <QueryClientProvider client={adminQueryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </ConfirmProvider>
    </ToastProvider>
  </React.StrictMode>,
);
