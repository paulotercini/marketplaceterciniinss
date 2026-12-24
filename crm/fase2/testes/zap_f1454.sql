-- Regressão da F1454: a felicitação automática sai na conversa assumida; as demais respostas seguem como sugestão.
-- (confirmação aguardando: zap_ia_segue = false, a resposta comum vira sugestão)
-- ⚠ banco de teste só.
\set QUIET on
create temp table r(k text, v boolean);
create temp table c(id uuid, m uuid);
insert into colaboradores (nome, inicial, ativo) values ('Colaborador F1454', 'Z9', true);
insert into c(id) select zap_abrir('5500000000094', 'Cliente Teste');
select set_config('zap.via_funcao', '1', false) \g /dev/null
update zap_conversas set confirmacao = '{"estado":"aguardando"}', atendente_id = (select id from colaboradores where nome = 'Colaborador F1454') where id = (select id from c);
with n as (insert into zap_mensagens (conversa_id, direcao, texto) values ((select id from c), 'entrada', 'Feliz Natal') returning id)
update c set m = (select id from n);
update zap_conversas set plantao = coalesce(plantao, '{}'::jsonb) || jsonb_build_object('pedido_msg', (select m from c)) where id = (select id from c);
select zap_plantao_aplicar((select m from c), 'responder', 'resposta comum', '', false, 'agradecimento', '', '') \g /dev/null
insert into r select 'a1 resposta comum não sai na assumida',
  not exists (select 1 from zap_mensagens where conversa_id = (select id from c) and direcao = 'saida' and status = 'fila');
update zap_conversas set plantao = coalesce(plantao, '{}'::jsonb) || jsonb_build_object('pedido_msg', (select m from c)) where id = (select id from c);
select zap_plantao_aplicar((select m from c), 'responder', 'Feliz Natal!', '', false, 'felicitação', '', '') \g /dev/null
insert into r select 'a2 felicitação sai na assumida',
  (select count(*) from zap_mensagens where conversa_id = (select id from c) and direcao = 'saida' and status = 'fila' and texto = 'Feliz Natal!') = 1;
select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
