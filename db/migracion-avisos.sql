-- Agenda Entrepreguntas — mails de confirmación y recordatorios, y opción de capital.
-- Pegar todo en Supabase → SQL Editor → New query → Run. Se corre una sola vez.

-- 1) Columnas para saber qué mails ya salieron.
alter table agenda_reservas add column if not exists mail_confirmacion timestamptz;
alter table agenda_reservas add column if not exists mail_24h timestamptz;
alter table agenda_reservas add column if not exists mail_1h timestamptz;
alter table agenda_reservas add column if not exists cancelada boolean not null default false;

-- Las reservas que ya existían no reciben confirmación nueva (ya se agendaron antes).
update agenda_reservas set mail_confirmacion = now() where mail_confirmacion is null and creado < now();

-- 2) Opción de capital en la Sesión de diagnóstico.
update agenda_eventos
set preguntas = replace(
  preguntas::text,
  '"Cuento con capital para invertir en mi negocio"',
  '"Cuento con capital para invertir en mi negocio (de $2000 a $3000 USD)"'
)::jsonb
where slug = 'diagnostico';

-- 3) Cada 5 minutos, Supabase le avisa a la app que revise si hay recordatorios para mandar.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('agenda-recordatorios')
where exists (select 1 from cron.job where jobname = 'agenda-recordatorios');

select cron.schedule(
  'agenda-recordatorios',
  '*/5 * * * *',
  $$ select net.http_get(
       url := 'https://agenda-entrepreguntas-oficial.vercel.app/api/recordatorios',
       timeout_milliseconds := 60000
     ) $$
);
