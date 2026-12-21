-- F1358 · ZAP-15: medição semanal dos turnos (zap_turnos_semanais)
\set QUIET on
insert into config_app (chave, valor) values ('zap_bot_ligado','nao') on conflict (chave) do update set valor='nao';
insert into colaboradores (id, nome, inicial, cor, papel)
  values ('55555555-5555-5555-5555-555555555555','Atendente teste','Z','#0f7b6c','equipe');
create temp table dia as
  select d from generate_series(current_date - 2, current_date - 15, interval '-1 day') g(g), lateral (select g::date d) x
   where public.dia_util_escritorio(d) order by d desc limit 1;
do $$
declare d date := (select d from dia); a uuid; b uuid; c uuid; e uuid;
  h text := 'America/Sao_Paulo';
begin
  a := zap_abrir('550000000081'); b := zap_abrir('550000000082');
  c := zap_abrir('550000000083'); e := zap_abrir('550000000084');
  update zap_conversas set atendente_id = '55555555-5555-5555-5555-555555555555' where id = a;
  -- a: humano responde em 30 min
  insert into zap_mensagens (conversa_id, externo_id, direcao, texto, quando_wa)
    values (a, 't1358a', 'entrada', 'Bom dia, Cliente Teste aqui', (d + time '09:00') at time zone h);
  insert into zap_mensagens (conversa_id, direcao, autor_id, texto, status, quando_wa)
    values (a, 'saida', '55555555-5555-5555-5555-555555555555', 'Bom dia', 'enviada', (d + time '09:30') at time zone h);
  -- b: a IA passou à equipe e ninguém respondeu (a resposta da IA não conta)
  insert into zap_mensagens (conversa_id, externo_id, direcao, texto, quando_wa)
    values (b, 't1358b', 'entrada', 'Qual o andamento?', (d + time '10:00') at time zone h);
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, bot_ia, quando_wa)
    values (b, 'saida', true, 'Vou avisar a equipe', 'enviada', 'plantao:resposta', (d + time '10:01') at time zone h);
  -- c: a IA resolve sozinha
  insert into zap_mensagens (conversa_id, externo_id, direcao, texto, quando_wa)
    values (c, 't1358c', 'entrada', 'Qual o endereço?', (d + time '11:00') at time zone h);
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, bot_ia, quando_wa)
    values (c, 'saida', true, 'Rua tal', 'enviada', 'plantao:resposta', (d + time '11:01') at time zone h);
  -- e: mensagem que dispensa resposta (fora da conta)
  insert into zap_mensagens (conversa_id, externo_id, direcao, texto, quando_wa)
    values (e, 't1358e', 'entrada', 'kkk', (d + time '12:00') at time zone h);
  update zap_mensagens set bot_ia = case externo_id when 't1358b' then 'plantao:equipe'
    when 't1358c' then 'plantao:responder' when 't1358e' then 'plantao:nada' else bot_ia end
   where externo_id like 't1358%';
end $$;
do $$
declare v jsonb := public.zap_turnos_semanais(4); s jsonb; x jsonb;
  w text := date_trunc('week', (select d from dia))::date::text;
begin
  select q into s from jsonb_array_elements(v->'semanas') q where q->>'semana' = w;
  if s is null or (s->>'turnos')::int <> 3 or (s->>'em60')::int <> 2 or (s->>'sem24')::int <> 1 or (s->>'pela_ia')::int <> 1 then
    raise exception 'FALHOU semana %: %', w, s;
  end if;
  select q into x from jsonb_array_elements(v->'atendentes') q
   where q->>'semana' = w and q->>'id' = '55555555-5555-5555-5555-555555555555';
  if x is null or (x->>'turnos')::int <> 1 or (x->>'em60')::int <> 1 then raise exception 'FALHOU por atendente: %', x; end if;
  if has_function_privilege('anon', 'public.zap_turnos_semanais(int)', 'execute') then
    raise exception 'FALHOU zap_turnos_semanais executável por anon';
  end if;
  raise notice 'zap_f1358: ok';
end $$;
