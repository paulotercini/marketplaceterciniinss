-- Auditoria de documentos trocados entre casos (08.12.2026), grupos 1 a 4 aprovados pelo Paulo.
-- Só move andamentos/anexos, corrige nb/processo e encerra 2 cascas fundidas; nada é apagado.
-- Cópia prévia: _bkp_san lote auditoria-20261208. Repetido no destino fica na origem (F844).
create temp table _mv(item uuid, destino uuid);
insert into _mv values
('6fe4bc18-3d76-4991-86aa-5f83eca6834c','8bd21864-dfa8-53b7-8434-d29556914e75'),('b6eca7aa-60ac-47a6-b1f1-d7cb1560d689','8bd21864-dfa8-53b7-8434-d29556914e75'),('c1156761-d89b-4230-ba00-b8a04459033f','8bd21864-dfa8-53b7-8434-d29556914e75'),('43b8ea22-9f97-4433-a594-b85d11bab060','8bd21864-dfa8-53b7-8434-d29556914e75'),('6baebcbf-f8ac-4a43-b195-368660b981b9','8bd21864-dfa8-53b7-8434-d29556914e75'),('e1bd0876-60c9-4edb-a3df-9076231b8cce','8bd21864-dfa8-53b7-8434-d29556914e75'),('a004eb8f-663b-40d8-9613-f56decfa9899','8bd21864-dfa8-53b7-8434-d29556914e75'),('0e9b9d55-25d9-578d-9471-2801c2995d1b','8bd21864-dfa8-53b7-8434-d29556914e75'),('b068fdec-e259-5f7f-94c0-3eda66af8961','8bd21864-dfa8-53b7-8434-d29556914e75'),('eea1d75a-c55e-5065-aa2d-c42e93417511','8bd21864-dfa8-53b7-8434-d29556914e75'),('fafc8764-16fe-567a-9c39-b4217177318c','8bd21864-dfa8-53b7-8434-d29556914e75'),
('726636c1-cfbb-45d8-bed6-24a154683a7c','9eb2833c-c5cc-5850-bba9-6634a3d18390'),('8b859f32-74d0-475a-9ca1-07bace0510be','9eb2833c-c5cc-5850-bba9-6634a3d18390'),
('8464aa92-c423-432a-b9b4-e34e60e6e50f','dc0e7fb7-e14a-528b-92b0-84983c27dfcf'),('8a2eab26-6ce2-49db-ad01-4f7cd689dfe6','dc0e7fb7-e14a-528b-92b0-84983c27dfcf'),
('b0f2f885-532a-4a94-9a19-1a89ba0c0459','9fb42f41-9c1f-55f9-bacd-a4fe5c85c038');
insert into _mv select id,'3e695ad7-f332-58db-9498-df2c1a9a38c7' from andamentos where caso_id='68d95a22-485e-43fe-9ee9-1e58ae19fda0';
insert into _mv select id,'855e85ca-a4d4-5012-83b0-a0853c736962' from andamentos where caso_id='22bd884f-41d0-4571-adaa-3ec1e447a476';
create temp table _ok as select m.* from _mv m join andamentos a on a.id=m.item
 where a.origem_id is null or not exists(select 1 from andamentos b where b.caso_id=m.destino and b.origem=a.origem and b.origem_id=a.origem_id);
update anexos x set caso_id=m.destino from _ok m where x.andamento_id=m.item;
update andamentos a set caso_id=m.destino from _ok m where a.id=m.item;
update anexos set caso_id='3e695ad7-f332-58db-9498-df2c1a9a38c7' where caso_id='68d95a22-485e-43fe-9ee9-1e58ae19fda0' and andamento_id is null;
update anexos set caso_id='855e85ca-a4d4-5012-83b0-a0853c736962' where caso_id='22bd884f-41d0-4571-adaa-3ec1e447a476' and andamento_id is null;
-- nota mista: copiada ao caso BPC, original mantido
insert into andamentos(caso_id,autor_id,texto,origem,origem_id,publico)
select 'daa9748c-b529-525c-a56c-ad8a47e22cfc','774d9790-a100-47e8-bb4c-87084ad6bb6f','🔎 Auditoria (08.12.2026): cópia da nota do caso judicial do auxílio-acidente, cujo trecho LOAS (Ref. 87/7236183246) pertence a este caso. '||texto,'app','san:auditoria-20261208:copia:'||id,false from andamentos where id='333f83e0-6ca8-5e5d-8379-fc2c1f1d6bf5';
update casos set nb='7171718620', protocolos=protocolos-'1857538205', crps_nups=crps_nups-'44234327598202651' where id='1543d0ea-3b88-5ee8-bc54-a185177afb03';
update casos set nb='2145567890', protocolos=protocolos-'50291758820254036100' where id='b47f9e25-2aab-5af9-9ccd-e89ed30450ae';
update casos set processo='5000370-80.2026.4.03.6136', nb='2421005170', nbs=coalesce(nbs,'[]')||'["6123046270"]' where id='3e695ad7-f332-58db-9498-df2c1a9a38c7';
update casos set processo=null where id='6739b1de-c38f-5d44-afb1-f61c7fa855f9';
update casos set processo='5000798-47.2025.4.03.6314', nb='7176692522' where id='855e85ca-a4d4-5012-83b0-a0853c736962';
update casos set encerrado_em=now(), arquivados=coalesce(arquivados,'{}')||jsonb_build_object('fundido',jsonb_build_object('em',now(),'por','774d9790-a100-47e8-bb4c-87084ad6bb6f','para',case id when '68d95a22-485e-43fe-9ee9-1e58ae19fda0' then '3e695ad7-f332-58db-9498-df2c1a9a38c7' else '855e85ca-a4d4-5012-83b0-a0853c736962' end)) where id in ('68d95a22-485e-43fe-9ee9-1e58ae19fda0','22bd884f-41d0-4571-adaa-3ec1e447a476');
update casos c set nb=v.nb from (values ('d3a25134','1928598177'),('7c36fce8','2335339006'),('fe537f99','7242495289'),('bf9d846e','2103671672'),('b4363a0b','2447300942'),('d1b5ec82','2128833048'),('b1339507','7185887080'),('0198d4b7','1751462380'),('6c74a0eb','1894912109'),('6ee852a0','1652745499'),('9dda8439','1652745499'),('9fe66915','7282802263'),('2be2717e','2411036080'),('a05eb31f','1968097284'),('1b56e869','2142126906')) v(p,nb)
 where c.id::text like v.p||'%' and coalesce(c.nb,'')='' and c.encerrado_em is null;
insert into andamentos(caso_id,autor_id,texto,origem,origem_id,publico)
select id,'774d9790-a100-47e8-bb4c-87084ad6bb6f'::uuid,'🔎 Auditoria de documentos trocados entre casos (08.12.2026, decisão do Paulo): '||m,'app','san:auditoria-20261208:'||id,false from (values
('7205fa57-d6c2-5c9e-8814-774691450861'::uuid,'andamentos do MS 5032313-29.2026 e do NUP 44236.965532/2025-62 foram levados ao caso que tem esses números; cópias já existentes lá ficaram aqui.'),
('8bd21864-dfa8-53b7-8434-d29556914e75','recebidos andamentos do MS 5032313-29.2026 que estavam no caso do outro recurso.'),
('e4d81e22-476f-5291-b65b-b838a7582005','sentença e tarefa do processo 5000015-21.2026 foram levadas ao caso judicial.'),
('9eb2833c-c5cc-5850-bba9-6634a3d18390','recebidas a sentença de 08/10/2026 e a tarefa de recurso que estavam no caso INSS.'),
('48c51727-595c-5a8c-8542-7a7e20df559a','movimentos do PJe do processo 5000205-18.2025 foram levados ao caso judicial.'),
('dc0e7fb7-e14a-528b-92b0-84983c27dfcf','recebidos movimentos do PJe que estavam no caso do CRPS.'),
('376ff94b-d404-5297-8689-fbbfc5139fbf','movimento do PJe do processo 5001277-06.2026 levado ao caso judicial.'),
('9fb42f41-9c1f-55f9-bacd-a4fe5c85c038','recebido movimento do PJe que estava no caso INSS.'),
('1543d0ea-3b88-5ee8-bc54-a185177afb03','NB corrigido de 2145567890 (pensão) para 7171718620 (BPC); NUP 44234327598202651 e protocolo 1857538205 retirados, pois pertencem ao recurso da consignação na pensão.'),
('b47f9e25-2aab-5af9-9ccd-e89ed30450ae','NB corrigido de 7171718620 (BPC) para 2145567890 (pensão consignada objeto do recurso); CNJ 5029175-88.2025 retirado dos protocolos, pois é o MS do caso BPC.'),
('3e695ad7-f332-58db-9498-df2c1a9a38c7','processo corrigido de 1000558-59.2016 (ação extinta) para 5000370-80.2026.4.03.6136; NB 242.100.517-0, com o 612.304.627-0 mantido em NBs. Recebido o caso duplicado 68d95a22.'),
('6739b1de-c38f-5d44-afb1-f61c7fa855f9','retirado o CNJ 5000351-74.2026, que é a ação do caso judicial; o recurso segue o NUP 44233313900202512.'),
('855e85ca-a4d4-5012-83b0-a0853c736962','recebidos o processo 5000798-47.2025, o NB 717.669.252-2 e o conteúdo do caso duplicado 22bd884f.')
) v(id,m)
union all select c.id,'774d9790-a100-47e8-bb4c-87084ad6bb6f'::uuid,'🔎 Auditoria de documentos trocados entre casos (08.12.2026, decisão do Paulo): NB de origem '||c.nb||' lançado, conferido no Drive ou no e-Recursos.','app','san:auditoria-20261208:nb:'||c.id,false
 from casos c where c.id::text like any(array['d3a25134%','7c36fce8%','fe537f99%','bf9d846e%','b4363a0b%','d1b5ec82%','b1339507%','0198d4b7%','6c74a0eb%','6ee852a0%','9dda8439%','9fe66915%','2be2717e%','a05eb31f%','1b56e869%']);
