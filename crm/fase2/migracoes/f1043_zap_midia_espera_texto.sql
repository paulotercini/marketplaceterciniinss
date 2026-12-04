-- F1043 · leitura das conversas de 27.11 a 03.12.2026 (aprovada pelo Paulo em 03.12.2026)
-- 1 · Foto ou documento sem legenda espera 1 minuto pelo texto que costuma vir junto: o cliente mandava a foto e o
--     horário escolhido, a IA respondia só à foto e o texto ficava como "já avisado".
-- 2 · Com a IA prestes a responder (leitura pendente nos últimos 3 minutos), o aviso do Offline e o
--     "Encaminhei a sua mensagem" não saem por cima da resposta dela.
do $$
declare d text; n text;
begin
  -- 1a · zap_plantao_gatilho: mídia sem texto vai ao relógio como o áudio
  d := pg_get_functiondef('public.zap_plantao_gatilho'::regproc);
  if position('F1043' in d) = 0 then
    n := replace(d, $a$    if new.tipo = 'audio' and trim(coalesce(new.texto, '')) = '' then$a$,
                    $a$    if new.tipo <> 'texto' and trim(coalesce(new.texto, '')) = '' then   -- F1043 · mídia espera o texto$a$);
    if n = d then raise exception 'F1043: zap_plantao_gatilho mudou'; end if;
    execute n;
  end if;

  -- 1b e 2 · zap_offline_gatilho
  d := pg_get_functiondef('public.zap_offline_gatilho'::regproc);
  if position('F1043' in d) = 0 then
    n := replace(d, $a$      if new.tipo = 'audio' and trim(coalesce(new.texto, '')) = '' then$a$,
                    $a$      if new.tipo <> 'texto' and trim(coalesce(new.texto, '')) = '' then   -- F1043 · mídia espera o texto$a$);
    n := replace(n, $a$                    order by m.criado_em desc limit 1), false);$a$,
                    $a$                    order by m.criado_em desc limit 1), false)
      -- F1043 · a IA vai responder a mensagem anterior desta conversa: o texto segue para ela, sem o aviso do Offline
      or exists (select 1 from zap_mensagens m where m.conversa_id = c.id and m.id <> new.id and m.direcao = 'entrada'
                   and m.bot_ia in ('plantao:agora', 'plantao:pedida', 'plantao:lendo')
                   and m.criado_em > now() - interval '3 minutes');$a$);
    if n = d or position('plantao:lendo' in n) = 0 or position('mídia espera' in n) = 0 then
      raise exception 'F1043: zap_offline_gatilho mudou';
    end if;
    execute n;
  end if;

  -- 1c · zap_plantao_vencidas: a mídia sem texto vai à IA depois de 1 minuto (o áudio segue com 3)
  d := pg_get_functiondef('public.zap_plantao_vencidas'::regproc);
  if position('F1043' in d) = 0 then
    n := replace(d, $a$select m.id, m.conversa_id, m.seq, m.momento, m.bot_ia, m.texto from zap_mensagens m$a$,
                    $a$select m.id, m.conversa_id, m.seq, m.momento, m.bot_ia, m.texto from zap_mensagens m   -- F1043$a$);
    n := replace(n, $a$or m.criado_em < now() - interval '3 minutes'))$a$,
                    $a$or m.criado_em < now() - interval '3 minutes'
                                                   or m.tipo <> 'audio' and m.criado_em < now() - interval '1 minute'))$a$);
    if n = d or position($a$m.tipo <> 'audio'$a$ in n) = 0 then raise exception 'F1043: zap_plantao_vencidas mudou'; end if;
    execute n;
  end if;
end $$;
