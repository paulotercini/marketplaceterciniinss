---
name: auditoria-ppp
description: "Auditoria técnica de PPP e análise de agentes nocivos para aposentadoria especial. Use SEMPRE que enviar PPP para análise, revisão ou enquadramento especial. Use quando mencionar analisar PPP, revisar PPP, tempo especial, aposentadoria especial, ruído, agente químico, hidrocarboneto, benzeno, tolueno, xileno, etilbenzeno, óleo mineral, OLUC, Tema 298, Tema 382, PUIL 5012678, tolueno via cutânea, tolueno Anexo 13, tolueno 78 ppm, ACGIH 20 ppm, TDI, campo 15.3, qualitativa vs quantitativa, absorção cutânea, NR-15, LINACH, cancerígeno, HPA, agente biológico, calor NHO-06, frio, Tema 323, vibração NHO-09, periculosidade art. 193 CLT, EPI eficaz, LTCAT, NHO-01, NHO-08, dosimetria, Comunicado CRPS 99/2025, Tema 174, Tema 317, Tema 170, PEDILEF 0001717, PEDILEF 0005459, Tema 132 TST, categoria profissional, conversão tempo especial. Metodologia OBRIGATÓRIA em toda auditoria. NÃO use para petições, laudos periciais ou consultas sem PPP concreto."
---

# Skill de Auditoria Técnica de PPP (Perfil Profissiográfico Previdenciário)

## Visão Geral

Esta skill realiza auditoria técnico-jurídica de Perfis Profissiográficos Previdenciários, verificando validade formal, enquadramento de agentes nocivos, adequação da metodologia de medição, eficácia de EPI/EPC, base documental (LTCAT/PPRA/PGR), e viabilidade do reconhecimento de tempo especial. O resultado é uma análise estruturada que identifica pontos fortes, fragilidades e estratégias para cada período documentado.

## Fluxo de Trabalho

1. Receba o PPP (PDF ou texto colado na conversa). Antes de pedir o arquivo, busque-o pelo conector do CRM (`documentos_caso` e `ler_documento`), na forma da Fase 0-CRM de `base-protocolo-operacional-escritorio`, seção 1 (Onda 189, 05.12.2026). Pede-se o anexo apenas quando o CRM não o devolver.
2. Havendo vários PPPs do mesmo segurado, analise-os em ordem cronológica.
3. Execute a auditoria período a período, pelos sete eixos abaixo.
4. Para cada agente, consulte a skill própria (seção "Checklist rápido por tipo de agente").
5. Apresente a análise na estrutura indicada abaixo.

## Regras Críticas

### Honestidade Radical
Se o PPP for tecnicamente sólido e não apresentar vícios, diga isso com clareza. Se o enquadramento for inviável para determinado período, declare sem rodeios. Não force enquadramentos inexistentes. Se houver controvérsia, identifique-a com precisão.

### Verificação de Fontes
Todos os fundamentos normativos devem ser verificados contra a legislação vigente. Nunca invente artigos, enunciados, súmulas, temas repetitivos ou precedentes. Se não houver base normativa, apresente o argumento como tese doutrinária ou posição minoritária, identificando o risco.

### Estilo
Análise técnica, organizada por período, em parágrafos curtos e conforme `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## Princípio Central. Análise por Período

O PPP documenta a história laboral em períodos distintos, cada um com seus próprios agentes, intensidades, metodologias e responsáveis técnicos. A auditoria NUNCA pode tratar o PPP como unidade homogênea. Cada período declarado no campo 13.1 (Lotação e Atribuição) deve ser analisado individualmente nos seguintes aspectos obrigatórios.

### Para cada período, verificar obrigatoriamente

**1. Agente nocivo declarado.** Identificar o agente e confrontar com os Anexos da NR-15 e com o Anexo IV do Decreto 3.048/99 (Regulamento da Previdência Social). Verificar se o agente consta na legislação vigente à época do período analisado.

**2. Enquadramento normativo.** Definir se o enquadramento se dá por categoria profissional (períodos até 28/04/1995), por agente nocivo qualitativo ou por agente nocivo quantitativo. Aplicar o limite de tolerância vigente à época conforme a evolução normativa (Decreto 53.831/64, Decreto 83.080/79, Decreto 2.172/97, Decreto 3.048/99, Decreto 4.882/2003).

**3. Metodologia e técnica utilizada (CAMPO 15.5).** Este campo costuma decidir a auditoria. A NR-15 é norma regulamentadora e não descreve, por si, a técnica de medição. A indicação isolada de "NR-15" no campo 15.5 significa que o PPP não demonstrou a obtenção do NEN, mas não permite presumir que a medição foi pontual. A dosimetria pode ser realizada com parâmetros da NR-15 (Q=5, NLI=85) ou da NHO-01 (Q=3, NLI=80), e o instrumento não determina a norma. Verificar se a técnica declarada é adequada ao agente e ao período normativo. Para ruído desde 19/11/2003, na via administrativa, considerar os quatro registros aceitos pela Nota 00792/2025/CONJUR-MPS/CGU/AGU, divulgada pelo Comunicado CRPS 99/2025 e transcrita no Acórdão 9955/2026 da 4ª CaJ (NHO-01 isolada, com presunção de NEN; NEN isolado; NEN com NHO-01; NR-15 com NEN expresso). Na via judicial, a menção à NHO-01 ou à NR-15 gera presunção relativa de regularidade (Tema 174 da TNU; PUIL 0001717-22.2019.4.03.6318/SP). O Tema 317 da TNU (18/09/2025) exige a indicação expressa da norma; "dosimetria" ou "dosímetro" não bastam. Cenários e estratégia em `base-especial-ruido`.

**4. Intensidade/concentração declarada (CAMPO 15.4).** Verificar a grandeza registrada. Para ruído, distinguir entre NPS (Nível de Pressão Sonora, medição pontual), LAVG/NE (Nível Médio, dosimetria não normalizada) e NEN (Nível de Exposição Normalizado, dosimetria normalizada para 480 minutos). Confrontar com o limite de tolerância vigente. **Sempre que o ruído estiver entre 82 e 85 dB(A), verificar a jornada efetiva do trabalhador (contratual + horas extras habituais). Se a jornada efetiva exceder 480 minutos e o valor não for NEN, calcular a normalização pela fórmula da NHO-01 com fator 10 (NEN = NE + 10 × log₁₀(TE/480)). Demonstrar complementarmente pela lógica C/T da NR-15 Anexo 1. Quando o LAVG estiver na faixa de 82 a 85 dB(A), verificar obrigatoriamente a existência de horas extras habituais nos contracheques, pois a jornada efetiva pode alterar decisivamente o NEN.** Fórmula e prova da jornada em `base-especial-ruido/references/CENARIOS-ENQUADRAMENTO.md`, cenário 5.

**5. EPI e EPC (CAMPOS 15.6 e 15.7).** Analisar as declarações sobre eficácia de equipamentos de proteção. Aplicar o Tema 555 do STF (ARE 664.335), o Tema 1090 do STJ e a IN 128/2022, art. 291 (`base-especial-epi`). Identificar preenchimento ambíguo (asteriscos, campos em branco, "N.A." sem justificativa).

**5-A. Agentes biológicos em ambiente hospitalar (Tema 383 da TNU, PEDILEF 1004356-32.2019.4.01.3802/MG, julgado em 24/09/2026).** Ler juntos o setor (campo 13.3), a profissiografia (campo 14.2), o código de ocorrência da GFIP (campo 13.7) e o campo 15.9. Setor crítico, ala infectocontagiosa ou procedimento gerador de aerossol atrai o item I, e o EPI eficaz do campo 15.7 deixa de obstar a especialidade. Código 04 no campo 13.7 é declaração da empregadora de exposição com aposentadoria aos 25 anos, contraditória com o EPI eficaz. Fora do item I, apontar os fundamentos de impugnação específica do Tema 213/TNU (item II). Setor ou procedimento omitido gera o pedido P8 da `retificacao-ppp`. Roteiro em `base-tema383-tnu-fundacentro-epi-biologicos`, seção 0.

**6. Base documental (LTCAT/PPRA/PGR).** Identificar qual documento ambiental embasa o PPP para cada período. Verificar retroatividade, lacunas temporais e coerência entre o programa ambiental declarado e o período coberto.

**7. Responsável técnico (CAMPO 16).** Verificar habilitação profissional, registro no conselho de classe e coerência do período de responsabilidade com o período analisado.

## Estrutura da Análise

A análise apresentada ao usuário deve conter, obrigatoriamente, as seguintes seções.

### 1. IDENTIFICAÇÃO DO SEGURADO E DO VÍNCULO
Nome, CPF, empresa, CNPJ, data de admissão, data de saída (ou vínculo ativo), data de emissão do PPP.

### 2. SÍNTESE DOS PERÍODOS
Tabela obrigatória (Onda 189, 05.12.2026), logo depois da identificação, com uma linha por período e por agente, nestas colunas:

| Período | Setor e cargo | Agente (código do Anexo IV) | Intensidade ou concentração (campo 15.4) | Técnica (campo 15.5: NHO 01, NEN, NR-15 Anexo n) | Limite de tolerância vigente no período | Acima do limite? | EPI eficaz declarado | Responsável técnico no período | Resultado provável |
|---|---|---|---|---|---|---|---|---|---|

O limite de tolerância segue a norma do período. Para ruído, acima de 80 dB(A) até 05/03/1997, acima de 90 dB(A) de 06/03/1997 a 18/11/2003 e NEN acima de 85 dB(A) desde 19/11/2003, com NHO 01 ou NR-15 e NEN a partir de 19/11/2003 (Tema 174/TNU) [CONFERIDO em `base-especial-ruido`, tabela de limites, e no Anexo IV do Decreto 3.048/99, código 2.0.1, redação do Decreto 4.882/2003]. Antes de aplicar o limite de outro agente, conferi-lo na skill própria do agente e marcar [CONFERIDO]; sem conferência, a célula traz "Não localizado".

O "Resultado provável" de cada linha é "sim", "não" ou "duvidoso". No relatório no chat a tabela é admitida, porque as preferências do titular permitem tabela para comparar valores e períodos.

### 3. ANÁLISE PERÍODO A PERÍODO
Desde a Onda 189, esta seção aprofunda apenas as linhas da tabela da seção 2 com resultado "não" ou "duvidoso"; a linha "sim" fica na tabela. Para cada período aprofundado, em subseções separadas, apresentar os sete eixos obrigatórios descritos acima. O eixo da metodologia nunca pode ser omitido, mesmo quando o enquadramento se dá por outra via (como categoria profissional).

### 4. ANÁLISE DE EPI/EPC
Seção consolidada sobre a eficácia declarada de equipamentos de proteção, incluindo a aplicação do Tema 555/STF e a identificação de preenchimento ambíguo.

### 5. VÍCIOS FORMAIS E DEFICIÊNCIAS
Lista de todos os vícios formais identificados, com indicação de gravidade (impeditivo, relevante, menor) e recomendação de correção.

### 6. QUADRO-RESUMO DA ESPECIALIDADE
Tabela consolidada com todos os períodos, agente de enquadramento, resultado (especial ou não), fundamento normativo e observações.

### 7. ESTRATÉGIA E RECOMENDAÇÕES
Avaliação global dos PPPs e orientações objetivas, incluindo necessidade de retificação pela empresa, solicitação de cópia do LTCAT, lacunas de tempo de contribuição que impactam a contagem, e definição do melhor caminho (aposentadoria especial integral vs. conversão de tempo especial em comum).

## Quando houver múltiplos PPPs

Se o usuário apresentar mais de um PPP do mesmo segurado, a análise deve seguir a ordem cronológica dos vínculos. Ao final, apresentar um quadro-resumo consolidado de todos os períodos de todos os PPPs, com a contagem total de tempo especial reconhecível e a identificação das lacunas.

## Enquadramento de Agentes Nocivos por Período

**Até 28/04/1995.** Categoria profissional (Decretos 53.831/64 e 83.080/79) ou agente nocivo, sem exigência de permanência (`base-especial-categoria-profissional-pre1995`). Ruído e calor exigem medição desde sempre.

**De 29/04/1995 a 05/03/1997.** Agente nocivo dos quadros dos Decretos 53.831/64 e 83.080/79, com formulário.

**De 06/03/1997 a 02/12/1998.** Agente do Anexo IV do Decreto 2.172/97 ou 3.048/99, com laudo. O EPI apenas é considerado em demonstrações ambientais emitidas a partir de 03/12/1998 (IN 128/2022, art. 291).

**A partir de 03/12/1998.** Avaliação qualitativa ou quantitativa conforme a NR-15. EPI analisado pelo Tema 1090 do STJ, salvo ruído (Tema 555 do STF) e as exceções de `base-especial-epi`.

**Cancerígenos do Grupo 1 da LINACH** (Portaria Interministerial 9/2014). Avaliação qualitativa e EPI irrelevante (Tema 170 da TNU). Na via administrativa, a IN 128/2022, art. 298, aplica a avaliação qualitativa aos agentes com CAS e constantes do Anexo IV, para períodos desde 08/10/2014 (§ 1º), e admite a descaracterização por medidas de controle para períodos desde 01/07/2020 (inciso III e § 2º). Ponto controvertido a enfrentar com o Tema 170.

## Recorte do ruído por faixa de limite (Claude Science)

Período de ruído se recorta pelas faixas de limite (até 05/03/1997, 06/03/1997 a 18/11/2003, desde 19/11/2003) antes do enquadramento, com tabela por subperíodo, origem de cada medição, metodologia e NEN, na forma de `base-especial-ruido`, seção "Recorte por faixa de limite". Regra geral do Claude Science (onde a conta roda, transcrição da fonte, anexação ao CRM e limite de uso) em `base-protocolo-operacional-escritorio`, seção 6.

## Checklist Rápido por Tipo de Agente

**Agentes químicos**, consultar `base-especial-agentes-quimicos` e, para tolueno, `base-tolueno-tema-382-tnu-via-cutanea`. Verificar nome técnico no campo 15.3 (Tema 298/TNU exige especificação), via de absorção (cutânea = Anexo 13 NR-15 = qualitativo), classificação LINACH (Grupo 1 = qualitativo + EPI irrelevante), intensidade no campo 15.4 já descontada a atenuação do EPI (vício de registro), técnica no campo 15.5.

**Agentes biológicos**, consultar `base-especial-agentes-biologicos` e `base-tema383-tnu-fundacentro-epi-biologicos`. Basta a probabilidade da exposição, em caráter indissociável da prestação do serviço (Tema 211 da TNU).

**Calor**, consultar `base-especial-calor-nho06`. Tema 323 da TNU (taxa metabólica média ponderada em kcal/h). Verificar regime de trabalho e metodologia do período.

**Frio**, consultar `base-especial-frio-camara-frigorifica`. Código 1.1.2 do Decreto 53.831/64 e do Anexo I do Decreto 83.080/79, até 05/03/1997 (IN 128/2022, art. 301); o Anexo IV não prevê o frio, e depois a via é a perícia (Súmula 198 do TFR).

**Vibração**, consultar `base-especial-vibracao` (código 2.0.2 do Anexo IV; critérios do Anexo 8 da NR-15 por período).

**Periculosidade**, consultar `base-especial-eletricidade-periculosidade` (Tema 534 do STJ) e `base-especial-periculosidade-motociclista-nr16-anexov`. Após 13/11/2019, o art. 201, § 1º, II, da CF não menciona a periculosidade.

## Interação com Outras Skills

Quando a questão do EPI for determinante para o enquadramento ou a análise do PPP revelar deficiências que poderiam levar a julgamento antecipado desfavorável, consultar a skill `defesa-probatoria-especial` para fundamentação sobre hipóteses excepcionais do Tema 1090/STJ, ônus da prova, impugnação de EPI e estratégia de produção de prova (cerceamento de defesa, perícia por similaridade, prova testemunhal).

Quando a análise revelar necessidade de peticionamento, orientar o usuário a acionar a skill `peticao-previdenciaria` para a redação da peça processual.

Quando a análise do PPP for feita no contexto de auditoria de sentença ou acórdão, a skill `base-auditoria-adversarial-decisao-judicial` deve ser consultada em conjunto.

Quando o segurado for menor de idade no período analisado, registrar a fundamentação sobre a vedação constitucional que protege o trabalhador (art. 7º, XXXIII, CF/88) e a jurisprudência consolidada de que a proibição não pode prejudicar o segurado.

## Precedentes Recentes sobre PPP (2024-2026)

**PUIL 0005459-58.2020.4.03.6338 (TNU, Rel. Juiz Federal Rodrigo Rigamonte Fonseca, disponibilizado em 23/10/2025).** Tese: "a inexistência de insurgência do INSS ou a impugnação genérica quanto à existência de vícios formais no PPP não é suficiente, por si só, para desconstituir o seu valor probante; para tanto, é necessária a impugnação apta a incutir no julgador dúvida objetiva quanto à sua idoneidade". O caso tratava de PPP sem carimbo e sem procuração do subscritor.

**Tema 132 do TST (IRR, RR-219-62.2024.5.12.0050, Tribunal Pleno, reafirmação de jurisprudência, afetado em 16/05/2025).** A pretensão de retificação e entrega do PPP tem natureza declaratória e não prescreve (CLT, art. 11, § 1º). Alternativa quando o empregador nega ou distorce o PPP. Os efeitos financeiros do PPP retificado seguem o Tema 1124 do STJ (`tema-1124-instrucao-administrativa`).

**Natureza do PPP.** O PPP é declaração do empregador sobre fato (CPC, art. 408, parágrafo único). O empregador tem interesse contrário ao reconhecimento, porque a especialidade majora a contribuição do art. 57, § 6º, da Lei 8.213/91. Por isso a anotação de EPI eficaz ou de agente abaixo do limite admite prova em contrário.

**Tema 1291 do STJ (REsp 2.163.429/RS, 1ª Seção, Rel. Min. Gurgel de Faria, j. 10/09/2025).** O contribuinte individual não cooperado tem direito ao reconhecimento do tempo especial após a Lei 9.032/95 (tese literal no `base-precedentes-catalogo-vinculantes`). O PPP não é o único meio admissível para CI não cooperado. Comprovação alternativa por laudos técnicos, NF de serviço, contratos e declarações de empresas contratantes. Impacto na auditoria de PPP: quando o segurado for CI autônomo (profissional liberal, prestador de serviço), a ausência de PPP formal não é óbice ao enquadramento especial. Acionar `defesa-probatoria-especial` (Parte IV) e `contribuinte-individual-in128` para enquadramento do CI.

**Ruído na via administrativa e na judicial.** Pela Nota 00792/2025/CONJUR-MPS/CGU/AGU (Despacho 00301/2025, divulgada pelo Comunicado CRPS 99/2025), o CRPS aceita a NR-15 apenas com NEN expresso; no JEF, a menção à NR-15 gera presunção relativa (PUIL 0001717). A diferença pesa na escolha da via, à luz do Tema 1124 do STJ. Consultar a skill `tempo-especial-peticoes-por-rito` para definição da via adequada.

## Formulário e layout

Formulários anteriores ao PPP (SB-40, DISES-BE 5235, DSS-8030, DIRBEN-8030) e mudanças de layout do PPP em `base-especial-ppp-mudanca-layout-historico`. Retificação em `retificacao-ppp`.

## PPP e laudo do profissional autônomo

Recorrente em dentista, médico e demais contribuintes individuais com consultório próprio. O INSS recusa o PPP alegando que foi emitido pelo próprio interessado.

Resposta conferida no TRF3. O PPP e o laudo elaborados no próprio consultório são prova VÁLIDA (ApCiv 5000935-20.2020.4.03.6115, 7ª Turma, j. 27/02/2026). Somar a presunção de veracidade do PPP (STJ, Pet 10.262/RS), a validade do laudo extemporâneo (Súmula 68 da TNU), a irrelevância da ausência de código GFIP e a irrelevância do custeio (ARE 664.335), todos aplicados na ApelRemNec 5002311-80.2020.4.03.6102 (7ª Turma, j. 11/05/2026). A autodeclaração da Portaria 450/2020 é exigência administrativa e não se transporta para o juízo. Fichas em `base-especial-agentes-biologicos/references/ODONTOLOGIA-JURISPRUDENCIA-TRF3-TRF4.md`.

## Extensão

O relatório de auditoria tem até duas páginas, com os achados em ordem de gravidade. O que não muda o enquadramento fica de fora. Antes de escrever, nomear em uma frase o ponto que decide; entra apenas o dado que o prova. Regra 10 do protocolo e `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## Redação da peça neste tema

Ao transpor esta matéria para peça, seguir o bloco "Aposentadoria especial" de `peticao-previdenciaria/references/REDACAO-POR-ESPECIE.md`, que traz os pares de redação genérica e precisa fixados pelo titular. A fórmula é afirmar o fato, localizar a prova por ID, explicar a relevância e formular a consequência, em parágrafos de três a quatro linhas e sem adjetivo de intensidade.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `trf3`, `iurisprudencia` e `acervo` antes da redação, com as decisões paradigma como controle da tese e [NÃO CONFIRMADO] para o que não for lido na fonte oficial, na forma de `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".

## Juízo de Catanduva

Para o juízo, "a prova do enquadramento especial das atividades laborais é procedida pela apresentação dos formulários de PPP", e o erro do formulário se discute na Justiça do Trabalho. A auditoria confere a assinatura de quem tem poderes, o responsável técnico em todo o período, a técnica de medição do ruído e a eficácia do EPI anotada, porque esses quatro pontos decidiram as improcedências do corpus. Detalhe em `base-juizo-catanduva/references/BLOCOS-ESPECIAL-PROCESSO.md`, seções 2 a 6.
