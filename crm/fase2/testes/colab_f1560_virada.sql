-- F1560 · a virada do To Do: nada antes da chave; depois, cada data vira tarefa, o fatal não muda, a segunda rodada não repete. Falha = "FALHOU".
-- ⚠ banco de teste só.
\set QUIET on
create or replace function auth.role() returns text language sql as 'select ''service_role''::text';
create temp table t_res(nome text, ok bool);
create temp table p(n text primary key, id uuid default gen_random_uuid());
insert into p(n) values ('adm'),('faz'),('marcos'),('fora'),('cli'),('k1'),('k2'),('k3'),('k4'),('k5'),('k6'),('k7'),('k8'),('k9'),('k10'),('k11'),('k12'),('k13'),('k14'),('k15'),('k16'),('a1'),('a1r');
create function pg_temp.i(x text) returns uuid language sql as $$ select id from p where n = x $$;
update colaboradores set papel = 'colaborador' where papel = 'admin';
insert into colaboradores (id, nome, inicial, papel, ativo) values (pg_temp.i('adm'), 'Adm Teste', 'X1', 'admin', true), (pg_temp.i('faz'), 'Flora Teste', 'X2', 'colaborador', true),
  (pg_temp.i('marcos'), 'Marcos Teste', 'X3', 'advogado', true), (pg_temp.i('fora'), 'Saiu Teste', 'X4', 'colaborador', false);
insert into clientes (id, nome) values (pg_temp.i('cli'), 'Cliente Teste');
create function pg_temp.dia(n int) returns date language sql as $$ select (now() at time zone 'America/Sao_Paulo')::date + n $$;
insert into casos (id, cliente_id, titulo, fase, origem_lista, prazo, todo_prazo, todo_task_id, ronda) values
  (pg_temp.i('k1'), pg_temp.i('cli'), 'duas pessoas', 'inss', 'INSS', pg_temp.dia(5), pg_temp.dia(5), 'T1', '{}'),
  (pg_temp.i('k2'), pg_temp.i('cli'), 'sem pessoa', 'inss', 'INSS', pg_temp.dia(6), pg_temp.dia(6), 'T2', '{}'),
  (pg_temp.i('k3'), pg_temp.i('cli'), 'lista da pessoa', 'outro', '☕ Flora', pg_temp.dia(7), pg_temp.dia(7), 'T3', '{}'),
  (pg_temp.i('k4'), pg_temp.i('cli'), 'fatal carimbado', 'judicial', 'Judicial', pg_temp.dia(8), pg_temp.dia(8), 'T4', '{}'),
  (pg_temp.i('k5'), pg_temp.i('cli'), 'fatal e data do To Do', 'judicial', 'Judicial', pg_temp.dia(8), pg_temp.dia(3), 'T5', '{}'),
  (pg_temp.i('k6'), pg_temp.i('cli'), 'já coberto', 'inss', 'INSS', pg_temp.dia(9), pg_temp.dia(9), 'T6', '{}'),
  (pg_temp.i('k7'), pg_temp.i('cli'), 'sem data', 'inss', 'INSS', null, null, 'T7', '{}'),
  (pg_temp.i('k8'), pg_temp.i('cli'), 'encerrado', 'encerrado', 'INSS', pg_temp.dia(5), pg_temp.dia(5), 'T8', '{}'),
  (pg_temp.i('k9'), pg_temp.i('cli'), 'lista avulsa', 'outro', 'Mercado', pg_temp.dia(5), pg_temp.dia(5), 'T9', '{}'),
  (pg_temp.i('k10'), pg_temp.i('cli'), 'duas datas', 'inss', 'INSS', pg_temp.dia(5), pg_temp.dia(2), 'T10', '{}'),
  (pg_temp.i('k12'), pg_temp.i('cli'), 'outra tarefa adiante', 'inss', 'INSS', pg_temp.dia(4), pg_temp.dia(4), 'T12', '{}'),
  (pg_temp.i('k13'), pg_temp.i('cli'), 'vencida no CRM', 'inss', 'INSS', pg_temp.dia(-3), pg_temp.dia(4), 'T13', '{}'),
  (pg_temp.i('k14'), pg_temp.i('cli'), 'prazo do CRM', 'judicial', '🗓 Tarefas com Prazo', pg_temp.dia(5), pg_temp.dia(2), 'T14', '{}'),
  (pg_temp.i('k15'), pg_temp.i('cli'), 'adiado no 🗓', 'judicial', '🗓 Tarefas com Prazo', pg_temp.dia(5), pg_temp.dia(2), 'T15', jsonb_build_object('despacho', jsonb_build_object('prazo', pg_temp.dia(5)))),
  (pg_temp.i('k16'), pg_temp.i('cli'), 'coberto pelo To Do', 'inss', 'INSS', pg_temp.dia(-2), pg_temp.dia(9), 'T16', '{}'),
  (pg_temp.i('k11'), pg_temp.i('cli'), 'concluído no CRM', 'inss', 'INSS', null, pg_temp.dia(5), 'T11', '{"despacho":{"concluido":true}}');
insert into atribuicoes (caso_id, colaborador_id) values (pg_temp.i('k1'), pg_temp.i('adm')), (pg_temp.i('k1'), pg_temp.i('faz')), (pg_temp.i('k1'), pg_temp.i('fora')),
  (pg_temp.i('k4'), pg_temp.i('adm')), (pg_temp.i('k5'), pg_temp.i('adm')), (pg_temp.i('k6'), pg_temp.i('faz')), (pg_temp.i('k7'), pg_temp.i('faz')), (pg_temp.i('k10'), pg_temp.i('adm'));
insert into andamentos (id, caso_id, autor_id, texto, origem, criado_em, responde_a) values
  (pg_temp.i('a1'), pg_temp.i('k1'), pg_temp.i('faz'), 'Aguardar a carta', 'app', now() - interval '3 days', null),
  (pg_temp.i('a1r'), pg_temp.i('k1'), pg_temp.i('adm'), 'Ainda não chegou', 'app', now() - interval '2 days', pg_temp.i('a1'));
insert into andamentos (caso_id, texto, origem, criado_em) values (pg_temp.i('k1'), 'Movimento do portal', 'pje', now()), (pg_temp.i('k2'), 'Anotado no To Do', 'todo', now()),
  (pg_temp.i('k4'), '[PRAZO ' || to_char(pg_temp.dia(8), 'DD.MM.YYYY') || '] Recorrer', 'app', now()), (pg_temp.i('k5'), 'Falar com o cliente', 'app', now()), (pg_temp.i('k6'), 'Combinado', 'app', now()), (pg_temp.i('k16'), 'Combinado', 'app', now()), (pg_temp.i('k12'), 'Outra tarefa', 'app', now());
insert into andamento_tarefas (andamento_id, caso_id, colaborador_id, lembrar_em, natureza) select id, caso_id, pg_temp.i('adm'), pg_temp.dia(8), 'fatal' from andamentos where caso_id = pg_temp.i('k5');
insert into andamento_tarefas (andamento_id, caso_id, colaborador_id, lembrar_em, natureza) select id, caso_id, pg_temp.i('faz'), pg_temp.dia(9), 'compromisso' from andamentos where caso_id in (pg_temp.i('k6'), pg_temp.i('k16'));
insert into andamento_tarefas (andamento_id, caso_id, colaborador_id, lembrar_em, natureza) select id, caso_id, pg_temp.i('faz'), pg_temp.dia(20), 'compromisso' from andamentos where caso_id = pg_temp.i('k12');
delete from mencoes; delete from equipe_avisos;
create temp view v as select t.*, k.titulo caso, k.prazo from andamento_tarefas t join casos k on k.id = t.caso_id where t.caminho = 'virada_todo';

-- antes da chave
update config_app set valor = pg_temp.dia(0)::text where chave = 'todo_transicao_ate';
select todo_virada() \gset
insert into t_res select 'no último dia nada muda', not exists (select 1 from v) and not exists (select 1 from todo_virada_copia) and (select prazo is not null from casos where id = pg_temp.i('k1'));
insert into t_res select 'antes da chave a mensagem do dia olha apenas o prazo do caso', not exists (select 1 from zap_iniciativa_dia(pg_temp.dia(0)));

-- depois da chave
update config_app set valor = pg_temp.dia(-1)::text where chave = 'todo_transicao_ate';
select todo_virada() \gset
insert into t_res select 'uma tarefa por pessoa ativa, na raiz da conversa', (select count(*) = 2 and bool_and(andamento_id = pg_temp.i('a1') and lembrar_em = pg_temp.dia(5) and todo_lembrar = lembrar_em and natureza = 'compromisso' and atribuido_por is null and oque is null and todo_task_id is null and prazo is null) from v where caso = 'duas pessoas');
insert into t_res select 'sem pessoa vai ao administrador', (select count(*) = 1 and bool_and(colaborador_id = pg_temp.i('adm')) from v where caso = 'sem pessoa');
insert into t_res select 'lista ☕ vai ao dono, sem anotação ganha nome', (select count(*) = 1 and bool_and(colaborador_id = pg_temp.i('faz') and andamento_id is null and oque = 'Verificar o caso') from v where caso = 'lista da pessoa');
insert into t_res select 'fatal carimbado não muda', (select prazo = pg_temp.dia(8) from casos where id = pg_temp.i('k4')) and not exists (select 1 from v where caso = 'fatal carimbado');
insert into t_res select 'fatal fica e a data do To Do vira tarefa', (select prazo = pg_temp.dia(8) from casos where id = pg_temp.i('k5')) and (select count(*) = 1 and bool_and(lembrar_em = pg_temp.dia(3)) from v where caso = 'fatal e data do To Do')
  and exists (select 1 from andamento_tarefas where caso_id = pg_temp.i('k5') and natureza = 'fatal' and concluida_em is null);
insert into t_res select 'já coberto não duplica e sai a data do caso', not exists (select 1 from v where caso = 'já coberto') and (select prazo is null from casos where id = pg_temp.i('k6'));
insert into t_res select 'sem data mantém a pessoa', exists (select 1 from atribuicoes where caso_id = pg_temp.i('k7')) and not exists (select 1 from v where caso = 'sem data');
insert into t_res select 'encerrado e concluído no CRM ficam de fora', not exists (select 1 from todo_virada_copia where caso_id in (pg_temp.i('k8'), pg_temp.i('k11')));
insert into t_res select 'a lista avulsa também vira tarefa', (select count(*) = 1 and bool_and(lembrar_em = pg_temp.dia(5)) from v where caso = 'lista avulsa');
insert into t_res select 'a tarefa de outro dia não esconde a data do To Do', (select count(*) = 1 and bool_and(lembrar_em = pg_temp.dia(4)) from v where caso = 'outra tarefa adiante');
insert into t_res select 'vencida no CRM e por vir no To Do: vale a por vir', (select count(*) = 1 and bool_and(lembrar_em = pg_temp.dia(4)) from v where caso = 'vencida no CRM');
insert into t_res select 'com duas datas por vir, vale a do CRM', (select count(*) = 1 and bool_and(lembrar_em = pg_temp.dia(5)) from v where caso = 'duas datas');
insert into t_res select 'a data própria do CRM na lista dos prazos continua fatal', (select prazo = pg_temp.dia(5) from casos where id = pg_temp.i('k14')) and (select count(*) = 1 and bool_and(lembrar_em = pg_temp.dia(2)) from v where caso = 'prazo do CRM');
insert into t_res select 'a volta à fila na lista dos prazos vira tarefa', (select count(*) = 1 and bool_and(lembrar_em = pg_temp.dia(5) and prazo is null) from v where caso = 'adiado no 🗓');
insert into t_res select 'coberto pela data do To Do', not exists (select 1 from v where caso = 'coberto pelo To Do') and (select prazo is null from casos where id = pg_temp.i('k16'));
insert into t_res select 'a pessoa e a tarefa do To Do continuam no caso', (select todo_task_id = 'T1' and todo_prazo = pg_temp.dia(5) from casos where id = pg_temp.i('k1')) and (select count(*) = 3 from atribuicoes where caso_id = pg_temp.i('k1'));
insert into t_res select 'nenhuma menção nem aviso', not exists (select 1 from mencoes) and not exists (select 1 from equipe_avisos);
insert into t_res select 'a mensagem do dia passa a olhar a tarefa', exists (select 1 from zap_iniciativa_dia(pg_temp.dia(5)) where id = pg_temp.i('k1'));

-- de novo: nada se repete, nem a tarefa já concluída volta
update andamento_tarefas set concluida_em = now() where caso_id = pg_temp.i('k2');
create temp table antes as select count(*) + 1 n from andamento_tarefas;   -- a linha da pessoa nova, criada adiante
select todo_virada() \gset
insert into t_res select 'segunda rodada não repete', (select n from antes) = (select count(*) + 1 from andamento_tarefas) and (select concluida_em is not null from v where caso = 'sem pessoa');

-- desfazer, pelos comandos do cabeçalho da migração
update andamento_tarefas set lembrar_em = pg_temp.dia(11) where id in (select id from v where caso = 'duas datas');
update andamento_tarefas set lembrar_em = pg_temp.dia(12) where caso_id = pg_temp.i('k16');
update andamento_tarefas set concluida_em = now() where caso_id = pg_temp.i('k9');
-- passada a outra pessoa: linha nova, e a primeira concluída
insert into andamento_tarefas (caso_id, colaborador_id, lembrar_em, natureza, caminho, oque) values (pg_temp.i('k13'), pg_temp.i('marcos'), pg_temp.dia(4), 'compromisso', 'virada_todo', 'Verificar o caso');
update andamento_tarefas set concluida_em = now() where caso_id = pg_temp.i('k13') and colaborador_id <> pg_temp.i('marcos');
delete from equipe_avisos;
update andamento_tarefas set oque = 'Pedir a carta' where id in (select id from v where caso = 'lista da pessoa');
update casos k set prazo = x.dia from todo_virada_copia c cross join lateral (select coalesce(min(t.lembrar_em) filter (where t.id = any(c.tarefas || c.cobertas)), min(t.lembrar_em)) dia
  from andamento_tarefas t where t.caso_id = c.caso_id and t.concluida_em is null and t.natureza <> 'fatal') x
  where c.caso_id = k.id and c.situacao in ('convertido', 'coberto') and x.dia is not null and k.prazo is null and k.fase <> 'encerrado';
update casos k set ronda = jsonb_set(coalesce(k.ronda, '{}'), '{despacho}', jsonb_build_object('em', now(), 'prazo', null, 'concluido', true)) from todo_virada_copia c
  where c.caso_id = k.id and c.desfeito_em is null and c.situacao in ('convertido', 'coberto') and k.prazo is null and k.fase <> 'encerrado'
  and not exists (select 1 from andamento_tarefas t where t.caso_id = k.id and t.concluida_em is null);
update todo_virada_copia set desfeito_em = now() where desfeito_em is null;
update andamento_tarefas t set concluida_em = now() from todo_virada_copia c where t.concluida_em is null and (t.id = any(c.tarefas) or (t.caso_id = c.caso_id and t.caminho = 'virada_todo'));
insert into t_res select 'desfazer devolve a data e encerra a tarefa', (select prazo = pg_temp.dia(5) from casos where id = pg_temp.i('k1')) and not exists (select 1 from v where concluida_em is null);
insert into t_res select 'desfazer respeita a data nova e o que já foi concluído', (select prazo = pg_temp.dia(11) from casos where id = pg_temp.i('k10')) and (select prazo is null from casos where id = pg_temp.i('k2'))
  and (select prazo = pg_temp.dia(9) from casos where id = pg_temp.i('k6')) and (select prazo = pg_temp.dia(12) from casos where id = pg_temp.i('k16'));

insert into t_res select 'desfazer marca como concluído no CRM apenas o que a equipe concluiu', (select ronda->'despacho'->>'concluido' = 'true' from casos where id = pg_temp.i('k2')) and (select count(*) = 2 from casos where ronda->'despacho'->>'concluido' = 'true' and id in (select caso_id from todo_virada_copia));
insert into t_res select 'desfazer devolve a data que passou a outra pessoa e encerra a cópia', (select prazo = pg_temp.dia(4) and coalesce(ronda->'despacho'->>'concluido', '') <> 'true' from casos where id = pg_temp.i('k13')) and not exists (select 1 from v where caso = 'vencida no CRM' and concluida_em is null);

-- a chave vence de novo: as mesmas tarefas reabrem, com a data de agora; a que a equipe concluiu não volta, salvo com data nova, ainda que no mesmo dia
update casos set prazo = pg_temp.dia(5), ronda = '{}' where id = pg_temp.i('k9');
update casos set prazo = pg_temp.dia(13), todo_prazo = pg_temp.dia(13) where id = pg_temp.i('k3');
select todo_virada() \gset
insert into t_res select 'virada depois de desfeita reabre as mesmas tarefas', (select n from antes) = (select count(*) from andamento_tarefas)
  and (select count(*) = 2 and bool_and(concluida_em is null and lembrar_em = pg_temp.dia(5) and andamento_id = pg_temp.i('a1') and prazo is null) from v where caso = 'duas pessoas')
  and (select concluida_em is null and lembrar_em = pg_temp.dia(11) from v where caso = 'duas datas') and (select concluida_em is null and lembrar_em = pg_temp.dia(13) and todo_lembrar = lembrar_em and oque = 'Pedir a carta' from v where caso = 'lista da pessoa');
insert into t_res select 'e não reabre a que a equipe concluiu', (select concluida_em is not null from v where caso = 'sem pessoa') and not exists (select 1 from todo_virada_copia where desfeito_em is not null and caso_id <> pg_temp.i('k2')) and not exists (select 1 from equipe_avisos);

insert into t_res select 'nenhum caso refeito fica sem tarefa aberta', (select count(*) = 1 and bool_and(concluida_em is null and lembrar_em = pg_temp.dia(5)) from v where caso = 'lista avulsa')
  and not exists (select 1 from todo_virada_copia c where c.desfeito_em is null and c.situacao <> 'fatal' and not exists (select 1 from andamento_tarefas t where t.caso_id = c.caso_id and t.concluida_em is null));
insert into t_res select 'colaborador não lê a cópia nem roda a virada', not has_table_privilege('authenticated', 'todo_virada_copia', 'select') and not has_function_privilege('authenticated', 'todo_virada()', 'execute')
  and not has_function_privilege('anon', 'todo_virada()', 'execute') and not has_function_privilege('authenticated', 'zap_iniciativa_dia(date)', 'execute');
insert into t_res select 'Saúde cobra a sincronização apenas na transição', pg_get_functiondef('saude_integracoes()'::regprocedure) ~ 'if v_trans then\s+-- To Do: sincroniza';
\t on
select case when ok then 'PASSOU ' else 'FALHOU ' end || nome from t_res order by ok;
