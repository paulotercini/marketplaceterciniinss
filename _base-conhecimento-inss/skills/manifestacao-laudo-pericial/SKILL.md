---
name: manifestacao-laudo-pericial
description: "Manifestação do segurado sobre laudo pericial judicial, médico ou social. Use SEMPRE que o titular pedir manifestação sobre laudo, impugnação ao laudo pericial, manifestação sobre esclarecimentos periciais, quesitos complementares, pedido de nova perícia, manifestação sobre laudo social ou estudo socioeconômico (BPC), concordância com laudo favorável, ou manifestação sobre laudo combinada com recusa de proposta de acordo. Estrutura extraída das manifestações protocoladas pelo escritório, separada em laudo favorável, desfavorável, esclarecimentos e laudo social."
---

# Manifestação sobre laudo pericial

Uma skill para o ato inteiro, com quatro variantes. Antes de redigir, a `auditoria-laudo-pericial` e o médico conferente da área (agentes `medico-*`) leem o laudo pericial, e o resultado da auditoria alimenta a peça. Quesitos iniciais e estudo antes da perícia ficam na `estudo-pre-pericia` e na `base-cpc-prova-pericial-arts464-480`.

## Prazo

Quinze dias para as partes se manifestarem sobre o laudo pericial (art. 477, § 1º, do CPC), salvo prazo diverso fixado pelo juízo. No JEF vale o prazo da intimação. Calcule a data-limite.

## Variante 1. Laudo favorável

1. Abra pela conclusão do laudo pericial que acolhe o pedido, com ID e resposta ao quesito.
2. Ligue a conclusão à prova do segurado: relatório do médico assistente, PPP com as tarefas, CNIS. A coincidência entre as fontes fecha a instrução.
3. Supra o que o laudo pericial não disse e a sentença precisará: data de início da incapacidade ou da consolidação, qualidade de segurado reconhecida pelo INSS, carência ou sua dispensa (art. 26 da Lei 8.213/91).
4. Fixe o termo inicial. No B94, o dia seguinte à cessação do auxílio por incapacidade (art. 86, § 2º, da Lei 8.213/91; Tema 862/STJ), e o enquadramento no quadro do Anexo III do Decreto 3.048/99 com a medida que o laudo registrou (`base-b94-anexo-iii-quadros`).
5. Pedidos: concordância, encerramento da instrução e procedência.

## Variante 2. Laudo desfavorável

1. Abra pelo ponto em que o laudo pericial contraria a prova dos autos, com ID do laudo e do documento médico.
2. Separe os períodos controvertidos quando o laudo pericial reconhece incapacidade pretérita e nega a atual, ou não fixa data de recuperação.
3. Aponte omissão quanto ao trabalho habitualmente exercido, contradição interna e ausência de exame do documento juntado.
4. Documento médico posterior à perícia entra com fundamento no art. 435, parágrafo único, do CPC.
5. Quesitos complementares derivam de cada vício apontado e não repetem os quesitos iniciais. Cada quesito pergunta um fato verificável.
6. Indeferimento de quesito impertinente (art. 470, I): previna-o ligando cada quesito ao requisito legal em discussão, na própria formulação, sem parágrafo que nomeie a objeção antes de o juízo levantá-la (Onda 195).
7. Pedidos em cascata: esclarecimentos do perito (art. 477, § 2º, I), nova perícia por especialista (art. 480), valoração da prova contrária ao laudo (arts. 371 e 479), período subsidiário de incapacidade e enfrentamento de cada argumento (art. 489, § 1º, IV).

## Variante 3. Manifestação sobre esclarecimentos periciais

1. Confronte cada resposta do perito com a pergunta feita. Resposta evasiva ou que repete o laudo é omissão persistente.
2. Aponte a contradição entre os esclarecimentos e a prova (escalonamento de medicação, internações, afastamentos).
3. Pedidos: afastamento do laudo pericial com base nos arts. 371 e 479, nova perícia (art. 480) e, subsidiariamente, requisição de prontuário.

## Variante 4. Laudo social (BPC)

1. Confronte o estudo social com a renda real do grupo familiar e com as exclusões legais (art. 20 da Lei 8.742/93), usando a `bpc-renda-grupo-familiar` e a `base-bpc-comprometimento-renda`.
2. Aponte gasto com saúde, fraldas e alimentação especial que o estudo omitiu, com o comprovante.
3. Ligue as barreiras descritas no laudo social ao impedimento de longo prazo (`base-bpc-impedimento-longo-prazo`).

## Manifestação sobre laudo com recusa de acordo

Quando o INSS oferece acordo junto com o laudo pericial, a recusa motivada segue a `manifestacao-proposta-acordo-inss`, e a manifestação sobre o laudo segue esta skill na mesma peça, em seções separadas.

## Conferente do tema

`processualista-prova`, o médico conferente da área, e o jurista do benefício (`jurista-incapacidade`, `jurista-auxilio-acidente`, `jurista-bpc-loas` ou `jurista-aposentadoria-pcd`). Em Catanduva, o `juiz-catanduva` antes do protocolo.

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
