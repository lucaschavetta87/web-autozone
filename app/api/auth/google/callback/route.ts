import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getSupabaseServidor } from '@/lib/db';
import { getRedirectUri, getSiteUrl } from '@/lib/auth/google';
import { opcionesCookie, sanitizarCliente } from '@/lib/auth/server';
import {
  OAUTH_STATE_COOKIE,
  SESSION_COOKIE,
  firmarSesion,
  SESSION_MAX_AGE,
} from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

interface GoogleUserInfo {
  sub: string;
  email?: string;
  email_verified?: boolean;
  given_name?: string;
  family_name?: string;
  name?: string;
  picture?: string;
}

function volver(siteUrl: string, estado: string, extra?: string) {
  const url = new URL('/', siteUrl);
  url.searchParams.set('login', estado);
  if (extra) url.searchParams.set('perfil', extra);
  const respuesta = NextResponse.redirect(url);
  respuesta.cookies.set(OAUTH_STATE_COOKIE, '', { ...opcionesCookie(0) });
  return respuesta;
}

export async function GET(request: Request) {
  const siteUrl = getSiteUrl(request);
  const url = new URL(request.url);

  const errorGoogle = url.searchParams.get('error');
  if (errorGoogle) return volver(siteUrl, 'cancelado');

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state) return volver(siteUrl, 'error');

  const store = await cookies();
  const stateGuardado = store.get(OAUTH_STATE_COOKIE)?.value;
  if (!stateGuardado || stateGuardado !== state) return volver(siteUrl, 'error');

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return volver(siteUrl, 'config');

  try {
    // 1) Cambiamos el código por un access token.
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: getRedirectUri(request),
        grant_type: 'authorization_code',
      }),
      cache: 'no-store',
    });

    if (!tokenRes.ok) {
      console.error('Google token error:', await tokenRes.text());
      return volver(siteUrl, 'error');
    }

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) return volver(siteUrl, 'error');

    // 2) Datos del perfil de Google.
    const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
      cache: 'no-store',
    });

    if (!infoRes.ok) {
      console.error('Google userinfo error:', await infoRes.text());
      return volver(siteUrl, 'error');
    }

    const info = (await infoRes.json()) as GoogleUserInfo;
    if (!info.sub) return volver(siteUrl, 'error');

    const db = getSupabaseServidor();
    const email = info.email?.trim().toLowerCase() || null;
    const emailVerificado = info.email_verified === true;

    // 3) Buscamos primero por cuenta de Google y después por email.
    let filaActual: Record<string, unknown> | null = null;

    const { data: porGoogle } = await db
      .from('clientes')
      .select('*')
      .eq('google_sub', info.sub)
      .maybeSingle();
    filaActual = (porGoogle as Record<string, unknown> | null) ?? null;

    if (!filaActual && email && emailVerificado) {
      const { data: porEmail } = await db
        .from('clientes')
        .select('*')
        .ilike('email', email)
        .maybeSingle();
      filaActual = (porEmail as Record<string, unknown> | null) ?? null;
    }

    let clienteId: number;

    if (filaActual) {
      if (filaActual.activo === false) {
        return volver(siteUrl, 'inactivo');
      }

      const cambios: Record<string, unknown> = {
        google_sub: info.sub,
        email: filaActual.email || email,
        avatar_url: info.picture || filaActual.avatar_url || null,
        acceso_web: true,
        actualizado_at: new Date().toISOString(),
      };

      if (!filaActual.nombre && (info.given_name || info.name)) {
        cambios.nombre = info.given_name || info.name;
      }
      if (!filaActual.apellido && info.family_name) {
        cambios.apellido = info.family_name;
      }

      const { error: errorUpdate } = await db
        .from('clientes')
        .update(cambios)
        .eq('id', filaActual.id);

      if (errorUpdate) {
        console.error('Error actualizando cliente web:', errorUpdate.message);
        return volver(siteUrl, 'error');
      }

      clienteId = Number(filaActual.id);
    } else {
      const { data: creado, error: errorInsert } = await db
        .from('clientes')
        .insert([
          {
            nombre: info.given_name || info.name || 'Cliente',
            apellido: info.family_name || null,
            email,
            google_sub: info.sub,
            avatar_url: info.picture || null,
            acceso_web: true,
            activo: true,
            saldo_cc: 0,
            descuento_especial: 0,
          },
        ])
        .select('*')
        .single();

      if (errorInsert || !creado) {
        console.error('Error creando cliente web:', errorInsert?.message);
        return volver(siteUrl, 'error');
      }

      clienteId = Number((creado as Record<string, unknown>).id);
    }

    // 4) Creamos la cookie de sesión firmada.
    const token = firmarSesion({
      cid: clienteId,
      exp: Date.now() + SESSION_MAX_AGE * 1000,
    });

    const { data: perfil } = await db
      .from('clientes')
      .select('*')
      .eq('id', clienteId)
      .maybeSingle();

    const cliente = perfil
      ? sanitizarCliente(perfil as Record<string, unknown>)
      : null;

    const respuesta = volver(siteUrl, 'ok', cliente && !cliente.perfil_completo ? '1' : undefined);
    respuesta.cookies.set(SESSION_COOKIE, token, { ...opcionesCookie() });
    return respuesta;
  } catch (error) {
    console.error('Error inesperado en callback de Google:', error);
    return volver(siteUrl, 'error');
  }
}
