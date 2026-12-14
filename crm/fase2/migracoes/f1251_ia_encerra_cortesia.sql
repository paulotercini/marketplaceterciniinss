-- F1251 · a conversa que a IA conduz sozinha e termina em cortesia, propaganda ou mensagem sem pedido sai da aba
-- "Com a IA": o plantão a encerra (pedido do Paulo, 13.12.2026). Nova mensagem do cliente reabre a conversa.
create or replace function zap_ia_encerrar_cortesia(p_conversa uuid, p_motivo text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare c zap_conversas;
begin
  select * into c from zap_conversas where id = p_conversa;
  if not found or c.status = 'resolvida' or c.atendente_id is not null
     or coalesce(c.plantao->>'modo','') not in ('conversa','lead') or c.plantao ? 'agendado_em' and c.plantao->>'agendado_em' is not null then
    return false;
  end if;
  if exists (select 1 from zap_retornos where conversa_id = p_conversa and feito_em is null) then return false; end if;
  if exists (select 1 from zap_mensagens where conversa_id = p_conversa and direcao = 'saida' and status = 'agendada') then return false; end if;
  perform zap_nota_sistema(p_conversa, null, 'Encerrada pela IA: ' || coalesce(nullif(trim(p_motivo),''), 'cortesia, sem pedido')
    || '. Nova mensagem do cliente reabre a conversa.');
  perform zap_encerrar(p_conversa, 'Encerrada pela IA: ' || coalesce(nullif(trim(p_motivo),''), 'cortesia, sem pedido'), null);
  return true;
end $$;
revoke all on function zap_ia_encerrar_cortesia(uuid, text) from public, anon, authenticated;
grant execute on function zap_ia_encerrar_cortesia(uuid, text) to service_role;
