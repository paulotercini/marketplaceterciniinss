-- F990 · a tarefa do prazo fatal (F326) era recusada pelo banco: a regra da natureza só aceitava compromisso e lembrete.
alter table public.andamento_tarefas drop constraint if exists andamento_tarefas_natureza_ck;
alter table public.andamento_tarefas add constraint andamento_tarefas_natureza_ck
  check (natureza = any (array['compromisso'::text, 'lembrete'::text, 'fatal'::text]));
