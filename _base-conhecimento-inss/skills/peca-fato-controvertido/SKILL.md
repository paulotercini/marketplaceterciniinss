---
name: peca-fato-controvertido
description: "Regra OBRIGATÓRIA de toda peça do escritório, que restringe a argumentação ao fato controvertido para que o julgador leia de relance e entenda o pedido. Use SEMPRE, antes de redigir e na revisão, em petição inicial, réplica, recurso inominado, apelação, contrarrazões, embargos de declaração, manifestação sobre laudo, mandado de segurança, recurso ao CRPS, requerimento ao INSS e petição comum, e sempre que o titular pedir peça curta, direta, enxuta, objetiva, sem divagação, de bater o olho e entender, ou restrita ao ponto controvertido. Produz o mapa da controvérsia (peca.controversia.md), sem o qual o md2docx não converte, e define o que entra, o que entra em uma frase e o que sai. Complementa a peticao-previdenciaria, a regra primordial da prova e o teste da função argumentativa, sem substituí-los."
---

# Peça restrita ao fato controvertido

Fixada pelo titular em 24/12/2026 (Onda 205). "As peças que fazemos devem se restringir apenas ao que argumentaremos como fato controvertido. Quem lê deve bater o olho e entender. Obrigatoriamente devemos evitar divagações que impedem a leitura clara do que queremos."

## 1. A regra

A peça argumenta **apenas o ponto controvertido**. Cada seção de mérito existe porque resolve um ponto numerado no mapa da controvérsia, e a seção sem ponto sai. O que não está em disputa entra como premissa, em uma frase com o documento, e não se desenvolve.

A peça curta resulta do recorte do objeto, e não do corte de páginas. Por isso a regra convive com as preferências do titular (itens 2.4 e 2.5) e com a Onda 181: fato, prova e raciocínio **do ponto controvertido** nunca se cortam, e o que sai é o que nada tem a ver com a disputa.

## 2. Antes da primeira linha, o mapa da controvérsia

O redator grava `peca.controversia.md` ao lado de `peca.md`, antes de redigir. O `md2docx.js` não converte a peça sem esse arquivo e sem o bloco ADERÊNCIA À CONTROVÉRSIA no `peca.cadeia.md`.

```
PEDIDO
[o que se pede e desde quando, em uma frase de até 30 palavras]

PONTOS CONTROVERTIDOS
1. [o ponto, em até 15 palavras]. Origem, [ato do INSS ou do juízo, com ID, folha ou data]. Prova, [documento, emitente, data, ID]. Norma, [dispositivo].
2. ...

INCONTROVERSO
[requisito ou fato não impugnado, com o documento ou o reconhecimento do INSS, uma linha cada]

DE OFÍCIO
[matéria de ordem pública e proteção obrigatória que a peça traz mesmo sem disputa, uma linha cada, ou "nenhuma"]
```

Até três pontos controvertidos, de preferência. Mais de três exige, em uma frase no mapa, a razão pela qual cada um é autônomo, porque ponto que depende de outro se funde a ele.

## 3. De onde sai a controvérsia, por tipo de peça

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

Na petição inicial ainda não há contestação, e o ponto controvertido é o que o INSS negou. Defesa que o INSS ainda não apresentou não se transforma em ponto (Ondas 195 e 199).

## 4. O que entra, o que entra em uma frase e o que sai

**Entra e se desenvolve.** O fato do ponto controvertido, cada prova que o demonstra no padrão da `REGRA-PRIMORDIAL-PROVA.md`, a norma aplicada ao fato e a refutação do fundamento do INSS ou da decisão que está nos autos, em parágrafo próprio (art. 489, § 1º, IV, do CPC).

**Entra em uma frase, com o documento.** Requisito incontroverso (carência, qualidade de segurado, idade, tempo reconhecido), fato que o INSS reconheceu, matéria de ordem pública, a proteção dos efeitos financeiros do Tema 1124/STJ e a declaração de inexistência de ação com o mesmo objeto. A frase serve de premissa ao ponto controvertido e não recebe transcrição de lei.

**Sai.** Histórico do instituto e da legislação, princípio constitucional sem ligação com o ponto, doutrina, jurisprudência sobre requisito não disputado, narração cronológica de fato que não prova o ponto, descrição de documento que não decide, tabela de dados que não decidem, segunda e terceira explicação do mesmo ponto, e qualquer parágrafo que o leitor possa pular sem perder o pedido.

## 5. O teste do relance

Lidos apenas o primeiro parágrafo de mérito, os títulos das seções e a primeira frase de cada seção, o leitor tem de saber três coisas: **o que se pede, qual é o ponto em disputa e qual documento o resolve**. Se não souber, a abertura ou a primeira frase da seção é reescrita, e o dado decisivo sobe para ela (preferências 1.8 e 2.3).

O número de seções de mérito acompanha o número de pontos controvertidos. Peça com um único ponto, como a incapacidade negada pela perícia do INSS, tem uma seção de fato decisivo e uma de direito, e fica, em regra, abaixo da extensão de referência.

## 6. O que nunca se corta

Fato e prova do ponto controvertido, o cálculo que sustenta o pedido, o requisito do benefício (ao menos em uma frase), o argumento contrário presente nos autos e a sua refutação, os pedidos completos, o pedido subsidiário cabível e as transições entre frases. Na dúvida sobre se um trecho pertence à controvérsia, ele fica e o mapa registra a dúvida.

## 7. Onde a regra é conferida

1. **Redação.** Fase 0-C da `peticao-previdenciaria`, o mapa da controvérsia antes da Fase 1.
2. **Fase 2-A.** O agente `revisor-cadeia-do-pedido` lê o mapa e devolve o bloco ADERÊNCIA À CONTROVÉRSIA, com cada seção ou parágrafo de mérito que não corresponde a ponto numerado e a indicação de retirada ou de redução a uma frase.
3. **Revisão.** A Camada 6 da `base-revisao-peticao-aprofundada` trata seção de mérito sem ponto controvertido como achado IMPORTANTE de exclusão e requisito incontroverso desenvolvido em mais de uma frase como achado MENOR de redução.

## 8. MCPs da casa

O mapa não dispensa a pesquisa. Antes de fixar os pontos, o redator lê no MCP `acervo` (`buscar_tese_acervo`) como o escritório já delimitou a mesma controvérsia, e a norma de cada ponto se confere no MCP `normas`, na forma do bloco "MCPs da casa" da `peticao-previdenciaria`. O trecho do acervo é ponto de partida, nunca texto reaproveitado.

## 9. Conferência antes de entregar

1. Existe `peca.controversia.md` com PEDIDO, PONTOS CONTROVERTIDOS, INCONTROVERSO e DE OFÍCIO?
2. Cada seção de mérito resolve um ponto numerado do mapa?
3. Cada requisito incontroverso ocupa uma frase, com o documento?
4. O teste do relance devolve o pedido, o ponto e o documento?
5. Nenhum fato ou prova do ponto controvertido saiu?
