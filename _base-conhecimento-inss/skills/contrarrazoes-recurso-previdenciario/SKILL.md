---
name: contrarrazoes-recurso-previdenciario
description: "Contrarrazões do segurado a recurso do INSS. Use SEMPRE que o titular pedir contrarrazões, resposta ao recurso, contrarrazões de apelação (art. 1.010, § 1º, do CPC), contrarrazões a recurso inominado no JEF (art. 42, § 2º, da Lei 9.099/95) ou contrarrazões a recurso adesivo do INSS. Estrutura extraída das contrarrazões protocoladas pelo escritório, com refutação capítulo a capítulo, premissa já reconhecida pelo INSS, não conhecimento por falta de dialeticidade e majoração de honorários."
---

# Contrarrazões a recurso do INSS

Peça de defesa da sentença favorável. O objetivo é manter cada capítulo e obrigar a Turma a enfrentar a refutação de cada argumento do INSS (art. 489, § 1º, IV, do CPC). Contrarrazões a recurso especial, extraordinário ou PEDILEF seguem a `processualista-cortes-superiores` e a `pedilef-cotejo-analitico-tnu`.

## Prazo e endereçamento

1. Apelação. Quinze dias úteis (arts. 1.003, § 5º, e 1.010, § 1º, do CPC). Peça de rosto ao juízo de origem, com pedido de remessa ao TRF3 (art. 1.010, § 3º).
2. Recurso inominado no JEF. Dez dias úteis (art. 42, § 2º, e art. 12-A da Lei 9.099/95). Peça de rosto ao juízo do JEF, com pedido de remessa à Turma Recursal.
3. Calcule a data-limite a partir da intimação e informe-a ao titular (gatilho de tempestividade).

## Estrutura da peça (padrão das peças protocoladas)

1. Rosto. Juízo de origem, identificação do recurso, pedido de recebimento e remessa.
2. Abertura das razões. Um parágrafo que diz o que a sentença concedeu (espécie, DIB, efeitos financeiros) e qual premissa o próprio INSS já reconheceu nos autos ou no processo administrativo, com ID e folha. Essa premissa abre a defesa, porque o INSS não pode recorrer contra o que reconheceu.
3. Uma seção por capítulo do recurso, na ordem do recurso. Cada seção abre pelo argumento do INSS em uma frase, com o ID das razões, e o refuta com o fato, a prova e a norma do caso.
4. Seção de não conhecimento, quando o recurso repete a contestação ou não ataca o fundamento da sentença (arts. 932, III, e 1.010, II e III, do CPC). Entra antes do mérito.
5. Seção dos consectários e honorários, quando o INSS impugna juros, correção, termo inicial ou verba honorária.
6. Pedidos.

## Teses recorrentes extraídas das peças reais

1. Interesse de agir e Tema 1124/STJ. Mostre que o documento decisivo estava no processo administrativo ou que o INSS deixou de expedir carta de exigência, com o ID do processo administrativo. Mapeie o item da tese aplicável (1.4, 1.5, 1.6, 2.1 ou 2.3) com a `conferente-tema-1124`. O Tema 350/STF e o dever de orientação do art. 270 da IN 128/2022 sustentam a premissa. Termo inicial fora da DER exige a `base-efeito-translativo-tema-1124-defesa`.
2. Mérito. Responda com a prova que a sentença valorou, nunca com a tese genérica do benefício. Laudo, PPP, CNIS e testemunho entram pelo ID e pelo trecho.
3. Consectários. Defenda o índice da sentença com a `base-juros-correcao-monetaria`.
4. Honorários. Na apelação, peça a majoração do art. 85, § 11, do CPC. No JEF, peça a condenação do INSS recorrente vencido em honorários (art. 55 da Lei 9.099/95).

## Pedidos

1. Não conhecimento do recurso ou do capítulo sem dialeticidade.
2. Desprovimento e manutenção integral da sentença.
3. Majoração ou fixação dos honorários recursais.
4. Prequestionamento apenas quando a matéria puder subir à TNU, ao STJ ou ao STF.

## Conferente do tema

`processualista-recursos-ordinarios`, com o jurista do benefício (por exemplo `jurista-incapacidade`, `jurista-tempo-especial`, `jurista-auxilio-acidente`) e o `processualista-honorarios-e-gratuidade` quando houver capítulo de verba.

## Fontes integradas, leitura prévia obrigatória

Antes de redigir, a skill cruza as fontes abaixo, nesta ordem, e a peça não começa sem a leitura das três primeiras. Todas são consultadas apenas para leitura, e nada se grava sem ordem do titular.

1. CRM do escritório. Anotações do caso (`anotacoes_caso`), análises anteriores (`analises_caso`), tarefas (`tarefas_caso`) e documentos (`documentos_caso`, `ler_documento`).
2. Andamentos. Processo judicial pelo `processo_inteiro` do CRM e, quando faltar, pelas intimações do DJEN no MCP `iurisprudencia` (`obter_processo_djen`). Andamentos do INSS e do CRPS (exigência, decisão, acórdão) pelos documentos do caso e pela comunicação de decisão.
3. Petição inicial e a decisão ou peça a que se responde, lidas por inteiro.
4. Google Drive. Pasta do cliente, com as peças anteriores do caso e os documentos médicos, CNIS, PPP e CTC em leitura integral.
5. Histórico do WhatsApp (`conversas_whatsapp`, `ler_conversa_whatsapp`), para fato relatado pelo cliente e documento enviado que ainda não está na pasta. Fato vindo da conversa entra na peça apenas com documento que o comprove.
6. Agenda do escritório (`agenda` do CRM e Google Agenda), para perícia, audiência e prazo já marcados, que a peça e a data-limite devem respeitar.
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
