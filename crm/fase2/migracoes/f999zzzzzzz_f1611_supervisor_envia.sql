-- F1611 (Paulo, 30.12.2026, 18h44, e 31.12.2026) · o supervisor envia a correção quando a IA falha, uma conversa por vez e sem
-- limite por dia; as demais travas de zap_gerencia_enviar não mudam. A IA deixa de se calar depois da primeira resposta.
CREATE OR REPLACE FUNCTION public.zap_gerencia_enviar(p_conversa uuid, p_texto text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c zap_conversas; v_ent zap_mensagens; v_txt text := trim(coalesce(p_texto, '')); v_max int;
begin
  perform exigir_colaborador_ativo();
  if auth.uid() is null or not exists (select 1 from colaboradores where auth_id = auth.uid() and ativo and (papel = 'assistente_ia' or sou_admin())) then
    raise exception 'Sem permissão' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('zap_gerencia_enviar'));
  if coalesce((select valor from config_app where chave = 'zap_gerencia_envio'), 'nao') <> 'sim' then return 'desligado'; end if;
  if length(v_txt) not between 2 and 1000 or v_txt ~ '\{[^}]*\}|\d{3}\.\d{3}\.\d{3}-\d{2}' then return 'texto recusado'; end if;
  select * into c from zap_conversas where id = p_conversa for update;
  if not found then return 'conversa não encontrada'; end if;
  if c.automatica or c.sem_ia or (c.atendente_id is not null and not zap_ia_atribuiu(c.id)) then return 'conversa com a equipe'; end if;
  if exists (select 1 from contato_pendencias p where p.estado not in ('retirada', 'resolvida')
              and (p.conversa_id = c.id or p.cliente_id = c.cliente_id or fone_ddd8(p.para_fone) = fone_ddd8(c.telefone))) then return 'lista de contato'; end if;
  select * into v_ent from zap_mensagens where conversa_id = c.id and direcao = 'entrada' order by momento desc, seq desc limit 1;
  if v_ent.id is null or v_ent.momento < now() - interval '24 hours' then return 'sem mensagem do cliente nas últimas 24 horas'; end if;
  if zap_equipe_escreveu(c.id, v_ent.criado_em) is not null then return 'conversa com a equipe'; end if;
  if exists (select 1 from zap_mensagens where conversa_id = c.id and bot_ia = 'gerencia' and criado_em >= v_ent.criado_em) then return 'já enviada para esta fala'; end if;
  v_max := nullif((select valor from config_app where chave = 'zap_gerencia_max_dia'), '')::int;   -- vazio: sem limite
  if (select count(*) from zap_mensagens where bot_ia = 'gerencia'
       and (criado_em at time zone 'America/Sao_Paulo')::date = (now() at time zone 'America/Sao_Paulo')::date) >= v_max then return 'limite do dia'; end if;
  insert into zap_mensagens (conversa_id, direcao, por_bot, tipo, texto, status, bot_ia) values (c.id, 'saida', true, 'texto', v_txt, 'fila', 'gerencia');
  perform zap_nota_sistema(c.id, null, 'Gerência do WhatsApp (Claude): mensagem de correção enviada ao cliente.');
  return 'enviada';
end $function$;
update public.config_app set valor = 'sim' where chave = 'zap_gerencia_envio';
update public.config_app set valor = '' where chave = 'zap_gerencia_max_dia';

-- "Uma resposta por espera" calava a IA por 4 horas e, fora do expediente, até a equipe escrever: no recesso, o cliente ficava sem resposta.
CREATE OR REPLACE FUNCTION public.zap_plantao_vencidas()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record; n integer := 0; v_min integer; v_fim timestamptz;
begin perform public.exigir_colaborador_ativo(); -- F1291-guarda

  if coalesce((select valor from config_app where chave = 'zap_ia_plantao'), 'nao') <> 'sim' then return 0; end if;
  v_min := case when zap_no_horario()
                then coalesce(nullif((select valor from config_app where chave = 'zap_plantao_min'), ''), '20')::int
                else coalesce(nullif((select valor from config_app where chave = 'zap_plantao_fora_min'), ''), '5')::int end;
  for r in select m.id, m.conversa_id, m.seq, m.momento, m.bot_ia, m.texto from zap_mensagens m   -- F1043
            where (m.bot_ia = 'plantao:espera' and m.criado_em < now() - make_interval(mins => v_min))
               or (m.bot_ia = 'plantao:espera' and m.criado_em < now() - interval '3 minutes' and zap_so_felicitacao(m.id))
               or (m.bot_ia = 'plantao:espera' and m.criado_em < now() - interval '1 minute' and exists (
                     select 1 from zap_conversas c join colaboradores k on k.id = c.atendente_id
                      where c.id = m.conversa_id and k.zap_offline_desde is null
                        and exists (select 1 from zap_mensagens x where x.conversa_id = c.id and x.direcao = 'saida'
                                      and not x.por_bot and x.momento < m.momento)))
               or (m.bot_ia = 'plantao:agora' and (trim(coalesce(m.texto, '')) not in ('') and m.texto not like '[áudio%'
                                                   or m.criado_em < now() - interval '3 minutes'
                                                   or m.tipo <> 'audio' and m.criado_em < now() - interval '1 minute'))
               or (m.bot_ia = 'plantao:espera' and m.criado_em < now() - interval '1 minute'
                   and zap_ia_adv_estado(m.conversa_id, m.momento, m.texto) = 'agora')
            order by m.criado_em loop
    if exists (select 1 from zap_mensagens x where x.conversa_id = r.conversa_id and x.direcao = 'entrada' and x.seq > r.seq) then
      update zap_mensagens set bot_ia = 'plantao:junto' where id = r.id;
    elsif exists (select 1 from zap_mensagens x where x.conversa_id = r.conversa_id and x.direcao = 'saida'
                    and not x.por_bot and x.momento >= r.momento) then
      update zap_mensagens set bot_ia = 'plantao:respondida' where id = r.id;
    elsif r.bot_ia = 'plantao:espera' and zap_so_felicitacao(r.id)
          and not exists (select 1 from zap_conversas c where c.id = r.conversa_id and (c.automatica or c.sem_ia)) then
      if exists (select 1 from zap_mensagens x where x.id = r.id and x.criado_em >= now() - interval '3 minutes') then continue; end if;
      perform zap_plantao_chamar(r.id);
    elsif r.bot_ia = 'plantao:espera'
          and coalesce(r.texto, '') !~* '(endere[cç]o|localiza[cç]|onde fica|onde [eé] o escrit|refer[eê]ncia|como cheg)'
          and exists (
            select 1 from zap_mensagens x where x.conversa_id = r.conversa_id and x.bot_ia = 'plantao:resposta'
               and (x.momento > now() - interval '4 hours' or not zap_no_horario())
               and x.momento > coalesce((select max(h.momento) from zap_mensagens h where h.conversa_id = r.conversa_id
                                           and h.direcao = 'saida' and not h.por_bot), '-infinity'))
          and (exists (select 1 from zap_conversas c where c.id = r.conversa_id and c.atendente_id is not null
                         and not zap_ia_segue(c.id) and zap_ia_adv_estado(c.id, r.momento, r.texto) is null)   -- F1611 · só a assumida sem a IA ligada
               or (select count(*) from zap_mensagens x where x.conversa_id = r.conversa_id and x.bot_ia = 'plantao:resposta'
                     and x.momento > now() - interval '1 hour') >= 8) then   -- robô do outro lado
      update zap_mensagens set bot_ia = 'plantao:ja_avisado' where id = r.id;
    elsif r.bot_ia = 'plantao:espera' and zap_ia_adv_estado(r.conversa_id, r.momento, r.texto) = 'esperar' then
      continue;   -- F1210 · ainda no prazo do advogado
    elsif r.bot_ia = 'plantao:espera' and zap_ia_adv_estado(r.conversa_id, r.momento, r.texto) = 'calar' then
      update zap_mensagens set bot_ia = 'plantao:advogado' where id = r.id;
    elsif exists (select 1 from zap_conversas c where c.id = r.conversa_id and (c.automatica or c.sem_ia)) then
      update zap_mensagens set bot_ia = 'plantao:fora' where id = r.id;
    else
      perform zap_plantao_chamar(r.id);
    end if;
    n := n + 1;
  end loop;
  for r in select c.id, (c.plantao->>'pedido_msg')::uuid msg, c.confirmacao from zap_conversas c
            where c.plantao ? 'pedido_em' and (c.plantao->>'pedido_em')::timestamptz < now() - interval '90 seconds' loop
    if coalesce((r.confirmacao->>'ler')::boolean, false) then
      perform zap_conf_ia_intencao(r.id, case r.confirmacao->>'classe' when 'sim' then 'confirmar' when 'nao' then 'remarcar' else 'outro' end, r.msg);
    end if;
    perform zap_plantao_aplicar(r.msg, 'falhou', null, null, false, null, null, null);
    n := n + 1;
  end loop;
  return n;
end $function$;
