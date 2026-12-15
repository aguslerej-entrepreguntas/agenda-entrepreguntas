import { notFound, redirect } from 'next/navigation';
import { buscarCloserYEvento } from '@/lib/agenda';

export const dynamic = 'force-dynamic';

export default async function CloserPage({ params, searchParams }) {
  const { closer: slug } = await params;
  const sp = await searchParams;
  const { closer, evento } = await buscarCloserYEvento(slug);
  if (!closer || !evento) notFound();
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === 'string') q.set(k, v);
  redirect(`/${closer.slug}/${evento.slug}${q.size ? '?' + q : ''}`);
}
