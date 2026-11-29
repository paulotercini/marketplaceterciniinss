-- F862 · o CRM grava no Microsoft To Do a anotação e a nova data (ordem do Paulo de 29.11.2026, proposta 2 da
-- análise dos vídeos de trabalho; antecipa o fim do "somente leitura até 31/12").
--
-- 1) andamentos.ao_todo: só a anotação escrita por uma pessoa (Escrever, Anotar, Sem novidade) vai ao corpo da
--    tarefa. As notas do sistema (fusão, dossiê lido, resumo do WhatsApp, Claude) ficam com false e não vão.
-- 2) casos.prazo mudado por um usuário do CRM, num caso com tarefa no To Do, vira despacho pendente
--    (ronda.despacho.prazo, todo nulo): a ponte_despacho.py leva a data ao "Concluir em" da tarefa antes da
--    sincronização seguinte. A própria sincronização (service_role) não dispara o gatilho.

alter table public.andamentos add column if not exists ao_todo boolean not null default false;
create index if not exists andamentos_ao_todo on public.andamentos (criado_em) where ao_todo and not todo_sync;

create or replace function public.caso_prazo_ao_todo()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.todo_task_id is null or new.prazo is null or new.prazo is not distinct from old.prazo then return new; end if;
  if coalesce(auth.role(), '') <> 'authenticated' then return new; end if;
  new.ronda := jsonb_set(coalesce(new.ronda, '{}'::jsonb), '{despacho}',
    (coalesce(new.ronda->'despacho', '{}'::jsonb) - 'todo' - 'todo_falha' - 'concluido')
    || jsonb_build_object('prazo', new.prazo, 'em', now(), 'por', (select id from colaboradores where auth_id = auth.uid() limit 1)));
  return new;
end $$;

drop trigger if exists caso_prazo_ao_todo on public.casos;
create trigger caso_prazo_ao_todo before update of prazo on public.casos
  for each row execute function public.caso_prazo_ao_todo();
