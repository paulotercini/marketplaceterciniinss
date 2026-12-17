-- F1338 · + Tarefa em cada anotação: a data que a ponte grava em casos.todo_prazo (cabeçalho x-crm-origem: ponte) não
-- conclui a tarefa vencida de outra pessoa; a mudança feita no Microsoft To Do (sem o cabeçalho) segue a regra da F984.
-- ⚠ Este arquivo APAGA dados: banco de teste só.
\set QUIET on
delete from andamento_tarefas; delete from mencoes; delete from andamentos; delete from atribuicoes;
delete from casos; delete from clientes;
delete from colaboradores where inicial in ('X','Y');
insert into colaboradores (id, nome, inicial, cor, papel) values
  ('33333333-3333-3333-3333-333333333333','Amanda t','X','#c19c00','equipe'),
  ('44444444-4444-4444-4444-444444444444','Paulo t','Y','#0f7b6c','equipe');
insert into clientes (id, nome, telefone) values ('11111111-1111-1111-1111-111111111111','Cliente Teste','5500000000001');
insert into casos (id, cliente_id, titulo, fase, todo_prazo)
  values ('aaaaaaaa-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Idade','inss', date '2026-12-10');
insert into andamentos (id, caso_id, autor_id, texto) values
  ('bbbbbbbb-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444','Conferir o CNIS'),
  ('bbbbbbbb-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444','↳ Ligar para o cliente');
update andamentos set responde_a = 'bbbbbbbb-0000-0000-0000-000000000001' where id = 'bbbbbbbb-0000-0000-0000-000000000002';
-- a tarefa da anotação, vencida, para a Amanda, criada pelo Paulo
insert into andamento_tarefas (id, andamento_id, caso_id, colaborador_id, atribuido_por, lembrar_em, natureza) values
  ('cccccccc-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001',
   '33333333-3333-3333-3333-333333333333','44444444-4444-4444-4444-444444444444', date '2026-12-12','compromisso');
create temp table r(k text, v boolean);
-- o banco de teste monta schema.sql e migrações em ordem alfabética: a f984 roda antes de existir casos.todo_prazo
-- (todo_prazo.sql) e o gatilho não nasce; aqui ele é ligado à função da migração F1338, como em produção
drop trigger if exists caso_cumprimento_pelo_todo on public.casos;
create trigger caso_cumprimento_pelo_todo before update of todo_prazo on public.casos
  for each row execute function public.caso_cumprimento_pelo_todo();
\set QUIET off

insert into r select 't1 a tarefa do + Tarefa avisa quem recebe (um aviso)',
  (select count(*)=1 from mencoes where para_id='33333333-3333-3333-3333-333333333333' and texto like '📌 Tarefa para 12/12:%Ligar%');

-- a ponte grava a data nova: a tarefa vencida da Amanda continua aberta
select set_config('request.headers', '{"x-crm-origem":"ponte","accept":"*/*"}', false);
update casos set todo_prazo = date '2026-12-20' where id='aaaaaaaa-0000-0000-0000-000000000001';
insert into r select 't2 data gravada pela ponte não conclui a tarefa de outra pessoa',
  (select concluida_em is null from andamento_tarefas where id='cccccccc-0000-0000-0000-000000000001');

-- a mudança feita no To Do (sincronização sem o cabeçalho) conclui, como decidiu o Paulo em 14.12
select set_config('request.headers', '{"accept":"*/*"}', false);
update casos set todo_prazo = date '2026-12-22' where id='aaaaaaaa-0000-0000-0000-000000000001';
insert into r select 't3 mudança do Concluir em feita no To Do conclui a tarefa anterior (F984)',
  (select concluida_em is not null from andamento_tarefas where id='cccccccc-0000-0000-0000-000000000001');

-- sem cabeçalho algum (rotina direta no banco) vale a regra da F984
update andamento_tarefas set concluida_em = null where id='cccccccc-0000-0000-0000-000000000001';
select set_config('request.headers', '', false);
update casos set todo_prazo = date '2026-12-23' where id='aaaaaaaa-0000-0000-0000-000000000001';
insert into r select 't4 sem cabeçalho a regra da F984 segue',
  (select concluida_em is not null from andamento_tarefas where id='cccccccc-0000-0000-0000-000000000001');

-- prazo fatal carimbado: a data posterior gravada pela ponte não o apaga (a guarda da F984 continua sob o cabeçalho)
insert into andamentos (id, caso_id, autor_id, texto) values
  ('bbbbbbbb-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444',
   '⏰ [PRAZO 28.12.2026] Manifestar');
update casos set prazo = date '2026-12-28' where id='aaaaaaaa-0000-0000-0000-000000000001';
select set_config('request.headers', '{"x-crm-origem":"ponte"}', false);
update casos set todo_prazo = date '2027-01-05', prazo = date '2027-01-05' where id='aaaaaaaa-0000-0000-0000-000000000001';
insert into r select 't5 a data da ponte não apaga o prazo fatal e pergunta se foi cumprido',
  (select prazo = date '2026-12-28' and ronda->'cumprido'->>'por' = 'pergunta' from casos where id='aaaaaaaa-0000-0000-0000-000000000001');
select set_config('request.headers', '', false);

select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
select count(*) filter (where not v or v is null) as falhas from r;
