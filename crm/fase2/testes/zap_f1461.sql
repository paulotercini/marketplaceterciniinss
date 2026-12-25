-- Regressão da F1461: a foto do cadastro fica com o cliente dono da conversa do WhatsApp, e não com quem divide o telefone. ⚠ banco de teste só.
\set QUIET on
create temp table r(k text, v boolean);
insert into clientes (id, nome, telefone) values ('00000000-0000-0000-0000-000000146101', 'Cliente Teste Dono', '5500000000061'),
  ('00000000-0000-0000-0000-000000146102', 'Cliente Teste Mesmo Telefone', '(00) 00000-0061'), ('00000000-0000-0000-0000-000000146103', 'Cliente Teste Sem Conversa', '5500000000063');
update clientes set foto_url = 'zap/perfil/cli-' || id || '.jpg' where id::text like '%1461__';
insert into zap_conversas (telefone, cliente_id) values ('5500000000061', '00000000-0000-0000-0000-000000146101');
create temp view o as select id::text id from fotos_de_outro() x(id) where id::text like '%1461__';
insert into r select 'a1 apenas quem divide o telefone', (select array_agg(id) = array['00000000-0000-0000-0000-000000146102'] from o);
update zap_conversas set cliente_id = '00000000-0000-0000-0000-000000146102' where telefone = '5500000000061';
insert into r select 'a2 a conversa mudou de cliente: a foto acompanha', (select array_agg(id) = array['00000000-0000-0000-0000-000000146101'] from o);
insert into r select 'a3 anônimo sem acesso', not has_function_privilege('anon', 'public.fotos_de_outro()', 'EXECUTE');
select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
