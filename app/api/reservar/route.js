import { after } from 'next/server';
import { sql } from '@/lib/db';
import { BASE } from '@/lib/base';
import { enviarConfirmacion, enviarAvisoCloser } from '@/lib/avisos';
import { crearEvento } from '@/lib/google';
import { buscarCloserYEvento, slotsLibres, armarTitulo, armarDescripcion } from '@/lib/agenda';

export const dynamic = 'force-dynamic';

const error = (msg, status = 400) => Response.json({ error: msg }, { status });

export async function POST(req) {
  const b = await req.json().catch(() => null);
  if (!b) return error('Datos inválidos.');

  const nombre = String(b.nombre || '').trim().slice(0, 120);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  const inicio = Number(b.inicio);
  const resp = b.respuestas || {};
  if (!nombre) return error('Falta tu nombre.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error('Revisá tu email.');
  if (!inicio) return error('Elegí un horario.');

  try {
    const { closer, evento } = await buscarCloserYEvento(b.closer, b.evento);
    if (!closer || !evento) return error('Este link no está activo.', 404);

    const respuestas = [];
    for (const q of evento.preguntas || []) {
      const v = String(resp[q.id] ?? '').trim().slice(0, 3000);
      if (q.requerida && !v) return error('Falta responder: ' + q.texto.split('\n').pop());
      if (v && (q.tipo === 'desplegable' || (q.tipo === 'opciones' && !q.otro)) && !q.opciones.includes(v)) {
        return error('Revisá la respuesta a: ' + q.texto.split('\n').pop());
      }
      if (v && q.tipo === 'telefono') {
        const d = v.replace(/\D/g, '');
        if (!v.startsWith('+') || d.length < 8 || d.length > 15) return error('Revisá el número de ' + q.texto.split('\n').pop() + '.');
      }
      respuestas.push({ id: q.id, tipo: q.tipo, pregunta: q.texto, respuesta: v });
    }

    // Se vuelve a chequear contra el calendario en el momento de reservar.
    const libres = await slotsLibres(closer, evento, Date.now(), b.dias);
    if (!libres.includes(inicio)) return error('Ese horario se acaba de ocupar. Elegí otro, por favor.', 409);

    const fin = inicio + evento.duracion * 60e3;
    const [choque] = await sql`
      select id from agenda_reservas
      where closer_id = ${closer.id} and inicio < ${new Date(fin)} and fin > ${new Date(inicio)}
        and creado > now() - interval '10 minutes'`;
    if (choque) return error('Ese horario se acaba de ocupar. Elegí otro, por favor.', 409);

    // Si viene del quiz (/plan), el closer ve el link al plan en el evento.
    const diag = String(b.diag || '').slice(0, 60);
    const [d] = diag
      ? await sql`select id, token from agenda_diagnosticos where token = ${diag}`.catch(() => [])
      : await sql`select id, token from agenda_diagnosticos where lower(email) = ${email} and creado > now() - interval '30 days' order by creado desc limit 1`.catch(() => []);
    let descripcion = armarDescripcion(evento, nombre, email, respuestas);
    if (d && process.env.APP_URL) descripcion = `Plan del diagnóstico (quiz): ${process.env.APP_URL.replace(/\/$/, '')}${BASE}/plan/${d.token}\n\n` + descripcion;

    const ev = await crearEvento(closer.email, {
      titulo: armarTitulo(evento, closer, nombre),
      descripcion,
      inicio, fin, zona: closer.zona,
      lead: { nombre, email },
    });

    const [fila] = await sql`
      insert into agenda_reservas
        (closer_id, evento_id, closer_nombre, evento_nombre, inicio, fin, lead_nombre, lead_email, lead_zona, respuestas, google_event_id, meet_link)
      values
        (${closer.id}, ${evento.id}, ${closer.nombre}, ${evento.nombre}, ${new Date(inicio)}, ${new Date(fin)},
         ${nombre}, ${email}, ${String(b.zona || '').slice(0, 60)}, ${sql.json(respuestas)}, ${ev.id || null}, ${ev.hangoutLink || null})
      returning id`;
    if (d) await sql`update agenda_diagnosticos set reserva_id = ${fila.id}, agendo = now() where id = ${d.id}`.catch((e) => console.error('diag agendo', e.message));
    // Si reserva con menos de un día de anticipación, el recordatorio de 24 h no se manda (ya le llega la confirmación).
    if (inicio - Date.now() < 26 * 3600e3) {
      await sql`update agenda_reservas set mail_24h = now() where id = ${fila.id}`.catch((e) => console.error('mail_24h', e.message));
    }

    // El mail de confirmación al lead y el aviso al closer salen después de responderle al lead, para que no espere.
    after(async () => {
      try { await enviarConfirmacion(fila.id); } catch (e) { console.error('confirmacion', fila.id, e); }
      try { await enviarAvisoCloser(fila.id); } catch (e) { console.error('aviso closer', fila.id, e); }
    });

    return Response.json({ ok: true, inicio, meet: ev.hangoutLink || '' });
  } catch (e) {
    console.error('reservar', e);
    return error('No pudimos agendar la reunión. Probá de nuevo o escribinos.', 500);
  }
}
