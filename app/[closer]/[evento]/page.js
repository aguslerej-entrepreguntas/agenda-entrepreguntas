import { notFound } from 'next/navigation';
import { buscarCloserYEvento } from '@/lib/agenda';
import Reserva from '@/components/Reserva';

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

  return (
    <Reserva
      closer={{ slug: closer.slug, nombre: closer.nombre }}
      evento={{
        slug: evento.slug, nombre: evento.nombre, duracion: evento.duracion,
        descripcion: evento.descripcion, preguntas: evento.preguntas,
      }}
      prefill={{ nombre: typeof sp.nombre === 'string' ? sp.nombre : '', email: typeof sp.email === 'string' ? sp.email : '' }}
      dias={typeof sp.dias === 'string' ? sp.dias : ''}
    />
  );
}
