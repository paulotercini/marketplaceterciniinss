-- F1107 · a estrela Importante de cada tarefa, comum a toda a equipe (pedido do Paulo, 06.12.2026)
alter table public.andamento_tarefas add column if not exists importante boolean not null default false;
