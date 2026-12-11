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
3. Prazo de cinco dias do bloqueio: data-limite informada ao titular.

## Conferente do tema

`cumprimento-de-sentenca`, `jurista-execucao` e `honorarios-e-gratuidade`.

## Leitura prévia obrigatória

Antes de redigir, leia no CRM as anotações do caso (`anotacoes_caso`), os documentos (`documentos_caso`) e o processo inteiro (`processo_inteiro`), e leia a petição inicial e a decisão ou peça a que se responde. Sem essa leitura a peça não começa. O CRM é consultado apenas para leitura.

## Integração com o padrão de escrita e com os conferentes

1. A redação segue a `peticao-previdenciaria`, com o teste da função argumentativa da Fase 1-A (regra primordial do CLAUDE.md, Onda 192) e o padrão de `PADRAO-DE-ESCRITA.md`.
2. Regra da prova. Cada parágrafo liga fato, prova por ID ou folha e norma. Adjetivo no lugar da prova, parágrafo genérico sobre o instituto, repetição e conclusão sem demonstração saem.
3. A `humanizador-tedson` passa ao final apenas para remover padrões de IA, sem voz pessoal.
4. A peça passa pela `base-revisao-peticao-aprofundada`, que aciona o `revisor-cadeia-do-pedido`, o `red-team-peticao` e o `julgador-opositor`. O `juiz-catanduva` entra em processo da Subseção de Catanduva. O `black-team` entra em peça de alto risco (tese nova, valor alto, derrota anterior).
5. O jurista ou processualista do tema, indicado na seção própria desta skill, confere a fundamentação antes da entrega.

## Consulta obrigatória aos MCPs

Antes de redigir, consulte os MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo`, e use decisões já proferidas sobre a mesma questão para controlar a tese, informando a corrente dominante, a divergente ou a ausência de julgado. Todo achado nasce [NÃO CONFIRMADO] e sobe a [CONFERIDO] apenas após conferência no catálogo `base-precedentes-catalogo-vinculantes` ou na fonte oficial. Protocolo completo em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs". O acervo serve para ler o que o escritório já sustentou, e o reaproveitamento automático de texto de um cliente em peça de outro é vedado.

## Sigilo

Esta skill descreve estrutura extraída de peças reais do escritório, sem nome, CPF, NB ou número de processo de cliente. Os dados do caso entram apenas na peça, nunca na skill nem no repositório.
