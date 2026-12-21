-- Regressão da F1388: o que conta como resposta da equipe (e tira a conversa das Novas) e o rascunho fora da lista.
-- ⚠ banco de teste só.
\set QUIET on
create temp table r(k text, v boolean);
create temp table c(id uuid);
insert into c select zap_abrir('5500000000088', 'Cliente Teste');
insert into colaboradores (id, nome, inicial, cor, papel) values ('00000000-0000-0000-0000-000000001388', 'Colaborador Teste', 'T', '#000000', 'advogado');
create temp view cv as select z.* from zap_conversas z where z.id = (select id from c);

-- 1. cliente pergunta; IA do plantão responde: continua aguardando a equipe
insert into zap_mensagens (conversa_id, direcao, texto, criado_em) values ((select id from c), 'entrada', 'Qual o prazo?', '2026-12-21 12:00:00+00');
insert into zap_mensagens (conversa_id, direcao, por_bot, bot_ia, texto, status, criado_em) values
  ((select id from c), 'saida', true, 'plantao:resposta', 'Mensagem recebida.', 'enviada', '2026-12-21 12:01:00+00');
insert into r select 'a1 IA do plantão não conta', (select ultima_resposta_em is null from cv);
insert into r select 'a2 texto da entrada guardado', (select ultima_entrada_texto = 'Qual o prazo?' from cv);

-- 2. rascunho da sugestão: não vira a última mensagem nem resposta
insert into zap_mensagens (conversa_id, direcao, por_bot, autor_id, texto, status, criado_em) values
  ((select id from c), 'saida', true, null, 'Rascunho da sugestão', 'rascunho', '2026-12-21 12:02:00+00');
insert into r select 'b1 rascunho fora da lista', (select ultimo_texto = 'Mensagem recebida.' from cv);
insert into r select 'b2 rascunho não é resposta', (select ultima_resposta_em is null from cv);

-- 3. rascunho liberado (Enviar pela IA): conta como resposta e sobe na lista
update zap_mensagens set status = 'fila', autor_id = '00000000-0000-0000-0000-000000001388' where texto = 'Rascunho da sugestão' and conversa_id = (select id from c);
insert into r select 'c1 rascunho liberado é resposta', (select ultima_resposta_em > ultima_entrada_em from cv);
insert into r select 'c2 rascunho liberado na lista', (select ultimo_texto = 'Rascunho da sugestão' from cv);

-- 4. cliente confirma; o robô confirma o atendimento: conta como resposta
insert into zap_mensagens (conversa_id, direcao, texto, criado_em) values ((select id from c), 'entrada', 'Confirmado', now() + interval '1 minute');
insert into r select 'd1 confirmação do cliente aguarda', (select ultima_entrada_em > ultima_resposta_em from cv);
insert into zap_mensagens (conversa_id, direcao, por_bot, bot_ia, texto, status, criado_em) values
  ((select id from c), 'saida', true, 'conf:confirmou', 'Seu atendimento está confirmado.', 'fila', now() + interval '2 minutes');
insert into r select 'd2 confirmação do robô é resposta', (select ultima_resposta_em >= ultima_entrada_em from cv);

-- 5. aviso automático (ligação) não conta
insert into zap_mensagens (conversa_id, direcao, texto, criado_em) values ((select id from c), 'entrada', 'Liguei', now() + interval '3 minutes');
insert into zap_mensagens (conversa_id, direcao, por_bot, aviso_chave, texto, status, criado_em) values
  ((select id from c), 'saida', true, 'ligacao', 'Vimos sua ligação.', 'fila', now() + interval '4 minutes');
insert into r select 'e1 aviso automático não conta', (select ultima_entrada_em > ultima_resposta_em from cv);
insert into r select 'e2 entrada do cliente guardada', (select ultima_entrada_texto = 'Liguei' from cv);

select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
