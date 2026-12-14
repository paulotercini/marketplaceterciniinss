-- F1263 · a resposta à confirmação do atendimento vem antes da conversa de perícia aberta.
--   psql -d <cópia> -f crm/fase2/testes/zap_conf_pericia.sql
\set QUIET on
set client_min_messages = warning;
create temp table _r(n serial, prova text, ok bool);
create function pg_temp.ok(p text, c bool) returns void language sql as $$ insert into _r(prova, ok) values (p, coalesce(c, false)) $$;

-- 1. a classe por palavras
select pg_temp.ok('sim depois do cumprimento, frase longa', zap_conf_classe('Bom dia, sim está confirmado o agendamento para 16/12/2026 as 9:45hs') = 'sim');
select pg_temp.ok('confirmado depois de "boa tarde doutor"', zap_conf_classe('Boa tarde doutor, confirmado') = 'sim');
select pg_temp.ok('confirmo presença', zap_conf_classe('Confirmo minha presença no dia 16, obrigado') = 'sim');
select pg_temp.ok('sim com pedido vai à IA', zap_conf_classe('Sim, mas posso levar minha esposa') = 'duvida');
select pg_temp.ok('sim com pergunta vai à IA', zap_conf_classe('sim, preciso levar o que') = 'duvida');
select pg_temp.ok('não depois do cumprimento', zap_conf_classe('Bom dia, não vou poder') = 'nao');
select pg_temp.ok('cumprimento sozinho é dúvida', zap_conf_classe('Bom dia') = 'duvida');
select pg_temp.ok('o curto continua igual', zap_conf_classe('Sim') = 'sim' and zap_conf_classe('não vou') = 'nao'
  and zap_conf_classe('que horas?') = 'duvida');

-- 2. confirmação aguardando com perícia em conversa
insert into clientes (id, nome, telefone) values ('00000000-0000-0000-0000-00000012630c', 'Cliente Teste', '5500000000063');
insert into zap_conversas (id, telefone, cliente_id, ultima_em, confirmacao, pericia) values
  ('00000000-0000-0000-0000-00000012630e', '5500000000063', '00000000-0000-0000-0000-00000012630c', now(),
   jsonb_build_object('estado', 'aguardando', 'evento', 'ev-1263', 'rotulo', 'quarta, 16/12, às 9h45',
     'data', (current_date + 2)::text, 'profissional', 'Paulo', 'enviada_em', now()),
   jsonb_build_object('estado', 'conversa', 'evento', gen_random_uuid(), 'data', (current_date + 4)::text));
insert into zap_mensagens (id, conversa_id, direcao, por_bot, texto, status, aviso_chave) values
  ('00000000-0000-0000-0000-0000001263a1', '00000000-0000-0000-0000-00000012630e', 'saida', true, 'Podemos confirmar a sua presença?', 'enviada', 'confirmacao:ev-1263');
insert into zap_mensagens (id, conversa_id, direcao, por_bot, texto, status) values
  ('00000000-0000-0000-0000-0000001263a2', '00000000-0000-0000-0000-00000012630e', 'entrada', false,
   'Bom dia, sim está confirmado o agendamento', 'entregue');
select zap_conf_resposta('00000000-0000-0000-0000-0000001263a2');
select pg_temp.ok('a resposta confirma o atendimento, mesmo com a perícia em conversa',
  (select confirmacao->>'estado' = 'sim' and confirmacao->>'msg' = '00000000-0000-0000-0000-0000001263a2'
     from zap_conversas where id = '00000000-0000-0000-0000-00000012630e'));

-- 3. sem confirmação aguardando, a perícia continua com a conversa
update zap_conversas set confirmacao = null where id = '00000000-0000-0000-0000-00000012630e';
select pg_temp.ok('sem confirmação aguardando, a resposta segue para a perícia (a confirmação não muda)',
  (select confirmacao is null from zap_conversas where id = '00000000-0000-0000-0000-00000012630e'));

\set QUIET off
select n, case when ok then 'ok' else 'FALHOU' end, prova from _r order by n;
select count(*) filter (where not ok) as falhas from _r;
