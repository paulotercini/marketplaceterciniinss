-- F1484 (26.12.2026, decisão do Paulo: "Aplicar tudo"): estrutura da tela Minhas Tarefas.
-- lista: a lista pessoal da tarefa. repetir: {n, un: "u"|"d"|"m", dia}. passada_por: quem passou a tarefa a um colega
-- continua a vê-la. excluida_em: exclusão lógica, com Desfazer. todo_lido: o que a última rodada leu no Microsoft To Do.
alter table public.tarefas
  add column if not exists lista text,
  add column if not exists repetir jsonb,
  add column if not exists passada_por uuid[] not null default '{}',
  add column if not exists excluida_em timestamptz,
  add column if not exists todo_lido jsonb;

drop policy if exists tarefas_visiveis on public.tarefas;
create policy tarefas_visiveis on public.tarefas for select to authenticated
  using (particular_de is null
         or particular_de = (select id from public.colaboradores where auth_id = auth.uid())
         or (select id from public.colaboradores where auth_id = auth.uid()) = any(passada_por));
drop policy if exists tarefas_update on public.tarefas;
create policy tarefas_update on public.tarefas for update to authenticated
  using (particular_de is null
         or particular_de = (select id from public.colaboradores where auth_id = auth.uid())
         or (select id from public.colaboradores where auth_id = auth.uid()) = any(passada_por));

-- A sincronização regrava a tarefa pessoal inteira a cada rodada e desfazia o que se fazia no CRM. Agora vence o campo
-- que MUDOU no To Do desde a rodada anterior; o que não mudou lá fica como está no CRM. Dispara apenas quando
-- todo_lido vem na gravação (a sincronização), antes do a_sem_mudanca (ordem alfabética), para a rodada igual não contar.
create or replace function public.tarefa_do_todo() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.todo_lido is null or old.todo_lido is null then return new; end if;
  new.particular_de := old.particular_de;
  if new.todo_lido->'titulo' is not distinct from old.todo_lido->'titulo' then new.titulo := old.titulo; end if;
  if new.todo_lido->'lista' is not distinct from old.todo_lido->'lista' then new.lista := old.lista; end if;
  if new.todo_lido->'prazo' is not distinct from old.todo_lido->'prazo' then new.prazo := old.prazo; end if;
  if new.todo_lido->'concluida' is not distinct from old.todo_lido->'concluida' or old.excluida_em is not null then
    new.concluida := old.concluida; new.concluida_em := old.concluida_em;
  end if;
  return new;
end $$;
drop trigger if exists a_do_todo on public.tarefas;
create trigger a_do_todo before update of todo_lido on public.tarefas
  for each row execute function public.tarefa_do_todo();
