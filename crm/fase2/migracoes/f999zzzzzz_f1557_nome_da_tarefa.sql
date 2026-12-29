-- F1557 · NOME DA TAREFA (modelo de várias tarefas por caso, aprovado pelo Paulo em 29.12.2026).
-- O nome fica em coluna própria: `titulo` continua reservado à tarefa sem anotação e à ponte do Microsoft To Do.
alter table public.andamento_tarefas add column if not exists oque text;
comment on column public.andamento_tarefas.oque is 'F1557: o que fazer, em poucas palavras (nome da tarefa no cartão e nas listas)';

-- o aviso pelo WhatsApp (F1556) passa a dizer o nome da tarefa
create or replace view public.equipe_tarefas with (security_invoker = true) as
  select id, andamento_id, caso_id, null::uuid as cliente_id, colaborador_id, lembrar_em, natureza, coalesce(oque, titulo) as titulo, concluida_em is null as aberta
    from public.andamento_tarefas
  union all
  select id, null, caso_id, cliente_id, particular_de, prazo, 'lembrete', titulo, not coalesce(concluida, false) and excluida_em is null
    from public.tarefas;
revoke all on public.equipe_tarefas from public, anon, authenticated;
