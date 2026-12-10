-- Pedido do Paulo (10.12.2026): fundir os casos do cliente d0bf2546 no caso da aposentadoria PcD (LC 142).
-- Destino = caso com tarefa no To Do (751addd6), regra de 28.11; recebe espécie, benefício, NB, protocolo e DER do caso PcD.
-- Os outros três viram casca encerrada com marca "fundido" (nada se apaga). Repetido no destino fica na origem (F844).
-- Cópia prévia: _bkp_san lote fundir-d0bf2546-20261210.
create temp table _orig(id uuid) on commit drop;
insert into _orig values ('378d7bb6-8df6-46e7-b946-2bb8657027b8'),('ca6310f6-fcdf-5a1a-bdc6-827192be977c'),('4df6fc2b-4616-59e6-83dd-39346b927f5b');

insert into _bkp_san(lote,tabela,linha_id,linha)
select 'fundir-d0bf2546-20261210','casos',c.id::text,to_jsonb(c) from casos c
 where c.id in (select id from _orig) or c.id='751addd6-689d-5994-bc06-35fff3364ba8'
on conflict do nothing;

update andamentos a set caso_id='751addd6-689d-5994-bc06-35fff3364ba8'
 where a.id in (select id from (select x.id, row_number() over (partition by coalesce(x.zap_mensagem_id::text, x.origem||'|'||x.origem_id, x.id::text) order by x.id) n
   from andamentos x where x.caso_id in (select id from _orig)) q where n=1)
   and not exists (select 1 from andamentos d where d.caso_id='751addd6-689d-5994-bc06-35fff3364ba8'
     and ((a.origem_id is not null and d.origem=a.origem and d.origem_id=a.origem_id)
       or (a.zap_mensagem_id is not null and d.zap_mensagem_id=a.zap_mensagem_id)));
update tarefas set caso_id='751addd6-689d-5994-bc06-35fff3364ba8' where caso_id in (select id from _orig);
update pagamentos set caso_id='751addd6-689d-5994-bc06-35fff3364ba8' where caso_id in (select id from _orig);
update andamento_tarefas set caso_id='751addd6-689d-5994-bc06-35fff3364ba8' where caso_id in (select id from _orig);
update meu_dia set caso_id='751addd6-689d-5994-bc06-35fff3364ba8' where caso_id in (select id from _orig);
update anexos set caso_id='751addd6-689d-5994-bc06-35fff3364ba8' where caso_id in (select id from _orig);
update eventos e set caso_id='751addd6-689d-5994-bc06-35fff3364ba8'
 where e.id in (select id from (select x.id, row_number() over (partition by x.tipo, x.data_hora order by x.id) n
   from eventos x where x.caso_id in (select id from _orig)) q where n=1)
   and not exists (select 1 from eventos d where d.caso_id='751addd6-689d-5994-bc06-35fff3364ba8' and d.tipo=e.tipo and d.data_hora=e.data_hora);
update atribuicoes x set caso_id='751addd6-689d-5994-bc06-35fff3364ba8'
 where (x.caso_id, x.colaborador_id) in (select distinct on (colaborador_id) caso_id, colaborador_id from atribuicoes where caso_id in (select id from _orig))
   and not exists (select 1 from atribuicoes d where d.caso_id='751addd6-689d-5994-bc06-35fff3364ba8' and d.colaborador_id=x.colaborador_id);

update casos d set beneficio=coalesce(d.beneficio,s.beneficio), especie=coalesce(d.especie,s.especie),
  nb=coalesce(d.nb,s.nb), der=coalesce(d.der,s.der), importante=true,
  protocolos=(select coalesce(jsonb_agg(distinct p),'[]') from jsonb_array_elements(coalesce(d.protocolos,'[]')||coalesce(s.protocolos,'[]')) p),
  processos=case when coalesce(jsonb_array_length(d.processos),0)=0 then s.processos else d.processos end
 from casos s where d.id='751addd6-689d-5994-bc06-35fff3364ba8' and s.id='378d7bb6-8df6-46e7-b946-2bb8657027b8';

update casos set fase='encerrado', encerrado_em=coalesce(encerrado_em,now()),
  arquivados=coalesce(arquivados,'{}')||jsonb_build_object('fundido',jsonb_build_object('em',now(),'por','774d9790-a100-47e8-bb4c-87084ad6bb6f','para','751addd6-689d-5994-bc06-35fff3364ba8'))
 where id in (select id from _orig);

insert into andamentos(caso_id,autor_id,texto,origem,origem_id,publico)
values ('751addd6-689d-5994-bc06-35fff3364ba8','774d9790-a100-47e8-bb4c-87084ad6bb6f',
 '⇄ Fundidos neste caso, a pedido do Paulo, os casos da aposentadoria PcD, da aposentadoria especial e do acerto de CNIS. Histórico, documentos e tarefas foram movidos; os antigos ficaram como casca encerrada.',
 'app','san:fundir-d0bf2546-20261210:destino',false)
on conflict do nothing;
