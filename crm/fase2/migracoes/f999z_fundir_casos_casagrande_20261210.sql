-- Fusão de dois casos do mesmo cliente com o mesmo processo e o mesmo NB (auditoria de 08.12.2026; autorização do Paulo em 10.12.2026).
-- Fica o caso bdea4190 (lista Judicial do To Do, processos já levados a ele em 28.11); o caso f294ec0c é encerrado como fundido.
-- A tarefa do To Do do caso fundido continua aberta: o que ela trouxer vai ao destino (F221). Cópia: _bkp_san lote casagrande-20261210.
update anexos x set andamento_id=b.id
  from andamentos a, andamentos b
 where x.caso_id='f294ec0c-a337-58e4-b66f-f3144074dd80' and x.andamento_id=a.id and a.origem_id is not null
   and b.caso_id='bdea4190-b473-5c80-882c-cc6cdd126abd' and b.origem=a.origem and b.origem_id=a.origem_id;
update andamentos a set caso_id='bdea4190-b473-5c80-882c-cc6cdd126abd'
 where a.caso_id='f294ec0c-a337-58e4-b66f-f3144074dd80'
   and (a.origem_id is null or not exists(select 1 from andamentos b where b.caso_id='bdea4190-b473-5c80-882c-cc6cdd126abd' and b.origem=a.origem and b.origem_id=a.origem_id));
update anexos set caso_id='bdea4190-b473-5c80-882c-cc6cdd126abd' where caso_id='f294ec0c-a337-58e4-b66f-f3144074dd80';
update tarefas set caso_id='bdea4190-b473-5c80-882c-cc6cdd126abd' where caso_id='f294ec0c-a337-58e4-b66f-f3144074dd80';
update casos d set etapa=coalesce(d.etapa,s.etapa), todo_prazo=coalesce(d.todo_prazo,s.todo_prazo)
  from casos s where d.id='bdea4190-b473-5c80-882c-cc6cdd126abd' and s.id='f294ec0c-a337-58e4-b66f-f3144074dd80';
update casos set fase='encerrado', encerrado_em=now(),
       arquivados=coalesce(arquivados,'{}')||jsonb_build_object('fundido',jsonb_build_object('em',now(),'por','774d9790-a100-47e8-bb4c-87084ad6bb6f','para','bdea4190-b473-5c80-882c-cc6cdd126abd'))
 where id='f294ec0c-a337-58e4-b66f-f3144074dd80';
insert into andamentos(caso_id,autor_id,texto,origem,origem_id,publico)
select v.id,'774d9790-a100-47e8-bb4c-87084ad6bb6f'::uuid,'🔎 Fusão de casos (10.12.2026, autorização do Paulo): '||v.m,'app','san:casagrande-20261210:'||v.id,false from (values
('bdea4190-b473-5c80-882c-cc6cdd126abd'::uuid,'este caso recebeu os andamentos, documentos e tarefas do caso f294ec0c, que tratava do mesmo processo 1002185-93.2019.8.26.0368 e do mesmo NB 182.872.609-2. Andamentos já existentes aqui ficaram no caso de origem.'),
('f294ec0c-a337-58e4-b66f-f3144074dd80','fundido no caso bdea4190 (mesmo processo e mesmo NB). A tarefa do To Do deste caso continua aberta; o que ela trouxer passa ao caso bdea4190.')
) v(id,m);
