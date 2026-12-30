-- F1580 · Análise do PPP por instância: colaborador ativo lê a matriz e não a altera; grava a transcrição e a correção
-- proposta, que exige motivo e fonte; colaborador inativo não vê nada. Falha = linha "FALHOU".
\set QUIET on
insert into auth.users(id, email) values ('f1580000-0000-0000-0000-0000000000a1','a@teste'),('f1580000-0000-0000-0000-0000000000a2','b@teste');
delete from colaboradores where inicial in ('1','2');
insert into colaboradores(id, nome, inicial, cor, papel, ativo, so_leitura, auth_id) values
  ('f1580000-0000-0000-0000-0000000000c1','Um teste','1','#000','colaborador',true,false,'f1580000-0000-0000-0000-0000000000a1'),
  ('f1580000-0000-0000-0000-0000000000c2','Inativo teste','2','#000','colaborador',false,false,'f1580000-0000-0000-0000-0000000000a2');
insert into clientes(id, nome) values ('f1580000-0000-1000-0000-000000000001','Cliente Teste');
insert into casos(id, cliente_id, titulo) values ('f1580000-0000-2000-0000-000000000001','f1580000-0000-1000-0000-000000000001','Aposentadoria especial');
insert into anexos(id, caso_id, cliente_id, nome, caminho) values ('f1580000-0000-3000-0000-000000000001','f1580000-0000-2000-0000-000000000001',
  'f1580000-0000-1000-0000-000000000001','PPP Empresa Teste.pdf','teste/ppp.pdf');
create temp table t_res(nome text, ok bool); grant all on t_res to authenticated;
-- a carga da matriz é idempotente: a segunda execução da migração não duplica nem muda a contagem
insert into t_res select 'a matriz carregada tem as 82 linhas da versão em uso',
  (select count(*)=82 from matriz_agentes m join matriz_versao v on v.versao=m.versao) and (select linhas=82 from matriz_versao);
insert into t_res select 'o período vem da regra intervalo(): "após 03/12/1998" começa em 04/12/1998',
  (select ini='1998-12-04' and fim is null from matriz_agentes where id='RU-12');
insert into t_res select 'texto que não é faixa de datas vale para qualquer data',
  (select ini is null and fim is null from matriz_agentes where id='PR-02');
set role authenticated;
select set_config('request.jwt.claim.sub','f1580000-0000-0000-0000-0000000000a1',false) \g /dev/null
insert into t_res select 'colaborador ativo lê a matriz', (select count(*)=82 from matriz_agentes);
do $$ begin update matriz_agentes set inss='NEGA' where id='RU-01'; insert into t_res values ('o CRM não altera a matriz', false);
  exception when insufficient_privilege then insert into t_res values ('o CRM não altera a matriz', true); end $$;
insert into ppp_transcricoes(anexo_id, caso_id, cliente_id, dados, criado_por) values ('f1580000-0000-3000-0000-000000000001',
  'f1580000-0000-2000-0000-000000000001','f1580000-0000-1000-0000-000000000001','{"periodos":[]}','f1580000-0000-0000-0000-0000000000c1');
insert into t_res select 'a transcrição nasce "a conferir"', (select estado='a conferir' from ppp_transcricoes);
insert into matriz_correcoes(linha_id, instancia, valor_matriz, valor_proposto, motivo, fonte, versao, autor_id)
  values ('RU-04','crps','ACEITA','NEGA','Acórdão recente da Junta','CRPS, acórdão conferido','2026-12-28','f1580000-0000-0000-0000-0000000000c1');
insert into t_res select 'a correção proposta fica na lista', (select count(*)=1 from matriz_correcoes);
do $$ begin insert into matriz_correcoes(linha_id, instancia, valor_matriz, valor_proposto, motivo, fonte, versao) values ('RU-04','crps','ACEITA','NEGA',' ','x','2026-12-28');
  insert into t_res values ('correção sem motivo é recusada', false);
  exception when check_violation then insert into t_res values ('correção sem motivo é recusada', true); end $$;
select set_config('request.jwt.claim.sub','f1580000-0000-0000-0000-0000000000a2',false) \g /dev/null
insert into t_res select 'colaborador inativo não vê transcrição, matriz nem correções',
  (select count(*)=0 from ppp_transcricoes) and (select count(*)=0 from matriz_agentes) and (select count(*)=0 from matriz_correcoes);
reset role;
-- a leitura segue o documento e as fichas juntadas levam também o pedido de PPP e a análise
insert into clientes(id, nome) values ('f1580000-0000-1000-0000-000000000002','Cliente Teste');
insert into analises_ia(cliente_id, titulo, texto, hash) values ('f1580000-0000-1000-0000-000000000001','PPP','t','h1580');
set role authenticated;
select set_config('request.jwt.claim.sub','f1580000-0000-0000-0000-0000000000a1',false) \g /dev/null
select juntar_fichas_tabelas('f1580000-0000-1000-0000-000000000001','f1580000-0000-1000-0000-000000000002') \g /dev/null
insert into t_res select 'juntar fichas leva a leitura do PPP e a análise à ficha de destino',
  (select cliente_id='f1580000-0000-1000-0000-000000000002' from ppp_transcricoes) and (select cliente_id='f1580000-0000-1000-0000-000000000002' from analises_ia where hash='h1580');
update anexos set caso_id=null where id='f1580000-0000-3000-0000-000000000001';
insert into t_res select 'mover o documento de caso muda a leitura', (select caso_id is null from ppp_transcricoes);
delete from anexos where id='f1580000-0000-3000-0000-000000000001';
insert into t_res select 'apagar o documento apaga a leitura', (select count(*)=0 from ppp_transcricoes);
reset role;
\set QUIET off
select case when ok then 'ok      ' else 'FALHOU  ' end || nome from t_res;
