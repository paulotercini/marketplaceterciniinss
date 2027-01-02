-- F1622 · Paulo, 02.01.2027: "Esse horário de receber mensagem no celular deve ficar livre para o colaborador escolher. E se
-- for somente em dia útil deve receber a mensagem no início do próximo dia útil se a anotação foi feita em dia não útil".
-- Sem escolha, vale o de antes: dia útil, das 8h às 19h. O aviso fora do horário fica na fila e sai no início do próximo.
alter table public.equipe_fones add column if not exists de time;
alter table public.equipe_fones add column if not exists ate time;
alter table public.equipe_fones add column if not exists todo_dia boolean not null default false;   -- também sábado, domingo e feriado
alter table public.equipe_fones drop constraint if exists equipe_fones_horario;
alter table public.equipe_fones add constraint equipe_fones_horario check ((de is null and ate is null) or (de is not null and ate is not null and de < ate));

create or replace function public.equipe_no_horario(p_colab uuid, p_quando timestamptz) returns boolean
language sql stable security definer set search_path = public as $$
  select case when f.de is null and not f.todo_dia then equipe_no_expediente(p_quando)
              else l.hora >= coalesce(f.de, '08:00') and l.hora < coalesce(f.ate, '19:00')
               and (f.todo_dia or (extract(isodow from l.dia) < 6 and not qualidade_feriado(l.dia))) end
    from equipe_fones f
    cross join lateral (select (p_quando at time zone 'America/Sao_Paulo')::time as hora, (p_quando at time zone 'America/Sao_Paulo')::date as dia) l
   where f.colaborador_id = p_colab
$$;
revoke execute on function public.equipe_no_horario(uuid, timestamptz) from public, anon, authenticated;

do $$
declare v text := pg_get_functiondef('public.equipe_avisos_vez(timestamptz)'::regprocedure);
begin
  v := replace(v, 'equipe_no_expediente(p_agora)', 'equipe_no_horario(g.para_id, p_agora)');
  -- o WhatsApp fora do ar no fim de semana não pode perder o aviso do início do dia útil: a fila espera a volta
  v := regexp_replace(v, '-- WhatsApp fora do ar: espera;[^\n]*', '-- WhatsApp fora do ar: a fila espera a volta');
  v := regexp_replace(v, '\n *update equipe_avisos set descarte = ''WhatsApp fora do ar''[^;]*;', '');
  if v not like '%equipe_no_horario(g.para_id, p_agora)%' or v like '%equipe_no_expediente%' or v like '%descarte = ''WhatsApp%' then
    raise exception 'F1622: equipe_avisos_vez não recebeu o horário de cada pessoa'; end if;
  execute v;
end $$;
