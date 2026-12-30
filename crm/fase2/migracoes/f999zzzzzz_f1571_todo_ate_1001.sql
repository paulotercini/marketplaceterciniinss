-- F1571 (29.12.2026, Paulo): o To Do segue sincronizando na primeira semana de janeiro. Último dia: domingo, 10/01/2027; a
-- conversão das datas (F1560) passa para a madrugada de 11/01. A troca só alcança o valor antigo: data posta depois na tela
-- (Configurações, Transição do Microsoft To Do) não é desfeita.
update public.config_app set valor = '2027-01-10' where chave = 'todo_transicao_ate' and trim(both '"' from trim(valor)) = '2027-01-03';

create or replace function public.todo_transicao_ate() returns date
language plpgsql stable security definer set search_path to 'public' as $$
declare v text;
begin
  select trim(both '"' from trim(valor)) into v from config_app where chave = 'todo_transicao_ate';
  if v ~ '^\d{4}-\d{2}-\d{2}$' then
    begin return v::date; exception when others then null; end;
  end if;
  return date '2027-01-10';
end $$;
