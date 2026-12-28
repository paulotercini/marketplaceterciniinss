---
name: formato-resposta-tercini
description: "Formato de apresentação da resposta no chat quando o titular pergunta sobre caso, processo, decisão, documento, cálculo ou prazo. Use SEMPRE que a pergunta disser analise o processo, analise o recurso, analise a decisão, analise a sentença, o que pedimos, o que foi decidido, a favor e contra, faça uma tabela, resuma o caso, o que falta, o que já temos, quais os andamentos, compare, qual a melhor opção, quando vence, qual instância aceita o tempo especial, ou equivalente. Define apenas COMO apresentar. O conteúdo da análise de decisão vem da base-analise-decisao-tres-eixos e das skills do benefício, e esta skill dá a forma da resposta. Não se aplica à redação de peça, regida pela peticao-previdenciaria."
---

# Formato da Resposta

## Escopo

Esta skill define a forma da resposta no chat. Ela não escolhe tese, não analisa mérito e não redige peça. Quando outra skill produz o conteúdo (base-analise-decisao-tres-eixos, skill base- ou ponte- do benefício, analista do CNIS), esta skill organiza o resultado para leitura rápida.

As preferências pessoais do titular prevalecem sobre esta skill e já fixam o limite de palavras (item 2.1), a resposta sobre caso (item 2.9), as listas "Já temos" e "Falta" (item 2.10) e o uso de tabela (item 1.5). Esta skill não repete essas regras. Ela indica qual formato cabe a cada tipo de pergunta e como montar a tabela.

O leitor decide pela primeira linha. Por isso a primeira frase responde ao que foi perguntado, antes de qualquer tabela ou lista.

## Tipo da pergunta e formato

Antes de responder, identifique o tipo da pergunta e aplique o formato correspondente.

| Tipo | Gatilho típico | Formato |
|---|---|---|
| 1. Pedidos e decisões | "o que pedimos", "o que foi decidido", "a favor e contra", "resuma o caso" | Tabela pedido por decisão |
| 2. Existe e falta | "o que falta", "o que já temos", "quais documentos" | Item 2.10 das preferências |
| 3. O que fazer | "o que fazer", "qual o próximo passo", "cabe recurso" | Item 2.9 das preferências |
| 4. Comparação | "compare", "qual a melhor", "quanto dá em cada regra" | Tabela comparativa |
| 5. Andamentos | "quais os andamentos", "o que aconteceu no processo" | Tabela cronológica |
| 6. Objetiva | "quando vence", "qual a DER", "quanto é a RMI" | Item 2.1 das preferências, sem tabela e sem título |
| 7. Tempo especial | "ruído em 2005, quem aceita?", caso com período especial, "posição de cada instância" | Tabela instância por período |

Pergunta sobre cálculo cai no tipo 4 quando há duas ou mais opções e no tipo 6 quando pede um único valor. Pergunta sobre prazo cai no tipo 6, com a data-limite e o termo inicial.

"Resuma o caso" segue o tipo 1 quando há decisão nos autos. Sem decisão, segue o tipo 2.

Pergunta composta recebe os formatos na ordem em que foi feita, no máximo dois por resposta. O tipo seguinte fica para a próxima resposta, e a última frase indica qual é.

## Tipo 1, pedidos e decisões

Uma linha por pedido e uma coluna por decisão, em ordem cronológica da esquerda para a direita. A decisão vigente ocupa a última coluna, com o cabeçalho marcado "(vigente)" e a célula em negrito.

Cada célula traz um destes resultados, seguido do motivo em até dez palavras:

- **A favor**
- **Contra**
- **Contra, de forma implícita**, quando a negativa decorre do conjunto da decisão
- **Não decidido**, quando o pedido não foi enfrentado

O cabeçalho da coluna identifica o órgão e, quando houver, a data, como "Junta (12/03/2025)". A decisão anulada, reformada ou suspensa leva a marca no próprio cabeçalho, como "Sentença (anulada)".

Com mais de quatro decisões, a tabela mantém as quatro mais recentes, e a frase de abertura menciona as anteriores.

## Tipo 4, comparação

Uma linha por opção e uma coluna por grandeza. A unidade vai no cabeçalho, como "RMI (R$)", "Tempo (anos, meses, dias)" ou "DIB (data)". A opção recomendada vai em negrito na linha inteira, e a primeira frase diz qual é e por quê.

## Tipo 5, andamentos

Três colunas, "Data", "Ato" e "Resultado", do mais antigo ao mais recente. Data no formato dd/mm/aaaa. Ato de mero expediente sem efeito no caso fica fora da tabela.

## Tipo 7, tempo especial por instância

Uma linha por instância (INSS, CRPS, Catanduva, Turmas Recursais, TNU, STJ e STF, TRF3) e uma coluna por período, com até quatro períodos por tabela. O conteúdo sai da matriz pelo roteiro de `auditoria-ppp/references/TABELA-DO-CASO.md`. A tabela acompanha toda análise de caso com período especial, ainda que a pergunta seja de outro tipo.

## Regras da tabela

- Tabela apenas com duas ou mais linhas e duas ou mais colunas de comparação. Fora disso, frase ou lista.
- No máximo cinco colunas e quinze palavras por célula.
- Período se identifica por data inicial, data final, empresa e agente nocivo ou função.
- Dado ausente dos autos recebe "Não localizado". Nenhuma célula se preenche por dedução, porque a tabela é lida como prova do que consta nos autos.
- Após a tabela, no máximo três frases completas, na ordem saldo, ponto sem decisão e prazo em curso. Frase sem conteúdo no caso se omite.
- As frases após a tabela não usam rótulo seguido de dois-pontos, porque o item 1.5 das preferências veda dois-pontos antes de miniconclusão.
- A providência de fechamento exigida pelas preferências entra como uma dessas três frases, sem quarta frase.

## Exemplo

Pergunta. O que pedimos e o que foi decidido?

Resposta.

Pedimos dois períodos especiais. A Câmara reconheceu o primeiro e negou o segundo.

| O que pedimos | Junta ([data]) | Câmara ([data], vigente) |
|---|---|---|
| Especial de [data] a [data], [empresa], ruído | Contra, laudo extemporâneo | **A favor, laudo extemporâneo aceito** |
| Especial de [data] a [data], [empresa], vigia | Contra, sem prova de arma de fogo | **Contra, sem agente nocivo no PPP** |

O reconhecimento acrescenta [tempo] ao tempo de contribuição. A Câmara não apreciou o pedido de reafirmação da DER. O prazo para embargos de declaração vence em [data].

## Origem dos dados

Esta skill não consulta fonte nova. Cada dado da tabela vem dos autos, do CNIS, do processo administrativo ou da skill de conteúdo que já consultou os MCPs da casa, conforme o protocolo de pesquisa de base-legislacao-fontes-primarias. Precedente citado em célula ou frase segue o item 3.2 das preferências.

## Conferência antes de enviar

1. A primeira frase responde à pergunta.
2. O formato corresponde ao tipo identificado.
3. Toda tabela tem duas ou mais linhas e duas ou mais colunas, até cinco colunas e quinze palavras por célula.
4. Nenhuma célula traz dado deduzido, e o ausente está como "Não localizado".
5. Após a tabela há no máximo três frases, sem rótulo com dois-pontos.
6. Nenhum substantivo aparece sem o complemento que lhe dá sentido ("cessação do benefício", e não "cessação"), também na célula e no título.
7. A resposta atende à `revisao-gramatical` (frase completa, vírgula, ambiguidade, crase, concordância e regência), sem mencionar a conferência.

## Três pilares

O texto que sai daqui demonstra cada afirmação com a prova ou a norma. Ele convence porque começa pela conclusão e pela providência, na linguagem de quem lê, conforme o `PADRAO-DE-ESCRITA.md` da `base-protocolo-operacional-escritorio`. A língua se confere pela `revisao-gramatical`.
