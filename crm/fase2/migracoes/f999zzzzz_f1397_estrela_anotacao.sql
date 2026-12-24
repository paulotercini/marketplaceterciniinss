-- F1397 · a estrela Importante ao lado de todo Anotar (pedido do Paulo, 22.12.2026): a anotação marcada por uma pessoa acende a
-- estrela do cliente. andamentos.importante_por = quem marcou (nulo: marca antiga, de rotina ou do conector, que não acende nada);
-- casos.importante_por = 'anotacao' quando a estrela acendeu por anotação (nulo: acesa à mão, e então só a mão a apaga).

alter table public.andamentos add column if not exists importante_por uuid;
alter table public.casos add column if not exists importante_por text;

-- quem muda casos.importante sem dizer por quê (lote, ponte do To Do, listas) mudou à mão
create or replace function public.estrela_a_mao() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.importante is distinct from old.importante and new.importante_por is not distinct from old.importante_por then
    new.importante_por := null;
  end if;
  return new;
end $$;

drop trigger if exists b_estrela_a_mao on public.casos;
create trigger b_estrela_a_mao before update of importante on public.casos
  for each row execute function public.estrela_a_mao();

notify pgrst, 'reload schema';
