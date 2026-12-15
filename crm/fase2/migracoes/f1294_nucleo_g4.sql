-- NUC-01/NUC-04 (auditoria 14.12.2026, lote G4).
-- 1. Juntar fichas passa as linhas do cliente de uma ficha à outra em uma transação:
--    ou todas as tabelas mudam, ou nenhuma. security invoker: a RLS de quem chama vale.
create or replace function public.juntar_fichas_tabelas(p_de uuid, p_para uuid) returns integer
language plpgsql security invoker set search_path to 'public' as $$
declare t text; n integer := 0; k integer;
begin
  if p_de is null or p_para is null or p_de = p_para then raise exception 'fichas inválidas'; end if;
  foreach t in array array['casos','anexos','credenciais','zap_conversas','aposentadorias','lembretes','tarefas',
    'pagamentos','analises_direito','qualidade_planos','agenda_espera','mencoes','conversas','leads','zap_pedidos_foto'] loop
    if exists (select 1 from information_schema.columns
               where table_schema = 'public' and table_name = t and column_name = 'cliente_id') then
      execute format('update public.%I set cliente_id = $1 where cliente_id = $2', t) using p_para, p_de;
      get diagnostics k = row_count; n := n + k;
    end if;
  end loop;
  return n;
end $$;
revoke all on function public.juntar_fichas_tabelas(uuid, uuid) from public, anon;
grant execute on function public.juntar_fichas_tabelas(uuid, uuid) to authenticated;

-- 2. Versão mínima do CRM: aba aberta com versão anterior não grava (NUC-04). Subir este valor quando
--    uma publicação mudar o formato do que se grava.
insert into config_app (chave, valor) values ('versao_minima', '15.78')
on conflict (chave) do update set valor = excluded.valor, atualizado = now();
