/**
 * Firma y verificación de la cookie de sesión.
 *
 * Es un token propio (payload + HMAC-SHA256) para no depender de Supabase Auth
 * ni de librerías externas. El navegador no puede leerlo (HttpOnly) ni modificarlo
 * sin conocer AUTH_SECRET.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'az_session';
export const OAUTH_STATE_COOKIE = 'az_oauth_state';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 días

export interface SessionPayload {
  /** id del cliente en la tabla `clientes` */
  cid: number;
  /** expiración en milisegundos */
  exp: number;
}

function obtenerSecreto(): string {
  const secreto = process.env.AUTH_SECRET;
  if (!secreto || secreto.length < 16) {
    throw new Error(
      'Falta AUTH_SECRET (o es demasiado corto). Configuralo en las variables de entorno.'
    );
  }
  return secreto;
}

function aBase64Url(buffer: Buffer): string {
  return buffer.toString('base64url');
}

export function firmarSesion(payload: SessionPayload): string {
  const cuerpo = aBase64Url(Buffer.from(JSON.stringify(payload), 'utf8'));
  const firma = createHmac('sha256', obtenerSecreto()).update(cuerpo).digest();
  return `${cuerpo}.${aBase64Url(firma)}`;
}

export function verificarSesion(token: string | null | undefined): SessionPayload | null {
  if (!token) return null;
  const partes = token.split('.');
  if (partes.length !== 2) return null;

  const [cuerpo, firmaRecibida] = partes;
  if (!cuerpo || !firmaRecibida) return null;

  const esperada = createHmac('sha256', obtenerSecreto()).update(cuerpo).digest();
  const recibida = Buffer.from(firmaRecibida, 'base64url');
  if (recibida.length !== esperada.length) return null;
  if (!timingSafeEqual(recibida, esperada)) return null;

  try {
    const payload = JSON.parse(Buffer.from(cuerpo, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload || typeof payload.cid !== 'number' || typeof payload.exp !== 'number') {
      return null;
    }
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function generarState(): string {
  return randomBytes(24).toString('base64url');
}
