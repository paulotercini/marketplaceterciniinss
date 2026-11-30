-- F859: responsável do To Do vira atribuição; troca no To Do troca; a do CRM fica.
\set QUIET on
create temp table t_res(nome text, ok bool);
insert into colaboradores(id, inicial, nome, ativo) values
  ('00000000-0000-0000-0000-0000000000a1','X','Teste Alfa', true),
  ('00000000-0000-0000-0000-0000000000b2','Y','Teste Beta', true) on conflict do nothing;
insert into clientes(id, nome) values ('10000000-0000-0000-0000-0000000000f1','Cliente Teste') on conflict do nothing;
insert into casos(id, cliente_id, titulo, fase, todo_task_id) values
  ('20000000-0000-0000-0000-0000000000f1','10000000-0000-0000-0000-0000000000f1','Caso Teste','inss','tk1') on conflict do nothing;
-- atribuição feita no CRM: nunca sai
insert into atribuicoes values ('20000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000b2');
select todo_atribuicoes_aplicar('[{"t":"tk1","r":"teste alfa da silva"}]');
insert into t_res select 'alfa atribuído', exists(select 1 from atribuicoes where caso_id='20000000-0000-0000-0000-0000000000f1' and colaborador_id='00000000-0000-0000-0000-0000000000a1');
select todo_atribuicoes_aplicar('[{"t":"tk1","r":"am Beta"}]');
insert into t_res select 'troca retira alfa', not exists(select 1 from atribuicoes where caso_id='20000000-0000-0000-0000-0000000000f1' and colaborador_id='00000000-0000-0000-0000-0000000000a1');
select todo_atribuicoes_aplicar('[]');
insert into t_res select 'atribuição do CRM fica', exists(select 1 from atribuicoes where caso_id='20000000-0000-0000-0000-0000000000f1' and colaborador_id='00000000-0000-0000-0000-0000000000b2');
\set QUIET off
select nome, case when ok then 'ok' else 'FALHOU' end from t_res;
