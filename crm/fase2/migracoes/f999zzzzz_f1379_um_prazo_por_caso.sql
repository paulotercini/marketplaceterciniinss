-- F1379 · Um prazo por caso, igual ao Microsoft To Do (pedido do Paulo, 20.12.2026, para a virada de 01/01/2027).
-- A tarefa com data criada por uma porta de quem trabalha (andamento_tarefas.caminho: + Tarefa, Escrever, anotação
-- rápida, WhatsApp, Próximo passo, conector) SUBSTITUI as outras datas abertas do caso: elas são concluídas e guardam
-- em substituida_por a tarefa nova. Nada se apaga. Apagar a tarefa nova (o Desfazer) reabre as substituídas.
-- Ficam fora: subtarefa (pai_id), prazo fatal e as tarefas automáticas sem caminho (honorários, rotinas).
-- Chave: config_app.um_prazo_caso = '0' desliga (sem a chave, ligado).
alter table public.andamento_tarefas add column if not exists substituida_por uuid;
create index if not exists andamento_tarefas_substituida_por on public.andamento_tarefas (substituida_por) where substituida_por is not null;

create or replace function public.um_prazo_substitui() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce((select valor from config_app where chave = 'um_prazo_caso'), '1') = '0' then return new; end if;
  update andamento_tarefas t set concluida_em = now(), substituida_por = new.id
   where t.caso_id = new.caso_id and t.id <> new.id and t.concluida_em is null and t.lembrar_em is not null
     and t.pai_id is null and t.natureza is distinct from 'fatal'
     and t.andamento_id is distinct from new.andamento_id;
  return new;
end $$;
drop trigger if exists um_prazo_substitui on public.andamento_tarefas;
create trigger um_prazo_substitui after insert on public.andamento_tarefas for each row
  when (new.caminho is not null and new.caso_id is not null and new.lembrar_em is not null and new.concluida_em is null
        and new.pai_id is null and new.natureza is distinct from 'fatal')
  execute function public.um_prazo_substitui();

create or replace function public.um_prazo_reabre() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update andamento_tarefas set concluida_em = null, substituida_por = null where substituida_por = old.id;
  return old;
end $$;
drop trigger if exists um_prazo_reabre on public.andamento_tarefas;
create trigger um_prazo_reabre after delete on public.andamento_tarefas for each row execute function public.um_prazo_reabre();

insert into public.config_app (chave, valor) values ('um_prazo_caso', '1') on conflict (chave) do nothing;
