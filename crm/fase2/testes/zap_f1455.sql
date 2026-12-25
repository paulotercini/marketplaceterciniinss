-- Regressão da F1455: a felicitação segue para a IA 3 minutos depois, em qualquer conversa; com pedido junto, vale o prazo geral.
-- ⚠ banco de teste só.
\set QUIET on
create temp table r(k text, v boolean);
create temp table c(k text, id uuid, m uuid);
insert into config_app(chave, valor) values ('zap_ia_plantao', 'sim'), ('zap_bot_ligado', 'nao'), ('zap_plantao_min', '20'), ('zap_plantao_fora_min', '20')
  on conflict (chave) do update set valor = excluded.valor;
insert into colaboradores (nome, inicial, ativo, zap_ia_assumidas) values ('Colaborador F1455', 'Z8', true, true);
insert into c(k, id) select 'so', zap_abrir('5500000000095', 'Cliente Teste');
insert into c(k, id) select 'pedido', zap_abrir('5500000000096', 'Cliente Teste');
insert into c(k, id) select 'antes', zap_abrir('5500000000097', 'Cliente Teste');
select set_config('zap.via_funcao', '1', false) \g /dev/null
update zap_conversas set atendente_id = (select id from colaboradores where nome = 'Colaborador F1455'), plantao = '{"modo":"conversa"}' where id = (select id from c where k = 'so');
insert into zap_mensagens (conversa_id, direcao, texto) values ((select id from c where k = 'antes'), 'entrada', 'Quando sai a perícia?');
insert into zap_mensagens (conversa_id, direcao, texto) select id, 'entrada',
  case k when 'pedido' then 'Feliz Natal! Quando sai a perícia?' else 'Feliz Natal, doutor!' end from c;
update c set m = (select x.id from zap_mensagens x where x.conversa_id = c.id order by seq desc limit 1);
insert into r select 'a1 só felicitação', zap_so_felicitacao((select m from c where k = 'so'));
insert into r select 'a2 com pergunta não é', not zap_so_felicitacao((select m from c where k = 'pedido'));
insert into r select 'a3 pergunta na mensagem anterior não é', not zap_so_felicitacao((select m from c where k = 'antes'));
insert into r select 'b1 na conversa com a IA também espera', bot_ia = 'plantao:espera' from zap_mensagens where id = (select m from c where k = 'so');
select zap_plantao_vencidas() \g /dev/null
insert into r select 'b2 antes de 3 minutos não vai', bot_ia = 'plantao:espera' from zap_mensagens where id = (select m from c where k = 'so');
update zap_mensagens set criado_em = now() - interval '4 minutes' where id in (select m from c);
select zap_plantao_vencidas() \g /dev/null
insert into r select 'b3 depois de 3 minutos vai à IA', bot_ia = 'plantao:pedida' from zap_mensagens where id = (select m from c where k = 'so');
insert into r select 'b4 com pergunta segue o prazo geral', bot_ia = 'plantao:espera' from zap_mensagens where id = (select m from c where k = 'pedido');
-- F1467 · felicitação que abre a conversa
insert into c(k, id) select 'abre', zap_abrir('5500000000098', 'Cliente Teste');
insert into c(k, id) select 'abre pedido', zap_abrir('5500000000099', 'Cliente Teste');
insert into zap_mensagens (conversa_id, direcao, texto) select id, 'entrada',
  case k when 'abre' then 'Feliz Natal, doutor!' else 'Quando sai a perícia?' end from c where k like 'abre%';
update c set m = (select x.id from zap_mensagens x where x.conversa_id = c.id order by seq desc limit 1) where k like 'abre%';
select zap_smb_para_ia(id, m, 'Atendimento', 'Teste') from c where k like 'abre%' \g /dev/null
insert into r select 'c1 felicitação que abre a conversa espera', bot_ia = 'plantao:espera' from zap_mensagens where id = (select m from c where k = 'abre');
insert into r select 'c2 pedido que abre a conversa vai na hora', bot_ia = 'plantao:pedida' from zap_mensagens where id = (select m from c where k = 'abre pedido');
select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
