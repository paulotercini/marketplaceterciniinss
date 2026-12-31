-- F1610 · envio automático: a conversa que a IA atribuiu segue com ela até uma pessoa entrar; ficha do contato; notícia; comando da gerência.
-- ⚠ Este arquivo APAGA conversas: banco de teste só.
\set QUIET on
delete from zap_mensagens; delete from zap_conversas; delete from contato_pendencias;
-- os telefones de teste (5500000000NN) não têm DDD: aqui compara pelos dígitos
create or replace function fone_ddd8(p text) returns text language sql immutable as $$ select nullif(right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 8), '') $$;
create temp table r(k text, v boolean);
grant all on r to authenticated;
insert into auth.users(id) values ('f1610000-0000-0000-0000-0000000000a1'), ('f1610000-0000-0000-0000-0000000000a2'), ('f1610000-0000-0000-0000-0000000000a3') on conflict do nothing;
insert into colaboradores (id, auth_id, inicial, nome, papel, ativo, cargo, assinatura_zap) values
  ('f1610000-0000-0000-0000-0000000000b1', 'f1610000-0000-0000-0000-0000000000a1', 'Y', 'Advogado Teste', 'admin', true, 'advogado', 'Dr. Teste'),
  ('f1610000-0000-0000-0000-0000000000b2', 'f1610000-0000-0000-0000-0000000000a2', 'Z', 'Advogada Teste', 'colaborador', true, 'advogado', 'Dra. Teste'),
  ('f1610000-0000-0000-0000-0000000000b3', 'f1610000-0000-0000-0000-0000000000a3', 'W', 'Assistente Teste', 'assistente_ia', true, null, null);
insert into clientes (id, nome, telefone, telefones) values ('f1610000-0000-0000-0000-0000000000c1', 'Cliente Teste', '5500000000001',
  '[{"numero":"5500000000002","zap":true,"obs":"filha"},{"numero":"5500000000003","zap":true,"obs":"anterior"}]');
insert into casos (id, cliente_id, titulo, beneficio, fase) values ('f1610000-0000-0000-0000-0000000000d1', 'f1610000-0000-0000-0000-0000000000c1', 'Caso Teste', 'BPC', 'escritorio');
insert into eventos (caso_id, tipo, data_hora, local, status) values
  ('f1610000-0000-0000-0000-0000000000d1', 'Perícia médica', ((now() at time zone 'America/Sao_Paulo')::date + 5 + time '09:30') at time zone 'America/Sao_Paulo', 'Agência Teste', 'agendada'),
  ('f1610000-0000-0000-0000-0000000000d1', 'Audiência', ((now() at time zone 'America/Sao_Paulo')::date - 5 + time '09:30') at time zone 'America/Sao_Paulo', 'Fórum Teste', 'agendada');
insert into zap_conversas (id, telefone, cliente_id, bot_ativo, plantao) values
  ('f1610000-0000-0000-0000-0000000000e1', '5500000000001', 'f1610000-0000-0000-0000-0000000000c1', false, '{}'),
  ('f1610000-0000-0000-0000-0000000000e2', '5500000000002', 'f1610000-0000-0000-0000-0000000000c1', false, '{}'),
  ('f1610000-0000-0000-0000-0000000000e3', '5500000000003', 'f1610000-0000-0000-0000-0000000000c1', false, '{}');
create function pg_temp.fala(p_texto text, p_acao text, p_resp text, p_adv text, p_assunto text) returns void language plpgsql as $$
declare v uuid;
begin
  insert into zap_mensagens (conversa_id, direcao, texto, criado_em) values ('f1610000-0000-0000-0000-0000000000e1', 'entrada', p_texto, clock_timestamp()) returning id into v;
  update zap_conversas set plantao = coalesce(plantao, '{}') || jsonb_build_object('pedido_msg', v) where id = 'f1610000-0000-0000-0000-0000000000e1';
  perform zap_plantao_aplicar(v, p_acao, p_resp, p_adv, false, p_assunto, '', '');
end $$;
create view pg_temp.c1 as select * from zap_conversas where id = 'f1610000-0000-0000-0000-0000000000e1';
create view pg_temp.saidas as select * from zap_mensagens where conversa_id = 'f1610000-0000-0000-0000-0000000000e1' and direcao = 'saida' and por_bot and tipo = 'texto';

select pg_temp.fala('como está o processo?', 'responder', 'Está em análise.', 'Dr. Teste', 'andamento') \g /dev/null
insert into r select 'a1 a IA responde e marca o responsável', atendente_id = 'f1610000-0000-0000-0000-0000000000b1' and plantao ? 'ia_atribuiu' and zap_ia_atribuiu(id) from c1;
select pg_temp.fala('e a perícia?', 'responder', 'Dia 10.', 'Dr. Teste', 'perícia') \g /dev/null
insert into r select 'a2 a segunda resposta também sai, sem rascunho', (select count(*) from saidas) = 2 and sugestao_ia is null from c1;
insert into r select 'a3 a leitura vem como conversa aberta', (zap_plantao_pegar((select id from zap_mensagens where direcao = 'entrada' order by seq desc limit 1))->>'interativa')::boolean is not false;
insert into zap_transferencias (conversa_id, para_id, tipo) values ('f1610000-0000-0000-0000-0000000000e1', 'f1610000-0000-0000-0000-0000000000b1', 'assumiu');
insert into r select 'a4 alguém assumiu: a IA para', not zap_ia_atribuiu(id) and not zap_ia_segue(id) from c1;
select pg_temp.fala('obrigado, e agora?', 'responder', 'Texto.', 'Dr. Teste', 'andamento') \g /dev/null
insert into r select 'a5 assumida: fica em rascunho', (select count(*) from saidas) = 2 and sugestao_ia->>'texto' = 'Texto.' from c1;
delete from zap_transferencias;
insert into r select 'a6 sem a transferência, volta', zap_ia_atribuiu(id) from c1;
insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status) values ('f1610000-0000-0000-0000-0000000000e1', 'saida', false, 'Oi, sou eu', 'enviada');
insert into r select 'a7 uma pessoa escreveu: a IA para', not zap_ia_atribuiu(id) from c1;
delete from zap_mensagens where not coalesce(por_bot, false) and direcao = 'saida';
select pg_temp.fala('quero falar com a doutora', 'equipe', 'Encaminhei.', 'Dra. Teste', 'falar com advogado: dúvida') \g /dev/null
insert into r select 'a8 falar com advogado entrega a conversa', atendente_id = 'f1610000-0000-0000-0000-0000000000b2' and not plantao ? 'ia_atribuiu' and not zap_ia_segue(id) from c1;

insert into r select 'b1 telefone da filha está na ficha', (zap_ficha_contato('f1610000-0000-0000-0000-0000000000e2')->>'na_ficha')::boolean;
insert into r select 'b2 telefone anterior não conta', not (zap_ficha_contato('f1610000-0000-0000-0000-0000000000e3')->>'na_ficha')::boolean;
insert into r select 'b3 só o que está por vir, com hora e local', jsonb_array_length(e) = 1 and e->0->>'hora' = '09:30' and e->0->>'local' = 'Agência Teste' and e->0->>'duvida' = 'false'
  from (select zap_ficha_contato('f1610000-0000-0000-0000-0000000000e1')->'eventos' e) x;

insert into r select 'c1 a notícia entra na ficha', zap_noticia_registrar('f1610000-0000-0000-0000-0000000000e1', 'fez a cirurgia') is not null;
insert into r select 'c2 não repete no mesmo dia', zap_noticia_registrar('f1610000-0000-0000-0000-0000000000e1', 'fez a cirurgia') is null and (select count(*) from andamentos where caso_id = 'f1610000-0000-0000-0000-0000000000d1' and origem = 'whatsapp') = 1;

-- gerência
create function pg_temp.ger(p_conv text, p_texto text default 'Corrigindo: a perícia é dia 10.') returns text language sql as $$ select zap_gerencia_enviar(('f1610000-0000-0000-0000-0000000000' || p_conv)::uuid, p_texto) $$;
insert into zap_mensagens (conversa_id, direcao, texto) values ('f1610000-0000-0000-0000-0000000000e2', 'entrada', 'qual a data?'), ('f1610000-0000-0000-0000-0000000000e3', 'entrada', 'oi');
set request.jwt.claim.sub = 'f1610000-0000-0000-0000-0000000000a2';
do $$ begin perform pg_temp.ger('e2'); insert into r values ('d1 colaborador comum não envia', false);
exception when insufficient_privilege then insert into r values ('d1 colaborador comum não envia', true); end $$;
set role authenticated;
do $$ declare n int; begin update config_app set valor = 'sim' where chave = 'zap_gerencia_envio'; get diagnostics n = row_count; insert into r values ('d2 colaborador comum não liga a chave', n = 0);
exception when others then insert into r values ('d2 colaborador comum não liga a chave', true); end $$;
reset role; set request.jwt.claim.sub = 'f1610000-0000-0000-0000-0000000000a3';
insert into r select 'd0 F1611: ligado e sem limite por dia', (select valor from config_app where chave = 'zap_gerencia_envio') = 'sim' and (select valor from config_app where chave = 'zap_gerencia_max_dia') = '';
update config_app set valor = 'nao' where chave = 'zap_gerencia_envio';
insert into r select 'd3 desligado, não envia', pg_temp.ger('e2') = 'desligado';
update config_app set valor = 'sim' where chave = 'zap_gerencia_envio';
insert into r select 'd4 conversa com a equipe é recusada', pg_temp.ger('e1') = 'conversa com a equipe';
insert into r select 'd5 texto com CPF ou campo aberto é recusado', pg_temp.ger('e2', 'CPF 000.000.000-00') = 'texto recusado' and pg_temp.ger('e2', 'Olá {nome}') = 'texto recusado';
insert into contato_pendencias (dia, cliente_id, caso_id, tratamento) values ('2027-01-12', 'f1610000-0000-0000-0000-0000000000c1', 'f1610000-0000-0000-0000-0000000000d1', 'contatar_cliente');
insert into r select 'd6 a lista de contato fica fora', pg_temp.ger('e2') = 'lista de contato';
delete from contato_pendencias;
insert into r select 'd7 envia', pg_temp.ger('e2') = 'enviada';
insert into r select 'd7b fica na fila, como mensagem do robô', count(*) = 1 from zap_mensagens where bot_ia = 'gerencia' and status = 'fila' and por_bot;
insert into r select 'd8 uma por fala do cliente', pg_temp.ger('e2') = 'já enviada para esta fala';
update config_app set valor = '1' where chave = 'zap_gerencia_max_dia';
insert into r select 'd9 limite do dia, se houver', pg_temp.ger('e3') = 'limite do dia';
update config_app set valor = '' where chave = 'zap_gerencia_max_dia';
insert into r select 'd9b sem limite, a segunda conversa também recebe', pg_temp.ger('e3') = 'enviada';
delete from zap_mensagens where conversa_id = 'f1610000-0000-0000-0000-0000000000e3' and bot_ia = 'gerencia';
update zap_mensagens set criado_em = now() - interval '25 hours' where conversa_id = 'f1610000-0000-0000-0000-0000000000e3';
insert into r select 'e1 fala antiga é recusada', pg_temp.ger('e3') like 'sem mensagem do cliente%';

-- F1611 · a IA não se cala depois da primeira resposta
insert into config_app (chave, valor) values ('zap_ia_plantao', 'sim'), ('zap_hora_inicio', '00:00'), ('zap_hora_fim', '00:00') on conflict (chave) do update set valor = excluded.valor;
insert into zap_conversas (id, telefone, bot_ativo, plantao) values ('f1610000-0000-0000-0000-0000000000e4', '5500000000004', false, '{}');
create function pg_temp.espera(p_atende uuid, p_respostas int default 1) returns text language plpgsql as $$
declare v uuid;
begin
  delete from zap_mensagens where conversa_id = 'f1610000-0000-0000-0000-0000000000e4';
  update zap_conversas set atendente_id = p_atende, plantao = '{}' where id = 'f1610000-0000-0000-0000-0000000000e4';
  insert into zap_mensagens (conversa_id, direcao, por_bot, texto, bot_ia, status) select 'f1610000-0000-0000-0000-0000000000e4', 'saida', true, 'Resposta.', 'plantao:resposta', 'enviada' from generate_series(1, p_respostas);
  insert into zap_mensagens (conversa_id, direcao, texto) values ('f1610000-0000-0000-0000-0000000000e4', 'entrada', 'qual o número do processo?') returning id into v;
  update zap_mensagens set bot_ia = 'plantao:espera', criado_em = now() - interval '30 minutes' where id = v;
  perform zap_plantao_vencidas();
  return (select bot_ia from zap_mensagens where id = v);
end $$;
insert into r select 'f0 fora do expediente', not zap_no_horario();
insert into r select 'f1 sem atendente: a segunda pergunta vai à IA', pg_temp.espera(null) = 'plantao:pedida';
insert into r select 'f2 assumida sem a IA ligada: segue calada', pg_temp.espera('f1610000-0000-0000-0000-0000000000b2') = 'plantao:ja_avisado';
update colaboradores set zap_ia_assumidas = true, zap_offline_desde = null where id = 'f1610000-0000-0000-0000-0000000000b1';
insert into r select 'f3 assumida com a IA ligada (F1207): vai à IA', pg_temp.espera('f1610000-0000-0000-0000-0000000000b1') = 'plantao:pedida';
insert into r select 'f4 oito respostas em uma hora: para', pg_temp.espera(null, 8) = 'plantao:ja_avisado';
update config_app set valor = 'nao' where chave = 'zap_gerencia_envio';
select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
select 'FALHOU: faltam linhas' where (select count(*) from r) <> 31;
