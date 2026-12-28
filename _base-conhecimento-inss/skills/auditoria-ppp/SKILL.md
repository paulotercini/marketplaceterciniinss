---
name: auditoria-ppp
description: "Auditoria técnica de PPP e análise de agentes nocivos para aposentadoria especial. Use SEMPRE que enviar PPP para análise, revisão ou enquadramento especial. Use quando mencionar analisar PPP, revisar PPP, tempo especial, aposentadoria especial, ruído, agente químico, hidrocarboneto, benzeno, tolueno, xileno, etilbenzeno, óleo mineral, OLUC, Tema 298, Tema 382, PUIL 5012678, tolueno via cutânea, tolueno Anexo 13, qualitativa vs quantitativa, absorção cutânea, NR-15, LINACH, cancerígeno, HPA, agente biológico, calor NHO-06, frio, Tema 323, vibração NHO-09, periculosidade art. 193 CLT, EPI eficaz, LTCAT, NHO-01, NHO-08, dosimetria, Comunicado CRPS 99/2025, Tema 174, Tema 317, Tema 170, PEDILEF 0001717, PEDILEF 0005459, Tema 132 TST, categoria profissional, conversão tempo especial. Use também, mesmo sem PPP, para saber onde um agente ou período é aceito (tabela por instância, INSS, CRPS, Catanduva, Turmas Recursais, TNU, TRF3). NÃO use para petições ou laudos periciais."
---

# Skill de Auditoria Técnica de PPP (Perfil Profissiográfico Previdenciário)

## Visão Geral

Esta skill realiza auditoria técnico-jurídica de Perfis Profissiográficos Previdenciários, verificando validade formal, enquadramento de agentes nocivos, adequação da metodologia de medição, eficácia de EPI/EPC, base documental (LTCAT/PPRA/PGR), e viabilidade do reconhecimento de tempo especial. O resultado é uma análise estruturada que identifica pontos fortes, fragilidades e estratégias para cada período documentado.

## Fluxo de Trabalho

1. Leia este SKILL.md completamente
2. Leia `references/CHECKLIST.md` para obter o checklist completo de auditoria
3. Leia `references/FUNDAMENTOS-METODOLOGIA.md` para obter os fundamentos normativos sobre metodologia, enquadramento e limites de tolerância
4. Receba o PPP (PDF ou texto colado na conversa)
5. Se houver múltiplos PPPs do mesmo segurado, analise-os em sequência cronológica
6. Execute a auditoria conforme o checklist, período a período
7. Quando identificar agente químico, leia `references/AGENTES-QUIMICOS.md`
8. Quando identificar agente biológico, calor, frio, vibração ou periculosidade, leia `references/AGENTES-BIOLOGICOS-FISICOS.md`
9. Monte a tabela do caso, com a posição de cada instância sobre cada período, conforme `references/TABELA-DO-CASO.md`. Ela sai da matriz `references/MATRIZ-ACEITACAO-AGENTES.json` pelo programa `scripts/tabela_caso.py`
10. Apresente a análise estruturada conforme a seção "Estrutura da Análise" abaixo

## Regras Críticas

### Dois-pontos
Dois-pontos só antes de citação literal ou de enumeração de pedidos ou requisitos, e nunca antes de miniconclusão. O complemento lógico entra no mesmo período por conectivo ou subordinação, sem picar o texto em frases soltas (Onda 163).

### Honestidade Radical
Se o PPP for tecnicamente sólido e não apresentar vícios, diga isso com clareza. Se o enquadramento for inviável para determinado período, declare sem rodeios. Não force enquadramentos inexistentes. Se houver controvérsia, identifique-a com precisão.

### Verificação de Fontes
Todos os fundamentos normativos devem ser verificados contra a legislação vigente. Nunca invente artigos, enunciados, súmulas, temas repetitivos ou precedentes. Se não houver base normativa, apresente o argumento como tese doutrinária ou posição minoritária, identificando o risco.

### Tom e Estilo
A análise deve ser contundente, técnica e persuasiva. Opiniões firmes sem hesitação. Parágrafos curtos. Organização lógica por período.

## Princípio Central — Análise por Período

O PPP documenta a história laboral em períodos distintos, cada um com seus próprios agentes, intensidades, metodologias e responsáveis técnicos. A auditoria NUNCA pode tratar o PPP como unidade homogênea. Cada período declarado no campo 13.1 (Lotação e Atribuição) deve ser analisado individualmente nos seguintes aspectos obrigatórios.

### Para cada período, verificar obrigatoriamente

**1. Agente nocivo declarado** — Identificar o agente e confrontar com os Anexos da NR-15 e com o Anexo IV do Decreto 3.048/99 (Regulamento da Previdência Social). Verificar se o agente consta na legislação vigente à época do período analisado.

**2. Enquadramento normativo** — Definir se o enquadramento se dá por categoria profissional (períodos até 28/04/1995), por agente nocivo qualitativo ou por agente nocivo quantitativo. Aplicar o limite de tolerância vigente à época conforme a evolução normativa (Decreto 53.831/64, Decreto 83.080/79, Decreto 2.172/97, Decreto 3.048/99, Decreto 4.882/2003).

**3. Metodologia e técnica utilizada (CAMPO 15.5)** — Este é o eixo mais negligenciado e mais determinante da auditoria. A NR-15 NÃO é técnica de medição, é norma regulamentadora. A indicação isolada de "NR-15" no campo 15.5 significa que o PPP não demonstrou a obtenção do NEN, mas não permite presumir que a medição foi pontual. A dosimetria pode ser realizada com parâmetros da NR-15 (Q=5, NLI=85) ou da NHO-01 (Q=3, NLI=80), e o instrumento não determina a norma. Verificar se a técnica declarada é adequada ao agente e ao período normativo. Para ruído em períodos a partir de 19/11/2003, aplicar os quatro cenários do Comunicado CRPS 99/2025 (Cenário 1 — NHO-01 isolada, presume NEN; Cenário 2 — NEN isolado; Cenário 3 — NEN + NHO-01; Cenário 4 — NR-15 com NEN expresso). Na via judicial, a menção à NR-15 gera presunção relativa de regularidade (Tema 174/TNU, PEDILEF 0001717, novembro/2025). O Tema 317/TNU (setembro/2025) exige indicação expressa da norma, não bastando a menção a "dosimetria" ou "dosímetro". Consultar obrigatoriamente o arquivo `references/FUNDAMENTOS-METODOLOGIA.md` para os critérios de adequação e a estratégia por cenário.

**4. Intensidade/concentração declarada (CAMPO 15.4)** — Verificar a grandeza registrada. Para ruído, distinguir entre NPS (Nível de Pressão Sonora, medição pontual), LAVG/NE (Nível Médio, dosimetria não normalizada) e NEN (Nível de Exposição Normalizado, dosimetria normalizada para 480 minutos). Confrontar com o limite de tolerância vigente. **Sempre que o ruído estiver entre 82 e 85 dB(A), verificar a jornada efetiva do trabalhador (contratual + horas extras habituais). Se a jornada efetiva exceder 480 minutos e o valor não for NEN, calcular a normalização pela fórmula da NHO-01 com fator 10 (NEN = NE + 10 × log₁₀(TE/480)). Demonstrar complementarmente pela lógica C/T da NR-15 Anexo 1. Quando o LAVG estiver na faixa de 82 a 85 dB(A), verificar obrigatoriamente a existência de horas extras habituais nos contracheques, pois a jornada efetiva pode alterar decisivamente o NEN.** Consultar a seção 2.6 do arquivo `references/FUNDAMENTOS-METODOLOGIA.md` para a fórmula, critérios de aplicação, identificação de grandezas e comprovação de jornada efetiva.

**5. EPI e EPC (CAMPOS 15.6 e 15.7)** — Analisar as declarações sobre eficácia de equipamentos de proteção. Aplicar o Tema 555/STF (ARE 664.335). Identificar preenchimento ambíguo (asteriscos, campos em branco, "N.A." sem justificativa).

**5-A. Agentes biológicos em ambiente hospitalar (Tema 383/TNU, julgado em 24/09/2026)** — Ler juntos o setor (campo 13.3), a profissiografia (campo 14.2), o código de ocorrência da GFIP (campo 13.7) e o campo 15.9. Setor crítico, ala infectocontagiosa ou procedimento gerador de aerossol atrai o item I, e o EPI eficaz do campo 15.7 deixa de obstar a especialidade. Código 04 no campo 13.7 é declaração da empregadora de exposição com aposentadoria aos 25 anos, contraditória com o EPI eficaz. Fora do item I, apontar os fundamentos de impugnação específica do Tema 213/TNU (item II). Setor ou procedimento omitido gera o pedido P8 da `retificacao-ppp`. Roteiro em `base-tema383-tnu-fundacentro-epi-biologicos`, seção 0. Em limpeza, higienização, copa ou lavanderia hospitalar, a falta de contato direto com paciente infectado não afasta a especialidade (PUIL 5001532-42.2024.4.04.7110/RS da TNU, j. 24/11/2026); conferir se o campo 14.2 descreve a tarefa e se o campo 15.3 registra o agente, e pedir retificação quando a profissiografia for genérica.

**6. Base documental (LTCAT/PPRA/PGR)** — Identificar qual documento ambiental embasa o PPP para cada período. Verificar retroatividade, lacunas temporais e coerência entre o programa ambiental declarado e o período coberto.

**7. Responsável técnico (CAMPO 16)** — Verificar habilitação profissional, registro no conselho de classe e coerência do período de responsabilidade com o período analisado.

## Estrutura da Análise

A análise apresentada ao usuário deve conter, obrigatoriamente, as seguintes seções.

### 1. IDENTIFICAÇÃO DO SEGURADO E DO VÍNCULO
Nome, CPF, empresa, CNPJ, data de admissão, data de saída (ou vínculo ativo), data de emissão do PPP.

### 2. SÍNTESE DOS PERÍODOS
Quadro-resumo de todos os períodos declarados no PPP, com cargo, função, setor, agente nocivo e intensidade.

### 3. ANÁLISE PERÍODO A PERÍODO
Para cada período, em subseções separadas, apresentar os sete eixos obrigatórios descritos acima. O eixo da metodologia nunca pode ser omitido, mesmo quando o enquadramento se dá por outra via (como categoria profissional).

### 4. ANÁLISE DE EPI/EPC
Seção consolidada sobre a eficácia declarada de equipamentos de proteção, incluindo a aplicação do Tema 555/STF e a identificação de preenchimento ambíguo.

### 5. VÍCIOS FORMAIS E DEFICIÊNCIAS
Lista de todos os vícios formais identificados, com indicação de gravidade (impeditivo, relevante, menor) e recomendação de correção.

### 6. QUADRO-RESUMO DA ESPECIALIDADE
Tabela consolidada com todos os períodos, agente de enquadramento, resultado (especial ou não), fundamento normativo e observações.

### 7. POSIÇÃO DE CADA INSTÂNCIA
Tabela do caso, obrigatória em toda auditoria, com uma linha por instância e uma coluna por período. Roteiro em `references/TABELA-DO-CASO.md`.

### 8. ESTRATÉGIA E RECOMENDAÇÕES
Avaliação global dos PPPs e orientações objetivas, incluindo necessidade de retificação pela empresa, solicitação de cópia do LTCAT, lacunas de tempo de contribuição que impactam a contagem, e definição do melhor caminho (aposentadoria especial integral vs. conversão de tempo especial em comum).

## Quando houver múltiplos PPPs

Se o usuário apresentar mais de um PPP do mesmo segurado, a análise deve seguir a ordem cronológica dos vínculos. Ao final, apresentar um quadro-resumo consolidado de todos os períodos de todos os PPPs, com a contagem total de tempo especial reconhecível e a identificação das lacunas.

## Enquadramento de Agentes Nocivos por Período

**Até 05/03/1997** — Enquadramento por categoria profissional (Decretos 53.831/64 e 83.080/79) ou por agente nocivo com avaliação qualitativa. Mera presença no ambiente basta.

**De 06/03/1997 a 02/12/1998** — Agente nocivo conforme Anexo IV do Decreto 2.172/97 ou 3.048/99. Não se exige avaliação quantitativa nem se considera eficácia do EPI para agentes químicos (PEDILEF 5001032-41.2022.4.04.7014/PR, TNU).

**A partir de 03/12/1998** — Regime pleno. Qualitativa ou quantitativa conforme NR-15. EPI relevante, exceto para agentes com presunção de ineficácia.

**Exceção permanente — Cancerígenos Grupo 1 LINACH** — Independentemente do período pós-06/03/1997, agentes do Grupo 1 da LINACH (Portaria Interministerial 09/2014) são sempre de avaliação qualitativa. EPI irrelevante. Art. 68, §4º, Decreto 3.048/99; art. 298, III, IN 128/2022.

## Checklist Rápido por Tipo de Agente

**Agentes Químicos** — consultar `references/AGENTES-QUIMICOS.md`. Verificar nome técnico no campo 15.3 (Tema 298/TNU exige especificação), via de absorção (cutânea = Anexo 13 NR-15 = qualitativo), classificação LINACH (Grupo 1 = qualitativo + EPI irrelevante), curva de atenuação no campo 15.4 (valor já descontado = vício, viola Tema 555/STF), técnica no campo 15.5.

**Agentes Biológicos** — consultar `references/AGENTES-BIOLOGICOS-FISICOS.md`. Não se exige exposição permanente. Basta risco potencial de contaminação superior ao risco geral, em caráter indissociável da prestação do serviço (Tema 211/TNU).

**Calor** — consultar `references/AGENTES-BIOLOGICOS-FISICOS.md`. Tese trifásica do Tema 323/TNU. Verificar regime de trabalho e taxa de metabolismo.

**Frio** — consultar `references/AGENTES-BIOLOGICOS-FISICOS.md`. Código 1.0.4 Anexo IV Decreto 3.048/99. Câmaras frigoríficas.

**Vibração** — consultar `references/AGENTES-BIOLOGICOS-FISICOS.md`. Vácuo normativo de 06/03/1997 a 13/08/2014 permite enquadramento qualitativo.

**Periculosidade** — consultar `references/AGENTES-BIOLOGICOS-FISICOS.md`. PUIL TNU admite após 05/03/1997. Tensão com EC 103/2019 após 13/11/2019.

## Interação com Outras Skills

Quando a questão do EPI for determinante para o enquadramento ou a análise do PPP revelar deficiências que poderiam levar a julgamento antecipado desfavorável, consultar a skill `defesa-probatoria-especial` para fundamentação sobre hipóteses excepcionais do Tema 1090/STJ, ônus da prova, impugnação de EPI e estratégia de produção de prova (cerceamento de defesa, perícia por similaridade, prova testemunhal).

Quando a análise revelar necessidade de peticionamento, orientar o usuário a acionar a skill `peticao-previdenciaria` para a redação da peça processual.

Quando a análise do PPP for feita no contexto de auditoria de sentença ou acórdão, a skill `base-auditoria-adversarial-decisao-judicial` deve ser consultada em conjunto.

Quando o segurado for menor de idade no período analisado, registrar a fundamentação sobre a vedação constitucional que protege o trabalhador (art. 7º, XXXIII, CF/88) e a jurisprudência consolidada de que a proibição não pode prejudicar o segurado.

## Precedentes Recentes sobre PPP (2024-2026)

**PEDILEF 0005459 (TNU, outubro/2025)** — PPP sem carimbo e sem procuração. Impugnação genérica do INSS não desconstituiu o valor probante. O PPP dispensa carimbo quando há identificação do representante legal ou preposto (art. 281 §§1º e 2º IN 128/2022). Ônus invertido — cabe ao INSS demonstrar vícios específicos.

**Tema 132/TST (IRR, j. 16/05/2025)** — A pretensão de retificação e entrega do PPP é imprescritível. Alternativa quando o empregador nega ou distorce o PPP. Se PPP retificado pela Justiça do Trabalho for apresentado ao INSS antes da ação previdenciária, efeitos financeiros retroagem à DER pelo Tema 1124/STJ.

**Natureza jurídica do PPP (Resolução 21/2014 CRPS; auditoria 03/10/2026, retirado o Tema 213/TNU, que trata só da informação de EPI no PPP)** — O PPP não goza de presunção legal nem lógica de veracidade. É declaração sobre ciência de fato (art. 408 parágrafo único CPC). O paradoxo é que o direito do segurado depende de prova produzida pela empresa que terá carga tributária majorada caso o direito seja reconhecido.

**Tema 1291/STJ (REsp 2.163.429/RS, 1ª Seção, Rel. Min. Gurgel de Faria, j. 10/09/2025)** — O CI não cooperado tem direito à aposentadoria especial. Art. 64 do Decreto 3.048/99 declarado ilegal na parte restritiva. O PPP não é o único meio admissível para CI não cooperado. Comprovação alternativa por laudos técnicos, NF de serviço, contratos e declarações de empresas contratantes. Impacto na auditoria de PPP: quando o segurado for CI autônomo (profissional liberal, prestador de serviço), a ausência de PPP formal não é óbice ao enquadramento especial. Acionar `defesa-probatoria-especial` (Parte IV) e `contribuinte-individual-in128` para enquadramento do CI.

**Divergência CRPS/Judiciário sobre NEN** — A divergência entre Comunicado CRPS 99/2025 (exige demonstração da grandeza NEN) e a via judicial (Tema 174/TNU, presunção relativa de regularidade da menção à NR-15) é estrutural e impacta diretamente a escolha entre via administrativa e judicial à luz do Tema 1124/STJ. Consultar a skill `tempo-especial-peticoes-por-rito` para definição da via adequada.

## Referências

- `references/TABELA-DO-CASO.md`: roteiro da tabela com a posição de cada instância, para todo caso e para a pergunta sem PPP

Antes de realizar a auditoria, leia obrigatoriamente os seguintes arquivos.

- `references/CHECKLIST.md` — Checklist completo de auditoria ponto a ponto, organizado por seção do PPP
- `references/FUNDAMENTOS-METODOLOGIA.md` — Fundamentos normativos sobre metodologia de medição, evolução dos limites de tolerância, enquadramento por categoria profissional e agentes nocivos
- `references/AGENTES-QUIMICOS.md` — Análise especializada de agentes químicos (hidrocarbonetos, benzeno, óleos minerais, OLUC, HPA, Anexo 13, LINACH, frentista, mecânico)
- `references/AGENTES-BIOLOGICOS-FISICOS.md` — Análise especializada de agentes biológicos, calor, frio, vibração e periculosidade

## PPP e laudo do profissional autônomo (Onda 108)

Recorrente em dentista, médico e demais contribuintes individuais com consultório próprio. O INSS recusa o PPP alegando que foi emitido pelo próprio interessado.

Resposta conferida no TRF3. O PPP e o laudo elaborados no próprio consultório são prova VÁLIDA (ApCiv 5000935-20.2020.4.03.6115, 7ª Turma, j. 27/02/2026). Somar a presunção de veracidade do PPP (STJ, Pet 10.262/RS), a validade do laudo extemporâneo (Súmula 68 da TNU), a irrelevância da ausência de código GFIP e a irrelevância do custeio (ARE 664.335), todos aplicados na ApelRemNec 5002311-80.2020.4.03.6102 (7ª Turma, j. 11/05/2026). A autodeclaração da Portaria 450/2020 é exigência administrativa e não se transporta para o juízo. Fichas em `base-especial-agentes-biologicos/references/ODONTOLOGIA-JURISPRUDENCIA-TRF3-TRF4.md`.

## Extensão

Teto de o relatório de auditoria, 2 páginas, achados em ordem de gravidade, e o que não muda o enquadramento não entra. Declarado antes de redigir, aferido no arquivo gerado, e documento que estoura volta para o corte com lista do que saiu. Antes de escrever, nomear em uma frase o ponto que decide, e só o dado que o prova entra. Regra 10 do protocolo e `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## Redação da peça neste tema

Ao transpor esta matéria para peça, seguir o bloco "Aposentadoria especial" de `peticao-previdenciaria/references/REDACAO-POR-ESPECIE.md`, que traz os pares de redação genérica e precisa fixados pelo titular. A fórmula é afirmar o fato, localizar a prova por ID, explicar a relevância e formular a consequência, em parágrafos de três a quatro linhas e sem adjetivo de intensidade.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** `enquadramento_tempo_especial_inss` traz o item do decreto pela data da atividade, com a redação daquele dia; `validade_ca_epi_mte` diz, dia a dia, se o CA do EPI anotado no PPP estava válido; `ocupacao_cbo` e `agentes_nocivos_cbo` indicam os agentes que a ocupação sugere e a categoria profissional até 28/04/1995; `localizar_prova_emprestada_djen` acha, pela empresa e pelo cargo, processos em que o LTCAT, o PPP ou a perícia dela já foram discutidos, com `TJSP` em `tribunais_estaduais`. CA vencido não prova sozinho a ineficácia do EPI, e indício de agente não prova a exposição. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.

## Resultado da auditoria: período em risco (Onda 226)

A auditoria termina com a lista dos períodos em risco (técnica omitida ou sem norma depois de 18/11/2003, responsável sem habilitação de engenheiro ou médico do trabalho, agente ou nível omitido, ruído em faixa sem NEN único, empresa sem PPP) e com a providência de cada um: retificação, LTCAT, ofício, laudo emprestado ou perícia. Com período em risco, a correção vem antes do requerimento ao INSS. Procedimento em `base-cpc-prova-pericial-arts464-480/references/PERICIA-TECNICA-TEMPO-ESPECIAL.md`, etapas 1 e 2.

## Juízo de Catanduva (Onda 179)

Para o juízo, "a prova do enquadramento especial das atividades laborais é procedida pela apresentação dos formulários de PPP", e o erro do formulário se discute na Justiça do Trabalho. A auditoria confere a assinatura de quem tem poderes, o responsável técnico em todo o período, a técnica de medição do ruído e a eficácia do EPI anotada, porque esses quatro pontos decidiram as improcedências do corpus. Detalhe em `base-juizo-catanduva/references/BLOCOS-ESPECIAL-PROCESSO.md`, seções 2 a 6. Quando o PPP omitir a técnica, o nível, o componente químico ou o responsável, pedir o LTCAT antes de ajuizar, conforme o alerta principal da `alerta-juizo-catanduva`.

O entendimento do juízo é parâmetro. Prevalecem o TRF3, na Vara, e as Turmas Recursais, no JEF. A comparação por tema, com o CRPS e a via mais favorável, está em `base-juizo-catanduva/references/TRF3-RECURSAIS-CRPS.md`.

## Três pilares

Esta skill serve à demonstração do direito e fornece a norma, o requisito, a prova ou o precedente. Na peça, a `convencimento-juridico` escolhe qual fundamento abre, a `peticao-previdenciaria` conduz a redação e a `revisao-gramatical` confere a língua.
