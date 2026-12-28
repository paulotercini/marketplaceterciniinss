---
name: ponte-workflow-recurso-sentenca
description: "Workflow pró-segurado para atacar decisão contrária ao segurado, do diagnóstico à arquitetura do recurso por rito, costurando embargos, preliminares, mérito e precedentes conferidos até a peça. Use SEMPRE que mencionar workflow recurso, arquitetura da apelação, arquitetura do recurso, atacar sentença, destruir a fundamentação do juiz, recurso inominado, apelação, recurso ordinário ao CRPS, embargos de declaração, estrutura de tópicos de mérito, tom de inconformismo técnico, próximo passo após sentença contrária. Encadeia base-analise-decisao-tres-eixos, os eixos do CPC e a redação da peça. NÃO use para contestação (use ponte-workflow-replica-contestacao) nem para mandado de segurança."
---

## NOTA DE COEXISTÊNCIA (unificação de linhas, Onda 67, 12/07/2026)

O plugin passou a conter duas famílias de skills sobre leitura de peças adversárias, vindas de linhas paralelas de trabalho unificadas na Onda 67. A família base-analise-contestacao-inss com ponte-workflow-replica-contestacao e ponte-workflow-recurso-sentenca, e a família base-auditoria-adversarial-contestacao-inss com base-auditoria-adversarial-decisao-judicial. Enquanto não houver racionalização definitiva pelo escritório, usar as duas de forma complementar e, em caso de conflito de orientação, prevalece a que tiver citação [CONFERIDO] em fonte primária. Não citar em peça nada que apenas uma delas afirme sem selo de conferência.


# Workflow Recurso contra Decisão

**Redação da peça.** Toda peça redigida por esta skill segue o manual único `peticao-previdenciaria/references/ESTILO-MODELO.md`, que prevalece sobre qualquer regra de redação daqui. A peça é curta e trata apenas do que está em disputa. Cada ponto traz o fato e a prova que o decide, uma vez, e nenhum ID, data, artigo ou transcrição que não mude a decisão.

## 1. Quando acionar

Sempre que houver decisão contrária ao segurado a ser atacada, sentença, acórdão, decisão do CRPS ou decisão interlocutória gravosa. Pressupõe o mapa de ataque já produzido pela `base-analise-decisao-tres-eixos`. Se ainda não houver diagnóstico, rodar antes a `base-analise-decisao-tres-eixos`.

## 2. Pipeline executável

### Passo 1. Importar o mapa de ataque

Trazer da `base-analise-decisao-tres-eixos` os achados dos cinco passos da Fase 0, omissões, confronto fático-probatório, nulidades, ratio e contra-precedente. Confirmar a via de cada achado, embargos ou recurso, e o eixo correspondente.

### Passo 2. Definir rito e prazo

Identificar a sede. CRPS, recurso ordinário 30 dias ou recurso especial. JEF, recurso inominado 10 dias, depois PUIL e TNU. Rito ordinário, apelação 15 dias úteis. Registrar a data de ciência e o prazo fatal. Acionar `base-recurso-crps-peca-enxuta`, `base-recursos-jef` ou `base-rito-ordinario-trf` conforme a sede.

### Passo 3. Embargos antes do recurso

Quando houver omissão, obscuridade ou contradição interna, opor embargos de declaração enxutos, 1 a 2 vícios e 1 a 2 páginas, para interromper prazo e prequestionar. Acionar `base-cpc-embargos-declaracao`. Não confundir contradição interna com contradição externa, que vai para o recurso.

### Passo 4. Preliminares e prejudiciais do recurso

Montar o eixo 1. Nulidade por fundamentação inidônea, art. 489, §1º, acionar `base-cpc-fundamentacao-art489`. Cerceamento de defesa, acionar `base-cpc-nulidades-cerceamento`. Em tempo especial julgado sem a perícia ou o ofício pedidos, seguir a etapa 4 de `base-cpc-prova-pericial-arts464-480/references/PERICIA-TECNICA-TEMPO-ESPECIAL.md`, inclusive nas contrarrazões do segurado vencedor. Prescrição e decadência indevidas, acionar `decadencia-revisao-previdenciaria`. Em apelação, avaliar causa madura, art. 1.013, §3º, para julgamento direto do mérito, acionar `base-cpc-apelacao-efeitos-art1013`.

### Passo 5. Mérito, confronto fático-probatório

Transformar o Passo 2 da auditoria em tópicos de erro de julgamento. Cada tópico confronta a justificativa da decisão com a prova por ID e demonstra o erro de valoração ou o fato presumido contra o documento. Acionar `base-cpc-onus-prova-art373` e a skill base-* do benefício.

### Passo 6. Engenharia de precedentes

Para cada fundamento determinante da decisão, opor o precedente vinculante que o contraria, na ordem STF, STJ, TNU, Enunciado do CRPS e Súmula da TRU3. Acionar `base-precedentes-catalogo-vinculantes` e `precedentes-previdenciarios`. Conferir cada tese na fonte. Só entra citação [CONFERIDO].

Quando a sentença ou o recurso do INSS tocar o termo inicial dos efeitos financeiros, despachar o agente `conferente-tema-1124` (Onda 178). Nas contrarrazões, se o recurso do INSS não impugnou o termo inicial, dizer expressamente que o capítulo não foi devolvido, porque há Turma do TRF3 que aplica o Tema 1124 de ofício.

### Passo 7. Recurso parcial e capítulos

Quando a decisão tiver capítulos autônomos, atacar só o capítulo gravoso e executar desde logo o incontroverso. Acionar `base-cpc-teoria-capitulos-sentenca`. Cuidar da vedação à reformatio in pejus quando o recurso for exclusivo do segurado.

### Passo 8. Arquitetura da peça

Montar a estrutura de tópicos na ordem, preliminares de nulidade, prejudiciais, mérito por erro de fato e por erro de direito, precedentes conferidos, pedido de reforma e, se cabível, causa madura. Tom de inconformismo técnico e firme, ancorado em prova por ID e norma, sem adjetivo inflado. Incluir o parágrafo de realidade quando a peça for de pessoa física, acionar `base-peticao-paragrafo-de-realidade`.

### Passo 9. Redação e revisão

Acionar `peticao-previdenciaria` para a peça e `base-peticao-previdenciaria-padrao-visual` para o padrão visual. Acionar `revisao-peticao` e `base-revisao-peticao-aprofundada` para a auditoria pós-redação, com atenção à dialeticidade, cada tópico do recurso deve enfrentar um fundamento específico da decisão.

## 3. Documentos essenciais

Decisão recorrida. Peças e documentos dos autos citados por ID no mapa de ataque. Acórdão paradigma quando o recurso for especial ou de uniformização.

## 4. Pontos críticos pró-segurado

O prazo é controlado pelo titular. Embargos tempestivos interrompem o prazo do recurso seguinte.

Dialeticidade. Recurso que não enfrenta a fundamentação específica da decisão não é conhecido. Cada tópico ataca um fundamento nominado.

Prequestionamento. Sem a matéria enfrentada na origem não sobe recurso à instância superior. Usar embargos com fim de prequestionamento, art. 1.025 do CPC.

Precedente inventado destrói a credibilidade da peça. Só citar [CONFERIDO], com conferência na fonte.

## 5. Postura

Pró-segurado integral. O recurso é a segunda chance real. Achar os buracos da decisão, omissão, erro de valoração e contrariedade a precedente, e converter cada buraco em tópico com prova por ID e norma. Não repetir a inicial.

## Hub de portarias administrativas

Hub das Portarias DPMF/DIRBEN/INSS aplicáveis. Acionar `base-portarias-dpmf-inss-hub` quando o recurso for administrativo ao CRPS e o caso envolver procedimento, cálculo ou ratificações regidos por portaria.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** O TRF3 ao vivo está em `buscar_acordaos_trf3` com `base` igual a `jef` para recurso inominado ou `tribunal` para apelação, e a TRU uniformiza para o JEF, não para as Turmas do tribunal. `buscar_precedentes_stf_stj` e `obter_precedente_stf_stj` trazem a tese literal, a situação atual (cancelado, sobrestado, suspensão nacional, decisão posterior) e o endereço `conferir_em`; `buscar_acordaos_stf`, `buscar_acordaos_stj` e `obter_acordao_stj` trazem o acórdão, com relatório e voto do STJ de 2021 em diante; `buscar_informativo_stj` traz o destaque e o resumo do voto desde 1998, e a peça cita o acórdão, não o Informativo. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`. O caso travado, com o TRF3 e a TNU contrários, divididos ou omissos, exige a pesquisa no TRF4 (`buscar_acordaos_trf4`, bases `tribunal` e `jef`), com o acórdão citado como persuasivo de outra Região e, quando couber, como paradigma de divergência; regra em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.

## Cadeia de cada pedido (regra permanente, 12/10/2026)

Toda peça produzida com esta skill passa, antes da entrega, pela conferência individual de cada pedido, ligando pedido, fatos, provas por ID, cálculo ou critério e conclusão jurídica, com correção pontual e sem reescrever a peça. Protocolo em `base-revisao-peticao-aprofundada/references/CADEIA-DO-PEDIDO.md` e Fase 2-A da `peticao-previdenciaria`.

## Juízo de Catanduva, tribunal e CRPS

O entendimento do juízo é parâmetro. Prevalecem o TRF3, na Vara, e as Turmas Recursais, no JEF. A comparação por tema, com o CRPS e a via mais favorável, está em `base-juizo-catanduva/references/TRF3-RECURSAIS-CRPS.md`. Antes de decidir se recorre, em processo de qualquer foro da região, ler `base-juizo-catanduva/references/RECURSO-FUNDAMENTOS-ACEITOS.md`, com os fundamentos acolhidos, os recusados e o cuidado de limitar a nulidade aos períodos negados.

## Posição de cada instância (tabela do caso)

Em todo caso com período especial, entregue ao titular a tabela com a posição do INSS, do CRPS, de Catanduva, das Turmas Recursais, da TNU, STJ e STF e do TRF3 sobre cada período e agente. O roteiro e o programa que a monta a partir da matriz estão em `auditoria-ppp/references/TABELA-DO-CASO.md`. A tabela é interna e não entra na peça.

## Três pilares

Esta skill orienta ato a redigir. Antes da redação, o direito se demonstra no mapa da `peca-fato-controvertido` e o fundamento que abre se escolhe pela `convencimento-juridico`. Depois dela, a língua se confere pela `revisao-gramatical`. A ordem das fases está na `peticao-previdenciaria`.
