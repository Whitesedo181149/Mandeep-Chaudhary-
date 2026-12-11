/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { PortfolioProvider } from './context/PortfolioContext.tsx';
import { isStaticHost } from './lib/url.ts';
import { AdminDashboard } from './pages/AdminDashboard.tsx';
import { AdminLogin } from './pages/AdminLogin.tsx';
import { PortfolioHome } from './pages/PortfolioHome.tsx';

function getCurrentRoute(): string {
  if (typeof window === 'undefined') return '/';
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.startsWith('/admin') || hash === '/index.html' || hash === '/') {
    return hash;
  }
  const pathname = window.location.pathname || '/';
  if (pathname.endsWith('/admin/login')) return '/admin/login';
  if (pathname.endsWith('/admin') || pathname.includes('/admin/')) return '/admin';
  return '/index.html';
}

function AppRoutes() {
  const [route, setRoute] = useState(() => getCurrentRoute());

  useEffect(() => {
    const syncRoute = () => setRoute(getCurrentRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigate = useCallback((nextPath: string) => {
    const target =
      nextPath === '/' || nextPath === 'index.html' || nextPath === '/index.html'
        ? '/index.html'
        : nextPath;

    if (isStaticHost()) {
      // On GitHub Pages static hosting, keep index.html path and use hash routing for SPA views
      if (target.startsWith('/admin')) {
        window.location.hash = target;
      } else {
        if (window.location.hash) {
          window.history.pushState(
            {},
            '',
            window.location.pathname + window.location.search
          );
        }
      }
      setRoute(target);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }

    const browserPath = target === '/index.html' ? '/' : target;
    if (browserPath !== window.location.pathname) {
      window.history.pushState({}, '', browserPath);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  if (route === '/admin/login') {
    return <AdminLogin onNavigate={navigate} />;
  }

  if (route === '/admin' || route.startsWith('/admin/')) {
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
