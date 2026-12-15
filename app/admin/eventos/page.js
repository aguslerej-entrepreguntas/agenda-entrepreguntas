import { sql } from '@/lib/db';
import Eventos from '@/components/Eventos';

export default async function EventosPage() {
  const eventos = await sql`select * from agenda_eventos order by orden, id`;
  return <Eventos inicial={JSON.parse(JSON.stringify(eventos))} />;
}
