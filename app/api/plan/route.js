import { sql } from '@/lib/db';
import { limpiarRespuestas, calificar, nuevoToken } from '@/lib/plan';

export const dynamic = 'force-dynamic';

const error = (msg, status = 400) => Response.json({ error: msg }, { status });

/** Guarda el diagnóstico (el lead queda registrado aunque después falle la IA) y devuelve el token del plan. */
export async function POST(req) {
  const b = await req.json().catch(() => null);
  if (!b) return error('Datos inválidos.');
  if (b.web) return Response.json({ token: nuevoToken() }); // campo trampa para bots

  const nombre = String(b.nombre || '').trim().slice(0, 120);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  const whatsapp = String(b.whatsapp || '').trim().slice(0, 30);
  let instagram = String(b.instagram || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[/?].*$/, '').slice(0, 60);
  if (instagram && !instagram.startsWith('@')) instagram = '@' + instagram;
  const d = whatsapp.replace(/\D/g, '');

  if (!nombre) return error('Completá tu nombre.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error('Revisá tu email.');
  if (!whatsapp.startsWith('+') || d.length < 8 || d.length > 15) return error('Revisá tu número de WhatsApp.');
  if (instagram.length < 2) return error('Completá tu usuario de Instagram.');

  const { respuestas, error: errResp } = limpiarRespuestas(b.respuestas);
  if (errResp) return error(errResp);

  const origen = String(b.origen || '').slice(0, 200) || null;

  try {
    // Si manda el mismo diagnóstico dos veces seguidas, se reutiliza el primero.
    const [previo] = await sql`
      select token from agenda_diagnosticos
      where lower(email) = ${email} and creado > now() - interval '15 minutes' and respuestas = ${sql.json(respuestas)}
      order by creado desc limit 1`;
    if (previo) return Response.json({ token: previo.token });

    const token = nuevoToken();
    await sql`
      insert into agenda_diagnosticos (token, nombre, email, whatsapp, instagram, respuestas, prioridad, origen)
      values (${token}, ${nombre}, ${email}, ${whatsapp}, ${instagram}, ${sql.json(respuestas)}, ${calificar(respuestas)}, ${origen})`;
    return Response.json({ token });
  } catch (e) {
    console.error('plan guardar', e);
    return error('No pudimos guardar tus respuestas. Probá de nuevo en un minuto.', 500);
  }
}
