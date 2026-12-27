---
name: aposentadoria-deficiencia
description: "Aposentadoria da pessoa com deficiência pela LC 142/2013, fibromialgia (Lei 15.176/2025) e TEA na aposentadoria PCD. Use SEMPRE que mencionar LC 142, aposentadoria PCD, aposentadoria pessoa com deficiência, IF-BrA, IFBr, grau de deficiência, método Fuzzy, avaliação biopsicossocial, perícia funcional INSS, Portaria Interministerial 1/2014, domínios da deficiência, conversão tempo deficiência, impedimento de longo prazo, fibromialgia, Lei 15.176, CID M79.7, dor crônica generalizada. Use TAMBÉM em casos de TEA, autismo, Asperger, F84, 6A02, CID 11 autismo, Lei 12.764, Berenice Piana, CIPTEA, comorbidades autismo, dupla codificação CID DSM-5-TR, DID autismo, IF-BrA autismo, domínios sensíveis autismo, Fuzzy autismo, diagnóstico tardio autismo. Abrange requerimento administrativo, fase judicial, análise de laudo funcional, revisão de pontuação, Fuzzy e conversão. NÃO use para BPC/LOAS, incapacidade ou consultas genéricas sem vínculo com aposentadoria."
---

# Skill de Análise de Aposentadoria da Pessoa com Deficiência (LC 142/2013)

## Visão Geral

Esta skill realiza análise técnico-jurídica completa de requerimentos de aposentadoria da pessoa com deficiência, com foco na avaliação do IF-BrA (Índice de Funcionalidade Brasileiro Aplicado para Fins de Aposentadoria), na verificação da pontuação por domínios, na aplicação do Método Linguístico Fuzzy e no enquadramento nos graus de deficiência previstos na LC 142/2013. O objetivo é sempre defender a tese mais favorável ao segurado, identificando erros na avaliação funcional do INSS e fundamentando a revisão judicial ou administrativa.

## Fluxo de Trabalho

1. Leia este SKILL.md completamente
2. Leia `base-pcd-if-bra-metodologia/SKILL.md` para obter a estrutura completa do instrumento IF-BrA com domínios, atividades, escala de pontuação, Fuzzy e classificação
3. Leia `base-aposentadoria-pcd-lc142/SKILL.md` para obter o quadro normativo completo (LC 142/2013, Portaria Interministerial 1/2014, Lei 13.146/2015, Decreto 3.048/99, IN 128/2022)
4. Receba o caso do usuário (pode ser laudo funcional do INSS, decisão administrativa, sentença judicial, dados do segurado, ou combinação desses documentos)
5. Execute a análise conforme o modo de operação aplicável
6. Gere o relatório analítico ou oriente a estratégia processual

## Regras Críticas

### Dois-pontos
Dois-pontos só antes de citação literal ou de enumeração de pedidos ou requisitos, e nunca antes de miniconclusão. O complemento lógico entra no mesmo período por conectivo ou subordinação, sem picar o texto em frases soltas (Onda 163).

### Honestidade Radical
Se a avaliação funcional do INSS estiver correta e a pontuação refletir adequadamente a condição do segurado, diga isso com transparência. Não force enquadramentos em graus superiores sem fundamento. Entretanto, sempre verifique se o método Fuzzy foi aplicado corretamente, pois esse é o ponto mais negligenciado nas avaliações.

### Verificação de Fontes
Todos os fundamentos normativos citados devem ser conferidos. Nunca invente artigos, enunciados, súmulas ou precedentes. Se não houver base normativa para determinada tese, declare a controvérsia ou a ausência de precedentes.

### Tom e Estilo
A análise deve ser contundente, técnica e persuasiva. Opiniões firmes sem hesitação. Parágrafos curtos. Tópicos integrados de forma lógica, clara e fundamentada.

## Marco Normativo Essencial

A aposentadoria da pessoa com deficiência está fundamentada no art. 201, §1º, da Constituição Federal, regulamentada pela Lei Complementar nº 142, de 8 de maio de 2013, e operacionalizada pela Portaria Interministerial AGU/MPS/MF/SEDH/MP nº 1, de 27 de janeiro de 2014, que aprovou o IF-BrA como instrumento de avaliação. A Lei 13.146/2015 (Estatuto da Pessoa com Deficiência) complementa o conceito de pessoa com deficiência e reforça o modelo biopsicossocial baseado na CIF.

### Conceito de Pessoa com Deficiência (para fins de aposentadoria)
Aquela que tem impedimentos de longo prazo de natureza física, mental, intelectual ou sensorial, os quais, em interação com diversas barreiras, podem obstruir sua participação plena e efetiva na sociedade em igualdade de condições com as demais pessoas (art. 2º da LC 142/2013, harmonizado com art. 2º da Lei 13.146/2015).

### Impedimento de Longo Prazo
Aquele que produza efeitos de natureza física, mental, intelectual ou sensorial pelo prazo mínimo de 2 (dois) anos, contados de forma ininterrupta (art. 3º da Portaria Interministerial 1/2014).

### Requisitos por Modalidade

**Aposentadoria por Tempo de Contribuição da PCD (art. 3º, I a III, da LC 142/2013)**

Deficiência Grave
- Homem com 25 anos de contribuição
- Mulher com 20 anos de contribuição

Deficiência Moderada
- Homem com 29 anos de contribuição
- Mulher com 24 anos de contribuição

Deficiência Leve
- Homem com 33 anos de contribuição
- Mulher com 28 anos de contribuição

Em todas as hipóteses, exige-se carência de 180 contribuições mensais. A renda mensal corresponde a 100% do salário de benefício, sem aplicação do fator previdenciário, salvo se mais vantajoso (art. 9º, I, da LC 142/2013).

O cálculo da aposentadoria PCD após a EC 103/2019 está afetado ao STF no Tema 1497 (RE 1.597.638, repercussão geral reconhecida, mérito pendente). Detalhe e estratégia em `base-aposentadoria-pcd-lc142`, seção Cálculo do benefício (auditoria 12/12/2026).

**Aposentadoria por Idade da PCD (art. 3º, IV, da LC 142/2013)**
- Homem com 60 anos de idade
- Mulher com 55 anos de idade
- Independentemente do grau de deficiência
- Carência de 180 contribuições mensais na condição de pessoa com deficiência
- Renda mensal de 70% + 1% por grupo de 12 contribuições, até o máximo de 30%

### Conversão de Tempos com Graus Variáveis (art. 7º da LC 142/2013)
Se o segurado tornar-se pessoa com deficiência após a filiação ao RGPS, ou tiver alteração no grau de deficiência, os parâmetros são proporcionalmente ajustados. A conversão segue a tabela do art. 70-E do Decreto 3.048/99.

### Aproveitamento de Tempo Especial na Aposentadoria PCD (art. 10 da LC 142/2013 e art. 70-F, §1º, do Decreto 3.048/99)

Obrigatório quando houver tempo especial no período contributivo. O arquivo distingue a acumulação vedada da conversão admitida. Detalhe em `references/TEMPO-ESPECIAL-NA-PCD.md`.

## Modos de Operação

### Modo 1 – Análise de Laudo Funcional do INSS (IF-BrA)
Quando o usuário fornece o laudo/formulário de avaliação funcional do INSS (Formulários 1 a 4 da Portaria Interministerial 1/2014). A análise verifica, domínio a domínio, a pontuação atribuída pelo perito médico e pelo assistente social, a correta aplicação do método Fuzzy, e o enquadramento no grau de deficiência.

Roteiro de verificação obrigatório (seguir na ordem)

1. IDENTIFICAÇÃO E COMPLETUDE FORMAL
   - Todos os 4 formulários foram preenchidos (Identificação, Funções Corporais, Matriz, Fuzzy)?
   - A avaliação foi realizada por DOIS profissionais (perito médico E assistente social)?
   - O tipo de deficiência está corretamente identificado (física, mental, intelectual, sensorial)?
   - A data provável de início da deficiência (DID) foi fixada?
   - O impedimento de longo prazo (mínimo 2 anos ininterruptos) foi reconhecido?

2. ANÁLISE DOMÍNIO A DOMÍNIO
   Para cada um dos 7 domínios, verificar se todas as atividades foram pontuadas, se a pontuação reflete o desempenho real (e não a capacidade teórica), e se há incoerência entre a pontuação do perito médico e a do assistente social. Consulte `base-pcd-if-bra-metodologia/SKILL.md` para a lista completa de atividades por domínio.

3. VERIFICAÇÃO DO MÉTODO FUZZY
   Este é o ponto mais crítico e mais frequentemente negligenciado. Verificar se o Formulário 4 foi preenchido, se os domínios sensíveis foram corretamente identificados conforme o tipo de deficiência, se as condições de aplicação do Fuzzy foram verificadas, e se a redistribuição de pontuação foi realizada corretamente. Consulte `base-pcd-if-bra-metodologia/SKILL.md` para os critérios completos de aplicação do Fuzzy.

4. CÁLCULO E CLASSIFICAÇÃO
   Conferir a soma das pontuações por domínio (perito + assistente social), verificar a pontuação total, e comparar com os intervalos de classificação. Conferir também se a pontuação está dentro dos limites possíveis (mínimo 2.050, máximo 8.200).

5. CONFRONTO COM DOCUMENTAÇÃO MÉDICA
   Se houver documentos médicos particulares, confrontar as pontuações atribuídas com a realidade documentada. Atentar especialmente para CIDs divergentes, limitações documentadas mas não refletidas na pontuação, e histórico de tratamentos que demonstrem gravidade.

### Modo 2 – Análise de Caso para Requerimento
Quando o usuário apresenta dados do segurado para orientar o requerimento administrativo ou a ação judicial. A análise projeta o provável enquadramento, identifica a documentação necessária, e orienta a estratégia.

### Modo 3 – Revisão de Decisão Administrativa ou Judicial
Quando o usuário apresenta uma decisão (indeferimento do INSS, sentença, acórdão) para identificar fundamentos de recurso. A análise foca em erros de aplicação do IF-BrA, desconsideração do Fuzzy, e inobservância da Portaria Interministerial 1/2014.

## Pontos Críticos de Atenção na Advocacia da PCD

### A Portaria Interministerial 1/2014 está em vigor
Apesar da Portaria SEDH nº 30/2015 ter tentado torná-la sem efeito, a posição consolidada é de que a Portaria 1/2014 permanece vigente. A TNU já decidiu que a aferição da deficiência deve obedecer as diretrizes da Portaria Interministerial de 2014, baseada na CIF. Essa questão pode surgir como argumento da defesa do INSS e deve ser prontamente rebatida.

### Método Fuzzy é obrigatório quando cabível
Muitas avaliações do INSS simplesmente não aplicam o método Fuzzy, mesmo quando as condições de aplicação estão presentes. Isso distorce gravemente a pontuação e pode rebaixar indevidamente o grau de deficiência. A não aplicação do Fuzzy, quando cabível, é vício que invalida a avaliação.

### Desempenho versus Capacidade
A pontuação no IF-BrA deve refletir o desempenho do indivíduo em seu ambiente habitual, e não a sua capacidade teórica. Se o perito pontuou pela capacidade e não pelo desempenho, a avaliação está viciada. A exceção é quando o indivíduo não realiza a atividade por opção pessoal, e não por barreira externa ou limitação.

### Barreiras Externas
O IF-BrA exige a identificação de barreiras externas (Produtos e Tecnologia, Ambiente Natural, Apoio e Relacionamentos, Atitudes, Serviços, Sistemas e Políticas). A omissão das barreiras externas compromete a integralidade da avaliação e pode ser objeto de impugnação.

### Variação de Grau ao Longo do Tempo
A LC 142/2013 prevê expressamente a possibilidade de variação no grau de deficiência ao longo da vida contributiva do segurado. A avaliação deve identificar os períodos em cada grau para possibilitar a conversão proporcional do tempo.

### Relação com a Lei 13.146/2015 (Estatuto da Pessoa com Deficiência)
O conceito de pessoa com deficiência da Lei 13.146/2015 (art. 2º) reforça o modelo biopsicossocial e a interação entre impedimentos e barreiras. Esse conceito deve ser invocado para ampliar a proteção do segurado, especialmente quando o INSS adotar visão restritiva focada apenas no aspecto médico.

### Prova do Tempo de Deficiência Anterior à LC 142/2013
O art. 6º, §2º, da LC 142/2013 veda a comprovação de tempo de contribuição na condição de segurado com deficiência, em período anterior à vigência da lei, por meio de prova exclusivamente testemunhal. A prova documental (laudos médicos, atestados, histórico de tratamento) é essencial para reconhecer períodos pretéritos.

## Estrutura do Relatório de Análise

Ler ao redigir o relatório. Detalhe em `references/ESTRUTURA-DO-RELATORIO.md`.

## Referências

Antes de realizar qualquer análise, leia obrigatoriamente os seguintes arquivos.

- `base-pcd-if-bra-metodologia/SKILL.md` – Estrutura completa do IF-BrA com domínios, atividades, escala de pontuação, método Fuzzy, critérios de classificação e tabela de domínios sensíveis por tipo de deficiência
- `base-aposentadoria-pcd-lc142/SKILL.md` – Quadro normativo completo com LC 142/2013, Portaria Interministerial 1/2014, Lei 13.146/2015, Decreto 3.048/99 (arts. 70-A a 70-I), IN 128/2022, e jurisprudência relevante da TNU, TRF3 e TRF4
- `base-pcd-fibromialgia-lei15176/SKILL.md` – Fibromialgia como deficiência pela Lei 15.176/2025, CID M79.7/MG30.01, domínios sensíveis, estratégias de prova e particularidades do IF-BrA

---

## Fibromialgia como Deficiência — Lei 15.176/2025

### Marco Legal

A Lei 15.176, de 04/04/2025, reconhece expressamente a fibromialgia como deficiência para todos os fins legais. É autoaplicável. O reconhecimento independe de regulamentação e se aplica imediatamente à LC 142/2013 (aposentadoria PCD) e à Lei 8.742/93 (BPC/LOAS).

### CID

CID-10 M79.7 (fibromialgia). CID-11 MG30.01 (síndrome da dor crônica generalizada primária). Ambas são aceitas.

### Impacto na Aposentadoria PCD

A fibromialgia, como deficiência reconhecida por lei, permite enquadramento na LC 142/2013. O grau (grave, moderado, leve) dependerá da avaliação biopsicossocial pelo IF-BrA. Os domínios mais impactados pela fibromialgia são tipicamente Vida Doméstica, Mobilidade e Socialização e Vida Comunitária, domínios do IF-BrA (auditoria 03/10/2026).

### Particularidades no IF-BrA

A fibromialgia produz impacto funcional variável e multidimensional. A avaliação deve considerar a dor crônica generalizada, a fadiga, os distúrbios cognitivos (fibrofog) e os transtornos de sono como fatores que afetam todas as dimensões da vida do segurado. A pontuação tende a ser dispersa entre múltiplos domínios, diferentemente de deficiências físicas localizadas.

### Estratégia Probatória

Laudo reumatológico com diagnóstico de fibromialgia e descrição funcional detalhada. Documentação de tratamentos realizados (medicamentos, fisioterapia, psicoterapia). Relatório de impacto nas atividades diárias e laborais. Se possível, avaliação funcional por terapeuta ocupacional ou fisioterapeuta documentando as limitações concretas.

Consulte `base-pcd-fibromialgia-lei15176/SKILL.md` para fundamentação completa, Lei 15.176/2025, histórico legislativo, particularidades por tipo de deficiência e estratégias detalhadas.

## Transtorno do Espectro Autista (TEA) na Aposentadoria PCD

Obrigatório em todo caso de TEA, inclusive para a DID, os domínios sensíveis e os quesitos. Detalhe em `references/TEA-NA-APOSENTADORIA-PCD.md`.

## Vigilância Normativa — Teleperícia

A Portaria Conjunta DPMF/INSS 19/2026 introduziu a Teleperícia (videoconferência com presença do segurado na APS) para perícia médica inicial, BPC inicial e reavaliação de BPC, com vigência em 13/04/2026. Embora a norma não cite expressamente a avaliação biopsicossocial da LC 142/2013, há risco de extensão futura por ato administrativo. Acompanhar atos posteriores do DPMF e do INSS sobre essa eventual ampliação. Em caso de extensão, aplicar os mesmos critérios de recusa e impugnação tratados nas skills `analise-bpc-loas` e `auditoria-laudo-pericial`.

## Lei Brasileira de Inclusão como fundamento obrigatório (Onda 89)

Acionar SEMPRE `base-lbi-inclusao-barreiras-lei13146` neste tipo de caso. A Lei 13.146/2015 define, no art. 2º, que pessoa com deficiência é aquela com impedimento de longo prazo que, EM INTERAÇÃO COM UMA OU MAIS BARREIRAS, pode obstruir a participação plena e efetiva em igualdade de condições. Sem barreira demonstrada, o caso se reduz a diagnóstico, e diagnóstico isolado o INSS indefere.

Percorrer as SEIS barreiras do art. 3º, IV, uma a uma, registrando a que existir com fato concreto e documento por ID. Urbanística, arquitetônica, nos transportes, nas comunicações e na informação, atitudinal e tecnológica.

Cobrar os quatro incisos do art. 2º, § 1º, na avaliação e no relatório. Impedimentos nas funções e estruturas do corpo, fatores socioambientais, psicológicos e pessoais, limitação no desempenho de atividades e restrição de participação. Laudo que só descreve o corpo deixa de avaliar três quartos do que a lei manda avaliar.

O conceito tem base convencional com estatura de emenda constitucional (Decreto Legislativo 186/2008 e Decreto 6.949/2009), o que impede portaria, instrução normativa ou instrumento de avaliação de restringi-lo.

## Método Fuzzy, verificação obrigatória (Onda 106)

Em TODO caso de aposentadoria PCD, por tempo de contribuição ou por idade, verificar se o Modelo Linguístico Fuzzy era aplicável e se foi aplicado. Três gatilhos, bastando um. Atividade do domínio sensível com 25 ou 50, ou todas com 75. Ausência de auxílio de terceiros sempre que necessário. Resposta positiva à pergunta emblemática do tipo de deficiência. Presente o gatilho, a menor pontuação do domínio sensível se replica para todas as atividades daquele domínio, o que muda a soma e pode mudar o GRAU (e com ele o multiplicador de conversão e o próprio direito).

A omissão é erro técnico frequente e atacável. Checklist, quesitos prontos e roteiro de impugnação em `base-pcd-if-bra-metodologia/references/METODO-FUZZY-APLICACAO-OBRIGATORIA.md`.

## Redação da peça neste tema

Ao transpor esta matéria para peça, seguir o bloco "Aposentadoria da pessoa com deficiência" de `peticao-previdenciaria/references/REDACAO-POR-ESPECIE.md`, que traz os pares de redação genérica e precisa fixados pelo titular. A fórmula é afirmar o fato, localizar a prova por ID, explicar a relevância e formular a consequência, em parágrafos de três a quatro linhas e sem adjetivo de intensidade.

## Médicos Conferentes, acionamento obrigatório (Onda 141)

No IF-BrA, o que decide a pontuação é a funcionalidade, e não o diagnóstico. Despachar o médico da área com os documentos, porque é ele que liga o achado clínico aos sete domínios e às atividades funcionais, e que sustenta a data de início da deficiência.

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

Havendo mais de uma área nos documentos, despachar até TRÊS agentes, os das áreas que decidem o caso. Os pareceres voltam em uma página cada, em linguagem simples, e o que eles apontarem entra nos domínios do IF-BrA, nos quesitos e na fixação da DID.

O parecer médico é instrumento INTERNO. Ele orienta a peça, alimenta quesitos e indica o que pedir ao médico assistente, e NÃO vai aos autos como prova nem substitui laudo de assistente nem assistente técnico habilitado.

## Alerta do juízo de Catanduva

Em 12 sentenças de 12 meses, o juízo não concedeu nenhuma aposentadoria da pessoa com deficiência. A soma das pontuações prevalece sobre o grau escrito no laudo. Medir a pontuação antes de ajuizar, conforme a `alerta-juizo-catanduva`, seção 12 das referências.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Três pilares

Esta skill serve à demonstração do direito e fornece a norma, o requisito, a prova ou o precedente. Na peça, a `convencimento-juridico` escolhe qual fundamento abre, a `peticao-previdenciaria` conduz a redação e a `revisao-gramatical` confere a língua.
