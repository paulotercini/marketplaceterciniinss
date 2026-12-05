-- F1090 · Claude dentro do caso (05.12.2026, decisão do Paulo: "As duas, separadas por tipo").
-- Cada linha é uma fala da conversa do caso com o Claude. Pergunta e leitura têm resposta imediata pela
-- função caso_claude ('pendente' até a resposta chegar). Pedido de peça ou parecer fica 'na_fila' até o
-- Colaborador Claude entregar pelo conector (pedidos_crm e entregar_pedido_crm).
create table if not exists public.caso_claude_msgs (
  id        uuid primary key default gen_random_uuid(),
  caso_id   uuid not null references public.casos(id) on delete cascade,
  autor_id  uuid references public.colaboradores(id),
  papel     text not null check (papel in ('pergunta','resposta','pedido')),
  titulo    text,
  texto     text not null default '',
  estado    text not null default 'pronto' check (estado in ('pronto','pendente','erro','na_fila','entregue')),
  pai_id    uuid references public.caso_claude_msgs(id) on delete cascade,
  criado_em timestamptz not null default now()
);
create index if not exists caso_claude_msgs_caso on public.caso_claude_msgs (caso_id, criado_em);
create index if not exists caso_claude_msgs_fila on public.caso_claude_msgs (estado) where estado = 'na_fila';
alter table public.caso_claude_msgs enable row level security;
drop policy if exists caso_claude_msgs_ativo on public.caso_claude_msgs;
create policy caso_claude_msgs_ativo on public.caso_claude_msgs for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
drop policy if exists so_colaborador_ativo on public.caso_claude_msgs;
create policy so_colaborador_ativo on public.caso_claude_msgs as restrictive for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
revoke all on public.caso_claude_msgs from anon;
grant select, insert, update, delete on public.caso_claude_msgs to authenticated;
