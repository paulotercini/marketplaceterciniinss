-- F974 · anotações da tarefa pessoal no painel lateral
alter table public.tarefas add column if not exists anotacoes jsonb not null default '[]'::jsonb;
