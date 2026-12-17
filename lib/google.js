import crypto from 'crypto';
import { getConfig, setConfig } from './db';

const SCOPES = ['openid', 'email', 'https://www.googleapis.com/auth/calendar'];
const API = 'https://www.googleapis.com/calendar/v3';

export function appUrl(req) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  const h = req.headers;
  return `${h.get('x-forwarded-proto') || 'https'}://${h.get('x-forwarded-host') || h.get('host')}`;
}

export function urlConexion(redirectUri, state) {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  });
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + p;
}

export async function canjearCodigo(code, redirectUri) {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code, redirect_uri: redirectUri, grant_type: 'authorization_code',
      client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Google rechazó la conexión: ' + (j.error_description || j.error));
  if (!j.refresh_token) throw new Error('Google no devolvió el permiso permanente. Volvé a conectar.');
  const email = j.id_token ? JSON.parse(Buffer.from(j.id_token.split('.')[1], 'base64url').toString()).email : '';
  await setConfig('google', {
    email, refresh_token: j.refresh_token,
    access_token: j.access_token, expira: Date.now() + (j.expires_in - 60) * 1000,
  });
  return email;
}

export async function estadoConexion() {
  const g = await getConfig('google');
  return g ? { conectado: true, email: g.email } : { conectado: false };
}

async function accessToken() {
  const g = await getConfig('google');
  if (!g) throw new Error('La agenda no está conectada a Google todavía.');
  if (g.access_token && g.expira > Date.now()) return g.access_token;
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: g.refresh_token, grant_type: 'refresh_token',
      client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error('Se perdió la conexión con Google. Volvé a conectarla desde el panel.');
  await setConfig('google', { ...g, access_token: j.access_token, expira: Date.now() + (j.expires_in - 60) * 1000 });
  return j.access_token;
}

async function api(path, { method = 'GET', body, query } = {}) {
  const token = await accessToken();
  const url = API + path + (query ? '?' + new URLSearchParams(query) : '');
  const r = await fetch(url, {
    method,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const j = r.status === 204 ? {} : await r.json();
  if (!r.ok) {
    const e = new Error(j.error?.message || 'Error de Google Calendar');
    e.status = r.status;
    throw e;
  }
  return j;
}

/** Bloques ocupados de un calendario: [{ini, fin}] en ms. */
export async function ocupado(calendarId, desde, hasta) {
  const j = await api('/freeBusy', {
    method: 'POST',
    body: { timeMin: new Date(desde).toISOString(), timeMax: new Date(hasta).toISOString(), items: [{ id: calendarId }] },
  });
  const cal = j.calendars?.[calendarId];
  if (!cal || cal.errors?.length) {
    throw new Error('No se puede leer el calendario de este closer. Revisá que esté compartido con la cuenta conectada.');
  }
  return (cal.busy || []).map((b) => ({ ini: Date.parse(b.start), fin: Date.parse(b.end) }));
}

/**
 * Permiso real de la cuenta conectada sobre un calendario: writer | reader | freeBusyReader | ninguno.
 * Para saber si se pueden crear eventos, crea uno de prueba en el año 2000 (sin avisos) y lo borra al instante:
 * es lo mismo que hace una reserva, así que no depende de cómo figure el calendario en la lista de Google.
 */
export async function permiso(calendarId) {
  const cal = '/calendars/' + encodeURIComponent(calendarId) + '/events';
  try {
    const ev = await api(cal, {
      method: 'POST',
      query: { sendUpdates: 'none' },
      body: {
        summary: 'Prueba de la agenda (se borra sola)',
        start: { dateTime: '2000-01-01T10:00:00Z' }, end: { dateTime: '2000-01-01T10:05:00Z' },
        transparency: 'transparent', visibility: 'private',
      },
    });
    await api(cal + '/' + encodeURIComponent(ev.id), { method: 'DELETE', query: { sendUpdates: 'none' } }).catch(() => {});
    return 'writer';
  } catch (e) {
    if (e.status !== 403 && e.status !== 404) throw e;
  }
  try { await api(cal, { query: { maxResults: '1' } }); return 'reader'; } catch {}
  try { await ocupado(calendarId, Date.now(), Date.now() + 3600e3); return 'freeBusyReader'; } catch { return 'ninguno'; }
}

const mismoMail = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

/**
 * Crea la reunión en el calendario del closer ya CONFIRMADA, como hace Calendly:
 * el closer figura como asistente "Sí" (no le aparece "¿Vas a asistir?") y el evento ocupa el horario.
 */
export async function crearEvento(calendarId, { titulo, descripcion, inicio, fin, zona, lead }) {
  const base = '/calendars/' + encodeURIComponent(calendarId) + '/events';
  const ev = await api(base, {
    method: 'POST',
    query: { conferenceDataVersion: '1', sendUpdates: 'all' },
    body: {
      summary: titulo,
      description: descripcion,
      start: { dateTime: new Date(inicio).toISOString(), timeZone: zona },
      end: { dateTime: new Date(fin).toISOString(), timeZone: zona },
      attendees: [
        { email: calendarId, responseStatus: 'accepted' },
        { email: lead.email, displayName: lead.nombre },
      ],
      transparency: 'opaque', // ocupado: bloquea el espacio en el calendario del closer
      status: 'confirmed',
      conferenceData: {
        createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: 'hangoutsMeet' } },
      },
      reminders: { useDefault: true },
    },
  });

  // Seguro extra: si Google dejó al closer como "pendiente", se lo marca como aceptado sin mandar mails.
  const yo = (ev.attendees || []).find((a) => a.self || mismoMail(a.email, calendarId));
  if (yo && yo.responseStatus !== 'accepted') {
    try {
      const attendees = ev.attendees.map((a) => (a === yo ? { ...a, responseStatus: 'accepted' } : a));
      const arreglado = await api(base + '/' + encodeURIComponent(ev.id), {
        method: 'PATCH',
        query: { sendUpdates: 'none', conferenceDataVersion: '1' },
        body: { attendees },
      });
      return { ...ev, ...arreglado, hangoutLink: arreglado.hangoutLink || ev.hangoutLink };
    } catch (e) {
      console.error('confirmar closer', ev.id, e.message);
    }
  }
  return ev;
}

/** Evento del calendario del closer, o null si ya no existe. */
export async function obtenerEvento(calendarId, eventId) {
  try {
    return await api('/calendars/' + encodeURIComponent(calendarId) + '/events/' + encodeURIComponent(eventId));
  } catch (e) {
    if (e.status === 404 || e.status === 410) return null;
    throw e;
  }
}
