-- F973 · antecipar atendimento para a vaga livre da véspera (pedido do Paulo em 30.11.2026)
-- Nos dias úteis, às 14h, o relógio pede ao zap_plantao o próximo dia útil. Cada vaga Livre desse dia vai
-- primeiro à lista de espera (F527); sem ninguém que caiba, a IA oferece a vaga apenas ao primeiro cliente
-- agendado no próximo dia de atendimento do mesmo profissional, com a mesma numeração (001/002), com resposta
-- até as 18h. Aceitar remarca e libera a vaga antiga (fluxo da F527). Chave config_app.zap_ia_antecipar.

insert into public.config_app (chave, valor) values ('zap_ia_antecipar', 'nao') on conflict (chave) do nothing;

-- a vaga Livre entra em agenda_liberadas (ou devolve a que já está viva)
create or replace function public.agenda_antecipar_liberada(p_evento text, p_prof text, p_data date) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if p_evento is null or p_prof not in ('paulo','marcos','amanda') then return null; end if;
  insert into agenda_liberadas (evento_id, profissional, data) values (p_evento, p_prof, p_data) on conflict do nothing returning id into v;
  if v is null then select id into v from agenda_liberadas where evento_id = p_evento and estado = 'nova'; end if;
  return v;
end $$;

-- o cliente do próximo dia entra na lista como candidato único desta vaga; Matão e quem já está na lista ficam de fora
create or replace function public.agenda_antecipar_incluir(p_liberada uuid, p_nome text, p_telefone text, p_cliente uuid,
  p_tipo text, p_prof text, p_marcado date, p_ate date) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid; v_fone text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
begin
  if v_fone = '' or p_tipo not in ('001','002') then return null; end if;
  if p_cliente is not null and exists (select 1 from clientes where id = p_cliente
       and lower(coalesce(cidade, '')) ~ '^\s*mat[aã]o') then return null; end if;
  if exists (select 1 from agenda_espera where estado in ('aguardando','oferta')
       and right(regexp_replace(coalesce(telefone, ''), '\D', '', 'g'), 8) = right(v_fone, 8)) then return null; end if;
  insert into agenda_espera (cliente_id, nome, telefone, tipo, profs, dias, periodos, ate, marcado, obs)
  values (p_cliente, p_nome, v_fone, p_tipo, array[p_prof], '{}', '{}', p_ate, p_marcado, 'Antecipação automática (F973)')
  returning id into v;
  update agenda_liberadas set estado = 'nova', pedido_em = now() where id = p_liberada and estado = 'fechada';
  return v;
end $$;

-- às 14h dos dias úteis pede a antecipação do próximo dia útil; a cada 5 minutos retira o candidato que não aceitou
create or replace function public.agenda_antecipar_vez() returns void
language plpgsql security definer set search_path = public as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date; d date; h int := extract(hour from now() at time zone 'America/Sao_Paulo');
begin
  update agenda_espera set estado = 'retirado', atualizado_em = now()
   where obs = 'Antecipação automática (F973)' and estado = 'aguardando' and atualizado_em < now() - interval '2 minutes';
  if coalesce((select valor from config_app where chave = 'zap_ia_antecipar'), 'nao') <> 'sim' or not agenda_espera_ligada()
     or not pericia_util(hoje) or h <> 14
     or coalesce((select valor from config_app where chave = 'zap_ia_antecipar_dia'), '') = hoje::text then return; end if;
  insert into config_app (chave, valor) values ('zap_ia_antecipar_dia', hoje::text)
    on conflict (chave) do update set valor = excluded.valor;
  d := hoje + 1;
  while not pericia_util(d) loop d := d + 1; end loop;
  perform net.http_post(url := (select valor from config_app where chave = 'zap_plantao_url'),
    body := jsonb_build_object('antecipar', d::text), headers := zap_fn_cabecalho(), timeout_milliseconds := 120000);
end $$;

revoke all on function public.agenda_antecipar_liberada(text, text, date), public.agenda_antecipar_incluir(uuid, text, text, uuid, text, text, date, date),
  public.agenda_antecipar_vez() from public, anon, authenticated;

do $$ begin
  perform cron.schedule('agenda-antecipar', '*/5 * * * *', 'select public.agenda_antecipar_vez()');
exception when others then raise notice 'F973: pg_cron indisponível: %', sqlerrm;
end $$;
