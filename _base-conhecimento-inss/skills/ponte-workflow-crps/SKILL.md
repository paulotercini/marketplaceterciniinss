---
name: ponte-workflow-crps
description: "Workflow pró-segurado de recurso ao CRPS (Junta de Recursos e Câmara de Julgamento), costurando admissibilidade, instrução, mérito vinculante e produção da peça recursal no padrão CRPS. Use SEMPRE que mencionar workflow CRPS, pipeline CRPS, recurso ordinário CRPS, recurso especial CRPS, JR Junta de Recursos, CAJ Câmara de Julgamento, embargos CRPS, agravo CRPS, sustentação oral Fala.BR, PUJ Conselho Pleno, art. 89 art. 90 art. 91, Portaria 462/2026 admissibilidade. NÃO use para mandado de segurança, ação judicial originária ou recursos no JEF."
---

# Workflow CRPS

**Redação da peça.** Toda peça redigida por esta skill segue o manual único `peticao-previdenciaria/references/ESTILO-MODELO.md`, que prevalece sobre qualquer regra de redação daqui. A peça é curta e trata apenas do que está em disputa. Cada ponto traz o fato e a prova que o decide, uma vez, e nenhum ID, data, artigo ou transcrição que não mude a decisão.

## 1. Quando acionar

Sempre que houver decisão administrativa do INSS recorrível ao CRPS. Inclui recurso ordinário (parte segurada contra decisão do servidor, parte INSS contra decisão da APS), recurso especial às Câmaras de Julgamento, embargos, revisão de acórdão, agravo, PUJ ao Conselho Pleno e Reclamação.

## 2. Pipeline executável

### Passo 1. Triagem do ato recorrido

Identificar o ato. Indeferimento administrativo, cessação, revisão de ofício, decisão da JR (para recurso especial), acórdão da CAJ (para PUJ).

Localizar protocolo, data de ciência, prazo recursal.

### Passo 2. Admissibilidade primeiro

Acionar `admissibilidade-barreiras-crps` antes de qualquer mérito. Verificar legitimidade, interesse recursal, perda de objeto, renúncia tácita art. 86, ação judicial simultânea (art. 87), tríplice identidade.

Quando houver risco de não conhecimento, planejar relevação de intempestividade ou fungibilidade entre recursos.

### Passo 3. Estratégia de competência

Recurso contra decisão de servidor da APS ou da CEAB vai para JR. Recurso contra acórdão de JR vai para CAJ por recurso especial limitado a divergência ou nulidade.

Acionar `base-crps-panorama-geral` para mapa do regimento.

### Passo 4. Fundamentação normativa do mérito

Acionar a skill base-* específica do benefício e do tema controvertido. A pesquisa normativa vai até o fim, mas a peça leva apenas a norma que a decisão contrariou ou de que o pedido depende, por remissão curta e em linguagem simples, e cada tópico abre pelo fato e pelo erro da decisão (Onda 184, `base-recurso-crps-peca-enxuta`, Seção 3).

Aposentadoria especial. Skills `base-especial-*` correspondentes.
Incapacidade. Skills `base-incapacidade-*` ou `base-auxilio-acidente-b94-*`.
BPC. Skills `base-bpc-*`.
Pensão. Skills `base-pensao-*`.
Revisões. Skills `base-revisao-*`.
Aposentadorias. Skills `base-aposentadoria-*`, `base-calculo-rmi-ec103`.

### Passo 5. Precedentes vinculantes

Acionar `precedentes-previdenciarios` para identificar súmulas, temas repetitivos, repercussão geral e enunciados do CRPS aplicáveis. Indicar expressamente os pareceres vinculantes (art. 108 do RICRPS) quando houver.

Quando o tema envolver normas vinculantes do CRPS (art. 114 RICRPS), citar resolução ou enunciado.

### Passo 6. Incidentes processuais

Quando houver omissão, contradição ou obscuridade em acórdão da JR, planejar embargos pelo art. 92.

Quando houver vício insanável de procedimento, planejar revisão de acórdão pelo art. 93 ou agravo pelo art. 116.

Acionar `incidentes-instrucao-crps`.

### Passo 7. Sustentação oral e diligências

Quando relevante, requerer sustentação oral via Fala.BR. Avaliar pedido de diligência para juntada de documentos novos. Acionar `incidentes-instrucao-crps`.

### Passo 8. Recurso especial e PUJ

Quando o caso comportar recurso especial à CAJ, acionar `recursos-superiores-crps`. Identificar paradigma e divergência.

Quando houver divergência entre Câmaras, planejar PUJ ao Conselho Pleno. Acionar `recursos-superiores-crps`.

### Passo 9. Verificações obrigatórias

Tema 1124/STJ via `tema-1124-instrucao-administrativa` para evitar recurso sobre matéria não levada à instrução administrativa.

Decadência de revisão via `decadencia-revisao-previdenciaria`.

Documentos comprobatórios via `documentos-comprobatorios-in128` para juntada complementar.

CNIS via `cnis-acerto-indicadores` para divergências cadastrais que sustentem o recurso.

### Passo 10. Redação da peça e revisão

Acionar `base-recurso-crps-peca-enxuta` (Onda 34) para diretrizes de redação enxuta, direta e clara no padrão CRPS pró-segurado. A peça deve ser puramente fundada em normativo (Constituição, leis, decretos, IN 128/2022, Portarias DIRBEN/INSS, Portaria MPS 125/2026 RICRPS, Pareceres CONJUR/AGU vinculantes, Enunciados, Resoluções e Súmulas do CRPS), com vedação ao uso de julgados judiciais como fundamento principal.

Acionar `peticao-previdenciaria` ou `base-peticao-previdenciaria-padrao-visual` no padrão CRPS (recuo 5cm, fonte Bookman Old Style 12pt, espaçamento 1,5).

Tamanho esperado, pelo manual único (`peticao-previdenciaria/references/ESTILO-MODELO.md`, seção "A mesma peça em todos os ritos").
- Recurso ordinário, recurso especial, agravo ao Pleno, PUJ e reclamação. Até 3 páginas.
- Embargos. Até 2 páginas.
- Memorial. 1 a 2 páginas.

Acionar `base-revisao-peticao-aprofundada` (Onda 33) para auditoria pós-redação. Atenção especial aos anti-patterns 5 (argumentação genérica), 6 (excesso de jurisprudência judicial transcrita) e 11 (excesso de destaques).

## 3. Documentos essenciais

Decisão recorrida (cópia). Comprovante de ciência. Procuração com poderes específicos para CRPS. CNIS atualizado. Documentação que fundamenta o pedido. Acórdão paradigma quando for recurso especial.

## 4. Pontos críticos pró-segurado

O prazo é controlado pelo titular. Recurso não conhecido por intempestividade pode ser superado por relevação fundamentada (dispositivo próprio do RICRPS (Portaria MPS 125/2026) e jurisprudência do CRPS — atenção: o art. 112 da Lei 8.213/91 trata de valores não recebidos em vida pelo segurado).

Renúncia tácita por ação judicial simultânea pode ser evitada com desistência da ação ou esclarecimento da diversidade de causas de pedir.

Pareceres vinculantes do CRPS (art. 108) e enunciados (CRPS 1 a 18) podem ser favoráveis ou desfavoráveis. Mapear antes de recorrer.

Decisões monocráticas (art. 110) podem ser convertidas em colegiadas mediante agravo.

Diligência prévia ou em mesa pode reverter decisão. Acionar `incidentes-instrucao-crps` para planejar.

## 5. Postura

Pró-segurado integral. CRPS é a última via administrativa antes do Judiciário e merece esforço argumentativo denso. Esgotar a pesquisa normativa, levar à peça apenas o artigo extremamente necessário (Onda 184), citar precedentes vinculantes do CRPS e dos tribunais superiores, usar incidentes processuais como ferramenta ofensiva e não recuar diante de não conhecimento mal fundamentado.

## Hub de portarias administrativas

Hub das Portarias DPMF/DIRBEN/INSS aplicáveis a este benefício. Acionar `base-portarias-dpmf-inss-hub` para identificar quais Portarias regem o procedimento administrativo, o cálculo, as ratificações e os recursos no caso concreto.

## Decisores simulados no fluxo (Onda 114)

Último passo do workflow, antes do protocolo. Recurso ordinário ao `conselheiro-junta-de-recursos`, recurso especial e incidentes ao `conselheiro-camara-de-julgamento`. Se o decisor simulado devolver NÃO CONHECIDO, o fluxo NÃO segue para o protocolo, volta para a correção da admissibilidade.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** `regimento_inss_crps` diz a unidade competente, o recurso cabível e o prazo; `norma_inss_crps` traz a IN CRPS 1/2022 (diligência, novos elementos, distinguishing); `pareceres_vinculantes_inss_crps` e `obter_parecer_inss_crps` trazem o parecer vinculante item a item; `perfil_unidade_inss_crps` e `perfil_relator_inss_crps` mostram como a Junta ou a Câmara decide; `citar_acordaos_inss_crps` devolve a ementa literal; o procedimento recursal do INSS está em `norma_inss` com `portaria-996`. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.

## Cadeia de cada pedido (regra permanente, 12/10/2026)

Toda peça produzida com esta skill passa, antes da entrega, pela conferência individual de cada pedido, ligando pedido, fatos, provas por ID, cálculo ou critério e conclusão jurídica, com correção pontual e sem reescrever a peça. Protocolo em `base-revisao-peticao-aprofundada/references/CADEIA-DO-PEDIDO.md` e Fase 2-A da `peticao-previdenciaria`.

Forma da peça (Onda 184). Segue ESTILO-MODELO.md, seção A mesma peça em todos os ritos.

## Juízo de Catanduva, tribunal e CRPS

O entendimento do juízo é parâmetro. Prevalecem o TRF3, na Vara, e as Turmas Recursais, no JEF. A comparação por tema, com o CRPS e a via mais favorável, está em `base-juizo-catanduva/references/TRF3-RECURSAIS-CRPS.md`.

## Posição de cada instância (tabela do caso)

Em todo caso com período especial, entregue ao titular a tabela com a posição do INSS, do CRPS, de Catanduva, das Turmas Recursais, da TNU, STJ e STF e do TRF3 sobre cada período e agente. O roteiro e o programa que a monta a partir da matriz estão em `auditoria-ppp/references/TABELA-DO-CASO.md`. A tabela é interna e não entra na peça.

## Três pilares

Esta skill orienta ato a redigir. Antes da redação, o direito se demonstra no mapa da `peca-fato-controvertido` e o fundamento que abre se escolhe pela `convencimento-juridico`. Depois dela, a língua se confere pela `revisao-gramatical`. A ordem das fases está na `peticao-previdenciaria`.
