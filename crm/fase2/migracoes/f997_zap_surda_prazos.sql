-- F997 · prazos medidos (30 dias, expediente): mediana de 1 min entre mensagens recebidas, p99 de 50 min.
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
  if not p_boa or not zap_no_horario() or v_ultima is null or v_ultima > now() - interval '30 minutes' then return; end if;
  if v_desde is null then
    insert into config_app (chave, valor) values ('zap_surda_em', 'reiniciada|' || now()::text)
      on conflict (chave) do update set valor = excluded.valor, atualizado = now();
    insert into config_app (chave, valor) values ('zap_comando', 'reconectar|' || now()::text)
      on conflict (chave) do update set valor = excluded.valor, atualizado = now();
  elsif not v_avisou and v_desde < now() - interval '20 minutes' then
    insert into mencoes (para_id, texto)
    select id, '⚠ WhatsApp: a ponte está ligada, mas nenhuma mensagem de cliente entra desde '
           || to_char(v_ultima at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI')
           || '. Reiniciar não resolveu: leia o QR de novo em WhatsApp › Ler QR code.'
      from colaboradores where ativo and (papel = 'admin' or coalesce(gestor_zap, false));
    update config_app set valor = 'avisado|' || v_desde::text, atualizado = now() where chave = 'zap_surda_em';
  end if;
end $$;

