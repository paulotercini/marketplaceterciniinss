-- F1595 (Paulo, 30.12.2026): o 👍 do cliente na pergunta "quais documentos trazer?" é um "sim". A reação não é mensagem,
-- não chegava à IA e a pergunta ficava sem resposta. O gatilho chama a IA, que lê a reação como a resposta do cliente.

-- a hora da reação afirmativa à última mensagem do escritório, se ela for a pergunta dos documentos
create or replace function public.zap_docs_reacao(p_conversa uuid) returns timestamptz
language plpgsql stable security definer set search_path = public as $$
begin
  return (select r.criado_em
    from (select id, texto from zap_mensagens where conversa_id = p_conversa and direcao = 'saida' order by seq desc limit 1) m
    join zap_reacoes r on r.mensagem_id = m.id and r.de = 'cliente' and zap_conf_emoji(r.emoji) = 'sim'
   where m.texto ~* 'quais documentos trazer[^?]*\?'
   limit 1);
end $$;
revoke all on function public.zap_docs_reacao(uuid) from public, anon, authenticated;
grant execute on function public.zap_docs_reacao(uuid) to service_role;

create or replace function public.zap_docs_reacao_gatilho() returns trigger
language plpgsql security definer set search_path = public as $$
declare m zap_mensagens; c zap_conversas; v_ult uuid;
begin
  if new.de <> 'cliente' or zap_conf_emoji(new.emoji) is distinct from 'sim'
     or (tg_op = 'UPDATE' and old.emoji is not distinct from new.emoji)
     or coalesce((select valor from config_app where chave = 'zap_ia_plantao'), 'nao') <> 'sim' then return new; end if;
  select * into m from zap_mensagens where id = new.mensagem_id;
  if not found or not coalesce(m.por_bot, false) or m.momento < now() - interval '1 day' or zap_docs_reacao(m.conversa_id) is null then return new; end if;
  select * into c from zap_conversas where id = m.conversa_id;
  if c.automatica or c.sem_ia then return new; end if;
  -- a IA responde sempre a uma mensagem do cliente: a última dele. Se já há uma depois da pergunta, ela mesma leva a reação
  select id into v_ult from zap_mensagens x where x.conversa_id = c.id and x.direcao = 'entrada' order by x.seq desc limit 1;
  if v_ult is null or exists (select 1 from zap_mensagens x where x.conversa_id = c.id and x.direcao = 'entrada' and x.seq > m.seq
                                and x.bot_ia in ('plantao:pedida', 'plantao:lendo', 'plantao:agora', 'plantao:espera')) then return new; end if;
  perform zap_plantao_chamar(v_ult);
  return new;
end $$;
revoke all on function public.zap_docs_reacao_gatilho() from public, anon, authenticated;

drop trigger if exists zap_docs_reacao on public.zap_reacoes;
create trigger zap_docs_reacao after insert or update of emoji on public.zap_reacoes
  for each row execute function public.zap_docs_reacao_gatilho();
