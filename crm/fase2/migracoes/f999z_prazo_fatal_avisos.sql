-- Lote 2 (12.12.2026): os avisos D-7 e D-1 da perícia passam a valer para o prazo fatal anotado no CRM.
-- Menção a quem tem a tarefa fatal (com o caso), às 08h30 de dia útil; D-1 é o dia útil anterior ao prazo.
create or replace function public.prazo_fatal_avisos_vez() returns integer
language plpgsql security definer set search_path = public as $$
declare v_hoje date := (now() at time zone 'America/Sao_Paulo')::date; v_n integer;
        v_prox date := pericia_util_depois((now() at time zone 'America/Sao_Paulo')::date);   -- próximo dia útil, com feriados
begin
  insert into mencoes (para_id, caso_id, andamento_id, texto)
  select t.colaborador_id, t.caso_id, t.andamento_id,
         '⏰ Prazo fatal em ' || to_char(t.lembrar_em, 'DD/MM/YYYY')
         || case when t.lembrar_em <= v_prox then ' (próximo dia útil)' else ' (em uma semana)' end
         || coalesce(': ' || left(a.texto, 160), '')
    from andamento_tarefas t left join andamentos a on a.id = t.andamento_id
   where t.natureza = 'fatal' and t.concluida_em is null and t.colaborador_id is not null
     and (t.lembrar_em between v_hoje + 7 and v_prox + 6 or t.lembrar_em between v_hoje + 1 and v_prox)
     and not exists (select 1 from mencoes m where m.para_id = t.colaborador_id and m.caso_id is not distinct from t.caso_id
                       and m.texto like '⏰ Prazo fatal em ' || to_char(t.lembrar_em, 'DD/MM/YYYY') || '%'
                       and (m.criado_em at time zone 'America/Sao_Paulo')::date = v_hoje);
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.prazo_fatal_avisos_vez() from public, anon, authenticated;

select cron.unschedule('prazo-fatal-avisos') where exists (select 1 from cron.job where jobname = 'prazo-fatal-avisos');
select cron.schedule('prazo-fatal-avisos', '30 11 * * 1-5', 'select public.prazo_fatal_avisos_vez()');
