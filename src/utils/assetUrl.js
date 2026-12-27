/**
 * Resolves static asset URLs cleanly for both root-domain deployments
 * (e.g. https://azraq.azraqtrips.com) and GitHub Pages subpath deployments
 * (e.g. https://istihadahmed007.github.io/Azraq-Shop/).
 */
export function assetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const isSubpath =
    typeof window !== 'undefined' &&
    window.location &&
    window.location.pathname.startsWith('/Azraq-Shop');
  return isSubpath ? `/Azraq-Shop${normalized}` : normalized;
}
