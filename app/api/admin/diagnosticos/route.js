import { sql } from '@/lib/db';
import { noAutorizado } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** Marca o desmarca un diagnóstico como contactado por el setter. */
export async function POST(req) {
  const no = await noAutorizado(); if (no) return no;
  const b = await req.json().catch(() => ({}));
  const id = Math.round(Number(b.id));
  if (!id) return Response.json({ error: 'Falta el id.' }, { status: 400 });
  await sql`update agenda_diagnosticos set contactado = ${b.contactado ? new Date() : null} where id = ${id}`;
  return Response.json({ ok: true });
}
