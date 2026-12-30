-- F1585: base de respostas da IA, correções do banco de documentos e fila do Drive para cliente sem CPF. Falha = linha "FALHOU".
\set QUIET on
create temp table t_res(nome text, ok bool);
insert into t_res select 'base de respostas gravada, com regex válidas', count(*) >= 20 and bool_and(('x' ~ chaves) is not null) from zap_respostas;
insert into t_res select 'valor anual tem fim de validade: nunca dois salários mínimos no mesmo dia', max(n) = 1
  from (select count(r.id) n from generate_series(date '2026-12-30', date '2027-02-01', interval '1 day') d
        left join zap_respostas r on r.assunto like 'valor do salário mínimo%' and d >= coalesce(r.vale_de, d) and d <= coalesce(r.vale_ate, d) group by d) x;
insert into t_res select 'nenhuma resposta usa palavra que a guarda de saída retém', count(*) = 0 from zap_respostas where resposta ~* 'garant|com certeza';
insert into clientes (id, nome, cpf) values ('00000000-0000-0000-0000-0000000f1585', 'Cliente Teste', '52998224725');
insert into zap_conversas (id, telefone, cliente_id, nome_informado) values
  ('00000000-0000-0000-0000-0000000c1585', '555500000001', null, 'Cliente Teste Novo'),
  ('00000000-0000-0000-0000-0000000c1586', '555500000002', null, 'Sem Agendamento'),
  ('00000000-0000-0000-0000-0000000c1587', '555500000003', '00000000-0000-0000-0000-0000000f1585', null);
insert into zap_mensagens (conversa_id, direcao, tipo, texto, midia_url)
  select c.id, d.direcao, d.tipo, d.texto, d.midia from zap_conversas c cross join (values
    ('saida', 'texto', 'O seu atendimento está agendado para quarta-feira, 06/01, às 9h.', null), ('entrada', 'imagem', null, 'x/foto.jpg'), ('entrada', 'texto', 'meu cpf é 529.982.247-25', null)) d(direcao, tipo, texto, midia)
  where c.id::text like '%c158_' and not (c.telefone = '555500000002' and d.direcao = 'saida');
create temp table f as select * from zap_drive_sem_cpf(now() - interval '1 day');
insert into t_res select 'só a foto de quem agendou e não tem CPF entra na fila, com o nome', count(*) = 1 and min(nome) = 'Cliente Teste Novo' and min(telefone) = '555500000001' from f;
update zap_conversas set pasta_drive = 'C/Cliente Teste Novo' where telefone = '555500000001';
insert into t_res select 'pasta sem CPF volta com o texto que traz o CPF', count(*) = 1 and min(textos[1]) like '%529.982.247-25%' from zap_drive_com_cpf();
update zap_conversas set pasta_drive = 'C/Cliente Teste Novo #52998224725' where telefone = '555500000001';
insert into t_res select 'pasta já com CPF não volta', count(*) = 0 from zap_drive_com_cpf();
insert into t_res values ('funções do Drive só no servidor', not has_function_privilege('authenticated', 'zap_drive_com_cpf()', 'execute') and not has_function_privilege('anon', 'zap_drive_sem_cpf(timestamptz,int)', 'execute'));
select case when ok then 'passou ' else 'FALHOU ' end || nome from t_res;
