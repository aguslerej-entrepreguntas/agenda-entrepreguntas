import crypto from 'crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const COOKIE = 'agenda_admin';

function firma() {
  return crypto.createHmac('sha256', process.env.SESSION_SECRET || 'falta-session-secret').update('admin-v1').digest('hex');
}

export function passwordCorrecta(p) {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real || typeof p !== 'string') return false;
  const a = Buffer.from(p), b = Buffer.from(real);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function iniciarSesion() {
  (await cookies()).set(COOKIE, firma(), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 60,
  });
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE);
}

export async function esAdmin() {
  const v = (await cookies()).get(COOKIE)?.value;
  return !!v && v === firma();
}

/** Para páginas del panel: si no hay sesión, manda al login. */
export async function requireAdmin() {
  if (!(await esAdmin())) redirect('/login');
}

/** Para rutas /api/admin: devuelve una respuesta 401 o null si está todo bien. */
export async function noAutorizado() {
  if (await esAdmin()) return null;
  return Response.json({ error: 'No autorizado' }, { status: 401 });
}
