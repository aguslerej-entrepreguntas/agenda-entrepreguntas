import crypto from 'crypto';
import { cookies } from 'next/headers';
import { esAdmin } from '@/lib/auth';
import { appUrl, urlConexion } from '@/lib/google';

export async function GET(req) {
  if (!(await esAdmin())) return Response.redirect(new URL('/login', req.url));
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return Response.redirect(new URL('/admin/google?error=' + encodeURIComponent('Faltan GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET en Vercel.'), req.url));
  }
  const state = crypto.randomBytes(16).toString('hex');
  (await cookies()).set('agenda_oauth', state, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 600 });
  return Response.redirect(urlConexion(appUrl(req) + '/api/google/callback', state));
}
