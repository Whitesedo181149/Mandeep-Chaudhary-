/**
 * Resolves root-relative asset and API fallback URLs so they work identically on:
 * 1. Express / AI Studio server (root `/`)
 * 2. GitHub Pages repository subpaths (`https://<user>.github.io/<repo>/` or `.../index.html`)
 */
export function isStaticHost(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hostname.endsWith('github.io') ||
    window.location.protocol === 'file:'
  );
}

export function getRepoBasePath(): string {
  if (typeof window === 'undefined') return '';
  if (!window.location.hostname.endsWith('github.io')) return '';
  const segments = window.location.pathname.split('/').filter(Boolean);
  if (
    segments.length > 0 &&
    segments[0] !== 'index.html' &&
    segments[0] !== 'admin'
  ) {
    return `/${segments[0]}`;
  }
  return '';
}

export function resolvePublicUrl(url: string | undefined | null): string {
  if (!url) return '';
  if (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:') ||
    url.startsWith('blob:')
  ) {
    return url;
  }

  let normalized = url;

  // On static hosts (like GitHub Pages), map dynamic Express endpoints to static asset files
  if (isStaticHost()) {
    if (normalized === '/api/qr/default' || normalized === '/api/qr/sample-receipt') {
      normalized = '/assets/aistudio/default-upi-qr.svg';
    } else if (normalized === '/api/cv/download') {
      normalized = '/assets/aistudio/Mandeep-Chaudhary-CV.pdf';
    }
  }

  const base = getRepoBasePath();
  if (base && normalized.startsWith('/')) {
    return `${base}${normalized}`;
  }

  return normalized;
}
