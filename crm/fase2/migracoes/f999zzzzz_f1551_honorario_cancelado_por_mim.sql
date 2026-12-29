-- F1551 · a recepção cancela o lançamento em aberto e desfaz o próprio cancelamento.
-- hon_ler (F1296) só deixava a recepção ler parcela em aberto. Como o UPDATE do PostgREST filtra por id, o Postgres exige que a
-- linha NOVA também passe na leitura, e o Cancelar era sempre recusado ("Não cancelei — tente de novo"). Agora ela lê e muda
-- também o que ela mesma cancelou. Pago e cancelado por outra pessoa seguem fora do alcance.
create or replace function public.sou_colaborador(quem uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from colaboradores where id = quem and auth_id = auth.uid() and ativo);
$$;
revoke all on function public.sou_colaborador(uuid) from public, anon;
grant execute on function public.sou_colaborador(uuid) to authenticated;

drop policy if exists hon_ler on public.pagamentos;
create policy hon_ler on public.pagamentos as restrictive for select to authenticated
  using ((select public.pode_ver_honorarios())
         or ((status = 'aberto' or (status = 'cancelado' and recebido_por is null and public.sou_colaborador(cancelado_por)))
             and not (select public.sou_assistente())));
drop policy if exists hon_mudar on public.pagamentos;
create policy hon_mudar on public.pagamentos as restrictive for update to authenticated
  using ((select public.pode_ver_honorarios())
         or ((status = 'aberto' or (status = 'cancelado' and recebido_por is null and public.sou_colaborador(cancelado_por)))
             and not (select public.sou_assistente())))
  with check (not (select public.sou_assistente()));
