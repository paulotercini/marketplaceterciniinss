-- F1323 · decisão do Paulo (15.12.2026): a conversa que um colega responde volta às Novas de quem atende, com
-- "Respondida por", até o atendente abrir. Guarda o autor da última resposta humana na conversa.
alter table public.zap_conversas add column if not exists ultima_resposta_por uuid;

create or replace function public.zap_resposta_por() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if new.direcao = 'saida' and not coalesce(new.por_bot, false) and new.autor_id is not null then
    update zap_conversas set ultima_resposta_por = new.autor_id
     where id = new.conversa_id and ultima_resposta_por is distinct from new.autor_id;
  end if;
  return new;
end $$;
revoke execute on function public.zap_resposta_por() from public, anon, authenticated;

drop trigger if exists zap_r_resposta_por on public.zap_mensagens;
create trigger zap_r_resposta_por after insert on public.zap_mensagens
  for each row execute function public.zap_resposta_por();
