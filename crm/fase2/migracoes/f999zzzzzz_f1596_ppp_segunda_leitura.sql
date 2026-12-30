-- F1596 · a dupla leitura do PPP: a segunda leitura, independente, e o que diverge da primeira. Sem divergência, o PPP fica conferido
alter table public.ppp_transcricoes add column if not exists segunda jsonb, add column if not exists divergencias jsonb,
  add column if not exists segunda_pedida_em timestamptz;
-- o PPP lido uma vez e ainda não conferido. A hora de espera impede que a mesma execução leia duas vezes; o pedido na hora dispensa a espera
create or replace view public.ppp_segunda_fila with (security_invoker = on) as
select a.id, a.nome, a.caminho, a.tamanho, a.paginas, a.cliente_id, t.id as transcricao_id, t.segunda_pedida_em, t.criado_em
  from public.anexos a join public.ppp_transcricoes t on t.anexo_id = a.id
 where a.caminho is not null and not coalesce(a.oculto, false) and t.estado = 'a conferir' and t.segunda is null
   and (a.ppp_pedido_em is null or a.ppp_pedido_em <= t.criado_em)
   and (t.segunda_pedida_em is not null or t.criado_em < now() - interval '1 hour');
revoke all on public.ppp_segunda_fila from anon, authenticated;
grant select on public.ppp_segunda_fila to authenticated;
