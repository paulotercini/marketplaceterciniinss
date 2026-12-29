-- F1560 (29.12.2026, decisão 4 do Paulo): no dia seguinte ao último do To Do (config_app.todo_transicao_ate, 03/01/2027), cada
-- caso com data no To Do vira uma tarefa do CRM; o caso com pessoa e sem data mantém a pessoa. Nada roda antes da chave.
-- A tarefa se prende à última anotação da equipe, como a tela já mostrava a data do To Do; atribuido_por fica nulo, que é o que
-- cala a menção e o WhatsApp; todo_lembrar igual à data a deixa fora da ponte. O prazo fatal (tarefa fatal ou carimbo) não muda.
-- Desfazer (sem apagar nada): adiar a chave, repetir os dois cron.schedule do schema_disparo.sql e o desta migração, e rodar, nesta ordem
-- (volta a data atual da tarefa, se ela mudou depois da virada ou passou a outra pessoa; o que a equipe já concluiu ou encerrou não volta, e o segundo comando impede que a sincronização o devolva):
--   update casos k set prazo = x.dia from todo_virada_copia c cross join lateral (select coalesce(min(t.lembrar_em) filter (where t.id = any(c.tarefas || c.cobertas)), min(t.lembrar_em)) dia
--     from andamento_tarefas t where t.caso_id = c.caso_id and t.concluida_em is null and t.natureza <> 'fatal') x
--     where c.caso_id = k.id and c.situacao in ('convertido', 'coberto') and x.dia is not null and k.prazo is null and k.fase <> 'encerrado';
--   update casos k set ronda = jsonb_set(coalesce(k.ronda, '{}'), '{despacho}', jsonb_build_object('em', now(), 'prazo', null, 'concluido', true)) from todo_virada_copia c
--     where c.caso_id = k.id and c.desfeito_em is null and c.situacao in ('convertido', 'coberto') and k.prazo is null and k.fase <> 'encerrado'
--     and not exists (select 1 from andamento_tarefas t where t.caso_id = k.id and t.concluida_em is null);
--   update todo_virada_copia set desfeito_em = now() where desfeito_em is null;
--   update andamento_tarefas t set concluida_em = now() from todo_virada_copia c where t.concluida_em is null and (t.id = any(c.tarefas) or (t.caso_id = c.caso_id and t.caminho = 'virada_todo'));
-- Com a chave vencida de novo, a virada refaz os casos desfeitos e reabre as mesmas tarefas.
create table if not exists public.todo_virada_copia (
  caso_id      uuid primary key,
  situacao     text not null check (situacao in ('convertido', 'coberto', 'fatal')),
  prazo        date,
  todo_prazo   date,
  todo_task_id text,
  pessoas      uuid[] not null default '{}',
  tarefas      uuid[] not null default '{}',
  cobertas     uuid[] not null default '{}',   -- as que já existiam na data
  desfeito_em  timestamptz,
  em           timestamptz not null default now()
);
alter table public.todo_virada_copia enable row level security;
drop policy if exists so_colaborador_ativo on public.todo_virada_copia;
create policy so_colaborador_ativo on public.todo_virada_copia as restrictive for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
revoke all on public.todo_virada_copia from public, anon, authenticated, service_role;
grant select on public.todo_virada_copia to service_role;

create or replace function public.todo_virada() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  r record; v_quem uuid[]; v_lista text; v_dono uuid; v_admin uuid; v_fatal boolean; v_data date; v_sit text;
  v_and uuid; v_raiz uuid; v_pai uuid; v_ids uuid[]; v_cob uuid[]; v_desf timestamptz; v_id uuid; q uuid; n int := 0; v_total int := 0;
begin
  if v_hoje <= todo_transicao_ate() then return jsonb_build_object('antes_da_chave', true); end if;
  select id into v_admin from colaboradores where papel = 'admin' and ativo order by nome limit 1;

  for r in select k.* from casos k
           where k.fase <> 'encerrado' and k.excluido is null and (k.prazo is not null or k.todo_prazo is not null)
             and not exists (select 1 from todo_virada_copia c where c.caso_id = k.id and c.desfeito_em is null)
           order by k.id for update loop
    v_lista := coalesce(r.mover_para, r.origem_lista, '');
    v_dono := null;
    select c.id into v_dono from colaboradores c
      where c.ativo and lower(split_part(c.nome, ' ', 1)) = lower(coalesce(substring(v_lista from '^☕\s*(\S+)'), case when v_lista ~* '^\W*marcos\W*$' then 'marcos' end))
      order by c.nome limit 1;
    -- concluído no CRM, com a data do To Do ainda por sair
    continue when r.prazo is null and coalesce(r.ronda->'despacho'->>'concluido', '') = 'true';

    select c.desfeito_em into v_desf from todo_virada_copia c where c.caso_id = r.id;

    -- a data que nasceu no CRM, na lista dos prazos, a tela já trata como fatal (prazoEhRetorno); a volta à fila, não
    v_fatal := r.prazo is not null and (
      (v_lista = '🗓 Tarefas com Prazo' and r.prazo is distinct from r.todo_prazo and coalesce(r.ronda->'despacho'->>'prazo', '') <> r.prazo::text)
      or exists (select 1 from andamento_tarefas t where t.caso_id = r.id and t.natureza = 'fatal' and t.concluida_em is null and t.lembrar_em = r.prazo)
      or exists (select 1 from andamentos a where a.caso_id = r.id and a.excluir is not true and position('[PRAZO ' || to_char(r.prazo, 'DD.MM.YYYY') || ']' in a.texto) > 0));
    if v_fatal then
      v_data := nullif(r.todo_prazo, r.prazo); v_sit := 'fatal';   -- o fatal fica onde está; a outra data, a do To Do, vira tarefa
    else   -- vencida no CRM e por vir no To Do: vale a do To Do
      v_data := case when r.prazo < v_hoje and r.todo_prazo >= v_hoje then r.todo_prazo else coalesce(r.prazo, r.todo_prazo) end; v_sit := 'convertido';
    end if;

    select coalesce(array_agg(a.colaborador_id order by a.colaborador_id), '{}') into v_quem
      from atribuicoes a join colaboradores c on c.id = a.colaborador_id and c.ativo where a.caso_id = r.id;
    if v_quem = '{}' then v_quem := array[coalesce(v_dono, v_admin)]; end if;   -- donosDoCaso, na tela

    v_ids := '{}';
    -- a tarefa aberta na mesma data já é a do To Do; a de outra data é outra tarefa, e a do To Do não se perde
    select coalesce(array_agg(t.id), '{}') into v_cob from andamento_tarefas t where t.caso_id = r.id and t.concluida_em is null and t.lembrar_em = v_data;
    if v_cob <> '{}' then
      if v_sit = 'convertido' then v_sit := 'coberto'; end if;
    elsif v_data is not null then
      select a.id into v_and from andamentos a left join colaboradores c on c.id = a.autor_id
        where a.caso_id = r.id and a.excluir is not true and coalesce(c.papel, '') <> 'assistente_ia'
          and a.origem in ('app', 'todo', 'whatsapp', 'mcp', 'indicar') and char_length(btrim(a.texto)) > 2
          and a.texto !~ '^(↳ |✔ |📅 |🗓 Véspera|INSS · |CNIS (do dossiê lido|inserido no CRM)|Declaração de Benefícios (do dossiê )?lida )'
          and position('[PRAZO ' in a.texto) = 0
        order by a.criado_em desc limit 1;
      -- a resposta fica dentro da conversa que a abriu
      v_raiz := v_and;
      for i in 1..20 loop
        select p.id into v_pai from andamentos a join andamentos p on p.id = a.responde_a and p.caso_id = r.id and p.excluir is not true and p.origem not in ('pat', 'pje', 'crps', 'dou', 'djen') where a.id = v_raiz;
        exit when v_pai is null; v_raiz := v_pai;
      end loop;
      -- uma linha por pessoa em cada anotação (andamento_tarefas_andamento_id_colaborador_id_key)
      foreach v_pai in array array[v_and, null] loop   -- a linha da própria pessoa, de uma virada desfeita, é a que vai reabrir
        exit when not exists (select 1 from andamento_tarefas t where t.andamento_id = v_raiz and t.colaborador_id = any(v_quem) and t.id <> md5('virada-todo:' || r.id || ':' || t.colaborador_id)::uuid);
        v_raiz := v_pai;
      end loop;
      -- shortcut: sem anotação, cada pessoa ganha o próprio cartão; em 29/12 havia um caso assim, com uma pessoa
      foreach q in array v_quem loop
        v_id := md5('virada-todo:' || r.id || ':' || q)::uuid;
        insert into andamento_tarefas as t (id, andamento_id, caso_id, colaborador_id, lembrar_em, natureza, oque, caminho, todo_lembrar)
          values (v_id, v_raiz, r.id, q, v_data, 'compromisso', case when v_raiz is null then 'Verificar o caso' end, 'virada_todo', v_data)
          on conflict (id) do update set andamento_id = excluded.andamento_id, colaborador_id = excluded.colaborador_id, lembrar_em = excluded.lembrar_em, 
            oque = case when t.andamento_id is not distinct from excluded.andamento_id then coalesce(nullif(t.oque, 'Verificar o caso'), excluded.oque) else excluded.oque end,
            todo_lembrar = excluded.todo_lembrar, concluida_em = null
            where v_sit <> 'fatal' or t.concluida_em >= v_desf or t.lembrar_em <> excluded.lembrar_em;   -- ao lado do fatal, a que a equipe concluiu nessa data não volta
        v_ids := v_ids || v_id;
      end loop;
      n := n + 1;
    end if;

    insert into todo_virada_copia (caso_id, situacao, prazo, todo_prazo, todo_task_id, pessoas, tarefas, cobertas)
      values (r.id, v_sit, r.prazo, r.todo_prazo, r.todo_task_id, v_quem, v_ids, v_cob)
      on conflict (caso_id) do update set situacao = excluded.situacao, prazo = excluded.prazo, todo_prazo = excluded.todo_prazo, todo_task_id = excluded.todo_task_id,
        pessoas = excluded.pessoas, tarefas = excluded.tarefas, cobertas = excluded.cobertas, em = now(), desfeito_em = null;
    if v_sit in ('convertido', 'coberto') and r.prazo is not null then update casos set prazo = null where id = r.id; end if;
    v_total := v_total + 1;
  end loop;

  -- o To Do deixou de alimentar o CRM (crm-sync.yml lê a mesma chave): saem os disparos dele e o desta função
  perform cron.unschedule(jobname) from cron.job where jobname in ('sync-todo-10min', 'auditoria-todo', 'virada-todo');
  return jsonb_build_object('casos', v_total, 'com_tarefa_nova', n);
end $$;
revoke all on function public.todo_virada() from public, anon, authenticated;

-- 00h40 de Brasília: a sincronização que começou antes da meia-noite tem no máximo 30 minutos. Diária: cobre a chave adiada e o banco fora do ar
do $$ begin
  perform cron.unschedule(jobname) from cron.job where jobname = 'virada-todo';
  perform cron.schedule('virada-todo', '40 3 * * *', 'select public.todo_virada()');
exception when undefined_table or invalid_schema_name or undefined_function then null; end $$;

-- a mensagem do dia (F1063) saía da data do To Do, em casos.prazo; depois da chave, sai também da tarefa do dia
create or replace function public.zap_iniciativa_dia(p_dia date) returns setof public.casos
language sql stable security definer set search_path to 'public' as $$
  select k.* from casos k where k.encerrado_em is null and k.excluido is null
    and (k.prazo = p_dia or (p_dia > todo_transicao_ate()
      and exists (select 1 from andamento_tarefas t where t.caso_id = k.id and t.concluida_em is null and t.lembrar_em = p_dia)))
$$;
revoke all on function public.zap_iniciativa_dia(date) from public, anon, authenticated;

do $$
declare f text; g text;
begin
  f := pg_get_functiondef('public.zap_iniciativa_vez(date,int)'::regprocedure);
  g := replace(regexp_replace(f, 'from casos k\M', 'from zap_iniciativa_dia(v_dia) k', 'g'), 'where k.prazo = v_dia and k.encerrado_em is null and k.excluido is null', 'where true');
  if g like '%k.prazo%' or g not like '%zap_iniciativa_dia%zap_iniciativa_dia%' then raise exception 'F1560: zap_iniciativa_vez mudou, conferir a troca'; end if;
  execute g;
  -- a Saúde das integrações deixa de cobrar a sincronização que parou de propósito
  f := pg_get_functiondef('public.saude_integracoes()'::regprocedure);
  g := replace(f, E'  -- To Do: sincronização a cada 10 min, das 07h às 20h\n', E'  if v_trans then\n  -- To Do: sincronização a cada 10 min, das 07h às 20h\n');
  g := replace(g, E'\'detalhe\',\'rodada a cada 10 min, das 07h às 20h\');\n', E'\'detalhe\',\'rodada a cada 10 min, das 07h às 20h\');\n  end if;\n');
  if length(g) - length(f) <> 28 then raise exception 'F1560: saude_integracoes mudou, conferir a troca'; end if;
  execute g;
end $$;
