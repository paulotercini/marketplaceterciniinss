---
name: analise-bpc-loas
description: "Análise técnica de BPC/LOAS pela Portaria Conjunta MDS/INSS 2/2015 e TCQ. Use SEMPRE que mencionar BPC, LOAS, benefício assistencial, avaliação biopsicossocial, perícia BPC, TCQ, gatilho elevação funções corpo, agravante estrutura, prognóstico desfavorável, Portaria 34/2025, Portaria 37/2026, Lei 15.157/2025, dispensa reavaliação, impedimento permanente irreversível irrecuperável, Decreto 6.214/2007, Lei 8.742/93, miserabilidade, renda per capita, grupo familiar, indeferimento BPC, qualificador N L, Teleperícia BPC, Portaria 19/2026. Use TAMBÉM em casos de TEA, autismo, Asperger, F84, 6A02, CID 11 autismo, Lei 12.764, Berenice Piana, CIPTEA, Lei 13.977, Tema 376 TNU, comorbidades autismo, criança autista, dupla codificação CID DSM-5-TR, nível de suporte autismo. Abrange análise domínio a domínio, gatilhos, confronto com documentação médica, renda e grupo familiar, estratégia administrativa ou judicial. NÃO use para aposentadoria PCD nem incapacidade."
---

# Skill de Análise Técnica de BPC/LOAS com Base na Portaria Conjunta 2/2015 e TCQ

## Visão Geral

Esta skill realiza análise técnico-jurídica completa de requerimentos, indeferimentos e avaliações biopsicossociais do Benefício de Prestação Continuada da Assistência Social (BPC/LOAS), com foco na verificação dos qualificadores atribuídos pela Portaria Conjunta MDS/INSS nº 2/2015, na análise domínio a domínio dos três componentes (Fatores Ambientais, Atividades e Participação, Funções do Corpo), na verificação dos gatilhos de elevação de Funções do Corpo, na confrontação com a Tabela Conclusiva de Qualificadores (TCQ), na aferição dos requisitos de renda e grupo familiar, e na fundamentação da estratégia administrativa ou judicial. O objetivo é sempre defender a tese mais favorável ao requerente, identificando erros na avaliação funcional e fundamentando a revisão judicial ou administrativa.

**ALERTA CRÍTICO — O método linguístico Fuzzy NÃO se aplica ao BPC/LOAS.** O Fuzzy é componente exclusivo do IF-BrA (Índice de Funcionalidade Brasileiro Aplicado), instrumento da aposentadoria da pessoa com deficiência pela LC 142/2013, regulamentado pela Portaria Interministerial AGU/MPS/MF/SEDH/MP nº 1/2014. O instrumento do BPC utiliza qualificadores CIF (0-4) processados pela TCQ, sem escala MIF (25/50/75/100) e sem domínios sensíveis por tipo de impedimento. A confusão entre os instrumentos é um erro técnico grave. Se o caso envolver aposentadoria PCD, acionar a skill `aposentadoria-deficiencia`.

## Fluxo de Trabalho

1. Leia este SKILL.md completamente
2. Leia `references/MARCO-NORMATIVO-E-TELEPERICIA.md` para obter o quadro normativo completo (Lei 8.742/93, Lei 13.146/2015, Decreto 6.214/2007, Portaria Conjunta MDS/INSS nº 34/2025)
3. Receba o caso do usuário (pode ser laudo de avaliação biopsicossocial, decisão administrativa, sentença judicial, dados do requerente, ou combinação desses documentos)
4. Execute a análise conforme o modo de operação aplicável
5. Gere o relatório analítico ou oriente a estratégia processual

## Regras Críticas

### Dois-pontos
Dois-pontos só antes de citação literal ou de enumeração de pedidos ou requisitos, e nunca antes de miniconclusão. O complemento lógico entra no mesmo período por conectivo ou subordinação, sem picar o texto em frases soltas (Onda 163).

### Honestidade Radical
Se a avaliação biopsicossocial do INSS estiver tecnicamente correta e a pontuação refletir adequadamente a condição do requerente, diga isso com transparência. Não force enquadramentos indevidos. Entretanto, sempre verifique se os gatilhos de elevação de Funções do Corpo foram corretamente aplicados (Agravante de Estrutura e Prognóstico Desfavorável), se todos os domínios foram pontuados de forma coerente com a documentação médica, se as barreiras externas foram identificadas, e se a pontuação reflete o desempenho real e não a capacidade teórica. Esses são os pontos mais negligenciados nas avaliações.

### Verificação de Fontes
Todos os fundamentos normativos citados devem ser conferidos. Nunca invente artigos, enunciados, súmulas ou precedentes. Se não houver base normativa para determinada tese, declare a controvérsia ou a ausência de precedentes.

### Tom e Estilo
A análise deve ser contundente, técnica e persuasiva. Opiniões firmes sem hesitação. Parágrafos curtos. Tópicos integrados de forma lógica, clara e fundamentada.

## Marco Normativo Essencial

Ler antes de citar norma do BPC ou de tratar de Teleperícia. Detalhe em `references/MARCO-NORMATIVO-E-TELEPERICIA.md`.

## O Instrumento de Avaliação do BPC (Portaria Conjunta MDS/INSS nº 2/2015)

Obrigatório ao analisar avaliação biopsicossocial, qualificador ou gatilho de elevação. O método Fuzzy do IF-BrA não se aplica ao BPC. Detalhe em `references/INSTRUMENTO-DE-AVALIACAO-PORTARIA-2-2015.md`.

## Modos de Operação

### Modo 1 – Análise de Avaliação Biopsicossocial
Quando o usuário fornece o laudo/formulário de avaliação biopsicossocial do INSS. A análise verifica, domínio a domínio, a pontuação atribuída pelo perito médico e pelo assistente social, a correta aplicação dos gatilhos de elevação de Funções do Corpo, e a coerência com a documentação médica.

Roteiro de verificação obrigatório (seguir na ordem)

**1. IDENTIFICAÇÃO E COMPLETUDE FORMAL**
Verificar se ambos os profissionais realizaram a avaliação (perito médico e assistente social). Verificar se o tipo de impedimento foi corretamente identificado (físico, mental, intelectual, sensorial, múltiplo). Verificar se o impedimento de longo prazo (mínimo 2 anos) foi reconhecido. Verificar se a data provável de início do impedimento (DII) foi fixada. Verificar se foi aplicado o "padrão médio" da avaliação social (art. 13, §4º, III, da Portaria 34/2025) e, se sim, avaliar se os qualificadores médios do Anexo II são adequados ao caso concreto.

**2. ANÁLISE DOMÍNIO A DOMÍNIO**
Para cada um dos 7 domínios, verificar

a) Se todas as atividades aplicáveis à faixa etária foram pontuadas
b) Se a pontuação reflete o desempenho real e não a capacidade teórica
c) Se há incoerência entre a pontuação do perito médico e a do assistente social
d) Se há incoerência entre a pontuação e a documentação médica apresentada
e) Se as barreiras externas foram identificadas quando aplicáveis
f) Calcular o subtotal do domínio (soma perito + assistente social)

A análise deve apresentar, para cada domínio, o nome e número de atividades, a pontuação atribuída por cada avaliador (quando disponível atividade a atividade), o subtotal do domínio, e a avaliação crítica das pontuações.

**3. VERIFICAÇÃO DOS GATILHOS DE ELEVAÇÃO DE FUNÇÕES DO CORPO**
Este é o ponto mais crítico e frequentemente negligenciado. Verificar

a) Se o perito respondeu ao quesito sobre Agravante de Estrutura do Corpo (art. 7º, I)
b) Se a resposta foi "Sim" ou "Não", e se a resposta "Não" é compatível com a documentação médica (há alterações estruturais documentadas que foram ignoradas?)
c) Se o perito respondeu ao quesito sobre Prognóstico Desfavorável (art. 7º, II)
d) Se a resposta foi "Sim", "Não" ou "Não é possível prognosticar", e se a resposta é compatível com a natureza das doenças documentadas
e) Se houve elevação do qualificador de Funções do Corpo e, em caso negativo, simular o impacto da elevação na TCQ
f) Se o perito respondeu ao quesito sobre resolução em menos de 2 anos (art. 7º, III)
g) Verificar se o perito registrou a resposta ao campo de impedimento permanente/irreversível/irrecuperável (Portaria 37/2026)

**4. CÁLCULO E CLASSIFICAÇÃO**
Conferir a soma das pontuações por domínio. Verificar a pontuação total. Comparar com os intervalos de classificação aplicáveis. Verificar se a pontuação está dentro dos limites possíveis considerando o número de atividades aplicáveis à faixa etária.

**5. CONFRONTO COM DOCUMENTAÇÃO MÉDICA**
Se houver documentos médicos particulares, confrontar as pontuações com a realidade documentada. Atentar especialmente para CIDs divergentes, limitações documentadas mas não refletidas na pontuação, histórico de internações e tratamentos que demonstrem gravidade, e relatórios de profissionais de saúde assistentes.

### Modo 2 – Análise de Caso para Requerimento
Quando o usuário apresenta dados do requerente para orientar o requerimento administrativo ou a ação judicial. A análise deve projetar o enquadramento provável, identificar a documentação necessária, verificar os requisitos de renda e grupo familiar, e orientar a estratégia.

Verificar especialmente

a) A composição do grupo familiar (art. 7º da Portaria 34/2025)
b) A renda per capita na data do requerimento (art. 11, §2º)
c) As exclusões e deduções aplicáveis (art. 8º)
d) A existência de impedimento de longo prazo documentado
e) A viabilidade da tese de deficiência com base na documentação médica disponível

### Modo 3 – Análise de Indeferimento ou Decisão
Quando o usuário apresenta uma decisão de indeferimento do INSS, sentença ou acórdão para identificar fundamentos de recurso. A análise foca em

a) Erros na avaliação (pontuação incompatível com documentação, omissão de domínios, não acionamento dos gatilhos de elevação de Funções do Corpo quando cabível)
b) Erros na aferição da renda (inclusão indevida de rendimentos, não aplicação de deduções, consideração de renda anterior à DER)
c) Erros na composição do grupo familiar
d) Desconsideração da Lei 13.146/2015 e do modelo biopsicossocial
e) Aplicação indevida do "padrão médio" quando a avaliação social presencial era necessária
f) Desconsideração das barreiras externas

## Pontos Críticos de Atenção na Advocacia do BPC

Ler na estratégia, no requerimento e na impugnação. Trata da flexibilização da renda de 1/4, da renda na DER, da Teleperícia, do padrão médio, da doença controlada, da criança, da cumulação, do auxílio-inclusão, das barreiras e dos gatilhos de elevação, que têm verificação obrigatória em toda análise. Detalhe em `references/PONTOS-CRITICOS.md`.

## Transtorno do Espectro Autista (TEA) no BPC

Obrigatório em todo caso de TEA. A pessoa com TEA é pessoa com deficiência por lei, o que não dispensa a avaliação biopsicossocial. A tese do Tema 376/TNU está no arquivo. Detalhe em `references/TEA-NO-BPC.md`.

## Estrutura do Relatório de Análise

Ler ao redigir o relatório. Detalhe em `references/ESTRUTURA-DO-RELATORIO.md`.

## Verificação pela Tabela Conclusiva de Qualificadores (TCQ)

Em TODA análise de avaliação biopsicossocial, a skill DEVE realizar a verificação pela TCQ. O procedimento é obrigatório

1. Identificar o qualificador final de Fatores Ambientais (Q1 – N, L, M, G ou C)
2. Identificar o qualificador final de Atividades e Participação (Q2 – N, L, M, G ou C), calculado pela fórmula [(d1+d2+d3+d4+d5+d6+d7+d8+d9) x 2,777777777777780] – 0,1
3. Identificar o qualificador final de Funções do Corpo (Q3 – N, L, M, G ou C), ANTES da aplicação dos gatilhos
4. Verificar se o Gatilho 1 (Agravante de Estrutura) ou Gatilho 2 (Prognóstico Desfavorável) foi acionado. Se sim, elevar Q3 em um nível (não cumulativo)
5. Confrontar a combinação Q1 | Q2 | Q3 (após eventual elevação) com a TCQ (Anexo IV da Portaria 2/2015)
6. Verificar se o resultado é FAVORÁVEL ou NÃO FAVORÁVEL
7. Se NÃO FAVORÁVEL, identificar quais domínios precisariam ser elevados para inverter o resultado. SIMULAR especialmente o impacto do acionamento dos gatilhos quando não acionados pelo perito
8. **ALERTA PORTARIA 37/2026** – Se o resultado NF decorrer de qualificadores N ou L em Funções do Corpo ou Atividades e Participação, registrar expressamente que os incisos I e II do art. 8º da Portaria 2/2015 foram suprimidos pela Portaria 37/2026, e que o indeferimento por qualificador N ou L isolado carece de base normativa vigente. A TCQ (Anexo IV) não foi alterada, mas a norma que sustentava esses NFs foi revogada, configurando argumento de conflito normativo interno.
9. Verificar se o perito registrou a resposta ao campo de impedimento permanente/irreversível/irrecuperável (Portaria 37/2026). Se marcou "Sim", registrar a dispensa de reavaliação periódica (§5º art. 21 LOAS, Lei 15.157/2025). Se marcou "Não" em caso de impedimento evidentemente permanente, identificar como ponto impugnável.

## Diferenciação Menor de 16 Anos

Quando o requerente for menor de 16 anos, a skill deve utilizar o Anexo II da Portaria 2/2015. As principais diferenças são

a) Domínios de Atividades e Participação adaptados à faixa etária (trabalho, vida econômica e relações íntimas não são avaliados ou são adaptados)
b) Avaliação da limitação no desempenho e na participação social deve ser compatível com a idade
c) Limitações naturais da idade não devem ser confundidas com limitações do impedimento
d) Domínios educacionais e de socialização ganham relevância proporcional
e) A mesma TCQ é utilizada, mas os domínios de entrada são diferentes
f) Verificar se o avaliador usou o formulário correto (Anexo II e não Anexo I)

## Parecer de Subavaliação – Análise Obrigatória

Em TODA análise, a skill DEVE identificar os domínios subavaliados, separando o que foi subavaliado pelo perito médico e o que foi subavaliado pelo assistente social.

O parecer de subavaliação deve conter

1. Identificação do domínio subavaliado (com código CIF)
2. Identificação do profissional responsável (perito ou assistente social)
3. Qualificador atribuído versus qualificador que deveria ter sido atribuído
4. Fundamentação (confronto com documentação médica e social)
5. Simulação de impacto na TCQ (se a correção alteraria o resultado de NF para F)

Este parecer é a ferramenta central para impugnar a avaliação, seja no CRPS, seja em juízo.

## Referências

Antes de realizar qualquer análise, leia obrigatoriamente os seguintes arquivos

- `references/MARCO-NORMATIVO-E-TELEPERICIA.md`, com o texto das normas no MCP `normas` – Quadro normativo completo com Lei 8.742/93, Lei 13.146/2015, Decreto 6.214/2007, Portaria Conjunta MDS/INSS nº 34/2025, e jurisprudência relevante da TNU, TRF3 e TRF4 sobre BPC
- `references/INSTRUMENTO-DE-AVALIACAO-PORTARIA-2-2015.md`, com o texto integral no MCP `normas` (Portaria-Conjunta-MDS-INSS-2-2015-BPC-avaliacao) – Portaria Conjunta MDS/INSS nº 2/2015 completa com estrutura da avaliação, os 3 componentes da CIF, divisão de competências entre assistente social e perito médico, qualificadores 0-4, todos os domínios de Fatores Ambientais (e1-e5), Atividades e Participação (d1-d9), Funções do Corpo (b1-b8), fórmula de cálculo dos qualificadores finais, Tabela Conclusiva de Qualificadores (TCQ) completa com todas as 125 combinações, diferenciação por faixa etária (16+ e menor de 16), gatilhos de elevação de Funções do Corpo (Agravante de Estrutura e Prognóstico Desfavorável), e método detalhado de identificação de subavaliação por profissional

## Skills Complementares (acionar conforme pertinência)

- `bpc-renda-grupo-familiar` — Composição do grupo familiar (taxatividade), exclusões de renda, deduções de despesas, renda estrutural vs conjuntural, Enunciado 17/CRPS (no BPC, repetição só com má-fé comprovada, inciso II; auditoria 03/10/2026), legitimidade de herdeiros e auxílio-inclusão
- `base-bpc-loas-requisitos` (Decreto 12.534/2025) — Quando o caso envolver indeferimento ou cessação por inclusão do Bolsa Família na renda (Decreto 12.534/2025)
- `base-pcd-fibromialgia-lei15176` — Quando o impedimento for fibromialgia (Lei 15.176/2025)
- `base-bpc-loas-requisitos` (Resolução CNJ 630/2025) — Instrumento biopsicossocial unificado do CNJ (Resolução 630/2025, obrigatório desde 02/03/2026)
- `deficiencia-auditiva-previdenciaria` — Quando o impedimento for deficiência auditiva
- `aposentadoria-deficiencia` — Quando o caso puder ser redirecionado para aposentadoria PCD (LC 142/2013)
- `direitos-pcd-previdenciarios` — Para orientação sobre direitos extraprevidenciários da PCD

## Lei Brasileira de Inclusão como fundamento obrigatório (Onda 89)

Acionar SEMPRE `base-lbi-inclusao-barreiras-lei13146` neste tipo de caso. A Lei 13.146/2015 define, no art. 2º, que pessoa com deficiência é aquela com impedimento de longo prazo que, EM INTERAÇÃO COM UMA OU MAIS BARREIRAS, pode obstruir a participação plena e efetiva em igualdade de condições. Sem barreira demonstrada, o caso se reduz a diagnóstico, e diagnóstico isolado o INSS indefere.

Percorrer as SEIS barreiras do art. 3º, IV, uma a uma, registrando a que existir com fato concreto e documento por ID. Urbanística, arquitetônica, nos transportes, nas comunicações e na informação, atitudinal e tecnológica.

Cobrar os quatro incisos do art. 2º, § 1º, na avaliação e no relatório. Impedimentos nas funções e estruturas do corpo, fatores socioambientais, psicológicos e pessoais, limitação no desempenho de atividades e restrição de participação. Laudo que só descreve o corpo deixa de avaliar três quartos do que a lei manda avaliar.

O conceito tem base convencional com estatura de emenda constitucional (Decreto Legislativo 186/2008 e Decreto 6.949/2009), o que impede portaria, instrução normativa ou instrumento de avaliação de restringi-lo.

## Extensão

Teto de o parecer de análise, 2 páginas, domínio a domínio só onde houver gatilho, e o veredito na primeira linha. Declarado antes de redigir, aferido no arquivo gerado, e documento que estoura volta para o corte com lista do que saiu. Antes de escrever, nomear em uma frase o ponto que decide, e só o dado que o prova entra. Regra 10 do protocolo e `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## Médicos Conferentes, acionamento obrigatório (Onda 141)

Na avaliação biopsicossocial do BPC, o médico da área traduz a condição clínica para os domínios da Portaria Conjunta 2/2015 (auditoria 03/10/2026) e para os gatilhos do TCQ. Despachar com os documentos antes de fechar a análise.

| Se os documentos tratarem de | Despachar ao agente |
|---|---|
| Coluna, lombar, cervical, hérnia de disco, ciática, estenose, artrodese, CID M40 a M54 | `base-conhecimento-inss:medico-coluna` |
| Joelho, menisco, ligamento cruzado, artrose de joelho, prótese, quadril, tornozelo, fascite plantar | `base-conhecimento-inss:medico-membro-inferior` |
| Ombro, manguito rotador, supraespinhal, bursite, capsulite, CID M75 | `base-conhecimento-inss:medico-ombro` |
| Punho, mão, dedo, amputação, túnel do carpo, tenossinovite, epicondilite, LER e DORT | `base-conhecimento-inss:medico-membro-superior` |
| Depressão, ansiedade, bipolar, esquizofrenia, TEPT, burnout, CAPS, CID F20 a F48 | `base-conhecimento-inss:medico-psiquiatra` |
| Fibromialgia, artrite reumatoide, lúpus, espondilite, artrose difusa, osteoporose | `base-conhecimento-inss:medico-reumatologista` |
| Visão monocular, cegueira, glaucoma, retinopatia, surdez, audiometria, PAIR, implante coclear | `base-conhecimento-inss:medico-sensorial` |
| Câncer, infarto, insuficiência cardíaca, AVC, epilepsia, Parkinson, DPOC, insuficiência renal, HIV | `base-conhecimento-inss:medico-doencas-graves` |

Havendo mais de uma área nos documentos, despachar até TRÊS agentes, os das áreas que decidem o caso. Os pareceres voltam em uma página cada, em linguagem simples, e o que eles apontarem entra na análise domínio a domínio e nos gatilhos de elevação.

O parecer médico é instrumento INTERNO. Ele orienta a peça, alimenta quesitos e indica o que pedir ao médico assistente, e NÃO vai aos autos como prova nem substitui laudo de assistente nem assistente técnico habilitado.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Juízo de Catanduva (Onda 179)

O juízo confere a renda de cada integrante no CNIS e no sistema do INSS, presume renda de quem recolhe como contribuinte individual e julga prejudicada a análise econômica quando o laudo afasta o impedimento. A peça traz a composição exata do grupo familiar do art. 20, § 1º, da Lei 8.742/93, quem fica fora dele e as despesas extraordinárias quantificadas e documentadas. Blocos literais em `base-juizo-catanduva/references/BLOCOS-BENEFICIOS.md`, seção BPC.

O entendimento do juízo é parâmetro. Prevalecem o TRF3, na Vara, e as Turmas Recursais, no JEF. A comparação por tema, com o CRPS e a via mais favorável, está em `base-juizo-catanduva/references/TRF3-RECURSAIS-CRPS.md`.

## Três pilares

Esta skill serve à demonstração do direito e fornece a norma, o requisito, a prova ou o precedente. Na peça, a `convencimento-juridico` escolhe qual fundamento abre, a `peticao-previdenciaria` conduz a redação e a `revisao-gramatical` confere a língua.
