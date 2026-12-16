import { procesarRecordatorios } from '@/lib/avisos';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Lo llama Supabase cada 5 minutos (ver db/migracion-avisos.sql).
// Es seguro llamarlo de más: cada recordatorio sale una sola vez y solo cuando corresponde.
export async function GET(req) {
  const clave = process.env.CRON_SECRET;
  if (clave && req.headers.get('authorization') !== 'Bearer ' + clave) {
    return Response.json({ error: 'No autorizado' }, { status: 401 });
  }
  try {
    return Response.json(await procesarRecordatorios());
  } catch (e) {
    console.error('recordatorios', e);
    return Response.json({ error: e.message }, { status: 500 });
  }
}
