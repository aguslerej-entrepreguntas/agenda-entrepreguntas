import { sql } from '@/lib/db';
import { noAutorizado } from '@/lib/auth';
import { validarEvento } from '@/lib/validar';

export const dynamic = 'force-dynamic';

export async function GET() {
  const no = await noAutorizado(); if (no) return no;
  return Response.json(await sql`select * from agenda_eventos order by orden, id`);
}

export async function POST(req) {
  const no = await noAutorizado(); if (no) return no;
  try {
    const e = validarEvento(await req.json());
    const [fila] = await sql`
      insert into agenda_eventos (slug, nombre, duracion, intervalo, margen, anticipacion_horas, dias_adelante, max_por_dia, titulo, descripcion, preguntas, activo, orden)
      values (${e.slug}, ${e.nombre}, ${e.duracion}, ${e.intervalo}, ${e.margen}, ${e.anticipacion_horas}, ${e.dias_adelante}, ${e.max_por_dia},
              ${e.titulo}, ${e.descripcion}, ${sql.json(e.preguntas)}, ${e.activo},
              (select coalesce(max(orden), 0) + 1 from agenda_eventos))
      returning *`;
    return Response.json(fila);
  } catch (err) {
    return Response.json({ error: err.code === '23505' ? 'Ya hay un evento con ese link.' : err.message }, { status: 400 });
  }
}
