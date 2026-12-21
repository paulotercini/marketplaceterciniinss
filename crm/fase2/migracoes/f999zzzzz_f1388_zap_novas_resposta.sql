-- F1388 · WhatsApp: conversa respondida deixa de constar em Novas (pedido do Paulo, 21.12.2026: "várias mensagens estão
-- constando como novas, mas, na verdade, não são novas").
-- Causas medidas nas abertas do Paulo em 21.12: (1) a confirmação do robô ("Seu atendimento ... está confirmado") e o envio
-- por botão (Enviar pela IA, rascunho liberado) não contavam como resposta; (2) o rascunho da sugestão virava a última mensagem
-- da lista (ultimo_texto/ultima_em) sem ter saído; (3) a despedida era medida em ultimo_texto, que podia ser o robô ou o rascunho.
-- Resposta = saída que saiu (sem rascunho/agendada), sem aviso automático, de pessoa (sem robô, ou com autor no CRM) ou a
-- confirmação do atendimento pedida pelo próprio cliente (bot_ia 'conf:confirmou'). A IA do plantão continua sem contar.

alter table public.zap_conversas add column if not exists ultima_entrada_texto text;

create or replace function public.zap_eh_resposta(m public.zap_mensagens) returns boolean
language sql immutable as $$
  select m.direcao = 'saida' and m.aviso_chave is null
     and coalesce(m.status, '') not in ('rascunho', 'agendada', 'erro')
     and (not coalesce(m.por_bot, false) or m.autor_id is not null or m.bot_ia = 'conf:confirmou')
$$;

create or replace function public.zap_marcas_conversa() returns trigger
language plpgsql security definer set search_path = public as $$
declare w timestamptz := coalesce(new.quando_wa, new.criado_em);
begin
  if tg_op = 'UPDATE' then w := now(); end if;   -- rascunho ou agendada que saiu agora
  if new.direcao = 'entrada' then
    update zap_conversas set ultima_entrada_em = greatest(coalesce(ultima_entrada_em, w), w),
           ultima_entrada_texto = case when w >= coalesce(ultima_entrada_em, '-infinity')
                                       then left(coalesce(nullif(trim(new.texto), ''), '[' || new.tipo || ']'), 200)
                                       else ultima_entrada_texto end
     where id = new.conversa_id;
  elsif zap_eh_resposta(new) then
    update zap_conversas set ultima_resposta_em = greatest(coalesce(ultima_resposta_em, w), w)
     where id = new.conversa_id;
  end if;
  return null;
end $$;
revoke execute on function public.zap_marcas_conversa() from public, anon;

-- o rascunho e a agendada só entram na lista quando saem
create or replace function public.zap_envio_liberado() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update zap_conversas set
    ultima_em    = greatest(coalesce(ultima_em, now()), now()),
    ultimo_texto = left(coalesce(nullif(trim(new.texto), ''), '[' || new.tipo || ']'), 200),
    nao_lidas    = case when zap_eh_resposta(new) then 0 else nao_lidas end
   where id = new.conversa_id;
  return null;
end $$;
revoke execute on function public.zap_envio_liberado() from public, anon, authenticated;

drop trigger if exists zap_v_marcas_upd on public.zap_mensagens;
create trigger zap_v_marcas_upd after update of status on public.zap_mensagens
  for each row when (new.direcao = 'saida' and old.status in ('rascunho', 'agendada')
                     and new.status not in ('rascunho', 'agendada', 'erro'))
  execute function public.zap_marcas_conversa();
drop trigger if exists zap_v_envio_upd on public.zap_mensagens;
create trigger zap_v_envio_upd after update of status on public.zap_mensagens
  for each row when (new.direcao = 'saida' and old.status in ('rascunho', 'agendada')
                     and new.status not in ('rascunho', 'agendada', 'erro'))
  execute function public.zap_envio_liberado();

-- zap_toque: o rascunho e a agendada não sobem a conversa nem viram a última mensagem
do $$
declare d text := pg_get_functiondef('public.zap_toque()'::regprocedure);
begin
  if position('F1388' in d) = 0 then
    d := replace(d, $x$if new.direcao = 'interna' then return new; end if;$x$,
      $x$if new.direcao = 'interna' then return new; end if;
  -- F1388: rascunho e agendada entram na lista quando saem (zap_envio_liberado)
  if coalesce(new.status, '') in ('rascunho', 'agendada') then return new; end if;$x$);
    if position('F1388' in d) = 0 then raise exception 'zap_toque mudou: trecho não encontrado'; end if;
    execute d;
  end if;
end $$;

-- a confirmação pedida pelo cliente fica marcada como resposta
create or replace function public.zap_conf_confirmado(p_conversa uuid, p_ok boolean, p_erro text)
returns void language plpgsql security definer set search_path = public as $$
declare c zap_conversas;
begin
  select * into c from zap_conversas where id = p_conversa;
  if p_ok then
    update zap_conversas set confirmacao = confirmacao || jsonb_build_object('estado', 'confirmado', 'confirmado_em', now(), 'agenda', 'ok') where id = p_conversa;
    insert into zap_mensagens (conversa_id, direcao, por_bot, bot_ia, texto, status)
    select p_conversa, 'saida', true, 'conf:confirmou', zap_conf_preencher(valor, c.confirmacao), 'fila' from config_app where chave = 'zap_conf_sim' and trim(valor) <> '';
    perform zap_nota_sistema(p_conversa, null, '📅 O cliente confirmou o atendimento de ' || (c.confirmacao->>'rotulo') || ', e a agenda foi atualizada.');
  else
    perform zap_conf_avisar(p_conversa, '📅 O cliente confirmou o atendimento de ' || (c.confirmacao->>'rotulo') || ', mas a agenda não foi atualizada (' || left(coalesce(p_erro, ''), 120) || '): confirme à mão.');
  end if;
end $$;

-- marca as confirmações já enviadas nos últimos 30 dias (só a etiqueta bot_ia; texto e envio intactos)
update public.zap_mensagens m set bot_ia = 'conf:confirmou'
 where m.direcao = 'saida' and m.por_bot and m.bot_ia is null and m.aviso_chave is null and m.autor_id is null
   and m.criado_em > now() - interval '30 days'
   and m.texto like split_part((select valor from config_app where chave = 'zap_conf_sim'), '{', 1) || '%'
   and length(split_part((select valor from config_app where chave = 'zap_conf_sim'), '{', 1)) >= 10;

-- recalcula as marcas das abertas pela regra nova (colunas derivadas; nenhuma mensagem é alterada)
update public.zap_conversas c set
  ultima_resposta_em = (select max(coalesce(m.quando_wa, m.criado_em)) from zap_mensagens m
                         where m.conversa_id = c.id and zap_eh_resposta(m)),
  ultima_entrada_texto = (select left(coalesce(nullif(trim(m.texto), ''), '[' || m.tipo || ']'), 200) from zap_mensagens m
                           where m.conversa_id = c.id and m.direcao = 'entrada'
                           order by coalesce(m.quando_wa, m.criado_em) desc limit 1)
 where c.status = 'aberta';
-- a abertas cuja última mensagem é rascunho ou agendada voltam a mostrar a última que saiu
update public.zap_conversas c set ultima_em = u.em, ultimo_texto = u.texto
  from (select distinct on (m.conversa_id) m.conversa_id, coalesce(m.quando_wa, m.criado_em) em,
               left(coalesce(nullif(trim(m.texto), ''), '[' || m.tipo || ']'), 200) texto
          from zap_mensagens m join zap_conversas z on z.id = m.conversa_id and z.status = 'aberta'
         where m.direcao in ('entrada', 'saida') and coalesce(m.status, '') not in ('rascunho', 'agendada')
         order by m.conversa_id, coalesce(m.quando_wa, m.criado_em) desc) u
 where c.id = u.conversa_id and c.status = 'aberta'
   and exists (select 1 from zap_mensagens r where r.conversa_id = c.id and r.status in ('rascunho', 'agendada')
                 and coalesce(r.quando_wa, r.criado_em) >= coalesce(u.em, '-infinity'));
