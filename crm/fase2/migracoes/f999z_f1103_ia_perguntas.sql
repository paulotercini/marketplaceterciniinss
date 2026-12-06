-- F1103 · perguntas rápidas da barra Pergunte à IA (Paulo, 06.12.2026): não ficam na tela, ficam no banco;
-- a mesma pergunta sobre o mesmo caso ou cliente, feita em até 24 h, reaproveita a resposta.
create table if not exists public.ia_perguntas (
  id         uuid primary key default gen_random_uuid(),
  caso_id    uuid references public.casos(id) on delete cascade,
  cliente_id uuid references public.clientes(id) on delete cascade,
  autor_id   uuid references public.colaboradores(id),
  chave      text not null,
  pergunta   text not null,
  resposta   text not null,
  criado_em  timestamptz not null default now(),
  check (caso_id is not null or cliente_id is not null)
);
create index if not exists ia_perguntas_chave on public.ia_perguntas (chave, criado_em desc);
alter table public.ia_perguntas enable row level security;
drop policy if exists ia_perguntas_ativo on public.ia_perguntas;
create policy ia_perguntas_ativo on public.ia_perguntas for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
drop policy if exists so_colaborador_ativo on public.ia_perguntas;
create policy so_colaborador_ativo on public.ia_perguntas as restrictive for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
revoke all on public.ia_perguntas from anon;
grant select, insert on public.ia_perguntas to authenticated;
