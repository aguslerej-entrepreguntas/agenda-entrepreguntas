import { sql } from '@/lib/db';
import { noAutorizado } from '@/lib/auth';
import { validarEvento } from '@/lib/validar';

export async function PUT(req, { params }) {
  const no = await noAutorizado(); if (no) return no;
  const { id } = await params;
  try {
    const e = validarEvento(await req.json());
    const [fila] = await sql`
      update agenda_eventos set slug = ${e.slug}, nombre = ${e.nombre}, duracion = ${e.duracion}, intervalo = ${e.intervalo},
        margen = ${e.margen}, anticipacion_horas = ${e.anticipacion_horas}, dias_adelante = ${e.dias_adelante}, max_por_dia = ${e.max_por_dia},
        titulo = ${e.titulo}, descripcion = ${e.descripcion}, preguntas = ${sql.json(e.preguntas)}, activo = ${e.activo}
      where id = ${Number(id)} returning *`;
    if (!fila) return Response.json({ error: 'No existe' }, { status: 404 });
    return Response.json(fila);
  } catch (err) {
    return Response.json({ error: err.code === '23505' ? 'Ya hay un evento con ese link.' : err.message }, { status: 400 });
  }
}

export async function DELETE(req, { params }) {
  const no = await noAutorizado(); if (no) return no;
  const { id } = await params;
  await sql`delete from agenda_eventos where id = ${Number(id)}`;
  return Response.json({ ok: true });
}
