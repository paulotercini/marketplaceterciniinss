---
name: peticoes-intercorrentes-previdenciarias
description: "Petições intercorrentes curtas no processo judicial ou administrativo previdenciário. Use SEMPRE que o titular pedir rol de testemunhas, dados para audiência por videoconferência, pedido de oitiva da parte, desistência de embargos de declaração, de recurso ou de impugnação, petição de juntada de documento novo, comunicação de fato superveniente, petição de hipossuficiência ou declarações da parte (profissão, não declarante de imposto de renda). Estrutura extraída das petições protocoladas pelo escritório."
---

# Petições intercorrentes

Petições de uma página que cumprem despacho ou movem o processo. Cada uma abre pela referência ao ato que a motiva (despacho, data, ID) e pede apenas o que o ato exige.

## Variantes

1. Rol de testemunhas. Referência ao despacho que designou a audiência, com data, hora e modalidade. Um parágrafo liga as testemunhas ao único ponto controvertido, partindo do que o INSS já reconheceu (por exemplo, a união estável admitida na concessão da cota reduzida, restando apenas o marco inicial). Qualificação de cada testemunha com documento, endereço e telefone, comparecimento independente de intimação (arts. 357, § 4º, 450 e 455, § 2º, do CPC) e contatos para o link da videoconferência. Pedido de oitiva da parte quando ela esclarecer o ponto controvertido (art. 139, VIII). A preparação do depoimento fica na `estudo-pre-audiencia`.
2. Desistência de embargos, recurso ou impugnação. Uma frase com o ato desistido, a data e o motivo objetivo (por exemplo, a matéria irá ao Judiciário), e o pedido do efeito útil: certificação do caráter definitivo do acórdão e remessa ao INSS para cumprimento (art. 308, § 2º, do Decreto 3.048/99), ou prosseguimento da execução pelo cálculo incontroverso. Antes de desistir, confira que a desistência não prejudica capítulo favorável nem abre prazo decadencial.
3. Juntada de documento novo. Documento posterior à inicial ou que não pôde ser obtido antes (art. 435 do CPC), com o fato que ele prova e o pedido que alcança. Prova levada apenas a juízo tem efeito no termo inicial: confira o Tema 1124/STJ com a `conferente-tema-1124`.
4. Fato superveniente. Implementação de requisito no curso do processo, com pedido de reafirmação da DER (art. 493 do CPC; `base-cpc-fato-superveniente-art493` e `reafirmacao-der`).
5. Hipossuficiência e declarações da parte. Declaração assinada pela parte, com os dados que a sustentam (renda, CadÚnico, não declarante de imposto de renda), e pedido de gratuidade (art. 99 do CPC). Declaração de profissão descreve as tarefas habituais, que a perícia e a sentença usarão.

## Conferente do tema

`processualista-prova` para rol e juntada, `processualista-recursos-ordinarios` ou `jurista-processo-administrativo` para desistência, `processualista-honorarios-e-gratuidade` para gratuidade.

## Fontes integradas, leitura prévia obrigatória

Antes de redigir, a skill cruza as fontes abaixo, nesta ordem, e a peça não começa sem a leitura das três primeiras. Todas são consultadas apenas para leitura, e nada se grava sem ordem do titular.

1. CRM do escritório. Anotações do caso (`anotacoes_caso`), análises anteriores (`analises_caso`), tarefas (`tarefas_caso`) e documentos (`documentos_caso`, `ler_documento`).
2. Andamentos. Processo judicial pelo `processo_inteiro` do CRM e, quando faltar, pelas intimações do DJEN no MCP `iurisprudencia` (`obter_processo_djen`). Andamentos do INSS e do CRPS (exigência, decisão, acórdão) pelos documentos do caso e pela comunicação de decisão.
3. Petição inicial e a decisão ou peça a que se responde, lidas por inteiro.
4. Google Drive. Pasta do cliente, com as peças anteriores do caso e os documentos médicos, CNIS, PPP e CTC em leitura integral.
5. Histórico do WhatsApp (`conversas_whatsapp`, `ler_conversa_whatsapp`), para fato relatado pelo cliente e documento enviado que ainda não está na pasta. Fato vindo da conversa entra na peça apenas com documento que o comprove.
6. Agenda do escritório (`agenda` do CRM e Google Agenda), para perícia e audiência já marcadas, que a peça deve respeitar.
7. Modelos Ouro 3.0 e peças protocoladas, pelo MCP `acervo`, como ponto de partida de estrutura, nunca como texto copiado.
8. MCPs `normas`, `superiores`, `iurisprudencia` e `trf3`, e as skills e agentes indicados abaixo.

## Integração com o padrão de escrita e com os conferentes

1. A redação segue a `peticao-previdenciaria`, com o teste da função argumentativa da Fase 1-A (regra primordial do CLAUDE.md, Onda 192) e o padrão de `PADRAO-DE-ESCRITA.md`.
2. Redação. Segue o manual único `peticao-previdenciaria/references/ESTILO-MODELO.md`. Entra o fato que decide e a prova que o demonstra, com o ID uma vez, e a norma apenas onde é discutida. Adjetivo, explicação do instituto, repetição e documento que não decide saem.
3. A `humanizador-tedson` passa ao final apenas para remover padrões de IA, sem voz pessoal.
4. A peça passa pela `base-revisao-peticao-aprofundada`, que aciona o `revisor-cadeia-do-pedido`, o `red-team-peticao` e o `julgador-opositor`. O `juiz-catanduva` entra em processo da Subseção de Catanduva. O `black-team` entra em peça de alto risco (tese nova, valor alto, derrota anterior).
5. O jurista ou processualista do tema, indicado na seção própria desta skill, confere a fundamentação antes da entrega.

## Consulta obrigatória aos MCPs

Antes de redigir, consulte os MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo`, e use decisões já proferidas sobre a mesma questão para controlar a tese, informando a corrente dominante, a divergente ou a ausência de julgado. Todo achado nasce [NÃO CONFIRMADO] e sobe a [CONFERIDO] apenas após conferência no catálogo `base-precedentes-catalogo-vinculantes` ou na fonte oficial. Protocolo completo em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs". O acervo serve para ler o que o escritório já sustentou, e o reaproveitamento automático de texto de um cliente em peça de outro é vedado.

## Sigilo

Esta skill descreve estrutura extraída de peças reais do escritório, sem nome, CPF, NB ou número de processo de cliente. Os dados do caso entram apenas na peça, nunca na skill nem no repositório.

## Três pilares

Esta skill orienta ato a redigir. Antes da redação, o direito se demonstra no mapa da `peca-fato-controvertido` e o fundamento que abre se escolhe pela `convencimento-juridico`. Depois dela, a língua se confere pela `revisao-gramatical`. A ordem das fases está na `peticao-previdenciaria`.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** `buscar_decisoes_cnj` traz o que o CNJ decidiu sobre a prática do juízo, como a exigência de procuração atualizada, sem tratar de mérito de benefício. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.
