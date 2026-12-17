import { after } from 'next/server';
import { sql } from '@/lib/db';
import { generarPlan, linkAgenda } from '@/lib/plan';
import { enviarMailPlan } from '@/lib/mailPlan';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

/**
 * Devuelve el plan. Si todavía no está, lo genera (una sola vez, aunque se recargue la página).
 * Respuestas: { plan, agenda } | { pendiente: true } | { error }
 */
export async function POST(_req, { params }) {
  const { token } = await params;
  const [d] = await sql`select * from agenda_diagnosticos where token = ${String(token || '')}`;
  if (!d) return Response.json({ error: 'No encontramos este diagnóstico.' }, { status: 404 });
  if (d.plan) return Response.json({ plan: d.plan, agenda: linkAgenda(d) });

  // Se toma el turno para generar. Si otro pedido lo está generando, el navegador vuelve a preguntar en unos segundos.
  const tomado = await sql`
    update agenda_diagnosticos set generando_desde = now(), error = null
    where id = ${d.id} and plan is null and (generando_desde is null or generando_desde < now() - interval '100 seconds')
    returning id`;
  if (!tomado.length) return Response.json({ pendiente: true });

  try {
    const plan = await generarPlan(d.nombre, d.respuestas);
    await sql`update agenda_diagnosticos set plan = ${sql.json(plan)}, generando_desde = null where id = ${d.id}`;
    after(async () => {
      try { await enviarMailPlan(d.id); } catch (e) { console.error('mail plan', d.id, e); }
    });
    return Response.json({ plan, agenda: linkAgenda(d) });
  } catch (e) {
    console.error('plan generar', d.id, e);
    await sql`update agenda_diagnosticos set generando_desde = null, error = ${String(e.message).slice(0, 500)} where id = ${d.id}`;
    return Response.json({ error: 'Tuvimos un problema armando tu plan.' }, { status: 500 });
  }
}
