-- F1060 · calendário único: dia útil do INSS (pericia_util) e do escritório (dia_util_escritorio). Roda na cópia do banco de base.
--   psql -d <cópia> -f crm/fase2/testes/zap_dia_util.sql
\set QUIET on
set client_min_messages = warning;
create temp table _r(n serial, prova text, ok bool);
create function pg_temp.ok(p text, c bool) returns void language sql as $$ insert into _r(prova, ok) values (p, coalesce(c, false)) $$;

insert into config_app (chave, valor) values ('escritorio_fechado_desde', '2026-12-24'), ('escritorio_fechado_ate', '2027-01-03'),
  ('feriados_extra', '09/07, 14/08/2026')
on conflict (chave) do update set valor = excluded.valor;

-- 26/12/2026 é sábado: a segunda do recesso (28/12) é a prova de "fechado para o escritório, útil para o INSS"
select pg_temp.ok('28/12/2026 útil para o INSS', pericia_util('2026-12-28'));
select pg_temp.ok('28/12/2026 fechado para o escritório', not dia_util_escritorio('2026-12-28') and escritorio_fechado('2026-12-28'));
select pg_temp.ok('23/12/2026 e 04/01/2027 abertos', dia_util_escritorio('2026-12-23') and dia_util_escritorio('2027-01-04'));
select pg_temp.ok('20/11 feriado nos dois', not pericia_util('2026-11-20') and not dia_util_escritorio('2026-11-20'));
select pg_temp.ok('feriado extra dd/mm vale todo ano', not pericia_util('2027-07-09') and qualidade_feriado('2027-07-09'));
select pg_temp.ok('feriado extra dd/mm/aaaa só naquele ano', not pericia_util('2026-08-14') and pericia_util('2027-08-13'));
select pg_temp.ok('sábado e domingo nunca', not pericia_util('2027-01-09') and not dia_util_escritorio('2027-01-10'));
select pg_temp.ok('o 1º dia útil de jan/2027 pula o recesso', qualidade_primeiro_util('2027-01-15') = '2027-01-04');

-- sem "até": fechado até nova ordem; data malformada não fecha o escritório
update config_app set valor = '' where chave = 'escritorio_fechado_ate';
select pg_temp.ok('sem até, fechado até nova ordem', not dia_util_escritorio('2027-03-01'));
update config_app set valor = 'xx' where chave = 'escritorio_fechado_desde';
select pg_temp.ok('data malformada não para as rotinas', dia_util_escritorio('2027-03-01'));
update config_app set valor = '' where chave = 'escritorio_fechado_desde';
select pg_temp.ok('sem recesso, a segunda volta a ser útil', dia_util_escritorio('2026-12-28'));

-- as rotinas do expediente passam a olhar o recesso
update config_app set valor = '2026-12-24' where chave = 'escritorio_fechado_desde';
update config_app set valor = '2027-01-03' where chave = 'escritorio_fechado_ate';
select pg_temp.ok('push_no_expediente fechado no recesso', not push_no_expediente('2026-12-28 10:00-03'));
select pg_temp.ok('push_no_expediente aberto fora dele', push_no_expediente('2027-01-04 10:00-03'));
select pg_temp.ok('zap_no_horario fechado no recesso', not zap_no_horario('2026-12-28 10:00-03'));
select pg_temp.ok('zap_no_horario aberto fora dele', zap_no_horario('2027-01-04 10:00-03'));
select pg_temp.ok('as rotinas do cliente chamam dia_util_escritorio',
  (select bool_and(pg_get_functiondef(p.oid) ~ 'dia_util_escritorio') from pg_proc p
    where p.proname in ('agendar_sem_resposta','agendar_enviar_programados','zap_cobranca_vez','zap_conf_disparar',
                        'zap_conf_relatorio','agenda_antecipar_vez','qualidade_primeiro_util'))
  and (select count(*) from pg_proc where proname in ('agendar_sem_resposta','agendar_enviar_programados','zap_cobranca_vez',
       'zap_conf_disparar','zap_conf_relatorio','agenda_antecipar_vez','qualidade_primeiro_util')) = 7);
select pg_temp.ok('anon não chama as funções novas',
  not has_function_privilege('anon', 'dia_util_escritorio(date)', 'execute')
  and not has_function_privilege('anon', 'escritorio_fechado(date)', 'execute'));

\set QUIET off
select n, case when ok then 'ok' else 'FALHOU' end, prova from _r order by n;
select count(*) filter (where not ok) as falhas from _r;
