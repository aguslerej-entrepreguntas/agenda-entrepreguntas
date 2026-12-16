// Envío de mails con Resend (https://resend.com), sin librerías.

export function mailConfigurado() {
  return !!process.env.RESEND_API_KEY;
}

export async function enviarMail({ to, subject, html, text, replyTo }) {
  if (!mailConfigurado()) throw new Error('Falta RESEND_API_KEY en Vercel.');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || 'Entrepreguntas <agenda@entrepreguntas.com>',
      to: [to], subject, html, text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
    cache: 'no-store',
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Resend: ' + (j.message || r.status));
  return j.id;
}
