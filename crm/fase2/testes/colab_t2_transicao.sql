-- F1320 · lote T2: chaves da transição só pelo administrador (cfg_sensivel), cópia das atribuições sem gravação
-- direta, ponte F859 encerrada pela chave e credencial da Microsoft na Saúde das integrações. Falha = "FALHOU".
\set QUIET on
create temp table t_res(nome text, ok bool);
grant all on t_res to authenticated, service_role;
insert into colaboradores (id, auth_id, nome, inicial, papel, ativo) values
  ('00000000-0000-0000-0000-0000000001a1', 'a0000000-0000-0000-0000-0000000001a1', 'Admin Teste', 'Z', 'admin', true),
  ('00000000-0000-0000-0000-0000000001b1', 'a0000000-0000-0000-0000-0000000001b1', 'Colaborador Teste', 'W', 'colaborador', true),
  ('00000000-0000-0000-0000-0000000001c1', 'a0000000-0000-0000-0000-0000000001c1', 'Assistente Teste', 'V', 'assistente_ia', true);
insert into config_app (chave, valor) values ('todo_transicao_ate', '2027-01-03') on conflict (chave) do update set valor = excluded.valor;

-- colaborador e assistente: recusados nas duas chaves; chave comum continua livre
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-0000000001b1', false) \gset
set role authenticated;
do $$ begin insert into config_app (chave, valor) values ('trava_massa_liberada', '2026-12-15');
  insert into t_res values ('colaborador não libera a trava', false);
exception when others then insert into t_res values ('colaborador não libera a trava', sqlstate = '42501'); end $$;
update config_app set valor = '2099-12-31' where chave = 'todo_transicao_ate';
do $$ begin insert into config_app (chave, valor) values ('t2_chave_comum', 'x'); insert into t_res values ('colaborador grava chave comum', true);
exception when others then insert into t_res values ('colaborador grava chave comum', false); end $$;
reset role;
insert into t_res select 'colaborador não muda o último dia', (select valor from config_app where chave = 'todo_transicao_ate') = '2027-01-03';

select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-0000000001c1', false) \gset
set role authenticated;
do $$ begin insert into config_app (chave, valor) values ('trava_massa_liberada', '2026-12-15');
  insert into t_res values ('assistente (IA) não libera a trava', false);
exception when others then insert into t_res values ('assistente (IA) não libera a trava', sqlstate = '42501'); end $$;
reset role;

-- administrador: libera e muda o último dia, com registro
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-0000000001a1', false) \gset
set role authenticated;
do $$ begin insert into config_app (chave, valor) values ('trava_massa_liberada', '2026-12-15');
  insert into t_res values ('administrador libera a trava', true);
exception when others then insert into t_res values ('administrador libera a trava', false); end $$;
update config_app set valor = '2027-01-10' where chave = 'todo_transicao_ate';
reset role;
insert into t_res select 'administrador muda o último dia', todo_transicao_ate() = date '2027-01-10';
insert into t_res select 'mudança registrada em config_app_log', exists(select 1 from config_app_log where chave = 'todo_transicao_ate');

-- cópia das atribuições: ninguém apaga direto
insert into todo_atribuicoes (todo_task_id, responsavel) values ('tk-t2', 'teste alfa') on conflict do nothing;
insert into t_res select 'cópia devolve o total copiado', todo_atribuicoes_copiar() >= 1;
insert into t_res select 'cópia recebe as atribuições', exists(select 1 from todo_atribuicoes_copia where todo_task_id = 'tk-t2');
set role service_role;
do $$ begin delete from todo_atribuicoes_copia; insert into t_res values ('service_role não apaga a cópia', false);
exception when others then insert into t_res values ('service_role não apaga a cópia', sqlstate = '42501'); end $$;
reset role;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-0000000001b1', false) \gset
set role authenticated;
do $$ begin delete from todo_atribuicoes_copia; insert into t_res values ('colaborador não apaga a cópia', false);
exception when others then insert into t_res values ('colaborador não apaga a cópia', sqlstate = '42501'); end $$;
do $$ begin insert into todo_atribuicoes_copia (todo_task_id, responsavel) values ('tk-x', 'x');
  insert into t_res values ('colaborador não insere na cópia', false);
exception when others then insert into t_res values ('colaborador não insere na cópia', sqlstate = '42501'); end $$;
do $$ begin update todo_atribuicoes_copia set responsavel = 'x'; insert into t_res values ('colaborador não altera a cópia', false);
exception when others then insert into t_res values ('colaborador não altera a cópia', sqlstate = '42501'); end $$;
do $$ begin perform todo_atribuicoes_copiar(); insert into t_res values ('colaborador não roda a cópia', false);
exception when others then insert into t_res values ('colaborador não roda a cópia', sqlstate = '42501'); end $$;
reset role;

-- ponte F859: antes do último dia copia; depois, encerrada
update config_app set valor = '2099-12-31' where chave = 'todo_transicao_ate';
insert into t_res select 'na transição a ponte copia', todo_atribuicoes_aplicar('[]') ? 'copiadas';
update config_app set valor = '2000-01-01' where chave = 'todo_transicao_ate';
insert into t_res select 'depois do último dia a ponte encerra', (todo_atribuicoes_aplicar('[]')->>'encerrada')::bool;

-- Saúde: credencial recusada fica parada; valor ilegível não derruba o monitor
insert into config_app (chave, valor) values ('graph_estado', '{"ok":false,"codigo":"invalid_grant","em":"2026-12-15T10:00:00Z"}')
  on conflict (chave) do update set valor = excluded.valor;
insert into t_res select 'credencial recusada aparece parada', exists(select 1 from jsonb_array_elements(saude_integracoes()) e
  where e->>'nome' like 'Credencial%' and e->>'estado' = 'parado');
update config_app set valor = '{"ok":true,"em":"2026-13-01"}' where chave = 'graph_estado';
insert into t_res select 'valor ilegível não derruba o monitor e sem registro fica atrasada', exists(select 1 from jsonb_array_elements(saude_integracoes()) e
  where e->>'nome' like 'Credencial%' and e->>'estado' = 'atrasado');
update config_app set valor = json_build_object('ok', true, 'em', now())::text where chave = 'graph_estado';
insert into t_res select 'credencial renovada agora fica ok', exists(select 1 from jsonb_array_elements(saude_integracoes()) e
  where e->>'nome' like 'Credencial%' and e->>'estado' = 'ok');
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-0000000001b1', false) \gset
set role authenticated;
do $$ begin update config_app set valor = '{"ok":true}' where chave = 'graph_estado';
  insert into t_res values ('colaborador não mascara a credencial', not found);
exception when others then insert into t_res values ('colaborador não mascara a credencial', sqlstate = '42501'); end $$;
reset role;
insert into t_res select 'carimbo da credencial fora do registro', not exists(select 1 from config_app_log where chave = 'graph_estado');
update config_app set valor = '{"ok":true,"em":"2026-01-01T00:00:00Z"}' where chave = 'graph_estado';
insert into t_res select 'credencial sem renovação há 26 h fica atrasada', exists(select 1 from jsonb_array_elements(saude_integracoes()) e
  where e->>'nome' like 'Credencial%' and e->>'estado' = 'atrasado');
insert into t_res select 'fora da transição some o item do computador do escritório', not exists(select 1 from jsonb_array_elements(saude_integracoes()) e
  where e->>'nome' like 'Atribuições do To Do%');
insert into config_app (chave, valor) values ('saude_avisado', '{"Item que saiu da lista":"parado|2026-12-01"}')
  on conflict (chave) do update set valor = excluded.valor;
select saude_alertar();
insert into t_res select 'aviso de item que saiu da lista é esquecido',
  not ((select valor from config_app where chave = 'saude_avisado')::jsonb ? 'Item que saiu da lista');
\set QUIET off
select case when ok then 'ok      ' else 'FALHOU  ' end || nome from t_res;
