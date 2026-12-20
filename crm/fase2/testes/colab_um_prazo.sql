-- F1379 · um prazo por caso: a tarefa nova com caminho conclui as outras datas abertas do caso; o Desfazer (apagar) reabre.
-- ⚠ Este arquivo APAGA dados: banco de teste só.
\set QUIET on
delete from andamento_tarefas; delete from mencoes; delete from andamentos; delete from atribuicoes;
delete from casos; delete from clientes;
delete from colaboradores where inicial in ('X','Y');
insert into colaboradores (id, nome, inicial, cor, papel) values
  ('33333333-3333-3333-3333-333333333333','Amanda t','X','#c19c00','equipe'),
  ('44444444-4444-4444-4444-444444444444','Paulo t','Y','#0f7b6c','equipe');
insert into clientes (id, nome, telefone) values ('11111111-1111-1111-1111-111111111111','Cliente Teste','5500000000001');
insert into casos (id, cliente_id, titulo, fase) values ('aaaaaaaa-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Idade','inss');
insert into andamentos (id, caso_id, autor_id, texto) values
  ('bbbbbbbb-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444','Conferir o CNIS'),
  ('bbbbbbbb-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444','Ligar para o cliente'),
  ('bbbbbbbb-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444','Receber honorários'),
  ('bbbbbbbb-0000-0000-0000-000000000004','aaaaaaaa-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444','⏰ [PRAZO 10.01.2027] Manifestar');
-- duas datas antigas (sem caminho) e um prazo fatal
insert into andamento_tarefas (id, andamento_id, caso_id, colaborador_id, lembrar_em, natureza) values
  ('cccccccc-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333', date '2026-12-22','compromisso'),
  ('cccccccc-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444', date '2026-12-22','compromisso'),
  ('cccccccc-0000-0000-0000-000000000009','bbbbbbbb-0000-0000-0000-000000000004','aaaaaaaa-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444', date '2027-01-10','fatal');
create temp table r(k text, v boolean);
\set QUIET off

-- tarefa automática (sem caminho): não substitui
insert into andamento_tarefas (id, andamento_id, caso_id, colaborador_id, lembrar_em) values
  ('cccccccc-0000-0000-0000-000000000003','bbbbbbbb-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444', date '2026-12-21');
insert into r select 't1 tarefa sem caminho não conclui nada',
  (select count(*)=4 from andamento_tarefas where concluida_em is null);

-- + Tarefa para dois atribuídos na mesma anotação: as outras datas saem, as duas linhas novas e o fatal ficam
insert into andamento_tarefas (id, andamento_id, caso_id, colaborador_id, lembrar_em, natureza, caminho) values
  ('dddddddd-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333', date '2026-12-28','compromisso','tarefa'),
  ('dddddddd-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444', date '2026-12-28','compromisso','tarefa');
insert into r select 't2 sobra uma data aberta no caso (as duas linhas da tarefa nova) e o prazo fatal',
  (select array_agg(id::text order by id) = array['cccccccc-0000-0000-0000-000000000009','dddddddd-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000002']
     from andamento_tarefas where concluida_em is null);
insert into r select 't3 as substituídas guardam a tarefa nova',
  (select count(*)=3 from andamento_tarefas where substituida_por is not null and concluida_em is not null);

-- Desfazer: apagar a anotação nova (cascata) reabre as datas antigas
delete from andamentos where id='bbbbbbbb-0000-0000-0000-000000000002';
insert into r select 't4 o Desfazer reabre as datas substituídas',
  (select count(*)=4 from andamento_tarefas where concluida_em is null and substituida_por is null);

-- chave desligada: volta o comportamento antigo (várias datas)
insert into config_app (chave, valor) values ('um_prazo_caso','0') on conflict (chave) do update set valor='0';
insert into andamento_tarefas (andamento_id, caso_id, colaborador_id, lembrar_em, caminho) values
  ('bbbbbbbb-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333', date '2026-12-30','tarefa');
insert into r select 't5 com a chave em 0 nada é substituído',
  (select count(*)=5 from andamento_tarefas where concluida_em is null);
update config_app set valor='1' where chave='um_prazo_caso';

select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
select count(*) filter (where not v or v is null) as falhas from r;
