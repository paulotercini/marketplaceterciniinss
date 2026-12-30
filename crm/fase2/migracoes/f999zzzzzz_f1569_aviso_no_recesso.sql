-- F1569 · Paulo, 29.12.2026: "Liberar no recesso". O aviso à equipe (F1556) sai também com o escritório em recesso
-- (config_app escritorio_fechado_desde/ate): dias e horário de push_no_expediente, sem sábado, domingo e feriado.
create or replace function public.equipe_no_expediente(p_quando timestamptz) returns boolean
language sql stable security definer set search_path = public as $$
  with h as (select p_quando at time zone 'America/Sao_Paulo' as agora)
  select extract(isodow from agora)::text = any (string_to_array(coalesce((select valor from config_app where chave = 'push_dias'), '1,2,3,4,5'), ','))
     and agora::time >= coalesce((select valor from config_app where chave = 'push_hora_inicio'), '08:00')::time
     and agora::time <  coalesce((select valor from config_app where chave = 'push_hora_fim'), '19:00')::time
     and not qualidade_feriado(agora::date)
  from h
$$;
revoke execute on function public.equipe_no_expediente(timestamptz) from public, anon, authenticated;

do $$
declare v text := pg_get_functiondef('public.equipe_avisos_vez(timestamptz)'::regprocedure);
begin
  v := replace(v, 'push_no_expediente(p_agora)', 'equipe_no_expediente(p_agora)');
  if v not like '%equipe_no_expediente(p_agora)%' then raise exception 'F1569: equipe_avisos_vez sem a regra do expediente'; end if;
  execute v;
end $$;
