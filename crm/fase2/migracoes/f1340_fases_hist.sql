-- F1340 · histórico de fases do caso para o painel de produção (tempo por fase e instância).
-- Toda mudança de fase, pelo CRM ou pela ponte do To Do, acrescenta {fase, de, em} ao caso. Só acrescenta.
alter table public.casos add column if not exists fases_hist jsonb not null default '[]'::jsonb;

create or replace function public.casos_fases_hist() returns trigger language plpgsql as $$
begin
  if new.fase is distinct from old.fase then
    new.fases_hist := coalesce(old.fases_hist, '[]'::jsonb)
      || jsonb_build_array(jsonb_build_object('fase', new.fase, 'de', old.fase, 'em', now()));
  end if;
  return new;
end $$;

drop trigger if exists casos_fases_hist on public.casos;
create trigger casos_fases_hist before update of fase on public.casos
  for each row execute function public.casos_fases_hist();
