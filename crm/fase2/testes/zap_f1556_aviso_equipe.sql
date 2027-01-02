-- F1556 · aviso ao colaborador pelo WhatsApp: quem recebe, espera de 2 minutos, expediente, Desfazer, conversa da equipe.
-- ⚠ banco de teste só.
\set QUIET on
create temp table r(k text, v boolean);
create temp table p(n text primary key, id uuid);
insert into p values ('pede','00000000-0000-0000-0000-000000155601'),('faz','00000000-0000-0000-0000-000000155602'),
  ('semfone','00000000-0000-0000-0000-000000155603'),('ia','00000000-0000-0000-0000-000000155604'),
  ('cli','00000000-0000-0000-0000-000000155605'),('caso','00000000-0000-0000-0000-000000155606');
create function pg_temp.i(x text) returns uuid language sql as $$ select id from p where n = x $$;
insert into auth.users(id) select id from p where n in ('pede','faz','semfone');
insert into colaboradores (id, auth_id, nome, inicial, cor, papel) values
  (pg_temp.i('pede'), pg_temp.i('pede'), 'Pedro Teste', 'X', '#000000', 'advogado'), (pg_temp.i('faz'), pg_temp.i('faz'), 'Flora Teste', 'Y', '#000000', 'colaborador'),
  (pg_temp.i('semfone'), pg_temp.i('semfone'), 'Sem Celular', 'Z', '#000000', 'colaborador'), (pg_temp.i('ia'), null, 'Assistente', 'W', '#000000', 'assistente_ia');
insert into clientes (id, nome) values (pg_temp.i('cli'), 'Cliente Teste Silva');
insert into casos (id, cliente_id, titulo, fase) values (pg_temp.i('caso'), pg_temp.i('cli'), 'Caso Teste', 'escritorio');
-- a conversa da pessoa já existia, aberta e com não lida
insert into zap_mensagens (conversa_id, direcao, texto) select zap_abrir('5500000000061', 'Flora'), 'entrada', 'Bom dia';
insert into equipe_fones (colaborador_id, fone) values (pg_temp.i('pede'), '5500000000060'), (pg_temp.i('faz'), '(00) 00000-0061');
insert into r select 'a1 conversa vira da equipe e sai da fila', (select equipe and automatica and sem_ia and not bot_ativo and status = 'resolvida' and nao_lidas = 0 from zap_conversas where chave = '00000061');
insert into r select 'a2 atendimento encerrado', not exists (select 1 from zap_atendimentos a join zap_conversas c on c.id = a.conversa_id where c.chave = '00000061' and a.encerrado_em is null);
insert into zap_mensagens (conversa_id, direcao, texto) select id, 'entrada', 'Outra' from zap_conversas where chave = '00000061';
insert into r select 'a3 mensagem da equipe não reabre nem conta', (select status = 'resolvida' and nao_lidas = 0 from zap_conversas where chave = '00000061');
insert into r select 'a4 sem aviso antes, sem orientação', not exists (select 1 from zap_mensagens where aviso_chave = 'equipe:orientacao');

-- tarefas: anota e atribui (com o texto da anotação trazendo dado que não pode sair)
create function pg_temp.tarefa(x int, para text, por text, nat text, dia date, nome text default null) returns uuid language plpgsql as $$
declare a uuid; t uuid; begin
  insert into andamentos (caso_id, autor_id, texto) values (pg_temp.i('caso'), pg_temp.i(por), 'Sigiloso ' || x) returning id into a;
  insert into andamento_tarefas (andamento_id, caso_id, colaborador_id, atribuido_por, lembrar_em, natureza, oque)
  values (a, pg_temp.i('caso'), pg_temp.i(para), pg_temp.i(por), dia, nat, nome) returning id into t; return t; end $$;
-- quarta-feira 13/01/2027, 10h em São Paulo
\set quarta '''2027-01-13 13:00:00+00'''
create temp table t(n text primary key, id uuid);
insert into t values ('t1', pg_temp.tarefa(1, 'faz', 'pede', 'lembrete', '2027-01-20', 'Solicitar documentos 123.456.789-00'));
insert into t values ('propria', pg_temp.tarefa(2, 'faz', 'faz', 'lembrete', '2027-01-20'));
insert into t values ('semfone', pg_temp.tarefa(3, 'semfone', 'pede', 'lembrete', '2027-01-20'));
insert into t values ('ia', pg_temp.tarefa(4, 'faz', 'ia', 'lembrete', '2027-01-20'));
insert into r select 'b1 só a tarefa de colega entra na fila', (select count(*) = 1 and bool_and(tarefa_id = (select id from t where n = 't1')) from equipe_avisos);
update equipe_avisos set criado_em = :quarta::timestamptz - interval '1 minute';
insert into r select 'b2 espera 2 minutos', equipe_avisos_vez(:quarta) = 0;
insert into r select 'b3 fora do expediente aguarda', equipe_avisos_vez('2027-01-14 01:00:00+00') = 0;
insert into r select 'b4 fim de semana aguarda', equipe_avisos_vez('2027-01-16 13:00:00+00') = 0;
-- F1569 · o recesso não retém o aviso; o feriado retém
insert into config_app(chave, valor) values ('escritorio_fechado_desde','2027-01-13'),('escritorio_fechado_ate','2027-01-13')
  on conflict (chave) do update set valor = excluded.valor;
insert into r select 'b4a recesso fecha o escritório', not push_no_expediente(:quarta);
insert into r select 'b4b no recesso, fora do horário aguarda', equipe_avisos_vez('2027-01-14 01:00:00+00') = 0;
insert into r select 'b4c feriado aguarda', not equipe_no_expediente('2027-01-01 13:00:00+00');
insert into r select 'b5 sai no expediente', equipe_avisos_vez(:quarta::timestamptz + interval '5 minutes') = 1;
create temp view m as select m.*, c.chave, c.equipe from zap_mensagens m join zap_conversas c on c.id = m.conversa_id where m.aviso_chave = 'equipe:aviso';
insert into r select 'b6 texto', (select texto = 'CRM: nova tarefa de Pedro. Solicitar documentos …, Cliente, até 20/01. Abrir: https://paulotercini.github.io/marketplaceterciniinss/crm/?tarefa=' || (select id from t where n = 't1') from m);
insert into r select 'b7 na fila da ponte, na conversa da pessoa', (select status = 'fila' and por_bot and chave = '00000061' from m);
insert into r select 'b8 não repete', equipe_avisos_vez(:quarta::timestamptz + interval '6 minutes') = 0;

-- Desfazer e conclusão cancelam; duas tarefas saem juntas; sem nome, apenas o cliente
insert into t values ('des', pg_temp.tarefa(5, 'faz', 'pede', 'lembrete', '2027-01-20'));
delete from andamento_tarefas where id = (select id from t where n = 'des');
insert into t values ('g1', pg_temp.tarefa(6, 'faz', 'pede', 'lembrete', '2027-01-21')), ('g2', pg_temp.tarefa(7, 'faz', 'pede', 'fatal', '2027-01-25', 'Protocolar o recurso'));
update equipe_avisos set criado_em = :quarta where enviado_em is null;
insert into r select 'c1 agrupa em uma mensagem', equipe_avisos_vez(:quarta::timestamptz + interval '3 minutes') = 1;
insert into r select 'c2 desfeita não sai', (select descarte is not null and enviado_em is null from equipe_avisos where tarefa_id = (select id from t where n = 'des'));
insert into r select 'c3 fatal primeiro, sem texto da anotação', (select texto like E'CRM: 2 avisos\n• PRAZO FATAL em 25/01. Protocolar o recurso, Cliente. Abrir: %\n• nova tarefa de Pedro. Cliente, até 21/01. Abrir: %' and texto not like '%Sigiloso%' and texto not like '%Silva%' from m order by criado_em desc, id limit 1);

-- prazo fatal de amanhã sai fora do expediente; a comum da mesma pessoa fica para o expediente
insert into t values ('f', pg_temp.tarefa(8, 'faz', 'pede', 'fatal', '2027-01-14')), ('c', pg_temp.tarefa(9, 'faz', 'pede', 'lembrete', '2027-01-14'));
update equipe_avisos set criado_em = '2027-01-13 23:00:00+00' where enviado_em is null and descarte is null;
insert into r select 'd1 fatal de amanhã sai à noite', equipe_avisos_vez('2027-01-13 23:05:00+00') = 1;
insert into r select 'd2 apenas o fatal', (select count(*) = 1 from equipe_avisos where enviado_em is null and descarte is null and tarefa_id = (select id from t where n = 'c'));

-- passar a outra pessoa avisa quem recebe; a gravação do autor vem do login
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000155602';
update andamento_tarefas set colaborador_id = pg_temp.i('pede') where id = (select id from t where n = 'c');
reset request.jwt.claim.sub;
insert into r select 'e1 quem recebe a tarefa passada', exists (select 1 from equipe_avisos where para_id = pg_temp.i('pede') and de_id = pg_temp.i('faz') and tipo = 'tarefa' and enviado_em is null);
select equipe_avisos_vez('2027-01-14 13:00:00+00') \g /dev/null
insert into r select 'e2 quem não tem mais a tarefa não recebe', (select descarte is not null from equipe_avisos where para_id = pg_temp.i('faz') and tarefa_id = (select id from t where n = 'c'));

-- resposta de colega avisa quem solicitou, também a resposta da resposta; conclusão, data e anotação simples não
create temp table a(n text, id uuid);
insert into a select 'raiz', andamento_id from andamento_tarefas where id = (select id from t where n = 't1');
with x as (insert into andamentos (caso_id, autor_id, texto, responde_a) values (pg_temp.i('caso'), pg_temp.i('faz'), '✔ Concluída', (select id from a)),
  (pg_temp.i('caso'), pg_temp.i('faz'), '🗓 Data mudada', (select id from a)), (pg_temp.i('caso'), pg_temp.i('pede'), 'Minha própria', (select id from a)),
  (pg_temp.i('caso'), pg_temp.i('faz'), 'Anotação simples', null) returning id) insert into r select 'f1 o que não é resposta não avisa', true from x limit 1;
insert into r select 'f2 fila sem resposta', not exists (select 1 from equipe_avisos where tipo = 'resposta');
insert into andamentos (id, caso_id, autor_id, texto, responde_a) values ('00000000-0000-0000-0000-000000155699', pg_temp.i('caso'), pg_temp.i('faz'), 'Já solicitei', (select id from a));
insert into andamentos (caso_id, autor_id, texto, responde_a) values (pg_temp.i('caso'), pg_temp.i('faz'), 'Chegaram', '00000000-0000-0000-0000-000000155699');
insert into r select 'f3 um aviso para as duas respostas', (select count(*) = 1 and bool_and(para_id = pg_temp.i('pede')) from equipe_avisos where tipo = 'resposta');
update equipe_avisos set criado_em = '2027-01-14 13:00:00+00' where enviado_em is null and descarte is null;
select equipe_avisos_vez('2027-01-14 13:05:00+00') \g /dev/null
insert into r select 'f4 texto da resposta', exists (select 1 from m where chave = '00000060' and texto like '%Flora respondeu em Solicitar documentos …, Cliente. Abrir: %' and texto not like '%solicitei%');
insert into r select 'f5 conversa criada pelo aviso já é da equipe', (select equipe and status = 'resolvida' from zap_conversas where chave = '00000060');

-- a resposta pelo WhatsApp recebe a orientação uma única vez
insert into zap_mensagens (conversa_id, direcao, texto) select id, 'entrada', 'Ok' from zap_conversas where chave = '00000061';
insert into zap_mensagens (conversa_id, direcao, texto) select id, 'entrada', 'Feito' from zap_conversas where chave = '00000061';
insert into r select 'g1 orienta uma única vez', (select count(*) = 1 from zap_mensagens where aviso_chave = 'equipe:orientacao');

-- a tarefa sem caso, passada a um colega em Minhas Tarefas
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000155601';
insert into tarefas (id, titulo, prazo, particular_de) values ('00000000-0000-0000-0000-000000155650', 'comprar café', null, pg_temp.i('pede'));
insert into r select 'g2 a pessoal minha não avisa', not exists (select 1 from equipe_avisos where tarefa_id = '00000000-0000-0000-0000-000000155650');
update tarefas set particular_de = pg_temp.i('faz') where id = '00000000-0000-0000-0000-000000155650';
reset request.jwt.claim.sub;
update equipe_avisos set criado_em = '2027-01-14 13:10:00+00' where enviado_em is null and descarte is null;
select equipe_avisos_vez('2027-01-14 13:15:00+00') \g /dev/null
insert into r select 'g3 a passada avisa, sem data', exists (select 1 from m where chave = '00000061' and texto = 'CRM: nova tarefa de Pedro. Comprar café. Abrir: https://paulotercini.github.io/marketplaceterciniinss/crm/?tarefa=00000000-0000-0000-0000-000000155650');

-- ponte fora do ar: espera; mais de 12 horas, descarta
insert into zap_saude (componente, ok, desde) values ('ponte', false, '2027-01-14 13:00:00+00') on conflict (componente) do update set ok = false, desde = excluded.desde;
insert into t values ('p', pg_temp.tarefa(10, 'faz', 'pede', 'lembrete', '2027-01-20'));
update equipe_avisos set criado_em = '2027-01-14 14:00:00+00' where enviado_em is null and descarte is null;
insert into r select 'h1 ponte fora: aguarda', equipe_avisos_vez('2027-01-14 14:05:00+00') = 0 and exists (select 1 from equipe_avisos where enviado_em is null and descarte is null);
insert into r select 'h2 mais de 12 horas fora: continua na fila', equipe_avisos_vez('2027-01-15 13:05:00+00') = 0
  and exists (select 1 from equipe_avisos where enviado_em is null and descarte is null);
update zap_saude set ok = true where componente = 'ponte';
insert into r select 'h3 na volta, sai', equipe_avisos_vez('2027-01-15 13:10:00+00') = 1;
insert into r select 'h4 a fila fica vazia', not exists (select 1 from equipe_avisos where enviado_em is null and descarte is null);

-- F1622 · o horário de cada pessoa. Sábado 16/01/2027, 10h; domingo 17; segunda 18
create function pg_temp.sabado(x int, para text, por text, nat text default 'lembrete') returns void language plpgsql as $$ begin
  perform pg_temp.tarefa(x, para, por, nat, '2027-01-28');
  update equipe_avisos set criado_em = '2027-01-16 13:00:00+00' where enviado_em is null and descarte is null; end $$;
select pg_temp.sabado(20, 'faz', 'pede') \g /dev/null
insert into r select 'k1 sem escolha: sábado e domingo aguardam', equipe_avisos_vez('2027-01-16 13:05:00+00') = 0 and equipe_avisos_vez('2027-01-17 15:00:00+00') = 0;
insert into r select 'k2 sem escolha: segunda, 7h59 aguarda e 8h sai', equipe_avisos_vez('2027-01-18 10:59:00+00') = 0 and equipe_avisos_vez('2027-01-18 11:00:00+00') = 1;
update equipe_fones set de = '10:00', ate = '16:00' where colaborador_id = pg_temp.i('faz');
select pg_temp.sabado(21, 'faz', 'pede'), pg_temp.sabado(22, 'pede', 'faz') \g /dev/null
insert into r select 'k3 segunda, 8h: sai apenas a quem começa às 8h', equipe_avisos_vez('2027-01-18 11:00:00+00') = 1;
insert into r select 'k3b quem escolheu 10h continua na fila', (select count(*) = 1 and bool_and(para_id = pg_temp.i('faz')) from equipe_avisos where enviado_em is null and descarte is null);
insert into r select 'k4 no horário escolhido: 9h59 aguarda e 10h sai', equipe_avisos_vez('2027-01-18 12:59:00+00') = 0 and equipe_avisos_vez('2027-01-18 13:00:00+00') = 1;
select pg_temp.sabado(23, 'faz', 'pede') \g /dev/null
insert into r select 'k5 depois do fim, aguarda o dia seguinte', equipe_avisos_vez('2027-01-18 19:00:00+00') = 0 and equipe_avisos_vez('2027-01-19 13:00:00+00') = 1;
update equipe_fones set todo_dia = true where colaborador_id = pg_temp.i('faz');
select pg_temp.sabado(24, 'faz', 'pede') \g /dev/null
insert into r select 'k6 todos os dias: sai no sábado, dentro do horário', equipe_avisos_vez('2027-01-16 12:30:00+00') = 0 and equipe_avisos_vez('2027-01-16 13:05:00+00') = 1;
insert into r select 'k7 feriado: só quem escolheu todos os dias', equipe_no_horario(pg_temp.i('faz'), '2027-01-01 14:00:00+00') and not equipe_no_horario(pg_temp.i('pede'), '2027-01-01 14:00:00+00');
update equipe_fones set de = null, ate = null where colaborador_id = pg_temp.i('faz');
insert into r select 'k8 todos os dias sem horas: das 8h às 19h', equipe_no_horario(pg_temp.i('faz'), '2027-01-17 11:00:00+00') and not equipe_no_horario(pg_temp.i('faz'), '2027-01-17 22:00:00+00');
update equipe_fones set de = '10:00', ate = '16:00', todo_dia = false where colaborador_id = pg_temp.i('faz');
insert into t values ('fx', pg_temp.tarefa(25, 'faz', 'pede', 'fatal', '2027-01-17'));
update equipe_avisos set criado_em = '2027-01-16 23:00:00+00' where enviado_em is null and descarte is null;
insert into r select 'k9 prazo fatal de amanhã não espera o horário', equipe_avisos_vez('2027-01-16 23:05:00+00') = 1;
do $$ begin
  update equipe_fones set de = '18:00', ate = '08:00' where colaborador_id = pg_temp.i('faz');
  insert into r values ('ka horário invertido é recusado', false);
exception when check_violation then insert into r values ('ka horário invertido é recusado', true); end $$;

-- quem vê o quê: o colega não vê o celular, a conversa nem o aviso do outro
grant all on r to authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000155602'; set role authenticated;
insert into r select 'i1 vê apenas o próprio celular', (select count(*) = 1 and bool_and(colaborador_id = '00000000-0000-0000-0000-000000155602') from equipe_fones);
insert into r select 'i2 não vê conversa da equipe', not exists (select 1 from zap_conversas where equipe);
insert into r select 'i3 vê apenas os próprios avisos', not exists (select 1 from equipe_avisos where para_id <> '00000000-0000-0000-0000-000000155602');
update equipe_fones set fone = '5500000000099' where colaborador_id = '00000000-0000-0000-0000-000000155601';
update equipe_fones set de = '05:00', ate = '06:00' where colaborador_id = '00000000-0000-0000-0000-000000155601';
update equipe_fones set ativo = false, de = '09:00', ate = '12:00' where colaborador_id = '00000000-0000-0000-0000-000000155602';
reset role; reset request.jwt.claim.sub;
insert into r select 'i4 não altera o do colega', (select fone = '5500000000060' and de is null from equipe_fones where colaborador_id = pg_temp.i('pede'));
insert into r select 'i5 desliga o próprio e escolhe o horário', (select not ativo and de = '09:00' from equipe_fones where colaborador_id = pg_temp.i('faz'));
insert into t values ('off', pg_temp.tarefa(11, 'faz', 'pede', 'lembrete', '2027-01-20'));
insert into r select 'i6 desligado não entra na fila', not exists (select 1 from equipe_avisos where tarefa_id = (select id from t where n = 'off'));
delete from equipe_fones where colaborador_id = pg_temp.i('faz');
insert into r select 'j1 sem celular, a conversa volta ao normal', (select not equipe and not automatica and not sem_ia from zap_conversas where chave = '00000061');
select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
