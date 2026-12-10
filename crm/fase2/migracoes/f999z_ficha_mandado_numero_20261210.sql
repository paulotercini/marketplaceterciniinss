-- Correção da organização de 08.12.2026: a sincronização do To Do devolveu ao caso do mandado de segurança (107d5038) o número da ação de 2019.
-- Volta o número do MS e marca o número de 2019 como levado ao caso d52a016a (F220), para não voltar.
update casos set processo='1002610-13.2025.8.26.0368',
       processos=case when processos @> '[{"numero":"1002610-13.2025.8.26.0368"}]' then processos
                      else '[{"nosso":true,"numero":"1002610-13.2025.8.26.0368","acompanhar":true}]'::jsonb||coalesce(processos,'[]') end,
       arquivados=coalesce(arquivados,'{}')||jsonb_build_object('mov:proc:10012071920198260368',jsonb_build_object('em',now(),'por','774d9790-a100-47e8-bb4c-87084ad6bb6f','para','d52a016a-2ae4-56b6-98e9-42590f373235'))
 where id='107d5038-be26-5974-83e7-74023cd3816a';
insert into andamentos(caso_id,autor_id,texto,origem,origem_id,publico)
values ('107d5038-be26-5974-83e7-74023cd3816a','774d9790-a100-47e8-bb4c-87084ad6bb6f'::uuid,'🔎 Correção (10.12.2026): a sincronização do To Do havia trazido de volta o número 1001207-19.2019, da ação de aposentadoria. O caso volta ao mandado de segurança 1002610-13.2025.8.26.0368, e o número de 2019 fica marcado como pertencente ao caso d52a016a.','app','san:edson-20261210:107d5038',false);
