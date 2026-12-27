---
name: ponte-workflow-reabilitacao-profissional
description: "Workflow pró-segurado de Reabilitação Profissional do INSS, costurando regime das Portarias DIRBEN 1.310/2025 e 1.333/2026, defesa contra cessação prematura, suspensão indevida e encerramento abusivo do PRP, e produção de mandado de segurança ou peça administrativa. Use SEMPRE que mencionar workflow reabilitação, pipeline RP, ação RP, mandado de segurança RP, suspensão PRP, encerramento PRP, recusa de encaminhamento à PMF, conversão administrativa B31 em B32, alta sem reabilitação, retorno ao trabalho não compatível, certificado de reabilitação. NÃO use para B32 sem componente de reabilitação ou para BPC."
---

# Workflow Reabilitação Profissional

## 1. Quando acionar

Sempre que o caso envolver Programa de Reabilitação Profissional (PRP), suspensão de benefício durante RP, encerramento abusivo, recusa de encaminhamento à PMF, alta sem reabilitação, conversão administrativa de B31 em B32 ou pleito de certificado de reabilitação.

## 2. Pipeline executável

### Passo 1. Triagem documental

Solicitar ao cliente toda a documentação do PRP em curso ou cessado. Documentos típicos. Convocações, atas de avaliação, laudos da equipe de reabilitação, comprovantes de comparecimento, justificativas médicas para ausências, ofícios da PMF, decisões de cessação ou encerramento, CNIS atualizado, CAT (quando houver acidentário).

### Passo 2. Diagnóstico do estágio

Identificar em que fase do PRP o segurado está. Avaliação inicial, programa profissional em curso, encerramento por compatibilização, encerramento por abandono ou recusa, encerramento por insucesso, certificado já emitido.

### Passo 3. Fundamentação normativa

Acionar `base-reabilitacao-profissional-portaria-1310-1333` para regime atual. Acionar `base-reabilitacao-profissional` para visão geral histórica. Quando o PRP envolver acidente do trabalho, acionar `ntep-nexo-acidentario`.

Quando o segurado for PCD encaminhado à RP, acionar `aposentadoria-deficiencia` em paralelo para avaliar conversão para LC 142/2013.

### Passo 4. Identificação da violação

Cessação prematura sem alta médica formalizada. Suspensão por mais de 60 dias sem justificativa legal. Encerramento por abandono sem oportunidade de justificativa em 7 dias. Recusa de encaminhamento à PMF para PRP. Determinação de retorno ao trabalho em função incompatível. Conversão administrativa de B31 em B32 sem cumprir o devido processo administrativo.

### Passo 5. Definição da via processual

Em geral o caminho mais rápido é mandado de segurança contra ato comissivo ou omissivo do INSS.

Acionar `ms-competencia-autoridade-coatora` para definir a autoridade coatora (Gerente Executivo, CEAB, equipe de reabilitação local) e a competência territorial.

Acionar `mandado-seguranca-previdenciario` para técnica processual.

Quando não couber MS por exigir dilação probatória, ação ordinária pelo rito comum.

### Passo 6. Verificações obrigatórias

Tema 1124/STJ via `tema-1124-instrucao-administrativa` para confirmar pedido administrativo prévio quando o pleito for de novo direito.

Lei 13.460/2017 via `lei-13460-usuario-servico-publico` para barreiras formais excessivas.

Período de graça via `periodo-graca-qualidade-segurado` quando houver risco de perda durante RP suspensa.

### Passo 7. Redação da peça

Acionar `peticao-previdenciaria` no padrão MS ou ação ordinária. Em fase administrativa, acionar `requerimento-administrativo-inss`. Em recurso, acionar `admissibilidade-barreiras-crps`.

### Passo 8. Revisão automática

Acionar `revisao-peticao`.

## 3. Documentos essenciais

Convocações da equipe de reabilitação. Justificativas médicas anteriores. Decisão de cessação ou encerramento. Laudos médicos do assistente. Laudo da PMF quando houver. Documentos da empresa sobre função compatível ofertada ou recusada. CAT em casos acidentários.

## 4. Pontos críticos pró-segurado

Justificativa de faltas em até 7 dias é direito do segurado pelas Portarias 1.310/2025 e 1.333/2026. INSS não pode encerrar PRP por abandono sem oportunizar a justificativa.

Suspensão de até 60 dias é regra. Acima disso, INSS deve formalmente encerrar ou retomar o PRP. Limbo administrativo é ilegal.

Conversão administrativa de B31 em B32 sem encaminhamento à RP viola art. 62, caput e § 1º, da Lei 8.213/91. Pleitear via MS.

Função compatível deve respeitar limitações funcionais comprovadas, não basta existir vaga. Recusa de retorno em função incompatível não caracteriza abandono.

Certificado de reabilitação é direito. INSS não pode encerrar PRP sem emitir certificado quando o programa foi concluído.

## 5. Postura

Pró-segurado integral. Reabilitação profissional é direito subjetivo do segurado e o INSS atua como executor. Identificar atos coativos, omissões e violações ao devido processo administrativo, e atacar pela via mais rápida disponível, geralmente o mandado de segurança.

## Hub de portarias administrativas

Hub das Portarias DPMF/DIRBEN/INSS aplicáveis a este benefício. Acionar `base-portarias-dpmf-inss-hub` para identificar quais Portarias regem o procedimento administrativo, o cálculo, as ratificações e os recursos no caso concreto.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** O Livro X das Normas Procedimentais, sobre reabilitação profissional, se lê em `norma_inss` com `norma` igual a `portaria-999`. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.

## Cadeia de cada pedido (regra permanente, 12/10/2026)

Toda peça produzida com esta skill passa, antes da entrega, pela conferência individual de cada pedido, ligando pedido, fatos, provas por ID, cálculo ou critério e conclusão jurídica, com correção pontual e sem reescrever a peça. Protocolo em `base-revisao-peticao-aprofundada/references/CADEIA-DO-PEDIDO.md` e Fase 2-A da `peticao-previdenciaria`.

## Três pilares

Esta skill orienta ato a redigir. Antes da redação, o direito se demonstra no mapa da `peca-fato-controvertido` e o fundamento que abre se escolhe pela `convencimento-juridico`. Depois dela, a língua se confere pela `revisao-gramatical`. A ordem das fases está na `peticao-previdenciaria`.
