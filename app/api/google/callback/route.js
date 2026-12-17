import { cookies } from 'next/headers';
import { esAdmin } from '@/lib/auth';
import { appUrl, canjearCodigo } from '@/lib/google';
import { BASE } from '@/lib/base';

export async function GET(req) {
  const url = new URL(req.url);
  const base = appUrl(req) + BASE;
  const volver = (q) => Response.redirect(base + '/admin/google?' + q);
  if (!(await esAdmin())) return Response.redirect(base + '/login');

  const jar = await cookies();
  const state = jar.get('agenda_oauth')?.value;
  jar.delete('agenda_oauth');
  if (url.searchParams.get('error')) return volver('error=' + encodeURIComponent('Cancelaste la conexión con Google.'));
  if (!state || state !== url.searchParams.get('state')) return volver('error=' + encodeURIComponent('La conexión venció. Probá de nuevo.'));

  try {
    const email = await canjearCodigo(url.searchParams.get('code'), base + '/api/google/callback');
    return volver('ok=' + encodeURIComponent(email));
  } catch (e) {
    return volver('error=' + encodeURIComponent(e.message));
  }
}
