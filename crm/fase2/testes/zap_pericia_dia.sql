-- F1275 · lembrete da perícia no próprio dia. psql -d <cópia> -f crm/fase2/testes/zap_pericia_dia.sql
\set QUIET on
set client_min_messages = warning;
create temp table _r(n serial, prova text, ok bool);
create function pg_temp.ok(p text, c bool) returns void language sql as $$ insert into _r(prova, ok) values (p, coalesce(c, false)) $$;
insert into clientes (id, nome, telefone) values ('00000000-0000-0000-0000-0000000001c1', 'Cliente Teste', '5500000000071');
insert into casos (id, cliente_id, titulo) values ('00000000-0000-0000-0000-0000000001d1', '00000000-0000-0000-0000-0000000001c1', 'B31');
insert into zap_conversas (id, telefone, cliente_id, ultima_em) values
  ('00000000-0000-0000-0000-0000000001e1', '5500000000071', '00000000-0000-0000-0000-0000000001c1', now());
-- duas perícias no mesmo dia fictício (2030-03-12): 14h e 7h
insert into eventos (id, caso_id, tipo, data_hora, local, status) values
  ('00000000-0000-0000-0000-0000000001b1', '00000000-0000-0000-0000-0000000001d1', 'Perícia', timestamp '2030-03-12 14:00' at time zone 'America/Sao_Paulo', 'APS Teste', 'agendada'),
  ('00000000-0000-0000-0000-0000000001b2', '00000000-0000-0000-0000-0000000001d1', 'Perícia', timestamp '2030-03-12 07:00' at time zone 'America/Sao_Paulo', 'APS Teste', 'agendada');
create function pg_temp.t(h text) returns timestamptz language sql as $$ select ('2030-03-12 ' || h)::timestamp at time zone 'America/Sao_Paulo' $$;
create function pg_temp.msgs(ev text) returns int language sql as $$
  select count(*)::int from zap_mensagens where aviso_chave like 'pericia:00000000-0000-0000-0000-0000000001' || ev || ':%:dia' $$;

select pg_temp.ok('sem Ligar nada sai', pericia_aviso_dia_vez(pg_temp.t('08:00')) = 0);
insert into pericia_avisos (evento_id, ligado, data_aprovada, conversa_id, so_lembretes, primeiro_em)
select id, true, data_hora, '00000000-0000-0000-0000-0000000001e1', true, timestamp '2030-03-01 09:00' at time zone 'America/Sao_Paulo'
  from eventos where id in ('00000000-0000-0000-0000-0000000001b1', '00000000-0000-0000-0000-0000000001b2');

select pg_temp.ok('5h45: nada', pericia_aviso_dia_vez(pg_temp.t('05:45')) = 0);
select pg_temp.ok('6h: perícia das 7h recebe', pericia_aviso_dia_vez(pg_temp.t('06:00')) = 1 and pg_temp.msgs('b2') = 1 and pg_temp.msgs('b1') = 0);
select pg_temp.ok('texto curto, sem local',
  (select texto = 'Bom dia, Cliente. Lembramos que a sua perícia médica é hoje, às 07:00.' from zap_mensagens where aviso_chave like '%0001b2:%:dia'));
select pg_temp.ok('7h45: perícia das 14h ainda não', pericia_aviso_dia_vez(pg_temp.t('07:45')) = 0);
select pg_temp.ok('8h: perícia das 14h recebe, sem repetir a das 7h', pericia_aviso_dia_vez(pg_temp.t('08:00')) = 1 and pg_temp.msgs('b1') = 1 and pg_temp.msgs('b2') = 1);
select pg_temp.ok('8h15: não duplica', pericia_aviso_dia_vez(pg_temp.t('08:15')) = 0);

-- equipe já avisou: não sai
delete from zap_mensagens where aviso_chave like '%0001b1:%:dia';
insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status, criado_em)
values ('00000000-0000-0000-0000-0000000001e1', 'saida', false, 'Bom dia! Não esqueça da perícia hoje.', 'enviada', pg_temp.t('07:30'));
select pg_temp.ok('equipe já falou da perícia: não sai', pericia_aviso_dia_vez(pg_temp.t('08:30')) = 0);

-- data mudada depois do Ligar: não sai
delete from zap_mensagens where conversa_id = '00000000-0000-0000-0000-0000000001e1';
update eventos set data_hora = pg_temp.t('15:00') where id = '00000000-0000-0000-0000-0000000001b1';
select pg_temp.ok('data mudada: não sai', pericia_aviso_dia_vez(pg_temp.t('08:30')) = 0);

\set QUIET off
select n, case when ok then 'ok' else 'FALHOU' end, prova from _r order by n;
select count(*) filter (where not ok) as falhas from _r;
