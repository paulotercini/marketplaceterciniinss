-- F1338 · + Tarefa em cada anotação (pedido do Paulo, 16 e 17.12.2026).
-- O gatilho da F984 conclui a tarefa de anotação vencida quando o "Concluir em" do caso muda no Microsoft To Do: é a regra
-- do Paulo de 14.12 (mudar ou apagar o Concluir em equivale a concluir). A ponte do CRM (ponte_subtarefas.py) também grava
-- casos.todo_prazo, com a data que ela mesma calculou: essa escrita não é decisão de ninguém e concluía, sem aviso, a tarefa
-- vencida de outra pessoa. A ponte envia o cabeçalho x-crm-origem: ponte apenas na escrita dessa data calculada, e o gatilho
-- deixa de concluir as tarefas vencidas nessa escrita; a guarda do prazo fatal [PRAZO] (o prazo não some, Cumprido?) continua.
create or replace function public.caso_cumprimento_pelo_todo()
returns trigger language plpgsql set search_path = public as $$
declare
  d date := new.todo_prazo;
  carimbo andamentos%rowtype;
  junt andamentos%rowtype;
  cab text := nullif(current_setting('request.headers', true), '');
begin
  if d is null or d is not distinct from old.todo_prazo then return new; end if;
  if cab is null or (cab::json ->> 'x-crm-origem') is distinct from 'ponte' then   -- F1338
    update andamento_tarefas set concluida_em = now()
     where caso_id = new.id and titulo is null and concluida_em is null
       and coalesce(natureza, '') <> 'fatal' and lembrar_em >= date '2026-12-01' and lembrar_em < d;
  end if;
  if old.prazo is null or d <= old.prazo then return new; end if;
  select * into carimbo from andamentos
   where caso_id = new.id and not excluir and texto like '%[PRAZO ' || to_char(old.prazo, 'DD.MM.YYYY') || ']%'
   order by criado_em desc limit 1;
  if carimbo.id is null then return new; end if;            -- data comum do To Do: segue a regra antiga
  select * into junt from andamentos
   where caso_id = new.id and origem = 'pje' and texto ilike '%juntada de peti%'
     and criado_em >= carimbo.criado_em and criado_em < (old.prazo + 1)::timestamp at time zone 'America/Sao_Paulo'
   order by criado_em limit 1;
  if junt.id is not null then
    update andamento_tarefas set concluida_em = now()
     where andamento_id = carimbo.id and concluida_em is null;
    new.ronda := coalesce(new.ronda, '{}'::jsonb) || jsonb_build_object('cumprido', jsonb_build_object(
      'por', 'pje', 'prazo', old.prazo, 'todo', d, 'juntada', left(junt.texto, 160), 'em', now()));
  else
    new.prazo := old.prazo;                                  -- o prazo fatal não some pelo adiamento
    new.ronda := coalesce(new.ronda, '{}'::jsonb) || jsonb_build_object('cumprido', jsonb_build_object(
      'por', 'pergunta', 'prazo', old.prazo, 'todo', d, 'em', now()));
  end if;
  return new;
end $$;
