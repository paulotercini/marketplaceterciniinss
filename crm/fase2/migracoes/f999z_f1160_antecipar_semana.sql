-- F1160 · antecipação da semana seguinte (pedido do Paulo em 08.12.2026)
-- 1) o relógio roda às 14h, 15h, 16h e 17h: a vaga desmarcada depois das 14h também recebe oferta (em 08.12 duas não receberam)
-- 2) a vaga que a lista de espera fechou sem candidato e que ainda não teve oferta de antecipação volta a ser tratada
-- 3) sem telefone no evento, usa o da ficha; quem já recebeu oferta de antecipação hoje não recebe outra

create or replace function public.agenda_antecipar_liberada(p_evento text, p_prof text, p_data date) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if p_evento is null or p_prof not in ('paulo','marcos','amanda') then return null; end if;
  -- vaga que já teve candidato (da lista ou da antecipação) não volta; a fechada sem candidato é reaberta
  if exists (select 1 from agenda_liberadas where evento_id = p_evento and (estado = 'oferecida' or (cardinality(tentados) > 0 and criado_em > now() - interval '20 hours'))) then return null; end if;
  select id into v from agenda_liberadas where evento_id = p_evento and estado = 'nova';
  if v is not null then return v; end if;
  update agenda_liberadas set estado = 'nova', pedido_em = now()
   where id = (select id from agenda_liberadas where evento_id = p_evento and estado = 'fechada' order by criado_em desc limit 1) returning id into v;
  if v is null then
    insert into agenda_liberadas (evento_id, profissional, data) values (p_evento, p_prof, p_data) on conflict do nothing returning id into v;
  end if;
  return v;
end $$;

create or replace function public.agenda_antecipar_incluir(p_liberada uuid, p_nome text, p_telefone text, p_cliente uuid,
  p_tipo text, p_prof text, p_marcado date, p_ate date) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid; v_fone text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
begin
  if v_fone = '' and p_cliente is not null then
    select regexp_replace(coalesce(telefone, ''), '\D', '', 'g') into v_fone from clientes where id = p_cliente;
    v_fone := coalesce(v_fone, '');
  end if;
  if v_fone = '' or p_tipo not in ('001','002') then return null; end if;
  if p_cliente is not null and exists (select 1 from clientes where id = p_cliente
       and lower(coalesce(cidade, '')) ~ '^\s*mat[aã]o') then return null; end if;
  if exists (select 1 from agenda_espera where right(regexp_replace(coalesce(telefone, ''), '\D', '', 'g'), 8) = right(v_fone, 8)
       and (estado in ('aguardando','oferta')
            or (obs = 'Antecipação automática (F973)' and criado_em > now() - interval '20 hours'))) then return null; end if;
  insert into agenda_espera (cliente_id, nome, telefone, tipo, profs, dias, periodos, ate, marcado, obs)
  values (p_cliente, p_nome, v_fone, p_tipo, array[p_prof], '{}', '{}', p_ate, p_marcado, 'Antecipação automática (F973)')
  returning id into v;
  update agenda_liberadas set estado = 'nova', pedido_em = now() where id = p_liberada and estado = 'fechada';
  return v;
end $$;

create or replace function public.agenda_antecipar_vez() returns void
language plpgsql security definer set search_path = public as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date; d date; h int := extract(hour from now() at time zone 'America/Sao_Paulo');
  marca text := hoje::text || ' ' || h;
begin
  update agenda_espera set estado = 'retirado', atualizado_em = now()
   where obs = 'Antecipação automática (F973)' and estado = 'aguardando' and atualizado_em < now() - interval '2 minutes';
  if coalesce((select valor from config_app where chave = 'zap_ia_antecipar'), 'nao') <> 'sim' or not agenda_espera_ligada()
     or not dia_util_escritorio(hoje) or h not between 14 and 17
     or coalesce((select valor from config_app where chave = 'zap_ia_antecipar_dia'), '') = marca then return; end if;
  insert into config_app (chave, valor) values ('zap_ia_antecipar_dia', marca)
    on conflict (chave) do update set valor = excluded.valor;
  d := hoje + 1;
  while not dia_util_escritorio(d) loop d := d + 1; end loop;
  perform net.http_post(url := (select valor from config_app where chave = 'zap_plantao_url'),
    body := jsonb_build_object('antecipar', d::text), headers := zap_fn_cabecalho(), timeout_milliseconds := 120000);
end $$;

revoke all on function public.agenda_antecipar_liberada(text, text, date), public.agenda_antecipar_incluir(uuid, text, text, uuid, text, text, date, date),
  public.agenda_antecipar_vez() from public, anon, authenticated;
