/**
 * Cliente de Supabase para el servidor (Route Handlers).
 *
 * Usa la URL interna del proxy para que las escrituras no pasen por el
 * navegador. La clave es la misma clave pública que ya usa la web; el proxy
 * interno la reenvía a PostgREST.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let clienteCache: SupabaseClient | null = null;

export function getSupabaseServidor(): SupabaseClient {
  if (clienteCache) return clienteCache;

  // Importante: el servidor siempre escribe contra el proxy interno. Si
  // usáramos NEXT_PUBLIC_SUPABASE_URL (que puede ser el dominio público de la
  // web) las escrituras volverían a entrar por `proxy.ts` y serían bloqueadas.
  const url = process.env.SUPABASE_INTERNAL_URL || 'http://192.168.100.100:8012';

  const key =
    process.env.SUPABASE_SERVICE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';

  if (!url || !key) {
    throw new Error(
      'Faltan SUPABASE_INTERNAL_URL/NEXT_PUBLIC_SUPABASE_URL o la clave de Supabase en el servidor.'
    );
  }

  clienteCache = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { 'x-client-info': 'web-autozone-server' } },
  });

  return clienteCache;
}
