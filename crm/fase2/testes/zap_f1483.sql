-- Regressão da F1483: com mencoes_desligadas = 'sim', só os avisos mantidos entram na tabela mencoes.
-- ⚠ banco de teste só.
\set QUIET on
create temp table r(k text, v boolean);
insert into colaboradores (nome, inicial, ativo) values ('Colaborador F1483', 'Z8', true);
create temp table eu as select id from colaboradores where nome = 'Colaborador F1483';
insert into mencoes (para_id, texto) select id, 'F1483 antes: @Fulano olhe' from eu;
insert into r select 'a1 sem a chave, a menção comum entra', exists (select 1 from mencoes where texto = 'F1483 antes: @Fulano olhe');
insert into config_app (chave, valor) values ('mencoes_desligadas', 'sim') on conflict (chave) do update set valor = 'sim';
insert into mencoes (para_id, texto) select id, t from eu, unnest(array[
  'F1483 depois: @Fulano olhe', 'Mensagem do cliente sem resposta há mais de 30 minutos. Confira a conversa.',
  '💡 Sugestão de resposta para Cliente Teste, acima do campo de escrever da conversa', '⏰ Retorno: responder Cliente Teste',
  '⏰ Prazo fatal em 30/12/2026: F1483', '🩺 Compareceu? Registre no caso F1483', '⚠ URGENTE · possível golpe: F1483',
  '💬 Paulo transferiu para você a conversa F1483', '📅 O cliente pediu para remarcar o atendimento F1483',
  '⚠ WhatsApp: a ponte está sem sinal desde F1483']) t;
insert into r select 'a2 menção comum e alertas automáticos não entram',
  not exists (select 1 from mencoes where texto in ('F1483 depois: @Fulano olhe', '⏰ Retorno: responder Cliente Teste')
                                        or texto like 'Mensagem do cliente sem resposta%' or texto like '💡 Sugestão%');
insert into r select 'a3 os seis avisos mantidos entram', (select count(*) from mencoes where texto like '%F1483%' and texto not like '%@Fulano%') = 6;
insert into r select 'a4 nada antigo some', exists (select 1 from mencoes where texto = 'F1483 antes: @Fulano olhe');
select k, case when v then 'ok' else 'FALHOU' end as resultado from r order by k;
