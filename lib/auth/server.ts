/**
 * Acceso al cliente logueado desde el servidor.
 */
import { cookies } from 'next/headers';
import { getSupabaseServidor } from '../db';
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  verificarSesion,
  type SessionPayload,
} from './session';
import type { ClienteWeb } from '../precios';

export function sanitizarCliente(fila: Record<string, unknown>): ClienteWeb {
  const nombre = typeof fila.nombre === 'string' ? fila.nombre.trim() : '';
  const apellido = typeof fila.apellido === 'string' ? fila.apellido.trim() : '';
  const telefono = typeof fila.telefono === 'string' ? fila.telefono.trim() : '';

  return {
    id: Number(fila.id),
    nombre: nombre || null,
    apellido: apellido || null,
    email: typeof fila.email === 'string' ? fila.email : null,
    telefono: telefono || null,
    domicilio: typeof fila.domicilio === 'string' ? fila.domicilio : null,
    localidad: typeof fila.localidad === 'string' ? fila.localidad : null,
    codigo_postal: typeof fila.codigo_postal === 'string' ? fila.codigo_postal : null,
    descuento_especial: Number(fila.descuento_especial) || 0,
    avatar_url: typeof fila.avatar_url === 'string' ? fila.avatar_url : null,
    activo: fila.activo !== false,
    acceso_web: Boolean(fila.acceso_web),
    perfil_completo: Boolean(nombre && apellido && telefono),
  };
}

export function opcionesCookie(maxAge: number = SESSION_MAX_AGE) {
  const sitio = process.env.NEXT_PUBLIC_SITE_URL || '';
  const secure = sitio
    ? sitio.startsWith('https://')
    : process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}

export async function getSessionPayload(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verificarSesion(store.get(SESSION_COOKIE)?.value);
}

export async function getClienteActual(): Promise<ClienteWeb | null> {
  const session = await getSessionPayload();
  if (!session) return null;

  const db = getSupabaseServidor();
  const { data, error } = await db
    .from('clientes')
    .select('*')
    .eq('id', session.cid)
    .maybeSingle();

  if (error || !data) return null;

  const cliente = sanitizarCliente(data as Record<string, unknown>);
  // Si el administrador desactivó la cuenta, la sesión deja de valer.
  if (!cliente.activo || !cliente.acceso_web) return null;

  return cliente;
}
