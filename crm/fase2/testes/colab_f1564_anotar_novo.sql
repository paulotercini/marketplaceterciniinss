-- F1564 · o novo Anotar com o To Do em uso: a data do To Do vira tarefa, e a data nova conclui apenas a que passou. Falha = "FALHOU".
-- ⚠ banco de teste só.
\set QUIET on
create or replace function auth.role() returns text language sql as 'select ''service_role''::text';
create temp table t_res(nome text, ok bool);
create temp table p(n text primary key, id uuid default gen_random_uuid());
insert into p(n) values ('adm'),('faz'),('cli'),('k1'),('k2'),('k3'),('k4'),('a1'),('a1r'),('a3'),('a3b');
create function pg_temp.i(x text) returns uuid language sql as $$ select id from p where n = x $$;
create function pg_temp.dia(n int) returns date language sql as $$ select (now() at time zone 'America/Sao_Paulo')::date + n $$;
create or replace function public.sou_ativo() returns boolean language sql stable as 'select true';
update colaboradores set papel = 'colaborador' where papel = 'admin';
insert into colaboradores (id, nome, inicial, papel, ativo) values (pg_temp.i('adm'), 'Adm Teste', 'X1', 'admin', true), (pg_temp.i('faz'), 'Flora Teste', 'X2', 'colaborador', true);
insert into clientes (id, nome) values (pg_temp.i('cli'), 'Cliente Teste');
insert into casos (id, cliente_id, titulo, fase, origem_lista, prazo, todo_prazo, todo_task_id) values
  (pg_temp.i('k1'), pg_temp.i('cli'), 'duas pessoas', 'inss', 'INSS', pg_temp.dia(5), pg_temp.dia(5), 'T1'),
  (pg_temp.i('k2'), pg_temp.i('cli'), 'lista da pessoa', 'outro', '☕ Flora', pg_temp.dia(7), pg_temp.dia(7), 'T2'),
  (pg_temp.i('k3'), pg_temp.i('cli'), 'a data nova', 'inss', 'INSS', pg_temp.dia(5), pg_temp.dia(5), 'T3'),
  (pg_temp.i('k4'), pg_temp.i('cli'), 'encerrado', 'encerrado', 'INSS', pg_temp.dia(5), pg_temp.dia(5), 'T4');
insert into atribuicoes (caso_id, colaborador_id) values (pg_temp.i('k1'), pg_temp.i('adm')), (pg_temp.i('k1'), pg_temp.i('faz'));
insert into andamentos (id, caso_id, autor_id, texto, origem, criado_em, responde_a) values
  (pg_temp.i('a1'), pg_temp.i('k1'), pg_temp.i('faz'), 'Aguardar a carta', 'app', now() - interval '3 days', null),
  (pg_temp.i('a1r'), pg_temp.i('k1'), pg_temp.i('adm'), 'Ainda não chegou', 'app', now() - interval '2 days', pg_temp.i('a1')),
  (pg_temp.i('a3'), pg_temp.i('k3'), pg_temp.i('adm'), 'Conferir', 'app', now(), null);
delete from mencoes; delete from equipe_avisos;

insert into t_res select 'a chave nasce ligada e só o administrador a altera', (select valor = '1' from config_app where chave = 'anotar_novo') and cfg_sensivel('anotar_novo') and cfg_sensivel('todo_transicao_ate');
insert into t_res select 'a data do To Do vira uma tarefa por pessoa', (select count(*) = 2 from todo_vira_tarefa(pg_temp.i('k1'), pg_temp.dia(5)));
insert into t_res select 'na raiz da conversa e sem aviso', (select bool_and(andamento_id = pg_temp.i('a1') and lembrar_em = pg_temp.dia(5) and todo_lembrar = lembrar_em and natureza = 'compromisso' and atribuido_por is null and caminho = 'virada_todo') from andamento_tarefas where caso_id = pg_temp.i('k1'))
  and not exists (select 1 from mencoes) and not exists (select 1 from equipe_avisos);
insert into t_res select 'a segunda chamada não repete', (select count(*) = 0 from todo_vira_tarefa(pg_temp.i('k1'), pg_temp.dia(5)));
-- a tarefa mudou de data, e o To Do recebeu outra: a primeira não se perde
update andamento_tarefas set lembrar_em = pg_temp.dia(12) where caso_id = pg_temp.i('k1');
update casos set prazo = pg_temp.dia(6), todo_prazo = pg_temp.dia(6) where id = pg_temp.i('k1');
insert into t_res select 'outra data do To Do vira outra tarefa', (select count(*) = 2 from todo_vira_tarefa(pg_temp.i('k1'), pg_temp.dia(6)));
insert into t_res select 'a primeira continua na data dela', (select count(*) = 2 from andamento_tarefas where caso_id = pg_temp.i('k1') and concluida_em is null and lembrar_em = pg_temp.dia(12));
insert into t_res select 'data que não é a do caso não cria nada', (select count(*) = 0 from todo_vira_tarefa(pg_temp.i('k2'), pg_temp.dia(30)));
insert into t_res select 'sem pessoa vai ao dono da lista, com nome', (select count(*) = 1 and bool_and(colaborador_id = pg_temp.i('faz') and oque = 'Verificar o caso') from todo_vira_tarefa(pg_temp.i('k2'), pg_temp.dia(7)));
update casos set prazo = pg_temp.dia(-1), ronda = jsonb_build_object('despacho', jsonb_build_object('prazo', pg_temp.dia(-1), 'todo', null)) where id = pg_temp.i('k2');
update casos set todo_prazo = pg_temp.dia(9) where id = pg_temp.i('k2');
insert into t_res select 'a data que o CRM já trocou e o To Do ainda não recebeu não conta', (select count(*) = 0 from todo_vira_tarefa(pg_temp.i('k2'), pg_temp.dia(9)));
update casos set prazo = null, ronda = jsonb_build_object('despacho', jsonb_build_object('prazo', null, 'concluido', true)) where id = pg_temp.i('k2');
insert into t_res select 'nem a que o CRM já concluiu', (select count(*) = 0 from todo_vira_tarefa(pg_temp.i('k2'), pg_temp.dia(9)));
update casos set prazo = pg_temp.dia(-1), ronda = jsonb_build_object('despacho', jsonb_build_object('prazo', pg_temp.dia(-1), 'todo', pg_temp.dia(-2))) where id = pg_temp.i('k2');
create or replace function public.sou_ativo() returns boolean language sql stable as 'select false';
insert into t_res select 'despacho já levado: a data própria do To Do vira tarefa, também pela ponte', (select count(*) = 1 from todo_vira_tarefa(pg_temp.i('k2'), pg_temp.dia(9)));
create or replace function auth.role() returns text language sql as 'select ''authenticated''::text';
insert into t_res select 'quem não é da equipe não cria nada', (select count(*) = 0 from todo_vira_tarefa(pg_temp.i('k3'), pg_temp.dia(5)));
create or replace function auth.role() returns text language sql as 'select ''service_role''::text';
create or replace function public.sou_ativo() returns boolean language sql stable as 'select true';
-- a tarefa nova já gravada, ainda fora do To Do: a data antiga fica com a anotação dela
insert into andamentos (id, caso_id, autor_id, texto, origem, criado_em) values
  (pg_temp.i('a3b'), pg_temp.i('k3'), pg_temp.i('adm'), 'Outra providência', 'app', now() + interval '1 minute');
insert into andamento_tarefas (andamento_id, caso_id, colaborador_id, lembrar_em, natureza) values (pg_temp.i('a3b'), pg_temp.i('k3'), pg_temp.i('adm'), pg_temp.dia(9), 'compromisso');
create temp table t_f1564 as select andamento_id from todo_vira_tarefa(pg_temp.i('k3'), pg_temp.dia(5));
delete from andamento_tarefas where caso_id = pg_temp.i('k3');
update andamentos set texto = '[PRAZO ' || to_char(pg_temp.dia(5), 'DD.MM.YYYY') || '] Contestar' where id = pg_temp.i('a3b');
insert into t_res select 'a data antiga fica com a anotação dela, e não com a da tarefa nova', (select count(*) = 1 and bool_and(andamento_id = pg_temp.i('a3')) from t_f1564);
insert into t_res select 'o prazo fatal apenas carimbado vira tarefa fatal, na anotação do carimbo', (select count(*) = 1 and bool_and(natureza = 'fatal' and andamento_id = pg_temp.i('a3b')) from todo_vira_tarefa(pg_temp.i('k3'), pg_temp.dia(5)));
insert into t_res select 'e não se repete', (select count(*) = 0 from todo_vira_tarefa(pg_temp.i('k3'), pg_temp.dia(5)));
delete from andamento_tarefas where caso_id = pg_temp.i('k3');
delete from andamentos where id = pg_temp.i('a3b');
insert into t_res select 'o encerrado não ganha tarefa', (select count(*) = 0 from todo_vira_tarefa(pg_temp.i('k4'), pg_temp.dia(5)));

-- a mudança da data: gatilho ligado à função, como em produção
drop trigger if exists caso_cumprimento_pelo_todo on public.casos;
create trigger caso_cumprimento_pelo_todo before update of todo_prazo on public.casos for each row execute function public.caso_cumprimento_pelo_todo();
create function pg_temp.monta() returns void language sql as $$
  delete from andamento_tarefas where caso_id = pg_temp.i('k3');
  update casos set prazo = pg_temp.dia(5) where id = pg_temp.i('k3');
  insert into andamento_tarefas (andamento_id, caso_id, colaborador_id, lembrar_em, natureza) values
    (pg_temp.i('a3'), pg_temp.i('k3'), pg_temp.i('adm'), pg_temp.dia(5), 'compromisso'), (null, pg_temp.i('k3'), pg_temp.i('adm'), pg_temp.dia(8), 'compromisso');
$$;
create function pg_temp.abertas() returns date[] language sql as $$ select array_agg(lembrar_em order by lembrar_em) from andamento_tarefas where caso_id = pg_temp.i('k3') and concluida_em is null $$;
select pg_temp.monta();
update casos set todo_prazo = pg_temp.dia(20) where id = pg_temp.i('k3');
insert into t_res select 'mudada no To Do: conclui a da data antiga e mantém a que vem antes da nova', pg_temp.abertas() = array[pg_temp.dia(8)];
update casos set todo_prazo = pg_temp.dia(5) where id = pg_temp.i('k3');
select pg_temp.monta();
update casos set prazo = pg_temp.dia(20) where id = pg_temp.i('k3');
update casos set todo_prazo = pg_temp.dia(20) where id = pg_temp.i('k3');
insert into t_res select 'mudada no CRM: a chegada ao To Do não conclui nada', pg_temp.abertas() = array[pg_temp.dia(5), pg_temp.dia(8)];
update casos set todo_prazo = pg_temp.dia(5) where id = pg_temp.i('k3');
select pg_temp.monta();
update config_app set valor = '0' where chave = 'anotar_novo';
update casos set todo_prazo = pg_temp.dia(20) where id = pg_temp.i('k3');
insert into t_res select 'com a chave desligada vale a regra anterior', pg_temp.abertas() is null;

select nome, case when ok then 'ok' else 'FALHOU' end as resultado from t_res;
