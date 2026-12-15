-- F1292 · SEG-08: colaborador comum não apaga cliente nem caso com histórico. Falha = linha "FALHOU".
\set QUIET on
create temp table t_res(nome text, ok bool);
insert into colaboradores (id, auth_id, nome, inicial, papel, ativo) values
  ('00000000-0000-0000-0000-0000000000f1', 'a0000000-0000-0000-0000-0000000000f1', 'Colaborador Teste', 'Q', 'colaborador', true);
insert into clientes (id, nome) values ('00000000-0000-0000-0000-00000000c1f1', 'Cliente Teste');
insert into casos (id, cliente_id, titulo, fase) values
  ('00000000-0000-0000-0000-00000000caf1', '00000000-0000-0000-0000-00000000c1f1', 'Caso Teste', 'inss'),
  ('00000000-0000-0000-0000-00000000caf2', '00000000-0000-0000-0000-00000000c1f1', 'Caso Vazio', 'inss');
insert into andamentos (caso_id, texto) values ('00000000-0000-0000-0000-00000000caf1', 'histórico');
grant all on clientes, casos, andamentos, colaboradores to authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-0000000000f1', false);
set role authenticated;
delete from clientes where id = '00000000-0000-0000-0000-00000000c1f1';
delete from casos where id = '00000000-0000-0000-0000-00000000caf1';
delete from casos where id = '00000000-0000-0000-0000-00000000caf2';
reset role;
insert into t_res select 'cliente não apagado', exists(select 1 from clientes where id = '00000000-0000-0000-0000-00000000c1f1');
insert into t_res select 'caso com histórico não apagado', exists(select 1 from casos where id = '00000000-0000-0000-0000-00000000caf1');
insert into t_res select 'caso vazio apagado', not exists(select 1 from casos where id = '00000000-0000-0000-0000-00000000caf2');
\set QUIET off
select case when ok then 'ok      ' else 'FALHOU  ' end || nome from t_res;
