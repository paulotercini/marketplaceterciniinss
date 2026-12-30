-- F1610 · envio automático das respostas da IA do WhatsApp (Paulo, 30.12.2026)
-- 1) a conversa que a própria IA atribuiu ao advogado segue com ela enquanto ninguém da equipe escrever nem assumir;
-- 2) quem escreve está na ficha? e as perícias e audiências marcadas do cliente; 3) notícia do cliente na ficha;
-- 4) comando de envio da gerência, que nasce desligado.

-- A IA marcou o responsável (plantao.ia_atribuiu) e desde então nenhuma pessoa escreveu, assumiu nem recebeu a conversa
create or replace function public.zap_ia_atribuiu(p_conversa uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(c.plantao->'ia_atribuiu'->>'id' = c.atendente_id::text
     and zap_equipe_escreveu(c.id, (c.plantao->'ia_atribuiu'->>'desde')::timestamptz) is null
     and not exists (select 1 from zap_transferencias t where t.conversa_id = c.id and t.tipo <> 'robo'
                       and t.em >= (c.plantao->'ia_atribuiu'->>'em')::timestamptz)
     and (select count(*) from zap_mensagens b where b.conversa_id = c.id and b.bot_ia = 'plantao:resposta'
            and b.momento > now() - interval '24 hours') < 15, false)
    from zap_conversas c where c.id = p_conversa $$;

create or replace function public.zap_ia_segue(p_conversa uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(c.confirmacao->>'estado', '') not in ('aguardando', 'remarcando')
     and ((coalesce(c.plantao->>'modo' in ('conversa', 'lead'), false)
     and zap_equipe_escreveu(c.id, coalesce((c.plantao->>'ia_desde')::timestamptz,
           (select max(m.criado_em) from zap_mensagens m
             where m.conversa_id = c.id and m.direcao = 'saida' and m.por_bot))) is null)
     or (coalesce(c.agendar->>'estado' = 'aguardando', false)   -- sem o coalesce saía nulo, e a conversa assumida sem fala da equipe recebia envio em vez de rascunho
     and zap_equipe_escreveu(c.id, greatest((c.agendar->>'em')::timestamptz,
           coalesce((c.agendar->>'enviar_em')::timestamptz, (c.agendar->>'em')::timestamptz))) is null)
     or zap_ia_atribuiu(c.id))
    from zap_conversas c where c.id = p_conversa $$;

do $m$
declare d text; v_erro constant text := 'F1610: trecho não encontrado; rever os pontos de troca';
  g1 text := $a$elsif c.plantao->>'modo' in ('lead', 'conversa') or zap_plantao_interativa(c.id) then$a$;
  p1 text := $a$'interativa', c.plantao->>'modo' in ('lead', 'conversa') or coalesce(zap_plantao_interativa(c.id), false),$a$;
  a1 text := $a$  if v_adv is not null and v_acao <> 'agendar' and c.atendente_id is null and not coalesce(c.ia_conversa, false) then
    update zap_conversas set atendente_id = v_adv where id = c.id;
  end if;$a$;
begin
  d := pg_get_functiondef('public.zap_plantao_gatilho()'::regprocedure);
  if position('zap_ia_atribuiu' in d) = 0 then
    if position(g1 in d) = 0 then raise exception '%', v_erro; end if;
    execute replace(d, g1, $b$elsif c.plantao->>'modo' in ('lead', 'conversa') or zap_plantao_interativa(c.id) or zap_ia_segue(c.id) /* F1610 */ and zap_ia_atribuiu(c.id) then$b$);
  end if;
  d := pg_get_functiondef('public.zap_plantao_pegar(uuid)'::regprocedure);
  if position('zap_ia_atribuiu' in d) = 0 then
    if position(p1 in d) = 0 then raise exception '%', v_erro; end if;
    execute replace(d, p1, $b$'interativa', c.plantao->>'modo' in ('lead', 'conversa') or coalesce(zap_plantao_interativa(c.id), false) or zap_ia_atribuiu(c.id),$b$);
  end if;
  d := pg_get_functiondef('public.zap_plantao_aplicar(uuid,text,text,text,boolean,text,text,text)'::regprocedure);
  if position('ia_atribuiu' in d) = 0 then
    if position(a1 in d) = 0 then raise exception '%', v_erro; end if;
    -- "falar com advogado" entrega a conversa: sai a marca, e o que vier depois é rascunho para o advogado
    execute replace(d, a1, $b$  if v_adv is not null and v_acao <> 'agendar' and not coalesce(c.ia_conversa, false)
     and (c.atendente_id is null or (p_assunto like 'falar com advogado%' and zap_ia_atribuiu(c.id))) then
    update zap_conversas set atendente_id = v_adv,
           plantao = case when p_assunto like 'falar com advogado%' then plantao - 'ia_atribuiu'
                          else coalesce(plantao, '{}'::jsonb) || jsonb_build_object('ia_atribuiu', jsonb_build_object('id', v_adv, 'em', now(), 'desde', m.momento)) end
     where id = c.id;
  end if;$b$);
  end if;
end $m$;

-- Quem escreve de outro número consta da ficha (telefone listado e em uso)? E o que há marcado para o cliente
create or replace function public.zap_ficha_contato(p_conversa uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'na_ficha', nullif(trim(c.contato_relacao), '') is not null or exists (
      select 1 from jsonb_array_elements(case when jsonb_typeof(k.telefones) = 'array' then k.telefones else '[]'::jsonb end) t
       where fone_ddd8(t->>'numero') = fone_ddd8(c.telefone) and coalesce(t->>'obs', '') !~* '(anterior|antig|conferir|errad|n[aã]o usar|n[aã]o [eé])'),
    'eventos', (select coalesce(jsonb_agg(jsonb_build_object('tipo', e.tipo, 'data', to_char(e.data_hora at time zone 'America/Sao_Paulo', 'DD/MM/YYYY'),
                  'hora', nullif(to_char(e.data_hora at time zone 'America/Sao_Paulo', 'HH24:MI'), '00:00'), 'local', nullif(trim(e.local), ''),
                  'obs', nullif(left(trim(e.obs), 300), ''),
                  'duvida', exists (select 1 from eventos o where o.caso_id = e.caso_id and o.tipo = e.tipo and o.id <> e.id and coalesce(o.status, '') <> 'cancelada'
                              and (o.data_hora at time zone 'America/Sao_Paulo')::date = (e.data_hora at time zone 'America/Sao_Paulo')::date))
                  order by e.data_hora), '[]'::jsonb)
                  from eventos e join casos s on s.id = e.caso_id
                 where s.cliente_id = k.id and e.status = 'agendada' and s.excluido is null
                   and (e.data_hora at time zone 'America/Sao_Paulo')::date >= (now() at time zone 'America/Sao_Paulo')::date))
    from zap_conversas c join clientes k on k.id = c.cliente_id where c.id = p_conversa $$;

-- Cirurgia, perícia realizada, atraso: o fato contado pelo cliente entra na ficha, uma vez por dia e por texto
create or replace function public.zap_noticia_registrar(p_conversa uuid, p_texto text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_caso uuid; v_txt text := 'Informado pelo WhatsApp: ' || left(trim(coalesce(p_texto, '')), 500); v uuid;
begin
  if trim(coalesce(p_texto, '')) = '' then return null; end if;
  select k.id into v_caso from zap_conversas c join casos k on k.cliente_id = c.cliente_id
   where c.id = p_conversa and k.fase <> 'encerrado' and k.excluido is null and not coalesce(k.pre_caso, false) order by k.criado_em desc limit 1;
  if v_caso is null or exists (select 1 from andamentos where caso_id = v_caso and origem = 'whatsapp' and texto = v_txt
                                and criado_em > now() - interval '1 day') then return null; end if;
  insert into andamentos (caso_id, texto, origem) values (v_caso, v_txt, 'whatsapp') returning id into v;
  return v;
end $$;

-- Comando de envio da gerência: corrige ou completa UMA conversa em que a IA falhou. Nasce desligado (só o administrador altera zap_%).
-- Fora dele: conversa com pessoa da equipe, cliente que não escreveu nas últimas 24 h, segunda mensagem para a mesma fala,
-- a lista de contato de 12/01 e o que passar do limite do dia.
insert into public.config_app (chave, valor) values ('zap_gerencia_envio', 'nao'), ('zap_gerencia_max_dia', '10') on conflict (chave) do nothing;
create or replace function public.zap_gerencia_enviar(p_conversa uuid, p_texto text) returns text
language plpgsql security definer set search_path = public as $$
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
  v_max := coalesce(nullif((select valor from config_app where chave = 'zap_gerencia_max_dia'), ''), '10')::int;
  if (select count(*) from zap_mensagens where bot_ia = 'gerencia'
       and (criado_em at time zone 'America/Sao_Paulo')::date = (now() at time zone 'America/Sao_Paulo')::date) >= v_max then return 'limite do dia'; end if;
  insert into zap_mensagens (conversa_id, direcao, por_bot, tipo, texto, status, bot_ia) values (c.id, 'saida', true, 'texto', v_txt, 'fila', 'gerencia');
  perform zap_nota_sistema(c.id, null, 'Gerência do WhatsApp (Claude): mensagem de correção enviada ao cliente.');
  return 'enviada';
end $$;

revoke all on function public.zap_ia_atribuiu(uuid), public.zap_ficha_contato(uuid), public.zap_noticia_registrar(uuid, text), public.zap_gerencia_enviar(uuid, text) from public, anon, authenticated;
grant execute on function public.zap_ia_atribuiu(uuid), public.zap_ficha_contato(uuid), public.zap_noticia_registrar(uuid, text) to service_role;
grant execute on function public.zap_gerencia_enviar(uuid, text) to authenticated;
