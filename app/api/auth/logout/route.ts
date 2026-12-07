import { NextResponse } from 'next/server';
import { opcionesCookie } from '@/lib/auth/server';
import { SESSION_COOKIE } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function POST() {
  const respuesta = NextResponse.json({ ok: true });
  respuesta.cookies.set(SESSION_COOKIE, '', { ...opcionesCookie(0) });
  return respuesta;
}
