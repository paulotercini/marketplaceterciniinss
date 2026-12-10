-- Decisão do Paulo (10.12.2026): a ponte F859 (atribuição vinda do app To Do) encerra em 04/01/2027.
-- Até 03/01 segue chegando; a atribuição feita no CRM nunca é retirada pela ponte. Mesmo corpo da f859 com a data-limite.
create or replace function public.todo_atribuicoes_aplicar(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare n_novas int; n_saidas int;
begin
  if (now() at time zone 'America/Sao_Paulo')::date >= date '2027-01-04' then
    return jsonb_build_object('encerrada', true, 'recebidas', 0);
  end if;
  create temp table _novo on commit drop as
    select distinct x->>'t' as t, x->>'r' as r from jsonb_array_elements(p) x
     where coalesce(x->>'t','') <> '' and coalesce(x->>'r','') <> '';
  -- saiu do To Do: tira a atribuição que ele tinha posto (se ainda é a única origem dela)
  create temp table _saiu on commit drop as
    with d as (delete from todo_atribuicoes a
                where not exists (select 1 from _novo n where n.t = a.todo_task_id and n.r = a.responsavel)
                returning a.todo_task_id, a.colaborador_id)
    select * from d;
  delete from atribuicoes x using _saiu s, casos k
   where k.todo_task_id = s.todo_task_id and x.caso_id = k.id and x.colaborador_id = s.colaborador_id
     and not exists (select 1 from todo_atribuicoes b where b.todo_task_id = s.todo_task_id and b.colaborador_id = s.colaborador_id);
  get diagnostics n_saidas = row_count;
  -- colaborador pelo primeiro nome ("am Amanda" -> Amanda, "Paulo Tercini" -> Paulo)
  insert into todo_atribuicoes(todo_task_id, responsavel, colaborador_id)
  select n.t, n.r, (select c.id from colaboradores c
                     where c.ativo and coalesce(c.nome,'') <> ''
                       and lower(extensions.unaccent(n.r)) ~ ('(^|\s)' || lower(extensions.unaccent(split_part(c.nome,' ',1))) || '(\s|$)')
                     order by c.nome limit 1)
    from _novo n
  on conflict (todo_task_id, responsavel) do update set colaborador_id = excluded.colaborador_id, atualizado = now();
  insert into atribuicoes(caso_id, colaborador_id)
  select k.id, a.colaborador_id from todo_atribuicoes a join casos k on k.todo_task_id = a.todo_task_id
   where a.colaborador_id is not null
  on conflict do nothing;
  get diagnostics n_novas = row_count;
  return jsonb_build_object('recebidas', (select count(*) from _novo), 'atribuicoes_novas', n_novas, 'retiradas', n_saidas,
                            'sem_colaborador', (select count(distinct responsavel) from todo_atribuicoes where colaborador_id is null));
end $$;
revoke all on function public.todo_atribuicoes_aplicar(jsonb) from public, anon, authenticated;
grant execute on function public.todo_atribuicoes_aplicar(jsonb) to service_role;
