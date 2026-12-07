import { NextResponse } from 'next/server';
import { getSupabaseServidor } from '@/lib/db';
import { getClienteActual, sanitizarCliente } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

function limpiar(valor: unknown, maximo: number): string {
  return typeof valor === 'string' ? valor.trim().slice(0, maximo) : '';
}

export async function POST(request: Request) {
  const cliente = await getClienteActual();
  if (!cliente) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  }

  let cuerpo: Record<string, unknown>;
  try {
    cuerpo = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });
  }

  const nombre = limpiar(cuerpo.nombre, 120);
  const apellido = limpiar(cuerpo.apellido, 120);
  const telefono = limpiar(cuerpo.telefono, 40);
  const domicilio = limpiar(cuerpo.domicilio, 200);
  const localidad = limpiar(cuerpo.localidad, 120);
  const codigoPostal = limpiar(cuerpo.codigo_postal, 20);

  if (!nombre || !apellido || !telefono) {
    return NextResponse.json(
      { error: 'Nombre, apellido y teléfono son obligatorios.' },
      { status: 400 }
    );
  }

  // Solo se actualizan los datos personales: el descuento, el estado y el
  // email los maneja únicamente el administrador / Google.
  const db = getSupabaseServidor();
  const { data, error } = await db
    .from('clientes')
    .update({
      nombre,
      apellido,
      telefono,
      domicilio: domicilio || null,
      localidad: localidad || null,
      codigo_postal: codigoPostal || null,
      actualizado_at: new Date().toISOString(),
    })
    .eq('id', cliente.id)
    .select('*')
    .single();

  if (error || !data) {
    console.error('Error guardando perfil web:', error?.message);
    return NextResponse.json({ error: 'No se pudo guardar el perfil.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, cliente: sanitizarCliente(data as Record<string, unknown>) });
}
