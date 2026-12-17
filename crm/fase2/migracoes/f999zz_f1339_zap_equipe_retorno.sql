-- F1339 · ZAP-08 (auditoria 14.12.2026): toda passagem da IA à equipe ganha dono e prazo.
-- Vira um retorno da conversa (zap_retornos, origem 'ia_equipe') para quem atende, ou para o advogado
-- da conversa, com prazo de 2 horas úteis (8h às 18h, dias úteis do escritório). O relógio avisa
-- ao vencer e conclui sozinho o retorno quando alguém da equipe responde ao cliente.
alter table public.zap_retornos add column if not exists origem text;

create or replace function public.zap_horas_uteis(p_de timestamptz, p_horas int)
returns timestamptz language plpgsql stable set search_path = public as $$
declare t timestamp := p_de at time zone 'America/Sao_Paulo'; resto interval := make_interval(hours => p_horas);
        fim timestamp; i int := 0;
begin
  loop
    i := i + 1; exit when i > 60;
    if not dia_util_escritorio(t::date) or t::time >= time '18:00' then
      t := (t::date + 1) + time '08:00'; continue;
    end if;
    if t::time < time '08:00' then t := t::date + time '08:00'; end if;
    fim := t::date + time '18:00';
    if t + resto <= fim then return (t + resto) at time zone 'America/Sao_Paulo'; end if;
    resto := resto - (fim - t);
    t := (t::date + 1) + time '08:00';
  end loop;
  return p_de + make_interval(hours => p_horas);
end $$;

create or replace function public.zap_equipe_retorno(p_conversa uuid, p_pergunta text)
returns uuid language plpgsql security definer set search_path = public as $$
declare c zap_conversas; v uuid;
begin
  select * into c from zap_conversas where id = p_conversa;
  if c.id is null then return null; end if;
  -- um retorno aberto da IA por conversa: a nova passagem só atualiza a pergunta
  select id into v from zap_retornos where conversa_id = p_conversa and origem = 'ia_equipe' and feito_em is null;
  if v is not null then
    update zap_retornos set nota = left(coalesce(nullif(trim(p_pergunta), ''), nota), 300) where id = v;
    return v;
  end if;
  insert into zap_retornos (conversa_id, quando, colaborador_id, nota, origem)
  values (p_conversa, zap_horas_uteis(now(), 2), coalesce(c.atendente_id, zap_advogado_da_conversa(p_conversa)),
          left(coalesce(nullif(trim(p_pergunta), ''), 'A IA passou a conversa à equipe'), 300), 'ia_equipe')
  returning id into v;
  return v;
end $$;
revoke all on function public.zap_equipe_retorno(uuid, text) from public, anon, authenticated;
grant execute on function public.zap_equipe_retorno(uuid, text) to service_role;

create or replace function public.zap_relogio()
 returns integer language plpgsql security definer set search_path to 'public' as $function$
declare n integer := 0; r record;
begin perform public.exigir_colaborador_ativo(); -- F1291-guarda

  -- ponte (30 s) e pg_cron (1 min) chamam os dois: a linha do relógio é a trava. A segunda
  -- chamada espera a primeira e, vendo o carimbo novo, sai; duas voltas juntas avisariam o
  -- retorno e chamariam a IA duas vezes
  insert into zap_saude (componente) values ('relogio') on conflict (componente) do nothing;
  update zap_saude set visto_em = now(), ok = true, detalhe = null
   where componente = 'relogio' and (visto_em is null or visto_em < now() - interval '20 seconds');
  if not found then return 0; end if;

  update zap_mensagens set status = 'fila'
   where status = 'agendada' and enviar_em <= now();
  get diagnostics n = row_count;
  -- F1339 · o retorno da IA se conclui quando alguém da equipe responde ao cliente
  update zap_retornos z set feito_em = now()
   where z.origem = 'ia_equipe' and z.feito_em is null
     and exists (select 1 from zap_mensagens m where m.conversa_id = z.conversa_id and m.direcao = 'saida'
                  and m.autor_id is not null and m.momento > z.criado_em);
  for r in select z.id, z.conversa_id, coalesce(z.colaborador_id, c.atendente_id) quem, z.nota, z.origem,
                  coalesce(nullif(trim(c.nome_perfil), ''), c.telefone) nome
             from zap_retornos z join zap_conversas c on c.id = z.conversa_id
            where z.feito_em is null and z.avisado_em is null and z.quando <= now() loop
    if r.quem is not null then
      insert into mencoes (para_id, conversa_id, texto)
      values (r.quem, r.conversa_id, case when r.origem = 'ia_equipe' then '⏰ Prazo vencido: a IA passou à equipe e ninguém respondeu '
                                          else '⏰ Retorno: responder ' end || coalesce(r.nome, 'o contato')
              || coalesce(' — ' || nullif(trim(r.nota), ''), ''));
    elsif r.origem = 'ia_equipe' then
      -- F1339 · sem dono, todos os advogados recebem o aviso (regra 'todos' de 25.10.2026)
      insert into mencoes (para_id, conversa_id, texto)
      select a.id, r.conversa_id, '⏰ Prazo vencido: a IA passou à equipe e ninguém respondeu ' || coalesce(r.nome, 'o contato')
             || coalesce(' — ' || nullif(trim(r.nota), ''), '')
        from zap_advogados() a;
    end if;
    update zap_retornos set avisado_em = now() where id = r.id;
  end loop;
  perform zap_bot_esperas();
  perform zap_triagem_vencidas();
  perform zap_plantao_vencidas();
  perform zap_push_audios_vencidos();
  perform push_resumo_vez();
  -- faxina e saúde não podem derrubar o que veio antes
  begin
    -- a leitura da IA que ninguém mais espera (o pedido da conversa já é de outra mensagem).
    -- F593 · o cliente escreveu de novo e o pedido passou à mensagem nova: substituída, não falha
    update zap_mensagens m set bot_ia = 'plantao:substituida'
     where m.bot_ia = 'plantao:lendo'
       and not exists (select 1 from zap_conversas c
                        where c.id = m.conversa_id and c.plantao->>'pedido_msg' = m.id::text)
       and exists (select 1 from zap_mensagens n
                    where n.conversa_id = m.conversa_id and n.direcao = 'entrada' and n.seq > m.seq);
    update zap_mensagens m set bot_ia = 'plantao:falhou'
     where m.bot_ia = 'plantao:lendo'
       and not exists (select 1 from zap_conversas c
                        where c.id = m.conversa_id and c.plantao->>'pedido_msg' = m.id::text);
    perform set_config('zap.via_funcao', '1', true);
    update zap_conversas set sugestao_ia = null
     where sugestao_ia is not null and (sugestao_ia->>'em')::timestamptz < now() - interval '24 hours';
    perform zap_saude_vez();
  exception when others then null;
  end;
  return n;
end $function$;
