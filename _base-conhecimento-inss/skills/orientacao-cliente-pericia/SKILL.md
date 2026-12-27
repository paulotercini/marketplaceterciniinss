---
name: orientacao-cliente-pericia
description: Skill de orientação ao cliente para perícia médica e avaliação biopsicossocial, judicial e administrativa. Use SEMPRE que mencionar orientar cliente para perícia, orientação pré-perícia, preparar segurado para perícia, como se portar na perícia, o que falar na perícia, o que levar na perícia, carta de orientação ao cliente, orientação para perícia judicial, perícia administrativa, Teleperícia, análise documental, avaliação biopsicossocial, IF-BrA, TCQ, perícia B31, B32, B91, B92, B94, BPC, LOAS, aposentadoria PCD, LC 142, auxílio-acidente, auxílio-doença, aposentadoria por invalidez, incapacidade permanente, perícia agendada no fórum, perícia agendada no INSS, orientar assistente social, demonstração para perícia, postura na perícia, o que não fazer na perícia. Acionar AUTOMATICAMENTE em agendamento de perícia judicial ou administrativa. NÃO use para auditoria de laudo (skill auditoria-laudo-pericial) nem para quesitos (skill peticao-previdenciaria).
---

# Skill de Orientação ao Cliente para Perícia Médica e Avaliação Biopsicossocial

## Visão Geral

Esta skill produz documento .docx de orientação ao cliente no padrão visual do escritório, entregável no WhatsApp ou impresso, com todas as informações que o segurado precisa para se preparar para perícia médica ou avaliação biopsicossocial. A orientação varia conforme a espécie do benefício e o rito (administrativo ou judicial), porque as perguntas, o foco do perito e o método de avaliação são distintos.

O documento não é genérico. É redigido para o cliente concreto, com dados do processo, histórico da doença, relação com a profissão e referência aos documentos médicos dos autos ou do processo administrativo.

## Princípio fundamental

O cliente na perícia é testemunha da própria condição. A perícia é o único momento em que o julgador vai ouvir, por intermédio do perito, o relato direto do segurado sobre como a doença ou sequela afeta sua vida e seu trabalho. Orientação deficiente ou ausente deixa essa oportunidade perdida e pode levar à derrota em casos tecnicamente fortes.

A honestidade radical é regra. Cliente orientado a simular ou exagerar será desmascarado. A técnica é ensinar o cliente a descrever a realidade da sua limitação em linguagem funcional, vinculada ao conceito jurídico do benefício pleiteado.

## Fluxo de trabalho

Passo 1. Identificar a espécie do benefício e o rito da perícia. A tabela abaixo direciona ao arquivo de referência correto.

| Situação | Arquivo de referência |
|---|---|
| B31 (auxílio por incapacidade temporária) judicial | `references/INCAPACIDADE.md` |
| B32 ou B91 (aposentadoria por incapacidade permanente; auxílio acidentário) judicial | `references/INCAPACIDADE.md` |
| B92 (aposentadoria por incapacidade acidentária) judicial | `references/INCAPACIDADE.md` |
| B94 (auxílio-acidente) judicial | `references/AUXILIO-ACIDENTE.md` |
| BPC/LOAS judicial (avaliação biopsicossocial por dois profissionais) | `references/BPC-LOAS.md` |
| Aposentadoria PCD pela LC 142/2013 (IF-BrA) judicial | `references/APOSENTADORIA-PCD.md` |
| Qualquer espécie em rito administrativo, incluindo Teleperícia e análise documental | `references/PERICIA-ADMINISTRATIVA.md` (ler em conjunto com a referência da espécie) |

Passo 2. Ler a referência aplicável em conjunto com esta SKILL.md. As referências complementam, não substituem as regras gerais.

Passo 3. Coletar do usuário ou dos documentos do caso as informações mínimas necessárias. Dados do processo (número, vara, cidade), dados da perícia (data, horário, local, nome do perito), CID e histórico da doença, profissão habitual e tarefas concretas, documentos médicos relevantes com referência por ID ou descrição, benefícios anteriores com NB e períodos.

Passo 4. Redigir o documento .docx seguindo o padrão do escritório (Bookman Old Style 12pt, espaçamento 1,5, justificado, cabeçalho timbrado, rodapé com endereço, fonte Bell MT no título do timbre). Estrutura do documento na seção abaixo.

Passo 5. Revisar o documento quanto à aderência à realidade do caso, linguagem acessível ao cliente e completude dos pontos críticos da referência aplicável.

## Regra de escopo (Onda 94). SOMENTE o ato pericial

O documento trata EXCLUSIVAMENTE do ato pericial. NÃO incluir logística nem etiqueta, nada de como se vestir, horário de chegada, descanso na véspera, dados de endereço e sala, duração média ou tom de voz. Essas informações o advogado passa pessoalmente ao cliente. Cada linha do documento existe para uma única finalidade, o cliente entender o que será avaliado e saber demonstrar, com a verdade, o requisito jurídico do benefício.

O documento é CURTO, uma página, no máximo uma e meia. Autoexplicativo, o cliente estuda sozinho e entende sem ajuda. Linguagem simples de ponta a ponta, frases curtas, palavras do cotidiano, exemplos da vida e da profissão REAL do cliente.

## Controle do comparecimento pelo escritório (Onda 226)

Este controle é interno e não entra no documento do cliente.

1. Confirmar com o cliente a data e o local da perícia, por escrito, e obter a resposta.
2. Havendo impedimento, justificar nos autos com documento antes da data ou, no máximo, antes da sentença.
3. No dia seguinte à perícia, confirmar o comparecimento e registrar no CRM.
4. Proferida sentença por ausência, conferir se o cliente compareceu. Se compareceu, opor embargos de declaração por erro de fato, com a prova do ato. O JEF de Catanduva já anulou sentença assim, porque o laudo foi juntado depois dela.

A sentença por ausência resolve o mérito e impede a repropositura do mesmo pedido, conforme o modelo do juízo em `base-juizo-catanduva/references/BLOCOS-BENEFICIOS.md`, "Ausência à perícia".

## Estrutura padrão do documento de orientação (Onda 94)

Toda orientação segue a estrutura enxuta abaixo. É o espelho do `estudo-pre-pericia` traduzido para a linguagem do cliente, as duas peças saem do mesmo levantamento.

1. **Título centralizado.** ORIENTAÇÃO PARA A SUA PERÍCIA ou ORIENTAÇÃO PARA A SUA AVALIAÇÃO, conforme o caso.
2. **Destinatário.** Nome do cliente em itálico abaixo do título.
3. **O PONTO MAIS IMPORTANTE.** Primeira seção, em destaque visual (caixa ou negrito). UM único ponto-chave, aquele em que o cliente deve bater na tecla durante toda a perícia, extraído do ponto decisivo do `estudo-pre-pericia` e escrito na linguagem do cliente. Fecha com a frase-chave memorizável. Exemplo para B94, "Consigo trabalhar, mas demoro mais, me canso mais e preciso de mais cuidado. Isso é o que o senhor precisa que o perito entenda."
4. **O que o perito vai avaliar.** Três a cinco tópicos de uma linha, em linguagem comum, explicando o que aquele tipo de perícia mede (a capacidade para o SEU trabalho, os domínios da vida diária, a sequela e a diferença no serviço, conforme a espécie).
5. **O que explicar ao perito.** Núcleo do documento. Tópicos curtos, cada um ligando uma limitação verdadeira do cliente a uma tarefa concreta do trabalho ou da vida diária. Personalizado com a profissão e o histórico real.
6. **Perguntas que devem vir e como responder.** Três a cinco pares pergunta-resposta, com o núcleo verdadeiro da resposta, nunca script decorado.
7. **Durante o exame físico** (quando houver). O que mostrar espontaneamente e como permitir o exame. Em BPC e aposentadoria PCD, tópico próprio sobre a conversa com o assistente social.
8. **O que não fazer.** Três a cinco tópicos, lista negativa da espécie (minimizar por orgulho, exagerar, responder o que não foi perguntado, discutir com o perito).
9. **Documentos na mão.** Somente os que instruem o ato, laudos e exames originais com cópias e caixas de medicamentos em uso.
10. **Fechamento.** Local, data por extenso, assinatura do Dr. Paulo Roberto Tercini Filho, OAB/SP 331.110.

A instrução de contato imediato após a perícia o advogado dá verbalmente na reunião. Não ocupa espaço no documento.

## Regras gerais aplicáveis a todas as orientações

### Proibição absoluta de dois pontos
Não utilizar dois pontos em qualquer ponto do texto, salvo em citações literais ou em identificação de campo (ex. "Horário — 10h"). Frases com explicação devem usar ponto final e iniciar novo período.

### Linguagem acessível
O destinatário é o cliente, não o julgador. Usar frases curtas, palavras do cotidiano, exemplos da profissão real do cliente. Evitar jargão jurídico. Quando houver referência a conceito técnico (art. 86, Tema 416/STJ, IF-BrA), explicar em linguagem comum.

### Vinculação ao conceito jurídico do benefício
Cada benefício tem um requisito central distinto. A orientação deve levar o cliente a demonstrar exatamente esse requisito na perícia, em suas próprias palavras.

- B31/B91 — incapacidade temporária para o trabalho habitual. Cliente precisa demonstrar que atualmente não consegue desempenhar a atividade.
- B32/B92 — incapacidade total e permanente para qualquer atividade que garanta subsistência, considerando idade, escolaridade e condições pessoais. Cliente precisa demonstrar inviabilidade de reabilitação.
- B94 — sequela consolidada que reduz a capacidade para a atividade habitual. Cliente precisa demonstrar que trabalha com mais esforço, mais tempo, menos segurança ou menos destreza.
- BPC/LOAS — impedimento de longo prazo (mínimo 2 anos) que, em interação com barreiras, obstrui a participação plena e efetiva na sociedade em igualdade de condições. Cliente precisa demonstrar o impedimento e as barreiras concretas.
- Aposentadoria PCD (LC 142/2013) — deficiência grave, moderada ou leve, de longa duração, que gere restrições para o trabalho ao longo da carreira contributiva. Cliente precisa demonstrar desde quando tem a limitação e como ela afetou a vida laboral ao longo dos anos.

### Honestidade radical
Advertir expressamente contra simulação, exagero e minimização. Simulação é detectada e destrói o caso. Minimização por orgulho ou timidez é a causa mais comum de indeferimento. A verdade bem descrita é suficiente em casos tecnicamente consistentes.

### Frase-chave memorizável
Em todas as orientações, incluir uma frase-chave que o cliente deve memorizar. A frase sintetiza o conceito do benefício em linguagem comum. Exemplo para B94. Consigo trabalhar, mas demoro mais, me canso mais, preciso de mais cuidado com segurança e não tenho mais a mesma destreza. Cada referência traz frases-chave específicas.

### Contato após a perícia
A instrução de contato imediato após a perícia (relatar tudo antes de sair do local, base da eventual impugnação ao laudo) é dada VERBALMENTE pelo advogado na reunião de preparação. Não entra no documento (regra de escopo da Onda 94).

### Adequação à capacidade cognitiva e cultural do cliente
Cliente com baixa escolaridade ou dificuldade de leitura precisa de versão simplificada, com fontes maiores e frases ainda mais curtas. Quando for o caso, oferecer ao advogado leitura assistida da orientação com o cliente antes da perícia.

## Formato do documento final

Gerar em .docx usando docx-js. Padrão de formatação é o seguinte.

- Fonte Bookman Old Style 12pt no corpo
- Espaçamento entre linhas 1,5
- Alinhamento justificado no corpo
- Cabeçalho timbrado na primeira página (ou em todas, a critério) com "ADVOCACIA PREVIDENCIÁRIA" em Bell MT negrito 20pt, "DR. PAULO ROBERTO TERCINI FILHO" em Bookman Old Style negrito 11pt e "OAB/SP 331.110" também em negrito
- Rodapé com "Rua Rui Barbosa, nº 663, Centro, Monte Alto – SP" e "Tel: 16-3242-2908 – Cel: 16-98140-9271"
- Margens A4 de 3 cm
- Listas com marcador • via LevelFormat.BULLET (nunca caractere manual)
- Título centralizado em maiúsculas, negrito, 15pt

## Verificação final antes de entregar

1. O documento trata SOMENTE do ato pericial, sem logística, etiqueta ou dados de endereço (regra de escopo da Onda 94)?
2. A espécie correta do benefício foi identificada e a referência correta foi usada?
3. A orientação está personalizada à profissão e ao histórico clínico do cliente (não sobrevive à troca do nome)?
4. O PONTO MAIS IMPORTANTE abre o documento em destaque, é UM só e traz a frase-chave memorizável do conceito jurídico do benefício?
5. As armadilhas específicas da espécie estão na lista do que não fazer?
6. O documento cabe em uma página, no máximo uma e meia, e é autoexplicativo em linguagem simples?
7. Em caso de Teleperícia, análise documental ou avaliação biopsicossocial por dois profissionais, as peculiaridades estão descritas?
8. Não há dois pontos fora de citações literais ou identificação de campo?

## Referências

Ler obrigatoriamente o arquivo aplicável antes de redigir a orientação.

- `references/INCAPACIDADE.md` — Orientação para B31, B32, B91 e B92 em perícia judicial
- `references/AUXILIO-ACIDENTE.md` — Orientação para B94 em perícia judicial
- `references/BPC-LOAS.md` — Orientação para avaliação biopsicossocial em BPC/LOAS (administrativa e judicial)
- `references/APOSENTADORIA-PCD.md` — Orientação para aposentadoria PCD pela LC 142/2013 (administrativa e judicial), com IF-BrA
- `references/PERICIA-ADMINISTRATIVA.md` — Peculiaridades da perícia administrativa, Teleperícia e análise documental (ler em conjunto com a referência da espécie)

## Skills correlatas

Esta skill se integra com as seguintes skills do escritório.

- `estudo-pre-pericia` para o roteiro interno da reunião do advogado, gerado ANTES deste documento e do mesmo levantamento (o ponto decisivo de lá vira o PONTO MAIS IMPORTANTE daqui)
- `peticao-previdenciaria` para redação de quesitos que serão apresentados antes da perícia judicial
- `auditoria-laudo-pericial` para auditar o laudo após a perícia, com base no relato do cliente coletado conforme a seção 10
- `analise-documental-incapacidade` quando a perícia administrativa ocorrer no regime das Portarias Conjuntas MPS/INSS 13, 14 e 15 de 2026
- `aposentadoria-deficiencia` em casos de aposentadoria PCD pela LC 142/2013
- `analise-bpc-loas` em casos de BPC/LOAS
- `auxilio-acidente-b94` em casos de B94

## Estudo pré-perícia do advogado (Onda 92)

Antes do documento entregável desta skill, o advogado conduz reunião de preparação com o cliente. O roteiro INTERNO dessa reunião é gerado pela skill `estudo-pre-pericia`, em tópicos curtos para leitura em voz alta, com o ponto decisivo da perícia do caso concreto. As duas peças convivem, o estudo guia a reunião e não é entregue ao cliente, esta orientação fica com o cliente depois dela. Os references desta skill servem de fonte de conteúdo ao estudo, sem duplicação.

## Médicos Conferentes, acionamento obrigatório (Onda 141)

Para orientar o cliente com precisão, é preciso saber o que a perícia daquela área vai examinar. Despachar o médico da área com os documentos, e traduzir o que ele apontar em linguagem de cliente.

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

Havendo mais de uma área nos documentos, despachar até TRÊS agentes, os das áreas que decidem o caso. Os pareceres voltam em uma página cada, em linguagem simples, e o que eles apontarem entra no ponto-chave que o cliente deve sustentar na perícia.

O parecer médico é instrumento INTERNO. Ele orienta a peça, alimenta quesitos e indica o que pedir ao médico assistente, e NÃO vai aos autos como prova nem substitui laudo de assistente nem assistente técnico habilitado.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Três pilares

O texto que sai daqui demonstra cada afirmação com a prova ou a norma. Ele convence porque começa pela conclusão e pela providência, na linguagem de quem lê, conforme o `PADRAO-DE-ESCRITA.md` da `base-protocolo-operacional-escritorio`. A língua se confere pela `revisao-gramatical`.
