-- F1032 · anotações do corpo da tarefa pessoal do Microsoft To Do, exibidas no painel lateral
alter table public.tarefas add column if not exists anotacoes_todo jsonb not null default '[]'::jsonb;
