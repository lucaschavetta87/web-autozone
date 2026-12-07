import { NextResponse } from 'next/server';
import { getSupabaseServidor } from '@/lib/db';
import { getClienteActual } from '@/lib/auth/server';
import { aplicarOferta, calcularPrecio, normalizarDescuento } from '@/lib/precios';

export const dynamic = 'force-dynamic';

interface Variedad {
  id?: string;
  nombre?: string;
  codigo?: string;
  imagen_url?: string;
}

interface ItemEntrada {
  id?: number | string;
  cantidad?: number | string;
  variedad?: Variedad | null;
}

interface CuerpoPedido {
  nombre?: string;
  telefono?: string;
  email?: string;
  metodo_envio?: string;
  direccion?: string;
  localidad?: string;
  domicilio?: string;
  codigo_postal?: string;
  transporte?: string;
  vendedor?: string;
  items?: ItemEntrada[];
}

function texto(valor: unknown, maximo: number): string {
  return typeof valor === 'string' ? valor.trim().slice(0, maximo) : '';
}

function textoOpcional(valor: unknown, maximo: number): string | null {
  const limpio = texto(valor, maximo);
  return limpio || null;
}

export async function POST(request: Request) {
  let cuerpo: CuerpoPedido;
  try {
    cuerpo = (await request.json()) as CuerpoPedido;
  } catch {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });
  }

  const items = Array.isArray(cuerpo.items) ? cuerpo.items : [];
  if (items.length === 0) {
    return NextResponse.json({ error: 'El pedido está vacío.' }, { status: 400 });
  }
  if (items.length > 100) {
    return NextResponse.json({ error: 'El pedido tiene demasiados productos.' }, { status: 400 });
  }

  const cliente = await getClienteActual();

  // El perfil es obligatorio para comprar con cuenta de Google.
  if (cliente && !cliente.perfil_completo) {
    return NextResponse.json(
      { error: 'Completá tu perfil antes de confirmar el pedido.', perfil_incompleto: true },
      { status: 403 }
    );
  }

  const ids: number[] = [];
  const cantidades = new Map<number, number>();

  for (const item of items) {
    const id = Number(item?.id);
    const cantidad = Math.floor(Number(item?.cantidad));
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ error: 'Producto inválido.' }, { status: 400 });
    }
    if (!Number.isFinite(cantidad) || cantidad <= 0 || cantidad > 999) {
      return NextResponse.json({ error: 'Cantidad inválida.' }, { status: 400 });
    }
    ids.push(id);
    cantidades.set(id, (cantidades.get(id) || 0) + cantidad);
  }

  const db = getSupabaseServidor();
  const idsUnicos = Array.from(new Set(ids));

  const [{ data: stock, error: errorStock }, { data: ofertas, error: errorOfertas }] =
    await Promise.all([
      db
        .from('stock')
        .select('id, nombre, precio_minorista, precio_mayorista, imagen_url, variedades')
        .in('id', idsUnicos),
      db
        .from('portada_web')
        .select('stock_id, precio_oferta')
        .eq('tipo', 'oferta')
        .eq('activo', true)
        .in('stock_id', idsUnicos),
    ]);

  if (errorStock) {
    console.error('Error leyendo stock para el pedido:', errorStock.message);
    return NextResponse.json({ error: 'No se pudo leer el catálogo.' }, { status: 500 });
  }

  // Si la tabla de portada no está disponible seguimos sin ofertas.
  if (errorOfertas) {
    console.warn('No se pudieron leer las ofertas:', errorOfertas.message);
  }

  const productosPorId = new Map<number, Record<string, unknown>>();
  (stock || []).forEach((fila) => {
    productosPorId.set(Number((fila as Record<string, unknown>).id), fila as Record<string, unknown>);
  });

  const ofertaPorId = new Map<number, number>();
  (ofertas || []).forEach((fila) => {
    const registro = fila as Record<string, unknown>;
    if (registro.stock_id == null) return;
    const precio = Number(registro.precio_oferta);
    if (Number.isFinite(precio) && precio > 0) {
      ofertaPorId.set(Number(registro.stock_id), precio);
    }
  });

  const productosServidor: Array<{
    producto: { id: number; nombre: string; precio: number; img: string };
    cantidad: number;
    variedad: Variedad | null;
    vendedor: string | null;
  }> = [];

  let total = 0;

  for (const itemEntrada of items) {
    const id = Number(itemEntrada.id);
    const producto = productosPorId.get(id);

    if (!producto) {
      return NextResponse.json(
        { error: 'Uno de los productos ya no está disponible.' },
        { status: 400 }
      );
    }

    const cantidad = Math.floor(Number(itemEntrada.cantidad));
    const precioBase = calcularPrecio(
      {
        precioMinorista: producto.precio_minorista as number | null,
        precioMayorista: producto.precio_mayorista as number | null,
      },
      cliente
    );
    const precio = aplicarOferta(precioBase, ofertaPorId.get(id) ?? null);

    // La variedad se busca en la base: no confiamos en nombres del navegador.
    let variedad: Variedad | null = null;
    const variedades = Array.isArray(producto.variedades)
      ? (producto.variedades as Variedad[])
      : [];
    const variedadId = itemEntrada.variedad?.id;
    if (variedadId != null) {
      const encontrada = variedades.find((v) => String(v?.id) === String(variedadId));
      if (encontrada) {
        variedad = {
          id: String(encontrada.id),
          nombre: encontrada.nombre,
          codigo: encontrada.codigo,
          imagen_url: encontrada.imagen_url,
        };
      }
    }

    const subtotal = precio * cantidad;
    total += subtotal;

    productosServidor.push({
      producto: {
        id,
        nombre: String(producto.nombre || 'Producto'),
        precio,
        img: String(producto.imagen_url || ''),
      },
      cantidad,
      variedad,
      vendedor: textoOpcional(cuerpo.vendedor, 120),
    });
  }

  const nombre = texto(cuerpo.nombre, 120);
  const telefono = texto(cuerpo.telefono, 40);
  if (!nombre || !telefono) {
    return NextResponse.json(
      { error: 'Ingresá tu nombre y teléfono.' },
      { status: 400 }
    );
  }

  const metodoEnvio = cuerpo.metodo_envio === 'envio' ? 'envio' : 'retiro';
  const direccion = texto(cuerpo.direccion, 300) || (metodoEnvio === 'envio' ? '' : 'Retiro en local');

  if (metodoEnvio === 'envio' && !direccion) {
    return NextResponse.json({ error: 'Ingresá la dirección de envío.' }, { status: 400 });
  }

  const emailPedido = cliente?.email || textoOpcional(cuerpo.email, 160);
  const descuento = cliente ? normalizarDescuento(cliente.descuento_especial) : 0;

  const { data: pedido, error: errorInsert } = await db
    .from('pedidos_web')
    .insert([
      {
        nombre,
        telefono,
        cliente_id: cliente?.id ?? null,
        cliente_email: emailPedido,
        descuento,
        metodo_envio: metodoEnvio,
        direccion,
        productos: productosServidor,
        total,
        estado: 'pendiente',
        vendedor: textoOpcional(cuerpo.vendedor, 120),
        localidad: textoOpcional(cuerpo.localidad, 120),
        domicilio: textoOpcional(cuerpo.domicilio, 200),
        codigo_postal: textoOpcional(cuerpo.codigo_postal, 20),
        transporte: textoOpcional(cuerpo.transporte, 80),
      },
    ])
    .select('id, total, cliente_id, descuento')
    .single();

  if (errorInsert || !pedido) {
    console.error('Error guardando pedido web:', errorInsert?.message);
    return NextResponse.json({ error: 'No se pudo guardar el pedido.' }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    pedido,
    productos: productosServidor,
  });
}
