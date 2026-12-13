-- F1241 · Histórico de edições com Reverter (plano de autonomia, lote 1, aprovado pelo Paulo em 13.12.2026).
-- Uma linha por correção feita na tela: entidade, registro, ação, valor anterior e novo, autor e data.
-- Sem gatilho e sem leitura periódica (Supabase MICRO): a tela grava ao corrigir e lê ao abrir o Histórico.
create table if not exists public.historico_edicoes (
  id uuid primary key default gen_random_uuid(),
  entidade text not null,          -- cliente, caso, processo, documento, tarefa, anotacao, agenda, conversa
  registro_id text not null,
  acao text not null,              -- editar, excluir, restaurar, fundir, mover, reverter...
  campo text,
  antes jsonb,
  depois jsonb,
  autor_id uuid references public.colaboradores(id),
  revertido_em timestamptz,
  criado_em timestamptz not null default now()
);
create index if not exists historico_edicoes_registro on public.historico_edicoes (entidade, registro_id, criado_em desc);
alter table public.historico_edicoes enable row level security;
drop policy if exists so_colaborador_ativo on public.historico_edicoes;
create policy so_colaborador_ativo on public.historico_edicoes for all to authenticated
  using (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo))
  with check (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo));
