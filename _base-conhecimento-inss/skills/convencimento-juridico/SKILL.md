---
name: convencimento-juridico
description: "Estratégia de convencimento do julgador, definida antes da redação. Identifica quem decide, onde está a dúvida que impede o acolhimento, de qual premissa aceita se parte, que regra o pedido cria, qual a melhor razão para negar e qual fundamento abre a peça. Use SEMPRE, depois da leitura da prova e antes de redigir petição inicial, réplica, recurso, contrarrazões, mandado de segurança, manifestação sobre laudo, memorial, recurso ao CRPS ou requerimento com ponto controvertido, e quando o titular falar em convencimento, convencer o juiz, persuasão, argumentação, estratégia argumentativa, qual tese abre, argumento mais forte, por que o juiz negaria ou como vencer a resistência do julgador. Grava o bloco CONVENCIMENTO no mapa peca.controversia.md, sem o qual o md2docx não converte. Não contém regra de redação, que está no ESTILO-MODELO.md."
---

# Convencimento jurídico

"É necessário em nossos textos. É o que almejamos." (titular, 26/12/2026)

O julgador acolhe o pedido quando aceita o último passo do raciocínio. Esta skill identifica **qual é esse passo** e escolhe o fundamento e a prova que o tornam aceitável. O resultado é uma decisão de estratégia, registrada no mapa. O convencimento é um dos três pilares da peça, com a demonstração do direito e o português correto, e não supre a falta de nenhum deles. O modo de escrever pertence ao `peticao-previdenciaria/references/ESTILO-MODELO.md`, que prevalece.

## Quando se aplica

Aplica-se entre a leitura da prova (Fase 0-C da `peticao-previdenciaria`) e a redação. Os seis passos se fazem para cada ponto controvertido do mapa.

O ponto que se resolve por conta ou por tese vinculante de aplicação direta recebe uma linha, "Aplicação direta. [norma ou tese; prova; conta]", e dispensa os passos. O mesmo vale para petição comum sem ponto controvertido.

## Os seis passos

**1. Quem decide.** Qual órgão decidirá o ponto, o que o vincula e o que ele não pode reexaminar?
Leem-se de três a cinco decisões recentes do mesmo órgão sobre o mesmo requisito e anota-se a prova que decidiu ou que faltou. Em Catanduva, a fonte é a `base-juizo-catanduva`. Nos demais juízos, são as decisões guardadas no CRM. Nos colegiados, são os MCPs `trf3` (`buscar_acordaos_trf3`, `perfil_orgao_trf3`) e `iurisprudencia`. Sem decisão localizada, escreve-se "não apurado", e o passo 3 parte da norma.

**2. Onde está a dúvida.** Se o julgador aceitasse todos os nossos fatos, ele ainda negaria?
- **Não negaria.** A dúvida é de **prova**. Procura-se o documento que falta, e outro argumento jurídico não resolve.
- **Negaria, porque o fato não preencheria o requisito.** A dúvida é de **qualificação**. Falta a ligação entre o fato e o requisito, e mais prova do fato já aceito não resolve.
- **Negaria, porque entende a norma de outro modo.** A dúvida é de **sentido da norma**. Justifica-se a leitura.

Havendo decisão, laudo ou indeferimento, a razão de negar se reescreve em regra, fato e conclusão. A regra que ficou implícita se escreve por inteiro, porque em geral é nela que está o erro. Pergunta-se então qual norma cria essa exigência.

**3. De onde partir.** Qual a afirmação mais próxima da nossa conclusão que este julgador já aceita?
A ordem de preferência é tese vinculante, decisão do próprio órgão, laudo do juízo e reconhecimento do INSS. O reconhecimento pelo INSS não equivale a aceitação pelo juiz, e um acórdão isolado não prova entendimento dominante. Da partida à conclusão, conta-se o que ainda precisa ser aceito. A demonstração da peça se concentra nesse passo.

**4. Que regra o pedido cria.** Que regra o julgador adotaria para todos os casos iguais a este?
Escreve-se a regra em uma frase, com o fato provado, o requisito e a norma que já prevê o benefício. Se ela alcançar quem não provou o requisito, está larga demais, e se estreita com um fato provado do caso. Em norma aberta, registra-se o que o requisito pretende verificar e qual prova o demonstra. No recurso, a regra da decisão passa pelo mesmo teste, e a que esvazia um dispositivo legal está errada. Equidade, dignidade e consequência social não substituem a norma.

**5. Por que ele negaria.** Qual a melhor razão para negar com o que está nos autos, e qual documento a sustenta?
Registra-se uma razão por ponto, incluído o documento desfavorável, que sempre se informa ao titular. O remédio é juntar prova, estreitar a regra, ajustar o pedido ou trocar o fundamento. **Este passo não vai à peça.** A peça responde apenas à razão que já consta dos autos. Quanto às demais, traz o fato e a prova que as resolvem, sem nomeá-las.

**6. Qual fundamento abre.** Qual fundamento resolve sozinho e exige do julgador menos passos ainda não aceitos?
Comparam-se no máximo três. Entre dois equivalentes, abre o que já tem prova nos autos e, depois, o mais resistente à reforma. Fundamento autônomo da decisão recorrida é sempre enfrentado, ainda que não abra a peça.

## O registro

O bloco entra no `peca.controversia.md`, depois dos PONTOS CONTROVERTIDOS, com uma frase por linha.

```
CONVENCIMENTO
1. Julgador. [órgão; o que o vincula; prova que costuma decidir; fonte, ou "não apurado"]
   Dúvida. [prova, qualificação ou sentido da norma]. [premissa a vencer]
   Partida. [premissa já aceita; fonte]. Falta aceitar. [o passo]
   Regra. [até 40 palavras]
   Resistência (interna). [razão; documento]. Remédio. [providência ou pendência]
   Abre. [fundamento; por que basta]. Preterido. [fundamento; motivo, ou "nenhum"]
   Mudou. [o que o plano alterou na tese, na prova ou no pedido, ou "nada"]
```

**Exemplo.** Auxílio por incapacidade temporária negado a carregador, com laudo que reconhece lesão no ombro e "limitação leve para esforço".

```
CONVENCIMENTO
1. Julgador. JEF; não apurado quanto a decisões do juízo sobre carregador
   Dúvida. Qualificação. Limitação leve seria compatível com o trabalho
   Partida. O perito já reconheceu a lesão e a restrição de esforço. Falta aceitar. A restrição impede a tarefa de carregar peso
   Regra. Há incapacidade para a atividade habitual quando o laudo restringe o esforço que a profissão exige durante a jornada e o documento da empresa descreve essa exigência
   Resistência (interna). O laudo não examinou a função, e nada nos autos a descreve. Remédio. Juntar a descrição das tarefas e formular quesito sobre o peso transportado
   Abre. Incompatibilidade entre a restrição do laudo e a tarefa habitual; parte do que o perito aceitou. Preterido. Gravidade da doença; ninguém a nega
   Mudou. A prova. Saem os três relatórios sobre a doença e entra a descrição das tarefas
```

Outros cinco casos, com a decisão de estratégia antes e depois, estão em `references/EXEMPLOS.md`. Leia o que tratar do mesmo tipo de dúvida.

## Do plano à peça

| No plano | Na peça |
|---|---|
| Abre | Fundamento da primeira subseção de mérito, que recebe o espaço |
| Partida | Fato inicial da subseção, em uma frase, com a fonte |
| Falta aceitar | Onde fica a demonstração, com a prova que decide |
| Regra | O requisito legal, em uma frase com a norma, e a ligação entre ele e o fato do caso |
| Remédio | Documento, quesito ou pedido, sem explicar por que veio |
| Julgador, Dúvida, Resistência, Preterido e Mudou | Não aparecem |

## Limites

1. **Afirmação sobre o julgador tem fonte ou vale "não apurado".** Não se presume ideologia, preferência nem motivo oculto.
2. **O perfil do órgão muda a ordem e a prova, e não elimina tese.** Tese independente se retira apenas por falta de prova ou de norma, com aviso ao titular. Entendimento do órgão contrário a tese vinculante é fundamento de recurso.
3. **Fato, número e documento não se alteram nem se omitem do titular** (arts. 5º, 77, I, e 80, II, do CPC).
4. **Emoção, metáfora, programação neurolinguística e adjetivo de intensidade não são meio de convencimento** neste escritório. A razão está em `references/FONTES.md`.
5. **Não se promete resultado.** A skill melhora a escolha, e a decisão é do julgador.

## Conferência

1. Trocado o nome da parte, a Regra ainda serviria a qualquer caso? Então falta o fato que o distingue.
2. O fundamento que abre ataca a Dúvida registrada? Se a dúvida é de prova e a peça oferece argumento, ou o contrário, o plano volta ao passo 2.
3. A linha Mudou traz "nada"? O plano confirmou a primeira ideia, e a redação segue sem acréscimo.
4. A prova que mede o efeito (queda da produção, perda de renda, melhora ou piora) se liga à causa por data ou documento? Se não se liga, isso é pendência do Remédio.
5. Alguma pendência do Remédio impede o protocolo? Ela se informa ao titular antes da redação.

O agente `revisor-cadeia-do-pedido` confere se a peça seguiu o plano, e o `julgador-opositor` informa a resistência que o plano não previu.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` nos passos 1, 3 e 4. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas e a forma de uso estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Caso travado (Onda 227).** O caso travado, com o TRF3 e a TNU contrários, divididos ou omissos, exige a pesquisa no TRF4 (`buscar_acordaos_trf4`, bases `tribunal` e `jef`), com o acórdão citado como persuasivo de outra Região e, quando couber, como paradigma de divergência; regra em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.

## Três pilares

Esta skill responde pelo convencimento. Ela parte do ponto já demonstrado no mapa da `peca-fato-controvertido` e entrega o plano à `peticao-previdenciaria`. A língua se confere depois, pela `revisao-gramatical`.
