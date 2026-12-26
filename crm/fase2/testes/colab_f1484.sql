-- F1484 · Minhas Tarefas: quem passa a tarefa continua a vê-la, terceiro não vê, e a rodada do To Do só muda o que mudou lá.
-- Falha = linha "FALHOU".
\set QUIET on
insert into auth.users(id, email) values ('f1484000-0000-0000-0000-0000000000a1','a@teste'),('f1484000-0000-0000-0000-0000000000a2','b@teste'),('f1484000-0000-0000-0000-0000000000a3','c@teste');
delete from colaboradores where inicial in ('1','2','3');
insert into colaboradores(id, nome, inicial, cor, papel, ativo, so_leitura, auth_id) values
  ('f1484000-0000-0000-0000-0000000000c1','Um teste','1','#000','colaborador',true,false,'f1484000-0000-0000-0000-0000000000a1'),
  ('f1484000-0000-0000-0000-0000000000c2','Dois teste','2','#000','colaborador',true,false,'f1484000-0000-0000-0000-0000000000a2'),
  ('f1484000-0000-0000-0000-0000000000c3','Tres teste','3','#000','colaborador',true,false,'f1484000-0000-0000-0000-0000000000a3');
insert into tarefas(id, titulo, particular_de) values ('f1484000-0000-5000-0000-000000000001','Tarefa teste','f1484000-0000-0000-0000-0000000000c1');
create temp table t_res(nome text, ok bool); grant all on t_res to authenticated;
set role authenticated;
select set_config('request.jwt.claim.sub','f1484000-0000-0000-0000-0000000000a1',false) \g /dev/null
update tarefas set particular_de='f1484000-0000-0000-0000-0000000000c2', passada_por=array['f1484000-0000-0000-0000-0000000000c1'::uuid] where id='f1484000-0000-5000-0000-000000000001';
insert into t_res select 'quem passou continua a ver', (select count(*)=1 from tarefas where id='f1484000-0000-5000-0000-000000000001' and particular_de='f1484000-0000-0000-0000-0000000000c2');
select set_config('request.jwt.claim.sub','f1484000-0000-0000-0000-0000000000a2',false) \g /dev/null
insert into t_res select 'quem recebeu vê', (select count(*)=1 from tarefas where id='f1484000-0000-5000-0000-000000000001');
select set_config('request.jwt.claim.sub','f1484000-0000-0000-0000-0000000000a3',false) \g /dev/null
insert into t_res select 'terceiro não vê', (select count(*)=0 from tarefas where id='f1484000-0000-5000-0000-000000000001');
reset role;
-- a sincronização: a primeira leitura vale inteira; a igual não desfaz o CRM; o campo mudado no To Do vence
-- o banco de teste não traz o gatilho da carga incremental
drop trigger if exists a_sem_mudanca on tarefas;
create trigger a_sem_mudanca before update on tarefas for each row execute function suppress_redundant_updates_trigger();
create function pg_temp.rodada(p_prazo date, p_conc bool) returns void language sql as $$
  insert into tarefas(id, titulo, prazo, concluida, particular_de, lista, todo_lido)
  values ('f1484000-0000-5000-0000-000000000002','Do To Do',p_prazo,p_conc,'f1484000-0000-0000-0000-0000000000c1','Bancos',
          jsonb_build_object('titulo','Do To Do','lista','Bancos','prazo',p_prazo,'concluida',p_conc))
  on conflict (id) do update set titulo=excluded.titulo, prazo=excluded.prazo, concluida=excluded.concluida,
    concluida_em=excluded.concluida_em, particular_de=excluded.particular_de, lista=excluded.lista, todo_lido=excluded.todo_lido $$;
insert into tarefas(id, titulo, prazo, particular_de) values ('f1484000-0000-5000-0000-000000000002','Bancos · Do To Do','2026-01-01','f1484000-0000-0000-0000-0000000000c1');
select pg_temp.rodada('2026-12-28', false) \g /dev/null
insert into t_res select 'a primeira leitura vale inteira', titulo='Do To Do' and lista='Bancos' and prazo='2026-12-28' from tarefas where id='f1484000-0000-5000-0000-000000000002';
update tarefas set concluida=true, concluida_em=now(), lista='Outra', particular_de='f1484000-0000-0000-0000-0000000000c2' where id='f1484000-0000-5000-0000-000000000002';
create temp table antes as select ctid as c from tarefas where id='f1484000-0000-5000-0000-000000000002';
select pg_temp.rodada('2026-12-28', false) \g /dev/null
insert into t_res select 'a rodada igual não desfaz o CRM nem conta como mudança', t.concluida and t.concluida_em is not null and t.lista='Outra' and t.particular_de='f1484000-0000-0000-0000-0000000000c2' and t.ctid=a.c
  from tarefas t, antes a where t.id='f1484000-0000-5000-0000-000000000002';
select pg_temp.rodada('2026-12-30', false) \g /dev/null
insert into t_res select 'a data mudada no To Do vence, o resto fica', prazo='2026-12-30' and concluida and lista='Outra' from tarefas where id='f1484000-0000-5000-0000-000000000002';
\set QUIET off
select case when ok then 'ok      ' else 'FALHOU  ' end || nome from t_res;
