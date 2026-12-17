// Mails al lead (confirmación, recordatorio 24 h y 1 h antes) y avisos al closer (reunión nueva y rechazo).
import { sql } from './db';
import { enviarMail, mailConfigurado } from './mail';
import { obtenerEvento } from './google';
import { zonaValida } from './tz';

const H = 3600e3;
const ZONA_DEF = 'America/Argentina/Buenos_Aires';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const primerNombre = (n) => String(n || '').trim().split(/\s+/)[0] || '';

function fechas(r) {
  const zona = r.lead_zona && zonaValida(r.lead_zona) ? r.lead_zona : ZONA_DEF;
  const f = (o) => new Intl.DateTimeFormat('es', { timeZone: zona, ...o }).format(new Date(r.inicio));
  const dia = f({ weekday: 'long', day: 'numeric', month: 'long' });
  const hora = f({ hour: '2-digit', minute: '2-digit', hour12: false }) + ' h';
  return { dia: dia.charAt(0).toUpperCase() + dia.slice(1), hora, zona: zona.replace(/_/g, ' ') };
}

function plantilla({ titulo, intro, r, boton, cierre }) {
  const { dia, hora, zona } = fechas(r);
  const meet = r.meet_link;
  const html = `<!doctype html><html><body style="margin:0;background:#F6F6FB;font-family:Arial,Helvetica,sans-serif;color:#14152B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F6FB;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="font-size:22px;font-weight:bold;color:#2E3BEA;padding:0 4px 14px">entrepreguntas<span style="color:#FF6A2B">.</span></td></tr>
<tr><td style="background:#ffffff;border:1px solid #E3E4EE;border-radius:16px;padding:26px">
<h1 style="font-size:21px;margin:0 0 12px;line-height:1.3">${esc(titulo)}</h1>
<p style="font-size:15px;line-height:1.55;margin:0 0 18px;color:#14152B">${intro}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF0FF;border-radius:12px">
<tr><td style="padding:14px 16px;font-size:15px;line-height:1.6">
<b>${esc(r.evento_nombre)}</b><br>
${esc(dia)}, ${esc(hora)}<br>
<span style="color:#6B6E85;font-size:13px">Hora de tu zona (${esc(zona)}) · con ${esc(r.closer_nombre)} · Google Meet</span>
</td></tr></table>
${meet ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 4px"><tr><td style="background:#FF6A2B;border-radius:10px">
<a href="${esc(meet)}" style="display:inline-block;padding:13px 22px;color:#ffffff;font-weight:bold;font-size:15px;text-decoration:none">${esc(boton)}</a>
</td></tr></table>
<p style="font-size:13px;color:#6B6E85;margin:6px 0 0">O entrá desde este link: <a href="${esc(meet)}" style="color:#2E3BEA">${esc(meet)}</a></p>` : ''}
<p style="font-size:14px;line-height:1.55;margin:20px 0 0;color:#14152B">${cierre}</p>
</td></tr>
<tr><td style="font-size:12px;color:#6B6E85;padding:14px 4px">Tu experiencia ya vale. Falta que se note afuera.</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    titulo, '', intro.replace(/<[^>]+>/g, ''), '',
    `${r.evento_nombre}`, `${dia}, ${hora} (hora de tu zona: ${zona})`, `Con ${r.closer_nombre} por Google Meet`,
    meet ? `Link: ${meet}` : '', '', cierre.replace(/<br>/g, '\n').replace(/<[^>]+>/g, ''), '', 'Entrepreguntas',
  ].join('\n');
  return { html, text };
}

const CAMBIO = 'Si necesitás cambiar el horario, respondé este mail y lo coordinamos.';

export function armarMail(tipo, r) {
  const nombre = esc(primerNombre(r.lead_nombre));
  const { dia, hora } = fechas(r);
  if (tipo === 'confirmacion') {
    return {
      subject: `Confirmada: ${r.evento_nombre} con ${r.closer_nombre} · ${dia}, ${hora}`,
      ...plantilla({
        titulo: '¡Tu reunión quedó agendada!',
        intro: `Hola ${nombre}, ya tenés tu lugar. Te esperamos en este horario:`,
        r, boton: 'Link de la reunión',
        cierre: 'Un asesor te va a estar escribiendo por WhatsApp. Si necesitás cambiar el horario, lo podés coordinar directamente con esa persona.<br><br>También te llegó la invitación de Google Calendar a este mail, aceptala para tenerla en tu agenda. Te vamos a recordar la reunión el día antes y 1 hora antes.',
      }),
    };
  }
  if (tipo === 'r24') {
    return {
      subject: `Mañana: ${r.evento_nombre} con ${r.closer_nombre} a las ${hora}`,
      ...plantilla({
        titulo: 'Mañana nos vemos',
        intro: `Hola ${nombre}, te recordamos que mañana tenés tu reunión con ${esc(r.closer_nombre)}:`,
        r, boton: 'Link de la reunión',
        cierre: `Te recomendamos conectarte desde la computadora, en un lugar tranquilo y con unos minutos de anticipación. ${CAMBIO}`,
      }),
    };
  }
  return {
    subject: `En 1 hora: ${r.evento_nombre} con ${r.closer_nombre}`,
    ...plantilla({
      titulo: 'Tu reunión empieza en 1 hora',
      intro: `Hola ${nombre}, en una hora te espera ${esc(r.closer_nombre)}:`,
      r, boton: 'Entrar a la reunión',
      cierre: 'Cuando llegue la hora, tocá el botón y entrás directo a la llamada.',
    }),
  };
}

const COLUMNA = { confirmacion: 'mail_confirmacion', r24: 'mail_24h', r1: 'mail_1h' };

/** Toma el aviso (para que no salga dos veces), lo manda y, si falla, lo libera para reintentar. */
async function enviarAviso(tipo, r) {
  const col = COLUMNA[tipo];
  const tomado = await sql`update agenda_reservas set ${sql(col)} = now() where id = ${r.id} and ${sql(col)} is null returning id`;
  if (!tomado.length) return false;
  try {
    const m = armarMail(tipo, r);
    await enviarMail({ to: r.lead_email, subject: m.subject, html: m.html, text: m.text, replyTo: r.closer_email || undefined });
    return true;
  } catch (e) {
    await sql`update agenda_reservas set ${sql(col)} = null where id = ${r.id}`;
    throw e;
  }
}

export async function enviarConfirmacion(id) {
  if (!mailConfigurado()) return;
  const [r] = await sql`
    select r.*, c.email as closer_email from agenda_reservas r left join agenda_closers c on c.id = r.closer_id where r.id = ${id}`;
  if (r) await enviarAviso('confirmacion', r);
}

/**
 * Manda los recordatorios que correspondan ahora. Lo llama un cron cada 5 minutos.
 * Antes de mandar, revisa el evento en Google: si se canceló no manda nada, y si se movió actualiza el horario.
 */
export async function procesarRecordatorios(ahora = Date.now()) {
  const res = { enviados: 0, cancelados: 0, movidos: 0, errores: [] };
  if (!mailConfigurado()) return { ...res, aviso: 'Falta RESEND_API_KEY' };

  const pendientes = await sql`
    select r.*, c.email as closer_email
    from agenda_reservas r left join agenda_closers c on c.id = r.closer_id
    where not r.cancelada
      and r.inicio > ${new Date(ahora)}
      and r.inicio <= ${new Date(ahora + 24 * H)}
      and (r.mail_24h is null or r.mail_1h is null)
    order by r.inicio limit 50`;

  for (const r0 of pendientes) {
    let r = r0;
    const falta = (x) => new Date(x.inicio).getTime() - ahora;
    const toca24 = (x) => !x.mail_24h && falta(x) <= 24 * H && falta(x) > 2 * H;
    const toca1 = (x) => !x.mail_1h && falta(x) <= 1 * H;
    if (!toca24(r) && !toca1(r)) continue;

    try {
      if (r.google_event_id && r.closer_email) {
        const ev = await obtenerEvento(r.closer_email, r.google_event_id);
        if (!ev || ev.status === 'cancelled') {
          await sql`update agenda_reservas set cancelada = true where id = ${r.id}`;
          res.cancelados++;
          continue;
        }
        const ini = Date.parse(ev.start?.dateTime || ev.start?.date);
        const fin = Date.parse(ev.end?.dateTime || ev.end?.date);
        const meet = ev.hangoutLink || r.meet_link;
        if (ini && ini !== new Date(r.inicio).getTime()) {
          // El closer lo movió: se actualiza y se vuelven a habilitar los recordatorios según el nuevo horario.
          const m24 = ini - ahora > 24 * H ? null : r.mail_24h;
          const m1 = ini - ahora > 1 * H ? null : r.mail_1h;
          await sql`update agenda_reservas set inicio = ${new Date(ini)}, fin = ${new Date(fin || ini)}, meet_link = ${meet},
            mail_24h = ${m24}, mail_1h = ${m1} where id = ${r.id}`;
          const [nuevo] = await sql`select r.*, c.email as closer_email from agenda_reservas r left join agenda_closers c on c.id = r.closer_id where r.id = ${r.id}`;
          r = nuevo;
          res.movidos++;
        } else if (meet !== r.meet_link) {
          r = { ...r, meet_link: meet };
        }
      }

      if (toca1(r)) {
        if (await enviarAviso('r1', r)) res.enviados++;
        // Si ya falta menos de 1 h, el de 24 h no tiene sentido.
        if (!r.mail_24h) await sql`update agenda_reservas set mail_24h = now() where id = ${r.id} and mail_24h is null`;
      } else if (toca24(r)) {
        if (await enviarAviso('r24', r)) res.enviados++;
      }
    } catch (e) {
      console.error('recordatorio', r.id, e);
      res.errores.push({ id: r.id, error: e.message });
    }
  }
  return res;
}

/**
 * Si el lead toca "No" en la invitación de Google Calendar, le avisa por mail al closer (una sola vez)
 * y marca la reserva como cancelada: no se le mandan más recordatorios y libera el cupo del día.
 */
export async function procesarRechazos() {
  const res = { avisados: 0, errores: [] };
  if (!mailConfigurado()) return res;

  const reservas = await sql`
    select r.*, c.email as closer_email, c.zona as closer_zona
    from agenda_reservas r left join agenda_closers c on c.id = r.closer_id
    where not r.cancelada and r.rechazo_avisado is null and r.google_event_id is not null
      and r.inicio > now()
    order by r.inicio limit 60`;

  for (const r of reservas) {
    try {
      if (!r.closer_email) continue;
      const ev = await obtenerEvento(r.closer_email, r.google_event_id);
      if (!ev || ev.status === 'cancelled') {
        // Lo borró el closer: no hace falta avisarle.
        await sql`update agenda_reservas set cancelada = true where id = ${r.id}`;
        continue;
      }
      const lead = (ev.attendees || []).find((a) => (a.email || '').toLowerCase() === r.lead_email.toLowerCase());
      if (lead?.responseStatus !== 'declined') continue;

      const tomado = await sql`update agenda_reservas set rechazo_avisado = now(), cancelada = true
        where id = ${r.id} and rechazo_avisado is null returning id`;
      if (!tomado.length) continue;
      try {
        const m = mailRechazo(r, lead.comment);
        await enviarMail({ to: r.closer_email, subject: m.subject, html: m.html, text: m.text, replyTo: r.lead_email });
        res.avisados++;
      } catch (e) {
        await sql`update agenda_reservas set rechazo_avisado = null, cancelada = false where id = ${r.id}`;
        throw e;
      }
    } catch (e) {
      console.error('rechazo', r.id, e);
      res.errores.push({ id: r.id, error: e.message });
    }
  }
  return res;
}

function mailRechazo(r, comentario) {
  const zona = r.closer_zona && zonaValida(r.closer_zona) ? r.closer_zona : ZONA_DEF;
  const f = (o) => new Intl.DateTimeFormat('es', { timeZone: zona, ...o }).format(new Date(r.inicio));
  let cuando = f({ weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + f({ hour: '2-digit', minute: '2-digit', hour12: false }) + ' h';
  cuando = cuando.charAt(0).toUpperCase() + cuando.slice(1);
  const tel = (r.respuestas || []).find((x) => x.tipo === 'telefono' && x.respuesta)?.respuesta || '';
  const wa = tel ? 'https://wa.me/' + tel.replace(/\D/g, '') : '';

  const subject = `❌ ${r.lead_nombre} no va a asistir: ${r.evento_nombre} del ${cuando}`;
  const filas = [
    ['Lead', esc(r.lead_nombre)],
    ['Email', `<a href="mailto:${esc(r.lead_email)}" style="color:#2E3BEA">${esc(r.lead_email)}</a>`],
    tel ? ['WhatsApp', `<a href="${esc(wa)}" style="color:#2E3BEA">${esc(tel)}</a>`] : null,
    ['Reunión', `${esc(r.evento_nombre)} · ${esc(cuando)}`],
    comentario ? ['Comentario del lead', esc(comentario)] : null,
  ].filter(Boolean);

  const html = `<!doctype html><html><body style="margin:0;background:#F6F6FB;font-family:Arial,Helvetica,sans-serif;color:#14152B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F6FB;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="font-size:22px;font-weight:bold;color:#2E3BEA;padding:0 4px 14px">entrepreguntas<span style="color:#FF6A2B">.</span></td></tr>
<tr><td style="background:#ffffff;border:1px solid #E3E4EE;border-radius:16px;padding:26px">
<h1 style="font-size:20px;margin:0 0 10px;line-height:1.3">${esc(primerNombre(r.lead_nombre))} rechazó la invitación</h1>
<p style="font-size:15px;line-height:1.55;margin:0 0 16px">Hola ${esc(r.closer_nombre)}, el lead tocó <b>"No"</b> en la invitación de Google Calendar. Estos son sus datos para que lo contactes y, si quiere, le ofrezcas otro horario:</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF1EA;border-radius:12px">
${filas.map(([k, v]) => `<tr><td style="padding:8px 14px;font-size:13px;color:#6B6E85;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:8px 14px;font-size:15px">${v}</td></tr>`).join('')}
</table>
<p style="font-size:14px;line-height:1.55;margin:18px 0 0">Ya no le vamos a mandar recordatorios. El evento sigue en tu Google Calendar: si no lo vas a reprogramar, borralo para liberar el horario.</p>
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    `${r.lead_nombre} rechazó la invitación`, '',
    `Hola ${r.closer_nombre}, el lead tocó "No" en la invitación de Google Calendar.`, '',
    `Lead: ${r.lead_nombre}`, `Email: ${r.lead_email}`, tel ? `WhatsApp: ${tel} (${wa})` : '',
    `Reunión: ${r.evento_nombre} · ${cuando}`, comentario ? `Comentario del lead: ${comentario}` : '', '',
    'Ya no le vamos a mandar recordatorios. El evento sigue en tu Google Calendar: si no lo vas a reprogramar, borralo para liberar el horario.',
  ].join('\n');
  return { subject, html, text };
}

/** Fecha y hora de la reunión en la zona del closer. */
function cuandoCloser(r) {
  const zona = r.closer_zona && zonaValida(r.closer_zona) ? r.closer_zona : ZONA_DEF;
  const f = (o) => new Intl.DateTimeFormat('es', { timeZone: zona, ...o }).format(new Date(r.inicio));
  const dia = f({ weekday: 'long', day: 'numeric', month: 'long' });
  return { dia: dia.charAt(0).toUpperCase() + dia.slice(1), hora: f({ hour: '2-digit', minute: '2-digit', hour12: false }) + ' h', zona: zona.replace(/_/g, ' ') };
}

/** Le avisa al closer que tiene una reunión nueva agendada, con día, hora y datos del lead. */
export async function enviarAvisoCloser(id) {
  if (!mailConfigurado()) return;
  const [r] = await sql`
    select r.*, c.email as closer_email, c.zona as closer_zona
    from agenda_reservas r left join agenda_closers c on c.id = r.closer_id where r.id = ${id}`;
  if (!r || !r.closer_email) return;
  const m = mailNuevaReserva(r);
  await enviarMail({ to: r.closer_email, subject: m.subject, html: m.html, text: m.text, replyTo: r.lead_email });
}

function mailNuevaReserva(r) {
  const { dia, hora, zona } = cuandoCloser(r);
  const tel = (r.respuestas || []).find((x) => x.tipo === 'telefono' && x.respuesta)?.respuesta || '';
  const wa = tel ? 'https://wa.me/' + tel.replace(/\D/g, '') : '';
  const resp = (r.respuestas || []).filter((x) => x.respuesta && x.tipo !== 'telefono');
  const preg = (t) => String(t || '').split('\n').pop();

  const subject = `📅 Nueva reunión: ${r.lead_nombre} · ${dia}, ${hora}`;
  const filas = [
    ['Día', esc(dia)],
    ['Hora', `${esc(hora)} <span style="color:#6B6E85;font-size:13px">(${esc(zona)})</span>`],
    ['Reunión', esc(r.evento_nombre)],
    ['Lead', esc(r.lead_nombre)],
    ['Email', `<a href="mailto:${esc(r.lead_email)}" style="color:#2E3BEA">${esc(r.lead_email)}</a>`],
    tel ? ['WhatsApp', `<a href="${esc(wa)}" style="color:#2E3BEA">${esc(tel)}</a>`] : null,
    r.meet_link ? ['Google Meet', `<a href="${esc(r.meet_link)}" style="color:#2E3BEA">${esc(r.meet_link)}</a>`] : null,
  ].filter(Boolean);

  const html = `<!doctype html><html><body style="margin:0;background:#F6F6FB;font-family:Arial,Helvetica,sans-serif;color:#14152B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F6FB;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="font-size:22px;font-weight:bold;color:#2E3BEA;padding:0 4px 14px">entrepreguntas<span style="color:#FF6A2B">.</span></td></tr>
<tr><td style="background:#ffffff;border:1px solid #E3E4EE;border-radius:16px;padding:26px">
<h1 style="font-size:20px;margin:0 0 10px;line-height:1.3">Se te agendó una reunión nueva</h1>
<p style="font-size:15px;line-height:1.55;margin:0 0 16px">Hola ${esc(r.closer_nombre)}, <b>${esc(r.lead_nombre)}</b> agendó una reunión con vos para el <b>${esc(dia.toLowerCase())} a las ${esc(hora)}</b>.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF0FF;border-radius:12px">
${filas.map(([k, v]) => `<tr><td style="padding:8px 14px;font-size:13px;color:#6B6E85;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:8px 14px;font-size:15px">${v}</td></tr>`).join('')}
</table>
${resp.length ? `<h2 style="font-size:15px;margin:20px 0 8px">Respuestas del formulario</h2>
${resp.map((x) => `<p style="font-size:14px;line-height:1.5;margin:0 0 10px"><span style="color:#6B6E85">${esc(preg(x.pregunta))}</span><br>${esc(x.respuesta)}</p>`).join('')}` : ''}
<p style="font-size:14px;line-height:1.55;margin:18px 0 0">El evento ya está confirmado en tu Google Calendar.</p>
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    'Se te agendó una reunión nueva', '',
    `Hola ${r.closer_nombre}, ${r.lead_nombre} agendó una reunión con vos para el ${dia.toLowerCase()} a las ${hora} (${zona}).`, '',
    `Reunión: ${r.evento_nombre}`, `Lead: ${r.lead_nombre}`, `Email: ${r.lead_email}`,
    tel ? `WhatsApp: ${tel} (${wa})` : '', r.meet_link ? `Google Meet: ${r.meet_link}` : '', '',
    ...(resp.length ? ['Respuestas del formulario:', ...resp.map((x) => `- ${preg(x.pregunta)}: ${x.respuesta}`), ''] : []),
    'El evento ya está confirmado en tu Google Calendar.',
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
  return { subject, html, text };
}
