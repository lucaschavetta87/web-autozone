/**
 * Normaliza las URLs de imagenes que vienen de la base.
 *
 * Historicamente se guardaron URLs absolutas con la IP privada del servidor
 * (`http://192.168.100.100:8012/storage/v1/...`). Esa IP no es accesible desde
 * internet y ademas rompe el contenido mixto en HTTPS.
 *
 * Convertimos cualquier URL de storage en una ruta relativa al mismo origen
 * (`/storage/v1/...`), que Next reenvia al proxy interno (ver next.config.ts).
 */
export function normalizarUrlImagen(url?: string | null): string {
  const valor = String(url || '').trim();
  if (!valor) return '';
  if (/^https?:\/\//i.test(valor)) {
    const marcador = '/storage/v1/';
    const indice = valor.indexOf(marcador);
    if (indice > 0) return valor.slice(indice);
  }
  return valor;
}
