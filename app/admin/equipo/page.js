import { sql } from '@/lib/db';
import { estadoConexion } from '@/lib/google';
import Equipo from '@/components/Equipo';

export default async function EquipoPage() {
  const [closers, eventos, google] = await Promise.all([
    sql`select * from agenda_closers order by orden, id`,
    sql`select id, slug, nombre, activo from agenda_eventos order by orden, id`,
    estadoConexion(),
  ]);
  return <Equipo inicial={JSON.parse(JSON.stringify(closers))} eventos={JSON.parse(JSON.stringify(eventos))} google={google} />;
}
