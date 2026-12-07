import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Bloquea el acceso directo del navegador a datos sensibles.
 *
 * La web pública habla con PostgREST a través de los rewrites de Next. El
 * navegador podría intentar escribir directamente (por ejemplo cambiar su
 * descuento o el total de un pedido), así que acá:
 *
 *  - bloqueamos por completo la tabla `clientes`;
 *  - bloqueamos cualquier escritura (POST/PATCH/PUT/DELETE) a `/rest/v1/*`.
 *
 * Las escrituras legítimas (perfil y pedidos) las hace el servidor con
 * `getSupabaseServidor()`, que no pasa por este proxy.
 */

const METODOS_LECTURA = new Set(['GET', 'HEAD', 'OPTIONS']);

// Tablas que la web pública nunca debe leer desde el navegador: tienen datos
// personales o de facturación. El servidor las usa por la vía interna.
const TABLAS_PRIVADAS = ['clientes', 'pedidos_web'];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const tablaPrivada = TABLAS_PRIVADAS.some(
    (tabla) => pathname === `/rest/v1/${tabla}` || pathname.startsWith(`/rest/v1/${tabla}/`)
  );

  if (tablaPrivada) {
    return NextResponse.json(
      { message: 'Acceso no autorizado.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!METODOS_LECTURA.has(request.method.toUpperCase())) {
    return NextResponse.json(
      { message: 'La web pública no permite escribir directamente en la base.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/rest/v1/:path*'],
};
