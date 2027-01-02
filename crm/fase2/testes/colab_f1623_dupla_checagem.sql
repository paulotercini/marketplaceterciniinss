-- F1623 · a perícia lida de anotação aguarda a segunda checagem; o pacote acompanha o cancelamento e o Desfazer
\set ON_ERROR_STOP 0
insert into colaboradores(id, nome, inicial, papel, ativo) select gen_random_uuid(), 'Paulo', 'P', 'admin', true where not exists (select 1 from colaboradores where lower(nome) = 'paulo');
insert into clientes(id, nome, telefone) values ('a1621000-0000-4000-8000-000000000001', 'Cliente Teste', '5500000000021');
insert into casos(id, cliente_id, titulo) values ('b1621000-0000-4000-8000-000000000001', 'a1621000-0000-4000-8000-000000000001', 'Caso teste');
insert into zap_conversas(id, telefone, cliente_id) values ('d1621000-0000-4000-8000-000000000001', '5500000000021', 'a1621000-0000-4000-8000-000000000001');
create temp view pac as select e.id ev, split_part(a.origem_id, ':', 1) tipo, a.texto, t.concluida_em from eventos e
  join andamentos a on a.caso_id = e.caso_id and a.origem_id like 'pacote:' || e.id || ':%' join andamento_tarefas t on t.andamento_id = a.id;
create temp table k as select (now() at time zone 'America/Sao_Paulo')::date + 20 d;
create function pg_temp.ts(h text, n int default 0) returns timestamptz language sql as $$ select (d + n + h::time) at time zone 'America/Sao_Paulo' from k $$;
create function pg_temp.ok(n text, c boolean) returns text language sql as $$ select case when c then 'PASSOU ' else 'FALHOU ' end || n $$;
create function pg_temp.st(i text) returns text language sql as $$ select status from eventos where id = i::uuid $$;
\set ev '''c1623000-0000-4000-8000-000000000001'''
\set caso '''b1621000-0000-4000-8000-000000000001'''

insert into eventos(id, caso_id, tipo, data_hora, obs) values (:ev, :caso, 'Perícia', pg_temp.ts('10:00'), 'Perícia agendada às 10h');
select pg_temp.ok('1 lida de anotação, mesmo com hora, nasce a confirmar', pg_temp.st(:ev) = 'a_confirmar');
select pg_temp.ok('2 nenhuma tarefa nasce antes da segunda verificação', (select count(*) from pac) = 0);
select pg_temp.ok('3 não entra na fila do assistente', not exists (select 1 from colaborador_fila where ref = :ev));
select pg_temp.ok('4 a IA do WhatsApp não recebe o evento', zap_ficha_contato('d1621000-0000-4000-8000-000000000001')->'eventos' = '[]'::jsonb);

insert into config_app(chave, valor) values ('evento_conferir_url', 'http://teste') on conflict (chave) do update set valor = excluded.valor;
select pg_temp.ok('4a o Claude é chamado uma vez, e não de novo enquanto responde', evento_conferir_vez() = 1 and evento_conferir_vez() = 0);
select pg_temp.ok('4b o Claude recebe o trecho, a data e os registros', evento_conferir_pegar(:ev)->>'hora' = '10:00' and evento_conferir_pegar(:ev) ? 'registros');
select evento_conferir_gravar(:ev, 'nao_agendada', null, 'falta agendar', null);
select pg_temp.ok('4c não agendada: segue sem efeito e não se confere de novo', pg_temp.st(:ev) = 'a_confirmar' and evento_conferir_vez() = 0 and (select count(*) from pac) = 0);
insert into andamentos(caso_id, origem, texto) values (:caso, 'app', 'Ficou agendada.');
select pg_temp.ok('4d anotação nova reabre a conferência', evento_conferir_vez() = 1);
select evento_conferir_gravar(:ev, 'agendada', null, 'a anotação informa', 'agendada às 10h');
select pg_temp.ok('4e sem hora no parecer, a hora lida permanece', (select data_hora from eventos where id = :ev) = pg_temp.ts('10:00'));
select pg_temp.ok('5 confirmada pelo Claude: cria o pacote e entra na fila', (select count(*) from pac where concluida_em is null) = 2 and exists (select 1 from colaborador_fila where ref = :ev));
select pg_temp.ok('6 confirmada, a IA recebe o evento', jsonb_array_length(zap_ficha_contato('d1621000-0000-4000-8000-000000000001')->'eventos') = 1);
update eventos set status = 'a_confirmar' where id = :ev;
select pg_temp.ok('7 Desfazer da confirmação deixa o pacote sem efeito', (select count(*) from pac where concluida_em is not null and texto like '✕%') = 2);
update eventos set status = 'agendada' where id = :ev;

update eventos set status = 'cancelada' where id = :ev;
select pg_temp.ok('8 cancelada encerra as tarefas e marca as anotações', (select count(*) from pac where tipo = 'pacote' and concluida_em is not null and texto like '✕ Sem efeito%') = 2);
update eventos set status = 'agendada' where id = :ev;
select pg_temp.ok('9 Desfazer reabre as tarefas e limpa as anotações', (select count(*) from pac where tipo = 'pacote' and concluida_em is null and texto not like '✕%') = 2);
update eventos set data_hora = pg_temp.ts('10:00', 7) where id = :ev;
select pg_temp.ok('10 outra data: as antigas sem efeito, as novas abertas', (select count(*) from pac where tipo = 'pacote' and texto like '✕%' and concluida_em is not null) = 2 and (select count(*) from pac where tipo = 'pacote' and texto not like '✕%' and concluida_em is null) = 2);
update andamento_tarefas set concluida_em = now() - interval '1 hour' where id = (select t.id from andamento_tarefas t join andamentos a on a.id = t.andamento_id where a.texto not like '✕%' and a.origem_id like 'pacote:c1623000%' limit 1);
update eventos set status = 'cancelada' where id = :ev;
update eventos set status = 'agendada' where id = :ev;
select pg_temp.ok('11 a tarefa já concluída pela equipe continua concluída', (select count(*) from pac where tipo = 'pacote' and texto not like '✕%' and concluida_em is null) = 1);

insert into eventos(id, caso_id, tipo, data_hora, obs) values ('c1623000-0000-4000-8000-000000000002', :caso, 'Perícia', pg_temp.ts('11:00', 30), 'Perícia remarcada para 11h');
select pg_temp.ok('12 a remarcação não confirmada não cancela a perícia vigente', pg_temp.st(:ev) = 'agendada');
update eventos set status = 'agendada' where id = 'c1623000-0000-4000-8000-000000000002';
select pg_temp.ok('13 a remarcação confirmada cancela a anterior', pg_temp.st(:ev) = 'cancelada');

insert into andamentos(caso_id, origem, texto) select :caso, 'pat', 'Avaliação social agendada para ' || to_char(d, 'DD/MM/YYYY') || ' 14:20' from k;
insert into eventos(id, caso_id, tipo, data_hora, obs) values ('c1623000-0000-4000-8000-000000000003', :caso, 'Avaliação social', pg_temp.ts('14:20'), 'avaliação social às 14h20');
select pg_temp.ok('14 o portal com a mesma data e hora vale como segunda checagem', pg_temp.st('c1623000-0000-4000-8000-000000000003') = 'agendada');
insert into eventos(id, caso_id, tipo, data_hora, obs) values ('c1623000-0000-4000-8000-000000000004', :caso, 'Avaliação social', pg_temp.ts('00:00'), 'avaliação social, sem hora');
select pg_temp.ok('15 sem hora no dia que já tem evento: nasce cancelada', pg_temp.st('c1623000-0000-4000-8000-000000000004') = 'cancelada');

insert into eventos(id, caso_id, tipo, data_hora, obs) values ('c1623000-0000-4000-8000-000000000005', :caso, 'Audiência', pg_temp.ts('09:00'), 'audiência às 9h');
insert into eventos(id, caso_id, tipo, data_hora) values ('c1623000-0000-4000-8000-000000000006', :caso, 'Audiência', pg_temp.ts('09:00'));
select pg_temp.ok('16 o registro do portal ou da pessoa substitui o que aguardava', pg_temp.st('c1623000-0000-4000-8000-000000000006') = 'agendada' and pg_temp.st('c1623000-0000-4000-8000-000000000005') = 'cancelada');
insert into eventos(id, caso_id, tipo, data_hora, obs) values ('c1623000-0000-4000-8000-000000000007', :caso, 'Audiência', pg_temp.ts('00:00', 5), 'audiência, sem hora');
select evento_conferir_gravar('c1623000-0000-4000-8000-000000000007', 'agendada', '13:30', 'hora em outra anotação', null);
select pg_temp.ok('17 a hora achada pelo Claude completa o evento sem hora', (select data_hora from eventos where id = 'c1623000-0000-4000-8000-000000000007') = pg_temp.ts('13:30', 5) and pg_temp.st('c1623000-0000-4000-8000-000000000007') = 'agendada');

-- F1624 · a perícia da agenda volta à verificação quando o caso muda
insert into casos(id, cliente_id, titulo) values ('b1624000-0000-4000-8000-000000000001', 'a1621000-0000-4000-8000-000000000001', 'Caso teste 2');
\set e8 '''c1624000-0000-4000-8000-000000000008'''
\set c2 '''b1624000-0000-4000-8000-000000000001'''
update eventos set status = 'cancelada' where caso_id = :caso and status in ('agendada', 'a_confirmar');
insert into andamentos(id, caso_id, origem, texto) values ('d1624000-0000-4000-8000-000000000001', :c2, 'app', 'Agendar a perícia.');
insert into eventos(id, caso_id, tipo, data_hora, obs) values (:e8, :c2, 'Perícia', pg_temp.ts('10:00'), 'Perícia às 10h');
select pg_temp.ok('18 duas chamadas não se repetem para o mesmo texto', evento_conferir_vez() = 1 and evento_conferir_gravar(:e8, 'agendada', '11:00', 'm', 't') = 'agendada' and evento_conferir_vez() = 0);
select pg_temp.ok('19 a hora do registro mais recente prevalece sobre a lida', (select data_hora from eventos where id = :e8) = pg_temp.ts('11:00'));
update andamentos set texto = texto || ' (A): desmarcada pelo INSS.' where id = 'd1624000-0000-4000-8000-000000000001';
select pg_temp.ok('20 a resposta na mesma anotação reabre a verificação', evento_conferir_vez() = 1 and evento_conferir_pegar(:e8) is not null and pg_temp.st(:e8) = 'agendada');
select evento_conferir_gravar(:e8, 'duvida', null, 'm', null);
select pg_temp.ok('21 a dúvida não retira a perícia da agenda', pg_temp.st(:e8) = 'agendada');
select evento_conferir_gravar(:e8, 'nao_agendada', null, 'desmarcada', 'desmarcada pelo INSS');
select pg_temp.ok('22 desmarcada: sai da agenda e as tarefas ficam sem efeito', pg_temp.st(:e8) = 'a_confirmar' and (select conferencia ? 'era_agendada' from eventos where id = :e8)
  and (select count(*) from pac where ev = :e8 and concluida_em is null) = 0 and zap_ficha_contato('d1621000-0000-4000-8000-000000000001')->'eventos' = '[]'::jsonb);
update eventos set status = 'agendada' where id = :e8;
update andamentos set texto = texto || ' Outra perícia.' where id = 'd1624000-0000-4000-8000-000000000001';
select pg_temp.ok('23 a pessoa confirmou contra o parecer: a decisão dela prevalece', evento_conferir_vez() = 0);
update eventos set conferencia = jsonb_build_object('em', now(), 'veredito', 'agendada', 'quando', data_hora), data_hora = pg_temp.ts('16:00') where id = :e8;
select evento_conferir_gravar(:e8, 'agendada', '11:00', 'm', 't');
select pg_temp.ok('24 a hora alterada pela pessoa não muda', (select data_hora from eventos where id = :e8) = pg_temp.ts('16:00'));
update eventos set status = 'cancelada' where id = :e8;
insert into eventos(id, caso_id, tipo, data_hora) values ('c1624000-0000-4000-8000-000000000009', :c2, 'Perícia', pg_temp.ts('09:00', 9));
select pg_temp.ok('25 o registro da pessoa ou do portal não vai à verificação', evento_conferir_vez() = 0);
