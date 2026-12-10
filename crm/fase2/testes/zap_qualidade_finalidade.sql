-- F1178 · o aviso mensal do plano de contribuições (zap_gerar_avisos_qualidade) diz para que serve o pagamento:
-- o marcador {finalidade} do modelo; no modelo antigo, sem o marcador, a frase da qualidade de segurado é trocada.
-- ⚠ Este arquivo APAGA conversas, planos e clientes: banco de teste só.
--   psql "postgres://…" -q -f crm/fase2/testes/zap_qualidade_finalidade.sql

\set QUIET on
delete from zap_mensagens; delete from zap_transferencias; delete from zap_conversas;
delete from qualidade_planos; delete from casos; delete from clientes;
update config_app set valor='nao' where chave='zap_bot_ligado';
update zap_avisos set ativo = true, revisar = false where chave = 'qualidade_pagamento';
create temp table r(k text, v boolean);

insert into clientes (id, nome, telefone) values
  ('f1178000-0000-0000-0000-000000000001','Cliente Teste Um','550000000001'),
  ('f1178000-0000-0000-0000-000000000002','Cliente Teste Dois','550000000002'),
  ('f1178000-0000-0000-0000-000000000003','Cliente Teste Tres','550000000003');
-- planos mensais desde janeiro de 2027, com aviso; cada um com uma finalidade
insert into qualidade_planos (id, cliente_id, modalidade, codigo, valor, pagar_ate, aviso_zap, finalidade) values
  ('f1178000-0000-0000-0000-0000000000a1','f1178000-0000-0000-0000-000000000001','mensal','1007',303.60,'2027-01-15',true,'aposentadoria'),
  ('f1178000-0000-0000-0000-0000000000a2','f1178000-0000-0000-0000-000000000002','mensal','1406',null,'2027-01-15',true,'qualidade'),
  ('f1178000-0000-0000-0000-0000000000a3','f1178000-0000-0000-0000-000000000003','mensal','1929',null,'2027-01-15',true,'carencia');
create temp view m as select aviso_ref, texto from zap_mensagens where aviso_chave like 'qualidade:%';

insert into r select 't1 o modelo traz o marcador {finalidade}',
  (select position('{finalidade}' in texto) > 0 from zap_avisos where chave = 'qualidade_pagamento');
insert into r select 't2 a descrição fala do plano de contribuições',
  (select descricao like 'Pagamento do plano de contribuições%' from zap_avisos where chave = 'qualidade_pagamento');
-- 01.02.2027 é segunda-feira, o primeiro dia útil do mês
insert into r select 't3 um aviso por plano no primeiro dia útil', zap_gerar_avisos_qualidade('2027-02-01') = 3;
insert into r select 't4 aposentadoria', (select texto like '%para alcançar a sua aposentadoria%' from m where aviso_ref = 'f1178000-0000-0000-0000-0000000000a1');
insert into r select 't5 qualidade de segurado', (select texto like '%para manter a sua qualidade de segurado%' from m where aviso_ref = 'f1178000-0000-0000-0000-0000000000a2');
insert into r select 't6 carência', (select texto like '%para completar a sua carência%' from m where aviso_ref = 'f1178000-0000-0000-0000-0000000000a3');
insert into r select 't7 nenhum marcador sobra no texto', (select count(*) = 0 from m where texto ~ '\{(finalidade|codigo|valor|nome|data)\}');
insert into r select 't8 o valor e a guia entram', (select texto like '%GPS 1007%' and texto like '%R$ 303,60%' from m where aviso_ref = 'f1178000-0000-0000-0000-0000000000a1');
insert into r select 't9 o mesmo pagamento não se repete', zap_gerar_avisos_qualidade('2027-02-01') = 0;
insert into r select 't10 fora do primeiro dia útil não dispara', zap_gerar_avisos_qualidade('2027-02-02') = 0;
-- o modelo antigo, mexido pelo escritório antes do marcador: a frase fixa é trocada pela finalidade
update zap_avisos set texto = replace(texto, '{finalidade}', 'para manter a sua qualidade de segurado') where chave = 'qualidade_pagamento';
insert into r select 't11 modelo antigo: um aviso por plano em março', zap_gerar_avisos_qualidade('2027-03-01') = 3;
insert into r select 't12 modelo antigo: a frase vira a da aposentadoria',
  (select texto like '%para alcançar a sua aposentadoria%' and texto not like '%qualidade de segurado%' from zap_mensagens where aviso_ref = 'f1178000-0000-0000-0000-0000000000a1' and aviso_chave = 'qualidade:2027-03');
-- o modelo sem a frase e sem o marcador sai como está
update zap_avisos set texto = 'Olá, {nome}! Pagamento da guia *{codigo}* até {data}.' where chave = 'qualidade_pagamento';
insert into r select 't13 modelo sem frase: um aviso por plano em abril', zap_gerar_avisos_qualidade('2027-04-01') = 3;
insert into r select 't14 modelo sem frase: sai como está', (select count(*) = 3
 from zap_mensagens where aviso_chave = 'qualidade:2027-04' and texto like 'Olá, Cliente! Pagamento da guia *GPS %');

\set QUIET on
update config_app set valor='sim' where chave='zap_bot_ligado';
\set QUIET off
select k, case when v then 'ok' else 'FALHOU' end as resultado
  from r order by (substring(k from '^t(\d+)'))::int;
select count(*) filter (where not v or v is null) as falhas from r;
