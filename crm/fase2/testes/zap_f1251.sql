-- F1251 · a conversa que a IA conduz sozinha e termina em cortesia sai de "Com a IA" (fica encerrada).
-- ⚠ Este arquivo APAGA conversas: banco de teste só.
\set QUIET on
delete from zap_mensagens; delete from zap_conversas;
create temp table r1251(k text, v boolean);
create temp table v1251(id uuid);
with n as (insert into zap_conversas (telefone, nome_perfil) values ('5500000000001', 'Cliente Teste') returning id) insert into v1251 select id from n;
update zap_conversas set plantao = '{"n":1,"modo":"conversa"}' where id = (select id from v1251);
update zap_conversas set atendente_id = (select id from colaboradores limit 1) where id = (select id from v1251);
insert into r1251 select 'a1 com atendente não encerra', not zap_ia_encerrar_cortesia((select id from v1251), 'agradecimento');
update zap_conversas set atendente_id = null where id = (select id from v1251);
insert into zap_retornos (conversa_id, quando) values ((select id from v1251), now() + interval '1 day');
insert into r1251 select 'a2 com retorno marcado não encerra', not zap_ia_encerrar_cortesia((select id from v1251), 'agradecimento');
delete from zap_retornos where conversa_id = (select id from v1251);
insert into r1251 select 'a3 conduzida pela IA, sem pendência: encerra', zap_ia_encerrar_cortesia((select id from v1251), 'agradecimento');
insert into r1251 select 'a4 fica resolvida, com a nota', (select status = 'resolvida' from zap_conversas where id = (select id from v1251))
  and exists (select 1 from zap_mensagens where conversa_id = (select id from v1251) and texto like 'Encerrada pela IA: agradecimento%');
insert into r1251 select 'a5 já encerrada não repete', not zap_ia_encerrar_cortesia((select id from v1251), 'agradecimento');
insert into zap_mensagens (conversa_id, direcao, tipo, texto, status) values ((select id from v1251), 'entrada', 'texto', 'oi de novo', 'entregue');
insert into r1251 select 'a6 nova mensagem do cliente reabre', (select status <> 'resolvida' from zap_conversas where id = (select id from v1251));
select k, case when v then 'ok' else 'FALHOU' end as resultado from r1251 order by k;
