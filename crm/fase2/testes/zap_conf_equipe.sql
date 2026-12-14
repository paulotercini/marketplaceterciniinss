-- F1277 · a equipe confirma na agenda pelo CRM: a conversa registra 'agenda' = 'ok' e a nota;
-- a confirmação automática também marca 'agenda' = 'ok'.
--   psql -d <cópia> -f crm/fase2/testes/zap_conf_equipe.sql
\set QUIET on
set client_min_messages = warning;
create temp table _r(n serial, prova text, ok bool);
create function pg_temp.ok(p text, c bool) returns void language sql as $$ insert into _r(prova, ok) values (p, coalesce(c, false)) $$;

insert into colaboradores (id, nome, inicial, cor, papel, atende_zap, setor, auth_id, ativo) values
  ('00000000-0000-0000-0000-0000001277c1', 'Colaborador Teste', 'Q7', '#000000', 'equipe', true, 'inss', '00000000-0000-0000-0000-0000001277a1', true);
insert into zap_conversas (id, telefone, ultima_em, confirmacao) values
  ('00000000-0000-0000-0000-0000001277e1', '5500000000077', now(),
   jsonb_build_object('estado', 'remarcando', 'evento', 'ev-1277', 'rotulo', 'quarta, 16/12, às 9h45',
     'data', (current_date + 2)::text, 'profissional', 'Paulo', 'respondida_em', now(), 'duvida', true));

-- 1. sem colaborador ativo, recusa
do $$ begin
  perform set_config('request.jwt.claim.sub', '', false);
  perform zap_conf_equipe_confirmou('00000000-0000-0000-0000-0000001277e1', 'ev-1277');
  perform pg_temp.ok('sem colaborador ativo, recusa', false);
exception when others then perform pg_temp.ok('sem colaborador ativo, recusa', sqlerrm like '%sem permissão%');
end $$;

-- 2. evento diferente do da confirmação, recusa
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000001277a1', false);
do $$ begin
  perform zap_conf_equipe_confirmou('00000000-0000-0000-0000-0000001277e1', 'outro');
  perform pg_temp.ok('evento diferente, recusa', false);
exception when others then perform pg_temp.ok('evento diferente, recusa', sqlerrm like '%mudou%');
end $$;

-- 3. confirma e registra
select zap_conf_equipe_confirmou('00000000-0000-0000-0000-0000001277e1', 'ev-1277');
select pg_temp.ok('estado confirmado e agenda ok, sem dúvida pendente',
  (select confirmacao->>'estado' = 'confirmado' and confirmacao->>'agenda' = 'ok' and confirmacao->>'duvida' = 'false'
     from zap_conversas where id = '00000000-0000-0000-0000-0000001277e1'));
select pg_temp.ok('nota interna com quem confirmou',
  exists (select 1 from zap_mensagens where conversa_id = '00000000-0000-0000-0000-0000001277e1'
            and direcao = 'interna' and texto like '%Colaborador Teste confirmou na agenda o atendimento de quarta, 16/12, às 9h45%'));
select pg_temp.ok('nenhuma mensagem ao cliente',
  not exists (select 1 from zap_mensagens where conversa_id = '00000000-0000-0000-0000-0000001277e1' and direcao = 'saida'));

-- 4. confirmação automática marca agenda ok
update zap_conversas set confirmacao = confirmacao - 'agenda' - 'estado' where id = '00000000-0000-0000-0000-0000001277e1';
select zap_conf_confirmado('00000000-0000-0000-0000-0000001277e1', true, null);
select pg_temp.ok('a confirmação automática marca agenda ok',
  (select confirmacao->>'agenda' = 'ok' from zap_conversas where id = '00000000-0000-0000-0000-0000001277e1'));

\set QUIET off
select n, case when ok then 'ok' else 'FALHOU' end, prova from _r order by n;
select count(*) filter (where not ok) as falhas from _r;
