---
name: precedentes-previdenciarios
description: Skill de precedentes vinculantes previdenciários (STJ, STF, TNU). Use SEMPRE que redigir petição, recurso, embargos, agravo, mandado de segurança ou peça processual previdenciária. Use SEMPRE que auditar sentença, acórdão, decisão administrativa ou laudo pericial. Use SEMPRE que mencionar tema repetitivo, repercussão geral, tema TNU, precedente vinculante, tese firmada, recurso sobrestado, suspensão nacional, PEDILEF, REsp repetitivo ou jurisprudência vinculante previdenciária. Use quando as skills peticao-previdenciaria, base-auditoria-adversarial-decisao-judicial, auditoria-laudo-pericial, analise-bpc-loas, aposentadoria-deficiencia ou qualquer skill previdenciária do escritório for acionada. Fonte primária de fundamentação jurisprudencial. Consultar ANTES de redigir fundamento jurídico em peça previdenciária.
---

# Precedentes Vinculantes Previdenciários

## Fonte de pesquisa (Onda 96)

Toda busca de precedente novo passa pela skill `pesquisa-jurisprudencia-chrome`, com o Claude in Chrome operando a base oficial do tribunal. Firecrawl e SearXNG servem para localizar candidato e para arquivar inteiro teor já identificado, nunca para fundamentar citação. Precedente que não foi aberto na fonte oficial entra como [NÃO CONFIRMADO] e fica fora do corpo da peça.

Base de precedentes vinculantes e qualificados em Direito Previdenciário da Advocacia Previdenciária Dr. Paulo Roberto Tercini Filho (OAB/SP 331.110).

## Acervo

401 precedentes catalogados (343 em arquivos de referência reconstruídos + 8 precedentes honorários inline + 9 precedentes em `references/acumulacao_ec103.md` + precedentes dispersos no SKILL.md), organizados por matéria, abrangendo três esferas

- STJ — 87 Temas Repetitivos (Tema 18 ao Tema 1341, incluindo Tema 1011, Tema 1090, Tema 1115, Tema 1207 e Tema 1291)
- STF — 89 Temas de Repercussão Geral (Tema 3 ao Tema 1370, incluindo Tema 1091 e ADI 3772)
- TNU — 193 Temas Representativos de Controvérsia (Tema 1 ao Tema 378, incluindo PUILs e PEDILEFs 2024-2026)

## Estrutura e consulta

Os precedentes estão organizados em arquivos temáticos na pasta `references/`. Consultar o arquivo correspondente à matéria do caso concreto. Quando a matéria envolver mais de um eixo temático, consultar todos os arquivos pertinentes.

### Índice temático

| Arquivo | Matéria | Qtd |
|---------|---------|-----|
| `references/incapacidade.md` | Auxílio-doença, aposentadoria por invalidez, auxílio-acidente, adicional de 25%, alta programada, cessação, acumulação | 37 |
| `references/bpc_loas.md` | BPC/LOAS, miserabilidade, renda per capita, grupo familiar, impedimento de longo prazo, Estatuto do Idoso, estrangeiros | 22 |
| `references/aposentadoria_especial.md` | Atividade especial, EPI, PPP, LTCAT, ruído, eletricidade, agentes biológicos/químicos, vigilante, conversão de tempo, enquadramento | 30 |
| `references/atividade_rural.md` | Segurado especial, prova material, boia-fria, aposentadoria por idade rural, aposentadoria híbrida, economia familiar, pesca, Tema 1115/STJ (módulos fiscais) | 34 |
| `references/pensao_morte.md` | Pensão por morte, dependentes, dependência econômica, menor sob guarda, ex-cônjuge, concubinato, união estável, filho inválido | 32 |
| `references/calculo_revisao.md` | RMI, decadência, prescrição, tetos EC 20/41, fator previdenciário, reafirmação da DER, concomitantes, revisão art. 29, buraco negro, desaposentação | 32 |
| `references/processual.md` | Competência, interesse de agir, honorários, cumprimento de sentença, devolução de valores, mandado de segurança, requerimento administrativo, gratuidade da justiça | 35 |
| `references/auxilioreclusao_defeso_outros.md` | Auxílio-reclusão, seguro-defeso, salário-maternidade, período de graça, qualidade de segurado, contribuinte individual, empregada doméstica | 30 |
| `references/suspensos_pendentes.md` | Todos os temas suspensos e pendentes de julgamento com determinação de sobrestamento nacional | 16 |
| `references/sem_repercussao_geral.md` | Temas do STF com repercussão geral negada (matéria infraconstitucional), utilidade defensiva para barrar RE do INSS | 18 |
| `references/novos_especial_2025_2026.md` | **NOVO** — Precedentes de aposentadoria especial 2025-2026 (Tema 1090/STJ, Tema 1291/STJ, Tema 132/TST, PUILs TNU periculosidade/benzeno/vibração, Comunicado 99/2025, Resoluções 16 e 29/2024 CRPS, cerceamento de defesa, agentes biológicos, agentes químicos) | 30 |
| `references/professor_rgps.md` | **NOVO** — Aposentadoria do professor RGPS (Tema 1011/STJ fator previdenciário, Tema 1091/STF constitucionalidade fator, ADI 3772 funções de magistério, TRF4 9ª Turma cômputo tempo diverso no cálculo) | 4 |
| `references/acumulacao_ec103.md` | **NOVO** — Acumulação de benefícios sob a EC 103/2019 (art. 24 §§ 1º a 4º, redutores progressivos, ADI 7051, Tema 1300, Tema 359, Temas 377 e 384, Tema 627, RE 1.510.285, Súmula 359/STF, controvérsia da Primeira Turma sobre direito adquirido em aposentadoria pré-reforma) | 9 |

## Instruções de uso

### Ao redigir petição (skill peticao-previdenciaria)

1. Identificar o eixo temático do caso concreto
2. Ler o arquivo de referência correspondente
3. Verificar se existem temas suspensos que possam causar sobrestamento (consultar `references/suspensos_pendentes.md`)
4. Incorporar na fundamentação jurídica os temas que favorecem a tese do segurado
5. Antecipar e distinguir os temas que o INSS poderia invocar em sentido contrário

### Ao auditar sentença ou acórdão (skill base-auditoria-adversarial-decisao-judicial)

1. Verificar se a decisão contraria algum tema vinculante
2. Se contrariar, fundamentar o recurso na violação do precedente qualificado
3. Verificar se a matéria está com sobrestamento nacional
4. Usar temas do STF sem repercussão geral para barrar eventual RE do INSS

### Ao auditar laudo pericial (skill auditoria-laudo-pericial)

1. Para benefícios por incapacidade, consultar `references/incapacidade.md`
2. Para BPC/LOAS, consultar `references/bpc_loas.md`
3. Verificar se o laudo adota critérios contrários à tese vinculante

### Ao analisar BPC/LOAS (skill analise-bpc-loas)

Consultar obrigatoriamente `references/bpc_loas.md`. Os seguintes temas são frequentemente aplicáveis em conjunto

- Tema 185/STJ (REsp 1.112.557/MG), renda per capita inferior a 1/4 do salário mínimo gera presunção absoluta de miserabilidade; acima desse patamar, a miserabilidade pode ser provada por outros meios (auditoria 12/12/2026, corrigida a expressão "presunção relativa") [NÃO CONFIRMADO na página oficial; localizado no MCP superiores STJ-TEMA-185]
- Tema 27/STF — inconstitucionalidade do critério de 1/4 do SM
- Tema 312/STF — inconstitucionalidade parcial do art. 34 do Estatuto do Idoso
- Tema 640/STJ — exclusão analógica de benefício de idoso da renda per capita
- Temas TNU 34, 70, 122, 173, 187 — condições pessoais, HIV, impedimento de longo prazo

### Ao trabalhar com aposentadoria da pessoa com deficiência (skill aposentadoria-deficiencia)

Consultar `references/bpc_loas.md` para precedentes sobre avaliação biopsicossocial e conceito de deficiência

### Ao analisar processo no CRPS (skills recurso-especial-crps e demais)

Os precedentes desta skill se aplicam ao CRPS nos termos do art. 109 da Portaria MPS 125/2026 (precedentes judiciais como fundamento de recurso). Consultar o eixo temático correspondente à matéria do recurso administrativo.

## Remissões cruzadas frequentes

Estas são as conexões mais importantes entre temas de diferentes tribunais

### Decadência e prescrição
- Temas STJ 214, 544, 645, 966, 975 ↔ Tema STF 313 ↔ Temas TNU 120, 130, 134

### BPC/LOAS renda per capita
- Tema STJ 185 ↔ Temas STF 27, 312 ↔ Tema TNU 122

### Auxílio-reclusão critério de renda
- Tema STJ 896 ↔ Temas STF 89, 1017 ↔ Temas TNU 31, 169, 310

### Cumulação auxílio-acidente com aposentadoria
- Temas STJ 555, 556 ↔ Tema STF 599 ↔ Tema TNU 85

### Interesse de agir, requerimento apto e fixação de DIB
- Tema STJ 1124 (julgado 08/10/2025) ↔ Tema STF 350 ↔ Tema STJ 995 (reafirmação da DER)

### Requerimento administrativo prévio
- Tema STJ 660 ↔ Tema STF 350 ↔ Tema TNU 10

### Prova de atividade rural
- Temas STJ 297, 554, 638 ↔ Temas TNU 2, 3, 37, 153

### Segurado especial × contribuinte individual rural — fronteira de enquadramento
- Tema STJ 1115 (REsp 1.947.404/RS, Primeira Seção, Rel. Min. Benedito Gonçalves, j. 23/11/2022) — área superior a 4 módulos fiscais, por si só, NÃO descaracteriza o segurado especial. Alinhado à Súmula 30/TNU. Impacto direto na definição de enquadramento como CI rural (art. 90, I, IN 128/2022) versus segurado especial (art. 11, VII, Lei 8.213/91). Acionar skills `segurado-especial-rural` e `contribuinte-individual-in128`.

### Período de graça e qualidade de segurado
- Temas STJ 1352, 1360 ↔ Temas TNU 239, 245, 255, 348, 349, 365 ↔ Tema STF 1421 ↔ Súmula 27 TNU

### EPI e atividade especial
- Tema STJ 1090 ↔ Tema STF 555 ↔ Temas TNU 188, 213

### Vigilante atividade especial
- Tema STJ 1031 ↔ Tema STF 1209 ↔ Temas TNU 87, 282 (o Tema STJ 1031 está sobrestado e foi superado pelo Tema STF 1209, julgado em 18/02/2026, tese adversa ao segurado; auditoria 12/12/2026)

### Ruído limite de tolerância e metodologia
- Tema STJ 694 ↔ Tema STJ 1083 ↔ Temas TNU 58, 174, 317

**Detalhamento operacional para auditoria de PPP e petições de aposentadoria especial por ruído**

O Tema 1083/STJ (REsp 1.886.795/RS, 1ª Seção, Rel. Min. Gurgel de Faria, j. 18/11/2021, trânsito 13/08/2022) fixou que o NEN (Nível de Exposição Normalizado) é o parâmetro obrigatório para aferição do ruído quando constatados diferentes níveis sonoros. Na ausência do NEN, admite-se o nível máximo (pico) com perícia judicial que comprove habitualidade e permanência.

O Tema 174/TNU (PEDILEF 0505614-83.2017.4.05.8300/PE, j. 21/11/2018, trânsito 08/05/2019) estabeleceu que, a partir de 19/11/2003, é obrigatória a utilização das metodologias da NHO-01 da Fundacentro ou da NR-15, vedada a medição pontual. Aceita NHO-01 ou NR-15 como alternativas.

O Tema 317/TNU (julgado 18/09/2025, após anulação do julgamento anterior) fixou posição mais restritiva. A mera menção a "dosimetria" ou "dosímetro" no PPP não é suficiente para presumir observância da NHO-01 ou da NR-15. Exige-se indicação expressa da norma utilizada no PPP ou no LTCAT.

**Conexão com a skill auditoria-ppp.** Esses três temas fundamentam a verificação obrigatória de metodologia na auditoria de PPP (eixo 3 do SKILL.md e itens C4.1, C4.1.1 e C4.1.2 do CHECKLIST.md da skill auditoria-ppp). A normalização do NEN pela jornada efetiva (NEN = NE + 10 × log₁₀(TE/480), fórmula da NHO-01 item 5.1.2) é a tese aplicável quando o LAVG está entre 82 e 85 dB(A) e a jornada excede 480 minutos, incluindo horas extras habituais comprovadas por contracheques.

### Reafirmação da DER
- Tema STJ 995 (julgado 22/10/2019, trânsito 29/10/2020) ↔ Tema STF 334 (direito ao melhor benefício) ↔ Tema STJ 1124 (fixação de DIB conforme origem da prova)
- TNU — Tese consolidada (PUIL 5001623-70.2022.4.02.5005/ES, Rel. João Carlos Cabrelon de Oliveira, julgado em 04/12/2024) (auditoria 03/10/2026) — reafirmação da DER administrativa para melhor benefício, afastada equiparação com desaposentação (Tema 503/STF)
- TNU — Juros na reafirmação pré-ajuizamento (Processo 0003337-85.2017.4.03.6303, Rel. Giovani Bigolin, 25/06/2025) — juros desde a citação
- TNU — 6 precedentes confirmando tese em 2025 (PUILs 5010957-87, 0504516-58, 5001603-94, 5011229-93, 0107628-06, Processo 0002826-46), além do PEDILEF 5053159-26, provido em 07/08/2024 (auditoria 03/10/2026)
- TRF3 — ApelRemNec 5007016-49.2019.4.03.6105 (10ª Turma, Rel. Leila Paiva Morrison, 10/05/2023) — MS, reafirmação administrativa para aposentadoria especial
- TRF4 — AC 5011644-55.2019.4.04.7204/SC — reafirmação "obrigatória" para 95 pontos
- Para detalhamento completo dos cenários, efeitos financeiros e juros, consultar a skill `reafirmacao-der`

### Atividades concomitantes
- Tema STJ 1070

### Honorários advocatícios sucumbenciais — base de cálculo (Tema 1050) e Súmula 111
- Tema STJ 1050 (REsp 1.847.731/RS, 1.847.860/RS, 1.847.766/SC e 1.847.848/SC, 1ª Seção, Rel. Des. Federal Manoel Erhardt — convocado TRF5, j. 28/04/2021, DJe 05/05/2021, trânsito 30/11/2021) — "O eventual pagamento de benefício previdenciário na via administrativa, seja ele total ou parcial, após a citação válida, não tem o condão de alterar a base de cálculo para os honorários advocatícios fixados na ação de conhecimento, que será composta pela totalidade dos valores devidos." Fundamento central na distinção entre proveito econômico (art. 85, §2º, CPC) e valor a ser executado, com base no princípio da causalidade. Pagamentos administrativos pós-citação são compensados apenas do crédito principal na liquidação, sem reduzir a base dos honorários.
- Súmula 111/STJ — "Os honorários advocatícios, nas ações previdenciárias, não incidem sobre as prestações vencidas após a sentença." Ratificada pelo Tema 1105/STJ (REsp 1.880.529/SP, 1ª Seção, Rel. Min. Sérgio Kukina, j. 08/03/2023, DJe 27/03/2023) (auditoria 12/12/2026), que confirmou vigência sob o CPC/2015. Define o termo final da base (sentença ou acórdão concessório), complementando o Tema 1050 que define a composição.
- Tema STJ 1105 (REsp 1.880.529/SP, 1ª Seção, Rel. Min. Sérgio Kukina, j. 08/03/2023, DJe 27/03/2023) — manutenção da Súmula 111 no CPC/2015 (auditoria 12/12/2026)
- Súmula 76/TRF4 — quando sentença improcedente e acórdão concessório, termo final dos honorários é a data do acórdão (aplicável por analogia no TRF3)

**Divergência TRF4 × STJ sobre "citação válida" como marco**

O TRF4 desenvolveu a tese da citação como "marco qualitativo" (não temporal), servindo para angularizar a relação processual. Pagamentos administrativos de benefício diverso do pleiteado não reduziriam a base, mesmo que anteriores à citação. O STJ rejeitou expressamente essa leitura, mantendo a citação como marco temporal objetivo.

Precedentes TRF4 (leitura qualitativa, favorável ao advogado)
- AG 5025093-90.2021.4.04.0000 (6ª Turma, Rel. Des. Julio Guilherme Berezoski Schattschneider, 11/09/2021) — origem da tese qualitativa
- AG 5046160-77.2022.4.04.0000 (9ª Turma, Rel. Des. Paulo Afonso Brum Vaz, j. 16/05/2023) — citação como vocatio, finalidade de angularizar relação processual, referência não temporal mas qualitativa
- AG 5046190-15.2022.4.04.0000 (6ª Turma, Rel. Des. João Batista Pinto Silveira, 16/12/2022) — distinguishing para benefício inacumulável preexistente, proveito econômico = diferença entre benefícios

Precedentes STJ (leitura temporal, restritiva)
- AgInt no REsp 2.088.158/PR (2ª Turma, Rel. Min. Francisco Falcão, j. 04/12/2023) — vedação de inclusão de valores pré-citação na base
- AgInt no REsp 2.097.977/RS (2ª Turma, Rel. Min. Francisco Falcão, j. 26/02/2024) — mesmo sentido, interpretação a contrario sensu do Tema 1050
- REsp 2.192.331/RS (2ª Turma, Rel. Min. Maria Thereza de Assis Moura, j. 10/12/2025) — confirmação expressa de que citação = marco temporal objetivo, rejeitando tese qualitativa do TRF4

**Regra operacional para o escritório.** Na 36ª Subseção (TRF3), adotar a posição conservadora do STJ (marco temporal) nos cálculos de execução. Reservar a tese qualitativa do TRF4 como argumento subsidiário. Consultar a skill `honorarios-contrato-previdenciario` para cálculo prático e interação com honorários contratuais.

### Compensação de benefício inacumulável em cumprimento de sentença
- Tema STJ 1207 (REsp 2.039.614, 1ª Seção, Rel. Min. Gurgel de Faria, j. 20/06/2024, DJe 28/06/2024, transitado) — compensação mês a mês, limitada ao valor do título judicial por competência, vedado saldo negativo, vedada execução invertida ou restituição indevida (auditoria 12/12/2026)
- IRDR 14/TRF4 (5023872-14.2017.4.04.0000, 3ª Seção, Rel. Jorge Antonio Maurique, j. 28/05/2018, trânsito 17/11/2021) — mesma tese do Tema 1.207, origem regional da tese com trânsito anterior
- Tema TNU 195 (PEDILEF 5068010-43.2016.4.04.7100, Rel. Isadora Segalla Afanasieff, j. 18/09/2020) — compensação pelo total dos valores recebidos em período concomitante, vedado saldo negativo para o segurado
- RCIJEF 5001446-98.2024.4.04.7004 (3ª TR Paraná, Rel. João Batista Brito Osório, j. 14/04/2025) — estende a vedação de saldo negativo também a benefícios concedidos administrativamente em que a compensação traga prejuízo ao segurado

### Adicional de 25%
- Tema STJ 982 ↔ Tema STF 1095

### Devolução de valores de tutela revogada
- Tema STJ 692 ↔ Tema STF 799
- AR 5020232-32.2019.4.04.0000 (TRF4, 3ª Seção, Rel. Roger Raupp Rios) — balizas do Tema 692 para proteger o mínimo existencial. Desconto limitado a 30% do benefício ativo (item 3). Obrigação de ressarcir subsiste com base no art. 15, III, da Lei 8.213/91 (item 4). Liquidação nos próprios autos conforme art. 302, parágrafo único, do CPC (item 5). Preservação de montantes capazes de garantir dignidade do devedor e família, com manifestação prévia obrigatória antes de decisão sobre desconto, possibilidade de afastamento total da pretensão de devolução se demonstrada imprescindibilidade para subsistência digna (item 6). Impossibilidade absoluta de desconto quando benefício for de valor mínimo (item 7). Se não houver benefício ativo, aplicam-se regras gerais de impenhorabilidade.

### Gratuidade da justiça e critérios objetivos
- Tema STJ 1178 (julgado 17/09/2025) — vedação de indeferimento automático por critérios objetivos, presunção relativa da declaração de hipossuficiência, uso suplementar após procedimento do art. 99 §2º CPC

### Pensão por morte e menor sob guarda
- Tema STJ 732 ↔ Tema STF 1271

### Aposentadoria por invalidez cálculo EC 103/2019
- Tema STF 1300 (julgado 18/12/2025) ↔ Tema TNU 318 (sobrestado, questão resolvida)

### Acumulação de benefícios e redutor do art. 24 da EC 103/2019
- ADI 7051/STF (cálculo da pensão, art. 23) ↔ Tema 1300/STF (cálculo aposentadoria por invalidez, art. 26, § 2º, III) ↔ Tema 359/STF (teto sobre soma) ↔ Temas 377 e 384/STF (cada vínculo isolado em cargos acumuláveis) ↔ Tema 627/STF (cargos constitucionalmente acumuláveis fora da vedação do art. 11 da EC 20/98, uso por analogia) (auditoria 03/10/2026) ↔ RE 1.510.285/DF AgR (redutor pós-óbito 13/11/2019)
- **Controvérsia em construção na Primeira Turma do STF.** Aplicação do redutor sobre aposentadoria pré-reforma quando a pensão é posterior à EC 103/2019. Tese A (Min. Flávio Dino, atribuída) sustenta proteção do § 4º do art. 24. Tese B (Min. Alexandre de Moraes, atribuída) sustenta atração da sistemática integral pelo fato gerador novo. **Ambos os ARE divulgados em redes sociais (1.587.588/PB e 1.475.653/SE) NÃO localizados em fonte primária oficial até maio/2026.** Verificar inteiro teor antes de citar.
- Súmula 359/STF — instrumento doutrinário central na sustentação do direito adquirido em matéria previdenciária
- Para detalhamento completo, consultar `references/acumulacao_ec103.md`

### Contribuinte individual atividade especial
- Tema STJ 1291 (julgado 10/09/2025) ↔ Temas TNU 33, 188

### Auxílio-reclusão flexibilização renda
- Tema STJ 1162 (julgado 12/11/2025, COM modulação) ↔ Temas STJ 896, TNU 31, 169, 310

### Violência doméstica e afastamento remunerado
- Tema STF 1370 (julgado 16/12/2025)

### Contribuição única e divisor mínimo
- Tema TNU 353 (julgado 2025) ↔ Tema TNU 359

### Limbo previdenciário
- Tema STF 1421 (pendente, RE 1.460.766) ↔ Tema TNU 300 (julgado em 07/12/2022, em revisão pelo Tema 1421/STF) (auditoria 12/12/2026)

## Temas com modulação de efeitos conhecida

- Tema STJ 692 SEM modulação de efeitos. Na revisão (Pet 12.482/DF, 1ª Seção, j. 11/05/2022, DJe 24/05/2022), o STJ reafirmou a tese e afastou a modulação por não haver alteração de jurisprudência. A modulação para processos distribuídos a partir de 23/04/2021 é do Tema STJ 979 (auditoria 12/12/2026) [NÃO CONFIRMADO na página oficial; localizado no MCP superiores, espelho STJ-ESP-000815244, item 20 da ementa].
- Tema STJ 1162 — modulação aplicável a recolhimentos à prisão a partir de 27/11/2024. Sem devolução de valores pagos por decisões anteriores.
- Tema STF 1209 — vigilante sem atividade especial (tese adversa ao segurado), julgado em 18/02/2026, por maioria, SEM modulação de efeitos (auditoria 12/12/2026) (ver estudo técnico do escritório na skill sustentacao-diligencias-crps)
- Tema STF 1300 — aposentadoria por invalidez integral, julgado em 18/12/2025, trânsito em julgado em 18/04/2026, SEM modulação de efeitos (auditoria 12/12/2026, retirado o placar "6-4", não conferido no extrato de ata)
- Tema STF 1370 — violência doméstica, SEM modulação de efeitos

## Status dos precedentes

Cada entrada nos arquivos de referência possui um dos seguintes marcadores

- Sem marcador — tese firmada e vigente
- **[SUSPENSO]** — tema com determinação de suspensão nacional, verificar sobrestamento
- **[EM JULGAMENTO]** — julgamento iniciado, suspenso por pedido de vista, acompanhar retomada
- **[PENDENTE]** — aguardando julgamento
- **[SOBRESTADO]** — aguardando decisão de tribunal superior
- **[CANCELADO]** — tema cancelado, verificar tema substituto
- **[SUPERADO]** — tema superado por novo entendimento
- **[SEM TESE]** — tema sem tese firmada

## Atualização

Este acervo foi atualizado em março/2026 com base em pesquisa web em fontes primárias. Incorpora os seguintes julgamentos recentes não constantes do material original.

Temas julgados e incorporados
- Tema 1124/STJ (08/10/2025) — interesse de agir, requerimento apto e fixação de DIB
- Tema 1140/STJ (14/08/2024), cálculo de RMI para adequação aos tetos EC 20/98 e 41/2003; o STF negou repercussão geral no Tema 1458 (auditoria 12/12/2026)
- Tema 1162/STJ (12/11/2025) — flexibilização do auxílio-reclusão com modulação de efeitos
- Tema 1178/STJ (17/09/2025) — vedação de critérios objetivos para indeferimento imediato de gratuidade judiciária de pessoa natural
- Tema 1291/STJ (10/09/2025) — atividade especial do contribuinte individual não cooperado
- Tema 1115/STJ (j. 23/11/2022, DJe 07/12/2022), o tamanho da propriedade, ainda que superior a 4 módulos fiscais, não descaracteriza, por si só, o regime de economia familiar, quando preenchidos os demais requisitos legais da aposentadoria por idade rural; o STF negou repercussão geral no Tema 1362 (RE 1.512.490, trânsito em 12/02/2025) (auditoria 12/12/2026) [NÃO CONFIRMADO na página oficial; localizado no MCP superiores].
- Tema 1209/STF (julgado em 18/02/2026, RE 1.368.225, redator do acórdão Min. Alexandre de Moraes), vigilante, com ou sem arma de fogo, NÃO exerce atividade especial para fins do art. 201, § 1º, da CF (tese adversa ao segurado); o acórdão não modulou efeitos (auditoria 12/12/2026) [NÃO CONFIRMADO na página oficial; localizado no MCP superiores, STF-RG-1209 e acórdão STF-PECA-15384588801]
- Tema 1300/STF (18/12/2025) — constitucionalidade do cálculo reduzido da aposentadoria por invalidez
- Tema 1370/STF (16/12/2025) — violência doméstica, natureza previdenciária/assistencial
- Tema 353/TNU (2025) — contribuição única, ausência de divisor mínimo entre EC 103 e Lei 14.331

Novos temas pendentes adicionados
- Tema 1390/STF — aposentadoria compulsória de empregados públicos aos 75 anos
- Tema 1421/STF — limbo previdenciário e período de graça
- Tema 1435/STF — licença-maternidade para homem em união homoafetiva
- Tema 382/TNU — atividade especial por exposição cutânea a tolueno

Temas com tese firmada adicionados ou atualizados nesta revisão (março/2026)
- Tema 1050/STJ (28/04/2021, trânsito 30/11/2021) — base de cálculo dos honorários sucumbenciais = totalidade dos valores devidos, sem exclusão de pagamentos administrativos pós-citação. REsp 1.847.731/RS e conexos, 1ª Seção, Rel. Des. Federal Manoel Erhardt (convocado TRF5), por unanimidade. Citação válida = marco temporal objetivo (STJ) vs. marco qualitativo (TRF4, rejeitado pelo STJ no REsp 2.192.331/RS, 10/12/2025)
- Tema 1105/STJ (j. 08/03/2023, DJe 27/03/2023) (auditoria 12/12/2026) — manutenção da Súmula 111/STJ sob o CPC/2015, termo final dos honorários na sentença/acórdão concessório
- Tema 1083/STJ (18/11/2021, trânsito 13/08/2022) — NEN como parâmetro obrigatório para ruído variável, pico como critério subsidiário
- Tema 1207/STJ (j. 20/06/2024, DJe 28/06/2024, transitado) (auditoria 12/12/2026) — compensação de benefício inacumulável mês a mês, vedado saldo negativo, vedada execução invertida. REsp 2.039.614, 1ª Seção, Rel. Min. Gurgel de Faria, por unanimidade
- Tema 195/TNU (18/09/2020) — compensação pelo total dos valores concomitantes, vedado saldo negativo para o segurado
- IRDR 14/TRF4 (28/05/2018, trânsito 17/11/2021) — compensação por competência, limitada ao valor da mensalidade do julgado, vedada dedução de valores a maior na memória de cálculo
- AR 5020232-32.2019.4.04.0000 (TRF4, 3ª Seção, Rel. Roger Raupp Rios) — 7 balizas de proteção ao segurado no Tema 692 (mínimo existencial, contraditório prévio, vedação de desconto em benefício mínimo)
- Tema 317/TNU (18/09/2025) — mera menção a "dosimetria" no PPP não presume observância da NHO-01 ou NR-15, exige indicação expressa da norma
- PUIL 5001623-70.2022.4.02.5005/ES (TNU, julgado em 04/12/2024) — tese consolidada de reafirmação da DER administrativa para melhor benefício, com ao menos 6 precedentes TNU de 2025 confirmando (auditoria 03/10/2026)
- Processo 0003337-85.2017.4.03.6303 (TNU, 25/06/2025) — juros moratórios a partir da citação na reafirmação pré-ajuizamento

Fontes primárias para atualização
- STJ — https://processo.stj.jus.br/repetitivos/temas_repetitivos/
- STF — https://portal.stf.jus.br/jurisprudenciaRepercussao/
- TNU — https://www.cjf.jus.br/cjf/corregedoria-da-justica-federal/turma-nacional-de-uniformizacao/

## Módulo adicional (maio/2026) — Acumulação de Benefícios e EC 103/2019

Criado em maio/2026 o arquivo `references/acumulacao_ec103.md`, dedicado integralmente à acumulação de benefícios sob a Reforma da Previdência. Cobre o art. 24, caput e §§ 1º a 4º, da EC 103/2019, incluindo redutores progressivos, hipóteses fáticas (6 cenários), ADI 7051, Tema 1300, Tema 359, Temas 377 e 384, Tema 627, RE 1.510.285/DF AgR, Súmula 359/STF e controvérsia atualmente em construção na Primeira Turma do STF sobre direito adquirido em aposentadoria pré-reforma com pensão pós-reforma. Acionar este módulo sempre que o caso envolver acumulação de aposentadoria com pensão, acumulação de aposentadorias por cargos acumuláveis, ou aplicação de redutor pelo INSS em benefícios anteriores a 13/11/2019.

## Regra de ouro

Nenhuma petição, recurso ou peça processual previdenciária pode ser finalizada sem a consulta prévia aos precedentes aplicáveis catalogados nesta skill. A omissão de precedente vinculante favorável ao segurado é falha técnica. A não antecipação de precedente contrário é risco processual.

## MCPs da casa

Pesquisa obrigatória (Onda 169). Nenhuma norma, súmula, tema, enunciado ou acórdão citado nesta skill entra em peça, parecer ou orientação sem passar antes pelo MCP próprio, e nenhum MCP autoriza sozinho a marca [CONFERIDO]. O achado nasce [NÃO CONFIRMADO] e só sobe a [CONFERIDO] depois de lido na fonte oficial, na forma de `pesquisa-jurisprudencia-chrome`.

Legislação. O dispositivo se transcreve do MCP `normas`, por `obter_artigo` no identificador da norma e no número do artigo (exemplo, `lei-8213-1991` e `57`), lendo o campo `texto` e a última ocorrência de cada parágrafo, e a redação de outra época se lê por `redacao_na_data`. A IN 128/2022 se confere também pelo `norma_inss` do MCP `iurisprudencia`, que versiona parágrafo a parágrafo e já traz alterações ausentes da base local, como as da IN PRES/INSS 212/2026. Norma ausente das duas bases exige a fonte oficial a cada uso.

Jurisprudência. Tema, súmula e enunciado se conferem primeiro no catálogo `base-precedentes-catalogo-vinculantes` e no catálogo complementar da `auditoria-citacoes`, com atenção ao homônimo de outra corte. Enunciado do CRPS se lê em `enunciados_pleno_inss_crps`, na redação vigente e nas anteriores. Acórdão da TNU se localiza em `buscar_acordaos_tnu`. Acórdão do TRF3 e das Turmas Recursais se localiza em `buscar_acordaos_trf3`, na base local, e em `buscar_acordaos_trf3_jef`, consulta ao vivo. Ação civil pública que o INSS cumpre se lê no `norma_inss`, Portaria Conjunta 94/2024.

Acervo do escritório. O que o escritório já sustentou se lê no MCP `acervo`, por `buscar_tese_acervo`, `obter_trecho_acervo` e `precedentes_do_acervo`, cujo campo `corte` evita o homônimo. Detalhe em `base-acervo-escritorio`.

**Vedação.** O acervo existe para o advogado LER o que já sustentou. Reaproveitamento automático de texto de um cliente em peça de outro é VEDADO. O trecho é ponto de partida para redação nova, conferida contra os autos e contra a legislação vigente na data. O trecho é anonimizado, e o arquivo de origem não é.

Protocolo completo, coberturas e limites medidos em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".

Entrega no chat (Onda 171). O achado chega ao titular pela corrente e pelo órgão, sem número de processo, relator ou data, em até três parágrafos e com no máximo três dados concretos. A lista completa, com a marcação de cada item, vai em planilha anexa e na peça, na forma de `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.
