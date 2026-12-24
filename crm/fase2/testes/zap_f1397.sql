-- F1397 · a estrela do caso acesa por anotação guarda a origem; mudada por quem não informa a origem (To Do, lote, listas), vale como à mão.
-- ⚠ banco de teste só.
\set QUIET on
create temp table r(k text, v boolean);
create temp table k(id uuid);
with c as (insert into clientes (nome) values ('Cliente Teste') returning id) , x as (insert into casos (cliente_id, titulo) select id, 'Caso Teste' from c returning id) insert into k select id from x;
create temp view kv as select c.* from casos c where c.id = (select id from k);

update casos set importante = true, importante_por = 'anotacao' where id = (select id from k);
insert into r select 'a1 acesa por anotação guarda a origem', (select importante and importante_por = 'anotacao' from kv);
update casos set titulo = 'Caso Teste 2', importante = true where id = (select id from k);
insert into r select 'a2 gravar o mesmo valor não apaga a origem', (select importante_por = 'anotacao' from kv);
update casos set importante = false where id = (select id from k);
insert into r select 'b1 apagada pelo To Do limpa a origem', (select not importante and importante_por is null from kv);
update casos set importante = true where id = (select id from k);
insert into r select 'b2 acesa pelo To Do vale como à mão', (select importante and importante_por is null from kv);

select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
