-- F1022 · anotação da ficha (sem caso) e ⭐ do cliente sem caso já levadas ao To Do pelo crm-sync
create table if not exists public.todo_notas_cliente (
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  chave      text not null,            -- 'nota:<em da anotação>' ou 'importante'
  criado     timestamptz not null default now(),
  primary key (cliente_id, chave)
);
alter table public.todo_notas_cliente enable row level security;
drop policy if exists todo_notas_cliente_ativo on public.todo_notas_cliente;
create policy todo_notas_cliente_ativo on public.todo_notas_cliente for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
drop policy if exists so_colaborador_ativo on public.todo_notas_cliente;
create policy so_colaborador_ativo on public.todo_notas_cliente as restrictive for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
revoke all on public.todo_notas_cliente from anon;
grant select, insert, update, delete on public.todo_notas_cliente to authenticated;
