-- F984 · baixa da tarefa e do prazo fatal pela data do To Do (decisão do Paulo de 01.12.2026).
-- Quando o "Concluir em" da tarefa do caso muda no To Do (casos.todo_prazo, gravado pela sincronização):
--  1) a tarefa de anotação (andamento_tarefas sem título) com data ANTERIOR à nova data é concluída;
--  2) o prazo fatal (casos.prazo com carimbo [PRAZO dd.mm.aaaa]) que a nova data ultrapassa só é dado por cumprido
--     se o PJe registrou juntada de petição entre a anotação do prazo e o vencimento; sem isso o prazo fica no caso
--     e o Meu Dia pergunta "Cumprido?" (ronda.cumprido). Nos dois casos ronda.cumprido guarda o Desfazer.
create or replace function public.caso_cumprimento_pelo_todo()
returns trigger language plpgsql set search_path = public as $$
declare
  d date := new.todo_prazo;
  carimbo andamentos%rowtype;
  junt andamentos%rowtype;
begin
  if d is null or d is not distinct from old.todo_prazo then return new; end if;
  update andamento_tarefas set concluida_em = now()
   where caso_id = new.id and titulo is null and concluida_em is null
     and coalesce(natureza, '') <> 'fatal' and lembrar_em >= date '2026-12-01' and lembrar_em < d;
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

drop trigger if exists caso_cumprimento_pelo_todo on public.casos;
create trigger caso_cumprimento_pelo_todo before update of todo_prazo on public.casos
  for each row execute function public.caso_cumprimento_pelo_todo();
