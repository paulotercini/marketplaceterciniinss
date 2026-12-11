---
name: ponte-workflow-crps
description: "Workflow pró-segurado de recurso ao CRPS (Junta de Recursos e Câmara de Julgamento), costurando admissibilidade, instrução, mérito vinculante e produção da peça recursal no padrão CRPS. Use SEMPRE que mencionar workflow CRPS, pipeline CRPS, recurso ordinário CRPS, recurso especial CRPS, JR Junta de Recursos, CAJ Câmara de Julgamento, embargos CRPS, agravo CRPS, sustentação oral Fala.BR, PUJ Conselho Pleno, art. 89 art. 90 art. 91, Portaria 462/2026 admissibilidade. Cruza com admissibilidade-barreiras-crps, incidentes-instrucao-crps, recursos-superiores-crps, peticao-previdenciaria. NÃO use para mandado de segurança, ação judicial originária ou recursos no JEF."
---

# Workflow CRPS

**Regra primordial da prova (Onda 187, 11/12/2026).** Toda peça redigida por esta skill segue `peticao-previdenciaria/references/REGRA-PRIMORDIAL-PROVA.md`, que prevalece sobre as demais regras de redação. A peça se constrói sobre os documentos de prova do caso (laudo médico, laudo pericial, perfil profissiográfico previdenciário, LTCAT, CAT, carteira de trabalho, CNIS e processo administrativo), cada argumento nomeia documento, emitente, data, ID e dado, e ficam vedados o adjetivo no lugar da prova, o parágrafo de conceito que serviria a qualquer peça, a conclusão repetida e a conclusão sem prova, com teste de exclusão de cada parágrafo.

## 1. Quando acionar

Sempre que houver decisão administrativa do INSS recorrível ao CRPS. Inclui recurso ordinário (parte segurada contra decisão do servidor, parte INSS contra decisão da APS), recurso especial às Câmaras de Julgamento, embargos, revisão de acórdão, agravo, PUJ ao Conselho Pleno e Reclamação.

## 2. Pipeline executável

### Passo 1. Triagem do ato recorrido

Identificar o ato. Indeferimento administrativo, cessação, revisão de ofício, decisão da JR (para recurso especial), acórdão da CAJ (para PUJ).

Localizar protocolo, data de ciência, prazo recursal.

### Passo 2. Admissibilidade primeiro

Acionar `admissibilidade-barreiras-crps` antes de qualquer mérito. Verificar tempestividade, legitimidade, interesse recursal, perda de objeto, renúncia tácita art. 86, ação judicial simultânea (art. 87), tríplice identidade.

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

Tamanho típico esperado.
- Recurso ordinário. 3 a 6 páginas.
- Recurso especial. 5 a 8 páginas.
- Embargos. 1 a 2 páginas, máximo 3.

Acionar `base-revisao-peticao-aprofundada` (Onda 33) para auditoria pós-redação. Atenção especial aos anti-patterns 5 (argumentação genérica), 6 (excesso de jurisprudência judicial transcrita) e 11 (excesso de destaques).

## 3. Documentos essenciais

Decisão recorrida (cópia). Comprovante de ciência. Procuração com poderes específicos para CRPS. CNIS atualizado. Documentação que fundamenta o pedido. Acórdão paradigma quando for recurso especial.

## 4. Pontos críticos pró-segurado

Tempestividade é a primeira barreira. Recurso intempestivo não conhecido pode ser superado por relevação fundamentada (dispositivo próprio do RICRPS (Portaria MPS 125/2026) e jurisprudência do CRPS — atenção: o art. 112 da Lei 8.213/91 trata de valores não recebidos em vida pelo segurado).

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

Pesquisa obrigatória (Onda 169). Nenhuma norma, súmula, tema, enunciado ou acórdão citado nesta skill entra em peça, parecer ou orientação sem passar antes pelo MCP próprio, e nenhum MCP autoriza sozinho a marca [CONFERIDO]. O achado nasce [NÃO CONFIRMADO] e só sobe a [CONFERIDO] depois de lido na fonte oficial, na forma de `pesquisa-jurisprudencia-chrome`.

Legislação. O dispositivo se transcreve do MCP `normas`, por `obter_artigo` no identificador da norma e no número do artigo (exemplo, `lei-8213-1991` e `57`), lendo o campo `texto` e a última ocorrência de cada parágrafo, e a redação de outra época se lê por `redacao_na_data`. A IN 128/2022 se confere também pelo `norma_inss` do MCP `iurisprudencia`, que versiona parágrafo a parágrafo e já traz alterações ausentes da base local, como as da IN PRES/INSS 212/2026. Norma ausente das duas bases exige a fonte oficial a cada uso.

Jurisprudência. Tema, súmula e enunciado se conferem primeiro no catálogo `base-precedentes-catalogo-vinculantes` e no catálogo complementar da `auditoria-citacoes`, com atenção ao homônimo de outra corte. Enunciado do CRPS se lê em `enunciados_pleno_inss_crps`, na redação vigente e nas anteriores. Acórdão da TNU se localiza em `buscar_acordaos_tnu`. Acórdão do TRF3 e das Turmas Recursais se localiza em `buscar_acordaos_trf3`, na base local, e em `buscar_acordaos_trf3_jef`, consulta ao vivo. Ação civil pública que o INSS cumpre se lê no `norma_inss`, Portaria Conjunta 94/2024.

Acervo do escritório. O que o escritório já sustentou se lê no MCP `acervo`, por `buscar_tese_acervo`, `obter_trecho_acervo` e `precedentes_do_acervo`, cujo campo `corte` evita o homônimo. Detalhe em `base-acervo-escritorio`.

**Vedação.** O acervo existe para o advogado LER o que já sustentou. Reaproveitamento automático de texto de um cliente em peça de outro é VEDADO. O trecho é ponto de partida para redação nova, conferida contra os autos e contra a legislação vigente na data. O trecho é anonimizado, e o arquivo de origem não é.

Protocolo completo, coberturas e limites medidos em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".

Entrega no chat (Onda 171). O achado chega ao titular pela corrente e pelo órgão, sem número de processo, relator ou data, em até três parágrafos e com no máximo três dados concretos. A lista completa, com a marcação de cada item, vai em planilha anexa e na peça, na forma de `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## Cadeia de cada pedido (regra permanente, 12/10/2026)

Toda peça produzida com esta skill passa, antes da entrega, pela conferência individual de cada pedido, ligando pedido, fatos, provas por ID, cálculo ou critério e conclusão jurídica, com correção pontual e sem reescrever a peça. Protocolo em `base-revisao-peticao-aprofundada/references/CADEIA-DO-PEDIDO.md` e Fase 2-A da `peticao-previdenciaria`.

Forma da peça (Onda 184). Segue ESTILO-MODELO.md, seção A mesma peça em todos os ritos.
