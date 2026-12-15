-- F1320 (15.12.2026, lote T2 da auditoria independente: AGD-04, TDO-14, TDO-15). Condições da virada To Do → CRM.
-- 1. Chave única de transição: config_app.todo_transicao_ate é o último dia em que o To Do vale (padrão 03/01/2027,
--    decisão do Paulo de 10.12: ponte F859 até 03/01, só CRM a partir de 04/01). O CRM lê a mesma chave para o
--    Meu Dia, o Planejado, os contadores e a data editável; aqui ela encerra a ponte F859.
-- 2. Cópia das atribuições do To Do: todo_atribuicoes_copia guarda cada par tarefa × responsável já visto, sem apagar,
--    para a virada não depender do computador do escritório.
-- 3. Saúde das integrações: credencial da Microsoft (sempre; graph_refresh.py grava config_app.graph_estado) e
--    atribuições do computador do escritório (só na transição).
-- 4. todo_transicao_ate e trava_massa_liberada viram chaves sensíveis: só o administrador grava, com registro.
-- Nome f999zz_: roda depois de f999z_f859_encerra_0401 (que criou todo_atribuicoes_aplicar_f859) e de f999z_f1295.
insert into config_app (chave, valor) values ('todo_transicao_ate', '2027-01-03') on conflict (chave) do nothing;

create or replace function public.todo_transicao_ate() returns date
language plpgsql stable security definer set search_path to 'public' as $$
declare v text;
begin
  select trim(both '"' from trim(valor)) into v from config_app where chave = 'todo_transicao_ate';
  if v ~ '^\d{4}-\d{2}-\d{2}$' then
    begin return v::date; exception when others then null; end;
  end if;
  return date '2027-01-03';
end $$;
revoke all on function public.todo_transicao_ate() from public, anon;
grant execute on function public.todo_transicao_ate() to authenticated, service_role;

create table if not exists public.todo_atribuicoes_copia (
  todo_task_id   text not null,
  responsavel    text not null,
  colaborador_id uuid,
  primeiro_visto timestamptz not null default now(),
  ultimo_visto   timestamptz not null default now(),
  primary key (todo_task_id, responsavel)
);
alter table public.todo_atribuicoes_copia enable row level security;
drop policy if exists todo_atribuicoes_copia_ler on public.todo_atribuicoes_copia;
create policy todo_atribuicoes_copia_ler on public.todo_atribuicoes_copia for select to authenticated
  using ((select sou_ativo()));
drop policy if exists so_colaborador_ativo on public.todo_atribuicoes_copia;
create policy so_colaborador_ativo on public.todo_atribuicoes_copia as restrictive for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
revoke all on public.todo_atribuicoes_copia from anon;
-- a cópia não se apaga: só a função todo_atribuicoes_copiar (dona da tabela) grava
revoke all on public.todo_atribuicoes_copia from authenticated, service_role;
grant select on public.todo_atribuicoes_copia to authenticated, service_role;

create or replace function public.todo_atribuicoes_copiar() returns int
language sql security definer set search_path to 'public' as $$
  with c as (
    insert into todo_atribuicoes_copia (todo_task_id, responsavel, colaborador_id)
    select todo_task_id, responsavel, colaborador_id from todo_atribuicoes
    on conflict (todo_task_id, responsavel) do update
      set colaborador_id = coalesce(excluded.colaborador_id, todo_atribuicoes_copia.colaborador_id), ultimo_visto = now()
    returning 1)
  select count(*)::int from c
$$;
revoke all on function public.todo_atribuicoes_copiar() from public, anon, authenticated;
grant execute on function public.todo_atribuicoes_copiar() to service_role;

create or replace function public.todo_atribuicoes_aplicar(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb;
begin
  if (now() at time zone 'America/Sao_Paulo')::date > public.todo_transicao_ate() then
    return jsonb_build_object('encerrada', true, 'recebidas', 0);
  end if;
  r := public.todo_atribuicoes_aplicar_f859(p);
  begin
    r := r || jsonb_build_object('copiadas', public.todo_atribuicoes_copiar());
  exception when others then
    r := r || jsonb_build_object('copia_erro', sqlerrm);   -- a cópia nunca derruba a ponte
  end;
  return r;
end $$;
revoke all on function public.todo_atribuicoes_aplicar(jsonb) from public, anon, authenticated;
grant execute on function public.todo_atribuicoes_aplicar(jsonb) to service_role;

select public.todo_atribuicoes_copiar();

-- TDO-02/AGD-04: chaves sensíveis (corpo da f1295 mantido, mais as duas da transição)
create or replace function public.cfg_sensivel(p_chave text) returns boolean
language sql immutable as $$
  select p_chave = 'gh_token' or p_chave = 'crm_transicao' or p_chave like 'push\_%'
      or (p_chave like 'zap\_%' and p_chave <> 'zap_comando')
      or p_chave in ('todo_transicao_ate', 'trava_massa_liberada', 'graph_estado');
$$;
-- graph_estado é carimbo de cada rodada do graph_refresh.py (service_role): sensível para ninguém mascarar a recusa,
-- fora do registro para não encher config_app_log (corpo da f513, com a chave somada à lista de carimbos)
create or replace function config_app_registra() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text := coalesce(new.chave, old.chave);
begin
  if cfg_sensivel(k) and k !~ '_(em|dia|pedido)$' and k not in ('zap_status', 'zap_qr', 'graph_estado')
     and (tg_op <> 'UPDATE' or new.valor is distinct from old.valor) then
    insert into config_app_log (chave, acao, quem, papel, antes)
    values (k, tg_op, (select id from colaboradores where auth_id = auth.uid() limit 1), current_setting('role', true),
            case when tg_op <> 'INSERT' and k not in ('zap_dados_pagamento', 'gh_token') then old.valor end);
  end if;
  return null;
end $$;
-- a política antiga "autenticados" (schema.sql, tudo liberado) anularia o cfg_sensivel por OU; em produção ela já
-- não existe (cfg_ler/criar/mudar/apagar a substituíram), mas o banco montado do zero ainda a traz
drop policy if exists autenticados on public.config_app;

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
  return r;
end $$;
revoke execute on function saude_integracoes() from public, anon;
grant execute on function saude_integracoes() to authenticated;

-- F1320 · saude_alertar (corpo da f1293) esquece o aviso de item que saiu da lista de saude_integracoes()
create or replace function saude_alertar() returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_av jsonb; v_it jsonb; v_nome text; v_est text; v_ant text; v_hoje text := (now() at time zone 'America/Sao_Paulo')::date::text;
  v_txt text; v_lista jsonb := saude_integracoes();
begin
  select coalesce(nullif(valor,'')::jsonb, '{}'::jsonb) into v_av from config_app where chave = 'saude_avisado';
  v_av := coalesce(v_av, '{}'::jsonb);
  for v_it in select * from jsonb_array_elements(v_lista) loop
    v_nome := v_it->>'nome'; v_est := v_it->>'estado'; v_ant := v_av->>v_nome;
    v_txt := null;
    if v_est = 'ok' then
      if v_ant is not null then
        v_txt := '✔ Saúde: ' || v_nome || ' voltou ao normal.';
        v_av := v_av - v_nome;
      end if;
    elsif v_ant is null or split_part(v_ant,'|',1) <> v_est
          or (v_est = 'atencao' and split_part(v_ant,'|',2) <> v_hoje) then
      v_txt := '⚠ Saúde: ' || v_nome || ' ' || case v_est when 'parado' then 'parou' when 'atrasado' then 'está atrasada' else 'pede atenção' end
               || coalesce(' (último registro em ' || to_char((v_it->>'ultimo')::timestamptz at time zone 'America/Sao_Paulo','DD/MM HH24:MI') || ')', '')
               || '. ' || coalesce(v_it->>'detalhe','') || '. Detalhes em Conta › Saúde das integrações.';
      v_av := v_av || jsonb_build_object(v_nome, v_est || '|' || v_hoje);
    end if;
    if v_txt is not null then
      insert into mencoes (para_id, texto)
      select id, v_txt from colaboradores where ativo and (papel = 'admin' or coalesce(gestor_zap, false));
    end if;
  end loop;
  -- F1320 · item que saiu da lista (ex.: Atribuições do To Do depois da virada) não fica preso no aviso
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v_av from jsonb_each(v_av) e
   where e.key in (select x->>'nome' from jsonb_array_elements(v_lista) x);
  insert into config_app (chave, valor) values ('saude_avisado', v_av::text)
    on conflict (chave) do update set valor = excluded.valor, atualizado = now();
end $$;
revoke execute on function saude_alertar() from public, anon, authenticated;
