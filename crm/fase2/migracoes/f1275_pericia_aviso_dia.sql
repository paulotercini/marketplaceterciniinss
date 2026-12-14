-- F1275 · lembrete da perícia no próprio dia (pedido do Paulo, 14.12.2026).
-- Perícia às 9h ou depois: envio às 8h. Perícia antes das 9h: envio 1 hora antes (7h -> 6h).
-- Vale só para perícia ligada, com a data aprovada; texto curto, sem local; não sai se a equipe já falou da perícia no dia.
insert into public.config_app (chave, valor) values ('pericia_aviso_dia', 'sim') on conflict (chave) do nothing;

create or replace function public.pericia_aviso_dia_vez(p_agora timestamptz default now()) returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0; conv uuid; local_agora timestamp := p_agora at time zone 'America/Sao_Paulo';
  hoje date := (p_agora at time zone 'America/Sao_Paulo')::date; hp timestamp; alvo timestamp;
begin
  if coalesce((select valor from config_app where chave = 'pericia_aviso_dia'), 'sim') <> 'sim' then return 0; end if;
  for r in
    select a.*, e.data_hora
      from pericia_avisos a join eventos e on e.id = a.evento_id
     where a.ligado and e.tipo in ('Perícia', 'Avaliação social') and e.status = 'agendada'
       and e.data_hora > p_agora and (e.data_hora at time zone 'America/Sao_Paulo')::date = hoje
       and a.data_aprovada = e.data_hora
       and (a.primeiro_em is null or (a.primeiro_em at time zone 'America/Sao_Paulo')::date < hoje)
  loop
    hp := r.data_hora at time zone 'America/Sao_Paulo';
    alvo := case when hp::time >= time '09:00' then hoje + time '08:00' else hp - interval '1 hour' end;
    if local_agora < alvo then continue; end if;
    conv := coalesce(r.conversa_id, pericia_conversa(r.evento_id));
    if conv is null then continue; end if;
    -- a equipe já falou da perícia hoje: não repete
    if exists (select 1 from zap_mensagens m where m.conversa_id = conv and m.direcao = 'saida'
                  and not coalesce(m.por_bot, false) and m.criado_em >= hoje::timestamp at time zone 'America/Sao_Paulo'
                  and (m.texto ilike '%perícia%' or m.texto ilike '%pericia%' or m.texto ilike '%avaliação social%')) then
      continue;
    end if;
    if pericia_enviar(conv,
         'pericia:' || r.evento_id || ':' || to_char(hp, 'YYYYMMDDHH24MI') || ':dia',
         pericia_texto(r.evento_id, '{saudacao}, {nome}. Lembramos que a sua {tipo} é hoje, às {hora}.', 'Bom dia')) then
      update pericia_avisos set enviados = enviados || jsonb_build_object('dia', p_agora) where evento_id = r.evento_id;
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
revoke all on function public.pericia_aviso_dia_vez(timestamptz) from public, anon, authenticated;
grant execute on function public.pericia_aviso_dia_vez(timestamptz) to service_role;

-- a cada 15 min, das 4h às 8h45 de Brasília, todos os dias (perícia em mutirão de sábado incluída)
do $$ begin
  perform cron.schedule('pericia-aviso-dia', '*/15 7-11 * * *', 'select public.pericia_aviso_dia_vez()');
end $$;
