import { sql } from './db';
import { ocupado } from './google';
import { generarSlots, rangoBusqueda } from './slots';

export async function buscarCloserYEvento(closerSlug, eventoSlug) {
  const [closer] = await sql`select * from agenda_closers where slug = ${String(closerSlug || '').toLowerCase()} and activo`;
  if (!closer) return {};
  const [evento] = eventoSlug
    ? await sql`select * from agenda_eventos where slug = ${String(eventoSlug).toLowerCase()} and activo`
    : await sql`select * from agenda_eventos where activo order by orden, id limit 1`;
  return { closer, evento };
}

export async function slotsLibres(closer, evento, ahora = Date.now()) {
  const { desde, hasta } = rangoBusqueda(evento, ahora);
  const busy = await ocupado(closer.email, desde, hasta);
  return generarSlots({ closer, evento, ocupado: busy, ahora });
}

export function armarTitulo(evento, closer, nombreLead) {
  return (evento.titulo || '{evento} — {lead} y {closer}')
    .replaceAll('{evento}', evento.nombre)
    .replaceAll('{lead}', nombreLead)
    .replaceAll('{closer}', closer.nombre);
}

/** Mismo formato que la descripción de Calendly. */
export function armarDescripcion(evento, nombre, email, respuestas) {
  const l = ['Event Details:', 'Invitee: ' + nombre, 'Invitee Email: ' + email, '', 'Additional details:'];
  for (const r of respuestas) {
    const wa = r.tipo === 'telefono' && r.respuesta ? r.respuesta.replace(/\D/g, '') : '';
    l.push(r.pregunta + ': ' + r.respuesta + (wa ? ' (WhatsApp: https://wa.me/' + wa + ')' : ''));
    l.push('');
  }
  if (evento.descripcion) { l.push('Event Type Description:'); l.push(evento.descripcion); }
  return l.join('\n');
}
