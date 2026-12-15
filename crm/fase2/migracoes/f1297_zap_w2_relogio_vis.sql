-- F1297 · W2 (auditoria 14.12.2026)
-- ZAP-05: o relógio do WhatsApp roda pelo pg_cron a cada minuto, também com a ponte fora do ar
-- (a trava de 20 s dentro de zap_relogio evita volta dupla com a chamada da ponte)
select cron.schedule('zap-relogio', '* * * * *', 'select public.zap_relogio()')
 where not exists (select 1 from cron.job where jobname = 'zap-relogio');
-- ZAP-07: a consulta à senha só se registra em nome de quem consultou
drop policy if exists vis_so_o_proprio on credencial_vis;
create policy vis_so_o_proprio on credencial_vis as restrictive for insert to authenticated
  with check (colaborador_id = (select eu_colab()));
