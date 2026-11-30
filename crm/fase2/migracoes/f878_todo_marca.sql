-- Marca do caso no To Do (30.11.2026): tarefas sem correspondente no CRM, para conferência,
-- e cópia do corpo antes da marcação (para desfazer).
create table if not exists public.todo_marca (
  todo_task_id text primary key,
  lista text,
  titulo text,
  situacao text not null,          -- sem_correspondente | marcada
  marca text,
  corpo_antes text,
  gravado_em timestamptz,
  visto_em timestamptz not null default now()
);
alter table public.todo_marca enable row level security;
drop policy if exists todo_marca_ler on public.todo_marca;
create policy todo_marca_ler on public.todo_marca for select to authenticated using ((select sou_ativo()));
drop policy if exists so_colaborador_ativo on public.todo_marca;
create policy so_colaborador_ativo on public.todo_marca as restrictive for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
revoke insert, update, delete on public.todo_marca from anon, authenticated;
