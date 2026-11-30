-- F899 · a IA não responde por cima de quem atende (caso de 30.11.2026: a colaboradora assumiu e escreveu às 16h03,
-- o cliente respondeu, o ciclo novo da IA abriu às 16h04 com ia_desde = agora e a F629 deixou a IA seguir).
-- Na conversa assumida, o ciclo novo começa na última mensagem da equipe das últimas 4 horas: a F629 só vale
-- enquanto a equipe não tiver escrito. Não destrutiva.
create or replace function public.zap_plantao_sem_modo() returns trigger
language plpgsql set search_path to 'public' as $$
begin
  if new.plantao ? 'agendado_em' and not (new.plantao ? 'modo') then
    new.plantao := new.plantao - 'agendado_em';
  end if;
  if new.plantao ? 'modo' and not coalesce(old.plantao ? 'modo', false) then
    new.plantao := new.plantao || jsonb_build_object('ia_desde', case when new.atendente_id is null then now()
      else coalesce(zap_equipe_escreveu(new.id, now() - interval '4 hours'), now()) end);
  elsif not (coalesce(new.plantao, '{}'::jsonb) ? 'modo') and new.plantao ? 'ia_desde' then
    new.plantao := new.plantao - 'ia_desde';
  end if;
  return new;
end $$;
revoke all on function public.zap_plantao_sem_modo() from public, anon, authenticated;
