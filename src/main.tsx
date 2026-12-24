import React, {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider, useLocation } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { adminQueryClient } from './admin-pages/shared/query-client.ts';
import { ConfirmProvider, ToastProvider } from './shared/components/Toast.tsx';
import { RouteErrorPage } from './shared/components/RouteErrorPage.tsx';
import {
  PortfolioIntro,
  type PortfolioIntroStage,
} from './public-pages/PortfolioIntro.tsx';
import './styles.css';
const App = lazy(() => import('./public-pages/PublicApp.tsx'));
const AdminApp = lazy(() => import('./admin-pages/AdminApp.tsx'));

function AdminRouteLoading() {
  return (
    <div className="grid min-h-[50vh] place-items-center font-mono text-muted" role="status">
      Loading admin…
    </div>
  );
}

function PublicRouteGate() {
  const location = useLocation();
  const startsWithIntro =
    location.pathname === '/' &&
    (location.hash === '' || location.hash === '#home');
  const [stage, setStage] = useState<PortfolioIntroStage>(() =>
    startsWithIntro ? 'active' : 'done',
  );
  const [homeContentReady, setHomeContentReady] = useState(!startsWithIntro);
  const [minimumTimeElapsed, setMinimumTimeElapsed] = useState(!startsWithIntro);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onHomeContentReady = useCallback(() => setHomeContentReady(true), []);

  useEffect(() => {
    if (stage !== 'active') return undefined;
    const timer = window.setTimeout(
      () => setMinimumTimeElapsed(true),
      reducedMotion ? 300 : 440,
    );
    return () => window.clearTimeout(timer);
  }, [reducedMotion, stage]);

  useEffect(() => {
    if (stage === 'active' && homeContentReady && minimumTimeElapsed)
      setStage('exiting');
  }, [homeContentReady, minimumTimeElapsed, stage]);

  useEffect(() => {
    if (stage !== 'exiting') return undefined;
    const timer = window.setTimeout(
      () => setStage('done'),
      reducedMotion ? 120 : 520,
    );
    return () => window.clearTimeout(timer);
  }, [reducedMotion, stage]);

  useLayoutEffect(() => {
    if (startsWithIntro) {
      document.documentElement.classList.add('hero-intro-played');
    }
    document.documentElement.classList.toggle(
      'site-intro-active',
      stage === 'active' || stage === 'exiting',
    );
  }, [stage, startsWithIntro]);

  return (
    <>
      <Suspense fallback={<div className="public-route-boot" aria-hidden="true" />}>
        <App introStage={stage} onHomeContentReady={onHomeContentReady} />
      </Suspense>
      {stage !== 'done' && (
        <PortfolioIntro stage={stage} />
      )}
    </>
  );
}

const router = createBrowserRouter([
  {
    path: '/admin/*',
    element: (
      <Suspense fallback={<AdminRouteLoading />}>
        <AdminApp />
      </Suspense>
    ),
    errorElement: <RouteErrorPage />,
  },
  {
    path: '*',
    element: (
      <PublicRouteGate />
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
