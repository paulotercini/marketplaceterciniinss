-- F1564 (29.12.2026, pedido do Paulo): o novo Anotar liga antes do fim do To Do, com chave própria (config_app.anotar_novo = '1').
-- Desligar, sem apagar nada: update config_app set valor = '0' where chave = 'anotar_novo';
insert into public.config_app (chave, valor) values ('anotar_novo', '1') on conflict (chave) do nothing;

create or replace function public.cfg_sensivel(p_chave text) returns boolean
language sql immutable as $$
  select p_chave = 'gh_token' or p_chave = 'crm_transicao' or p_chave like 'push\_%'
      or (p_chave like 'zap\_%' and p_chave <> 'zap_comando')
      or p_chave in ('todo_transicao_ate', 'trava_massa_liberada', 'graph_estado', 'anotar_novo');
$$;

-- Com várias tarefas no caso, a data nova conclui apenas a que passou (Paulo, 29.12.2026, item 2). Corpo da f1338, com duas condições a mais:
-- a data que saiu do próprio CRM (já em casos.prazo) não conclui nada, e a mudada no To Do não alcança a tarefa entre a data antiga e a nova
create or replace function public.caso_cumprimento_pelo_todo() returns trigger
language plpgsql set search_path to 'public' as $function$
declare
  d date := new.todo_prazo;
  carimbo andamentos%rowtype;
  junt andamentos%rowtype;
  cab text := nullif(current_setting('request.headers', true), '');
  novo boolean;
begin
  if d is null or d is not distinct from old.todo_prazo then return new; end if;
  novo := exists (select 1 from config_app where chave = 'anotar_novo' and btrim(valor, '"') = '1');
  if (cab is null or (cab::json ->> 'x-crm-origem') is distinct from 'ponte') and not (novo and d is not distinct from old.prazo) then   -- F1338
    update andamento_tarefas set concluida_em = now()
     where caso_id = new.id and titulo is null and concluida_em is null
       and coalesce(natureza, '') <> 'fatal' and lembrar_em >= date '2026-12-01' and lembrar_em < d
       and (not novo or lembrar_em <= greatest(old.todo_prazo, (now() at time zone 'America/Sao_Paulo')::date));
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
end $function$;

-- O To Do guarda uma data por caso, e a tarefa nova esconderia a que já está lá. Antes de criar ou mudar, essa data vira tarefa do CRM.
-- shortcut: repete a escolha da anotação e das pessoas de todo_virada() (F1560); sai com ela, depois de 04/01/2027
create or replace function public.todo_vira_tarefa(p_caso uuid, p_data date) returns setof public.andamento_tarefas
language plpgsql security invoker set search_path to 'public' as $$
declare
  k casos%rowtype; v_quem uuid[]; v_lista text; v_and uuid; v_raiz uuid; v_pai uuid; v_fatal uuid; q uuid;
begin
  if not (sou_ativo() or auth.role() = 'service_role') or p_data is null then return; end if;   -- a ponte também chama
  select * into k from casos where id = p_caso and fase <> 'encerrado' and excluido is null for update;   -- dois cliques ao mesmo tempo: um por vez
  -- a data do To Do que o CRM já trocou ou concluiu, e a ponte ainda não levou, não conta
  if k.id is null or (k.prazo is distinct from p_data and (k.todo_prazo is distinct from p_data
    or (jsonb_typeof(k.ronda->'despacho') = 'object' and k.ronda->'despacho'->>'prazo' is not distinct from k.prazo::text
      and (k.prazo is null or k.ronda->'despacho'->>'todo' is null)))) then return; end if;
  if exists (select 1 from andamento_tarefas t where t.caso_id = k.id and t.concluida_em is null and t.natureza <> 'fatal' and t.lembrar_em = p_data) then return; end if;
  -- o prazo fatal que só está carimbado na anotação continua fatal: a tarefa nasce com essa natureza, na anotação do carimbo
  if k.prazo is not distinct from p_data then
    select a.id into v_fatal from andamentos a where a.caso_id = k.id and a.excluir is not true
      and position('[PRAZO ' || to_char(p_data, 'DD.MM.YYYY') || ']' in a.texto) > 0 order by a.criado_em desc limit 1;
    if v_fatal is not null and exists (select 1 from andamento_tarefas t where t.caso_id = k.id and t.concluida_em is null and t.natureza = 'fatal' and t.lembrar_em = p_data) then return; end if;
  end if;

  select coalesce(array_agg(a.colaborador_id order by a.colaborador_id), '{}') into v_quem
    from atribuicoes a join colaboradores c on c.id = a.colaborador_id and c.ativo where a.caso_id = k.id;
  if v_quem = '{}' then
    v_lista := coalesce(k.mover_para, k.origem_lista, '');
    v_quem := array[coalesce(
      (select c.id from colaboradores c where c.ativo and lower(split_part(c.nome, ' ', 1)) = lower(coalesce(substring(v_lista from '^☕\s*(\S+)'), case when v_lista ~* '^\W*marcos\W*$' then 'marcos' end)) order by c.nome limit 1),
      (select id from colaboradores where papel = 'admin' and ativo order by nome limit 1))];
  end if;

  select a.id into v_and from andamentos a left join colaboradores c on c.id = a.autor_id
    where a.caso_id = k.id and a.excluir is not true and coalesce(c.papel, '') <> 'assistente_ia'
      and a.origem in ('app', 'todo', 'whatsapp', 'mcp', 'indicar') and char_length(btrim(a.texto)) > 2
      and a.texto !~ '^(↳ |✔ |📅 |🗓 Véspera|INSS · |CNIS (do dossiê lido|inserido no CRM)|Declaração de Benefícios (do dossiê )?lida )'
      and position('[PRAZO ' in a.texto) = 0
      -- a anotação da tarefa recém-criada, que ainda não foi ao To Do, é de outra providência
      and not exists (select 1 from andamento_tarefas t where t.andamento_id = a.id and t.concluida_em is null and t.todo_lembrar is null)
    order by a.criado_em desc limit 1;
  v_raiz := v_and;
  for i in 1..20 loop
    select p.id into v_pai from andamentos a join andamentos p on p.id = a.responde_a and p.caso_id = k.id and p.excluir is not true and p.origem not in ('pat', 'pje', 'crps', 'dou', 'djen') where a.id = v_raiz;
    exit when v_pai is null; v_raiz := v_pai;
  end loop;
  if v_fatal is not null then v_raiz := v_fatal; v_and := null; end if;
  foreach v_pai in array array[v_and, null] loop   -- uma linha por pessoa em cada anotação
    exit when not exists (select 1 from andamento_tarefas t where t.andamento_id = v_raiz and t.colaborador_id = any(v_quem));
    v_raiz := v_pai;
  end loop;
  foreach q in array v_quem loop
    return query insert into andamento_tarefas (andamento_id, caso_id, colaborador_id, lembrar_em, natureza, oque, caminho, todo_lembrar)
      values (v_raiz, k.id, q, p_data, case when v_fatal is null then 'compromisso' else 'fatal' end, case when v_raiz is null then case when v_fatal is null then 'Verificar o caso' else 'Prazo fatal' end end, 'virada_todo', p_data) returning *;
  end loop;
end $$;
revoke all on function public.todo_vira_tarefa(uuid, date) from public, anon;
grant execute on function public.todo_vira_tarefa(uuid, date) to authenticated, service_role;
