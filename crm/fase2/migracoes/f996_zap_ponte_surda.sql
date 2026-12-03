-- Ponte "surda" (02/12/2026): conectada e respondendo ao vigia, mas sem receber
-- mensagem das 10h29 às 17h17. Reiniciar não resolveu; só a nova leitura do QR.
-- No expediente, 60 min sem mensagem recebida: a ponte reinicia uma vez; 30 min
-- depois, ainda sem nada, avisa admin e gestores do WhatsApp para ler o QR.
create index if not exists zap_msg_entrada_criado on zap_mensagens (criado_em) where direcao = 'entrada';

create or replace function zap_alarme_surda(p_boa boolean) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_ultima timestamptz; v_surda text; v_desde timestamptz; v_avisou boolean;
begin
  select valor into v_surda from config_app where chave = 'zap_surda_em';
  v_avisou := coalesce(v_surda, '') like 'avisado|%';
  v_desde := nullif(split_part(coalesce(v_surda, ''), '|', 2), '')::timestamptz;
  select criado_em into v_ultima from zap_mensagens
   where direcao = 'entrada' order by criado_em desc limit 1;
  -- voltou a receber depois da marca: limpa (e avisa, se tinha avisado)
  if v_desde is not null and v_ultima > v_desde then
    if v_avisou then
      insert into mencoes (para_id, texto)
      select id, '✔ WhatsApp: as mensagens voltaram a entrar às '
             || to_char(v_ultima at time zone 'America/Sao_Paulo', 'HH24:MI') || '.'
        from colaboradores where ativo and (papel = 'admin' or coalesce(gestor_zap, false));
    end if;
    update config_app set valor = '', atualizado = now() where chave = 'zap_surda_em';
    return;
  end if;
  if not p_boa or not zap_no_horario() or v_ultima is null or v_ultima > now() - interval '60 minutes' then return; end if;
  if v_desde is null then
    insert into config_app (chave, valor) values ('zap_surda_em', 'reiniciada|' || now()::text)
      on conflict (chave) do update set valor = excluded.valor, atualizado = now();
    insert into config_app (chave, valor) values ('zap_comando', 'reconectar|' || now()::text)
      on conflict (chave) do update set valor = excluded.valor, atualizado = now();
  elsif not v_avisou and v_desde < now() - interval '30 minutes' then
    insert into mencoes (para_id, texto)
    select id, '⚠ WhatsApp: a ponte está ligada, mas nenhuma mensagem de cliente entra desde '
           || to_char(v_ultima at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI')
           || '. Reiniciar não resolveu: leia o QR de novo em WhatsApp › Ler QR code.'
      from colaboradores where ativo and (papel = 'admin' or coalesce(gestor_zap, false));
    update config_app set valor = 'avisado|' || v_desde::text, atualizado = now() where chave = 'zap_surda_em';
  end if;
end $$;

create or replace function zap_alarme_ponte() returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_visto timestamptz; v_alarme text; v_morta boolean; v_status text; v_boa boolean; v_desde timestamptz;
begin
  select nullif(valor,'')::timestamptz into v_visto from config_app where chave = 'zap_visto_em';
  select valor into v_alarme from config_app where chave = 'zap_alarme_em';
  select valor into v_status from config_app where chave = 'zap_status';
  v_morta := v_visto is null or v_visto < now() - interval '5 minutes';
  v_boa := not v_morta and coalesce(v_status, '') = 'ligado';
  perform zap_saude_marca('ponte', v_boa, case when v_morta then 'sem sinal' else v_status end);
  select desde into v_desde from zap_saude where componente = 'ponte';
  if (v_morta or (not v_boa and v_desde <= now() - interval '4 minutes 30 seconds')) and coalesce(v_alarme,'') = '' then
    insert into mencoes (para_id, texto)
    select id, case when v_morta then
             '⚠ WhatsApp: a ponte está sem sinal desde '
             || coalesce(to_char(v_visto at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI'), 'agora')
             || '. Mensagens não estão entrando no CRM. Veja WhatsApp › Corrigir conexão.'
           else
             '⚠ WhatsApp: a ponte está fora do ar desde '
             || to_char(v_desde at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI')
             || ' (' || coalesce(nullif(v_status, ''), 'sem estado')
             || '). Mensagens não entram nem saem. Veja WhatsApp › Ler QR code ou Corrigir conexão.' end
      from colaboradores where ativo and (papel = 'admin' or coalesce(gestor_zap, false));
    insert into config_app (chave, valor) values ('zap_alarme_em', now()::text)
      on conflict (chave) do update set valor = excluded.valor, atualizado = now();
  elsif v_boa and coalesce(v_alarme,'') <> '' then
    insert into mencoes (para_id, texto)
    select id, '✔ WhatsApp: a ponte voltou às '
           || to_char(v_visto at time zone 'America/Sao_Paulo', 'HH24:MI')
           || '. O que chegou no meio entra pelo histórico do celular.'
      from colaboradores where ativo and (papel = 'admin' or coalesce(gestor_zap, false));
    update config_app set valor = '', atualizado = now() where chave = 'zap_alarme_em';
  end if;
  perform zap_alarme_surda(v_boa);   -- F996: ligada, mas sem receber
end $$;
