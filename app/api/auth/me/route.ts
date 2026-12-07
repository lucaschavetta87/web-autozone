import { NextResponse } from 'next/server';
import { getClienteActual } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const cliente = await getClienteActual();
  return NextResponse.json(
    { cliente },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}
