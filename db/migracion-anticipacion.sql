-- Agenda Entrepreguntas — horas mínimas de anticipación por closer, y aviso al closer cuando el lead rechaza.
-- Pegar todo en Supabase → SQL Editor → New query → Run. Se corre una sola vez.

alter table agenda_closers add column if not exists anticipacion_horas int not null default 18;

-- Todos los closers que ya existen: los horarios aparecen recién 18 horas después del momento en que se agenda.
update agenda_closers set anticipacion_horas = 18;

-- Para saber si ya se le avisó al closer que el lead rechazó la invitación.
alter table agenda_reservas add column if not exists rechazo_avisado timestamptz;
