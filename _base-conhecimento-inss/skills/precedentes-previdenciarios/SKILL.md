---
name: precedentes-previdenciarios
description: Skill de precedentes vinculantes previdenciários (STJ, STF, TNU). Use SEMPRE que redigir petição, recurso, embargos, agravo, mandado de segurança ou peça processual previdenciária. Use SEMPRE que auditar sentença, acórdão, decisão administrativa ou laudo pericial. Use SEMPRE que mencionar tema repetitivo, repercussão geral, tema TNU, precedente vinculante, tese firmada, recurso sobrestado, suspensão nacional, PEDILEF, REsp repetitivo ou jurisprudência vinculante previdenciária. Use quando as skills peticao-previdenciaria, base-auditoria-adversarial-decisao-judicial, auditoria-laudo-pericial, analise-bpc-loas, aposentadoria-deficiencia ou qualquer skill previdenciária do escritório for acionada. Fonte primária de fundamentação jurisprudencial. Consultar ANTES de redigir fundamento jurídico em peça previdenciária.
---

# Precedentes Vinculantes Previdenciários

## Fonte de pesquisa (Onda 96)

Toda busca de precedente novo passa pela skill `pesquisa-jurisprudencia-chrome`, com o Claude in Chrome operando a base oficial do tribunal. Firecrawl e SearXNG servem para localizar candidato e para arquivar inteiro teor já identificado, nunca para fundamentar citação. Precedente que não foi aberto na fonte oficial entra como [NÃO CONFIRMADO] e fica fora do corpo da peça.

Base de precedentes vinculantes e qualificados em Direito Previdenciário da Advocacia Previdenciária Dr. Paulo Roberto Tercini Filho (OAB/SP 331.110).

## Acervo

Levantamento de 401 precedentes, cujos arquivos temáticos não constam do repositório, organizados por matéria, abrangendo três esferas

- STJ — 87 Temas Repetitivos (Tema 18 ao Tema 1341, incluindo Tema 1011, Tema 1090, Tema 1115, Tema 1207 e Tema 1291)
- STF — 89 Temas de Repercussão Geral (Tema 3 ao Tema 1370, incluindo Tema 1091 e ADI 3772)
- TNU — 193 Temas Representativos de Controvérsia (Tema 1 ao Tema 378, incluindo PUILs e PEDILEFs 2024-2026)

## Estrutura e consulta

A tese literal e a situação de cada tema se consultam no catálogo e no MCP indicados abaixo. Quando a matéria envolver mais de um eixo temático, consultar todos.

### Índice temático

Consultar, conforme a matéria, os catálogos por tribunal da `base-precedentes-catalogo-vinculantes` e o MCP `superiores` (`buscar_temas`). Temas suspensos ou pendentes estão na `base-temas-pendentes-radar`, e a acumulação, na `base-acumulacao-beneficios-ec103-art24`. O índice histórico registra treze arquivos temáticos que **não constam** do repositório. Detalhe em `references/INDICE-TEMATICO-HISTORICO.md`.

## Instruções de uso

### Ao redigir petição (skill peticao-previdenciaria)

1. Identificar o eixo temático do caso concreto
2. Localizar os temas do eixo na `base-precedentes-catalogo-vinculantes` e o MCP `superiores` (`buscar_temas`)
3. Verificar se existem temas suspensos que possam causar sobrestamento (consultar `base-temas-pendentes-radar`)
4. Incorporar na fundamentação jurídica os temas que favorecem a tese do segurado
5. Antecipar e distinguir os temas que o INSS poderia invocar em sentido contrário

### Ao auditar sentença ou acórdão (skill base-auditoria-adversarial-decisao-judicial)

1. Verificar se a decisão contraria algum tema vinculante
2. Se contrariar, fundamentar o recurso na violação do precedente qualificado
3. Verificar se a matéria está com sobrestamento nacional
4. Usar temas do STF sem repercussão geral para barrar eventual RE do INSS

### Ao auditar laudo pericial (skill auditoria-laudo-pericial)

1. Para benefícios por incapacidade, consultar os temas de incapacidade na `base-precedentes-catalogo-vinculantes`
2. Para BPC/LOAS, consultar os temas de BPC na `base-precedentes-catalogo-vinculantes`
3. Verificar se o laudo adota critérios contrários à tese vinculante

### Ao analisar BPC/LOAS (skill analise-bpc-loas)

Consultar obrigatoriamente os temas de BPC na `base-precedentes-catalogo-vinculantes`. Os seguintes temas são frequentemente aplicáveis em conjunto

- Tema 185/STJ (REsp 1.112.557/MG), renda per capita inferior a 1/4 do salário mínimo gera presunção absoluta de miserabilidade; acima desse patamar, a miserabilidade pode ser provada por outros meios (auditoria 12/12/2026, corrigida a expressão "presunção relativa") [NÃO CONFIRMADO na página oficial; localizado no MCP superiores STJ-TEMA-185]
- Tema 27/STF — inconstitucionalidade do critério de 1/4 do SM
- Tema 312/STF — inconstitucionalidade parcial do art. 34 do Estatuto do Idoso
- Tema 640/STJ — exclusão analógica de benefício de idoso da renda per capita
- Temas TNU 34, 70, 122, 173, 187 — condições pessoais, HIV, impedimento de longo prazo

### Ao trabalhar com aposentadoria da pessoa com deficiência (skill aposentadoria-deficiencia)

Consultar a `aposentadoria-deficiencia` e a `base-precedentes-catalogo-vinculantes` para precedentes sobre avaliação biopsicossocial e conceito de deficiência

### Ao analisar processo no CRPS (skills recursos-superiores-crps e demais)

Os precedentes desta skill se aplicam ao CRPS nos termos do art. 109 da Portaria MPS 125/2026 (precedentes judiciais como fundamento de recurso). Consultar o eixo temático correspondente à matéria do recurso administrativo.

## Remissões cruzadas frequentes

Ler a matéria do caso para localizar os temas conexos dos outros tribunais. Traz o detalhamento de ruído, reafirmação da DER, honorários (Tema 1050 e Súmula 111 do STJ), compensação de benefício inacumulável, tutela revogada e art. 24 da EC 103. Detalhe em `references/REMISSOES-CRUZADAS.md`.

## Temas com modulação de efeitos conhecida

- Tema STJ 692 SEM modulação de efeitos. Na revisão (Pet 12.482/DF, 1ª Seção, j. 11/05/2022, DJe 24/05/2022), o STJ reafirmou a tese e afastou a modulação por não haver alteração de jurisprudência. A modulação para processos distribuídos a partir de 23/04/2021 é do Tema STJ 979 (auditoria 12/12/2026) [NÃO CONFIRMADO na página oficial; localizado no MCP superiores, espelho STJ-ESP-000815244, item 20 da ementa].
- Tema STJ 1162 — modulação aplicável a recolhimentos à prisão a partir de 27/11/2024. Sem devolução de valores pagos por decisões anteriores.
- Tema STF 1209 — vigilante sem atividade especial (tese adversa ao segurado), julgado em 18/02/2026, por maioria, SEM modulação de efeitos (auditoria 12/12/2026) (ver estudo técnico do escritório na skill incidentes-instrucao-crps)
- Tema STF 1300 — aposentadoria por invalidez integral, julgado em 18/12/2025, trânsito em julgado em 18/04/2026, SEM modulação de efeitos (auditoria 12/12/2026, retirado o placar "6-4", não conferido no extrato de ata)
- Tema STF 1370 — violência doméstica, SEM modulação de efeitos

## Status dos precedentes

Cada entrada nos arquivos de referência possui um dos seguintes marcadores

- Sem marcador — tese firmada e vigente
- **[SUSPENSO]** — tema com determinação de suspensão nacional, verificar sobrestamento
- **[EM JULGAMENTO]** — julgamento iniciado, suspenso por pedido de vista, acompanhar retomada
- **[PENDENTE]** — aguardando julgamento
- **[SOBRESTADO]** — aguardando decisão de tribunal superior
- **[CANCELADO]** — tema cancelado, verificar tema substituto
- **[SUPERADO]** — tema superado por novo entendimento
- **[SEM TESE]** — tema sem tese firmada

## Atualização

Última atualização registrada em março de 2026. A situação atual do tema se confere no MCP `superiores` e na fonte oficial. Ler para a lista dos julgamentos incorporados. Detalhe em `references/ATUALIZACAO-MARCO-2026.md`.

## Módulo adicional (maio/2026) — Acumulação de Benefícios e EC 103/2019

Consultar a skill `base-acumulacao-beneficios-ec103-art24`, dedicada à acumulação de benefícios sob a Reforma da Previdência. Cobre o art. 24, caput e §§ 1º a 4º, da EC 103/2019, incluindo redutores progressivos, hipóteses fáticas (6 cenários), ADI 7051, Tema 1300, Tema 359, Temas 377 e 384, Tema 627, RE 1.510.285/DF AgR, Súmula 359/STF e controvérsia atualmente em construção na Primeira Turma do STF sobre direito adquirido em aposentadoria pré-reforma com pensão pós-reforma. Acionar este módulo sempre que o caso envolver acumulação de aposentadoria com pensão, acumulação de aposentadorias por cargos acumuláveis, ou aplicação de redutor pelo INSS em benefícios anteriores a 13/11/2019.

## Regra de ouro

Nenhuma petição, recurso ou peça processual previdenciária pode ser finalizada sem a consulta prévia aos precedentes aplicáveis catalogados nesta skill. A omissão de precedente vinculante favorável ao segurado é falha técnica. A não antecipação de precedente contrário é risco processual.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** `buscar_precedentes_stf_stj` e `obter_precedente_stf_stj` trazem a tese literal, a situação atual (cancelado, sobrestado, suspensão nacional, decisão posterior) e o endereço `conferir_em`; `buscar_acordaos_stf`, `buscar_acordaos_stj` e `obter_acordao_stj` trazem o acórdão, com relatório e voto do STJ de 2021 em diante; `buscar_informativo_stj` traz o destaque e o resumo do voto desde 1998, e a peça cita o acórdão, não o Informativo. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.

## Três pilares

Esta skill serve à demonstração do direito e fornece a norma, o requisito, a prova ou o precedente. Na peça, a `convencimento-juridico` escolhe qual fundamento abre, a `peticao-previdenciaria` conduz a redação e a `revisao-gramatical` confere a língua.
