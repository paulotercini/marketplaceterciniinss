-- F1423 · a fusão de casos leva ao destino as análises da IA, o rastro das anotações
-- editadas e apagadas e os seguidores do caso. Essas tabelas não tinham política de
-- alteração, e o PATCH do caso_id passava sem gravar nada. Só colaborador ativo.
drop policy if exists analises_ia_mover on public.analises_ia;
create policy analises_ia_mover on public.analises_ia for update to authenticated
  using ((select public.sou_ativo())) with check ((select public.sou_ativo()));
drop policy if exists andamentos_editados_mover on public.andamentos_editados;
create policy andamentos_editados_mover on public.andamentos_editados for update to authenticated
  using ((select public.sou_ativo())) with check ((select public.sou_ativo()));
drop policy if exists andamentos_apagados_mover on public.andamentos_apagados;
create policy andamentos_apagados_mover on public.andamentos_apagados for update to authenticated
  using ((select public.sou_ativo())) with check ((select public.sou_ativo()));
drop policy if exists caso_seguidores_mover on public.caso_seguidores;
create policy caso_seguidores_mover on public.caso_seguidores for update to authenticated
  using ((select public.sou_ativo())) with check ((select public.sou_ativo()));
