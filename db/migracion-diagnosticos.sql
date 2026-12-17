-- Agenda Entrepreguntas — quiz "De la corpo a la consultoría" (/plan).
-- Pegar todo en Supabase → SQL Editor → New query → Run. Se corre una sola vez.

create table if not exists agenda_diagnosticos (
  id serial primary key,
  token text not null unique,
  nombre text not null,
  email text not null,
  whatsapp text,
  instagram text,
  respuestas jsonb not null default '{}'::jsonb,
  prioridad text not null default 'baja',         -- alta | media | baja
  plan jsonb,                                      -- el plan que armó la IA
  generando_desde timestamptz,                     -- para que no se genere dos veces a la vez
  error text,
  mail_plan timestamptz,                           -- cuándo salió el mail con el plan
  reserva_id int references agenda_reservas(id) on delete set null,
  agendo timestamptz,                              -- cuándo agendó la sesión
  contactado timestamptz,                          -- lo marca el setter
  origen text,                                     -- utm_source / utm_campaign del anuncio
  creado timestamptz not null default now()
);
create index if not exists agenda_diagnosticos_creado on agenda_diagnosticos (creado desc);
create index if not exists agenda_diagnosticos_email on agenda_diagnosticos (lower(email));

alter table agenda_diagnosticos enable row level security;
