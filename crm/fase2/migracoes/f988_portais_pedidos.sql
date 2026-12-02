-- F988 · fila do "entrar nos portais" (02.12.2026, pedido do Paulo). O CRM grava o pedido ('entrar') e a
-- extensão de coletas do notebook o lê a cada minuto; quando o portal pede o segundo fator, a extensão grava
-- uma linha 'codigo', o Paulo digita o código no CRM e a extensão o apaga ao ler. 'auto' é o resumo da
-- rodada automática. Nenhuma senha passa por aqui: elas ficam no computador da extensão.
create table if not exists public.portais_pedidos (
  id      uuid primary key default gen_random_uuid(),
  tipo    text not null check (tipo in ('entrar','codigo','auto')),
  portal  text,
  estado  text not null default 'pendente' check (estado in ('pendente','rodando','feito','usado','vencido')),
  codigo  text check (codigo is null or codigo ~ '^[0-9]{4,8}$'),
  detalhe text,
  criado  timestamptz not null default now()
);
create index if not exists portais_pedidos_criado on public.portais_pedidos (criado desc);
alter table public.portais_pedidos enable row level security;
drop policy if exists portais_pedidos_ativo on public.portais_pedidos;
create policy portais_pedidos_ativo on public.portais_pedidos for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
drop policy if exists so_colaborador_ativo on public.portais_pedidos;
create policy so_colaborador_ativo on public.portais_pedidos as restrictive for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
revoke all on public.portais_pedidos from anon;
grant select, insert, update, delete on public.portais_pedidos to authenticated;
