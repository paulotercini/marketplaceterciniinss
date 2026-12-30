-- F1586 · Fila da leitura automática do PPP (view ppp_fila). Falha = linha "FALHOU".
\set QUIET on
insert into auth.users(id, email) values ('f1586000-0000-0000-0000-0000000000a1','a1585@teste'),('f1586000-0000-0000-0000-0000000000a2','b1585@teste');
delete from colaboradores where inicial in ('1','2');
insert into colaboradores(id, nome, inicial, cor, papel, ativo, so_leitura, auth_id) values
  ('f1586000-0000-0000-0000-0000000000c1','Um teste','1','#000','colaborador',true,false,'f1586000-0000-0000-0000-0000000000a1'),
  ('f1586000-0000-0000-0000-0000000000c2','Inativo teste','2','#000','colaborador',false,false,'f1586000-0000-0000-0000-0000000000a2');
insert into clientes(id, nome) values ('f1586000-0000-1000-0000-000000000001','Cliente Teste'),('f1586000-0000-1000-0000-000000000002','Cliente Teste');
insert into casos(id, cliente_id, titulo, fase) values ('f1586000-0000-2000-0000-000000000001','f1586000-0000-1000-0000-000000000001','Aposentadoria especial','escritorio'),
  ('f1586000-0000-2000-0000-000000000002','f1586000-0000-1000-0000-000000000002','Aposentadoria especial','encerrado');
insert into anexos(id, caso_id, cliente_id, nome, caminho, texto, ppp_nao_lido, ppp_pedido_em)
select ('f1586000-0000-3000-0000-0000000000'||n)::uuid, ('f1586000-0000-2000-0000-00000000000'||k)::uuid, ('f1586000-0000-1000-0000-00000000000'||k)::uuid, nome, 't/'||n||'.pdf', texto, nl, ped
from (values ('01',1,'PPP_Empresa Teste.pdf',null,null,null::timestamptz), ('02',1,'RG.pdf',null,null,null), ('03',1,'PPP.jpg',null,null,null),
  ('04',2,'PPP Empresa.pdf',null,null,null), ('05',1,'PPP em branco.pdf','Perfil Profissiográfico Previdenciário - PPP DADOS ADMINISTRATIVOS Data 01/01/2026',null,null), ('06',1,'PPP capa.pdf',null,'não é PPP',null),
  ('07',1,'digitalizacao.pdf',null,null,now()), ('08',1,'doc.pdf','Perfil Profissiográfico Previdenciário '||repeat('x',60)||' 01/02/2000 a 03/04/2005',null,null),
  ('09',1,'PPP lido.pdf',null,null,null), ('10',1,'PPP reler.pdf',null,null,now()+interval '1 minute'), ('11',1,'Anexo_ppproc.pdf',null,null,null),
  ('12',1,'PPP com crase.pdf','Perfil Profissiográfico Previdenciário 01/06/1998 à 20/04/1999',null,null), ('13',1,'PPP em ordem trocada.pdf','Perfil Profissiográfico Previdenciário'||repeat(' 01/06/1998',5),null,null),
  ('14',1,'Processo.pdf',repeat('x',450)||' Perfil Profissiográfico Previdenciário 01/06/1998 a 20/04/1999',null,null)) v(n,k,nome,texto,nl,ped);
insert into ppp_transcricoes(anexo_id, cliente_id, dados) select id, cliente_id, '{}' from anexos where nome in ('PPP lido.pdf','PPP reler.pdf') and id::text like 'f1586%';
create temp table t_res(nome text, ok bool); grant all on t_res to authenticated;
set role authenticated;
select set_config('request.jwt.claim.sub','f1586000-0000-0000-0000-0000000000a1',false) \g /dev/null
insert into t_res select 'a fila traz o PPP digitalizado, o de texto com período, o pedido à mão e a releitura; e nada mais',
  (select string_agg(right(id::text,2), ',' order by id) from ppp_fila where id::text like 'f1586%') is not distinct from '01,07,08,10,12,13';
do $$ begin delete from ppp_fila; insert into t_res values ('a fila é apenas leitura', false);
  exception when others then insert into t_res values ('a fila é apenas leitura', true); end $$;
select set_config('request.jwt.claim.sub','f1586000-0000-0000-0000-0000000000a2',false) \g /dev/null
insert into t_res select 'colaborador inativo não vê a fila', (select count(*)=0 from ppp_fila);
reset role;
select case when ok then 'PASSOU  ' else 'FALHOU  ' end || nome from t_res;
