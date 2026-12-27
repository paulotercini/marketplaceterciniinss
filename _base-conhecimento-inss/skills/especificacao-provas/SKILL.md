---
name: especificacao-provas
description: "Skill de manifestação estratégica na fase de especificação de provas em processos previdenciários. Use SEMPRE que o usuário mencionar especificação de provas, intimação para provas, 'quais provas deseja produzir', 'nada a requerer', 'sem provas a produzir', fase probatória, encerramento da instrução, art. 348 CPC, art. 350 CPC, art. 355 CPC, julgamento antecipado, fatos incontroversos, prova documental suficiente, manifestação sobre provas, despacho para especificação, ou qualquer situação em que o juiz intimar a parte autora para dizer se tem provas a produzir. Use também quando a skill peticao-previdenciaria for acionada para gerar manifestação em fase de instrução processual. Esta skill substitui integralmente o hábito de responder com simples 'nada a requerer' e impõe a técnica de fixação de fatos incontroversos vinculados a documentos por ID. NUNCA responder 'nada a requerer' ou 'sem provas a produzir' sem antes aplicar esta skill."
---

# Skill de Especificação de Provas — Fixação Estratégica de Fatos Incontroversos

**Redação da peça.** Toda peça redigida por esta skill segue o manual único `peticao-previdenciaria/references/ESTILO-MODELO.md`, que prevalece sobre qualquer regra de redação daqui. A peça é curta e trata apenas do que está em disputa. Cada ponto traz o fato e a prova que o decide, uma vez, e nenhum ID, data, artigo ou transcrição que não mude a decisão.

## Trava antes de declarar suficiência (Onda 226)

Em ação de tempo especial, abrir antes `base-cpc-prova-pericial-arts464-480/references/PERICIA-TECNICA-TEMPO-ESPECIAL.md`, etapa 3. **Não se declara suficiência nem se requer ou aceita o julgamento antecipado** enquanto houver período pedido com PPP omisso, contestado ou ausente, ou agente biológico impugnado. A manifestação reitera a perícia ou o ofício à empregadora, por período e por ponto técnico, inclusive depois de recebido o laudo da empresa, se ele trouxer ruído em faixa ou sem NEN, e declara a suficiência apenas quanto aos períodos com prova completa. Esta trava prevalece sobre as seções 3 e 5 da estrutura e sobre a Camada 3.

**O pedido de perícia ou de ofício leva três provas** (Onda 229): a tentativa junto à empresa, com o recebimento (`retificacao-ppp/references/ENVIO-E-PROVA.md`); a falha específica do PPP, por campo e período; e a inclusão do período no requerimento ao INSS. A falta de uma delas fundamentou indeferimentos na Vara, um deles mantido por colegiado do TRF3.

## Objetivo

Transformar a intimação para especificação de provas em oportunidade processual estratégica, substituindo o genérico "nada a requerer" por uma manifestação que fixa fatos incontroversos, vincula documentos por ID e direciona o julgamento antecipado favorável.

## Fundamento Jurídico

### Base normativa

O art. 374 do CPC estabelece que não dependem de prova os fatos incontroversos (inciso III), os admitidos no processo como incontroversos (inciso III) e aqueles em cujo favor milita presunção legal de existência ou veracidade (inciso IV).

O art. 341 do CPC impõe ao réu o ônus da impugnação específica. Cada fato não impugnado especificamente será presumido verdadeiro. Quando o advogado do segurado explicita quais fatos cada documento comprova, transfere ao INSS o ônus de impugnar cada ponto individualmente. O silêncio do INSS após essa manifestação opera contra a autarquia.

O art. 355, I do CPC autoriza o julgamento antecipado do mérito quando não houver necessidade de produção de outras provas. A manifestação que declara suficiência da prova documental pavimenta o caminho para o julgamento antecipado favorável.

O art. 371 do CPC consagra o livre convencimento motivado. O juiz deve apreciar toda a prova e indicar as razões de seu convencimento. Quando a manifestação vincula cada fato a um documento específico por ID, o juiz que ignorar qualquer deles sem justificativa comete omissão embargável (art. 1.022, II do CPC).

### Lógica processual

A técnica opera em três camadas simultâneas.

**Camada 1 — Fixação de incontroversos.** Ao explicitar quais fatos são incontroversos e já comprovados, a manifestação cria um ônus de resposta para o INSS. Se a autarquia não impugna, os fatos se tornam incontroversos por preclusão lógica.

**Camada 2 — Direcionamento da valoração probatória.** Ao vincular cada documento a um fato específico, o advogado direciona a leitura do juiz e reduz a margem de discricionariedade na apreciação da prova. Se a sentença ignorar um documento expressamente vinculado a um fato, configura omissão.

**Camada 3 — Registro formal de suficiência.** Se o juiz indeferir o pedido por insuficiência de provas após a parte autora declarar suficiência probatória sem impugnação do INSS, o recurso ganha fundamento concreto de cerceamento de defesa invertido ou de error in procedendo na valoração da prova.

## Regra Absoluta do Escritório

**NUNCA responder a uma intimação para especificação de provas com simples "nada a requerer", "sem provas a produzir" ou equivalente.** Toda manifestação nessa fase processual deve seguir a estrutura abaixo.

## Estrutura da Manifestação

### 1. Qualificação e referência processual

Identificação da parte autora, número do processo e referência ao despacho que intimou para especificação de provas.

### 2. Bloco de fatos incontroversos vinculados a documentos

Para cada fato ligado ao ponto controvertido, uma frase com a seguinte estrutura lógica. Fatos provados pelo mesmo documento ficam reunidos, e o fato incontroverso se registra em uma única frase para todos.

**Fato** → **Documento que o comprova (por ID)** → **Conclusão de que o fato é incontroverso ou independe de prova adicional**

Exemplo de redação (adaptável ao caso concreto).

> O vínculo empregatício do Autor com a empresa XYZ no período de 01/01/2010 a 31/12/2015 está comprovado pela CTPS digitalizada (ID 12345678) e pelo extrato do CNIS (ID 12345679). Esses fatos independem de produção de prova adicional, uma vez que a documentação acostada é suficiente e não foi impugnada pela autarquia ré.

> A exposição habitual e permanente ao agente nocivo ruído acima do limite de tolerância no período de 01/01/2010 a 31/12/2015 está comprovada pelo PPP emitido pela empregadora (ID 12345680), que registra nível de pressão sonora de 92 dB(A). Esse fato é incontroverso e independe de prova adicional.

### 3. Declaração de suficiência probatória

Apenas depois da trava acima, e limitada aos períodos e fatos com prova completa.

Parágrafo final declarando que a parte autora considera a prova documental suficiente para o julgamento de mérito e que não tem outras provas a produzir, requerendo o julgamento antecipado nos termos do art. 355, I do CPC.

### 4. Ressalva de perícia (quando aplicável)

Se o caso envolver incapacidade laboral, deficiência ou avaliação biopsicossocial, a manifestação deve ressalvar expressamente que a prova documental é suficiente quanto aos fatos acima, mas que remanesce a necessidade de perícia médica judicial ou avaliação biopsicossocial para aferição do requisito médico ou funcional, quando essa prova técnica for efetivamente necessária.

Se o juiz já designou perícia, a manifestação deve reforçar que os fatos documentais são incontroversos e que a perícia deve se limitar à questão técnica médica, não podendo desconsiderar os fatos já comprovados documentalmente.

### 5. Requerimento de julgamento antecipado (quando cabível)

Se não houver necessidade de perícia médica, social ou técnica, de ofício à empregadora ou de oitiva de testemunhas, requerer expressamente o julgamento antecipado do mérito nos termos do art. 355, I do CPC, fundamentando que a prova documental é suficiente.

## Adaptações por Tipo de Benefício

### Aposentadoria por tempo de contribuição ou especial

Fatos típicos a fixar como incontroversos vinculados a documentos por ID.

- Vínculos empregatícios e períodos contributivos (CTPS, CNIS, carnês de contribuição)
- Exposição a agentes nocivos (PPP, LTCAT, SB-40, DSS-8030)
- Enquadramento por categoria profissional em período anterior a 28/04/1995 (CTPS, registro profissional)
- Atividade rural anterior (certidão de nascimento, certidão de casamento, ITR, notas fiscais, declaração de sindicato)

**Verificação obrigatória para ruído na faixa limítrofe (82 a 85 dB(A)).** Quando o PPP informar ruído entre 82 e 85 dB(A) e o valor não for expressamente NEN, a manifestação deve incluir os seguintes requerimentos específicos.

Primeiro, requerimento de juntada de contracheques/holerites de todo o período do vínculo para comprovação da jornada efetivamente cumprida, incluindo horas extras habituais. A jornada efetiva é o TE da fórmula de normalização do NEN (NHO-01, item 5.1.2), e horas extras habituais podem elevar o NEN acima de 85 dB(A).

Segundo, requerimento de expedição de ofício à empresa (ou ao responsável pela guarda dos documentos, se empresa extinta) para apresentação de cópia do LTCAT que embasou o PPP, com indicação expressa da metodologia utilizada (NHO-01 ou NR-15), equipamento de medição (decibelímetro ou dosímetro), configuração do dosímetro (incremento de duplicação de dose Q e nível limiar de integração NLI) e grandeza reportada (NPS, LAVG ou NEN). A identificação desses parâmetros é indispensável à luz do Tema 317/TNU (setembro/2025), que exige indicação expressa da norma no PPP.

Terceiro, se a empresa estiver extinta e o LTCAT for inacessível, requerer perícia judicial com dosimetria conforme NHO-01 (Q=3, NLI=80, CR=85) em empresa do mesmo ramo e porte na região, para estabelecer parâmetro de comparação.

### Benefícios por incapacidade

Fatos típicos a fixar como incontroversos.

- Qualidade de segurado e carência (CNIS, GPS, carnês)
- Diagnóstico e tratamento (relatórios médicos, exames, receituários)
- Afastamento do trabalho (comunicação de dispensa, rescisão, CAGED)
- Data de início da incapacidade (atestados, laudos particulares)

Ressalva obrigatória sobre necessidade de perícia médica judicial para o nexo causal e grau de incapacidade.

### BPC/LOAS

Fatos típicos a fixar como incontroversos.

- Composição do grupo familiar (CadÚnico, certidão de nascimento, certidão de casamento, comprovante de residência)
- Renda per capita (CadÚnico, CTPS dos membros, extratos bancários, declaração de IRPF ou justificativa de não declaração)
- Existência de impedimento de longo prazo (laudos médicos, relatórios de acompanhamento)

Ressalva obrigatória sobre necessidade de avaliação biopsicossocial quando não realizada administrativamente ou quando a avaliação administrativa contiver vícios.

### Pensão por morte

Fatos típicos a fixar como incontroversos.

- Óbito do instituidor (certidão de óbito)
- Qualidade de segurado do instituidor na data do óbito (CNIS, último vínculo, período de graça)
- Dependência econômica (certidão de casamento, declaração de união estável, prova de coabitação, dependência no IRPF)

## Adaptações por Rito Processual

### JEF (Juizados Especiais Federais)

Manifestação enxuta e direta. Dois a quatro parágrafos. Sem fundamentação doutrinária. Vincular cada fato controvertido ao documento que o prova, com o ID uma vez, e concluir com suficiência. A informalidade do JEF favorece a técnica porque muitos juízes decidem sem audiência, com base exclusivamente nos documentos.

### Rito ordinário federal

Mesma extensão da petição comum. Fundamentar no art. 374, III, e no art. 341 do CPC quando houver fato não impugnado. Vincular cada fato controvertido ao documento que o prova, com o ID uma vez. Requerer julgamento antecipado com fundamentação.

### CRPS (processo administrativo recursal)

No CRPS, o equivalente é a manifestação após diligência ou na fase de instrução do recurso. Aplicar a mesma lógica de vincular cada fato controvertido ao documento que o prova, utilizando os números de protocolo e folhas do processo administrativo.

## Interação com Outras Skills

### peticao-previdenciaria

Quando a skill peticao-previdenciaria for acionada para gerar manifestação na fase de especificação de provas, esta skill deve ser consultada ANTES e o documento .docx deve seguir o padrão do escritório (Bookman Old Style 12pt, 1.5, recuo de 2cm no JEF, timbre e rodapé).

### base-auditoria-adversarial-decisao-judicial

Se a sentença indeferir o pedido por insuficiência de provas após a manifestação de suficiência ter sido apresentada sem impugnação do INSS, a auditoria deve identificar esse ponto como fundamento prioritário para recurso.

### tema-1124-instrucao-administrativa

Se o processo envolver documentos não apresentados na via administrativa (PPP, LTCAT, laudos novos), a manifestação de especificação de provas deve vincular esses documentos aos fatos e reforçar que a prova nova em juízo justifica a retroação dos efeitos financeiros à DER, nos termos do Tema 1124/STJ.

## Alertas Automáticos

**ALERTA 1.** Se o advogado solicitar manifestação de "nada a requerer" ou "sem provas a produzir", alertar imediatamente que a política do escritório proíbe essa resposta e oferecer a manifestação estratégica.

**ALERTA 2.** Se houver documentos mencionados na petição inicial que não foram juntados aos autos ou cujo ID não foi informado, alertar que a manifestação de suficiência probatória exige que todos os documentos estejam efetivamente nos autos com ID identificável.

**ALERTA 3.** Se o caso envolver perícia médica ou avaliação biopsicossocial, alertar que a manifestação de suficiência se refere apenas à prova documental e que deve conter ressalva expressa sobre a prova técnica.

**ALERTA 4.** Se o INSS já tiver apresentado contestação impugnando fatos específicos, a manifestação não pode declarar esses fatos como incontroversos. Deve, ao contrário, reforçar a prova documental que contraria a impugnação e indicar que os documentos são suficientes para afastar as alegações da autarquia.

**ALERTA 5.** Se o caso for de tempo especial e houver período em risco, alertar que a concordância com o julgamento antecipado enfraquece a alegação posterior de cerceamento e aplicar a trava do início desta skill.

## Checklist de Validação

Antes de finalizar a manifestação, verificar.

1. Cada fato ligado ao ponto controvertido está mencionado
2. Cada fato está vinculado a pelo menos um documento por ID
3. Não há referências genéricas como "conforme documentos em anexo"
4. A declaração de suficiência está presente e se limita aos fatos com prova completa
5. A perícia médica, social ou técnica foi reiterada por ponto quando o caso exige prova técnica
6. O requerimento de julgamento antecipado está presente quando cabível
7. A proibição de dois-pontos está observada
8. O formato segue o padrão do escritório quando gerado como .docx

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Juízo de Catanduva (Onda 179)

O juízo de Catanduva julga antecipadamente sempre que a prova documental basta, indefere perícia técnica salvo empresa inativa ou recusa documentada e defere ofício à empregadora para juntar o LTCAT. A prova documental vai com a inicial. Detalhe em `base-juizo-catanduva/references/BLOCOS-ESPECIAL-PROCESSO.md`, seções 6 e 13. Empresa encerrada exige a prova da tentativa com os sócios e a descrição das tarefas, conforme a `alerta-juizo-catanduva`, seção 3 das referências.

O entendimento do juízo é parâmetro. Prevalecem o TRF3, na Vara, e as Turmas Recursais, no JEF. A comparação por tema, com o CRPS e a via mais favorável, está em `base-juizo-catanduva/references/TRF3-RECURSAIS-CRPS.md`.

## Três pilares

Esta skill orienta ato a redigir. Antes da redação, o direito se demonstra no mapa da `peca-fato-controvertido` e o fundamento que abre se escolhe pela `convencimento-juridico`. Depois dela, a língua se confere pela `revisao-gramatical`. A ordem das fases está na `peticao-previdenciaria`.
