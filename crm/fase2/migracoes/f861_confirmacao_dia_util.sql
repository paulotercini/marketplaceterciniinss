-- F861 · cobrança da confirmação no domingo (pedido do Paulo, 29.11.2026): o reenvio das 9h saiu no
-- domingo para um atendimento de segunda que o cliente já mandara cancelar na sexta, e cuja confirmação
-- original a equipe apagara. Agora nada automático da confirmação sai em sábado, domingo ou feriado
-- (pericia_util), e o reenvio não sai se a confirmação original foi apagada ou se o cliente pediu cancelamento.

create or replace function public.zap_conf_disparar()
returns void language plpgsql security definer set search_path = public as $$
declare v_pedido text := gen_random_uuid()::text;
begin
  if coalesce((select valor from config_app where chave = 'zap_conf_ligado'), 'nao') <> 'sim' then return; end if;
  if not pericia_util((now() at time zone 'America/Sao_Paulo')::date) then return; end if;
  insert into config_app (chave, valor) values ('zap_conf_pedido', v_pedido || '|' || extract(epoch from now())::bigint)
  on conflict (chave) do update set valor = excluded.valor;
  perform net.http_post(url := (select valor from config_app where chave = 'zap_conf_url'),
    body := jsonb_build_object('acao', 'enviar', 'pedido', v_pedido, 'terca', (select valor from config_app where chave = 'zap_conf_terca')),
    headers := '{"Content-Type":"application/json"}'::jsonb, timeout_milliseconds := 120000);
end $$;

create or replace function public.zap_conf_relatorio(p_sem_telefone jsonb)
returns integer language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0; v_amanha date := (now() at time zone 'America/Sao_Paulo')::date + 1; v_txt text;
begin
  if not pericia_util((now() at time zone 'America/Sao_Paulo')::date) then return 0; end if;
  for r in select z.id, z.confirmacao->>'evento' evento, z.confirmacao->>'estado' estado,
                  split_part(z.confirmacao->>'rotulo', ', com ', 1) quando from zap_conversas z
            where (z.confirmacao->>'estado' = 'aguardando' and (z.confirmacao->>'enviada_em')::timestamptz < now() - interval '12 hours'
                   or zap_conf_sem_retorno(z))
              and (z.confirmacao->>'data')::date = v_amanha
              and not coalesce((z.confirmacao->>'reenviada')::boolean, false)
              -- F861 · a equipe apagou a confirmação original: o atendimento não vale mais
              and not exists (select 1 from zap_mensagens a where a.aviso_ref = z.id
                                and a.aviso_chave = 'confirmacao:' || (z.confirmacao->>'evento') and a.apagada_em is not null)
              -- F861 · o cliente pediu para cancelar ou desmarcar nos últimos 7 dias
              and not exists (select 1 from zap_mensagens e where e.conversa_id = z.id and e.direcao = 'entrada'
                                and e.apagada_em is null and e.momento > now() - interval '7 days'
                                and e.texto ~* '(cancel|desmarc|n[ãa]o vou (mais )?(poder )?(ir|comparecer)|outro advogado)') loop
    if r.estado = 'remarcando' then
      v_txt := 'Ainda não recebemos a sua resposta. O seu atendimento de ' || r.quando
            || ' continua agendado. Deseja remarcar para outro dia ou podemos cancelar?';
    else
      select m.texto into v_txt from zap_mensagens m
       where m.aviso_chave = 'confirmacao:' || r.evento and m.aviso_ref = r.id limit 1;
      if coalesce(v_txt, '') <> '' then
        v_txt := case when v_txt ~* '^Ol[áa][^.!\n]*[.!]'
                      then regexp_replace(v_txt, '^(Ol[áa][^.!\n]*[.!])\s*', '\1 Ainda não recebemos a sua resposta. ', 'i')
                      else 'Ainda não recebemos a sua resposta. ' || v_txt end;
      end if;
    end if;
    if coalesce(v_txt, '') <> '' then
      begin
        insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, aviso_chave, aviso_ref)
        values (r.id, 'saida', true, v_txt, 'fila', 'confirmacao2:' || r.evento, r.id);
        n := n + 1;
      exception when unique_violation then null;
      end;
    end if;
    update zap_conversas set confirmacao = confirmacao || jsonb_build_object('reenviada', true, 'reenviada_em', now())
     where id = r.id;
  end loop;
  if jsonb_array_length(coalesce(p_sem_telefone, '[]')) > 0 then
    insert into mencoes (para_id, texto)
    select k.id, '📅 Atendimentos sem telefone na agenda, confirme por ligação: '
                 || (select string_agg(x, '; ') from jsonb_array_elements_text(p_sem_telefone) x)
      from colaboradores k where k.ativo and k.cargo in ('recepcao', 'estagiario');
  end if;
  return n;
end $$;

