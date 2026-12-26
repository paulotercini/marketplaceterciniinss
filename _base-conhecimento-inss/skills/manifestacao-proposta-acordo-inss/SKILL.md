---
name: manifestacao-proposta-acordo-inss
description: "Manifestação do segurado sobre proposta de acordo do INSS ou da Procuradoria (PGF). Use SEMPRE que o titular pedir aceitação de acordo, recusa de acordo, contraproposta, análise da proposta de acordo, minuta de acordo, petição de homologação de acordo ou declaração exigida pela proposta (não recebimento de benefício inacumulável ou em regime próprio). Estrutura extraída das aceitações e recusas protocoladas pelo escritório no JEF."
---

# Manifestação sobre proposta de acordo do INSS

Antes da manifestação, o titular decide. A skill entrega a análise da proposta e a peça da opção escolhida. A decisão de aceitar ou recusar é do titular e do cliente, nunca da skill.

## Análise da proposta (antes da peça)

Leia a proposta inteira e confronte cada item com o pedido da inicial e com o laudo pericial.

1. Espécie, DIB, DII, DIP e, em benefício temporário, DCB proposta.
2. Percentual dos atrasados oferecido e período abrangido.
3. Consectários. As propostas da PGF fixam índices por período (poupança, Selic da EC 113/2021 e o regime posterior à EC 136/2025). Confira com a `base-juros-correcao-monetaria`.
4. Contrapartidas exigidas do segurado: renúncia a valores, renúncia ao prazo recursal, declaração de não recebimento de benefício inacumulável, teto de sessenta salários mínimos.
5. Cálculo da diferença entre a proposta e a procedência provável, com a `ponte-workflow-cumprimento-sentenca` ou planilha do escritório.

Entregue ao titular a comparação em tabela de valores e a recomendação, em três linhas.

## Peça de aceitação (padrão das peças protocoladas)

1. Aceitação integral dos termos, com a transcrição da DIB, DII, DIP, espécie, acréscimos (por exemplo, os 25% do art. 45 da Lei 8.213/91) e percentual.
2. Declaração exigida pela proposta, assinada pela parte, quando houver item que a exija (não recebimento de benefício em regime próprio ou inacumulável).
3. Pedidos: homologação da transação (art. 487, III, "b", do CPC), renúncia ao prazo recursal (art. 999 do CPC), intimação para implantação, apresentação dos cálculos e expedição de RPV.

## Peça de recusa

1. Recusa motivada em um parágrafo, apontando o item da proposta que contraria a prova (DIB posterior à DII reconhecida no laudo, DCB curta, percentual baixo diante da probabilidade de procedência).
2. Quando a proposta vier com o laudo pericial, a manifestação sobre o laudo entra na mesma peça, em seção própria (`manifestacao-laudo-pericial`).
3. Contraproposta, se o titular autorizar, com o item alterado e o valor.
4. Pedido de prosseguimento e julgamento.

## Conferente do tema

`processualista-jef`, `jurista-execucao` para os consectários e o jurista do benefício.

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
