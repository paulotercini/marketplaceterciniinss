-- F1606 · lista de contato: nada sai sem aprovação e sem a chave; a resposta marca a ficha; lembrete e ligação no prazo.
-- ⚠ Este arquivo APAGA conversas: banco de teste só.
\set QUIET on
delete from zap_mensagens; delete from zap_conversas; delete from contato_pendencias;
create temp table r(k text, v boolean);
grant all on r to authenticated;
insert into auth.users(id) values ('f1606000-0000-0000-0000-0000000000a1'), ('f1606000-0000-0000-0000-0000000000a2') on conflict do nothing;
insert into colaboradores (id, auth_id, inicial, nome, papel, ativo) values
  ('f1606000-0000-0000-0000-0000000000b1', 'f1606000-0000-0000-0000-0000000000a1', 'Y', 'Admin Teste', 'admin', true),
  ('f1606000-0000-0000-0000-0000000000b2', 'f1606000-0000-0000-0000-0000000000a2', 'Z', 'Colega Teste', 'colaborador', true);
insert into clientes (id, nome, telefone) values ('f1606000-0000-0000-0000-0000000000c1', 'Cliente Teste', '5500000000001'), ('f1606000-0000-0000-0000-0000000000c2', 'Cliente Teste Dois', null);
insert into casos (id, cliente_id, titulo, beneficio, fase, prazo) values
  ('f1606000-0000-0000-0000-0000000000d1', 'f1606000-0000-0000-0000-0000000000c1', 'Caso Teste', 'Aposentadoria', 'escritorio', '2027-01-12'),
  ('f1606000-0000-0000-0000-0000000000d2', 'f1606000-0000-0000-0000-0000000000c2', 'Caso Teste Dois', 'BPC', 'escritorio', '2027-01-12');
insert into contato_pendencias (id, dia, cliente_id, caso_id, tratamento, para_nome, para_fone, mensagem, ficha) values
  ('f1606000-0000-0000-0000-0000000000e1', '2027-01-12', 'f1606000-0000-0000-0000-0000000000c1', 'f1606000-0000-0000-0000-0000000000d1', 'contatar_cliente', 'Cliente', '5500000000001', 'Bom dia, Cliente. Falta o relatório médico.', '{"situacao":"x","duvida_paulo":"segredo"}');
insert into contato_pendencias (id, dia, cliente_id, caso_id, tratamento, para_fone, junto_de) values
  ('f1606000-0000-0000-0000-0000000000e2', '2027-01-12', 'f1606000-0000-0000-0000-0000000000c2', 'f1606000-0000-0000-0000-0000000000d2', 'contatar_cliente', '5500000000001', 'f1606000-0000-0000-0000-0000000000e1');
insert into r select 'a1 a chave nasce desligada', contato_vez('2027-01-12 10:00-03') = 'desligada';
insert into r select 'a2 a iniciativa das 5h pula quem está na lista', not exists (select 1 from zap_iniciativa_dia('2027-01-12') where cliente_id::text like 'f1606000%');
set request.jwt.claim.sub = 'f1606000-0000-0000-0000-0000000000a2'; set role authenticated;
do $$ begin perform contato_decidir(array['f1606000-0000-0000-0000-0000000000e1']::uuid[], 'aprovada'); insert into r values ('a3 colaborador não aprova', false);
exception when others then insert into r values ('a3 colaborador não aprova', true); end $$;
do $$ begin perform contato_envio(true); insert into r values ('a4 colaborador não liga o envio', false);
exception when others then insert into r values ('a4 colaborador não liga o envio', true); end $$;
do $$ begin update contato_pendencias set estado = 'aprovada'; insert into r values ('a5 estado não se grava direto', false);
exception when others then insert into r values ('a5 estado não se grava direto', true); end $$;
reset role; set request.jwt.claim.sub = 'f1606000-0000-0000-0000-0000000000a1'; set role authenticated;
insert into r select 'a6 o administrador liga e aprova (a ficha junta não conta)', contato_envio(true) and contato_decidir(array['f1606000-0000-0000-0000-0000000000e1','f1606000-0000-0000-0000-0000000000e2']::uuid[], 'aprovada') = 1;
reset role; set request.jwt.claim.sub = 'f1606000-0000-0000-0000-0000000000a2'; set role authenticated;
update contato_pendencias set mensagem = 'Bom dia, Cliente. Texto trocado.' where id = 'f1606000-0000-0000-0000-0000000000e1';
reset role;
insert into r select 'a7 texto alterado por colaborador volta à conferência', estado = 'preparada' from contato_pendencias where id = 'f1606000-0000-0000-0000-0000000000e1';
set request.jwt.claim.sub = 'f1606000-0000-0000-0000-0000000000a1'; set role authenticated;
select contato_decidir(array['f1606000-0000-0000-0000-0000000000e1']::uuid[], 'aprovada') \g /dev/null
reset role; set request.jwt.claim.sub = '';
insert into r select 'b1 antes do dia não sai', contato_vez('2027-01-11 10:00-03') = 'nada';
insert into r select 'b2 fora do horário não sai', contato_vez('2027-01-12 18:00-03') = 'fora do horário';
insert into r select 'b3 no dia sai', contato_vez('2027-01-12 10:00-03') = 'enviada';
insert into r select 'b4 uma mensagem para as duas fichas', count(*) = 1 from zap_mensagens where bot_ia = 'contato:lista' and direcao = 'saida' and status = 'fila';
insert into r select 'b5 as duas fichas ficam enviadas', count(*) = 2 from contato_pendencias where estado = 'enviada' and conversa_id is not null;
insert into r select 'b6 a conversa passa à IA', plantao->>'modo' = 'conversa' and not bot_ativo from zap_conversas;
insert into r select 'b7 fica no histórico dos dois casos', count(*) = 2 from andamentos where origem = 'whatsapp' and caso_id::text like 'f1606000%';
insert into r select 'b8 não sai de novo', contato_vez('2027-01-12 10:05-03') = 'nada';
insert into r select 'b9 o contexto traz as duas fichas sem a parte interna', jsonb_array_length(contato_contexto(id)) = 2 and contato_contexto(id)::text not like '%segredo%' from zap_conversas;
update zap_mensagens set criado_em = '2027-01-12 10:00-03';
insert into r select 'c1 dois dias úteis: sem lembrete', contato_vez('2027-01-14 10:00-03') = 'nada';
insert into r select 'c2 três dias úteis: lembrete', contato_vez('2027-01-15 10:00-03') = 'lembrada';
insert into r select 'c3 só um lembrete', contato_vez('2027-01-18 10:00-03') = 'nada';
insert into r select 'c4 cinco dias úteis depois: ligar', contato_vez('2027-01-22 10:00-03') = 'ligar';
insert into r select 'c5 a ligação vira tarefa do advogado', count(*) = 1 from andamento_tarefas where caso_id::text like 'f1606000%';
insert into zap_mensagens (conversa_id, direcao, texto) select id, 'entrada', 'vou levar amanhã' from zap_conversas;
insert into r select 'd1 a resposta marca as fichas', count(*) = 2 from contato_pendencias where estado = 'respondida';
select contato_retorno(id, 'levará o relatório') from zap_conversas \g /dev/null
insert into r select 'd2 o retorno fica na ficha', bool_and(retorno like '%levará o relatório') from contato_pendencias;
select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
select 'FALHOU: faltam linhas' where (select count(*) from r) <> 23;
