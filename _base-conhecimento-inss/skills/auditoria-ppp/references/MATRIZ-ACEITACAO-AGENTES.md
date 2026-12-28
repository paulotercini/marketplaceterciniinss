# Matriz de aceitação dos agentes nocivos por instância

Pesquisa de 28/12/2026. Mostra, por agente, período e forma de prova, se cada instância **aceita** ou **nega** o tempo especial. Fonte única: `MATRIZ-ACEITACAO-AGENTES.json` (o CSV e esta página saem dele por `scripts/gerar_matriz.py`). O CRM lê o JSON ou o CSV.

**Leitura das células.** Aceita: reconhece. Nega: não reconhece. Diverge: norma e prática, ou órgãos da mesma instância, em sentidos opostos. Condicional: depende de LTCAT, perícia ou impugnação. Não localizado: pesquisado nas bases disponíveis, sem decisão sobre o ponto. Não pesquisado: a base da instância não foi consultada (TRF3 fora do ar, DJEN pendente). Nenhum dos dois significa negativa.

**Peso das instâncias.** O juízo de Catanduva é parâmetro, não verdade absoluta; o que vale é o entendimento do TRF3 (Vara) e das Turmas Recursais (JEF). O INSS decide pela IN 128/2022 e o CRPS pelos enunciados do Conselho Pleno.

**Limites da pesquisa.**
1. A busca ao vivo no TRF3 (tribunal e Turmas Recursais) falhou em 27 e 28/12/2026 (HTTP 520). As colunas TRF3 e Turmas Recursais vêm da amostra de 26/12/2026 (`/mnt/project-files/catanduva-djen/notas-trf3-recursais.md`) e estão [NÃO CONFIRMADO] até nova busca.
2. Item localizado em um MCP só (IN 128 pelo `norma_inss`, enunciado do CRPS, tema da TNU, do STJ ou do STF) exige a fonte oficial antes de citar em peça. A coluna "confirmação" diz o grau de cada linha.
3. A coluna Catanduva vem das sentenças do DJEN (12 meses) e do Livro do Juízo; sentença isolada e contraditória não conta.

**Exemplo do titular (RU-07).** Ruído de 85 dB em 2005 com "dosimetria": nega no INSS, no CRPS, em Catanduva, nas Turmas Recursais e na TNU (Tema 317, rejulgado, trânsito em 11/02/2026); aceita apenas no TRF3, por amostra. Atenção: 85,0 dB exatos não superam o limite (RU-09).



## Ruído

| Id | Agente e característica | Período | INSS | CRPS | Catanduva (Vara e JEF) | Turmas Recursais SP | TRF3 | TNU, STJ e STF |
|---|---|---|---|---|---|---|---|---|
| RU-01 | Ruído acima de 80 dB(A) (Qualquer técnica, com laudo técnico) | até 05/03/1997 | Aceita | Aceita | Aceita | Aceita | Aceita | Aceita |
| RU-02 | Ruído acima de 90 dB(A) (Qualquer técnica) | 06/03/1997 a 18/11/2003 | Aceita | Aceita | Aceita | Aceita | Aceita | Aceita |
| RU-03 | Ruído entre 85 e 90 dB(A) (Qualquer técnica) | 06/03/1997 a 18/11/2003 | **Nega** | **Nega** | **Nega** | **Nega** | **Nega** | **Nega** |
| RU-04 | Ruído acima de 85 dB(A) por dosímetro, decibelímetro ou medição pontual (Sem menção à NHO-01 ou à NR-15) | 19/11/2003 a 31/12/2003 | Aceita | Aceita | **Nega** | **Nega** | Aceita | **Nega** |
| RU-05 | Ruído acima de 85 dB(A) com NEN ou dose pela NHO-01 (PPP cita a NHO-01) | desde 01/01/2004 | Aceita | Aceita | Aceita | Aceita | Aceita | Aceita |
| RU-06 | Ruído acima de 85 dB(A) com menção à NR-15, Anexo 1, sem NHO-01 (PPP cita a NR-15) | desde 01/01/2004 | Diverge | Diverge | Aceita | Aceita | Aceita | Aceita |
| RU-07 | Ruído acima de 85 dB(A) por 'dosimetria', 'dosímetro' ou 'dose' sem citar norma (Exemplo do titular) | desde 01/01/2004 | **Nega** | **Nega** | **Nega** | **Nega** | Aceita | **Nega** |
| RU-08 | Ruído por medição pontual ou decibelímetro (Medição instantânea) | desde 01/01/2004 | **Nega** | **Nega** | **Nega** | **Nega** | Não pesquisado | **Nega** |
| RU-09 | Ruído exatamente 85,0 dB(A) (Nível igual ao limite) | desde 19/11/2003 | **Nega** | **Nega** | **Nega** | **Nega** | **Nega** | **Nega** |
| RU-10 | Ruído sem nível ou sem técnica no PPP (PPP omisso) | qualquer período | **Nega** | Condicional | **Nega** | Condicional | Condicional | Condicional |
| RU-11 | Ruído variável sem NEN (picos) (Vários níveis no PPP) | desde 19/11/2003 | **Nega** | **Nega** | Não pesquisado | Não pesquisado | Condicional | Condicional |
| RU-12 | Ruído acima do limite com EPI eficaz no PPP (Protetor auricular) | após 03/12/1998 | Aceita | Aceita | Aceita | Aceita | Aceita | Aceita |

## Químicos

| Id | Agente e característica | Período | INSS | CRPS | Catanduva (Vara e JEF) | Turmas Recursais SP | TRF3 | TNU, STJ e STF |
|---|---|---|---|---|---|---|---|---|
| QU-01 | Agente químico do rol dos Decretos (Avaliação qualitativa) | até 05/03/1997 | Aceita | Aceita | Aceita | Aceita | Aceita | Aceita |
| QU-02 | 'Hidrocarbonetos', 'óleos e graxas' sem especificação (Menção genérica no PPP) | desde 06/03/1997 | **Nega** | **Nega** | **Nega** | **Nega** | Aceita | **Nega** |
| QU-03 | Agente especificado, avaliação qualitativa (NR-15, Anexo 13) (Habitual e permanente) | desde 06/03/1997 | Aceita | Não localizado | Aceita | Aceita | Aceita | Aceita |
| QU-04 | Agente do Anexo 11 da NR-15 sem medição ou abaixo do limite (Avaliação quantitativa ausente) | desde 06/03/1997 | **Nega** | **Nega** | Não pesquisado | Não pesquisado | Não pesquisado | **Nega** |
| QU-05 | Cancerígeno do Grupo 1 da LINACH com CAS (benzeno e outros) (EPI irrelevante) | até 30/06/2020 | Aceita | Aceita | Aceita | Não pesquisado | Aceita | Aceita |
| QU-06 | Cancerígeno com medidas de controle eficazes (Decreto 10.410/2020) | desde 01/07/2020 | **Nega** | Não pesquisado | **Nega** | Não pesquisado | Não pesquisado | Não pesquisado |
| QU-07 | Tolueno por via cutânea, avaliação qualitativa (Contato com a pele) | desde 06/03/1997 | **Nega** | **Nega** | Não pesquisado | Não pesquisado | Não pesquisado | **Nega** |
| QU-08 | Exposição intermitente (Contato eventual) | desde 29/04/1995 | **Nega** | Condicional | **Nega** | Não pesquisado | Não pesquisado | Condicional |

## Biológicos

| Id | Agente e característica | Período | INSS | CRPS | Catanduva (Vara e JEF) | Turmas Recursais SP | TRF3 | TNU, STJ e STF |
|---|---|---|---|---|---|---|---|---|
| BI-01 | Atividade do rol dos Decretos (Independe de estabelecimento de saúde) | até 05/03/1997 | Aceita | Aceita | Não pesquisado | Não pesquisado | Não pesquisado | Aceita |
| BI-02 | Contato direto com pacientes infectocontagiosos ou material contaminado (Enfermagem e assistência hospitalar) | desde 06/03/1997 | Aceita | Aceita | Aceita | Não pesquisado | Aceita | Aceita |
| BI-03 | Limpeza, higienização, copa, serviços gerais (Sem contato direto com paciente) | desde 06/03/1997 | **Nega** | Condicional | **Nega** | **Nega** | Não pesquisado | Condicional |
| BI-04 | Motorista de ambulância (Transporte de pacientes) | desde 06/03/1997 | **Nega** | Diverge | **Nega** | Não pesquisado | Não pesquisado | Condicional |
| BI-05 | Profissional de saúde hospitalar com EPI eficaz no PPP, nas hipóteses do item I do Tema 383 (Aerossol, UTI, pronto-socorro, centro cirúrgico ou ala infecciosa) | após 03/12/1998 | **Nega** | Diverge | **Nega** | Não pesquisado | Aceita | Aceita |
| BI-06 | Biológico com EPI eficaz no PPP fora do item I do Tema 383 (Limpeza hospitalar e demais) | após 03/12/1998 | **Nega** | **Nega** | **Nega** | **Nega** | Aceita | **Nega** |

## Calor

| Id | Agente e característica | Período | INSS | CRPS | Catanduva (Vara e JEF) | Turmas Recursais SP | TRF3 | TNU, STJ e STF |
|---|---|---|---|---|---|---|---|---|
| CA-01 | Calor acima de 28 °C (Sem IBUTG) | até 05/03/1997 | Aceita | Não pesquisado | Condicional | Não pesquisado | Não pesquisado | Não pesquisado |
| CA-02 | Calor de fonte artificial acima do limite, com IBUTG e taxa metabólica (NR-15, Anexo 3; NHO-06 desde 2004) | desde 06/03/1997 | Aceita | Aceita | Aceita | Não pesquisado | Não pesquisado | Não localizado |
| CA-03 | Calor do sol a céu aberto (lavoura, cana) (Fonte natural) | desde 06/03/1997 | **Nega** | Diverge | **Nega** | Não pesquisado | Condicional | Aceita |
| CA-04 | Calor sem IBUTG ou sem taxa metabólica (PPP incompleto) | desde 06/03/1997 | **Nega** | **Nega** | **Nega** | Não pesquisado | Não pesquisado | Não localizado |

## Físicos

| Id | Agente e característica | Período | INSS | CRPS | Catanduva (Vara e JEF) | Turmas Recursais SP | TRF3 | TNU, STJ e STF |
|---|---|---|---|---|---|---|---|---|
| FI-01 | Eletricidade acima de 250 V (Código 1.1.8) | até 05/03/1997 | Aceita | Aceita | Aceita | Aceita | Aceita | Aceita |
| FI-02 | Eletricidade acima de 250 V (Periculosidade) | desde 06/03/1997 | **Nega** | **Nega** | Diverge | Não pesquisado | Não pesquisado | Aceita |
| FI-03 | Frio, umidade e radiação não ionizante (Fora do Anexo IV) | desde 06/03/1997 | **Nega** | **Nega** | Não pesquisado | Não pesquisado | Não pesquisado | Não localizado |
| FI-04 | Radiação ionizante (raio X) por avaliação qualitativa (Sem dosimetria) | desde 06/03/1997 | **Nega** | **Nega** | Aceita | Não pesquisado | Não pesquisado | Aceita |
| FI-05 | Vibração (ISO 2631 e ISO 5349; NR-15, Anexo 8, com NHO-09 e NHO-10 desde 13/08/2014) | desde 06/03/1997 | Condicional | Condicional | Não pesquisado | Não pesquisado | Não pesquisado | Aceita |

## Categoria

| Id | Agente e característica | Período | INSS | CRPS | Catanduva (Vara e JEF) | Turmas Recursais SP | TRF3 | TNU, STJ e STF |
|---|---|---|---|---|---|---|---|---|
| CP-01 | Função listada nos Decretos (estampador, laminador, rebarbador, fundição, dentista, motorista de caminhão ou ônibus) (Prova pela CTPS) | até 28/04/1995 | Aceita | Aceita | Aceita | Não pesquisado | Aceita | Aceita |
| CP-02 | Função não listada (torneiro mecânico, ajudante geral, serralheiro, montador) (Apenas CTPS) | até 28/04/1995 | **Nega** | **Nega** | **Nega** | Não pesquisado | Não pesquisado | Não pesquisado |
| CP-03 | Trabalhador rural da cana (Código 2.2.1) | até 28/04/1995 | **Nega** | Aceita | **Nega** | Não pesquisado | Condicional | **Nega** |
| CP-04 | Vigilante (Com ou sem arma) | qualquer período | **Nega** | **Nega** | **Nega** | Não pesquisado | Diverge | **Nega** |

## Prova

| Id | Agente e característica | Período | INSS | CRPS | Catanduva (Vara e JEF) | Turmas Recursais SP | TRF3 | TNU, STJ e STF |
|---|---|---|---|---|---|---|---|---|
| PR-01 | PPP sem LTCAT (PPP completo) | desde 01/01/2004 | Aceita | Aceita | Condicional | Aceita | Aceita | Aceita |
| PR-02 | PPP sem responsável técnico pelos registros ambientais (Campo 16 vazio) | período sem responsável | **Nega** | **Nega** | **Nega** | **Nega** | Não pesquisado | **Nega** |
| PR-03 | Laudo extemporâneo (Ambiente inalterado) | qualquer período | Aceita | Aceita | Aceita | Aceita | Aceita | Aceita |
| PR-04 | Prova emprestada, laudo trabalhista ou empresa similar (Mesma empresa e cargo) | qualquer período | Não pesquisado | Condicional | Aceita | Não pesquisado | Aceita | Não pesquisado |
| PR-05 | Perícia judicial com PPP omisso ou impugnado (Pedido de perícia) | qualquer período | Não pesquisado | Não pesquisado | **Nega** | Não pesquisado | Aceita | Não pesquisado |
| PR-06 | PPP novo juntado apenas em juízo (Sem prévio requerimento do documento) | qualquer período | Não pesquisado | Não pesquisado | Não pesquisado | **Nega** | Diverge | Condicional |
| PR-07 | Requerimento no Meu INSS sem marcar tempo especial (Formulário do requerimento) | qualquer período | Não pesquisado | Não pesquisado | **Nega** | Não pesquisado | Não pesquisado | Não pesquisado |

## EPI

| Id | Agente e característica | Período | INSS | CRPS | Catanduva (Vara e JEF) | Turmas Recursais SP | TRF3 | TNU, STJ e STF |
|---|---|---|---|---|---|---|---|---|
| EP-01 | EPI eficaz no PPP, qualquer agente (Antes da Lei 9.732/98) | até 02/12/1998 | Aceita | Aceita | Aceita | Aceita | Aceita | Aceita |
| EP-02 | EPI eficaz no PPP, agente não cancerígeno e não ruído (Sem impugnação) | desde 03/12/1998 | **Nega** | **Nega** | **Nega** | **Nega** | Não pesquisado | **Nega** |
| EP-03 | EPI impugnado com fato concreto (CA vencido, sem troca, sem treinamento) (Impugnação específica) | desde 03/12/1998 | Condicional | Não pesquisado | Condicional | Condicional | Não pesquisado | Condicional |

## Fundamento, grau de confirmação e providência

- **RU-01.** IN 128, art. 292, I, e art. 274 (laudo exigido para ruído); En. 13 CRPS; Catanduva reconhece. *Confirmação:* Norma localizada no MCP iurisprudencia (norma_inss); En. 13 localizado; demais por amostra. *Providência:* Juntar laudo ou PPP com nível; formulário antigo sem laudo não basta para ruído.
- **RU-02.** IN 128, art. 292, II; Tema 694/STJ (90 dB no período, sem retroação dos 85 dB). *Confirmação:* Tema 694/STJ localizado em um MCP. *Providência:* Nível entre 85 e 90 dB no período não enquadra (ver RU-03).
- **RU-03.** Tema 694/STJ veda a retroação do limite de 85 dB. *Confirmação:* Tema 694/STJ localizado em um MCP. *Providência:* Não pedir; procurar outro agente no período.
- **RU-04.** IN 128, art. 292, III (NEN facultativo); En. 13, II, CRPS aceita as três técnicas até 31/12/2003; Tema 174/TNU exige NHO-01 ou NR-15 desde 19/11/2003; Catanduva aplica o marco de 19/11/2003. *Confirmação:* Norma e enunciado localizados em um MCP; Recursais e TRF3 por amostra de 26/12/2026. *Providência:* Pedir na via administrativa; no JEF o período cai.
- **RU-05.** IN 128, art. 292, IV e §1º; Tema 174/TNU; Catanduva reconheceu 94 dB com NHO-01. *Confirmação:* Norma localizada em um MCP; Catanduva pelo DJEN. *Providência:* Forma segura em todas as instâncias.
- **RU-06.** Tema 174/TNU aceita NHO-01 ou NR-15; Catanduva aceitou 'NR15, Anexo I'; IN 128, art. 292, IV, exige NEN; acórdãos do CRPS de 2026 exigem o NEN da NHO-01, embora o En. 13, I, remeta à NR-15. *Confirmação:* INSS e CRPS divergentes entre norma e prática; Você deve verificar isso no acórdão do CRPS do caso. *Providência:* No processo administrativo, pedir a retificação do PPP para constar o NEN.
- **RU-07.** Tema 317/TNU (tese de 2024 anulada; rejulgado em 2025, trânsito em 11/02/2026): a menção à dosimetria não basta; Parecer 00217/2023/CONJUR-MPS e Comunicado CRPS 99/2025; Recursais SP (2ª, 11ª e 14ª) negam; Catanduva nega; TRF3 (8ª, 9ª e 10ª Turmas) aceita. *Confirmação:* Tema 317 localizado em um MCP (falta fonte oficial); TRF3 por amostra de 26/12/2026 [NÃO CONFIRMADO], busca ao vivo fora do ar (HTTP 520). *Providência:* Retificar o PPP (NEN pela NHO-01) ou juntar LTCAT; sem isso, apenas o rito ordinário (Vara) com chance no TRF3.
- **RU-08.** Tema 174/TNU veda a medição pontual; En. 13, II, aceita apenas até 31/12/2003 (o INSS segue o mesmo marco); para 19/11 a 31/12/2003, ver RU-04; Catanduva recusou 'medição pontual'. *Confirmação:* TRF3 sem julgado na amostra. *Providência:* Exigir LTCAT ou perícia com medição da jornada.
- **RU-09.** O limite é 'superior a 85 dB(A)'; Catanduva recusou até excesso de 0,12 dB. *Confirmação:* Regra do texto normativo; recusa de 0,12 dB pelo DJEN. *Providência:* Conferir a casa decimal antes de pedir.
- **RU-10.** Tema 174/TNU, item b (apresentar LTCAT); En. 13, IV (LTCAT ou inspeção); TRF3 anula sentença por cerceamento quando nega perícia; Catanduva exige LTCAT. *Confirmação:* TRF3 por amostra. *Providência:* Pedir LTCAT à empresa antes de ajuizar.
- **RU-11.** Tema 1083/STJ: NEN; na falta, o pico, desde que perícia judicial comprove habitualidade e permanência; TRF3 (7ª) deferiu perícia. CRPS exige NEN desde 2004 (Enunciado 13 e Parecer 217/2023/CONJUR-MPS); medição pontual ou sem NEN não serve (18ª JR, 2026). *Confirmação:* Tema 1083 localizado em um MCP. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Pedir perícia judicial na inicial.
- **RU-12.** Tema 555/STF; IN 128, art. 291, §2º; En. 12 CRPS. *Confirmação:* Tema 555 localizado em um MCP; norma em um MCP. *Providência:* Nenhuma.
- **QU-01.** IN 128, art. 297; Tema 298/TNU vale apenas a partir do Decreto 2.172/97. *Confirmação:* Norma em um MCP; Tema 298 em vários acórdãos da TNU. *Providência:* Nenhuma.
- **QU-02.** Tema 298/TNU (indicação genérica não basta); Recursais SP 2ª, 13ª e 15ª negaram, com PUIL não conhecido em dez/2026; três acórdãos do CRPS negam; Catanduva nega; TRF3 (7ª e 9ª) reconhece pela avaliação qualitativa. *Confirmação:* Tema 298 com o mesmo texto em vários acórdãos da TNU (um MCP); TRF3 por amostra [NÃO CONFIRMADO]. *Providência:* Retificar o PPP com o nome e o CAS do agente; sem isso, rito ordinário.
- **QU-03.** IN 128, arts. 287 e 297 (agente no Anexo IV do Decreto 3.048); TNU distingue Anexo 13 (qualitativo) de Anexo 11 (quantitativo); Catanduva exige componente identificado e exposição permanente. *Confirmação:* CRPS sem acórdão na pesquisa. *Providência:* Conferir se o agente consta do Anexo 13.
- **QU-04.** Anexo 11 exige concentração acima do limite; TNU (PUIL de 10/2026) separa Anexo 11 e Anexo 13. CRPS: agente não cancerígeno sem concentração não se compara ao limite (28ª JR, 2026). *Confirmação:* Judiciário regional sem julgado na pesquisa. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Pedir LTCAT com a concentração.
- **QU-05.** IN 128, arts. 287, §2º, e 298; En. 12 CRPS; Tema 170/TNU (aplicação retroativa, avaliação qualitativa, EPI irrelevante); Catanduva aplica. *Confirmação:* Tema 170 registrado na skill de químicos [NÃO CONFIRMADO na fonte oficial]. *Providência:* Conferir o CAS no PPP.
- **QU-06.** IN 128, art. 298 (eliminação por medidas de controle desde 01/07/2020); Catanduva limita a irrelevância do EPI a 30/06/2020. *Confirmação:* Judiciário regional sem julgado na pesquisa. *Providência:* Separar o período posterior na conta.
- **QU-07.** Tema 382/TNU, de 15/04/2026, contrário; Catanduva aceitou tolueno em período anterior a 1997. CRPS nega tolueno por via cutânea em avaliação qualitativa, com remissão ao Tema 382/TNU (15ª e 26ª JR, 2026). *Confirmação:* Tema 382 registrado em skill própria [NÃO CONFIRMADO na fonte oficial]. 2ª rodada (28/12): acórdãos do CRPS e da TNU e sentenças do DJEN em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Buscar concentração por inalação no LTCAT.
- **QU-08.** IN 128, art. 286 (permanência exigida desde 29/04/1995); Catanduva negou hidrocarbonetos intermitentes. TNU (Temas 210 e 211): basta a exposição indissociável da atividade, sem tempo mínimo na jornada; o contato eventual dissociado da função não serve. CRPS: permanência é a exposição indissociável da atividade (Enunciado 11, I); a exposição ocasional não serve (19ª JR, 2026). *Confirmação:* Norma em um MCP. 2ª rodada (28/12): acórdãos do CRPS e da TNU e sentenças do DJEN em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Descrever a rotina no PPP (campo 14.2).
- **BI-01.** IN 128, art. 299; Tema 205/TNU (rol exemplificativo). CRPS enquadra biológicos até 1996 pelo código 1.3.2, com prova por qualquer meio (Enunciado 11, VI; 10ª JR, 2026). *Confirmação:* Norma em um MCP. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Nenhuma.
- **BI-02.** IN 128, art. 299 (atividades do Anexo IV); Temas 205 e 211/TNU (probabilidade da exposição, sem tempo mínimo); Catanduva exige contato direto e risco acentuado. CRPS aceita enfermagem com contato direto (código 3.0.1, Enunciado 11); nega quando o PPP não tem responsável ou não descreve o contato. *Confirmação:* Tema 211 em vários acórdãos da TNU (um MCP). 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Descrever o contato na profissiografia.
- **BI-03.** Temas 205 e 211/TNU não presumem a exposição; a TNU não reexamina a profissiografia (Súmula 42); 13ª TR SP manteve a negativa; Catanduva negou higienização de banheiros. CRPS nega limpeza predial e de banheiros (7ª, 8ª, 19ª e 27ª JR, 2026) e aceita a higienização hospitalar com manuseio de roupas e lixo contaminados (18ª JR, 2026). *Confirmação:* Acórdãos da TNU de 2026 em um MCP. 2ª rodada (28/12): acórdãos do CRPS e da TNU e sentenças do DJEN em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Provar o contato com material contaminado (lixo hospitalar, coleta).
- **BI-04.** Tema 211/TNU: análise da profissiografia (PUIL provido em dez/2026 para adequação; outro não conhecido); Catanduva negou. CRPS: maioria das Juntas nega o motorista de ambulância sem contato permanente com doentes (5ª, 10ª, 15ª, 19ª e 29ª JR, 2026); a 13ª JR aceitou com PPP que descreve o contato. *Confirmação:* Acórdãos da TNU de 2026 em um MCP. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Descrever no PPP o contato físico com o paciente.
- **BI-05.** Tema 383/TNU, item I: o EPI eficaz não obsta; TRF3 (7ª): o EPI não elimina o risco biológico; Catanduva afasta pelo EPI. CRPS: 18ª JR afasta o EPI no biológico inerente à assistência (Enunciado 12); 9ª JR trata o EPI eficaz como neutralizador. *Confirmação:* Tema 383 conferido na página do CJF em 10/10/2026; TRF3 por amostra. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Pedir à empresa que registre o setor e os procedimentos no PPP.
- **BI-06.** Tema 383/TNU, item II; Tema 213/TNU; Tema 1090/STJ (impugnação específica, ônus do autor); En. 12 CRPS; TRF3 (7ª) diverge. *Confirmação:* Tema 383 conferido; Tema 1090 em um MCP; TRF3 por amostra. *Providência:* Impugnar o EPI com fato concreto (CA, troca, treinamento).
- **CA-01.** IN 128, art. 293, I. Catanduva exige laudo técnico para calor em qualquer período ("exceto para ruído e calor, em que sempre foi necessária a perícia técnica"). *Confirmação:* Norma em um MCP. 2ª rodada (28/12): acórdãos do CRPS e da TNU e sentenças do DJEN em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Nenhuma.
- **CA-02.** IN 128, art. 293, II a IV; Catanduva exige IBUTG, NHO-06 e taxa metabólica; Tema 323/TNU sobre calor (tese não conferida nesta pesquisa). CRPS aceita IBUTG acima do limite com taxa metabólica (26ª JR, 2026). Tema 323/TNU trata das informações exigidas do PPP; tese literal a ler na fonte oficial. *Confirmação:* Norma em um MCP. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Conferir o regime de trabalho e a taxa metabólica no LTCAT.
- **CA-03.** IN 128, art. 293, IV (desde 11/12/2019 apenas ambiente fechado ou fonte artificial); acórdãos do CRPS divergem; Catanduva nega; TRF3 reconhece a cana por penosidade e agentes, sem equiparação automática. TNU reafirmou em 2026 o calor de fonte natural de 06/03/1997 a 08/12/2019, com IBUTG para ambiente externo com carga solar acima do Anexo 3 da NR-15; depois, a Portaria SEPRT 1.359/2019. *Confirmação:* CRPS e TRF3 por amostra. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Somar outros agentes (químicos, ruído) e pedir perícia.
- **CA-04.** IN 128, art. 293; Catanduva nega. CRPS nega calor sem taxa metabólica (3ª e 18ª JR, 2026); a 25ª JR aceitou IBUTG acima do limite da atividade leve. TNU: Tema 323, tese a conferir. *Confirmação:* Norma em um MCP. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Pedir LTCAT.
- **FI-01.** Decreto 53.831/64; IN 128, art. 301. *Confirmação:* Norma em um MCP. *Providência:* Nenhuma.
- **FI-02.** IN 128, art. 301 (apenas até 05/03/1997); Tema 534/STJ (rol exemplificativo, enquadra se permanente); Tema 210/TNU (probabilidade da exposição, sem tempo mínimo). CRPS nega eletricidade após 05/03/1997 (Resolução 8/2016 do Conselho Pleno; 6ª e 10ª JR, 2026). Catanduva: a Vara reconheceu eletricidade acima de 250 V após 1997 pelo Tema 534/STJ (set. e out./2026) e negou em outra sentença (maio/2026). *Confirmação:* Tema 534 em um MCP; Tema 210 registrado na skill de eletricidade. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Pedir na via judicial.
- **FI-03.** IN 128, art. 301 (apenas até 05/03/1997); Tema 534/STJ abre o rol exemplificativo, sem julgado específico nesta pesquisa. CRPS nega frio, umidade e radiação não ionizante após 05/03/1997 (2ª, 12ª, 13ª e 28ª JR, 2026). TNU nega a radiação não ionizante solar (2026); frio e umidade sem acórdão localizado. *Confirmação:* Norma em um MCP. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Via judicial com perícia.
- **FI-04.** IN 128, arts. 294 e 295 (limites do Anexo 5 da NR-15, NHO-05); Catanduva aceitou raio X qualitativo como cancerígeno. CRPS nega radiação ionizante sem dosimetria (código 2.0.3 e norma CNEN NN-3.01; 10ª e 17ª JR, 2026); aceita o técnico em radiologia com PPP regular (13ª JR, 2026). TNU (Tema 170 e precedentes): radiação ionizante é cancerígena e dispensa medição quantitativa, em qualquer período. *Confirmação:* Norma em um MCP; Catanduva pelo DJEN. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Ajuizar com a tese do cancerígeno.
- **FI-05.** IN 128, art. 296 (apenas com medição acima do limite). CRPS reconhece vibração apenas quantificada pela NHO-09 (aren e VDV) acima do limite; sem quantificação, nega (11ª e 20ª JR, 2026). TNU: de 06/03/1997 a 13/08/2014, vibração acima da ISO 2631 (Parecer 212/2024/CONJUR-MPS, embargos de 2025); depois da Portaria MTE 1.297/2014, avaliação quantitativa pela NR-15, Anexo 8, para qualquer atividade. *Confirmação:* Norma em um MCP. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Exigir aren e VDV no LTCAT.
- **CP-01.** Decretos 53.831/64 e 83.080/79; En. 14 CRPS (sem PPP); Catanduva reconheceu estampador, laminador, rebarbador (2.5.1), fundição (1.1.6) e dentista (2.1.3). *Confirmação:* En. 14 em um MCP; Catanduva pelo DJEN. *Providência:* Juntar a CTPS com a função.
- **CP-02.** Catanduva nega o enquadramento apenas pela CTPS; exige agente nocivo provado. CRPS enquadra por categoria apenas a função prevista nos anexos dos Decretos (Enunciado 14; 24ª JR, 2026). *Confirmação:* Catanduva pelo DJEN. *Providência:* Provar o agente (PPP, laudo, prova emprestada).
- **CP-03.** En. 15 CRPS (empregado de pessoa jurídica até 24/07/1991; de pessoa física ou jurídica até 28/04/1995), com 61 acórdãos favoráveis; PUIL 452/STJ contrário à equiparação; Catanduva nega; TRF3 reconhece por penosidade e agentes. *Confirmação:* En. 15 em um MCP; contagem de acórdãos do CRPS de jun-dez/2026. *Providência:* Levar ao CRPS; no Judiciário, provar agentes.
- **CP-04.** Tema 1209/STF (julgado em 18/02/2026): vigilante não é atividade especial; TRF3 (7ª) enquadrava até 28/04/1995 antes do tema; Catanduva aplica o Tema 1209. CRPS aplica o Tema 1209/STF; algumas Juntas ainda enquadram até 28/04/1995 o vigilante armado. *Confirmação:* Tema 1209 em um MCP; alcance temporal: Você deve verificar isso no acórdão. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Não ajuizar sem outro agente.
- **PR-01.** En. 11 CRPS; Tema 208/TNU; Catanduva exige LTCAT quando o PPP omite técnica, nível, componente ou responsável. *Confirmação:* En. 11 em um MCP. *Providência:* Conferir os campos do PPP antes de ajuizar.
- **PR-02.** Tema 208/TNU (sem exceção para biológicos; PUIL de 10/2026 reformou a 12ª TR SP); Catanduva recusa técnico de segurança como responsável. CRPS não aproveita o PPP sem responsável pelos registros ambientais (art. 58, §1º, Lei 8.213/91; 4ª CaJ, 10ª e 26ª JR, 2026). *Confirmação:* Acórdão da TNU de 2026 em um MCP. 2ª rodada (28/12): acórdãos do CRPS e da TNU em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Pedir à empresa o PPP com o responsável do período ou LTCAT com declaração de inalteração.
- **PR-03.** En. 11 CRPS; Súmula 68/TNU; Tema 208/TNU (declaração de inalteração); Catanduva aceita. *Confirmação:* En. 11 em um MCP. *Providência:* Juntar a declaração da empresa de que o ambiente não mudou.
- **PR-04.** Catanduva aceita laudo da mesma empresa e cargo; TRF3 admite similaridade. CRPS rejeita laudo de empresa similar ou de paradigma (art. 100-A da IN CRPS 1/2022; 6ª, 11ª, 24ª e 28ª JR, 2026) e aceitou laudo judicial do mesmo estabelecimento, setor e funções (18ª JR, 2026). *Confirmação:* TRF3 por amostra. 2ª rodada (28/12): acórdãos do CRPS e da TNU e sentenças do DJEN em um MCP; enunciado e tema exigem fonte oficial. *Providência:* Localizar laudo de colega pelo DJEN.
- **PR-05.** Catanduva remete a impugnação à ação própria; TRF3 (7ª a 10ª) anula por cerceamento; a TNU não examina matéria processual (Súmula 43). *Confirmação:* TRF3 por amostra. *Providência:* Pedir a perícia e registrar o cerceamento.
- **PR-06.** Tema 1124/STJ (efeitos desde a citação); 11ª TR SP recusou; TRF3 7ª e 10ª mantêm o interesse, 9ª extingue. *Confirmação:* TRF3 e Recursais por amostra. *Providência:* Levar o PPP ao INSS antes de ajuizar.
- **PR-07.** Catanduva extingue sem mérito (Boletim 03 da Comissão de Jurisprudência dos JEFs da 3ª Região, a conferir). *Confirmação:* Catanduva pelo DJEN. *Providência:* Marcar 'especial' no requerimento.
- **EP-01.** IN 128, art. 291; En. 12 CRPS; Catanduva. *Confirmação:* Norma em um MCP. *Providência:* Nenhuma.
- **EP-02.** Tema 1090/STJ; Tema 213/TNU; En. 12 CRPS; Catanduva (inclusive creme com CA). *Confirmação:* Tema 1090 em um MCP. *Providência:* Impugnar com fato concreto na inicial.
- **EP-03.** Tema 1090/STJ (ônus do autor; a dúvida favorece o autor); IN 128, art. 291 (CA, troca, higienização); Catanduva confere o CA. *Confirmação:* Tema 1090 em um MCP. *Providência:* Consultar o CA no MCP (consultar_ca_epi_mte).
