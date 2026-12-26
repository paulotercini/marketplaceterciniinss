-- F1461 · clientes que dividem o telefone (24.12.2026): a foto vem do WhatsApp do número, e a conversa desse número está
-- ligada a outro cliente. Devolve quem não deve exibir a foto do cadastro; nada é apagado, e a foto volta se a conversa mudar de cliente.
create or replace function public.fotos_de_outro() returns setof uuid
language sql stable security invoker set search_path = public as $$
  with f as (select id, right(regexp_replace(telefone,'\D','','g'),8) t from clientes
              where foto_url is not null and length(regexp_replace(telefone,'\D','','g')) >= 8),
       z as (select cliente_id, right(regexp_replace(telefone,'\D','','g'),8) t from zap_conversas where cliente_id is not null)
  select f.id from f join z using (t) group by f.id having not bool_or(z.cliente_id = f.id);
$$;
revoke execute on function public.fotos_de_outro() from public, anon;
grant execute on function public.fotos_de_outro() to authenticated;
