/**
 * Utilidades de Google OAuth (Authorization Code flow).
 */

export function getSiteUrl(request: Request): string {
  const configurada =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.SITE_URL;

  if (configurada) return configurada.replace(/\/+$/, '');

  const headers = request.headers;
  const host = headers.get('x-forwarded-host') || headers.get('host');
  if (host) {
    const proto =
      headers.get('x-forwarded-proto') ||
      (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
    return `${proto}://${host}`;
  }

  return new URL(request.url).origin;
}

export function getRedirectUri(request: Request): string {
  return `${getSiteUrl(request)}/api/auth/google/callback`;
}
