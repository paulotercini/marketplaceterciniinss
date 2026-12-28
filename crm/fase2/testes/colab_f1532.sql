-- F1532 · Insumos: colaborador ativo lê e grava; concluir a tarefa da compra devolve o item ao estoque e grava o Comprado.
-- Falha = linha "FALHOU".
\set QUIET on
insert into auth.users(id, email) values ('f1532000-0000-0000-0000-0000000000a1','a@teste'),('f1532000-0000-0000-0000-0000000000a2','b@teste'),('f1532000-0000-0000-0000-0000000000a3','c@teste');
delete from colaboradores where inicial in ('1','2','3');
insert into colaboradores(id, nome, inicial, cor, papel, ativo, so_leitura, auth_id) values
  ('f1532000-0000-0000-0000-0000000000c1','Um teste','1','#000','colaborador',true,false,'f1532000-0000-0000-0000-0000000000a1'),
  ('f1532000-0000-0000-0000-0000000000c2','Dois teste','2','#000','colaborador',true,false,'f1532000-0000-0000-0000-0000000000a2'),
  ('f1532000-0000-0000-0000-0000000000c3','Inativo teste','3','#000','colaborador',false,false,'f1532000-0000-0000-0000-0000000000a3');
create temp table t_res(nome text, ok bool); grant all on t_res to authenticated;
set role authenticated;
-- o colaborador 1 marca a falta: o item e a tarefa da compra para o colaborador 2
select set_config('request.jwt.claim.sub','f1532000-0000-0000-0000-0000000000a1',false) \g /dev/null
insert into insumos(id, nome, responsavel_id) values ('f1532000-0000-6000-0000-000000000001','Papel teste','f1532000-0000-0000-0000-0000000000c2');
insert into tarefas(id, titulo, prazo, particular_de, passada_por, lista) values ('f1532000-0000-5000-0000-000000000001','Comprar Papel teste',current_date,
  'f1532000-0000-0000-0000-0000000000c2', array['f1532000-0000-0000-0000-0000000000c1'::uuid], '🛒 Insumos');
update insumos set situacao='falta', tarefa_id='f1532000-0000-5000-0000-000000000001', faltou_em=now() where id='f1532000-0000-6000-0000-000000000001';
insert into t_res select 'colaborador ativo grava o item em falta', (select situacao='falta' from insumos where id='f1532000-0000-6000-0000-000000000001');
-- o colaborador 2 conclui a tarefa em Minhas Tarefas
select set_config('request.jwt.claim.sub','f1532000-0000-0000-0000-0000000000a2',false) \g /dev/null
update tarefas set concluida=true, concluida_em=now() where id='f1532000-0000-5000-0000-000000000001';
insert into t_res select 'concluir a tarefa devolve o item ao estoque', (select situacao='ok' and tarefa_id is null from insumos where id='f1532000-0000-6000-0000-000000000001');
insert into t_res select 'o Comprado fica no histórico, com quem comprou', (select count(*)=1 from insumos_mov where insumo_id='f1532000-0000-6000-0000-000000000001' and tipo='comprado' and por='f1532000-0000-0000-0000-0000000000c2');
-- a tarefa excluída solta o item, que segue em falta
select set_config('request.jwt.claim.sub','f1532000-0000-0000-0000-0000000000a1',false) \g /dev/null
insert into tarefas(id, titulo, particular_de) values ('f1532000-0000-5000-0000-000000000002','Comprar de novo','f1532000-0000-0000-0000-0000000000c1');
update insumos set situacao='falta', tarefa_id='f1532000-0000-5000-0000-000000000002' where id='f1532000-0000-6000-0000-000000000001';
update tarefas set excluida_em=now() where id='f1532000-0000-5000-0000-000000000002';
insert into t_res select 'a tarefa excluída solta o item, que segue em falta', (select situacao='falta' and tarefa_id is null from insumos where id='f1532000-0000-6000-0000-000000000001');
-- o colaborador inativo não vê nada
select set_config('request.jwt.claim.sub','f1532000-0000-0000-0000-0000000000a3',false) \g /dev/null
insert into t_res select 'colaborador inativo não vê os insumos', (select count(*)=0 from insumos);
reset role;
\set QUIET off
select case when ok then 'ok      ' else 'FALHOU  ' end || nome from t_res;
