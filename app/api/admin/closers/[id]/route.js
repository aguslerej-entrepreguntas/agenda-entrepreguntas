import { sql } from '@/lib/db';
import { noAutorizado } from '@/lib/auth';
import { validarCloser } from '@/lib/validar';

export async function PUT(req, { params }) {
  const no = await noAutorizado(); if (no) return no;
  const { id } = await params;
  try {
    const c = validarCloser(await req.json());
    const [fila] = await sql`
      update agenda_closers set slug = ${c.slug}, nombre = ${c.nombre}, email = ${c.email}, zona = ${c.zona},
        horario = ${sql.json(c.horario)}, activo = ${c.activo},
        dias_adelante = ${c.dias_adelante}, max_por_dia = ${c.max_por_dia}, anticipacion_horas = ${c.anticipacion_horas}
      where id = ${Number(id)} returning *`;
    if (!fila) return Response.json({ error: 'No existe' }, { status: 404 });
    return Response.json(fila);
  } catch (e) {
    return Response.json({ error: e.code === '23505' ? 'Ya hay un closer con ese link.' : e.message }, { status: 400 });
  }
}

export async function DELETE(req, { params }) {
  const no = await noAutorizado(); if (no) return no;
  const { id } = await params;
  await sql`delete from agenda_closers where id = ${Number(id)}`;
  return Response.json({ ok: true });
}
