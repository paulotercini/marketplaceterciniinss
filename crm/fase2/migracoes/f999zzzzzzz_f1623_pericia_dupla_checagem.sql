-- F1623 · dupla checagem da perícia lida de anotação (pedidos do Paulo, 02.01.2027)
-- O evento que o leitor tira de um texto nasce "a_confirmar": nenhuma rotina o trata como agendado (aviso, lembrete, IA,
-- tarefas de estudo) até a segunda verificação, que é do Claude ("Não quero que dependa de um humano"), pela Edge Function
-- evento_conferir, ou do portal com a mesma data e hora. Nada se apaga aqui.
alter table public.eventos add column if not exists conferencia jsonb;   -- {pedido_em, tentativas, n, em, veredito, motivo, trecho}
create index if not exists eventos_a_confirmar on public.eventos (data_hora) where status = 'a_confirmar';

-- segunda fonte: movimento do portal com a mesma data e a mesma hora
create or replace function public.evento_no_portal(p_caso uuid, p_quando timestamptz) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from andamentos a, (select p_quando at time zone 'America/Sao_Paulo' l) q where a.caso_id = p_caso and a.origem in ('pat', 'pje', 'crps')
     and q.l::time <> '00:00' and a.texto ~* 'agendad|marcad|designad|comparec' and position(to_char(q.l, 'DD/MM/YYYY') in a.texto) > 0
     and a.texto ~ ('\m' || to_char(q.l, 'FMHH24') || '[:h]' || to_char(q.l, 'MI') || '|' || to_char(q.l, 'HH24:MI'))) $$;
revoke all on function public.evento_no_portal(uuid, timestamptz) from public, anon, authenticated;
create or replace function public.evento_dupla_checagem() returns trigger language plpgsql security definer set search_path = public as $$
declare l timestamp := new.data_hora at time zone 'America/Sao_Paulo'; sem_hora boolean := l::time = '00:00'; r record;
begin
  if new.status <> 'agendada' or new.tipo not in ('Perícia', 'Avaliação social', 'Audiência') then return new; end if;
  if auth.uid() is null and nullif(trim(new.obs), '') is not null and new.data_hora > now() then
    -- o dia já tem o evento com hora: o F1435 cancela esta repetição
    if sem_hora and exists (select 1 from eventos e where e.caso_id = new.caso_id and e.tipo = new.tipo and e.status = 'agendada'
         and (e.data_hora at time zone 'America/Sao_Paulo')::date = l::date) then return new; end if;
    if evento_no_portal(new.caso_id, new.data_hora) then return new; end if;
    new.status := 'a_confirmar';
    return new;
  end if;
  -- a pessoa ou o portal registra o evento que aguardava: o registro do leitor dá lugar ao deles
  for r in select id from eventos e where e.caso_id = new.caso_id and e.tipo = new.tipo and e.status = 'a_confirmar'
       and (e.data_hora at time zone 'America/Sao_Paulo')::date = l::date loop
    -- um segundo a mais libera a chave eventos_dedupe, que recusaria o registro confirmado
    update eventos set status = 'cancelada', data_hora = data_hora + interval '1 second',
      obs = coalesce(obs || ' · ', '') || '✔ substituída pelo registro confirmado' where id = r.id;
  end loop;
  return new;
end $$;
revoke all on function public.evento_dupla_checagem() from public, anon, authenticated;
-- o nome roda depois de evento_tipo_normal e antes de evento_tz_*
drop trigger if exists evento_ts_dupla_checagem on public.eventos;
create trigger evento_ts_dupla_checagem before insert on public.eventos for each row execute function public.evento_dupla_checagem();

-- o que corria na inclusão passa a correr na confirmação
drop trigger if exists evento_tz_substitui_conf on public.eventos;
create trigger evento_tz_substitui_conf after update of status on public.eventos for each row
  when (old.status = 'a_confirmar' and new.status = 'agendada') execute function public.evento_substitui_f1435();
drop trigger if exists colab_fila_ev on public.eventos;
create trigger colab_fila_ev after insert on public.eventos for each row
  when (new.status <> 'a_confirmar') execute function public.colab_enfileirar();
drop trigger if exists colab_fila_ev_conf on public.eventos;
create trigger colab_fila_ev_conf after update of status on public.eventos for each row
  when (old.status = 'a_confirmar' and new.status = 'agendada') execute function public.colab_enfileirar();

do $m$
declare d text; a text;
begin
  -- as demais consultas já pedem status = 'agendada'; esta aceita todo o que não foi cancelado
  d := pg_get_functiondef('public.zap_amparo_pegar(uuid)'::regprocedure);
  if position('a_confirmar' in d) = 0 then
    a := 'where k.cliente_id = c.cliente_id and e.data_hora > now()';
    if position(a in d) = 0 then raise exception 'F1623: zap_amparo_pegar mudou'; end if;
    execute replace(d, a, a || ' and e.status <> ''a_confirmar''');
  end if;
  -- 00:00 é "hora não informada", e a tarefa de estudo passa a dizer isso
  d := pg_get_functiondef('public.evento_pacote(uuid)'::regprocedure);
  if position('horário não informado' in d) = 0 then
    a := 'to_char(e.data_hora at time zone ''America/Sao_Paulo'', ''DD/MM/YYYY "às" HH24:MI'')';
    if position(a in d) = 0 then raise exception 'F1623: evento_pacote mudou'; end if;
    execute replace(d, a, 'replace(' || a || ', '' às 00:00'', '' (horário não informado)'')');
  end if;
end $m$;

-- a cada 5 minutos: o que ainda não foi conferido e o que ganhou anotação ou movimento novo desde a última conferência
create or replace function public.evento_conferir_vez() returns int language plpgsql security definer set search_path = public as $$
declare r record; v_url text := (select valor from config_app where chave = 'evento_conferir_url'); n int := 0;
begin
  for r in select e.id, e.caso_id, e.data_hora, e.conferencia c, (select count(*) from andamentos a where a.caso_id = e.caso_id) qtd
      from eventos e where e.status = 'a_confirmar' and e.data_hora > now() order by e.data_hora loop
    if evento_no_portal(r.caso_id, r.data_hora) then
      perform evento_conferir_gravar(r.id, 'agendada', null, 'O portal traz a mesma data e a mesma hora.', null); continue;
    end if;
    continue when coalesce(v_url, '') = '' or n >= 5
      or (r.c->>'veredito' is not null and (r.c->>'n')::int = r.qtd)
      or (r.c->>'veredito' is null and ((r.c->>'pedido_em')::timestamptz > now() - interval '10 minutes'
          or ((r.c->>'tentativas')::int >= 5 and (r.c->>'pedido_em')::timestamptz > now() - interval '3 hours')));
    update eventos set conferencia = jsonb_build_object('pedido_em', now(), 'n', r.qtd, 'tentativas', coalesce((r.c->>'tentativas')::int, 0) + 1) where id = r.id;
    perform net.http_post(url := v_url, body := jsonb_build_object('evento', r.id), headers := zap_fn_cabecalho(), timeout_milliseconds := 60000);
    n := n + 1;
  end loop;
  return n;
end $$;

-- o que o Claude lê: o trecho, as anotações e os movimentos do caso e os demais eventos. Só enquanto o evento aguarda
create or replace function public.evento_conferir_pegar(p_ev uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('tipo', e.tipo, 'data', to_char(e.data_hora at time zone 'America/Sao_Paulo', 'DD/MM/YYYY'),
    'hora', nullif(to_char(e.data_hora at time zone 'America/Sao_Paulo', 'HH24:MI'), '00:00'), 'trecho', e.obs,
    'hoje', to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY'),
    'registros', (select coalesce(jsonb_agg(x order by x.criado_em), '[]') from (
        (select a.criado_em, a.origem, left(a.texto, 3000) texto from andamentos a where a.caso_id = e.caso_id and a.origem in ('app', 'todo', 'whatsapp')
           and coalesce(a.origem_id, '') not like 'pacote:%' and not coalesce(a.excluir, false) order by a.criado_em desc limit 15)
        union all
        (select a.criado_em, a.origem, left(a.texto, 1500) from andamentos a where a.caso_id = e.caso_id and a.origem in ('pat', 'pje', 'crps') order by a.criado_em desc limit 10)) x),
    'outros', (select coalesce(jsonb_agg(o.tipo || ' em ' || to_char(o.data_hora at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') || ' (' || o.status || ')'), '[]')
        from eventos o where o.caso_id = e.caso_id and o.id <> e.id and o.status in ('agendada', 'realizada')))
    from eventos e where e.id = p_ev and e.status = 'a_confirmar' $$;

-- só "agendada" muda o evento; "nao_agendada" e "duvida" o deixam sem efeito, e a anotação nova reabre a conferência
create or replace function public.evento_conferir_gravar(p_ev uuid, p_veredito text, p_hora text, p_motivo text, p_trecho text) returns text
language plpgsql security definer set search_path = public as $$
declare e eventos; novo timestamptz;
begin
  select * into e from eventos where id = p_ev and status = 'a_confirmar' for update;
  if e.id is null or p_veredito not in ('agendada', 'nao_agendada', 'duvida') then return 'nada'; end if;
  novo := e.data_hora;
  if p_veredito = 'agendada' and p_hora ~ '^([01]\d|2[0-3]):[0-5]\d$' and (e.data_hora at time zone 'America/Sao_Paulo')::time = '00:00' then
    novo := ((e.data_hora at time zone 'America/Sao_Paulo')::date + p_hora::time) at time zone 'America/Sao_Paulo';
    if exists (select 1 from eventos o where o.caso_id = e.caso_id and o.tipo = e.tipo and o.data_hora = novo) then novo := e.data_hora; end if;
  end if;
  update eventos set data_hora = novo, status = case when p_veredito = 'agendada' then 'agendada' else status end,
    conferencia = coalesce(conferencia, '{}') || jsonb_strip_nulls(jsonb_build_object('em', now(), 'veredito', p_veredito, 'motivo', left(p_motivo, 400), 'trecho', left(p_trecho, 400)))
   where id = p_ev;
  return p_veredito;
end $$;
revoke all on function public.evento_conferir_vez() from public, anon, authenticated;
revoke all on function public.evento_conferir_pegar(uuid) from public, anon, authenticated;
revoke all on function public.evento_conferir_gravar(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.evento_conferir_pegar(uuid), public.evento_conferir_gravar(uuid, text, text, text, text) to service_role;
insert into public.config_app (chave, valor) select 'evento_conferir_url', regexp_replace(valor, '[^/]+$', 'evento_conferir') from public.config_app
 where chave = 'zap_plantao_url' on conflict (chave) do nothing;
select cron.schedule('evento-conferir', '*/5 * * * *', 'select public.evento_conferir_vez()');

-- o pacote (estudo e orientação) acompanha o evento: cancelado, ou levado a outro dia, as tarefas se encerram e a anotação diz
-- que ficou sem efeito; no Desfazer, voltam as tarefas que esta função encerrou (concluida_em = editado_em, na mesma transação)
create or replace function public.evento_pacote_acertar(p_ev uuid) returns void
language plpgsql security definer set search_path = public as $$
declare e eventos; vale text; marca constant text := '✕ Sem efeito (evento cancelado ou em outra data). ';
begin
  select * into e from eventos where id = p_ev;
  if e.id is null or e.status = 'realizada' then return; end if;
  if e.status = 'agendada' then vale := 'pacote:' || e.id || ':' || (e.data_hora at time zone 'America/Sao_Paulo')::date; end if;
  update andamento_tarefas t set concluida_em = now() from andamentos a
   where a.id = t.andamento_id and a.caso_id = e.caso_id and t.concluida_em is null
     and a.origem_id like 'pacote:' || e.id || ':%' and (vale is null or a.origem_id not like vale || '%');
  update andamentos a set texto = marca || a.texto
   where a.caso_id = e.caso_id and a.origem_id like 'pacote:' || e.id || ':%' and (vale is null or a.origem_id not like vale || '%')
     and not starts_with(a.texto, marca);
  if vale is not null then
    update andamento_tarefas t set concluida_em = null from andamentos a
     where a.id = t.andamento_id and a.caso_id = e.caso_id and a.origem_id like vale || '%' and starts_with(a.texto, marca)
       and t.concluida_em = a.editado_em;
    update andamentos a set texto = substr(a.texto, length(marca) + 1)
     where a.caso_id = e.caso_id and a.origem_id like vale || '%' and starts_with(a.texto, marca);
  end if;
end $$;
revoke all on function public.evento_pacote_acertar(uuid) from public, anon, authenticated;

create or replace function public.evento_pacote_gatilho() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.data_hora is distinct from old.data_hora or new.status is distinct from old.status then
    if tg_op = 'UPDATE' then perform evento_pacote_acertar(new.id); end if;
    perform evento_pacote(new.id);
  end if;
  -- ACE-05 · o evento que saiu de "agendada" encerra a menção automática do Compareceu? do caso
  if tg_op = 'UPDATE' and old.status = 'agendada' and new.status <> 'agendada' then
    update mencoes set lida_em = now() where caso_id = new.caso_id and lida_em is null and de_id is null and texto like '🩺 Compareceu?%';
  end if;
  return null;
end $$;

-- as anotações dos eventos já cancelados passam a dizer que ficaram sem efeito
select public.evento_pacote_acertar(e.id) from public.eventos e where e.status = 'cancelada'
  and exists (select 1 from public.andamentos a where a.caso_id = e.caso_id and a.origem_id like 'pacote:' || e.id || ':%');
