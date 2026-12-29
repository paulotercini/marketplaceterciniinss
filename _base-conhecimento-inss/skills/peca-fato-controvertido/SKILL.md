---
name: peca-fato-controvertido
description: "Regra OBRIGATÓRIA de toda peça do escritório, que restringe a argumentação ao fato controvertido para que o julgador leia de relance e entenda o pedido. Use SEMPRE, antes de redigir e na revisão, em petição inicial, réplica, recurso inominado, apelação, contrarrazões, embargos de declaração, manifestação sobre laudo, mandado de segurança, recurso ao CRPS, requerimento ao INSS e petição comum, e sempre que o titular pedir peça curta, direta, enxuta, objetiva, sem divagação, de bater o olho e entender, ou restrita ao ponto controvertido. Produz o mapa da controvérsia (peca.controversia.md), sem o qual o md2docx não converte, e define o que entra, o que entra em uma frase e o que sai. A forma de escrever está no manual único da peticao-previdenciaria (ESTILO-MODELO.md)."
---

# Peça restrita ao fato controvertido

"As peças que fazemos devem se restringir apenas ao que argumentaremos como fato controvertido. Quem lê deve bater o olho e entender." (titular, 24/12/2026)

## A regra

A peça argumenta apenas o que está em disputa. Cada subseção de mérito resolve um ponto numerado do mapa, e a que não resolve sai. O que ninguém discute ocupa uma frase. A peça fica curta porque o objeto foi recortado, e não porque o raciocínio foi encurtado. O modo de escrever está em `peticao-previdenciaria/references/ESTILO-MODELO.md`.

## O mapa da controvérsia

O redator grava `peca.controversia.md` ao lado de `peca.md`, antes de redigir e depois da leitura conferida (etapa 0-C da `peticao-previdenciaria`), e o agente `auditor-independente` confere o mapa com os originais. O `md2docx.js` não converte a peça sem ele.

```
PEDIDO
[o que se pede e desde quando, em uma frase de até 30 palavras]

PONTOS CONTROVERTIDOS
1. [o ponto, em até 15 palavras]
   Disputa. [o que o INSS, o perito ou o juízo afirmou, e onde]
   Fato. [o que aconteceu e contraria essa afirmação]
   Prova. [o documento do processo que decide, com ID; no máximo dois; nunca a Parte B do dossiê]
   Conta. [parcelas e total, ou "não há"]
   Conclusão. [por que o fato preenche o requisito, com a norma que decide]

CONVENCIMENTO
[um bloco por ponto, na forma da skill convencimento-juridico; "Aplicação direta" no ponto que se resolve por conta ou por tese vinculante]

INCONTROVERSO
[uma linha por requisito ou fato não discutido]

DE OFÍCIO
[proteção obrigatória que a peça traz mesmo sem disputa, como o termo inicial na DER, ou "nenhuma"]

FICOU DE FORA
[documento, fato ou argumento lido e não usado, com a razão em poucas palavras]

ALERTA DE CATANDUVA
[apenas em peça endereçada a Catanduva: um alerta por assunto do caso, na forma da skill alerta-juizo-catanduva]
```

O bloco FICOU DE FORA dá segurança para retirar. O que está ali foi lido e avaliado, não precisa entrar na peça para provar que foi visto, e o titular decide se algo volta.

De preferência, até três pontos. O ponto que depende de outro se funde a ele.

## De onde sai a controvérsia

| Peça | Fonte do ponto controvertido |
|---|---|
| Petição inicial e mandado de segurança | Motivo do indeferimento, da cessação ou da omissão no processo administrativo, e o requisito que o INSS não reconheceu na análise (laudo SABI, análise de atividade especial, entrevista rural, avaliação social) |
| Réplica | Cada impugnação da contestação, com ID, e a tabela de controvertido e incontroverso da réplica |
| Recurso inominado, apelação e agravo | Fundamento da decisão que causou a sucumbência, capítulo por capítulo |
| Contrarrazões | Cada razão do recurso do INSS |
| Manifestação sobre laudo | Conclusão ou resposta a quesito contrária ao segurado, com a página do laudo pericial |
| Embargos de declaração | A omissão, a contradição ou a obscuridade, uma por ponto |
| Recurso ao CRPS | Motivo da decisão administrativa recorrida |
| Requerimento ao INSS | Requisito que o sistema ou a análise costuma exigir e o documento que o atende |

Na petição inicial ainda não há contestação, e o ponto controvertido é o que o INSS negou. Defesa não apresentada não se transforma em ponto.

## O teste do relance

Lidos apenas o primeiro parágrafo de mérito, os títulos e a primeira frase de cada seção, o leitor sabe **o que se pede, o que está em disputa e o que resolve a disputa**. Se não souber, reescreve-se a abertura ou a primeira frase da seção.

## Conferência

1. Cada subseção de mérito resolve um ponto do mapa, e cada ponto tem a sua subseção.
2. O incontroverso ocupa uma frase.
3. O teste do relance devolve pedido, disputa e solução.

O agente `revisor-cadeia-do-pedido` faz essa conferência na Fase 2-A e devolve o bloco ADERÊNCIA À CONTROVÉRSIA. Norma, precedente e acervo se pesquisam na forma do bloco "MCPs da casa" da `peticao-previdenciaria`.

## Três pilares

Esta skill responde pela demonstração do direito, porque liga cada ponto ao fato, à prova, à conta e à norma. Do mapa partem a `convencimento-juridico`, que escolhe o fundamento que abre, e a redação, que termina na `revisao-gramatical`.
