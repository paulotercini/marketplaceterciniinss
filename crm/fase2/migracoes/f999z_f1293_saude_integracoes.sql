-- F1293 (15.12.2026, lote G2: INT-01, INT-03, INT-11, INT-02): monitor único de saúde das integrações.
-- Confere a idade do último registro de cada rotina e avisa admin e gestores quando atrasa ou para.
-- Lê apenas max() em colunas indexadas e config_app: custo baixo no porte MICRO.
create or replace function saude_integracoes() returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare
  v_agora_sp timestamp := now() at time zone 'America/Sao_Paulo';
  v_util boolean := dia_util_escritorio(v_agora_sp::date);
  v_hora int := extract(hour from v_agora_sp);
  v_dj jsonb; v_dj_em timestamptz; v_todo timestamptz; v_col timestamptz; v_zap timestamptz;
  v_push int; v_erros int; r jsonb := '[]'::jsonb;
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

-- Alerta: um aviso por item quando sai de "ok", outro quando volta. "atencao" não gera aviso repetido:
-- avisa uma vez por dia. Estado em config_app.saude_avisado ({nome: "parado|2026-12-15"}).
create or replace function saude_alertar() returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_av jsonb; v_it jsonb; v_nome text; v_est text; v_ant text; v_hoje text := (now() at time zone 'America/Sao_Paulo')::date::text;
  v_txt text;
begin
  select coalesce(nullif(valor,'')::jsonb, '{}'::jsonb) into v_av from config_app where chave = 'saude_avisado';
  v_av := coalesce(v_av, '{}'::jsonb);
  for v_it in select * from jsonb_array_elements(saude_integracoes()) loop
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
  insert into config_app (chave, valor) values ('saude_avisado', v_av::text)
    on conflict (chave) do update set valor = excluded.valor, atualizado = now();
end $$;
revoke execute on function saude_alertar() from public, anon, authenticated;

do $$ begin
  perform cron.unschedule('saude-alerta') where exists (select 1 from cron.job where jobname = 'saude-alerta');
  perform cron.schedule('saude-alerta', '*/15 * * * *', 'select saude_alertar()');
end $$;

-- NUC-06: erro de tela com versão do CRM
alter table erros_tela add column if not exists versao text;
