-- F1532 · Insumos do escritório (pedido do Paulo, 28.12.2026): a lista do que o escritório usa, o que falta, a compra
-- como tarefa de quem compra e o histórico. Concluir a tarefa da compra devolve o item ao estoque.
create table if not exists public.insumos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  local text,                    -- onde fica: copa, limpeza, papelaria
  quantidade text,               -- quanto comprar
  responsavel_id uuid references public.colaboradores(id) on delete set null,   -- quem compra, em regra
  situacao text not null default 'ok' check (situacao in ('ok','falta')),
  tarefa_id uuid references public.tarefas(id) on delete set null,             -- a tarefa da compra em aberto
  faltou_em timestamptz,
  faltou_por uuid references public.colaboradores(id) on delete set null,
  excluido_em timestamptz,
  criado_em timestamptz not null default now()
);
create index if not exists insumos_tarefa on public.insumos(tarefa_id) where tarefa_id is not null;
create table if not exists public.insumos_mov (
  id uuid primary key default gen_random_uuid(),
  insumo_id uuid not null references public.insumos(id) on delete cascade,
  tipo text not null check (tipo in ('falta','comprado')),
  por uuid references public.colaboradores(id) on delete set null,
  tarefa_id uuid,
  em timestamptz not null default now()
);
create index if not exists insumos_mov_em on public.insumos_mov(em desc);
do $$ declare t text; begin
  foreach t in array array['insumos','insumos_mov'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists so_colaborador_ativo on public.%I', t);
    execute format('create policy so_colaborador_ativo on public.%I for all to authenticated
      using (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo))
      with check (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo))', t);
  end loop;
end $$;

-- A tarefa da compra concluída (no CRM ou em Minhas Tarefas) devolve o item ao estoque e grava o Comprado.
-- A tarefa excluída solta o item, que segue em falta até alguém marcar de novo.
create or replace function public.insumo_da_tarefa() returns trigger
language plpgsql set search_path = '' as $$
declare v_por uuid;
begin
  if new.concluida and not coalesce(old.concluida, false) then
    select id into v_por from public.colaboradores where auth_id = auth.uid();
    insert into public.insumos_mov(insumo_id, tipo, por, tarefa_id)
      select i.id, 'comprado', coalesce(v_por, new.particular_de), new.id from public.insumos i where i.tarefa_id = new.id;
    update public.insumos set situacao = 'ok', tarefa_id = null where tarefa_id = new.id;
  elsif new.excluida_em is not null and old.excluida_em is null then
    update public.insumos set tarefa_id = null where tarefa_id = new.id;
  end if;
  return new;
end $$;
drop trigger if exists z_insumo_da_tarefa on public.tarefas;
create trigger z_insumo_da_tarefa after update of concluida, excluida_em on public.tarefas
  for each row execute function public.insumo_da_tarefa();
