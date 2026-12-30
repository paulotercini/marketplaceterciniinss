-- F1595 · o 👍 na pergunta dos documentos chama a IA. Roda na cópia do banco de base (schema e migrações).
\set QUIET on
set client_min_messages = warning;
create temp table _r(n serial, prova text, ok bool);
create function pg_temp.ok(p text, c bool) returns void language sql as $$ insert into _r(prova, ok) values (p, coalesce(c, false)) $$;
insert into config_app (chave, valor) values ('zap_ia_plantao', 'sim') on conflict (chave) do update set valor = 'sim';
insert into zap_conversas (id, telefone, ultima_em, bot_ativo) values ('00000000-0000-0000-0000-000000159501', '5500000000095', now(), false);
insert into zap_mensagens (id, conversa_id, direcao, por_bot, tipo, texto, status, quando_wa) values
  ('00000000-0000-0000-0000-000000159502', '00000000-0000-0000-0000-000000159501', 'entrada', false, 'texto', 'Sim, pode', 'entregue', now() - interval '3 minutes'),
  ('00000000-0000-0000-0000-000000159503', '00000000-0000-0000-0000-000000159501', 'saida', true, 'texto', 'O seu atendimento está agendado.', 'enviada', now() - interval '2 minutes'),
  ('00000000-0000-0000-0000-000000159504', '00000000-0000-0000-0000-000000159501', 'saida', true, 'texto', 'Deseja saber quais documentos trazer no dia? Se sim, diga qual é o assunto.', 'enviada', now() - interval '1 minute');
update zap_mensagens set bot_ia = 'plantao:conversa' where id = '00000000-0000-0000-0000-000000159502';
create function pg_temp.bot() returns text language sql as $$ select bot_ia from zap_mensagens where id = '00000000-0000-0000-0000-000000159502' $$;

insert into zap_reacoes (mensagem_id, de, emoji) values ('00000000-0000-0000-0000-000000159503', 'cliente', '👍');
select pg_temp.ok('👍 em outra mensagem não chama a IA', pg_temp.bot() = 'plantao:conversa');
insert into zap_reacoes (mensagem_id, de, emoji) values ('00000000-0000-0000-0000-000000159504', 'cliente', '👎');
select pg_temp.ok('👎 não chama a IA', pg_temp.bot() = 'plantao:conversa' and zap_docs_reacao('00000000-0000-0000-0000-000000159501') is null);
update zap_reacoes set emoji = '👍' where mensagem_id = '00000000-0000-0000-0000-000000159504';
select pg_temp.ok('👍 na pergunta dos documentos chama a IA', pg_temp.bot() = 'plantao:pedida');
select pg_temp.ok('a IA lê a hora da reação', zap_docs_reacao('00000000-0000-0000-0000-000000159501') is not null);
insert into zap_mensagens (conversa_id, direcao, por_bot, tipo, texto, status) values ('00000000-0000-0000-0000-000000159501', 'saida', true, 'texto', 'Traga a carteira de trabalho.', 'enviada');
select pg_temp.ok('respondida, a reação não vale de novo', zap_docs_reacao('00000000-0000-0000-0000-000000159501') is null);

\set QUIET off
select n, case when ok then 'ok' else 'FALHOU' end, prova from _r order by n;
select count(*) filter (where not ok) as falhas from _r;
