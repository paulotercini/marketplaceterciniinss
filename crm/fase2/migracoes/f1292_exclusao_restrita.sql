-- F1292 · SEG-08 (lote B2 da auditoria de 14/12/2026): exclusão física restrita no banco.
-- A exclusão do dia a dia é lógica (⋯ Excluir, com Desfazer). Apagar a linha de verdade:
--   clientes: só administrador;
--   casos: administrador, pré-caso recém-criado (descartarPreCaso) ou caso sem andamento (fundir, depois de mover o histórico).
drop policy if exists apagar_so_admin on public.clientes;
create policy apagar_so_admin on public.clientes as restrictive for delete to authenticated
  using ((select public.sou_admin()));

drop policy if exists apagar_restrito on public.casos;
create policy apagar_restrito on public.casos as restrictive for delete to authenticated
  using ((select public.sou_admin()) or coalesce(pre_caso, false)
         or not exists (select 1 from public.andamentos a where a.caso_id = casos.id));
