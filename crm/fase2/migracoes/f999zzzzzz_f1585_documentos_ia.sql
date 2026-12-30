-- F1585 (30.12.2026, projeto aprovado pelo Paulo): a IA do WhatsApp indica os documentos do atendimento e responde às
-- dúvidas gerais. Base de respostas com fonte e validade (valor do ano novo = linha nova com vale_de), banco de documentos
-- igual ao site e pasta do Drive do cliente novo. Não apaga nada.
create table if not exists public.zap_respostas (
  id uuid primary key default gen_random_uuid(),
  assunto text not null unique,
  chaves text not null,            -- expressão regular sobre a mensagem do cliente, minúscula e sem acento
  resposta text not null,
  fonte text not null,
  vale_de date,
  vale_ate date,
  ativa boolean not null default true
);
alter table public.zap_respostas enable row level security;
drop policy if exists so_colaborador_ativo on public.zap_respostas;
create policy so_colaborador_ativo on public.zap_respostas for all to authenticated
  using (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo))
  with check (exists (select 1 from public.colaboradores c where c.auth_id = auth.uid() and c.ativo));
revoke all on public.zap_respostas from anon;
grant select, insert, update, delete on public.zap_respostas to authenticated, service_role;

insert into public.zap_respostas (assunto, chaves, resposta, fonte, vale_de, vale_ate) values
('dia de pagamento do benefício', '(dia|data|quando|calendario|que horas).{0,40}(pagamento|pagam?\b|cai\b|vou receber|recebo|deposit)|(pagamento|receber|recebo|cai).{0,30}(que dia|qual dia|quando)|calendario', 'O INSS paga conforme o último algarismo do número do benefício antes do traço, sem contar o dígito depois do traço. Pergunte esse final e se o benefício é de até um salário mínimo ou maior, se a pessoa não disse, e informe apenas a próxima data. O calendário vale para quem já recebe o benefício; o primeiro pagamento e os atrasados dependem da carta de concessão e do histórico de créditos.
As datas abaixo são, na ordem, as das competências dezembro de 2026 a dezembro de 2027 (as que caem em janeiro no fim da linha são de 2028).
Até um salário mínimo:
final 1: 22/12 25/01 22/02 24/03 26/04 24/05 24/06 26/07 25/08 24/09 25/10 24/11 23/12
final 2: 23/12 26/01 23/02 25/03 27/04 25/05 25/06 27/07 26/08 27/09 26/10 25/11 27/12
final 3: 28/12 27/01 24/02 29/03 28/04 26/05 28/06 28/07 27/08 28/09 27/10 26/11 28/12
final 4: 29/12 28/01 25/02 30/03 29/04 28/05 29/06 29/07 30/08 29/09 28/10 29/11 29/12
final 5: 30/12 29/01 26/02 31/03 30/04 31/05 30/06 30/07 31/08 30/09 29/10 30/11 30/12
final 6: 04/01 01/02 01/03 01/04 03/05 01/06 01/07 02/08 01/09 01/10 01/11 01/12 03/01
final 7: 05/01 02/02 02/03 02/04 04/05 02/06 02/07 03/08 02/09 04/10 03/11 02/12 04/01
final 8: 06/01 03/02 03/03 05/04 05/05 03/06 05/07 04/08 03/09 05/10 04/11 03/12 05/01
final 9: 07/01 04/02 04/03 06/04 06/05 04/06 06/07 05/08 06/09 06/10 05/11 06/12 06/01
final 0: 08/01 05/02 05/03 07/04 07/05 07/06 07/07 06/08 08/09 07/10 08/11 07/12 07/01
Acima de um salário mínimo:
final 1 ou 6: 04/01 01/02 01/03 01/04 03/05 01/06 01/07 02/08 01/09 01/10 01/11 01/12 03/01
final 2 ou 7: 05/01 02/02 02/03 02/04 04/05 02/06 02/07 03/08 02/09 04/10 03/11 02/12 04/01
final 3 ou 8: 06/01 03/02 03/03 05/04 05/05 03/06 05/07 04/08 03/09 05/10 04/11 03/12 05/01
final 4 ou 9: 07/01 04/02 04/03 06/04 06/05 04/06 06/07 05/08 06/09 06/10 05/11 06/12 06/01
final 5 ou 0: 08/01 05/02 05/03 07/04 07/05 07/06 07/07 06/08 08/09 07/10 08/11 07/12 07/01', 'https://www.gov.br/inss/pt-br/calendario-de-pagamentos-do-inss-de-2027-esta-disponivel/TabeladePagamentodeBenefcios2027Corrigido.pdf', null, '2028-01-07'),
('pagamento do carnê do INSS', '\bcarne|\bgps\b|guia do inss|pagar (o )?inss|(vencimento|vence).{0,20}(inss|guia|carne)|atrasei.{0,20}(inss|carne)', 'O carnê do INSS (GPS) vence no dia 15 e se refere ao mês anterior; se o dia 15 não for útil, o pagamento é aceito no dia útil seguinte. Quem deve pagar, o código e o valor são definidos pelo advogado. Não oriente a parar de contribuir.', 'Lei 8.212/1991, art. 30, II e § 2º', null, null),
('idade e tempo para aposentadoria (2026)', '(idade|quantos anos|tempo|pontos|regra).{0,40}aposent|aposent.{0,40}(idade|quantos anos|tempo|pontos|regra)', 'Regra geral: 62 anos para a mulher e 65 para o homem, com no mínimo 15 anos de contribuição (20 para o homem que começou a contribuir depois de 13/11/2019). No trabalho rural, 55 e 60 anos, com 15 anos de atividade rural. Para quem já contribuía em 13/11/2019 há regras de transição; em 2026, com 30 anos de contribuição (mulher) ou 35 (homem), 93 e 103 pontos, ou 59 anos e 6 meses e 64 anos e 6 meses de idade. Não diga que a pessoa tem direito: a contagem é feita pelo advogado. A idade na aposentadoria especial (insalubridade) somente o advogado informa.', 'EC 103/2019, arts. 15, 16, 18 e 19; Lei 8.213/1991, art. 48', null, '2026-12-31'),
('idade e tempo para aposentadoria (2027)', '(idade|quantos anos|tempo|pontos|regra).{0,40}aposent|aposent.{0,40}(idade|quantos anos|tempo|pontos|regra)', 'Regra geral: 62 anos para a mulher e 65 para o homem, com no mínimo 15 anos de contribuição (20 para o homem que começou a contribuir depois de 13/11/2019). No trabalho rural, 55 e 60 anos, com 15 anos de atividade rural. Para quem já contribuía em 13/11/2019 há regras de transição; em 2027, com 30 anos de contribuição (mulher) ou 35 (homem), 94 e 104 pontos, ou 60 e 65 anos de idade; para professor, 25 e 30 anos de magistério, com 89 e 99 pontos, ou 55 e 60 anos de idade. Não diga que a pessoa tem direito: a contagem é feita pelo advogado. A idade na aposentadoria especial (insalubridade) somente o advogado informa.', 'EC 103/2019, arts. 15, 16, 18 e 19; Lei 8.213/1991, art. 48', '2027-01-01', '2027-12-31'),
('PPP', '\bppp\b|perfil profissio', 'O PPP é o documento da empresa que registra a insalubridade do trabalho (ruído, produtos químicos, agentes biológicos). É solicitado ao setor de pessoal de cada empresa, inclusive antigas, e a empresa é obrigada a fornecê-lo. Se a empresa fechou ou não entrega, a providência é definida no atendimento.', 'Lei 8.213/1991, art. 58, § 4º', null, null),
('afastamento por doença', 'afastad|afastamento|atestado|15 dias|quinze dias|auxilio.?doenca|encostad', 'Quem trabalha registrado recebe da empresa os primeiros 15 dias de afastamento; a partir do 16º dia, o pagamento é do INSS, mediante perícia.', 'Lei 8.213/1991, art. 60', null, null),
('auxílio-acidente e trabalho', 'auxilio.?acidente', 'O auxílio-acidente é pago a quem ficou com sequela que reduz a capacidade de trabalho e pode ser recebido junto com o salário. Se há direito no caso, o advogado analisa no atendimento.', 'Lei 8.213/1991, art. 86', null, null),
('LOAS (BPC)', '\bloas\b|\bbpc\b|cadunico|cad unico', 'O BPC/LOAS é para a pessoa com 65 anos ou mais ou com deficiência, em família de baixa renda, com o CadÚnico atualizado no CRAS. Não exige contribuição ao INSS, não tem 13º e não gera pensão.', 'Lei 8.742/1993, art. 20', null, null),
('prazo da pensão por morte', 'pensao|falec|morreu|viuv', 'O pedido de pensão feito nos 90 dias seguintes ao falecimento (180 para filho menor de 16 anos) permite receber desde a data da morte. Depois desse período ainda é possível pedir, mas o pagamento conta da data do pedido. Com pouco tempo, ofereça o primeiro horário disponível.', 'Lei 8.213/1991, art. 74', null, null),
('13º do INSS', '\b13|decimo terceiro|abono anual', 'O 13º do INSS é pago na aposentadoria, na pensão e no auxílio por incapacidade. O BPC/LOAS não tem 13º.', 'Lei 8.213/1991, art. 40; Lei 8.742/1993', null, null),
('seguro-desemprego e benefício', 'seguro.?desemprego', 'O seguro-desemprego pode ser recebido junto com pensão por morte ou auxílio-acidente, mas não com aposentadoria nem com auxílio por incapacidade.', 'Lei 8.213/1991, art. 124, parágrafo único', null, null),
('prova de vida', 'prova de vida', 'A prova de vida é feita em regra pelo próprio INSS, com o cruzamento de dados. O INSS não envia ninguém à residência nem pede foto, senha ou documento por ligação ou mensagem para isso: é golpe. A situação pode ser consultada no aplicativo Meu INSS ou no telefone 135.', 'https://agenciagov.ebc.com.br/noticias/202612/inss-orienta-sobre-prova-de-vida-e-alerta-para-golpes', null, null),
('salário-maternidade', 'maternidade|gravid|gestant', 'O salário-maternidade não exige mais número mínimo de contribuições, inclusive para autônoma, mas é necessário estar vinculada ao INSS (ser segurada) na data do parto. Se há direito no caso, o advogado analisa.', 'ADI 2110/STF; IN PRES/INSS 188/2025', null, null),
('valor do salário mínimo (2026)', 'salario minimo', 'O salário mínimo é de R$ 1.621,00.', 'Decreto 12.797/2025', null, '2026-12-31'),
('valor do salário mínimo (2027)', 'salario minimo', 'O salário mínimo é de R$ 1.743,00 desde 01/01/2027.', 'Decreto 13.219/2026', '2027-01-01', '2027-12-31'),
('documentos: perda de audição', 'audicao|surd|ouvi(do|r)|audiometria|escut', 'Audiometria recente; laudo do médico otorrinolaringologista (médico do ouvido); exame BERA, se possuir.', 'Banco de documentos do escritório', null, null),
('documentos: depressão e ansiedade', 'depress|ansiedade|panico|psiquiat|burnout|bipolar|esquizofren', 'Laudo do psiquiatra; relatório do psicólogo; receitas em ordem de data.', 'Banco de documentos do escritório', null, null),
('documentos: filho com autismo', 'autis|\btea\b', 'Laudo do psiquiatra ou do neurologista; relatório da escola; relatório do psicólogo ou da APAE. O assunto em regra é o BPC/LOAS da criança: acrescente a folha do CadÚnico.', 'Banco de documentos do escritório', null, null),
('documentos: empresa que fechou', '(empresa|firma|usina).{0,40}(fech|fali|nao existe|acabou)|(fech|fali).{0,20}(empresa|firma|usina)', 'Qualquer documento com o nome da empresa e o da pessoa; extrato do FGTS; holerites.', 'Banco de documentos do escritório', null, null),
('documentos: trabalho por conta própria ou MEI', '\bmei\b|autonom|conta propria|microempreend', 'Guias pagas ao INSS ou o DAS do MEI; notas fiscais ou recibos; contratos de prestação de serviço.', 'Banco de documentos do escritório', null, null),
('documentos: familiar preso', '\bpres[oa]\b|presidio|reclusao|cadeia|penitenciaria', 'Declaração de reclusão, fornecida pelo presídio; carteira de trabalho do preso; certidão de casamento ou de nascimento dos filhos. O limite de renda e o valor somente o advogado informa.', 'Banco de documentos do escritório', null, null)
on conflict (assunto) do nothing;

-- banco de documentos: grupo Fibromialgia, que já constava do site (v90.0)
update public.documentos_beneficio set extras = '▸ Fibromialgia (CID M79.7)
Relatório do reumatologista assistente — critérios ACR 2016, data de início, tratamentos tentados, resposta e restrições por tarefa da profissão
Questionário FIQR aplicado e datado em consultas sucessivas
Relatórios de psiquiatra e psicólogo — depressão, ansiedade e sono
Exames normais que documentam o diagnóstico por exclusão
Prontuário integral de UBS, UPA, hospital e clínicas — requerer por escrito (art. 88 do Código de Ética Médica, Resolução CFM 2.217/2018)
Histórico de dispensação da farmácia municipal e receitas de controle especial em ordem cronológica, com progressão das doses
Registros de fisioterapia e demais terapias — frequência e evolução
Prova ocupacional — CTPS, CBO, descrição da função, ASO, atestados entregues ao empregador e registros de faltas
Cópia dos laudos periciais anteriores do INSS (Meu INSS)' || E'\n' || coalesce(extras, '')
 where beneficio in ('Apos. por Incapacidade Permanente', 'Aux. Incapacidade Temporária', 'Aux. Incapacidade Temporária Acidentária (B91)', 'Apos. Incapacidade Permanente Acidentária (B92)') and coalesce(extras, '') not like '%Fibromialgia (CID M79.7)%';
update public.documentos_beneficio set extras = '▸ Fibromialgia (CID M79.7)
Relatório do reumatologista assistente — critérios ACR 2016, data de início, tratamentos tentados, resposta e restrições por tarefa da profissão
Questionário FIQR aplicado e datado em consultas sucessivas
Relatórios de psiquiatra e psicólogo — depressão, ansiedade e sono
Exames normais que documentam o diagnóstico por exclusão
Prontuário integral de UBS, UPA, hospital e clínicas — requerer por escrito (art. 88 do Código de Ética Médica, Resolução CFM 2.217/2018)
Histórico de dispensação da farmácia municipal e receitas de controle especial em ordem cronológica, com progressão das doses
Registros de fisioterapia e demais terapias — frequência e evolução
Prova ocupacional — CTPS, CBO, descrição da função, ASO, atestados entregues ao empregador e registros de faltas
Cópia dos laudos periciais anteriores do INSS (Meu INSS)
Comprovantes de gasto com tratamento
CadÚnico atualizado' || E'\n' || coalesce(extras, '')
 where beneficio in ('Apos. Tempo — Pessoa com Deficiência', 'Apos. Idade — Pessoa com Deficiência', 'BPC/LOAS') and coalesce(extras, '') not like '%Fibromialgia (CID M79.7)%';

-- correções conferidas em 30.12.2026
update public.documentos_beneficio set observacoes = replace(observacoes, '⚠️ Para autônomas e CI, a carência é de 10 contribuições mensais (art. 25, III, da Lei 8.213/91). Não precisam ser nos 10 meses imediatamente antes do parto, mas a segurada deve manter qualidade de segurada na data do fato gerador.', '⚠️ Não há mais carência, inclusive para autônomas e facultativas (ADI 2110 do STF e IN PRES/INSS 188/2025). A segurada deve manter a qualidade de segurada na data do fato gerador.') where beneficio = 'Salário-Maternidade';
update public.documentos_beneficio set observacoes = replace(observacoes, 'basta comprovar que exercia atividade rural no período de carência de 10 meses antes do parto.', 'basta comprovar que exercia atividade rural antes do parto.') where beneficio = 'Salário-Maternidade';
update public.documentos_beneficio set extras = replace(extras, 'Carência de 10 contribuições mensais (não precisam ser consecutivas, mas a segurada deve manter qualidade de segurada).', 'Sem número mínimo de contribuições (ADI 2110 do STF), mas a segurada deve manter qualidade de segurada.') where beneficio = 'Salário-Maternidade';
update public.documentos_beneficio set observacoes = replace(observacoes, 'até R$ 1.980,38 nos 12 meses antes da prisão (Portaria Interministerial MPS/MF nº 13/2026)', 'até o limite fixado na portaria interministerial do ano da prisão, nos 12 meses antes dela') where beneficio = 'Auxílio-Reclusão';
update public.documentos_beneficio set observacoes = replace(observacoes, 'O benefício é de R$ 1.621,00/mês (1 salário mínimo)', 'O benefício é de 1 salário mínimo por mês') where beneficio = 'Auxílio-Reclusão';
update public.documentos_beneficio set observacoes = replace(observacoes, '(Súmula 198 TFR, Súmula 555 STJ)', '(Súmula 198 TFR)') where beneficio = 'Apos. Especial';
update public.documentos_beneficio set observacoes = replace(observacoes, 'o INSS deve converter o B31 em B91. Conversão administrativa em B91 sem perícia adequada também pode ser questionada.', 'o INSS deve converter o benefício em aposentadoria por incapacidade permanente (art. 62 da Lei 8.213/91).') where beneficio = 'Reabilitação Profissional (B26)';

-- pasta do Drive de quem agendou e ainda não tem ficha com CPF: caminho relativo à raiz Processos; sai quando a pasta
-- recebe o "#CPF" (ponte/transcrever.py)
alter table public.zap_conversas add column if not exists pasta_drive text;

-- foto e documento de conversa sem CPF na ficha, somente com atendimento agendado (a confirmação saiu nesta conversa)
create or replace function public.zap_drive_sem_cpf(p_desde timestamptz, p_n int default 10)
returns table (id uuid, tipo text, midia_url text, midia_nome text, midia_mime text, momento timestamptz,
               conversa_id uuid, telefone text, nome text, pasta_drive text)
language sql stable security definer set search_path to 'public' as $$
  select m.id, m.tipo, m.midia_url, m.midia_nome, m.midia_mime, m.momento, c.id, c.telefone,
         coalesce(nullif(trim(k.nome), ''), nullif(trim(c.nome_informado), ''), nullif(trim(c.confirmacao->>'nome'), ''),
                  nullif(trim(c.plantao->>'nome'), ''), nullif(trim(c.contato_nome), ''), nullif(trim(c.nome_perfil), '')),
         c.pasta_drive
    from zap_mensagens m
    join zap_conversas c on c.id = m.conversa_id
    left join clientes k on k.id = c.cliente_id
   where m.direcao = 'entrada' and m.tipo in ('imagem', 'documento') and m.midia_url is not null and m.drive_em is null
     and m.momento >= p_desde and k.cpf is null and not coalesce(c.equipe, false)
     and (c.pasta_drive is not null or exists (select 1 from zap_mensagens s where s.conversa_id = c.id and s.direcao = 'saida'
            and s.texto ilike '%está agendado para %' and s.momento > now() - interval '60 days'))
   order by m.seq limit least(greatest(p_n, 1), 50)
$$;

-- pastas criadas sem CPF cujo CPF já se conhece: o da ficha ou o que a pessoa escreveu na conversa (a ponte confere o dígito)
create or replace function public.zap_drive_com_cpf()
returns table (conversa_id uuid, pasta_drive text, nome text, cpf text, textos text[])
language sql stable security definer set search_path to 'public' as $$
  select c.id, c.pasta_drive, k.nome, nullif(k.cpf, ''),
         (select array_agg(e.texto) from zap_mensagens e where e.conversa_id = c.id and e.direcao = 'entrada'
             and e.momento > now() - interval '60 days' and e.texto ~ '\d{3}\.?\s?\d{3}\.?\s?\d{3}[-\s]?\d{2}')
    from zap_conversas c left join clientes k on k.id = c.cliente_id
   where c.pasta_drive is not null and c.pasta_drive not like '%#%'
$$;
revoke all on function public.zap_drive_sem_cpf(timestamptz, int), public.zap_drive_com_cpf() from public, anon, authenticated;
grant execute on function public.zap_drive_sem_cpf(timestamptz, int), public.zap_drive_com_cpf() to service_role;
