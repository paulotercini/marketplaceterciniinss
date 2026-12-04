-- F1060 · calendário único de dia útil (Paulo, 04.12.2026). Havia três: o do app (nacionais + feriados_extra), o do
-- banco (só nacionais) e o do zap_plantao (lista própria com recesso fixo). Agora:
--   · qualidade_feriado e pericia_util (dia útil do INSS: perícia e prazo) leem também os feriados_extra de Configurações;
--     a perícia do INSS acontece no recesso e o prazo do INSS não se prorroga por ele, então o recesso fica fora delas;
--   · escritorio_fechado(d) = feriado (nacional ou extra) ou dentro do recesso escritorio_fechado_desde..escritorio_fechado_ate
--     (sem "até", fechado até nova ordem); dia_util_escritorio(d) = dia útil do INSS fora do recesso;
--   · as rotinas que falam com o cliente ou dependem do expediente passam a usar o calendário do escritório
--     (corpo copiado da última migração de cada uma; só a checagem do dia mudou).
-- A agenda de 2027 segue sem vagas até nova ordem: agenda_aberta_desde vazia (o zap_plantao não promete dia de retorno).

insert into config_app (chave, valor) values
  ('escritorio_fechado_desde', '2026-12-24'), ('escritorio_fechado_ate', '2027-01-03'), ('agenda_aberta_desde', '')
on conflict (chave) do nothing;

-- feriado nacional (fixos e móveis) e os locais e forenses de Configurações ("dd/mm" todo ano ou "dd/mm/aaaa")
create or replace function public.qualidade_feriado(p_dia date)
returns boolean language sql stable security definer set search_path = public as $$
  select to_char(p_dia, 'MM-DD') in ('01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-25')
      or p_dia - qualidade_pascoa(extract(year from p_dia)::int) in (-48, -47, -2, 60)
      or exists (select 1 from config_app c, regexp_split_to_table(coalesce(c.valor, ''), '[,;\s]+') f
                  where c.chave = 'feriados_extra' and f in (to_char(p_dia, 'DD/MM'), to_char(p_dia, 'DD/MM/YYYY')))
$$;

create or replace function public.escritorio_fechado(d date)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare v_de date; v_ate date;
begin
  if qualidade_feriado(d) then return true; end if;
  begin
    v_de := nullif(trim((select valor from config_app where chave = 'escritorio_fechado_desde')), '')::date;
    v_ate := nullif(trim((select valor from config_app where chave = 'escritorio_fechado_ate')), '')::date;
  exception when others then return false;   -- data malformada na configuração não para as rotinas
  end;
  return v_de is not null and d >= v_de and d <= coalesce(v_ate, 'infinity'::date);
end $$;

create or replace function public.dia_util_escritorio(d date)
returns boolean language sql stable set search_path = public as $$
  select extract(isodow from d) < 6 and not escritorio_fechado(d)
$$;

revoke execute on function public.escritorio_fechado(date), public.dia_util_escritorio(date) from public, anon;
grant execute on function public.escritorio_fechado(date), public.dia_util_escritorio(date) to authenticated, service_role;

create or replace function zap_no_horario(p_quando timestamptz default now())
returns boolean
language sql stable security definer set search_path = public as $$
  with h as (
    select (select valor from config_app where chave='zap_hora_inicio') as ini,
           (select valor from config_app where chave='zap_hora_fim')    as fim,
           (select valor from config_app where chave='zap_dias_uteis')  as dias,
           (p_quando at time zone 'America/Sao_Paulo') as agora
  )
  select coalesce(
    extract(isodow from agora)::text = any (string_to_array(coalesce(dias,'1,2,3,4,5'), ','))
    and agora::time >= coalesce(ini,'07:00')::time
    and agora::time <  coalesce(fim,'17:00')::time
    and not escritorio_fechado(agora::date), true)
  from h
$$;

create or replace function public.push_no_expediente(p_quando timestamptz default now())
returns boolean language sql stable security definer set search_path to 'public' as $$
  with h as (select (p_quando at time zone 'America/Sao_Paulo') as agora)
  select extract(isodow from agora)::text = any (string_to_array(
           coalesce((select valor from config_app where chave = 'push_dias'), '1,2,3,4,5'), ','))
     and agora::time >= coalesce((select valor from config_app where chave = 'push_hora_inicio'), '08:00')::time
     and agora::time <  coalesce((select valor from config_app where chave = 'push_hora_fim'), '19:00')::time
     and not escritorio_fechado(agora::date)
  from h
$$;

create or replace function public.push_aberto(p_colab uuid, p_quando timestamptz default now())
returns boolean language sql stable security definer set search_path to 'public' as $$
  select case when k.push_de is null or k.push_ate is null then true else
           extract(isodow from h.agora)::text = any (string_to_array(
             coalesce((select valor from config_app where chave = 'push_dias'), '1,2,3,4,5'), ','))
       and h.agora::time >= k.push_de and h.agora::time < k.push_ate
       and not escritorio_fechado(h.agora::date) end
    from colaboradores k, (select p_quando at time zone 'America/Sao_Paulo' as agora) h
   where k.id = p_colab
$$;

create or replace function public.agendar_sem_resposta() returns void
language plpgsql security definer set search_path = public as $$
declare z record; v_ult timestamptz;
begin
  if not dia_util_escritorio((now() at time zone 'America/Sao_Paulo')::date) then return; end if;
  for z in select id, agendar from zap_conversas where agendar->>'estado' = 'aguardando' loop
    select max(criado_em) into v_ult from zap_mensagens where conversa_id = z.id and direcao = 'entrada';
    if v_ult is not null and v_ult > (z.agendar->>'em')::timestamptz then continue; end if;   -- o cliente respondeu
    if z.agendar->>'lembrete' is null and (select count(*) from generate_series((z.agendar->>'em')::date + 1, current_date, '1 day') d
         where dia_util_escritorio(d::date)) >= 1 then
      insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, bot_ia)
      values (z.id, 'saida', true, 'Retomamos a mensagem anterior sobre o atendimento solicitado pelo advogado. Podemos agendar?', 'fila', 'agendar:lembrete');
      update zap_conversas set agendar = agendar || jsonb_build_object('lembrete', now()) where id = z.id;
    elsif z.agendar->>'lembrete' is not null and (select count(*) from generate_series((z.agendar->>'em')::date + 1, current_date, '1 day') d
         where dia_util_escritorio(d::date)) >= 2 then
      insert into mencoes (para_id, conversa_id, texto)
      select k.id, z.id, '📅 O cliente não respondeu ao pedido de agendamento: ' || (z.agendar->>'motivo')
        from colaboradores k where k.ativo and lower(split_part(k.nome, ' ', 1)) = z.agendar->>'prof';
      perform agendar_fechar(z.id, 'sem_resposta');
    end if;
  end loop;
end $$;

create or replace function public.agendar_enviar_programados() returns void
language plpgsql security definer set search_path = public as $$
declare z record;
begin
  -- o pedido programado para o recesso ou o feriado espera o próximo dia de expediente
  if not dia_util_escritorio((now() at time zone 'America/Sao_Paulo')::date) then return; end if;
  for z in select id from zap_conversas where agendar->>'estado' = 'programado' and (agendar->>'enviar_em')::timestamptz <= now() loop
    perform agendar_enviar(z.id);
  end loop;
end $$;

create or replace function public.zap_cobranca_vez() returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce((select valor from config_app where chave = 'zap_cobranca_ligada'), 'nao') <> 'sim'
     or not dia_util_escritorio((now() at time zone 'America/Sao_Paulo')::date) then return; end if;
  perform net.http_post(
    url := (select valor from config_app where chave = 'zap_plantao_url'),
    body := '{"cobranca":true}'::jsonb,
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 120000);
exception when others then null;
end $$;

create or replace function public.zap_conf_disparar()
returns void language plpgsql security definer set search_path = public as $$
declare v_pedido text := gen_random_uuid()::text;
begin
  if coalesce((select valor from config_app where chave = 'zap_conf_ligado'), 'nao') <> 'sim' then return; end if;
  if not dia_util_escritorio((now() at time zone 'America/Sao_Paulo')::date) then return; end if;
  insert into config_app (chave, valor) values ('zap_conf_pedido', v_pedido || '|' || extract(epoch from now())::bigint)
  on conflict (chave) do update set valor = excluded.valor;
  perform net.http_post(url := (select valor from config_app where chave = 'zap_conf_url'),
    body := jsonb_build_object('acao', 'enviar', 'pedido', v_pedido, 'terca', (select valor from config_app where chave = 'zap_conf_terca')),
    headers := '{"Content-Type":"application/json"}'::jsonb, timeout_milliseconds := 120000);
end $$;

create or replace function public.zap_conf_relatorio(p_sem_telefone jsonb)
returns integer language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0; v_amanha date := (now() at time zone 'America/Sao_Paulo')::date + 1; v_txt text;
begin
  if not dia_util_escritorio((now() at time zone 'America/Sao_Paulo')::date) then return 0; end if;
  for r in select z.id, z.confirmacao->>'evento' evento, z.confirmacao->>'estado' estado,
                  split_part(z.confirmacao->>'rotulo', ', com ', 1) quando from zap_conversas z
            where (z.confirmacao->>'estado' = 'aguardando' and (z.confirmacao->>'enviada_em')::timestamptz < now() - interval '12 hours'
                   or zap_conf_sem_retorno(z))
              and (z.confirmacao->>'data')::date = v_amanha
              and not coalesce((z.confirmacao->>'reenviada')::boolean, false)
              -- F861 · a equipe apagou a confirmação original: o atendimento não vale mais
              and not exists (select 1 from zap_mensagens a where a.aviso_ref = z.id
                                and a.aviso_chave = 'confirmacao:' || (z.confirmacao->>'evento') and a.apagada_em is not null)
              -- F861 · o cliente pediu para cancelar ou desmarcar nos últimos 7 dias
              and not exists (select 1 from zap_mensagens e where e.conversa_id = z.id and e.direcao = 'entrada'
                                and e.apagada_em is null and e.momento > now() - interval '7 days'
                                and e.texto ~* '(cancel|desmarc|n[ãa]o vou (mais )?(poder )?(ir|comparecer)|outro advogado)') loop
    if r.estado = 'remarcando' then
      v_txt := 'Ainda não recebemos a sua resposta. O seu atendimento de ' || r.quando
            || ' continua agendado. Deseja remarcar para outro dia ou podemos cancelar?';
    else
      select m.texto into v_txt from zap_mensagens m
       where m.aviso_chave = 'confirmacao:' || r.evento and m.aviso_ref = r.id limit 1;
      if coalesce(v_txt, '') <> '' then
        v_txt := case when v_txt ~* '^Ol[áa][^.!\n]*[.!]'
                      then regexp_replace(v_txt, '^(Ol[áa][^.!\n]*[.!])\s*', '\1 Ainda não recebemos a sua resposta. ', 'i')
                      else 'Ainda não recebemos a sua resposta. ' || v_txt end;
      end if;
    end if;
    if coalesce(v_txt, '') <> '' then
      begin
        insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, aviso_chave, aviso_ref)
        values (r.id, 'saida', true, v_txt, 'fila', 'confirmacao2:' || r.evento, r.id);
        n := n + 1;
      exception when unique_violation then null;
      end;
    end if;
    update zap_conversas set confirmacao = confirmacao || jsonb_build_object('reenviada', true, 'reenviada_em', now())
     where id = r.id;
  end loop;
  if jsonb_array_length(coalesce(p_sem_telefone, '[]')) > 0 then
    insert into mencoes (para_id, texto)
    select k.id, '📅 Atendimentos sem telefone na agenda, confirme por ligação: '
                 || (select string_agg(x, '; ') from jsonb_array_elements_text(p_sem_telefone) x)
      from colaboradores k where k.ativo and k.cargo in ('recepcao', 'estagiario');
  end if;
  return n;
end $$;

create or replace function public.agenda_antecipar_vez() returns void
language plpgsql security definer set search_path = public as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date; d date; h int := extract(hour from now() at time zone 'America/Sao_Paulo');
begin
  update agenda_espera set estado = 'retirado', atualizado_em = now()
   where obs = 'Antecipação automática (F973)' and estado = 'aguardando' and atualizado_em < now() - interval '2 minutes';
  if coalesce((select valor from config_app where chave = 'zap_ia_antecipar'), 'nao') <> 'sim' or not agenda_espera_ligada()
     or not dia_util_escritorio(hoje) or h <> 14
     or coalesce((select valor from config_app where chave = 'zap_ia_antecipar_dia'), '') = hoje::text then return; end if;
  insert into config_app (chave, valor) values ('zap_ia_antecipar_dia', hoje::text)
    on conflict (chave) do update set valor = excluded.valor;
  d := hoje + 1;
  while not dia_util_escritorio(d) loop d := d + 1; end loop;
  perform net.http_post(url := (select valor from config_app where chave = 'zap_plantao_url'),
    body := jsonb_build_object('antecipar', d::text), headers := zap_fn_cabecalho(), timeout_milliseconds := 120000);
end $$;

create or replace function qualidade_primeiro_util(p_mes date)
returns date language plpgsql stable set search_path = public as $$
declare d date := date_trunc('month', p_mes)::date;
begin
  while not dia_util_escritorio(d) loop d := d + 1; end loop;
  return d;
end $$;
