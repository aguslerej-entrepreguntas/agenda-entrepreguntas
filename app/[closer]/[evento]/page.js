import { notFound } from 'next/navigation';
import { buscarCloserYEvento } from '@/lib/agenda';
import Reserva from '@/components/Reserva';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { closer: c, evento: e } = await params;
  const { closer, evento } = await buscarCloserYEvento(c, e);
  if (!closer || !evento) return { title: 'Agenda · Entrepreguntas' };
  return { title: `${evento.nombre} con ${closer.nombre} · Entrepreguntas` };
}

export default async function EventoPage({ params, searchParams }) {
  const { closer: c, evento: e } = await params;
  const sp = await searchParams;
  const { closer, evento } = await buscarCloserYEvento(c, e);
  if (!closer || !evento) notFound();

  // Si viene del quiz (/plan), las respuestas que ya dio no se le vuelven a preguntar.
  const diag = typeof sp.diag === 'string' ? sp.diag.slice(0, 60) : '';
  const prefResp = {};
  if (diag) {
    const [d] = await sql`select * from agenda_diagnosticos where token = ${diag}`.catch(() => []);
    if (d) {
      const desde = { whatsapp: d.whatsapp, instagram: d.instagram, objetivo: d.respuestas?.objetivo, inversion: d.respuestas?.inversion };
      for (const q of evento.preguntas || []) {
        const v = String(desde[q.id] || '').trim();
        if (!v) continue;
        if (q.tipo === 'opciones' || q.tipo === 'desplegable') {
          // Las opciones del evento se pueden haber editado en el panel: se busca la que empieza igual.
          const op = (q.opciones || []).find((o) => o === v || o.startsWith(v.slice(0, 40)));
          if (op) prefResp[q.id] = op;
        } else {
          prefResp[q.id] = v;
        }
      }
    }
  }

  return (
    <Reserva
      closer={{ slug: closer.slug, nombre: closer.nombre }}
      evento={{
        slug: evento.slug, nombre: evento.nombre, duracion: evento.duracion,
        descripcion: evento.descripcion, preguntas: evento.preguntas,
      }}
      prefill={{ nombre: typeof sp.nombre === 'string' ? sp.nombre : '', email: typeof sp.email === 'string' ? sp.email : '', respuestas: prefResp, diag }}
      dias={typeof sp.dias === 'string' ? sp.dias : ''}
    />
  );
}
