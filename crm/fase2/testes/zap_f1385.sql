-- Regressão da F1385: a resposta do cliente marca como lida a mensagem que ficou com um tique.
-- ⚠ banco de teste só.
\set QUIET on
create temp table r(k text, v boolean);
create temp table c(id uuid);
insert into c select zap_abrir('5500000000095', 'Cliente Teste');
insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, externo_id, momento, criado_em) values
  ((select id from c), 'saida', true, 'confirmação', 'enviada', 'TESTE1385A', '2026-12-21 12:07:00+00', '2026-12-21 12:07:00+00'),
  ((select id from c), 'saida', false, 'rascunho', 'rascunho', null, '2026-12-21 12:08:00+00', '2026-12-21 12:08:00+00');
insert into r select 'a1 antes da resposta segue enviada',
  (select status from zap_mensagens where externo_id = 'TESTE1385A') = 'enviada';
insert into zap_mensagens (conversa_id, direcao, texto, momento, criado_em) values
  ((select id from c), 'entrada', 'Ok', '2026-12-21 12:09:00+00', '2026-12-21 12:09:00+00');
insert into r select 'a2 resposta marca lida', (select status from zap_mensagens where externo_id = 'TESTE1385A') = 'lida';
insert into r select 'a3 rascunho não muda',
  (select status from zap_mensagens where conversa_id = (select id from c) and texto = 'rascunho') = 'rascunho';
select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
