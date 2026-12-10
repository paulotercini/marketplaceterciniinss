-- Decisão do Paulo (10.12.2026): a ponte F859 (atribuição vinda do app To Do) encerra em 04/01/2027.
-- Até 03/01 segue chegando; a atribuição feita no CRM nunca é retirada pela ponte (corpo da f859, intacto).
alter function public.todo_atribuicoes_aplicar(jsonb) rename to todo_atribuicoes_aplicar_f859;
revoke all on function public.todo_atribuicoes_aplicar_f859(jsonb) from public, anon, authenticated;

create or replace function public.todo_atribuicoes_aplicar(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
begin
  if (now() at time zone 'America/Sao_Paulo')::date >= date '2027-01-04' then
    return jsonb_build_object('encerrada', true, 'recebidas', 0);
  end if;
  return public.todo_atribuicoes_aplicar_f859(p);
end $$;
revoke all on function public.todo_atribuicoes_aplicar(jsonb) from public, anon, authenticated;
grant execute on function public.todo_atribuicoes_aplicar(jsonb) to service_role;
