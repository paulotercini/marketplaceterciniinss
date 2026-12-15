-- F1291 · SEG-02: função SECURITY DEFINER recusa sessão de colaborador inativo; sem sessão passa.
-- Falha = linha "FALHOU".
\set QUIET on
create temp table t_res(nome text, ok bool);
create or replace function pg_temp.tenta(q text) returns text language plpgsql as $$
begin execute q; return 'ok'; exception when others then return 'erro: ' || sqlerrm; end $$;
insert into colaboradores (id, auth_id, nome, inicial, papel, ativo) values
  ('00000000-0000-0000-0000-0000000000e1', 'a0000000-0000-0000-0000-0000000000e1', 'Ativo Teste', 'V', 'colaborador', true),
  ('00000000-0000-0000-0000-0000000000e2', 'a0000000-0000-0000-0000-0000000000e2', 'Inativo Teste', 'W', 'colaborador', false);

insert into t_res select 'guarda injetada', (select count(*) from pg_proc where prosrc ~ 'F1291-guarda') > 10;
insert into t_res select 'sem sessão passa', pg_temp.tenta('select public.exigir_colaborador_ativo()') = 'ok';
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-0000000000e1', false);
insert into t_res select 'ativo passa', pg_temp.tenta('select public.exigir_colaborador_ativo()') = 'ok';
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-0000000000e2', false);
insert into t_res select 'inativo recusado', pg_temp.tenta('select public.exigir_colaborador_ativo()') like 'erro: acesso negado%';
insert into t_res select 'inativo recusado em função guardada', pg_temp.tenta('select public.' || (select proname from pg_proc
  where prosrc ~ 'F1291-guarda' and pronargs = 0 and prolang = (select oid from pg_language where lanname = 'plpgsql') limit 1) || '()') like 'erro: acesso negado%';
select set_config('request.jwt.claim.sub', '', false);
\set QUIET off
select case when ok then 'ok      ' else 'FALHOU  ' end || nome from t_res;
