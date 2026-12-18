-- F1357 (Paulo, 18.12.2026): na conversa assumida por advogado, a mensagem da assistente (amparo) diz qual advogado
-- responderá, em vez de "a equipe". Vale para todos os advogados; a conversa de outro colaborador e a sem atendente seguem com "a equipe".

create or replace function public.zap_amparo_nomear(p_txt text, p_adv text)
returns text language sql immutable set search_path = public as $$
  select case when coalesce(trim(p_adv), '') = '' then p_txt else
    replace(replace(replace(p_txt,
      'A equipe jurídica vai verificar o seu processo e responderá em breve.',
      case when trim(p_adv) ~* '^dra\.' then 'A ' else 'O ' end || trim(p_adv) || ' vai verificar o seu processo e responderá com a maior brevidade possível.'),
      'A equipe responderá em breve.',
      case when trim(p_adv) ~* '^dra\.' then 'A ' else 'O ' end || trim(p_adv) || ' responderá com a maior brevidade possível.'),
      'As demais perguntas serão encaminhadas à equipe.',
      'As demais perguntas serão encaminhadas ' || case when trim(p_adv) ~* '^dra\.' then 'à ' else 'ao ' end || trim(p_adv) || '.')
  end;
$$;

create or replace function public.zap_amparo_enviar(p_conv uuid, p_txt text, p_and boolean, p_agora timestamp with time zone)
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_min int := coalesce(nullif((select valor from config_app where chave = 'zap_amparo_min'), '')::int, 60);
  v_local timestamp := p_agora at time zone 'America/Sao_Paulo';
  v_dia text := to_char(v_local, 'YYYY-MM-DD');
  v_rec boolean := exists (select 1 from colaboradores where ativo and cargo = 'recepcao');
  c record;
  v_txt text := p_txt;
  v_aviso text;
  v_adv uuid;
begin
  select * into c from zap_conversas where id = p_conv;
  -- F1357 · conversa assumida por advogado: nomeia quem responderá
  v_txt := zap_amparo_nomear(v_txt, (select nullif(regexp_replace(coalesce(k.assinatura_zap, ''), ':$', ''), '')
                                       from colaboradores k where k.id = c.atendente_id and k.cargo = 'advogado'));
  -- F827 · o aviso do golpe vai ao fim quando nada enviado hoje falou do golpe (o mesmo texto de AVISO_GOLPE no zap_plantao)
  if p_txt !~* '(golpe|falso advogado)' and not exists (
       select 1 from zap_mensagens m
        where m.conversa_id = c.id and m.direcao = 'saida'
          and m.criado_em >= (v_local::date)::timestamp at time zone 'America/Sao_Paulo'
          and m.texto ~* '(golpe|falso advogado)') then
    v_txt := v_txt || E'\n\n' || 'Atenção ao golpe do falso advogado: o escritório não solicita PIX ou transferência para liberar valores '
      || 'e não agenda audiência por vídeo ou telefone. Este é o único WhatsApp do escritório, exclusivo para mensagens; '
      || 'as ligações são feitas somente pelo telefone fixo (16) 3242-2908.';
  end if;
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, criado_em)
  values (c.id, 'saida', true, '*Assistente do escritório:*' || E'\n\n'
          || case when extract(hour from v_local) < 12 then 'Bom dia. ' when extract(hour from v_local) < 18
                  then 'Boa tarde. ' else 'Boa noite. ' end || v_txt, 'fila', p_agora);
  v_aviso := case when p_and then '⚠ URGENTE: ' else '' end
    || 'Cliente sem resposta há mais de ' || v_min || ' minutos. A assistente do escritório informou que a equipe responderá em breve'
    || case when p_and then ' (pedido de andamento).' else '.' end || ' Responda a conversa.';
  -- F827 · sem a nota interna com o mesmo texto da mensagem (F599 gravava as duas)
  v_adv := zap_advogado_da_conversa(c.id);
  insert into mencoes (para_id, conversa_id, cliente_id, texto)
  select k.id, c.id, c.cliente_id, v_aviso
    from colaboradores k
   where k.ativo
     and (k.id = c.atendente_id or k.id = v_adv
          or (v_rec and k.cargo = 'recepcao')
          or (not v_rec and k.cargo = 'estagiario'));
  update zap_conversas set amparo = jsonb_build_object(
      'em', p_agora, 'dia', v_dia,
      'n', case when amparo->>'dia' = v_dia then coalesce((amparo->>'n')::int, 0) + 1 else 1 end)
   where id = c.id;
end $function$;
revoke execute on function public.zap_amparo_enviar(uuid, text, boolean, timestamptz) from public, anon, authenticated;
