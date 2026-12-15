-- Agenda Entrepreguntas — tablas y datos iniciales.
-- Pegar todo en Supabase → SQL Editor → New query → Run.
-- Se puede usar el mismo proyecto de Supabase del CRM: estas tablas empiezan con "agenda_" y no tocan nada del CRM.

create table if not exists agenda_config (
  clave text primary key,
  valor jsonb not null,
  actualizado timestamptz not null default now()
);

create table if not exists agenda_closers (
  id serial primary key,
  slug text not null unique,
  nombre text not null,
  email text not null,
  zona text not null default 'America/Argentina/Buenos_Aires',
  horario jsonb not null default '{}'::jsonb,
  activo boolean not null default true,
  orden int not null default 0,
  creado timestamptz not null default now()
);

create table if not exists agenda_eventos (
  id serial primary key,
  slug text not null unique,
  nombre text not null,
  duracion int not null default 45,
  intervalo int not null default 30,
  margen int not null default 0,
  anticipacion_horas int not null default 3,
  dias_adelante int not null default 14,
  titulo text not null default '{evento} — {lead} y {closer}',
  descripcion text not null default '',
  preguntas jsonb not null default '[]'::jsonb,
  activo boolean not null default true,
  orden int not null default 0,
  creado timestamptz not null default now()
);

create table if not exists agenda_reservas (
  id serial primary key,
  closer_id int references agenda_closers(id) on delete set null,
  evento_id int references agenda_eventos(id) on delete set null,
  closer_nombre text,
  evento_nombre text,
  inicio timestamptz not null,
  fin timestamptz not null,
  lead_nombre text not null,
  lead_email text not null,
  lead_zona text,
  respuestas jsonb not null default '[]'::jsonb,
  google_event_id text,
  meet_link text,
  creado timestamptz not null default now()
);
create index if not exists agenda_reservas_inicio on agenda_reservas (inicio desc);

-- Las tablas solo se usan desde el servidor de la app (no desde el navegador).
alter table agenda_config enable row level security;
alter table agenda_closers enable row level security;
alter table agenda_eventos enable row level security;
alter table agenda_reservas enable row level security;

-- ───────────── Datos iniciales ─────────────

insert into agenda_closers (slug, nombre, email, horario, orden) values
  ('agus',  'Agus',    'aguslerej@gmail.com',
   '{"1":[["09:00","18:30"]],"2":[["09:00","18:30"]],"3":[["09:00","18:30"]],"4":[["09:00","18:30"]],"5":[["09:00","18:30"]],"6":[["09:00","18:30"]]}', 1),
  ('lean',  'Leandro', 'leandrobenitomkt@gmail.com',
   '{"1":[["09:00","18:30"]],"2":[["09:00","18:30"]],"3":[["09:00","18:30"]],"4":[["09:00","18:30"]],"5":[["09:00","18:30"]]}', 2),
  ('joaco', 'Joaquín', 'joaquinromera99@gmail.com',
   '{"1":[["09:00","18:30"]],"2":[["09:00","18:30"]],"3":[["09:00","18:30"]],"4":[["09:00","18:30"]],"5":[["09:00","18:30"]]}', 3),
  ('juli',  'Juli',    'julipaisz@gmail.com',
   '{"1":[["09:00","18:30"]],"2":[["09:00","18:30"]],"3":[["09:00","18:30"]],"4":[["09:00","18:30"]],"5":[["09:00","18:30"]]}', 4)
on conflict (slug) do nothing;

insert into agenda_eventos (slug, nombre, duracion, intervalo, titulo, descripcion, preguntas, orden) values (
  'diagnostico',
  'Sesión de diagnóstico',
  45, 30,
  'Sesión de diagnóstico — {lead} y {closer}',
  'Esta es una llamada para hacer un diagnóstico de tu negocio y entender si cualificaría para implementar nuestro mecanismo de marketing.',
  $json$[
    {"id":"objetivo","texto":"¿Cuál es el nivel de ingreso mensual que quisieras consolidar en los próximos 4 meses con tu conocimiento?","tipo":"opciones","requerida":true,"otro":false,
     "opciones":["2.000-3.000 USD","3.000-5.000 USD","5.000-10.000USD","+10.000 USD"]},
    {"id":"ingresos","texto":"¿Cuáles son los ingresos mensuales y recurrentes de tu negocio? (en caso de no tener negocio, completá con tu profesión actual)","tipo":"opciones","requerida":true,"otro":false,
     "opciones":["No tengo fuente ingresos","De $200 a $1000 USD","De $1000 a $2000 USD","De $2000 a $5000 USD","Más de $5000 USD"]},
    {"id":"antiguedad","texto":"Hace cuanto tus servicios están activos (trabajando con clientes)?","tipo":"opciones","requerida":true,"otro":true,
     "opciones":["Todavia no tengo servicios activos (no tengo clientes)","Menos de 1 año","Entre 1 y 3 años","Más de 3 años"]},
    {"id":"aquien","texto":"Detalla brevemente ¿A quién ayudas y cómo los ayudas? ","tipo":"texto_largo","requerida":true},
    {"id":"inversion","texto":"Este proceso requiere de una inversion en consultoria y anuncios para su implementación.\nEn caso de que podamos trabajar juntos\n¿Cuánto estás dispuesto a invertir en un proceso de 4 meses para aumentar el volumen de clientes y facturación de tu negocio?","tipo":"opciones","requerida":true,"otro":false,
     "opciones":["Cuento con capital para invertir en mi negocio","Puedo acceder o conseguir financiación (plan de pagos, tarjetas de credito, prestamos de amigos, familiares, etc)","No tengo intenciones de invertir ni de conseguir financiación"]},
    {"id":"decisor","texto":"¿Sos la unica persona que toma decisiones estratégicas y de inversión para tu negocio?","tipo":"desplegable","requerida":true,
     "opciones":["Si, soy la unica persona","Tengo que consultar con mi pareja/ socio/ inversor/ familiar (en ese caso, por favor que esté presente en la llamada)"]},
    {"id":"whatsapp","texto":"Whatsapp","tipo":"telefono","requerida":true},
    {"id":"instagram","texto":"¿Tu usuario de Instagram? Por ej: @entrepreguntas_","tipo":"texto","requerida":true},
    {"id":"compromiso","texto":"Alguien del equipo va a estar contactándote por telefono para terminar de confirmar la reunion. Te comprometes a presentarte en la fecha y hora elegidos en el calendario? Entendemos que sos una persona integra que respeta su tiempo y el nuestro.","tipo":"opciones","requerida":true,"otro":false,
     "opciones":["Si, pueden llamarme antes de la llamada y me comprometo a asistir en el horario programado"]}
  ]$json$::jsonb,
  1
) on conflict (slug) do nothing;
