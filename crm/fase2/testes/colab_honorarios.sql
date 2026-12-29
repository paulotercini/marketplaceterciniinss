-- F1296 · HON-02: recepção não vê nem apaga honorário pago; mudança fica registrada. Falha = linha "FALHOU".
\set QUIET on
create temp table t_res(nome text, ok bool);
insert into colaboradores (id, auth_id, nome, inicial, papel, cargo, ativo) values
  ('00000000-0000-0000-0000-0000000000f6', 'a0000000-0000-0000-0000-0000000000f6', 'Recepção Teste', 'Y', 'colaborador', 'recepcao', true);
insert into pagamentos (id, descricao, valor, status) values
  ('00000000-0000-0000-0000-00000000aa01', 'pago', 100, 'pago'),
  ('00000000-0000-0000-0000-00000000aa02', 'aberto', 100, 'aberto');
grant all on pagamentos, pagamentos_log, colaboradores to authenticated;
grant all on t_res to authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-0000000000f6', false);
set role authenticated;
insert into t_res select 'recepção não vê pago', not exists(select 1 from pagamentos where id = '00000000-0000-0000-0000-00000000aa01');
insert into t_res select 'recepção vê aberto', exists(select 1 from pagamentos where id = '00000000-0000-0000-0000-00000000aa02');
delete from pagamentos where id = '00000000-0000-0000-0000-00000000aa01';
update pagamentos set valor = 50 where id = '00000000-0000-0000-0000-00000000aa02';
insert into t_res select 'recepção não lê registro', not exists(select 1 from pagamentos_log);
-- F1551 · cancela o próprio lançamento, lê o que cancelou e desfaz
update pagamentos set status = 'cancelado', cancelado_motivo = 'em dobro' where id = '00000000-0000-0000-0000-00000000aa02';
insert into t_res select 'recepção cancela e vê o que cancelou', exists(select 1 from pagamentos where id = '00000000-0000-0000-0000-00000000aa02' and status = 'cancelado');
update pagamentos set status = 'aberto', cancelado_motivo = null, cancelado_por = null, cancelado_em = null where id = '00000000-0000-0000-0000-00000000aa02';
insert into t_res select 'recepção desfaz o próprio cancelamento', exists(select 1 from pagamentos where id = '00000000-0000-0000-0000-00000000aa02' and status = 'aberto');
reset role;
insert into t_res select 'pago não apagado', exists(select 1 from pagamentos where id = '00000000-0000-0000-0000-00000000aa01');
insert into t_res select 'mudança registrada com autor', exists(select 1 from pagamentos_log where pagamento_id = '00000000-0000-0000-0000-00000000aa02' and acao = 'update' and autor_id = '00000000-0000-0000-0000-0000000000f6');
\set QUIET off
select case when ok then 'ok      ' else 'FALHOU  ' end || nome from t_res;
