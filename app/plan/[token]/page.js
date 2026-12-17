import '../plan-v2.css';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { linkAgenda } from '@/lib/plan';
import Pixel from '@/components/Pixel';
import PlanResultado from '@/components/PlanResultado';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Tu plan personalizado · Entrepreguntas' };

export default async function PlanTokenPage({ params }) {
  const { token } = await params;
  const [d] = await sql`select token, nombre, email, prioridad, plan, respuestas from agenda_diagnosticos where token = ${String(token || '')}`;
  if (!d) notFound();
  return (
    <>
      <Pixel />
      <PlanResultado token={d.token} nombre={d.nombre} objetivo={d.respuestas?.objetivo} planInicial={d.plan} agendaInicial={d.plan ? linkAgenda(d) : ''} />
    </>
  );
}
