-- Área de oito casos sem NB cuja matéria não é previdenciária (auditoria de 08.12.2026; decisão do Paulo em 10.12.2026). Cópia: _bkp_san lote area-20261210.
update casos set area='tributaria' where id='9eb2833c-c5cc-5850-bba9-6634a3d18390';
update casos set area='civil' where id in ('f246d723-df5d-46c6-8cf2-a90459c63dba','f9dff965-db82-4264-969e-9dffb5fef8f6','107d5038-be26-5974-83e7-74023cd3816a',
  'e4f7638b-f02b-594e-bbe7-eacefcbbe5fa','bc21ba3e-3d4f-4c57-a0e1-8b6e81ad05ef','a3efa13d-a655-4bd4-905c-98226019e663','096dfcd1-750d-5251-a541-0c675fed290f');
insert into andamentos(caso_id,autor_id,texto,origem,origem_id,publico)
select id,'774d9790-a100-47e8-bb4c-87084ad6bb6f'::uuid,'🔎 Área do caso alterada de previdenciária para '||case area when 'tributaria' then 'tributária' else 'cível' end||' (10.12.2026, decisão do Paulo na auditoria de casos sem NB).','app','san:area-20261210:'||id,false
  from casos where id in ('9eb2833c-c5cc-5850-bba9-6634a3d18390','f246d723-df5d-46c6-8cf2-a90459c63dba','f9dff965-db82-4264-969e-9dffb5fef8f6','107d5038-be26-5974-83e7-74023cd3816a',
  'e4f7638b-f02b-594e-bbe7-eacefcbbe5fa','bc21ba3e-3d4f-4c57-a0e1-8b6e81ad05ef','a3efa13d-a655-4bd4-905c-98226019e663','096dfcd1-750d-5251-a541-0c675fed290f');
