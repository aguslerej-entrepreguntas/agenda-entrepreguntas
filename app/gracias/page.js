import Gracias from '@/components/Gracias';

export const metadata = { title: 'Tu sesión ya fue agendada · Entrepreguntas' };

export default async function GraciasPage({ searchParams }) {
  const sp = await searchParams;
  const txt = (v) => (typeof v === 'string' ? v.slice(0, 80) : '');
  const inicio = Number(sp.inicio) || 0;
  return <Gracias closer={txt(sp.closer)} evento={txt(sp.evento)} inicio={inicio} />;
}
