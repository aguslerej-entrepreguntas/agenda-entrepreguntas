-- Agenda Entrepreguntas — máximo de días hacia adelante y de reuniones por día.
-- Pegar todo en Supabase → SQL Editor → New query → Run. Se corre una sola vez.

-- Máximo de reuniones por día de cada evento, por closer (0 = sin límite).
alter table agenda_eventos add column if not exists max_por_dia int not null default 0;

-- Todos los eventos: se puede agendar como máximo hasta dentro de 4 días.
alter table agenda_eventos alter column dias_adelante set default 4;
update agenda_eventos set dias_adelante = 4;
