// Mail al lead con su plan personalizado.
import { sql } from './db';
import { enviarMail, mailConfigurado } from './mail';
import { linkAgenda } from './plan';
import { BASE } from './base';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const primerNombre = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const CIERRE = 'Esta oferta tranquilamente se puede vender. Pero siempre es mejor revisarla con un asesor antes de salir a quemar tu red de contactos o de hacer cualquier cosa en redes. Agendá una sesión de diagnóstico: es 100% gratuita.';
const miles = (n) => Number(n || 0).toLocaleString('es-AR');
const base = () => (process.env.APP_URL || '').replace(/\/$/, '');

function boton(href, texto, color) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 4px"><tr><td style="background:${color};border-radius:10px">
<a href="${esc(href)}" style="display:inline-block;padding:13px 22px;color:#ffffff;font-weight:bold;font-size:15px;text-decoration:none">${esc(texto)}</a>
</td></tr></table>`;
}

export function armarMailPlan(d) {
  const p = d.plan;
  const urlPlan = `${base()}${BASE}/plan/${d.token}`;
  const agenda = linkAgenda(d);
  const urlAgenda = agenda ? base() + agenda : '';
  const nombre = primerNombre(d.nombre);

  const html = `<!doctype html><html><body style="margin:0;background:#F6F6FB;font-family:Arial,Helvetica,sans-serif;color:#14152B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F6FB;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px">
<tr><td style="font-size:22px;font-weight:bold;color:#2E3BEA;padding:0 4px 14px">entrepreguntas<span style="color:#FF6A2B">.</span></td></tr>
<tr><td style="background:#ffffff;border:1px solid #E3E4EE;border-radius:16px;padding:26px">
<p style="font-size:13px;color:#FF6A2B;font-weight:bold;margin:0 0 6px;text-transform:uppercase;letter-spacing:.05em">Tu plan personalizado</p>
<h1 style="font-size:22px;margin:0 0 14px;line-height:1.3">${esc(p.titulo)}</h1>
<p style="font-size:15px;line-height:1.6;margin:0 0 18px">Hola ${esc(nombre)}, acá está el plan que armamos con tus respuestas. ${esc(p.lectura)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF0FF;border-radius:12px"><tr><td style="padding:14px 16px;font-size:15px;line-height:1.6">
<span style="color:#6B6E85;font-size:13px">A quién venderle</span><br><b>${esc(p.grupo)}</b><br><br>
<span style="color:#6B6E85;font-size:13px">Tu promesa</span><br><b>${esc(p.promesa)}</b><br><br>
<span style="color:#6B6E85;font-size:13px">Tu programa</span><br><b>${esc(p.programa.nombre)}</b> · ${esc(p.programa.meses)} meses · USD ${esc(miles(p.programa.precio_min))} a ${esc(miles(p.programa.precio_max))}
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF1EA;border-radius:12px;margin-top:12px"><tr><td style="padding:14px 16px;font-size:15px;line-height:1.6">
<span style="color:#6B6E85;font-size:13px">Tu principal obstáculo hoy</span><br><b>${esc(p.obstaculo.titulo)}</b><br>${esc(p.obstaculo.texto)}
</td></tr></table>
${boton(urlPlan, 'Ver mi plan completo', '#2E3BEA')}
${urlAgenda ? `<p style="font-size:15px;line-height:1.6;margin:22px 0 0">${esc(CIERRE)}</p>${boton(urlAgenda, 'Agendar mi sesión de diagnóstico gratuita', '#FF6A2B')}` : ''}
<p style="font-size:14px;line-height:1.55;margin:20px 0 0;color:#6B6E85">Si tenés alguna duda, respondé este mail.</p>
</td></tr>
<tr><td style="font-size:12px;color:#6B6E85;padding:14px 4px">Tu experiencia ya vale. Falta que se note afuera.</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    'Tu plan personalizado', p.titulo, '',
    `Hola ${nombre}, acá está el plan que armamos con tus respuestas. ${p.lectura}`, '',
    `A quién venderle: ${p.grupo}`,
    `Tu promesa: ${p.promesa}`,
    `Tu programa: ${p.programa.nombre}, ${p.programa.meses} meses, USD ${miles(p.programa.precio_min)} a ${miles(p.programa.precio_max)}`, '',
    `Tu principal obstáculo hoy: ${p.obstaculo.titulo}. ${p.obstaculo.texto}`, '',
    `Ver el plan completo: ${urlPlan}`,
    urlAgenda ? `\n${CIERRE}\nAgendá tu sesión: ${urlAgenda}` : '', '',
    'Entrepreguntas',
  ].join('\n');

  return { subject: `${nombre}, tu plan para pasar de la corpo a la consultoría`, html, text };
}

export async function enviarMailPlan(id) {
  if (!mailConfigurado()) return;
  const tomado = await sql`update agenda_diagnosticos set mail_plan = now() where id = ${id} and mail_plan is null and plan is not null returning *`;
  const d = tomado[0];
  if (!d) return;
  try {
    const m = armarMailPlan(d);
    await enviarMail({ to: d.email, subject: m.subject, html: m.html, text: m.text, replyTo: process.env.PLAN_REPLY_TO || undefined });
  } catch (e) {
    await sql`update agenda_diagnosticos set mail_plan = null where id = ${id}`;
    throw e;
  }
}
