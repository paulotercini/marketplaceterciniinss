-- F1562 · o clique em Oferecer grava a oferta e a mensagem juntas. ⚠ banco de teste só.
\set QUIET on
create temp table r(k text, v boolean);
insert into config_app (chave, valor) values ('zap_ia_espera', 'sim'), ('zap_plantao_url', 'http://x') on conflict (chave) do update set valor = excluded.valor;
insert into agenda_espera (id, nome, telefone, tipo, profs) values
 ('00000000-0000-0000-0000-0000000000e1', 'Cliente Teste', '5500000000001', '001', '{paulo}'),
 ('00000000-0000-0000-0000-0000000000e2', 'Cliente Teste Dois', '5500000000002', '001', '{paulo}');
create function pg_temp.o(ev text) returns jsonb language sql as $$ select jsonb_build_object('eventoId', ev, 'data', current_date + 8, 'inicio', '09:00', 'prof', 'paulo', 'tipo', '001', 'rotulo', 'r', 'ate', now() + interval '30 minutes') $$;
create function pg_temp.t(n int, ev text) returns text language plpgsql as $$ begin
  perform agenda_espera_enviar(('00000000-0000-0000-0000-0000000000e' || n)::uuid, pg_temp.o(ev), 'Boa tarde.'); return 'ok'; exception when others then return sqlerrm; end $$;
create temp view e1 as select estado, ofertas->-1 o from agenda_espera where id = '00000000-0000-0000-0000-0000000000e1';

insert into r select 'a1 envia', pg_temp.t(1, 'ev1') = 'ok';
insert into r select 'a2 mensagem criada e ligada à oferta', (select e.estado = 'oferta' and e.o->>'origem' = 'ia' and m.por_bot and m.direcao = 'saida' and m.texto = 'Boa tarde.'
  from e1 e join zap_mensagens m on m.id = (e.o->>'msg')::uuid and m.conversa_id = (e.o->>'conversa')::uuid);
insert into r select 'a3 vaga marcada como oferecida', (select estado = 'oferecida' from agenda_liberadas where evento_id = 'ev1');
insert into r select 'b1 não repete a oferta enviada', pg_temp.t(1, 'ev1') like '%já foi enviada%';
insert into r select 'b2 não oferece a mesma vaga a outra pessoa', pg_temp.t(2, 'ev1') like '%em oferta a outra pessoa%';
insert into r select 'b3 quem não recebeu continua aguardando', (select estado = 'aguardando' and ofertas = '[]' from agenda_espera where id = '00000000-0000-0000-0000-0000000000e2');
update zap_mensagens set status = 'erro' where id = (select (o->>'msg')::uuid from e1);
insert into r select 'c1 reenvia quando deu erro', pg_temp.t(1, 'ev1') = 'ok';
insert into r select 'c2 a oferta anterior fica anotada', (select jsonb_array_length(ofertas) = 2 and ofertas->0->>'resposta' = 'mensagem não enviada' from agenda_espera where id = '00000000-0000-0000-0000-0000000000e1');
update agenda_espera set estado = 'oferta', ofertas = jsonb_build_array(pg_temp.o('ev2')) where id = '00000000-0000-0000-0000-0000000000e2';
insert into r select 'd1 oferta antiga, sem mensagem, pode ser enviada', pg_temp.t(2, 'ev2') = 'ok';
update agenda_espera set telefone = null, estado = 'aguardando' where id = '00000000-0000-0000-0000-0000000000e2';
insert into r select 'd2 sem telefone, não oferece', pg_temp.t(2, 'ev3') like '%não tem telefone%' and not exists (select 1 from agenda_liberadas where evento_id = 'ev3');
insert into r select 'e1 anônimo não executa', not has_function_privilege('anon', 'public.agenda_espera_enviar(uuid,jsonb,text)', 'execute');
select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
