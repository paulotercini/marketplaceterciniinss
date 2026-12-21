-- F1385 (Paulo, 21.12.2026): mensagem enviada com um tique, embora o cliente tenha respondido depois.
-- O WhatsApp às vezes não devolve o recibo (7 dias até 21.12: 181 de 695 envios sem recibo, 171 deles com resposta posterior do cliente).
-- Quem responde leu: a mensagem do cliente marca como lida a saída anterior que ainda estava "enviada" (um tique).
-- A ponte só sobe o status (enviada → entregue → lida), então o recibo atrasado não rebaixa.

create or replace function public.zap_resposta_marca_lida()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.direcao = 'entrada' then
    update zap_mensagens set status = 'lida'
     where conversa_id = new.conversa_id and direcao = 'saida' and status in ('enviada', 'entregue')
       and externo_id is not null and momento <= new.momento and momento > new.momento - interval '7 days';
  end if;
  return null;
end $$;
revoke execute on function public.zap_resposta_marca_lida() from public, anon, authenticated;

drop trigger if exists zap_resposta_marca_lida on public.zap_mensagens;
create trigger zap_resposta_marca_lida after insert on public.zap_mensagens
  for each row when (new.direcao = 'entrada') execute function public.zap_resposta_marca_lida();

-- as dos últimos 7 dias que já tiveram resposta
update zap_mensagens s set status = 'lida'
 where s.direcao = 'saida' and s.status in ('enviada', 'entregue') and s.externo_id is not null
   and s.criado_em > now() - interval '7 days'
   and exists (select 1 from zap_mensagens e where e.conversa_id = s.conversa_id and e.direcao = 'entrada' and e.momento > s.momento);
