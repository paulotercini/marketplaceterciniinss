-- F1286 · as marcas da conversa (F493) usam a hora da mensagem no WhatsApp, e não a hora em que entrou no banco:
-- a mensagem antiga trazida do celular (histórico) contava como resposta recente da equipe e escondia a pergunta sem resposta.
create or replace function public.zap_marcas_conversa() returns trigger
language plpgsql security definer set search_path = public as $$
declare w timestamptz := coalesce(new.quando_wa, new.criado_em);
begin
  if new.direcao = 'entrada' then
    update zap_conversas set ultima_entrada_em = greatest(coalesce(ultima_entrada_em, w), w)
     where id = new.conversa_id;
  elsif new.direcao = 'saida' and not coalesce(new.por_bot, false) and new.aviso_chave is null
        and coalesce(new.status, '') not in ('rascunho', 'agendada') then
    update zap_conversas set ultima_resposta_em = greatest(coalesce(ultima_resposta_em, w), w)
     where id = new.conversa_id;
  end if;
  return null;
end $$;
revoke execute on function public.zap_marcas_conversa() from public, anon;

-- recalcula as abertas (colunas derivadas; nenhuma mensagem é alterada)
update public.zap_conversas c set
  ultima_entrada_em = (select max(coalesce(m.quando_wa, m.criado_em)) from zap_mensagens m
                        where m.conversa_id = c.id and m.direcao = 'entrada'),
  ultima_resposta_em = (select max(coalesce(m.quando_wa, m.criado_em)) from zap_mensagens m
                         where m.conversa_id = c.id and m.direcao = 'saida'
                           and not coalesce(m.por_bot, false) and m.aviso_chave is null
                           and coalesce(m.status, '') not in ('rascunho', 'agendada'))
 where c.status = 'aberta';
