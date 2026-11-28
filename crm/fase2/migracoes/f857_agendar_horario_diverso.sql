-- F857: no Agendar com dia e horário escolhidos, quando o cliente agenda outro horário,
-- o advogado recebe menção com o horário agendado.
create or replace function public.agendar_marcado(p_conversa uuid, p_data date, p_inicio text)
returns void language plpgsql security definer set search_path = public as $$
declare a jsonb;
begin
  select agendar into a from zap_conversas where id = p_conversa and agendar->>'estado' = 'aguardando';
  if a is null then return; end if;
  if a->>'quando' = 'data' and (p_data::text <> a->>'data' or left(p_inicio, 5) <> left(a->>'hora', 5)) then
    insert into mencoes (para_id, conversa_id, texto)
    select k.id, p_conversa, '📅 Atendimento agendado em horário diverso do escolhido (' || to_char((a->>'data')::date, 'DD/MM') || ' às ' ||
           left(a->>'hora', 5) || '): ' || to_char(p_data, 'DD/MM') || ' às ' || left(p_inicio, 5) || '. Assunto: ' || coalesce(a->>'motivo', '')
      from colaboradores k where k.ativo and lower(split_part(k.nome, ' ', 1)) = a->>'prof';
  end if;
  perform agendar_fechar(p_conversa);
end $$;
revoke all on function public.agendar_marcado(uuid, date, text) from public, anon, authenticated;
