# Tabela do caso: posição de cada instância sobre o tempo especial

Regra do titular de 28/12/2026. Em todo caso com período especial, a resposta traz uma tabela com a posição do INSS, do CRPS, de Catanduva, das Turmas Recursais, da TNU, STJ e STF e do TRF3 sobre cada período e agente daquele caso. A tabela sai da matriz `MATRIZ-ACEITACAO-AGENTES.json`, e não da memória do modelo.

## Quando entregar

A tabela acompanha a auditoria de PPP, a triagem, o parecer, o planejamento, a escolha da via, a análise de decisão, a decisão de recorrer e a pesquisa de jurisprudência sobre tempo especial. Ela também responde à pergunta sem cliente, como "ruído de 85 dB em 2005, quem aceita?". Entregue-a uma vez por caso e refaça-a quando mudar o período, o agente ou a prova.

A tabela é interna. Ela não entra na peça, no requerimento ao INSS nem na mensagem ao cliente, porque expõe os pontos contrários. Com cliente identificado, ela integra o texto gravado no CRM por `registrar_analise`.

## Como montar

1. Separe os períodos do PPP por agente e forma de prova. Divida o período nas datas em que a regra muda, conforme a coluna "Período" da matriz.
2. Localize as linhas de cada período:
   `python3 scripts/tabela_caso.py buscar "ruído" 01/03/1998 30/11/2010`
   O termo é uma palavra ou parte dela ("hidrocarb", "biológ", "vigi", "EPI", "PPP"). Repita a busca com sinônimo quando nada vier.
3. Escolha a linha que descreve o fato do PPP. O nível, a técnica e a norma citada decidem entre linhas próximas. Na dúvida entre duas linhas, mostre as duas em colunas separadas.
4. Confira os obstáculos que valem para qualquer agente: EPI (EP-01 a EP-03, RU-12, BI-05 e BI-06), PPP sem LTCAT ou sem responsável (PR-01 e PR-02), laudo extemporâneo (PR-03), PPP levado apenas a juízo (PR-06) e formulário do Meu INSS sem o campo especial (PR-07). O obstáculo presente no caso ganha coluna própria.
5. Gere a tabela, com um argumento por coluna, no formato "período; agente; linha":
   `python3 scripts/tabela_caso.py tabela "06/03/1997 a 18/11/2003; ruído de 88 dB; RU-03" "01/01/2004 a 30/11/2010; ruído de 88 dB, dosimetria; RU-07"`
   O programa recusa a linha que não cobre o período inteiro. O ponto ausente da matriz entra com "-" no lugar da linha e se pesquisa antes da entrega.

Os comandos partem da pasta da skill `auditoria-ppp`. Sem terminal, leia `MATRIZ-ACEITACAO-AGENTES.md` pela busca do agente e monte a mesma tabela à mão.

## Como entregar

A primeira frase diz onde o caso tem melhor posição. Depois vem a tabela, com uma linha por instância e uma coluna por período. Acima de quatro períodos, divida em mais de uma tabela.

Depois da tabela entram até três frases, nesta ordem:

1. O motivo de cada célula "Diverge" ou "Condicional" que decide o caso, com a posição de cada turma. O motivo vem do apoio que o programa imprime, e o apoio não se reproduz.
2. A via recomendada. Na Vara, vale o TRF3. No JEF, valem as Turmas Recursais e a TNU. Catanduva é parâmetro de primeira instância, e não decide a tese.
3. A providência de prova, a começar pela retificação do PPP ou pelo LTCAT.

Exemplo de tabela, com caso fictício:

| Instância | 06/03/1997 a 18/11/2003, ruído de 88 dB | 01/01/2004 a 30/11/2010, ruído de 88 dB, dosimetria sem norma |
|---|---|---|
| INSS | Nega | Nega |
| CRPS | Nega | Nega |
| Catanduva (Vara e JEF) | Nega | Nega |
| Turmas Recursais | Nega | Nega |
| TNU, STJ e STF | Nega | Nega |
| TRF3 | Nega | **Aceita** |

## Atualidade e confirmação

A matriz registra a pesquisa da data que o programa informa. Antes de recomendar a via, confira na célula que decide o caso se há julgado mais novo, pelo `trf3` e pelo `iurisprudencia` (DJEN, CRPS e TNU). "Não localizado" e "Não pesquisado" não significam negativa.

A posição da matriz orienta a estratégia e não substitui a conferência do precedente. O que for citado em peça segue a regra de `base-legislacao-fontes-primarias`.

Quando a pesquisa do caso trouxer posição nova, contrária à matriz ou ausente dela, use a posição nova na tabela, avise o titular em uma frase e indique a linha a corrigir. A correção se faz no JSON, seguida de `python3 scripts/gerar_matriz.py`, sem dado de cliente, de terceiro ou de empresa.
