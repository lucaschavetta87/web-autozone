/**
 * Reglas de precios de la web pública.
 *
 * - Visitante sin login: precio minorista.
 * - Cliente web logueado (Google): precio mayorista.
 * - El administrador puede asignar un descuento extra (0 a 100) que se aplica
 *   sobre el precio mayorista y queda guardado en `clientes.descuento_especial`.
 *
 * Estas funciones se usan tanto en el navegador (para mostrar) como en el
 * servidor (para recalcular el pedido). El servidor siempre vuelve a calcular
 * los totales: nunca se confía en el precio que manda el navegador.
 */

export interface ClienteWeb {
  id: number;
  nombre: string | null;
  apellido: string | null;
  email: string | null;
  telefono: string | null;
  domicilio: string | null;
  localidad: string | null;
  codigo_postal: string | null;
  descuento_especial: number;
  avatar_url: string | null;
  activo: boolean;
  acceso_web: boolean;
  perfil_completo?: boolean;
}

export function normalizarDescuento(valor: unknown): number {
  const n = Number(valor);
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

export function esMayorista(cliente: ClienteWeb | null | undefined): boolean {
  return Boolean(cliente && cliente.activo !== false && cliente.acceso_web !== false);
}

export interface PrecioBase {
  precioMinorista?: number | string | null;
  precioMayorista?: number | string | null;
}

/**
 * Devuelve el precio final que corresponde al cliente.
 *
 * Si el producto no tiene precio mayorista cargado se usa el minorista como
 * respaldo, para que un cliente logueado nunca vea $0.
 */
export function calcularPrecio(
  base: PrecioBase,
  cliente: ClienteWeb | null | undefined
): number {
  const minorista = Number(base.precioMinorista);
  const mayorista = Number(base.precioMayorista);

  if (!esMayorista(cliente)) {
    if (Number.isFinite(minorista) && minorista > 0) return Math.round(minorista);
    // Si el producto no tiene precio minorista cargado, mostramos el
    // mayorista antes que un precio en $0.
    return Number.isFinite(mayorista) && mayorista > 0 ? Math.round(mayorista) : 0;
  }

  const baseMayorista =
    Number.isFinite(mayorista) && mayorista > 0
      ? mayorista
      : Number.isFinite(minorista) && minorista > 0
        ? minorista
        : 0;

  const descuento = normalizarDescuento(cliente?.descuento_especial);
  return Math.round(baseMayorista * (1 - descuento / 100));
}

/**
 * Precio de una oferta puntual: nunca cobramos más que la oferta ni más que
 * el precio que le corresponde al cliente.
 */
export function aplicarOferta(precio: number, precioOferta?: number | null): number {
  const oferta = Number(precioOferta);
  if (Number.isFinite(oferta) && oferta > 0) return Math.round(Math.min(precio, oferta));
  return Math.round(precio);
}
