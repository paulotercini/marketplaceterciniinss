-- F1536 · cópia dos telefones anotados no checklist do To Do, para conferir com a ficha e o WhatsApp (pedido do Paulo, 28.12.2026)
create table if not exists public.todo_telefones (
  id bigint generated always as identity primary key,
  tarefa_id text not null,
  cliente_id uuid references public.clientes(id) on delete cascade,
  lista text,
  numero text not null,
  obs text,
  anotado_em timestamptz,
  concluida boolean not null default false
);
create index if not exists todo_telefones_cliente on public.todo_telefones(cliente_id);
alter table public.todo_telefones enable row level security;
drop policy if exists so_colaborador_ativo on public.todo_telefones;
create policy so_colaborador_ativo on public.todo_telefones for select to authenticated
  using (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo));
