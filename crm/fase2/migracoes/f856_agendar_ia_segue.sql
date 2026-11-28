-- F856: no agendamento pedido pelo escritório (botão Agendar), a IA segue respondendo
-- ao cliente mesmo com a conversa atribuída, até a equipe escrever depois do pedido.
create or replace function public.zap_ia_segue(p_conversa uuid)
 returns boolean language sql stable security definer set search_path to 'public'
as $function$
  select coalesce(c.confirmacao->>'estado', '') not in ('aguardando', 'remarcando')
     and ((coalesce(c.plantao->>'modo' in ('conversa', 'lead'), false)
     and zap_equipe_escreveu(c.id, coalesce((c.plantao->>'ia_desde')::timestamptz,
           (select max(m.criado_em) from zap_mensagens m
             where m.conversa_id = c.id and m.direcao = 'saida' and m.por_bot))) is null)
     or (c.agendar->>'estado' = 'aguardando'
     and zap_equipe_escreveu(c.id, greatest((c.agendar->>'em')::timestamptz,
           coalesce((c.agendar->>'enviar_em')::timestamptz, (c.agendar->>'em')::timestamptz))) is null))
    from zap_conversas c where c.id = p_conversa
$function$;
