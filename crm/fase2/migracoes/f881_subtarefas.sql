-- F881 · Tarefas e subtarefas do caso (plano "modelo Todoist", aprovado pelo Paulo em 29.11.2026).
-- A tarefa com título nasce no quadro "Tarefas do caso"; pai_id faz a subtarefa (até três níveis, limite no app).
-- A subtarefa com data vira tarefa própria no Microsoft To Do (ponte_subtarefas.py), com a marca
-- "CRM · caso <8> · tarefa <8>" no corpo; todo_lembrar guarda a data da última sincronia para saber quem mudou.
alter table public.andamento_tarefas
  add column if not exists pai_id uuid references public.andamento_tarefas(id) on delete cascade,
  add column if not exists titulo text,
  add column if not exists todo_task_id text,
  add column if not exists todo_list_id text,
  add column if not exists todo_lembrar date;
create index if not exists andamento_tarefas_pai_idx on public.andamento_tarefas(pai_id);
create index if not exists andamento_tarefas_caso_titulo_idx on public.andamento_tarefas(caso_id) where titulo is not null;
