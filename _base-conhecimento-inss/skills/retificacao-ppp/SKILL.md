---
name: retificacao-ppp
description: "Geração de solicitação de retificação de PPP dirigida à empresa empregadora. Use SEMPRE que mencionar retificação de PPP, correção de PPP, notificação para retificar PPP, solicitar retificação de PPP, PPP com erro, PPP com vício, corrigir campo do PPP, campo 15.3, campo 15.4, campo 15.5, campo 15.7, agente omitido no PPP, grandeza NEN ausente, data de nascimento errada PPP, técnica utilizada incorreta, NR-15 no campo 15.5, campo observações PPP, art. 279 IN 128, art. 281 IN 128, laudo extemporâneo PPP, Tema 132 TST retificação PPP, pedir LTCAT à empresa, ou qualquer situação em que a auditoria de PPP (skill auditoria-ppp) identificar vícios que exigem retificação pela empresa. Acionar AUTOMATICAMENTE após a skill auditoria-ppp quando houver recomendação de retificação. Complementar a auditoria-ppp, peticao-previdenciaria, documentos-comprobatorios-in128 e tema-1124-instrucao-administrativa. NÃO use para petições judiciais, recursos ao CRPS ou mandados de segurança (usar peticao-previdenciaria)."
---

# Skill de Solicitação de Retificação de PPP

## Visão Geral

Esta skill gera solicitações formais de retificação de PPP dirigidas à empresa empregadora (ou sucessora), no padrão visual do escritório Advocacia Previdenciária Dr. Paulo Roberto Tercini Filho. O documento é um .docx timbrado, com cabeçalho (logo + dados do escritório), corpo formatado em Bookman Old Style 12pt e rodapé com endereço e telefones.

A solicitação de retificação é instrumento extrajudicial. Não é petição, recurso nem mandado de segurança. Quando a empresa se recusar a retificar, a via adequada é a ação trabalhista de obrigação de fazer (Tema 132/TST, imprescritível) ou a produção de prova pericial na ação previdenciária.

## Fluxo de Trabalho

1. Leia este SKILL.md completamente
2. Leia a seção "Implementação Técnica em docx-js" de `peticao-previdenciaria/references/MECANICA-DOCX.md` para o código-base e aplique as medidas fixadas nesta skill
3. Identifique os vícios a corrigir a partir da auditoria do PPP (skill auditoria-ppp)
4. Adapte o código-base ao caso concreto, selecionando os pedidos aplicáveis
5. Gere o .docx usando docx-js (npm package `docx`)
6. Valide o documento gerado
7. Envie e guarde a prova conforme `references/ENVIO-E-PROVA.md` (procuração, anexos, forma de envio, exceções da IN e desfecho)

## Regras Críticas

### Dois-pontos
Dois-pontos só antes de citação literal ou de enumeração de pedidos ou requisitos, e nunca antes de miniconclusão. O complemento lógico entra no mesmo período por conectivo ou subordinação, sem picar o texto em frases soltas (Onda 163).

### Título do Documento
O título é sempre **SOLICITAÇÃO DE RETIFICAÇÃO DE PPP**, centralizado, negrito, Bookman Old Style 14pt (28 half-points). Nunca utilizar "Notificação Extrajudicial" como título.

### Tom
Direto, técnico, sem prolixidade. Cada pedido em seção numerada. Fundamentação legal concisa. Sem argumentação doutrinária.

### Formatação
- Fonte principal do corpo: **Bookman Old Style**, tamanho **12pt** (24 half-points)
- Alinhamento do corpo: **Justificado (both)**
- Espaçamento entre linhas: **1,5 linhas** (line: 360)
- Recuo de primeira linha nos parágrafos do corpo: **2 cm** (1134 twips)
- Página: **A4** (11906 x 16838 twips)
- Margens: superior 1701, direita 1134, inferior 1134, esquerda 1701

### Estrutura do Cabeçalho Timbrado (Header)
O header aparece apenas na primeira página e contém uma tabela de 2 colunas sem bordas visíveis.
- Coluna 1 (1668 twips): Logo do escritório (imagem JPEG, 870x781 EMU). Se a logo não estiver disponível como arquivo, omitir a tabela e usar apenas o texto centralizado.
- Coluna 2 (7620 twips): Texto centralizado com "ADVOCACIA PREVIDENCIÁRIA" em Bell MT, negrito, 24pt (48 half-points), seguido de "DR. PAULO ROBERTO TERCINI FILHO" e "OAB/SP 331.110" em Arial Unicode MS
- Abaixo da tabela: linha horizontal (border-bottom)

### Estrutura do Rodapé (Footer)
Aparece apenas na primeira página, centralizado.
- "Rua Rui Barbosa, nº. 663, Centro, Monte Alto – SP"
- "Tel: 16-3242-2908 – Cel: 16-98140-9271"

## Estrutura do Documento

### 1. Destinatário
Alinhamento esquerdo, sem recuo. Nome da empresa em negrito com "A/C" antes. CNPJ e endereço em linhas separadas abaixo.

### 2. Título
"SOLICITAÇÃO DE RETIFICAÇÃO DE PPP" — centralizado, negrito, 14pt.

### 3. Qualificação e Objeto
Parágrafo único com recuo de 2cm. Nome do segurado em NEGRITO, seguido de dados pessoais (nacionalidade, data de nascimento, RG, CPF, endereço), período do vínculo na empresa, referência ao PPP emitido (data de emissão em negrito), e fundamento legal genérico (art. 58, §§ 3º e 4º, da Lei 8.213/91; art. 68, §§ 8º e 10, do Decreto 3.048/99; arts. 279, 281, § 6º, e 284, § 5º, II, da IN 128/2022).

### 4. Pedidos Numerados
Cada pedido em subseção numerada (1, 2, 3...). Título do pedido em negrito com recuo de 2cm. Parágrafos de fundamentação com recuo de 2cm. Os pedidos devem ser selecionados conforme os vícios identificados na auditoria.

### 5. Fundamento Legal de Fechamento
Fundamentos fixos ao final dos pedidos, seguidos do pedido da cópia do LTCAT, ou de declaração escrita de que não há laudo, e do prazo pedido de 30 dias, que não é prazo legal. O texto do encerramento cobre a recusa e a falta de resposta.
- O art. 279 da IN 128/2022 dispõe que serão aceitos o LTCAT e os laudos emitidos em data anterior ou posterior ao período de exercício da atividade do segurado, desde que a empresa informe expressamente que não houve alteração no ambiente de trabalho.
- O art. 281, § 6º, da IN 128/2022 e o art. 68, § 10, do Decreto 3.048/99 asseguram ao trabalhador o acesso às informações do PPP e o direito de solicitar a retificação. O fornecimento do PPP sempre que solicitado está no art. 284, § 5º, II, da IN (corrigido em 27/12/2026).
- A pretensão de retificação e entrega do PPP é imprescritível (Tema 132/TST, IRR, j. 16/05/2025).

### 6. Local e Data
"Monte Alto – SP, ___ de _______________ de [ano]."

### 7. Assinaturas
Duas linhas centralizadas. Primeira para o advogado (PAULO ROBERTO TERCINI FILHO, OAB/SP 331.110). Segunda para o segurado (nome em negrito, CPF).

### 8. Recebimento
Alinhamento esquerdo. "Recebido por: _______________________" e "Data: ____/____/________".

## Catálogo de Pedidos

A skill mantém um catálogo de pedidos-tipo que devem ser selecionados conforme os vícios identificados pela auditoria de PPP. Cada pedido pode ser utilizado isoladamente ou combinado com outros.

### P1. Inclusão de agentes nocivos omitidos (campo 15.3)
Usar quando a auditoria identificar agentes presentes na atividade mas não declarados no PPP.
Fundamentar com a descrição das atividades da profissiografia (campo 14.2), o CNAE da empresa, e a natureza dos agentes omitidos (sílica cristalina, calor radiante, fumos metálicos, agentes químicos, etc.).
Se o agente for cancerígeno do Grupo 1 da LINACH, mencionar expressamente a avaliação qualitativa e a irrelevância do EPI.
Solicitar que a retificação seja feita ainda que com base em laudo extemporâneo (art. 279 IN 128/2022).

### P2. Identificação da grandeza NEN no campo 15.4
Usar quando o campo 15.4 registra valor de ruído em dB(A) sem identificar a grandeza (NEN, LAVG, NPS).
Fundamentar com o art. 292, IV e § 1º, da IN 128/2022, que exige o NEN desde 01/01/2004 e aceita a NHO-01 sem o NEN quando a jornada medida for de 8 horas. O Comunicado CRPS 99/2025, antes citado aqui, não foi conferido na fonte e não entra na carta [NÃO CONFIRMADO].
Solicitar que o campo 15.4 passe a indicar expressamente "NEN" antes do valor numérico, quando a medição tiver sido por dosimetria.
Se a medição não tiver sido por dosimetria, solicitar nova avaliação ambiental com apuração do NEN pela NHO-01.

### P3. Correção da técnica utilizada (campo 15.5)
Usar quando o campo 15.5 indicar NR-15 isoladamente para ruído em períodos posteriores a 18/11/2003, sem referência à NHO-01 nem ao NEN.
Fundamentar que a NR-15 é norma regulamentadora, não técnica de medição, e que a indicação isolada não identifica a grandeza apurada.
Solicitar a retificação para indicar a metodologia efetivamente utilizada (NHO-01 se dosimetria com Q=3, ou NR-15 com NEN se dosimetria com Q=5).

### P3-A. Remoção da referência à NR-15 quando já consta NHO-01/NHO-06
Usar quando o campo 15.5 indicar simultaneamente NHO-01 (ou NHO-06) e NR-15, gerando ambiguidade sobre parâmetros de medição.
Para ruído, fundamentar que a NHO-01 e a NR-15 possuem parâmetros conflitantes (Q=3/NLI=80 vs Q=5/NLI=85) e que a indicação simultânea gera ambiguidade.
Para calor, NÃO pedir a remoção da NR-15 Anexo 3, pois a NHO-06 e a NR-15 Anexo 3 são complementares (mesma grandeza IBUTG, sem parâmetros conflitantes).
Solicitar que o campo 15.5 passe a constar exclusivamente "NHO-01" para ruído.

### P4. Correção de dados cadastrais
Usar quando houver erro em campos administrativos (data de nascimento, nome, CPF, data de admissão, data de saída, CNPJ, etc.).
Indicar o campo errado, o valor incorreto e o valor correto, com referência ao documento comprobatório (CNH, CTPS, RG, PPP de outra empresa).

### P5. Declaração no campo Observações (art. 279 IN 128/2022)
Usar SEMPRE como pedido final em toda solicitação de retificação.
Solicitar que conste expressamente no campo Observações se houve ou não alteração no ambiente de trabalho ao longo do tempo.
Fundamentar com o art. 279 da IN 128/2022.

### P6. Correção do campo 15.4 por curva de atenuação do EPI
Usar quando o valor de intensidade/concentração no campo 15.4 já desconta a atenuação do EPI (ex. "96-17=79 dB(A)" ou valor implausível para a atividade).
Fundamentar com o Tema 555/STF (ARE 664.335). O PPP deve registrar o nível de exposição ao agente nocivo, não o nível residual após atenuação.
Solicitar que o campo 15.4 registre o valor bruto de exposição.

### P7. Correção do campo 15.7 (EPI eficaz) e campo 15.8 (CA)
Usar quando a empresa declarar EPI como eficaz (S) sem informar o número do CA no campo 15.8.
Fundamentar que a declaração de eficácia sem CA é inverificável.
Solicitar a inclusão do número do CA ou a retificação do campo 15.7 para "N".

### P8. Setor e procedimentos do Tema 383/TNU (campos 13.3 e 14.2), agentes biológicos
Usar para profissional de saúde em ambiente hospitalar quando o PPP declara EPI eficaz e omite o setor ou os procedimentos.
Solicitar, por período, o nome do setor no campo 13.3 (CTI/UTI, pronto-socorro, centro cirúrgico, ala de isolamento ou de doenças infectocontagiosas) e, no campo 14.2, os procedimentos que o trabalhador realiza ou auxilia diretamente (intubação orotraqueal, ventilação não invasiva, aspiração de vias aéreas, reanimação cardiopulmonar, traqueostomia, broncoscopia) ou o atendimento de urgência e emergência. Se a empregadora não alterar os campos, pedir a mesma informação no campo Observações, junto com o P5, e a cópia do LTCAT que a registre.
Fundamentar com o item I da tese do Tema 383/TNU, julgado em 24/09/2026, e com a exatidão do PPP. Pedir só o que a atividade real comprova. Tese literal em `base-tema383-tnu-fundacentro-epi-biologicos`, seção 0.

## Regras de Seleção de Pedidos

A seleção dos pedidos deve seguir a lógica da auditoria de PPP. Não incluir pedidos desnecessários.

O pedido P5 (Declaração no campo Observações) deve ser incluído em TODA solicitação de retificação, como último pedido.

Os pedidos P2 e P3 são mutuamente exclusivos em muitos casos. Se o PPP indica apenas "NR-15" sem NEN (Cenário A do Comunicado CRPS 99/2025), usar P2 (inclusão do NEN) e P3 (correção da técnica). Se o PPP indica "NHO-01" junto com "NR-15" e o campo 15.4 já tem NEN, usar P3-A (remoção da NR-15).

O pedido P8 entra em toda notificação de profissional de saúde em ambiente hospitalar exposto a agentes biológicos.

O pedido P1 (inclusão de agentes) é estrategicamente o mais importante, pois agentes cancerígenos (sílica, benzeno, etc.) dispensam toda a discussão sobre metodologia de medição de ruído.

## Interação com Outras Skills

A skill auditoria-ppp é pré-requisito. A retificação só é gerada após a auditoria identificar vícios que exijam correção pela empresa.

Quando a empresa se recusar a retificar ou não responder, a ação trabalhista segue `base-rt-ajuizamento-vinculo-previdenciario/references/ACAO-RETIFICACAO-PPP.md`, e a perícia na ação previdenciária segue `base-cpc-prova-pericial-arts464-480/references/PERICIA-TECNICA-TEMPO-ESPECIAL.md`. O Tema 132/TST garante a imprescritibilidade da pretensão.

Quando a retificação obtida alterar o cenário probatório na via administrativa, acionar a skill tema-1124-instrucao-administrativa para verificar o impacto nos efeitos financeiros.

## Extensão

Extensão de referência da carta de retificação à empresa, 2 páginas, com os vícios em ordem de gravidade. É o limite esperado, e a maioria das peças fica abaixo dele. Para caber, sai o que não decide, nunca o fato, a prova, o requisito e a conta do ponto controvertido. A peça com várias teses excede o limite apenas na medida que cada tese exige, e o excesso e o motivo se informam ao titular fora da peça (`peticao-previdenciaria/references/ESTILO-MODELO.md`, seção "A mesma peça em todos os ritos"). Antes de escrever, nomear em uma frase o ponto que decide, e o dado que o prova acompanha cada pedido. Regra 10 do protocolo e `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** `enquadramento_tempo_especial_inss` traz o item do decreto pela data da atividade, com a redação daquele dia; `validade_ca_epi_mte` diz, dia a dia, se o CA do EPI anotado no PPP estava válido; `ocupacao_cbo` e `agentes_nocivos_cbo` indicam os agentes que a ocupação sugere e a categoria profissional até 28/04/1995; `localizar_prova_emprestada_djen` acha, pela empresa e pelo cargo, processos em que o LTCAT, o PPP ou a perícia dela já foram discutidos, com `TJSP` em `tribunais_estaduais`. CA vencido não prova sozinho a ineficácia do EPI, e indício de agente não prova a exposição. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.

## Juízo de Catanduva (Onda 179)

O juízo não corrige o PPP e manda a discussão sobre o formulário à Justiça do Trabalho. A retificação, portanto, ocorre antes do ajuizamento, na empresa ou na via trabalhista. Detalhe em `base-juizo-catanduva/references/BLOCOS-ESPECIAL-PROCESSO.md`, seção 6. O pedido à empresa inclui a cópia do LTCAT, e o PPP corrigido vai ao INSS em novo requerimento, conforme a `alerta-juizo-catanduva`.

O entendimento do juízo é parâmetro. Prevalecem o TRF3, na Vara, e as Turmas Recursais, no JEF. A comparação por tema, com o CRPS e a via mais favorável, está em `base-juizo-catanduva/references/TRF3-RECURSAIS-CRPS.md`.

## Posição de cada instância (tabela do caso)

Em todo caso com período especial, entregue ao titular a tabela com a posição do INSS, do CRPS, de Catanduva, das Turmas Recursais, da TNU, STJ e STF e do TRF3 sobre cada período e agente. O roteiro e o programa que a monta a partir da matriz estão em `auditoria-ppp/references/TABELA-DO-CASO.md`. A tabela é interna e não entra na peça.

## Três pilares

Esta skill orienta ato a redigir. Antes da redação, o direito se demonstra no mapa da `peca-fato-controvertido` e o fundamento que abre se escolhe pela `convencimento-juridico`. Depois dela, a língua se confere pela `revisao-gramatical`. A ordem das fases está na `peticao-previdenciaria`.
