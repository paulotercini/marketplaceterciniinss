-- F1339 · ZAP-08: prazo de 2 horas úteis (8h às 18h, dias úteis do escritório, recesso fora)
do $$
declare r record;
begin
  for r in select * from (values
    ('2026-12-17 10:00-03', '2026-12-17 12:00'), ('2026-12-17 17:00-03', '2026-12-18 09:00'),
    ('2026-12-17 22:44-03', '2026-12-18 10:00'), ('2026-12-18 06:00-03', '2026-12-18 10:00'),
    ('2026-12-18 17:30-03', '2026-12-21 09:30'), ('2026-12-23 17:00-03', '2027-01-04 09:00'),
    ('2026-12-19 12:00-03', '2026-12-21 10:00')) v(de, espera) loop
    if (public.zap_horas_uteis(r.de::timestamptz, 2) at time zone 'America/Sao_Paulo') <> r.espera::timestamp then
      raise exception 'FALHOU zap_horas_uteis(%) = %, esperado %', r.de,
        public.zap_horas_uteis(r.de::timestamptz, 2) at time zone 'America/Sao_Paulo', r.espera;
    end if;
  end loop;
  if has_function_privilege('authenticated', 'public.zap_equipe_retorno(uuid, text)', 'execute') then
    raise exception 'FALHOU zap_equipe_retorno executável por authenticated';
  end if;
  raise notice 'zap_f1339: ok';
end $$;
