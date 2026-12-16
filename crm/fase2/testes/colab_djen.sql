-- F1299 · DJEN: pedido por OAB, leitura da resposta, comunicação com caso vira andamento 'djen',
-- sem caso fica guardada (INT-05) e entra no caso vinculado depois. Falha = linha "FALHOU".
\set QUIET on
create temp table t_res(nome text, ok bool);
create table if not exists net._http_response(id bigint, status_code int, content text, error_msg text);
create sequence if not exists net.t_seq;
create or replace function net.http_get(url text, params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000)
  returns bigint language sql as $$ select nextval('net.t_seq') $$;
insert into clientes (id, nome) values ('00000000-0000-0000-0000-0000000000d1', 'Cliente Teste');
insert into casos (id, cliente_id, titulo, fase, processo) values
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000d1', 'Caso Teste', 'judicial', '5000001-11.2026.4.03.6314');
update config_app set valor = '331110/SP, 999/SP' where chave = 'djen_oabs';

insert into t_res select 'seis pedidos (2 OABs x 3 páginas)', djen_pedir(3) = 6;
-- página 1 da primeira OAB traz duas comunicações; as demais vêm vazias, uma com erro
insert into net._http_response select (p->>'id')::bigint,
  case when p->>'oab' = '999/SP' and p->>'pag' = '3' then 500 else 200 end,
  case when p->>'oab' = '331110/SP' and p->>'pag' = '1' then
    '{"status":"success","count":2,"items":[
      {"id":111,"data_disponibilizacao":"2026-12-14","siglaTribunal":"TRF3","tipoComunicacao":"Intimação","nomeOrgao":"JEF Catanduva","texto":"<p>Sentença   julgada procedente</p>","numero_processo":"50000011120264036314","numeroprocessocommascara":"5000001-11.2026.4.03.6314"},
      {"id":222,"data_disponibilizacao":"2026-12-14","siglaTribunal":"TJSP","tipoComunicacao":"Intimação","nomeOrgao":"1ª Vara","texto":"Despacho","numero_processo":"10000022220268260368"}]}'
  else '{"items":[]}' end, null
  from jsonb_array_elements((select valor::jsonb->'pedidos' from config_app where chave = 'djen_pedidos')) p;

select djen_gravar() as r \gset
insert into t_res select 'duas gravadas', (select count(*) from djen_comunicacoes) = 2;
insert into t_res select 'falha da página registrada', (select valor::jsonb->>'ok' from config_app where chave='saude_djen') = 'false';
insert into t_res select 'com caso vira andamento djen', (select count(*) from andamentos where origem = 'djen' and origem_id = 'djen:111'
  and caso_id = '00000000-0000-0000-0000-0000000000d2' and texto like '%Sentença julgada procedente%') = 1;
insert into t_res select 'sem caso fica guardada', (select caso_id is null from djen_comunicacoes where id = '222');
-- segunda leitura não duplica
select djen_gravar() \gset
insert into t_res select 'sem duplicar', (select count(*) from andamentos where origem = 'djen') = 1;
-- o caso vinculado depois recebe a comunicação
update casos set processos = '[{"numero":"1000002-22.2026.8.26.0368"}]'::jsonb where id = '00000000-0000-0000-0000-0000000000d2';
insert into t_res select 'vinculado depois liga', djen_ligar() = 1;
insert into t_res select 'vinculado depois entra', (select count(*) from andamentos where origem='djen') = 2;
select djen_ignorar('222') \gset
insert into t_res select 'monitor traz o DJEN', exists (select 1 from jsonb_array_elements(saude_integracoes()) i where i->>'nome' like 'DJEN%');
insert into t_res select 'monitor traz o e-SAJ', exists (select 1 from jsonb_array_elements(saude_integracoes()) i where i->>'nome' = 'Portal e-SAJ');
insert into consentimentos (cliente_id, tipo, aceito) values ('00000000-0000-0000-0000-0000000000d1', 'gravacao_atendimento', true);
insert into t_res select 'consentimento grava', (select count(*) from consentimentos) = 1;
\set QUIET off
select case when ok then 'ok      ' else 'FALHOU  ' end || nome from t_res;
-- F1332 · conferência DJEN × portais
\set QUIET on
create temp table t_r2(nome text, ok bool);
update djen_comunicacoes set disponibilizada = current_date - 5, conferencia = null, ignorada = false;
insert into t_r2 select 'sem movimento do portal vira falha', djen_conferir() = 2;
insert into t_r2 select 'monitor avisa a falha', exists (select 1 from jsonb_array_elements(saude_integracoes()) i where i->>'nome' = 'Conferência DJEN × portais' and i->>'estado' = 'atencao');
insert into andamentos (caso_id, texto, origem) values ('00000000-0000-0000-0000-0000000000d2', 'PJe (1º grau): Sentença', 'pje');
insert into t_r2 select 'movimento do portal resolve', djen_conferir() = 0;
update djen_comunicacoes set conferencia = 'falha' where id = '111';
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-0000000000d9', false);
insert into colaboradores (id, auth_id, nome, inicial, papel, ativo) values ('00000000-0000-0000-0000-0000000000d9','a0000000-0000-0000-0000-0000000000d9','Ativo Teste','Q','colaborador',true);
select djen_marcar('111','sem_recurso') \gset
insert into t_r2 select 'sem recurso encerra e anota', (select conferencia from djen_comunicacoes where id='111') = 'sem_recurso'
  and exists (select 1 from andamentos where texto like 'Sem recurso, por decisão%');
insert into t_r2 select 'monitor volta ao normal', exists (select 1 from jsonb_array_elements(saude_integracoes()) i where i->>'nome' = 'Conferência DJEN × portais' and i->>'estado' = 'ok');
select set_config('request.jwt.claim.sub', '', false);
\set QUIET off
select case when ok then 'ok      ' else 'FALHOU  ' end || nome from t_r2;
