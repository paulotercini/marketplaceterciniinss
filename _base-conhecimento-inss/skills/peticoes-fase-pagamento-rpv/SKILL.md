---
name: peticoes-fase-pagamento-rpv
description: "Petições simples da fase de pagamento depois da sentença ou do acordo. Use SEMPRE que o titular pedir concordância com cálculos do INSS ou da contadoria, renúncia ao excedente de sessenta salários mínimos, manifestação sobre depósito de RPV ou precatório, pedido de levantamento ou transferência do valor, informação de imposto de renda e rendimentos recebidos acumuladamente (RRA), concordância e levantamento de honorários sucumbenciais, pedido de extinção da execução, ou manifestação de impenhorabilidade e desbloqueio de conta em que o segurado recebe benefício. Estrutura extraída das petições protocoladas pelo escritório."
---

# Petições da fase de pagamento

Petições curtas, de uma página, que movem o processo até o dinheiro chegar ao cliente. Impugnação ao cumprimento, execução invertida e cálculo de atrasados ficam na `execucao-cumprimento-previdenciario` e na `base-cumprimento-sentenca-rpv-precatorio`.

## Conferência antes de concordar

Nenhuma concordância sai sem conferir os cálculos: DIB, DIP, RMI, índice de correção e juros por período, termo final das parcelas, desconto de benefício inacumulável e honorários. Divergência relevante muda a peça para impugnação (`execucao-cumprimento-previdenciario`).

## Variantes

1. Concordância com cálculos. Uma frase de concordância com o valor e a data-base, o destaque dos honorários contratuais quando houver contrato juntado (art. 22, § 4º, da Lei 8.906/94) e o pedido de expedição da RPV ou do precatório.
2. Renúncia ao excedente. Valor acima de sessenta salários mínimos no JEF admite renúncia para receber por RPV (art. 17, § 4º, da Lei 10.259/2001). A peça junta a declaração de renúncia assinada pela parte ou procuração com poder específico.
3. Manifestação sobre depósito de RPV. Concordância com o valor depositado e pedido de levantamento ou de transferência eletrônica para a conta indicada (art. 906, parágrafo único, do CPC). Informe o número de meses do RRA (art. 12-A da Lei 7.713/88) e se a parte é ou não isenta de imposto de renda, com o fundamento da isenção quando houver (`tributacao-beneficios-previdenciarios`).
4. Honorários sucumbenciais. Petição em nome do advogado (art. 23 da Lei 8.906/94; art. 85, § 14, do CPC), com concordância com o valor, informação sobre imposto de renda e pedido de alvará ou transferência.
5. Extinção. Após o levantamento integral, pedido de extinção pelo pagamento (art. 924, II, do CPC).
6. Impenhorabilidade e desbloqueio. Bloqueio em conta que recebe benefício previdenciário ou assistencial. Prazo de cinco dias da intimação do bloqueio (art. 854, § 3º, I, do CPC). A peça junta o extrato que mostra a origem do crédito e invoca o art. 833, IV, do CPC e o art. 114 da Lei 8.213/91, com pedido de desbloqueio imediato.

## Gatilhos

1. Valor depositado diverge do cálculo homologado: aponte a diferença antes de concordar.
2. Cliente com isenção por doença grave: documento médico juntado antes da expedição.

## Conferente do tema

`processualista-cumprimento-de-sentenca`, `jurista-execucao` e `processualista-honorarios-e-gratuidade`.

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

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** `buscar_atos_cjf` e `obter_ato_cjf` trazem a resolução do CJF sobre RPV, precatório, cálculos e honorários periciais, com o ato que a alterou ou revogou. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.
