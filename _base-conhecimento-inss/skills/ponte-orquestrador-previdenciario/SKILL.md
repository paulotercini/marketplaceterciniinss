---
name: ponte-orquestrador-previdenciario
description: "Orquestrador pró-segurado que mapeia caso concreto em pipeline de skills (base-* + escritório) e devolve sequência executável. Use SEMPRE que mencionar pipeline previdenciário, roteiro de skills, orquestrar skills, ordem de execução, qual skill chamar primeiro, sequência base e escritório, integração base-conhecimento-inss, pipeline pró-segurado, fluxo de caso, plano de skills, mapa de skills do caso, qual o caminho, por onde começo, pipeline aposentadoria especial, pipeline incapacidade, pipeline BPC, pipeline pensão, pipeline revisão, pipeline CRPS, pipeline JEF, pipeline mandado de segurança, pipeline cumprimento de sentença. Hub orquestrador, complementar a triagem-caso-novo. Cruza com peticao-previdenciaria e revisao-peticao. NÃO use para análise normativa isolada (use as skills base-*) nem para auditoria documental específica (use auditoria-ppp, auditoria-laudo-pericial)."
---

# Orquestrador Previdenciário Pró-Segurado

## 1. Quando acionar

Acionar SEMPRE que o usuário pedir o roteiro de execução, o passo a passo do caso, a ordem das skills ou perguntar por onde começar. Acionar também quando uma skill-ponte (`ponte-workflow-*`) for invocada e precisar do pipeline detalhado.

## 2. Lógica de orquestração

A skill `triagem-caso-novo` decide qual benefício e qual estratégia processual. Esta skill assume que a triagem já foi feita ou faz triagem mínima e devolve a sequência exata de skills a acionar, em ordem cronológica de execução.

Cada pipeline cobre cinco fases. Fase 1, ingestão e auditoria documental. Fase 2, fundamentação normativa via skills base-*. Fase 3, definição de rito e competência. Fase 4, redação da peça. Fase 5, revisão automática.

## 3. Pipelines padrão por benefício

### 3.1 Aposentadoria especial

Fase 1. `auditoria-ppp` para o documento concreto, `cnis-acerto-indicadores` para os vínculos.
Fase 2. `base-especial-*` correspondente ao agente nocivo (ruído, EPI, químicos, biológicos, calor, frio, radiação, vibração, eletricidade, periculosidade motociclista, penosidade enfermagem, categoria pré-1995). Acionar também `base-especial-ppp-mudanca-layout-historico` quando o PPP atravessar mudanças de layout.
Fase 3. `base-aposentadoria-especial-transicao-ec103` ou `base-aposentadoria-direito-adquirido` para enquadramento temporal. `tempo-especial-peticoes-por-rito` para definição de rito.
Fase 4. `peticao-previdenciaria` para a peça final. Quando houver vícios sanáveis, `retificacao-ppp` antes do peticionamento. Em caso de demora administrativa, `mandado-seguranca-previdenciario`.
Fase 5. `base-revisao-peticao-aprofundada` automaticamente após a redação, na ordem única de execução dela.

Skill-ponte dedicada. `ponte-workflow-aposentadoria-especial`.

### 3.2 Pensão por morte

Fase 1. `cnis-acerto-indicadores` para qualidade de segurado do falecido.
Fase 2. `base-pensao-por-morte-pos-reforma` e `base-pensao-por-morte-uniao-estavel-prova` quando houver companheiro. Acionar `documentos-comprobatorios-in128` para mapa de provas.
Fase 3. `base-jef-previdenciario` ou `base-rito-ordinario-trf` conforme alçada.
Fase 4. `pensao-por-morte` para teses específicas, `peticao-previdenciaria` para a peça.
Fase 5. `revisao-peticao`.

Skill-ponte dedicada. `ponte-workflow-pensao-por-morte`.

### 3.3 Benefícios por incapacidade (B31, B32, B91, B92, B94)

Fase 1. `auditoria-laudo-pericial` quando houver laudo, `analise-documental-incapacidade` para análise documental, `cnis-acerto-indicadores` para qualidade de segurado.
Fase 2. `base-incapacidade-b31-temporaria`, `base-incapacidade-b32-permanente`, `base-incapacidade-acidentaria-b92`, `base-auxilio-acidente-b94-pos-reforma` ou `base-b94-*` específicas. `base-pericia-medica-federal-telepericia` quando houver Teleperícia.
Fase 3. `ntep-nexo-acidentario` quando houver nexo acidentário. `base-jef-previdenciario` para alçada do JEF.
Fase 4. `peticao-previdenciaria`. Em caso de cessação indevida, `mandado-seguranca-previdenciario`.
Fase 5. `revisao-peticao`.

### 3.4 BPC/LOAS e aposentadoria PCD

Fase 1. `analise-bpc-loas` para BPC, `aposentadoria-deficiencia` para LC 142/2013. `bpc-renda-grupo-familiar` para composição familiar. `formacao-documentacao-did-pcd` para fixação retroativa de DID.
Fase 2. `base-bpc-loas-requisitos`, `base-bpc-impedimento-longo-prazo`, `base-bpc-renda-per-capita-miserabilidade`, `base-aposentadoria-pcd-lc142`, `base-pcd-*` específicas (IF-BrA, fibromialgia, deficiência auditiva/visual).
Fase 3. `orientacao-cliente-pericia` antes de qualquer perícia agendada.
Fase 4. `peticao-previdenciaria`.
Fase 5. `revisao-peticao`.

### 3.5 Revisões estruturantes

Fase 1. `decadencia-revisao-previdenciaria` SEMPRE em primeiro lugar para verificar prazo decadencial. `cnis-acerto-indicadores` para divergências de cálculo.
Fase 2. `base-revisao-vida-toda-rvt`, `base-revisao-teto-buraco-negro-verde`, `base-revisao-irsm-fevereiro-1994`, `base-revisao-art29-melhor-beneficio`, `base-revisao-reajuste-ortn-otn`, `base-revisao-atividades-concomitantes-tema1070`. `base-calculo-rmi-ec103` para revisão de RMI.
Fase 3. `tema-1124-instrucao-administrativa` para verificar prévio pedido administrativo.
Fase 4. `peticao-previdenciaria`. Em cumprimento deficiente, `impugnacao-cumprimento-concomitantes`.
Fase 5. `revisao-peticao`.

### 3.6 Recursos administrativos no CRPS

Fase 1. `admissibilidade-barreiras-crps` para tempestividade e barreiras.
Fase 2. Skill base-* do mérito específico. `base-crps-panorama-geral` para visão geral.
Fase 3. `incidentes-instrucao-crps` para embargos, agravo, sustentação oral. `recursos-superiores-crps` para recurso especial e PUJ.
Fase 4. `peticao-previdenciaria` no padrão CRPS.
Fase 5. `revisao-peticao`.

Skill-ponte dedicada. `ponte-workflow-crps`.

### 3.7 Mandado de segurança

Fase 1. `ms-competencia-autoridade-coatora` para definir competência.
Fase 2. `base-ms-cabimento-direito-liquido-certo`, `base-ms-decadencia-omissao-demora`, `base-ms-liminar-art7-iii`. Skill base-* do mérito.
Fase 3. `mandado-seguranca-previdenciario` para técnica processual.
Fase 4. `peticao-previdenciaria`.
Fase 5. `revisao-peticao`.

### 3.8 Cumprimento de sentença

Fase 1. `cnis-acerto-indicadores` para cotejo do CNIS com a planilha do INSS.
Fase 2. `base-cumprimento-sentenca-rpv-precatorio`, `base-juros-correcao-monetaria`, `base-cpc-honorarios-sucumbencia-previdenciaria`. `base-revisao-atividades-concomitantes-tema1070` quando o cumprimento for de revisão pelo Tema 1.070.
Fase 3. `execucao-cumprimento-previdenciario` para técnica processual. `tributacao-beneficios-previdenciarios` para IR sobre atrasados. `honorarios-contrato-previdenciario` para destaque.
Fase 4. `peticao-previdenciaria`. Em descumprimento, `impugnacao-cumprimento-concomitantes`.
Fase 5. `revisao-peticao`.

Skill-ponte dedicada. `ponte-workflow-cumprimento-sentenca`.

### 3.9 Reabilitação profissional

Fase 1. Diagnóstico documental do PRP em curso ou cessado.
Fase 2. `base-reabilitacao-profissional-portaria-1310-1333` para regime atual. `base-reabilitacao-profissional` para visão geral.
Fase 3. `mandado-seguranca-previdenciario` quando houver cessação prematura ou suspensão indevida.
Fase 4. `peticao-previdenciaria` ou peça administrativa via `requerimento-administrativo-inss`.
Fase 5. `revisao-peticao`.

Skill-ponte dedicada. `ponte-workflow-reabilitacao-profissional`.

### 3.10 Recurso contra decisão contrária

Fase 1. `base-analise-decisao-tres-eixos` para a auditoria forense da decisão e o mapa de ataque.
Fase 2. Skill base-* do mérito controvertido. `base-precedentes-catalogo-vinculantes` para o contra-precedente conferido.
Fase 3. `base-cpc-embargos-declaracao` para vício de integração. `base-recursos-jef`, `base-recurso-crps-peca-enxuta` ou `base-rito-ordinario-trf` conforme o rito.
Fase 4. `peticao-previdenciaria` para a peça.
Fase 5. `revisao-peticao`.

Skill-ponte dedicada. `ponte-workflow-recurso-sentenca`.

### 3.11 Réplica à contestação do INSS

Fase 1. `base-analise-contestacao-inss` para a leitura forense da contestação e o mapa de ataque.
Fase 2. Skill base-* do mérito. `base-cpc-onus-prova-art373` para o ônus e `base-precedentes-catalogo-vinculantes` para o contraponto.
Fase 3. `especificacao-provas` para a fase probatória.
Fase 4. `peticao-previdenciaria` para a peça.
Fase 5. `revisao-peticao`.

Skill-ponte dedicada. `ponte-workflow-replica-contestacao`.

### 3.12 Atos do dia a dia extraídos das peças reais (Onda 193)

Cada ato tem skill própria, acionada pelo nome do ato no pedido do titular.

1. Contrarrazões a apelação ou a recurso inominado do INSS: `contrarrazoes-recurso-previdenciario`.
2. Agravo interno contra decisão monocrática: `agravo-interno-previdenciario`.
3. Manifestação sobre laudo pericial, esclarecimentos, quesitos complementares ou laudo social: `manifestacao-laudo-pericial`.
4. Aceitação ou recusa de proposta de acordo: `manifestacao-proposta-acordo-inss`.
5. Concordância com cálculos, RPV, levantamento, honorários sucumbenciais, renúncia ao excedente e impenhorabilidade: `peticoes-fase-pagamento-rpv`.
6. Defesa ao ofício de defesa em revisão ou apuração de irregularidade: `defesa-administrativa-revisao-inss`.
7. Emenda à petição inicial: `emenda-inicial-previdenciaria`.
8. Rol de testemunhas, desistência, juntada, fato superveniente e declarações: `peticoes-intercorrentes-previdenciarias`.
9. Réplica: `ponte-workflow-replica-contestacao`. PUIL regional e nacional: `pedilef-cotejo-analitico-tnu`. Notificação ao empregador: `base-limbo-previdenciario-tema300`, seção 5-A.

## 4. Verificações automáticas obrigatórias

Antes de fechar o pipeline, verificar.

Tema 1124/STJ via `tema-1124-instrucao-administrativa` em qualquer concessão ou revisão.
Decadência via `decadencia-revisao-previdenciaria` em qualquer revisão de benefício concedido.
Competência territorial e material via `ms-competencia-autoridade-coatora` em mandado de segurança.
Tempestividade recursal via `admissibilidade-barreiras-crps` em qualquer recurso ao CRPS.
Período de graça e qualidade de segurado via `periodo-graca-qualidade-segurado` em qualquer benefício.

Limbo previdenciário via `base-limbo-previdenciario-tema300` sempre que a perda da qualidade de segurado for o obstáculo e o CNIS trouxer vínculo em aberto com remunerações zeradas, em qualquer benefício. É gatilho transversal, incide em B31, B32, B94 e pensão por morte, e tem alerta próprio de nunca requerer RAC de baixa do vínculo aberto.
Reafirmação da DER via `reafirmacao-der` em qualquer concessão com dúvida sobre melhor DIB.

## 5. Saída esperada

A saída desta skill deve ser uma listagem numerada de skills a executar, na ordem correta, com indicação clara de qual skill base-* fundamenta normativamente cada fase e qual skill do escritório executa operacionalmente cada fase.

Exemplo. Caso de aposentadoria especial por ruído com PPP do cliente.

Pipeline. (1) `auditoria-ppp` no documento. (2) `base-especial-ruido` para fundamento. (3) `defesa-probatoria-especial` para EPI e standard probatório. (4) `tempo-especial-peticoes-por-rito` para rito. (5) `peticao-previdenciaria` para peça. (6) `revisao-peticao` para auditoria final.

## Mapa dos quatro MCPs da casa (Onda 149)

O escritório opera quatro servidores locais, cada um dono de uma matéria. O `trf3` guarda a jurisprudência do TRF3 e das Turmas Recursais da 3ª Região. O `iurisprudencia` guarda a da TNU e do CRPS, com os enunciados do Conselho Pleno. O `normas` guarda a legislação. O `acervo` guarda o que o próprio escritório já escreveu. A articulação entre eles é a remissão, nunca a cópia, de modo que um trecho do `acervo` que cite o Tema 1090 devolve a referência e o inteiro teor se lê no MCP de jurisprudência. **Nenhum dos quatro autoriza `[CONFERIDO]`.** A ordem de consulta é fixa. Primeiro o `normas`, para o texto do dispositivo. Depois o catálogo `base-precedentes-catalogo-vinculantes`, para o vinculante. Depois o `trf3` e o `iurisprudencia`, para o caso concreto da região e da TNU. Por último o `acervo`, para o que já se sustentou. As ferramentas de cada um estão no bloco "MCPs da casa" de toda skill.

## 6. Postura

Postura exclusivamente pró-segurado. Toda a orquestração deve identificar fragilidades da posição adversária e converter conhecimento normativo em vantagem processual concreta para o segurado.

## Fungibilidade aplicável

Fungibilidade previdenciária. Acionar `base-fungibilidade-previdenciaria` para análise da relação entre este benefício e outros eventualmente cabíveis (REsp 2.246.096/MG, Tema 217 TNU, Tema 1018 STJ, Tema 995 STJ, vedação à conversão prejudicial).

## Hub de portarias administrativas

Hub das Portarias DPMF/DIRBEN/INSS aplicáveis a este benefício. Acionar `base-portarias-dpmf-inss-hub` para identificar quais Portarias regem o procedimento administrativo, o cálculo, as ratificações e os recursos no caso concreto.

## MCPs da casa

Pesquisa obrigatória (Onda 169). Nenhuma norma, súmula, tema, enunciado ou acórdão citado nesta skill entra em peça, parecer ou orientação sem passar antes pelo MCP próprio, e nenhum MCP autoriza sozinho a marca [CONFERIDO]. O achado nasce [NÃO CONFIRMADO] e só sobe a [CONFERIDO] depois de lido na fonte oficial, na forma de `pesquisa-jurisprudencia-chrome`.

Legislação. O dispositivo se transcreve do MCP `normas`, por `obter_artigo` no identificador da norma e no número do artigo (exemplo, `lei-8213-1991` e `57`), lendo o campo `texto` e a última ocorrência de cada parágrafo, e a redação de outra época se lê por `redacao_na_data`. A IN 128/2022 se confere também pelo `norma_inss` do MCP `iurisprudencia`, que versiona parágrafo a parágrafo e já traz alterações ausentes da base local, como as da IN PRES/INSS 212/2026. Norma ausente das duas bases exige a fonte oficial a cada uso.

Jurisprudência. Tema, súmula e enunciado se conferem primeiro no catálogo `base-precedentes-catalogo-vinculantes` e no catálogo complementar da `auditoria-citacoes`, com atenção ao homônimo de outra corte. Enunciado do CRPS se lê em `enunciados_pleno_inss_crps`, na redação vigente e nas anteriores. Acórdão da TNU se localiza em `buscar_acordaos_tnu`. Acórdão do TRF3 e das Turmas Recursais se localiza em `buscar_acordaos_trf3`, na base local, e em `buscar_acordaos_trf3_jef`, consulta ao vivo. Ação civil pública que o INSS cumpre se lê no `norma_inss`, Portaria Conjunta 94/2024.

Acervo do escritório. O que o escritório já sustentou se lê no MCP `acervo`, por `buscar_tese_acervo`, `obter_trecho_acervo` e `precedentes_do_acervo`, cujo campo `corte` evita o homônimo. Detalhe em `base-acervo-escritorio`.

**Vedação.** O acervo existe para o advogado LER o que já sustentou. Reaproveitamento automático de texto de um cliente em peça de outro é VEDADO. O trecho é ponto de partida para redação nova, conferida contra os autos e contra a legislação vigente na data. O trecho é anonimizado, e o arquivo de origem não é.

Protocolo completo, coberturas e limites medidos em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".

Entrega no chat (Onda 171). O achado chega ao titular pela corrente e pelo órgão, sem número de processo, relator ou data, em até três parágrafos e com no máximo três dados concretos. A lista completa, com a marcação de cada item, vai em planilha anexa e na peça, na forma de `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.
