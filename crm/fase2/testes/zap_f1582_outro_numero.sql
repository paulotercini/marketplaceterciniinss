-- F1582: a mensagem vai a outro número do cliente e o número troca na ficha. Falha = linha "FALHOU".
\set QUIET on
create or replace function public.exigir_colaborador_ativo() returns void language sql as 'select';
create or replace function public.sou_ativo() returns boolean language sql as 'select true';
create temp table t_res(nome text, ok bool);
insert into clientes (id, nome, telefone, telefones) values
  ('00000000-0000-0000-0000-0000000f1582', 'Cliente Teste', '5500000001', '[{"numero":"5500000001","zap":true},{"numero":"5500000002","obs":"recado","zap":false}]'),
  ('00000000-0000-0000-0000-0000000f1583', 'Cliente Teste Dois', '5500000003', '[]'),
  ('00000000-0000-0000-0000-0000000f1584', 'Cliente Teste Tres', '5500000009', '[]');
insert into zap_conversas (id, telefone, cliente_id) values
  ('00000000-0000-0000-0000-00000000c001', '555500000001', '00000000-0000-0000-0000-0000000f1582'),
  ('00000000-0000-0000-0000-00000000c002', '555500000003', '00000000-0000-0000-0000-0000000f1583');
insert into zap_mensagens (id, conversa_id, direcao, por_bot, texto, status, enviar_em) values
  ('00000000-0000-0000-0000-00000000a001', '00000000-0000-0000-0000-00000000c001', 'saida', true, 'falhou', 'erro', null),
  ('00000000-0000-0000-0000-00000000a002', '00000000-0000-0000-0000-00000000c001', 'saida', true, 'depois', 'agendada', now() + interval '1 day'),
  ('00000000-0000-0000-0000-00000000a003', '00000000-0000-0000-0000-00000000c002', 'saida', true, 'agendada só', 'agendada', now() + interval '1 day'),
  ('00000000-0000-0000-0000-00000000a004', '00000000-0000-0000-0000-00000000c002', 'saida', true, 'lida', 'lida', null);
grant all on t_res to authenticated;
set role authenticated;   -- as políticas valem: a função roda com a permissão de quem chama
create temp table r as select zap_outro_numero('00000000-0000-0000-0000-00000000a001', '(55) 0000-0002') j;
insert into t_res select 'número que já estava na ficha assume e o antigo sai', telefone = '5500000002' and telefones = '[{"obs":"recado","zap":true,"numero":"5500000002"}]'
  from clientes where id = '00000000-0000-0000-0000-0000000f1582';
insert into t_res select 'a cópia espera 30 segundos na conversa nova', count(*) = 1 from zap_mensagens, r
  where id = (j->>'copia')::uuid and conversa_id = (j->>'conversa')::uuid and status = 'agendada' and texto = 'falhou' and enviar_em between now() and now() + interval '31 seconds';
insert into t_res select 'a agendada muda de conversa sem mudar a data', conversa_id = (j->>'conversa')::uuid and enviar_em > now() + interval '23 hours'
  from zap_mensagens, r where id = '00000000-0000-0000-0000-00000000a002';
insert into t_res select 'nada fica para sair ao número antigo, a falha fica no histórico', count(*) = 1 and min(status) = 'erro' from zap_mensagens where conversa_id = '00000000-0000-0000-0000-00000000c001';
insert into t_res select 'conversa antiga sem resposta é encerrada', status = 'resolvida' from zap_conversas where id = '00000000-0000-0000-0000-00000000c001';
insert into t_res select 'número de outro cliente pergunta antes e não grava', zap_outro_numero('00000000-0000-0000-0000-00000000a003', '5500000009')->>'outro' = 'Cliente Teste Tres'
  and (select telefone from clientes where id = '00000000-0000-0000-0000-0000000f1583') = '5500000003';
create temp table r2 as select zap_outro_numero('00000000-0000-0000-0000-00000000a003', '5500000004') j;
insert into t_res select 'número novo entra no lugar do antigo; a agendada não ganha cópia', c.telefone = '5500000004' and jsonb_array_length(c.telefones) = 1 and j->>'copia' is null
  and (select count(*) from zap_mensagens where texto = 'agendada só') = 1 from clientes c, r2 where c.id = '00000000-0000-0000-0000-0000000f1583';
create function pg_temp.recusa(m uuid, t text) returns boolean language plpgsql as $$ begin perform zap_outro_numero(m, t); return false; exception when raise_exception then return true; end $$;
insert into t_res values
  ('mensagem lida é recusada', pg_temp.recusa('00000000-0000-0000-0000-00000000a004', '5500000005')),
  ('número curto é recusado', pg_temp.recusa('00000000-0000-0000-0000-00000000a001', '123')),
  ('segundo clique não envia em dobro', pg_temp.recusa('00000000-0000-0000-0000-00000000a001', '5500000002'));
select case when ok then 'passou ' else 'FALHOU ' end || nome from t_res;
