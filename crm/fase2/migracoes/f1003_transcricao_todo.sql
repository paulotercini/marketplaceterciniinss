-- F1003 · o resumo da gravação de atendimento sem caso vai ao To Do (escrever_todo.levar_transcricoes).
-- As transcrições anteriores a 02/12/2026 não são enviadas.
alter table public.anexos add column if not exists todo_sync boolean not null default false;
update public.anexos set todo_sync = true
  where todo_sync = false and (origem is distinct from 'transcricao' or caso_id is not null or criado_em < '2026-12-02 03:00+00');
create index if not exists anexos_transcricao_todo on public.anexos (criado_em) where origem = 'transcricao' and not todo_sync;
