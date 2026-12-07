import { NextResponse } from 'next/server';
import { OAUTH_STATE_COOKIE, generarState } from '@/lib/auth/session';
import { getRedirectUri, getSiteUrl } from '@/lib/auth/google';
import { opcionesCookie } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const siteUrl = getSiteUrl(request);
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    return NextResponse.redirect(new URL('/?login=config', siteUrl));
  }

  const state = generarState();
  const destino = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  destino.searchParams.set('client_id', clientId);
  destino.searchParams.set('redirect_uri', getRedirectUri(request));
  destino.searchParams.set('response_type', 'code');
  destino.searchParams.set('scope', 'openid email profile');
  destino.searchParams.set('state', state);
  destino.searchParams.set('prompt', 'select_account');

  const respuesta = NextResponse.redirect(destino);
  respuesta.cookies.set(OAUTH_STATE_COOKIE, state, {
    ...opcionesCookie(600),
  });
  return respuesta;
}
