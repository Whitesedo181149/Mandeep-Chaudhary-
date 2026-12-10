/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { PortfolioProvider } from './context/PortfolioContext.tsx';
import { AdminDashboard } from './pages/AdminDashboard.tsx';
import { AdminLogin } from './pages/AdminLogin.tsx';
import { PortfolioHome } from './pages/PortfolioHome.tsx';

function AppRoutes() {
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
      setPathname(nextPath);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  if (pathname === '/admin/login') {
    return <AdminLogin onNavigate={navigate} />;
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <AdminDashboard onNavigate={navigate} />;
  }

  return <PortfolioHome onNavigate={navigate} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortfolioProvider>
        <AppRoutes />
      </PortfolioProvider>
    </ErrorBoundary>
  );
}
