# Perfil do juízo de Catanduva pelo DJEN (corte de 26/12/2026)

Onda 226. O DJEN publica o inteiro teor das sentenças da 1ª Vara Federal e da 1ª Vara Gabinete JEF de Catanduva. A leitura de 12 meses por matéria amplia o corpus de 78 documentos do CRM para cerca de 2.000 sentenças lidas por matéria, com repetição entre matérias, e corrige quatro afirmações da versão anterior desta skill.

## Método

1. Ferramenta `buscar_comunicacoes_djen` do MCP `iurisprudencia`, tribunal TRF3, espécie sentença, 12 meses até 26/12/2026 (incapacidade, 6 meses).
2. Órgão: "1ª Vara Federal de Catanduva" para a Vara. Para o JEF, a cidade ("juizado especial federal de Catanduva") ou "1ª Vara Gabinete JEF de Catanduva", com o caractere ª digitado.
3. A API busca por frase exata. A matéria se separa pela frase do relatório do modelo ("se busca a concessão do benefício de auxílio", "não assinalou no requerimento").
4. O resultado vem lido do dispositivo por regra de texto. "Parcialmente procedente" inclui o reconhecimento de período sem concessão do benefício, e "não identificado" é o dispositivo que a regra não leu.
5. Limite da fonte: 3 consultas por minuto, `obter_processo_djen` incluído.
6. O teor traz nome de magistrado, advogado e, às vezes, de parte. Nada disso entra no repositório, que é público.

## Resultado por matéria

| Matéria | Órgão e período | Sentenças | Procedente | Parcial | Improcedente | Extinta |
|---|---|---|---|---|---|---|
| Tempo especial | Vara, 12 meses | 196 | 7 | 115 | 31 | 18 |
| Tempo especial | JEF, 12 meses | 236 | 13 | 86 | 47 | 11 |
| Incapacidade | Vara e JEF, 6 meses | 425 | 23 | 35 | **322 (76%)** | 23 |
| Auxílio-acidente | JEF, modelo de concessão, 12 meses | 49 | 12 | 4 | 30 | 3 |
| BPC | JEF, 12 meses | 461 | 77 | 28 | 332 | 9 |
| Pensão por morte e reclusão | JEF, 12 meses | 179 | 28 | 15 | 52 | 12 |
| Aposentadoria por idade | JEF, 12 meses | 245 | 40 | 47 | 82 | 42 |

Na pensão, 68 dispositivos não foram lidos pela regra; no tempo especial do JEF, 73. A taxa dessas linhas se lê sobre os identificados.

## O que decide cada matéria

**Tempo especial, Vara.** A prova é o PPP da empregadora. Laudo de terceiro e laudo particular sem a participação da empresa são recusados, e o documento sem relação direta com o autor é desconsiderado. Perícia apenas em caso excepcional, afastada no saneador. A Vara enquadra por categoria profissional até 28/04/1995, converte pelo fator 1,40, confere o CA do EPI anotado no PPP e reafirma a DER quando o tempo se completa no curso do processo. Ainda cita a Súmula 32 da TNU, cancelada.

**Tempo especial, JEF.** Mesma lógica de prova, com a Súmula 62 da TNU para o contribuinte individual.

**Incapacidade.** O laudo decide. A improcedência transcreve o laudo e o qualifica como "categórico" e "muito bem fundamentado", e a perícia "equidistante dos interesses das partes" prevalece sobre o atestado do assistente.

**Auxílio-acidente.** A procedência exige que o perito reconheça redução parcial e permanente da capacidade para a atividade habitual da época do acidente, e não apenas a alteração anatômica. Os esclarecimentos complementares sobre a repercussão na função foram decisivos. A DIB vai ao dia seguinte à cessação do auxílio por incapacidade temporária (Tema 862/STJ), mesmo quando o perito fixa a consolidação depois, se os registros médicos mostram a continuidade da sequela. A avaliação administrativa que reconheceu a sequela, mas a negou por falta de enquadramento no Anexo III, serviu de prova a favor. Em dezembro de 2026 há série de improcedências-modelo em acidente de trânsito com laudo sem sequela.

**BPC.** A maioria é improcedente pelo impedimento de longo prazo ou pela renda. A procedência vem com tutela concedida na própria sentença. Embargos acolhidos com efeitos infringentes anularam a improcedência proferida sem avaliação social, porque o perito médico preencheu a CIF sozinho e não graduou o impedimento (Tema 385/TNU) [NÃO CONFIRMADO]. Houve extinção pelo art. 51, V, da Lei 9.099/95 por descumprimento de determinação.

**Pensão por morte.** O ponto recorrente é a duração da cota, contada do óbito. Embargos do INSS foram acolhidos nesse ponto.

**Aposentadoria por idade.** A CTPS sem defeito formal prevalece sem o CNIS (Súmula 75/TNU), e a anotação com data anterior à emissão da carteira se confirma por prova oral. O período de boia-fria sem início de prova material contemporâneo é extinto sem mérito pelo art. 485, IV, e pelo Tema 629/STJ, e não julgado improcedente. O juízo concede a idade urbana pelo caput do art. 48 quando o requisito etário se completa no curso do processo e a idade rural falha pela ausência de atividade no período imediatamente anterior. Há procedência em idade híbrida e tutela em idade rural. Outras extinções: período não requerido ao INSS (art. 485, VI) e Tema 1124/STJ.

## Extinção pelo formulário do Meu INSS

No JEF, 30 sentenças em 12 meses extinguem o capítulo de tempo especial ou rural pelo art. 485, VI, quando o requerente "não assinalou no requerimento que possui tempo especial e/ou rural". O fundamento é o Tema 350/STF e o enunciado do Boletim Periódico nº 03 da Comissão Permanente de Jurisprudência dos JEFs, TRs e TRU da 3ª Região, pelo qual "é dever do requerente assinalar os campos 'rural e/ou especial', na plataforma 'MEU INSS'... sob pena de extinção do processo judicial sem resolução do mérito" [NÃO CONFIRMADO]. A sentença explica que a triagem automatizada envia o requerimento sem a marcação a um setor que não analisa os documentos. A Vara aplicou a mesma extinção em 3 sentenças entre setembro e dezembro de 2026.

## Consequência para o escritório

1. Todo requerimento de aposentadoria assinala no Meu INSS o tempo especial e o rural, com o print juntado à inicial.
2. A inicial de tempo especial leva o PPP de cada período e o CA do EPI conferido antes do protocolo.
3. A manifestação sobre laudo em auxílio-acidente pede esclarecimento sobre a repercussão na atividade habitual da época do acidente.
4. A inicial de BPC pede avaliação social; a sentença sem ela se ataca por embargos com efeitos infringentes.
5. O boia-fria sem documento contemporâneo não se ajuíza; a extinção preserva a repropositura com prova nova.
