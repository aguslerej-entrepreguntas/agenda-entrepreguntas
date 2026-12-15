import { sql } from '@/lib/db';
import { noAutorizado } from '@/lib/auth';
import { permiso } from '@/lib/google';

export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const no = await noAutorizado(); if (no) return no;
  const { id } = await params;
  const [c] = await sql`select email from agenda_closers where id = ${Number(id)}`;
  if (!c) return Response.json({ error: 'No existe' }, { status: 404 });
  try {
    return Response.json({ permiso: await permiso(c.email) });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
