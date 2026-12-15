-- F1295 · titular exige admin; crm_transicao é chave sensível. Falha = linha "FALHOU".
\set QUIET on
create temp table t_res(nome text, ok bool);
insert into t_res select 'titular exige papel admin', pg_get_functiondef('public.sou_titular()'::regprocedure) like '%papel = ''admin''%';
insert into t_res select 'crm_transicao sensível', public.cfg_sensivel('crm_transicao');
insert into t_res select 'chave comum não sensível', not public.cfg_sensivel('crm_tema');
\set QUIET off
select case when ok then 'ok      ' else 'FALHOU  ' end || nome from t_res;
