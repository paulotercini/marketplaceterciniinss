-- F1483 (25.12.2026, decisão do Paulo): o escritório não usa as menções. Com config_app.mencoes_desligadas = 'sim',
-- o banco recusa, sem erro, toda menção nova que não seja um dos avisos mantidos: prazo fatal, perícia, possível golpe,
-- conversa transferida (e pedido de transferência), remarcação e falha da ponte. O envio ao celular (push_mencao_ins)
-- continua para esses. Nada antigo é apagado. Religar: update config_app set valor = 'nao' where chave = 'mencoes_desligadas'.
create or replace function public.mencao_mantida(p_texto text) returns boolean
language sql immutable as $$
  select coalesce(p_texto, '') ~ '^(⚠ URGENTE · )?(⏰ Prazo fatal|🩺|⚠ URGENTE · possível golpe|📅 O cliente pediu para remarcar|📅 Remarcação|⚠ WhatsApp: |✔ WhatsApp: |💬 Conversa com )'
      or coalesce(p_texto, '') ~ '(transferiu para você|esperando no setor|pede que a conversa com)';
$$;

create or replace function public.mencoes_filtro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce((select valor from config_app where chave = 'mencoes_desligadas'), 'nao') = 'sim'
     and not mencao_mantida(new.texto) then
    return null;
  end if;
  return new;
end $$;

drop trigger if exists mencoes_filtro_ins on public.mencoes;
create trigger mencoes_filtro_ins before insert on public.mencoes for each row execute function public.mencoes_filtro();
