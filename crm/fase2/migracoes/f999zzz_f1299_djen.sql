-- F1299 (15.12.2026, lote G3 da auditoria: INT-13, AUT-02, INT-04, INT-05, INT-07, INT-10, INT-06).
-- Captura diária do DJEN (Diário de Justiça Eletrônico Nacional) por número de OAB, sem notebook.
-- A API do CNJ recusa pedido de fora do Brasil (403 por país); o banco fica em sa-east-1 (São Paulo),
-- então o pg_net faz o pedido daqui, como no INPC (f384). Pedido e leitura são dois passos porque o
-- pg_net responde depois, em net._http_response.

-- ── comunicações recebidas: com caso viram andamento 'djen'; sem caso ficam aqui (INT-05: nada se descarta)
create table if not exists djen_comunicacoes (
  id           text primary key,                -- id da comunicação no DJEN
  oab          text not null,
  processo     text,                            -- só dígitos
  processo_fmt text,
  tribunal     text,
  tipo         text,
  orgao        text,
  disponibilizada date,
  texto        text,
  link         text,
  caso_id      uuid references casos(id) on delete set null,
  andamento_id uuid,
  ignorada     boolean not null default false,
  criado_em    timestamptz not null default now()
);
create index if not exists djen_sem_caso on djen_comunicacoes (criado_em desc) where caso_id is null and not ignorada;
alter table djen_comunicacoes enable row level security;
drop policy if exists djen_colab on djen_comunicacoes;
create policy djen_colab on djen_comunicacoes for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));

-- a origem nova nas anotações (mantém todas as que já existem, como em f999z_f1258_leitura)
do $$
declare v text;
begin
  select string_agg(quote_literal(o), ',' order by o) into v from (
    select unnest(array['app','todo','dou','whatsapp','pat','crps','pje','esaj','eproc','zap_resumo','zap_promessa','mcp','indicar','djen']) o
    union select distinct origem from public.andamentos where origem is not null) t;
  execute 'alter table public.andamentos drop constraint if exists andamentos_origem_check';
  execute format('alter table public.andamentos add constraint andamentos_origem_check check (origem = any (array[%s]))', v);
end $$;

-- índice pequeno para o monitor ler a última entrada de cada portal sem varrer a tabela (porte MICRO)
create index if not exists andamentos_robo_recentes on andamentos (origem, criado_em desc)
  where origem in ('pat','crps','pje','esaj','eproc','djen');

-- OABs monitoradas: "331110/SP" e as demais, separadas por vírgula. Editável em Conta › Saúde das integrações.
insert into config_app(chave, valor) values ('djen_oabs', '331110/SP') on conflict (chave) do nothing;

-- ── passo 1: pede as três últimas datas de cada OAB (até 3 páginas de 100)
create or replace function djen_pedir(p_dias int default 3) returns int
language plpgsql security definer set search_path to 'public' as $$
declare v_oab text; v_num text; v_uf text; v_pag int; v_id bigint; v_ped jsonb := '[]'::jsonb;
  v_ini text := to_char((now() at time zone 'America/Sao_Paulo')::date - greatest(p_dias,1), 'YYYY-MM-DD');
  v_fim text := to_char((now() at time zone 'America/Sao_Paulo')::date, 'YYYY-MM-DD');
begin
  if auth.uid() is not null and not coalesce(sou_ativo(), false) then raise exception 'sem acesso'; end if;
  for v_oab in select trim(x) from unnest(string_to_array((select valor from config_app where chave='djen_oabs'), ',')) x where trim(x) <> '' loop
    v_num := regexp_replace(split_part(v_oab,'/',1), '\D', '', 'g');
    v_uf := upper(coalesce(nullif(trim(split_part(v_oab,'/',2)),''), 'SP'));
    continue when v_num = '';
    for v_pag in 1..3 loop
      v_id := net.http_get(format('https://comunicaapi.pje.jus.br/api/v1/comunicacao?numeroOab=%s&ufOab=%s&dataDisponibilizacaoInicio=%s&dataDisponibilizacaoFim=%s&pagina=%s&itensPorPagina=100',
                v_num, v_uf, v_ini, v_fim, v_pag),
                headers := '{"Accept":"application/json"}'::jsonb, timeout_milliseconds := 30000);
      v_ped := v_ped || jsonb_build_object('id', v_id, 'oab', v_num || '/' || v_uf, 'pag', v_pag);
    end loop;
  end loop;
  insert into config_app(chave, valor) values ('djen_pedidos', jsonb_build_object('em', now(), 'pedidos', v_ped)::text)
  on conflict (chave) do update set valor = excluded.valor;
  return jsonb_array_length(v_ped);
end $$;

-- liga comunicações sem caso ao caso cujo número de processo bate (também roda de novo a cada leitura:
-- o caso vinculado depois pelo botão Vincular recebe a comunicação na rodada seguinte)
create or replace function djen_ligar() returns int
language plpgsql security definer set search_path to 'public' as $$
declare r record; v_caso uuid; v_and uuid; n int := 0;
begin
  for r in select * from djen_comunicacoes where caso_id is null and not ignorada and coalesce(processo,'') <> '' loop
    select k.id into v_caso from casos k
     where regexp_replace(coalesce(k.processo,''), '\D', '', 'g') = r.processo
        or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(k.processos)='array' then k.processos else '[]'::jsonb end) p
                    where regexp_replace(coalesce(p->>'numero', p#>>'{}', ''), '\D', '', 'g') = r.processo)
     order by (k.fase = 'encerrado'), k.criado_em desc limit 1;
    continue when v_caso is null;
    v_and := null;
    insert into andamentos (caso_id, texto, origem, origem_id, criado_em)
    values (v_caso,
      '📜 DJEN · ' || coalesce(r.tribunal,'') || coalesce(' · ' || r.tipo,'') || coalesce(' · ' || r.orgao,'')
        || ' — disponibilizada em ' || coalesce(to_char(r.disponibilizada,'DD/MM/YYYY'),'?')
        || ' — processo ' || coalesce(r.processo_fmt, r.processo)
        || E'\n\n' || left(coalesce(r.texto,''), 4000),
      'djen', 'djen:' || r.id, now())
    on conflict do nothing returning id into v_and;
    update djen_comunicacoes set caso_id = v_caso, andamento_id = v_and where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- ── passo 2: lê as respostas, grava as comunicações novas e o estado para o monitor de saúde
create or replace function djen_gravar() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare v_p jsonb; v_it jsonb; v_r record; v_c jsonb; v_item jsonb; v_novos int := 0; v_lidos int := 0;
  v_falhas text[] := '{}'; v_ins int; v_ligados int; v_res jsonb;
begin
  if auth.uid() is not null and not coalesce(sou_ativo(), false) then raise exception 'sem acesso'; end if;
  select nullif(valor,'')::jsonb into v_p from config_app where chave = 'djen_pedidos';
  if v_p is null then return jsonb_build_object('ok', false, 'detalhe', 'sem pedido'); end if;
  for v_it in select * from jsonb_array_elements(v_p->'pedidos') loop
    select status_code, content, error_msg into v_r from net._http_response where id = (v_it->>'id')::bigint;
    if not found then v_falhas := v_falhas || ((v_it->>'oab') || ' p' || (v_it->>'pag') || ': sem resposta'); continue; end if;
    if v_r.status_code is distinct from 200 then
      v_falhas := v_falhas || ((v_it->>'oab') || ' p' || (v_it->>'pag') || ': ' || coalesce(v_r.status_code::text, v_r.error_msg, 'erro'));
      continue;
    end if;
    begin v_c := v_r.content::jsonb; exception when others then v_falhas := v_falhas || ((v_it->>'oab') || ': resposta ilegível'); continue; end;
    for v_item in select * from jsonb_array_elements(coalesce(v_c->'items', v_c->'itens', '[]'::jsonb)) loop
      v_lidos := v_lidos + 1;
      insert into djen_comunicacoes (id, oab, processo, processo_fmt, tribunal, tipo, orgao, disponibilizada, texto, link)
      values (
        coalesce(v_item->>'id', v_item->>'hash'),
        v_it->>'oab',
        regexp_replace(coalesce(v_item->>'numero_processo', v_item->>'numeroProcesso', ''), '\D', '', 'g'),
        coalesce(v_item->>'numeroprocessocommascara', v_item->>'numeroProcessoComMascara'),
        coalesce(v_item->>'siglaTribunal', v_item->>'sigla_tribunal'),
        coalesce(v_item->>'tipoComunicacao', v_item->>'tipo_comunicacao'),
        coalesce(v_item->>'nomeOrgao', v_item->>'nome_orgao'),
        nullif(left(coalesce(v_item->>'data_disponibilizacao', v_item->>'dataDisponibilizacao', ''), 10), '')::date,
        trim(regexp_replace(regexp_replace(coalesce(v_item->>'texto',''), '<[^>]+>', ' ', 'g'), '\s+', ' ', 'g')),
        v_item->>'link')
      on conflict (id) do nothing;
      get diagnostics v_ins = row_count; v_novos := v_novos + v_ins;
    end loop;
  end loop;
  v_ligados := djen_ligar();
  v_res := jsonb_build_object('em', now(), 'ok', cardinality(v_falhas) = 0, 'lidos', v_lidos, 'novos', v_novos,
    'ligados', v_ligados, 'gravados', v_lidos,
    'detalhe', case when cardinality(v_falhas) = 0 then v_lidos || ' comunicação(ões) lida(s), ' || v_novos || ' nova(s)'
                    else array_to_string(v_falhas, '; ') end);
  insert into config_app(chave, valor) values ('saude_djen', v_res::text)
  on conflict (chave) do update set valor = excluded.valor;
  return v_res;
end $$;

-- botão "Ignorar" da comunicação sem caso (não apaga: só deixa de perguntar)
create or replace function djen_ignorar(p_id text) returns void
language sql security definer set search_path to 'public' as $$
  update djen_comunicacoes set ignorada = true where id = p_id and coalesce(sou_ativo(), false);
$$;

revoke all on function djen_pedir(int), djen_gravar(), djen_ligar(), djen_ignorar(text) from public, anon;
grant execute on function djen_pedir(int), djen_gravar(), djen_ignorar(text) to authenticated;

-- dias úteis, 07:30 e 13:30 de Brasília (10:30 e 16:30 UTC); leitura 10 min depois
do $$ begin
  perform cron.unschedule(j) from (values ('djen-pedir'),('djen-gravar')) v(j) where exists (select 1 from cron.job where jobname = j);
end $$;
select cron.schedule('djen-pedir', '30 10,16 * * 1-5', 'select public.djen_pedir(3)');
select cron.schedule('djen-gravar', '40 10,16 * * 1-5', 'select public.djen_gravar()');

-- ── INT-06: consentimento da gravação do atendimento (áudio e transcrição vão a serviço externo)
create table if not exists consentimentos (
  id             uuid primary key default gen_random_uuid(),
  cliente_id     uuid references clientes(id) on delete cascade,
  tipo           text not null,                 -- 'gravacao_atendimento'
  aceito         boolean not null,
  colaborador_id uuid references colaboradores(id),
  criado_em      timestamptz not null default now()
);
create index if not exists consentimentos_cliente on consentimentos (cliente_id, tipo, criado_em desc);
alter table consentimentos enable row level security;
drop policy if exists consent_colab on consentimentos;
create policy consent_colab on consentimentos for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));

-- ── monitor de saúde: itens do lote G3 numa função própria (DJEN, cada portal, cobertura do PAT), somados ao
-- saude_integracoes() vigente (corpo da F1320). Quem redefinir saude_integracoes mantém o "|| saude_g3_itens()".
create or replace function saude_g3_itens() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare
  v_util boolean := dia_util_escritorio((now() at time zone 'America/Sao_Paulo')::date);
  v_hora int := extract(hour from now() at time zone 'America/Sao_Paulo');
  r jsonb := '[]'::jsonb; v_dn jsonb; v_dn_em timestamptz; v_sem int; v_por record; v_ult timestamptz;
  v_inss int; v_pat int;
begin
  -- DJEN: rodada no banco, dias úteis 07:30 e 13:30
  select nullif(valor,'')::jsonb into v_dn from config_app where chave = 'saude_djen';
  v_dn_em := (v_dn->>'em')::timestamptz;
  select count(*) into v_sem from djen_comunicacoes where caso_id is null and not ignorada;
  r := r || jsonb_build_object('nome','DJEN (intimações por OAB)','ultimo',v_dn_em,
    'estado', case when v_dn is null then 'parado'
                   when not coalesce((v_dn->>'ok')::boolean,false) then 'parado'
                   when v_dn_em < now() - interval '30 hours' and v_util and v_hora >= 8 then 'atrasado'
                   when v_sem > 0 then 'atencao' else 'ok' end,
    'detalhe', coalesce(v_dn->>'detalhe', 'sem registro de rodada') || '; ' || v_sem || ' sem caso no CRM');

  -- INT-07, INT-10: a última entrada de cada portal, para a falha de um não se esconder no total
  for v_por in select * from (values ('pat','INSS (PAT)',3),('crps','e-Recursos (CRPS)',3),('pje','PJe',3),('esaj','e-SAJ',5),('eproc','eproc',7)) t(o,nome,dias) loop
    if v_por.o = 'esaj' then
      select max(criado_em) into v_ult from andamentos where origem = 'pje' and criado_em > now() - interval '30 days' and texto like 'e-SAJ%';
      select greatest(v_ult, max(criado_em)) into v_ult from andamentos where origem = 'esaj' and criado_em > now() - interval '30 days';
    elsif v_por.o = 'eproc' then
      select max(criado_em) into v_ult from andamentos where origem = 'pje' and criado_em > now() - interval '30 days' and texto like 'eproc%';
      select greatest(v_ult, max(criado_em)) into v_ult from andamentos where origem = 'eproc' and criado_em > now() - interval '30 days';
    else
      select max(criado_em) into v_ult from andamentos where origem = v_por.o and criado_em > now() - interval '30 days';
    end if;
    r := r || jsonb_build_object('nome','Portal ' || v_por.nome,'ultimo',v_ult,
      'estado', case when v_ult is null or v_ult < now() - make_interval(days => v_por.dias) then 'atencao' else 'ok' end,
      'detalhe','último movimento novo trazido pela extensão; sem nada em ' || v_por.dias || ' dias, conferir o login do portal');
  end loop;

  -- INT-04: casos no INSS com protocolo e quantos tiveram comentário do PAT nos últimos 30 dias
  select count(*), count(*) filter (where exists (select 1 from andamentos a where a.caso_id = k.id and a.origem = 'pat'
                                                    and a.criado_em > now() - interval '30 days'))
    into v_inss, v_pat
    from casos k where k.fase = 'inss' and jsonb_array_length(coalesce(k.protocolos,'[]'::jsonb)) > 0;
  r := r || jsonb_build_object('nome','Cobertura do PAT (30 dias)','ultimo',null,
    'estado', case when v_inss > 0 and v_pat * 100 < v_inss * 50 then 'atencao' else 'ok' end,
    'detalhe', v_pat || ' de ' || v_inss || ' casos no INSS com protocolo tiveram leitura do PAT ('
               || case when v_inss > 0 then round(v_pat * 100.0 / v_inss) else 100 end || '%). A busca do PAT exige clique por causa do reCAPTCHA');

  return r;
end $$;
revoke execute on function saude_g3_itens() from public, anon, authenticated;

create or replace function saude_integracoes() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare
  v_agora_sp timestamp := now() at time zone 'America/Sao_Paulo';
  v_util boolean := dia_util_escritorio(v_agora_sp::date);
  v_hora int := extract(hour from v_agora_sp);
  v_dj jsonb; v_dj_em timestamptz; v_todo timestamptz; v_col timestamptz; v_zap timestamptz;
  v_push int; v_erros int; r jsonb := '[]'::jsonb;
  v_trans boolean := (now() at time zone 'America/Sao_Paulo')::date <= todo_transicao_ate();
  v_graph timestamptz; v_atr timestamptz; v_ge jsonb; v_ge_em timestamptz;
begin
  if auth.uid() is not null and not coalesce(sou_ativo(), false) then return '[]'::jsonb; end if;

  -- DataJud: o script grava config_app.saude_datajud a cada rodada (ok, gravados, falhas)
  select nullif(valor,'')::jsonb into v_dj from config_app where chave = 'saude_datajud';
  v_dj_em := (v_dj->>'em')::timestamptz;
  r := r || jsonb_build_object('nome','DataJud (CNJ)','ultimo',v_dj_em,
    'estado', case when v_dj is null then 'parado'
                   when not coalesce((v_dj->>'ok')::boolean,false) then 'parado'
                   when coalesce((v_dj->>'gravados')::int,0) = 0 then 'parado'
                   when v_dj_em < now() - interval '30 hours' and v_util then 'atrasado' else 'ok' end,
    'detalhe', coalesce(v_dj->>'detalhe', 'sem registro de rodada'));

  -- To Do: sincronização a cada 10 min, das 07h às 20h
  select nullif(valor,'')::timestamptz into v_todo from config_app where chave = 'todo_sync_em';
  r := r || jsonb_build_object('nome','Sincronização com o To Do','ultimo',v_todo,
    'estado', case when v_todo is null then 'parado'
                   when v_hora between 7 and 20 and v_todo < now() - interval '40 minutes' then 'atrasado' else 'ok' end,
    'detalhe','rodada a cada 10 min, das 07h às 20h');

  -- T2 (TDO-15) · credencial da Microsoft: o graph_refresh.py grava graph_estado em cada renovação (ok ou o código
  -- da recusa). Recusa = senha trocada ou acesso revogado: só o login do Paulo resolve. Rodada parada aparece acima.
  begin
    select nullif(valor,'')::jsonb into v_ge from config_app where chave = 'graph_estado';
  exception when others then v_ge := null; end;      -- valor ilegível não derruba o monitor
  begin
    v_ge_em := (v_ge->>'em')::timestamptz;
  exception when others then v_ge_em := null; end;   -- data ilegível não apaga a recusa (ok=false)
  begin
    select max(atualizado_em) into v_graph from graph_token;
  exception when others then v_graph := null; end;                  -- graph_token é opcional (schema_graph_token.sql)
  v_graph := greatest(v_ge_em, v_graph);   -- a renovação mais recente vale, venha do carimbo ou do token guardado
  r := r || jsonb_build_object('nome','Credencial da Microsoft (To Do)',
    'ultimo', v_graph,
    'estado', case when v_ge is not null and (v_ge->>'ok') = 'false' then 'parado'
                   when v_graph is null or v_graph < now() - interval '26 hours' then 'atrasado' else 'ok' end,
    'detalhe', case when v_ge is not null and (v_ge->>'ok') = 'false' and v_ge->>'codigo' = 'sem_segredo'
      then 'o workflow não criou o graph_tokens.json: conferir o segredo GRAPH_REFRESH_TOKEN do GitHub'
      when v_ge is not null and (v_ge->>'ok') = 'false' and v_ge->>'codigo' = 'sem_token'
      then 'o segredo GRAPH_REFRESH_TOKEN do GitHub está vazio e não há token guardado: refazer o login (python3 graph_devflow.py) '
           || 'e colar o refresh_token no segredo (procedimento em graph_refresh.py)'
      when v_ge is not null and (v_ge->>'ok') = 'false'
      then 'a Microsoft recusou a renovação (' || coalesce(v_ge->>'codigo','?') || '). Refazer o login: python3 graph_devflow.py '
           || 'e colar o refresh_token no segredo GRAPH_REFRESH_TOKEN do GitHub (procedimento em graph_refresh.py)'
      when v_graph is null then 'nenhuma renovação registrada: conferir a sincronização (crm-sync) no GitHub'
      when v_graph < now() - interval '26 hours'
      then 'sem renovação há mais de 26 h: conferir a sincronização (crm-sync) no GitHub'
      else 'renovada a cada rodada da sincronização' end);

  if v_trans then
  -- T2 (TDO-14) · atribuições do app To Do: o computador do escritório envia a cada 30 min (F859)
  select max(atualizado) into v_atr from todo_atribuicoes;
  r := r || jsonb_build_object('nome','Atribuições do To Do (computador do escritório)','ultimo',v_atr,
    'estado', case when v_atr is null then 'parado'
                   when v_util and v_hora between 9 and 18 and v_atr < now() - interval '2 hours' then 'atrasado' else 'ok' end,
    'detalhe','rotina a cada 30 min no computador do escritório; confira se está ligado, com o usuário conectado');
  end if;

  -- Portais: rodada automática da extensão a cada 2 h, das 07h às 20h, em dia útil
  select max(criado_em) into v_col from coletas;
  r := r || jsonb_build_object('nome','Coleta dos portais','ultimo',v_col,
    'estado', case when v_col is null then 'parado'
                   when v_util and v_hora between 10 and 21 and v_col < now() - interval '5 hours' then 'atrasado' else 'ok' end,
    'detalhe','rodada a cada 2 h no notebook do escritório');

  -- Ponte do WhatsApp: batimento em zap_saude
  select max(visto_em) into v_zap from zap_saude;
  r := r || jsonb_build_object('nome','Ponte do WhatsApp','ultimo',v_zap,
    'estado', case when v_zap is null or v_zap < now() - interval '20 minutes' then 'parado' else 'ok' end,
    'detalhe','batimento do servidor');

  -- Notificação no celular: sem nenhuma inscrição ninguém recebe aviso fora da tela
  select count(*) into v_push from push_inscricoes;
  r := r || jsonb_build_object('nome','Aviso no celular','ultimo',null,
    'estado', case when v_push = 0 then 'atencao' else 'ok' end,
    'detalhe', v_push || ' aparelho(s) inscrito(s). Ligue em Conta › Aviso no celular');

  -- Erros de tela nas últimas 24 h
  select count(*) into v_erros from erros_tela where criado_em > now() - interval '24 hours';
  r := r || jsonb_build_object('nome','Erros de tela (24 h)','ultimo',(select max(criado_em) from erros_tela),
    'estado', case when v_erros > 30 then 'atencao' else 'ok' end,
    'detalhe', v_erros || ' erro(s) registrado(s)');
  return r || saude_g3_itens();   -- F1299 (lote G3)
end $$;
revoke execute on function saude_integracoes() from public, anon;
grant execute on function saude_integracoes() to authenticated;
