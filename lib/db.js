import postgres from 'postgres';

const globalForDb = globalThis;

export const sql =
  globalForDb.__agendaSql ||
  postgres(process.env.DATABASE_URL, {
    prepare: false, // necesario con el "Transaction pooler" de Supabase
    ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || '') ? false : 'require',
    max: 3,
    idle_timeout: 20,
  });

if (process.env.NODE_ENV !== 'production') globalForDb.__agendaSql = sql;

export async function getConfig(clave) {
  const rows = await sql`select valor from agenda_config where clave = ${clave}`;
  return rows[0] ? rows[0].valor : null;
}

export async function setConfig(clave, valor) {
  await sql`
    insert into agenda_config (clave, valor, actualizado) values (${clave}, ${sql.json(valor)}, now())
    on conflict (clave) do update set valor = excluded.valor, actualizado = now()`;
}
