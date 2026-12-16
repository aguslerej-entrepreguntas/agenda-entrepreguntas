-- Agenda Entrepreguntas — días hacia adelante y máximo de calls por día, por closer.
-- Pegar todo en Supabase → SQL Editor → New query → Run. Se corre una sola vez.

alter table agenda_closers add column if not exists dias_adelante int not null default 4;
alter table agenda_closers add column if not exists max_por_dia int not null default 3;

-- Todos los closers que ya existen: hasta 4 días adelante y máximo 3 calls por día.
update agenda_closers set dias_adelante = 4, max_por_dia = 3;
