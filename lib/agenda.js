import { sql } from './db';
import { ocupado } from './google';
import { generarSlots, rangoBusqueda } from './slots';
import { partes } from './tz';

export async function buscarCloserYEvento(closerSlug, eventoSlug) {
  const [closer] = await sql`select * from agenda_closers where slug = ${String(closerSlug || '').toLowerCase()} and activo`;
  if (!closer) return {};
  const [evento] = eventoSlug
    ? await sql`select * from agenda_eventos where slug = ${String(eventoSlug).toLowerCase()} and activo`
    : await sql`select * from agenda_eventos where activo order by orden, id limit 1`;
  return { closer, evento };
}

/** Días que se pueden agendar: el número que trae el link (?dias=7) o, si no, el del closer. */
export function diasAdelante(closer, evento, diasLink) {
  const d = Math.round(Number(diasLink));
  if (d >= 1) return Math.min(d, 60);
  return Number(closer.dias_adelante ?? evento.dias_adelante) || 4;
}

export async function slotsLibres(closer, evento0, ahora = Date.now(), diasLink) {
  const evento = {
    ...evento0,
    dias_adelante: diasAdelante(closer, evento0, diasLink),
    // Horas mínimas entre el momento en que se agenda y la reunión (del closer; si no tiene, la del evento).
    anticipacion_horas: Number(closer.anticipacion_horas ?? evento0.anticipacion_horas) || 0,
  };
  const { desde, hasta } = rangoBusqueda(evento, ahora);
  const busy = await ocupado(closer.email, desde, hasta);
  const slots = generarSlots({ closer, evento, ocupado: busy, ahora });

  // Máximo de calls por día del closer (todas sus reservas hechas desde la agenda): los días llenos no muestran horarios.
  const max = Number(closer.max_por_dia ?? evento.max_por_dia) || 0;
  if (!max || !slots.length) return slots;
  const zona = closer.zona || 'America/Argentina/Buenos_Aires';
  const dia = (t) => { const p = partes(t, zona); return p.y + '-' + p.m + '-' + p.d; };
  const reservas = await sql`
    select inicio from agenda_reservas
    where closer_id = ${closer.id} and not cancelada
      and inicio >= ${new Date(desde - 86400e3)} and inicio <= ${new Date(hasta)}`;
  const cuenta = {};
  for (const r of reservas) { const k = dia(new Date(r.inicio).getTime()); cuenta[k] = (cuenta[k] || 0) + 1; }
  return slots.filter((s) => (cuenta[dia(s)] || 0) < max);
}

// Nombre que va en el título del evento de Google Calendar cuando tiene que ser distinto del que ve el lead.
// El flujo de Tactiq se dispara con el nombre completo de Juli: no acortarlo.
const NOMBRE_EN_TITULO = {
  'julipaisz@gmail.com': 'Julieta Pais Zubizarreta',
};

export function armarTitulo(evento, closer, nombreLead) {
  const nombreCloser = NOMBRE_EN_TITULO[String(closer.email || '').trim().toLowerCase()] || closer.nombre;
  const plantilla = evento.titulo || '{evento} — {lead} y {closer}';
  const titulo = plantilla
    .replaceAll('{evento}', () => evento.nombre)
    .replaceAll('{lead}', () => nombreLead)
    .replaceAll('{closer}', () => nombreCloser);
  return titulo;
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
