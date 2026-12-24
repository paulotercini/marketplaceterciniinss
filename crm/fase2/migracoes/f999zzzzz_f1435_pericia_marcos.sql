-- F1435: Dr. Marcos no seletor de advogado de Avisos de perícia.
alter table pericia_avisos drop constraint if exists pericia_avisos_profissional_check;
alter table pericia_avisos add constraint pericia_avisos_profissional_check
  check (profissional = any (array['paulo','amanda','marcos']));

do $$
declare f record; d text;
begin
  for f in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('pericia_ligar','pericia_texto') loop
    d := pg_get_functiondef(f.oid);
    d := replace(d, $q$in ('paulo', 'amanda')$q$, $q$in ('paulo', 'amanda', 'marcos')$q$);
    d := replace(d, $q$case when coalesce(a.profissional, 'paulo') = 'amanda' then 'a Dra. Amanda' else 'o Dr. Paulo' end$q$,
                    $q$case coalesce(a.profissional, 'paulo') when 'amanda' then 'a Dra. Amanda' when 'marcos' then 'o Dr. Marcos' else 'o Dr. Paulo' end$q$);
    execute d;
  end loop;
end $$;
