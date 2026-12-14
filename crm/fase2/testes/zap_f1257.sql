-- F1257 · pergunta pronta (zap_conversas.aguarda_indicar), limpeza pela resposta da equipe, origem 'indicar'
-- e o fato com validade fora da leitura da IA quando vence.
-- ⚠ Este arquivo APAGA conversas: banco de teste só.
\set QUIET on
delete from zap_mensagens; delete from zap_conversas;
create temp table r1257(k text, v boolean);
create temp table v1257(cli uuid, caso uuid, conv uuid, msg uuid, colab uuid);
with cl as (insert into clientes (nome) values ('Cliente Teste') returning id),
     k as (insert into casos (cliente_id, titulo, beneficio) select id, 'Aposentadoria', 'Aposentadoria por idade' from cl returning id, cliente_id),
     c as (insert into zap_conversas (telefone, nome_perfil, cliente_id) select '5500000000057', 'Cliente Teste', cliente_id from k returning id)
insert into v1257 (cli, caso, conv) select k.cliente_id, k.id, c.id from k, c;
update v1257 set colab = (select id from colaboradores limit 1);
with m as (insert into zap_mensagens (conversa_id, direcao, tipo, texto, status)
           select conv, 'entrada', 'texto', 'quando é a perícia?', 'entregue' from v1257 returning id)
update v1257 set msg = (select id from m);

insert into r1257 select 'a1 sem plantao:equipe não grava', not zap_aguarda_indicar((select msg from v1257), '{"tipo":"data_ato","pergunta":"Qual a data?"}');
update zap_mensagens set bot_ia = 'plantao:equipe' where id = (select msg from v1257);
insert into r1257 select 'a2 com plantao:equipe grava', zap_aguarda_indicar((select msg from v1257),
  '{"tipo":"data_ato","pergunta":"Qual a data, a hora e o local da perícia?","caso":"","assunto":"data da perícia"}');
insert into r1257 select 'a3 grava tipo, pergunta, caso único e mensagem',
  (select aguarda_indicar->>'tipo' = 'data_ato' and aguarda_indicar->>'pergunta' like 'Qual a data%'
          and (aguarda_indicar->>'caso_id')::uuid = (select caso from v1257) and (aguarda_indicar->>'msg_id')::uuid = (select msg from v1257)
     from zap_conversas where id = (select conv from v1257));
select zap_aguarda_indicar((select msg from v1257), '{"tipo":"xyz","pergunta":"","assunto":"quer saber do processo"}') \gset
insert into r1257 select 'a4 tipo desconhecido vira outro e sem pergunta usa o assunto',
  (select aguarda_indicar->>'tipo' = 'outro' and aguarda_indicar->>'pergunta' = 'quer saber do processo' from zap_conversas where id = (select conv from v1257));
insert into zap_mensagens (conversa_id, direcao, tipo, texto, status, por_bot) select conv, 'saida', 'texto', 'Mensagem do robô', 'fila', true from v1257;
insert into r1257 select 'a5 saída sem autor (robô) não limpa', (select aguarda_indicar is not null from zap_conversas where id = (select conv from v1257));
insert into zap_mensagens (conversa_id, direcao, tipo, texto, status, por_bot, autor_id) select conv, 'saida', 'texto', 'Mensagem da assistente', 'fila', true, colab from v1257;
insert into r1257 select 'a6 saída com autor limpa', (select aguarda_indicar is null from zap_conversas where id = (select conv from v1257));
insert into r1257 select 'a7 depois da resposta da equipe não grava de novo', not zap_aguarda_indicar((select msg from v1257), '{"tipo":"outro","pergunta":"x"}');
-- o plantão grava o bot_ia e sai cedo quando chegou mensagem nova: a pergunta não fica velha; a resposta do plantão limpa
create temp table m1257 as select null::uuid m2, null::uuid m3;
with m as (insert into zap_mensagens (conversa_id, direcao, tipo, texto, status, bot_ia)
           select conv, 'entrada', 'texto', 'e a perícia?', 'entregue', 'plantao:equipe' from v1257 returning id)
update m1257 set m2 = (select id from m);
with m as (insert into zap_mensagens (conversa_id, direcao, tipo, texto, status, bot_ia)
           select conv, 'entrada', 'texto', 'alô?', 'entregue', 'plantao:equipe' from v1257 returning id)
update m1257 set m3 = (select id from m);
insert into r1257 select 'a8 mensagem nova depois: não grava', not zap_aguarda_indicar((select m2 from m1257), '{"tipo":"outro","pergunta":"Pergunta velha"}');
insert into r1257 select 'a9 a última mensagem grava', zap_aguarda_indicar((select m3 from m1257), '{"tipo":"outro","pergunta":"Pergunta nova"}');
insert into zap_mensagens (conversa_id, direcao, tipo, texto, status, por_bot, bot_ia) select conv, 'saida', 'texto', 'Resposta do plantão', 'fila', true, 'plantao:resposta' from v1257;
insert into r1257 select 'a10 a resposta do plantão (sem autor) limpa', (select aguarda_indicar is null from zap_conversas where id = (select conv from v1257));

-- origens: 'indicar' entra, as antigas continuam
insert into andamentos (caso_id, texto, origem, validade, vale_ate) select caso, 'Informado ao cliente: perícia em 12/01/2020', 'indicar', 'data', now() - interval '1 day' from v1257;
insert into andamentos (caso_id, texto, origem, validade, vale_ate) select caso, 'Informado ao cliente: documento pedido: CNIS', 'indicar', '30d', now() + interval '30 days' from v1257;
insert into andamentos (caso_id, texto, origem, validade, criado_em) select caso, 'Informado ao cliente: situação: em análise', 'indicar', 'situacao', now() - interval '2 days' from v1257;
insert into andamentos (caso_id, texto, origem) select caso, 'Retorno ao cliente', 'zap_promessa' from v1257;
insert into r1257 select 'b1 o check aceita indicar, zap_promessa e as antigas', (select count(*) = 4 from andamentos where caso_id = (select caso from v1257));
do $$ begin
  insert into andamentos (caso_id, texto, origem, validade) select caso, 'x', 'indicar', 'sempre' from v1257;
  insert into r1257 values ('b2 validade fora da lista é recusada', false);
exception when check_violation then insert into r1257 values ('b2 validade fora da lista é recusada', true); end $$;
create temp table f1257 as select zap_fatos_conversa((select conv from v1257))::text t;
insert into r1257 select 'b3 fato vencido sai da leitura da IA', (select t not like '%12/01/2020%' from f1257);
insert into r1257 select 'b4 fato de 30 dias e situação ficam', (select t like '%CNIS%' and t like '%em análise%' from f1257);
insert into andamentos (caso_id, texto, origem) select caso, 'Benefício em análise pelo servidor', 'pat' from v1257;
insert into r1257 select 'b5 situação sai quando chega andamento de portal mais novo',
  (select zap_fatos_conversa((select conv from v1257))::text not like '%situação: em análise%');
insert into r1257 select 'b5b a releitura de um momento passado vê a situação que valia então',
  (select zap_fatos_conversa((select conv from v1257), now() - interval '1 day')::text like '%situação: em análise%');
insert into r1257 select 'b6 o fato do Indicar é ANOTAÇÃO na partição das anotações',
  position('''indicar''' in pg_get_functiondef('zap_fatos_conversa(uuid,timestamptz)'::regprocedure)) > 0;
insert into r1257 select 'c1 a nota do plantão diz que não respondeu quando nada saiu',
  position('aguarda Indicar' in pg_get_functiondef('zap_plantao_aplicar(uuid,text,text,text,boolean,text,text,text)'::regprocedure)) > 0;
insert into r1257 select 'c2 as três chaves nascem nos padrões',
  (select count(*) = 3 from config_app where (chave, valor) in (('zap_ia_pergunta_pronta','nao'), ('zap_indicar_conferencia','nao'), ('zap_fato_aprendido','nao')));
select k, case when v then 'ok' else 'FALHOU' end as resultado from r1257 order by k;
