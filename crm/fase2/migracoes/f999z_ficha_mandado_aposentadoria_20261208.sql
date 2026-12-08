-- Ficha com dois casos (08.12.2026, pedido do Paulo): aposentadoria (ação de 2019, encerrada) e mandado de segurança.
-- O caso com tarefa do To Do (107d5038) trata do MS; recebe o MS do caso só do CRM (c80fd596, encerrado como fundido).
-- A ação de aposentadoria 1001207-19.2019 e seus documentos vão ao caso encerrado d52a016a. Cópia: _bkp_san lote edson-20261208.
update anexos set caso_id='d52a016a-2ae4-56b6-98e9-42590f373235' where caso_id='107d5038-be26-5974-83e7-74023cd3816a';
update andamentos set caso_id='d52a016a-2ae4-56b6-98e9-42590f373235'
 where caso_id='107d5038-be26-5974-83e7-74023cd3816a' and origem='pje' and regexp_replace(texto,'\D','','g') like '%10012071920198260368%';
update casos d set processo=s.processo, processos=s.processos, pje_link=s.pje_link, pje_links=s.pje_links, classe_judicial=s.classe_judicial, orgao_judicial=s.orgao_judicial,
 nb='1800319433', beneficio='Aposentadoria por tempo de contribuição (ação de 2019, acordo homologado)'
 from casos s where d.id='d52a016a-2ae4-56b6-98e9-42590f373235' and s.id='107d5038-be26-5974-83e7-74023cd3816a';
update andamentos a set caso_id='107d5038-be26-5974-83e7-74023cd3816a'
 where a.caso_id='c80fd596-50d3-4e83-ac07-c45ea496af29'
 and (a.origem_id is null or not exists(select 1 from andamentos b where b.caso_id='107d5038-be26-5974-83e7-74023cd3816a' and b.origem=a.origem and b.origem_id=a.origem_id));
update anexos set caso_id='107d5038-be26-5974-83e7-74023cd3816a' where caso_id='c80fd596-50d3-4e83-ac07-c45ea496af29';
update casos d set processo=s.processo, processos=s.processos, pje_link=s.pje_link, pje_links=s.pje_links, classe_judicial=s.classe_judicial, orgao_judicial=s.orgao_judicial,
 etapa=s.etapa, beneficio=s.beneficio, nb=null, nbs='[]'
 from casos s where d.id='107d5038-be26-5974-83e7-74023cd3816a' and s.id='c80fd596-50d3-4e83-ac07-c45ea496af29';
update casos set encerrado_em=now(), arquivados=coalesce(arquivados,'{}')||jsonb_build_object('fundido',jsonb_build_object('em',now(),'por','774d9790-a100-47e8-bb4c-87084ad6bb6f','para','107d5038-be26-5974-83e7-74023cd3816a'))
 where id='c80fd596-50d3-4e83-ac07-c45ea496af29';
insert into andamentos(caso_id,autor_id,texto,origem,origem_id,publico)
select v.id,'774d9790-a100-47e8-bb4c-87084ad6bb6f'::uuid,'🔎 Organização da ficha (08.12.2026, pedido do Paulo): '||v.m,'app','san:edson-20261208:'||v.id,false from (values
('107d5038-be26-5974-83e7-74023cd3816a'::uuid,'este caso, ligado à tarefa do To Do, é o mandado de segurança 1002610-13.2025.8.26.0368 contra a exoneração, com o cumprimento provisório 0001299-67.2026. Recebeu andamentos e documentos do caso c80fd596. A ação de aposentadoria de 2019 e o NB 180.031.943-3 foram ao caso da aposentadoria.'),
('c80fd596-50d3-4e83-ac07-c45ea496af29','fundido no caso 107d5038, que tem a tarefa do To Do; o NB 180.031.943-3 não pertence ao mandado de segurança.'),
('d52a016a-2ae4-56b6-98e9-42590f373235','caso da aposentadoria por tempo de contribuição: ação 1001207-19.2019.8.26.0368 contra o INSS, acordo homologado, arquivada em 2021, NB 180.031.943-3. Recebeu os documentos e os andamentos do e-SAJ dessa ação.')
) v(id,m);
