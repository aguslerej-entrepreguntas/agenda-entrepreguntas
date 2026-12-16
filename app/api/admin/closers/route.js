import { sql } from '@/lib/db';
import { noAutorizado } from '@/lib/auth';
import { validarCloser } from '@/lib/validar';

export const dynamic = 'force-dynamic';

export async function GET() {
  const no = await noAutorizado(); if (no) return no;
  return Response.json(await sql`select * from agenda_closers order by orden, id`);
}

export async function POST(req) {
  const no = await noAutorizado(); if (no) return no;
  try {
    const c = validarCloser(await req.json());
    const [fila] = await sql`
      insert into agenda_closers (slug, nombre, email, zona, horario, activo, dias_adelante, max_por_dia, anticipacion_horas, orden)
      values (${c.slug}, ${c.nombre}, ${c.email}, ${c.zona}, ${sql.json(c.horario)}, ${c.activo}, ${c.dias_adelante}, ${c.max_por_dia}, ${c.anticipacion_horas},
              (select coalesce(max(orden), 0) + 1 from agenda_closers))
      returning *`;
    return Response.json(fila);
  } catch (e) {
    return Response.json({ error: e.code === '23505' ? 'Ya hay un closer con ese link.' : e.message }, { status: 400 });
  }
}
