---
name: defesa-administrativa-revisao-inss
description: "Defesa administrativa do segurado em procedimento de revisão, apuração de irregularidade ou cobrança aberto pelo INSS. Use SEMPRE que o titular pedir defesa ao ofício de defesa, resposta a notificação do INSS, defesa em revisão de benefício, defesa em apuração de indício de irregularidade, defesa em revisão do BPC, defesa contra suspensão ou cessação, ou contestação de cobrança de valores recebidos. Estrutura extraída das defesas protocoladas pelo escritório perante a CEAB."
---

# Defesa administrativa em revisão do INSS

Peça dirigida ao INSS, no prazo do ofício, para manter o benefício e afastar a cobrança. A defesa delimita o ponto controvertido, aceita o que a revisão acertou e concentra a prova no que ela errou. Recurso contra a decisão final segue a `ponte-workflow-crps` e a `base-recurso-crps-peca-enxuta`.

## Efeito da revisão

1. A revisão produz efeitos apenas após o contraditório (arts. 587 e 588 da IN 128/2022). A defesa pede a manutenção do benefício até a decisão final e o recurso.
2. Verifique a decadência do art. 103-A da Lei 8.213/91 para anular ato concessório.

## Estrutura da peça (padrão das peças protocoladas)

1. Rosto. Unidade (CEAB), número do processo de revisão, NB e data do ofício.
2. Qualificação e objeto.
3. Quadro de síntese, com duas linhas: ponto controvertido e o que se pede.
4. DO OBJETO DA DEFESA E DO PONTO CONTROVERTIDO. O que o ofício apurou, com os números, e o que a defesa aceita e o que discute.
5. Uma seção por erro da revisão. Cada seção abre pelo dado decisivo (dias, competências, valores) e o liga à prova (CTC, CNIS, Diário Oficial, PPP) e à norma infralegal (IN 128/2022 e Portarias DIRBEN, especialmente a 991 para tempo e a 997 para revisão). O cálculo vem refeito e auditável (`analista-cnis`).
6. Reafirmação da DER, quando os requisitos se completaram depois da DIB e antes da decisão, com concordância formal do segurado (art. 577, II, da IN 128/2022; `reafirmacao-der`).
7. DO ENCONTRO DE CONTAS, DA COBRANÇA E DA MANUTENÇÃO DO BENEFÍCIO. Delimite o encontro de contas, recuse a cobrança sem procedimento próprio e sustente a boa-fé e o erro administrativo (Tema 979/STJ; `base-devolucao-valores-irrepetibilidade-tema979-tema692`). Fato do segurado que demonstra boa-fé (por exemplo, ter pedido a própria revisão) entra com o documento.
8. Pedidos, com anexos numerados.

## Variante. Revisão do BPC

A defesa confronta a renda apurada com o grupo familiar real e as exclusões legais (`bpc-renda-grupo-familiar`, `base-bpc-comprometimento-renda`) e junta o CadÚnico atualizado. Cessação sem nova avaliação do impedimento é vício próprio (`analise-bpc-loas`).

## Conferente do tema

`jurista-processo-administrativo`, `servidor-chefe-inss` para simular a decisão, `analista-cnis` quando houver contagem, e o jurista do benefício.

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

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** O procedimento da revisão pelo INSS está em `norma_inss` com `norma` igual a `portaria-997`, e o do processo administrativo em `norma_inss` com `norma` igual a `portaria-993`. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.
