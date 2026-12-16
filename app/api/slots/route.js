import { buscarCloserYEvento, slotsLibres } from '@/lib/agenda';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const p = new URL(req.url).searchParams;
  try {
    const { closer, evento } = await buscarCloserYEvento(p.get('closer'), p.get('evento'));
    if (!closer || !evento) return Response.json({ error: 'Este link no está activo.' }, { status: 404 });
    const slots = await slotsLibres(closer, evento, Date.now(), p.get('dias'));
    return Response.json({ slots });
  } catch (e) {
    console.error('slots', e);
    return Response.json({ error: 'No pudimos cargar los horarios. Probá de nuevo en un rato.' }, { status: 500 });
  }
}
