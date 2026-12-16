-- Agenda Entrepreguntas — horas mínimas de anticipación, por closer.
-- Pegar todo en Supabase → SQL Editor → New query → Run. Se corre una sola vez.

alter table agenda_closers add column if not exists anticipacion_horas int not null default 18;

-- Todos los closers que ya existen: los horarios aparecen recién 18 horas después del momento en que se agenda.
update agenda_closers set anticipacion_horas = 18;
