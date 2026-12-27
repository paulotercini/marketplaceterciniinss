---
name: analise-documental-incapacidade
description: "Regime de análise documental de B31, B91 e B94 (Portarias Conjuntas MPS/INSS 13, 14 e 15/2026). Use SEMPRE que mencionar análise documental, perícia documental, Atestmed, Portarias Conjuntas 13, 14, 15, 43 e 54/2026, reanálise da documentação em 10 dias, art. 8º-A, preclusão da reanálise, termo inicial do recurso, limite de 30 ou 90 dias, trava de 180 dias, dois ou três indeferimentos, art. 60 §11-A, parecer de verossimilhança, tempo médio por CID, requisitos do atestado, sequela, consolidação de lesões, novo requerimento após cessação ou indeferimento, prorrogação, os 4 campos do Meu INSS, autodeclaração de sintomas, descrição da atividade habitual, pedido de ajuda no requerimento, Teleperícia, Portaria DPMF/INSS 19/2026, SAT Remoto, recusa ou cerceamento na Teleperícia. Use AUTOMATICAMENTE em petição, recurso ou requerimento de B31, B91 e B94. NÃO use para B32, B92, BPC/LOAS ou aposentadoria especial."
---

# Regime de Análise Documental — Incapacidade Temporária e Auxílio-Acidente

## Dados Normativos

### Portaria Conjunta MPS/INSS nº 13, de 23/03/2026

Disciplina a análise documental do B31, vigente desde 30/03/2026. Detalhe em `references/DADOS-NORMATIVOS-PORTARIAS.md`.

### Portaria Conjunta MPS/INSS nº 54, de 05/11/2026 (altera a 13/2026)

Altera a 13/2026 desde 06/11/2026, com reanálise em dez dias da ciência (art. 8º-A), perícia presencial após dois indeferimentos (art. 8º) e recurso contado da ciência (art. 9º, § 2º). Traz também a vigência do teto de 90 dias. Detalhe em `references/DADOS-NORMATIVOS-PORTARIAS.md`.

### Portaria Conjunta MPS/INSS nº 15, de 23/03/2026

Análise documental prévia do auxílio-acidente, vigente desde 24/03/2026. Detalhe em `references/DADOS-NORMATIVOS-PORTARIAS.md`.

## Fluxo de Trabalho

1. Confira a vigência e o texto das portarias em `references/DADOS-NORMATIVOS-PORTARIAS.md` e no MCP `normas`
2. Em caso de negativa, leia `references/VIAS-APOS-A-NEGATIVA.md` e o Mapa de Vias de Impugnação desta skill
3. Aplique as regras ao caso concreto
4. Ao redigir petição ou recurso, acione as skills complementares pertinentes

## Checagem Documental Automática e Petição de Cumprimento de Exigência

### ACIONAMENTO AUTOMÁTICO

Quando o usuário anexar documentos de um requerimento de B31, B91 ou B94 e mencionar exigência, cumprimento de exigência, checagem, conferência de documentos, análise documental, requerimento administrativo, ou pedir para verificar se a documentação atende os requisitos das Portarias 13 ou 15/2026, EXECUTAR AUTOMATICAMENTE o protocolo abaixo.

### Protocolo

1. Identificar a espécie (B31, B91 ou B94)
2. Ler cada documento anexado
3. Executar a matriz de checagem com os requisitos do art. 2º desta skill, verificando inciso a inciso qual documento atende cada requisito
4. Apresentar ao usuário a MATRIZ COMPLETA (inciso → documento → status), os ITENS DESCOBERTOS, os ITENS FRÁGEIS e as RECOMENDAÇÕES
5. Se todos os incisos obrigatórios estiverem atendidos, gerar automaticamente a petição de cumprimento de exigência no padrão .docx do escritório (skill peticao-previdenciaria)
6. Se houver itens descobertos, alertar o usuário e recomendar complementação antes de gerar a petição
7. Orientar o preenchimento dos QUATRO campos de autodeclaração do Meu INSS ("data de início dos sintomas", "descrição dos sintomas", "atividade/trabalho que exercia" e "descrição da atividade/trabalho") conforme o Protocolo de Autodeclaração desta skill, executando obrigatoriamente a análise retroativa do CNIS (Passo 1), a escolha da DIS mais defensável (Passo 2), a redação humanizada dos sintomas em primeira pessoa (Passo 3), a declaração e a descrição da atividade habitual (Passos 4 e 5) e a revisão de coerência (Passo 6)

### Diferença entre "documentação médica" e "documento médico"

O art. 2º das Portarias 13 e 15 usa "documentação médica" (conjunto), não "documento médico" (peça única). Os requisitos podem ser atendidos por documentos distintos. O relatório pode atender um inciso, a CAT outro, o exame de imagem outro. A petição de cumprimento mapeia cada inciso ao documento correspondente, demonstrando que o conjunto supre integralmente os requisitos normativos.

## Conceito Central

O exame médico-pericial para auxílio por incapacidade temporária (B31/B91) pode ser realizado por análise documental, sem exame presencial. A Perícia Médica Federal emite parecer técnico fundamentado nos documentos médicos ou odontológicos apresentados pelo requerente. Esse parecer constitui análise por verossimilhança e fundamenta tanto a concessão quanto o indeferimento.

Para o auxílio-acidente (B94), a análise documental prévia é etapa obrigatória anterior ao eventual agendamento de exame presencial. A PMF pode indeferir sem perícia presencial quando concluir pela ausência de elementos documentais essenciais.

## Árvore de Decisão Pós-Negativa — Novo Pedido, Recurso ou Ação Judicial

Diante de um Atestmed negado, a primeira tarefa do advogado é identificar o motivo real da negativa, porque a via correta decorre dele. Deficiência do laudo, mérito pericial injusto e urgência apontam para caminhos diferentes, com consequências distintas sobre a data de entrada. Escolher errado custa meses de renda ou desloca a DIB.

### Via 0 — Reanálise da documentação médica (art. 8º-A, Portaria 13/2026, redação da Portaria 54/2026)

Primeira via a examinar no indeferimento por parecer técnico, em dez dias da ciência. O recurso interposto antes preclui a reanálise. Detalhe em `references/VIAS-APOS-A-NEGATIVA.md`.

### Via 1 — Novo requerimento por análise documental

Cabe quando o defeito é exclusivo do documento médico. Depois de indeferimento documental, espera 30 dias e não preserva a DER. Detalhe em `references/VIAS-APOS-A-NEGATIVA.md`.

### Via 2 — Recurso ao CRPS

Cabe contra o mérito pericial ou negativa de direito, em 30 dias da ciência, e preserva a DER. Detalhe em `references/VIAS-APOS-A-NEGATIVA.md`.

### Via 3 — Ação judicial (JEF ou Vara Federal)

Cabe após um indeferimento, sem exaurimento administrativo (Tema 350/STF), com o documento relevante já apresentado ao INSS (Tema 1124/STJ). Detalhe em `references/VIAS-APOS-A-NEGATIVA.md`.

### Quadro comparativo

| Via | Prazo | Preserva DIB | Melhor quando | Base conferida |
|---|---|---|---|---|
| Reanálise da documentação médica | 10 dias da ciência | Sim | Documento deficiente ou documento novo; ciência a partir de 06/11/2026 | Portaria 13/2026, art. 8º-A, redação da Portaria 54/2026 |
| Nova análise documental | após 30 dias do indeferimento documental (imediato só nos casos do art. 6º, VII e VIII) | Não | Deficiência exclusiva do laudo e incapacidade não contínua | Portaria 13/2026, arts. 2º e 6º, VI a VIII |
| Recurso ao CRPS | 30 dias da ciência da decisão, ou da decisão da reanálise | Sim | Mérito pericial injusto, vício de motivação, negativa de direito | Portaria 13/2026, art. 9º, §§ 1º e 2º, redação da Portaria 54/2026 |
| Ação judicial | imediato após 1 indeferimento | Sim, com ressalva | Urgência, quadro clínico, via documental inadequada | Tema 350/STF, Tema 1124/STJ |

### Cruzamento obrigatório com a trava do art. 6º

Antes de escolher entre novo requerimento e prorrogação, aplicar o ALERTA 7. Indeferimento de prorrogação (PP) por parecer contrário à incapacidade ativa a trava de 180 dias (art. 6º, V), enquanto o indeferimento de requerimento autônomo trava apenas 30 dias (art. 6º, VI). Se a documentação não estiver significativamente mais forte, o requerimento autônomo é menos arriscado que a PP.

## Limites de Duração

### Regra geral (art. 3º, Portaria 13/2026)
A soma dos benefícios de auxílio por incapacidade temporária concedidos por análise documental não pode ultrapassar 30 dias, inclusive se não consecutivos.

### Reinício da soma (art. 3º, § 2º, redação da Portaria 54/2026)
O parecer favorável em perícia presencial ou por telemedicina no requerimento imediatamente anterior interrompe a soma, que recomeça integralmente para nova concessão por análise documental. Vale desde 06/11/2026, porque o art. 2º da Portaria 54/2026 não o inclui na transição. Conferir no histórico do segurado se o último benefício veio de perícia presencial antes de afirmar que o teto se esgotou.

### Exceção transitória (Portaria 14/2026)
Em caráter excepcional, o limite é ampliado para 90 dias, com vigência inicial de 180 dias a partir de 24/03/2026. A **Portaria Conjunta MPS/INSS 43/2026**, de 18/09/2026, publicada no DOU de 21/09/2026, prorrogou essa vigência por 365 dias, de modo que o teto de 90 dias segue até aproximadamente 20/09/2027, e as demais disposições da 14/2026 ficaram inalteradas (art. 2º). Fundamento, art. 60, § 11-I, da Lei 8.213/91. Só depois disso o teto retorna a 30 dias, salvo nova prorrogação [CONFERIDO no DOU em 22/09/2026].

## Natureza Acidentária (B91)

A concessão de B91 por análise documental está condicionada ao reconhecimento do nexo técnico previdenciário pela PMF, conforme art. 337 do RPS (Decreto 3.048/99). Essa exigência torna a concessão de B91 por via documental substancialmente mais difícil que a de B31.

## Auxílio-Acidente — Análise Documental Prévia Obrigatória

A Portaria nº 15/2026 institui a análise documental como etapa obrigatória prévia ao agendamento de exame presencial para auxílio-acidente. A PMF pode indeferir sem exame presencial quando concluir pela ausência de elementos documentais essenciais (art. 4º, II). O art. 3º, parágrafo único, ressalva que a análise documental prévia não substitui o exame presencial quanto à aferição da sequela e da efetiva redução da capacidade laborativa.

## Trava dos Dois Indeferimentos (art. 8º, Portaria 13/2026, redação da Portaria 54/2026)

Após dois indeferimentos sucessivos por análise documental (três, na redação original, para indeferimentos com ciência anterior a 06/11/2026), os requerimentos subsequentes são obrigatoriamente direcionados para exame médico-pericial presencial (ou telemedicina), até que haja eventual concessão por perícia presencial/telemedicina.

### TESE DE IMPUGNAÇÃO DO ESCRITÓRIO — Art. 8º como norma de garantia, não de restrição

O art. 8º obriga o INSS a agendar a perícia presencial e não impede o segurado de pedi-la antes. É tese para mandado de segurança ou ação, nunca orientação ao cliente. Ler antes de sustentá-la. Detalhe em `references/REQUISITOS-E-ALERTAS.md`.

### ALERTA — Armadilha do "sucessivos"

O INSS interpretará "sucessivos" como exigência de continuidade ininterrupta. Uma concessão intermediária (mesmo que de poucos dias) reseta o contador para zero. O segurado com doença crônica que alterna entre concessões curtas e indeferimentos pode nunca atingir o gatilho, ficando permanentemente preso no ciclo documental.

### ALERTA — Transição da contagem (art. 2º da Portaria 54/2026)

O art. 2º aplica o novo art. 8º aos indeferimentos com ciência a partir de 06/11/2026. Leitura do escritório: basta que o SEGUNDO indeferimento tenha ciência a partir de 06/11/2026, e o primeiro, ainda que anterior, entra na conta. O INSS tende a contar apenas os indeferimentos com ciência posterior. Recusada a perícia presencial nessa hipótese, impugnar por mandado de segurança.

### ESTRATÉGIA — Não esperar o segundo indeferimento

Quando o segurado tiver o primeiro indeferimento por análise documental e a patologia for de diagnóstico clínico, pedir a reanálise com relatório que explique por que o quadro exige exame físico e, mantida a negativa, avaliar mandado de segurança para exigir perícia presencial. A insuficiência do método documental para o quadro clínico já fica demonstrada. Fundamentos em `references/REQUISITOS-E-ALERTAS.md`.

## Trava dos 180 Dias (art. 6º, V, Portaria 13/2026)

A trava atinge EXCLUSIVAMENTE o segurado que teve indeferimento de prorrogação (PP) por parecer desfavorável à incapacidade. Nesse cenário, o novo requerimento por análise documental só é admitido após 180 dias da cessação. A trava NÃO se aplica a cessação normal, a indeferimento de requerimento autônomo (que tem prazo de 30 dias pelo inciso VI), nem a qualquer outra hipótese do art. 6º. ALERTA — essa restrição não tem base no art. 60 da Lei 8.213/91 e é impugnável judicialmente.

### ALERTA CRÍTICO — Prorrogação é faca de dois gumes

O indeferimento de PP ativa a trava de 180 dias (art. 6º, V). O indeferimento de novo requerimento autônomo tem prazo de apenas 30 dias (art. 6º, VI). Essa diferença de tratamento exige que o advogado avalie cuidadosamente se é mais seguro pedir PP ou fazer novo requerimento autônomo. Se a documentação médica não for significativamente mais forte que a apresentada originalmente, o risco de indeferimento da PP é alto, e a consequência (180 dias de bloqueio) é muito mais grave do que a consequência do indeferimento de requerimento autônomo (30 dias de bloqueio).

## Recurso

Contra decisão desfavorável no auxílio por incapacidade temporária por análise documental, cabe recurso no prazo de 30 dias. A Portaria 54/2026 acrescentou ao art. 9º os §§ 1º e 2º e fixou o termo inicial na CIÊNCIA: da decisão do benefício, sem reanálise (§ 2º, I), ou da decisão que apreciar a reanálise, quando pedida (§ 2º, II). O caput continua a falar em "data da decisão", mas o § 2º, especial e posterior, resolve a contradição em favor da ciência, como já exigiam o art. 305 do Decreto 3.048/99 e o regimento do CRPS (skill admissibilidade-barreiras-crps, arts. 77-78). Vale para indeferimentos com ciência a partir de 06/11/2026 (art. 2º); para os anteriores, a tempestividade pela ciência se defende pelo Decreto 3.048/99.

Dois prazos para lançar na agenda no dia da ciência. Dez dias para a reanálise (art. 8º-A) e trinta dias para o recurso (art. 9º). Decidir a via dentro dos dez dias, porque o recurso protocolado antes preclui a reanálise (§ 1º), e a reanálise pedida desloca o início do recurso (§ 2º, II). Cautela operacional do escritório, sempre que a data da ciência não for demonstrável documentalmente, contar o prazo da data da decisão, por segurança.

Contra indeferimento do auxílio-acidente pela análise documental prévia, cabe recurso administrativo no prazo e forma da legislação previdenciária vigente (art. 4º, parágrafo único, Portaria 15/2026).

## Autonomia do Perito para Divergir da Documentação

O art. 4º, §3º, da Portaria 13/2026 confere ao PMF autonomia para fixar data de início de repouso e duração do benefício de forma diversa do indicado na documentação médica, com base na literatura científica e nos tempos médios por CID (art. 4º, §4º). ALERTA — esse dispositivo será o principal instrumento de redução de benefícios concedidos por análise documental. O segurado deve obter atestados com data de início do repouso e prazo estimado em dias.

## Requisitos REAIS do art. 2º da Portaria 13/2026 (Onda 72, conferido no DOU)

Redação conferida no inteiro teor publicado no DOU de 24/03/2026, Edição 56, Seção 1, Página 93.

O caput exige, cumulativamente, DOIS documentos. Primeiro, DOCUMENTO OFICIAL COM FOTO. Segundo, documentação médica ou odontológica para fins previdenciários, física ou eletrônica, LEGÍVEL E SEM RASURAS.

A documentação médica deve conter, NO MÍNIMO, os cinco incisos.

Inciso I. Identificação do requerente.

Inciso II. Data de emissão do(s) documento(s) médico(s) ou odontológico(s).

Inciso III. Diagnóstico por extenso OU código da CID. São ALTERNATIVOS. A ausência do código CID não invalida se houver diagnóstico por extenso, e o art. 2º, §3º, atribui à própria PMF o registro do CID com base na descrição apresentada.

Inciso IV. Assinatura do profissional emitente, que pode ser eletrônica e passível de validação.

Inciso V. Identificação do profissional emitente, com nome E registro no Conselho de Classe (CRM ou CRO), ou no Ministério da Saúde (RMS), ou carimbo, LEGÍVEIS.

### CORREÇÃO DE LEITURA CIRCULANTE. O que NÃO é requisito obrigatório

Prazo em dias e data de início do repouso são elementos facultativos (art. 2º, § 2º, e art. 4º, § 1º), e a falta deles não autoriza indeferimento. Documento oficial com foto, identificação do requerente, assinatura e legibilidade são obrigatórios. Ler antes de impugnar indeferimento por falta de requisito. Detalhe em `references/REQUISITOS-E-ALERTAS.md`.

## Alertas Estratégicos

### ALERTA 1 — Documentação é tudo
No regime de análise documental, a qualidade da documentação médica apresentada no requerimento administrativo define o resultado. Relatórios genéricos serão rejeitados. Cada requisito do art. 2º das Portarias nº 13 e nº 15 deve ser individualmente atendido, observada a distinção entre requisito obrigatório e elemento facultativo da seção anterior.

### ALERTA 2 — Tema 1124/STJ
A documentação apresentada no requerimento administrativo define o interesse de agir e os efeitos financeiros em eventual ação judicial. Toda documentação relevante deve ser apresentada na via administrativa, porque o documento médico que já existia e não foi levado ao INSS leva à extinção sem mérito, e só o surgido depois do ajuizamento, como o agravamento constatado na perícia judicial, desloca a DIB para a citação. A perícia médica judicial que reconhece a incapacidade desde a DER, sem agravamento nem doença nova, mantém a DIB na DER.

Os embargos de declaração do Tema 1124 (j. 09/09/2026, DJEN 21/09/2026) registraram, como exemplo, que o restabelecimento ou a manutenção do benefício cessado por alta programada exige novo requerimento, porque a persistência da incapacidade é fato novo (Tema 1.196/STF). O mesmo voto dispensou o novo requerimento para o auxílio-acidente quando a perícia do INSS no benefício temporário constatou a recuperação e identificou sequela. O pedido de prorrogação tempestivo, dentro do benefício ainda ativo, é a forma de evitar a discussão. Detalhe em `tema-1124-instrucao-administrativa`.

### ALERTA 3 — Patologias subjetivas em risco

Dor crônica, fibromialgia e transtorno mental têm alto risco de indeferimento documental. Detalhe em `references/REQUISITOS-E-ALERTAS.md`.

### ALERTA 4 — Auxílio-acidente exige instrução robusta

Laudos, exames, CAT e boletim de ocorrência são tratados como obrigatórios na prática. Detalhe em `references/REQUISITOS-E-ALERTAS.md`.

### ALERTA 5 — Impacto da expiração da Portaria nº 14

O teto de 90 dias vale até aproximadamente 20/09/2027. Detalhe em `references/REQUISITOS-E-ALERTAS.md`.

### ALERTA 6 — Art. 8º como funil, regra vigente x tese impugnável

Orientar o cliente pela regra vigente e reservar a tese do art. 8º à impugnação. Detalhe em `references/REQUISITOS-E-ALERTAS.md`.

### ALERTA 7 — Prorrogação (PP) vs novo requerimento autônomo
Indeferimento de PP ativa trava de 180 dias (art. 6º, V). Indeferimento de novo requerimento autônomo tem prazo de apenas 30 dias (art. 6º, VI). Avaliar caso a caso se é mais seguro pedir PP ou fazer novo requerimento.

### ALERTA 8 — Portaria SE/MPS nº 490/2026 — Incentivo econômico à perícia presencial

A pontuação da Portaria 490/2026 favorece a perícia presencial e serve de argumento na impugnação. Detalhe em `references/REQUISITOS-E-ALERTAS.md`.

### ALERTA 9 — Os quatro campos de autodeclaração do Meu INSS são armadilha para o segurado desassistido

O sistema Meu INSS exige quatro campos de autodeclaração no requerimento de benefícios por incapacidade (Portaria Conjunta DTI/DIRBEN/INSS nº 16, de 31/03/2026), "data de início dos sintomas", "descrição dos sintomas", "atividade/trabalho que exercia" e "descrição da atividade/trabalho". Os dois primeiros alimentam a fixação de DIS/DII e o cotejo com a documentação médica. Os dois últimos fixam o parâmetro da incapacidade, porque o B31 é incapacidade para a atividade habitual, e o perito documental mede a doença contra exatamente o que estiver escrito ali. Tudo fica registrado, é confrontado com o CNIS e com a documentação médica e constitui prova pré-constituída em eventual ação judicial. O advogado DEVE orientar (ou redigir com o cliente) o preenchimento ANTES do protocolo, seguindo o Protocolo de Autodeclaração abaixo.

## Protocolo de Autodeclaração nos Campos do Meu INSS

PADRÃO DE REDAÇÃO VALIDADO (Onda 103). O texto ordinário dos campos é CURTO, direto e fecha com pedido de ajuda verdadeiro. Modelo-referência aprovado pelo escritório, sintomas em `Estou com muitas dores na região lombar com irradiação para a perna e formigamento` e atividades em `Trabalhava no cultivo de cana-de-açúcar. Estou totalmente impossibilitada de retornar ao trabalho. Peço a ajuda e compreensão, pois estou sem nenhuma renda.` Sintoma preciso sem termo médico, atividade concreta em vez do nome do cargo, impossibilidade afirmada sem rodeio e apelo humano ancorado em fato verdadeiro. Banco de exemplos por quadro (coluna, ombro, joelho, transtorno mental, cardiopatia, oncológico) e regras do padrão em `references/PADRAO-AUTODECLARACAO-MEU-INSS.md`. A extensão de 6 a 10 linhas indicada no Template operacional passa a ser TETO para casos que exijam narrativa longa, não meta.

Cobre os quatro campos exigidos no requerimento. Regra de forma universal, válida para TODOS os campos. Texto em primeira pessoa do singular, linguagem simples de segurado sem conhecimento técnico, poucas linhas, sem formalismo. PROIBIDO citar lei, artigo, portaria, jurisprudência, súmula, termo médico técnico ou expressão de advogado em qualquer campo. Formalismo denuncia preenchimento por procurador, tira a espontaneidade da declaração e arma o perito contra o segurado. Esta skill GERA os quatro textos prontos quando receber o caso (CNIS + documentação médica + relato do cliente), sempre com base na verdade dos autos, nunca inventando fato.

### Distinção conceitual obrigatória

O campo do Meu INSS recebe a DIS, nunca a DID nem a DII, em data com qualidade de segurado e carência. Detalhe em `references/PROTOCOLO-AUTODECLARACAO.md`.

### Passo 1 — Análise retroativa obrigatória do CNIS

Localizar no CNIS as janelas com qualidade de segurado e carência simultâneas. Detalhe em `references/PROTOCOLO-AUTODECLARACAO.md`.

### Passo 2 — Escolher a DIS mais defensável

A DIS indicada é a do agravamento recente, coerente com o CNIS e com a declaração médica. Detalhe em `references/PROTOCOLO-AUTODECLARACAO.md`.

### Passo 3 — Redigir os sintomas em primeira pessoa e de forma humanizada

Primeira pessoa, linguagem simples, sem termo técnico, com a piora em data verificável. Detalhe em `references/PROTOCOLO-AUTODECLARACAO.md`.

### Passo 4 — Declarar a atividade/trabalho que exercia

Declarar a atividade habitual real, a mesma do CNIS, e nunca apenas "desempregado" ou "do lar". Detalhe em `references/PROTOCOLO-AUTODECLARACAO.md`.

### Passo 5 — Descrever a atividade/trabalho

Descrever as exigências da função que a doença compromete, sempre com a verdade. Detalhe em `references/PROTOCOLO-AUTODECLARACAO.md`.

### Passo 6 — Revisão final antes do protocolo

Conferir a coerência entre sintomas, atividade e documentação médica antes do protocolo. Detalhe em `references/PROTOCOLO-AUTODECLARACAO.md`.

### Template operacional

Detalhe em `references/PROTOCOLO-AUTODECLARACAO.md`.

### ALERTA 10 — Teleperícia (Portaria DPMF/INSS 19/2026) a partir de 13/04/2026
A Portaria DPMF/INSS 19/2026 institui Teleperícia (videoconferência com presença física do segurado na APS) para perícia médica inicial, BPC inicial e reavaliação de BPC. Em quadros que demandem exame físico direto (ortopédicos, neurológicos, reumáticos com necessidade de palpação e mensuração), orientar o segurado a recusar o método remoto e exigir designação para perícia presencial. Em caso de imposição da Teleperícia, registrar protesto em ata da APS e instruir impugnação por cerceamento de defesa. O laudo produzido por videoconferência sem possibilidade de exame físico em quadros que o exigem tem fragilidade técnica grave e fundamenta nulidade administrativa e judicial. Cruzar com a skill `auditoria-laudo-pericial` ao analisar laudos produzidos por Teleperícia.

## Dados Normativos Complementares

### Portaria SE/MPS nº 490, de 23/03/2026

Pontuação das atividades da Perícia Médica Federal. Detalhe em `references/DADOS-NORMATIVOS-PORTARIAS.md`.

### Portaria Conjunta DTI/DIRBEN/INSS nº 16, de 31/03/2026

Exige os quatro campos de autodeclaração no Meu INSS. Detalhe em `references/DADOS-NORMATIVOS-PORTARIAS.md`.

### Portaria Conjunta DPMF/INSS nº 19, de 31/03/2026 (republicada no DOU de 09/04/2026)

Regulamenta a Teleperícia desde 13/04/2026. Detalhe em `references/DADOS-NORMATIVOS-PORTARIAS.md`.

### Posição do escritório sobre a Teleperícia

A Teleperícia é via alternativa, e a recusa fundada na necessidade de exame físico não equivale a desistência. Detalhe em `references/REQUISITOS-E-ALERTAS.md`.

## Interação com Outras Skills

- **peticao-previdenciaria** — Toda petição de auxílio por incapacidade ou auxílio-acidente deve considerar as regras da análise documental para fundamentar o interesse de agir e os efeitos financeiros
- **auditoria-laudo-pericial** — Quando o parecer técnico da análise documental for desfavorável, aplicar a auditoria sobre o parecer
- **ntep-nexo-acidentario** — Para B91 por análise documental, o reconhecimento do nexo depende da PMF conforme art. 337 do RPS. A skill de nexo orienta a instrução
- **base-documentos-comprobatorios-in128** — Fonte primária para checklist de documentos, agora integrada com os requisitos mínimos dos arts. 2º das Portarias 13 e 15
- **tema-1124-instrucao-administrativa** — Toda documentação deve ser apresentada na via administrativa para preservar efeitos financeiros retroativos à DER
- **inss-canais-atendimento** — Requerimento pelo 135 fica pendente de exigência para anexar documentação (art. 1º, §3º, Portaria 13/2026). Orientar uso do Meu INSS para anexação imediata
- **atendimento-respostas-padrao** — Incluir os requisitos mínimos das novas portarias no pedido de documentos ao cliente
- **admissibilidade-barreiras-crps** — O recurso contra indeferimento por análise documental segue o regime geral de admissibilidade
- **incidentes-instrucao-crps** — Pedir sustentação oral no recurso ao CRPS para converter monocrática em colegiado
- **admissibilidade-barreiras-crps** (Portaria 462) — Se usar revisão administrativa ao invés de recurso ao CRPS, alerta sobre armadilha do art. 112, §7º
- **auditoria-laudo-pericial** (psiquiatria) — Patologias psiquiátricas têm alto risco de indeferimento na triagem documental
- **lei-13460-usuario-servico-publico** — Impugnação de exigências documentais abusivas que extrapolem os requisitos mínimos legais
- **ms-competencia-autoridade-coatora** — Para todos os mandados de segurança mapeados nesta skill

## Mapa de Vias de Impugnação

### Mandado de segurança (8 hipóteses)
1. Perícia presencial sem esgotar dois indeferimentos
2. Trava dos 180 dias (art. 6º, V)
3. Indeferimento de auxílio-acidente sem perícia presencial
4. Redução de prazo de afastamento por tabela CID
5. Recusa de protocolar requerimento
6. Reset abusivo do contador por concessão irrisória
7. Demora na análise documental
8. Demora da PMF em decidir a reanálise do art. 8º-A

### Ação de concessão (JEF)
Indeferimento documental como porta de entrada judicial, com perícia judicial presencial. Especialmente forte para patologias subjetivas.

### Recurso ordinário ao CRPS
Contra qualquer indeferimento por análise documental, com pedido de diligência para exame presencial e sustentação oral. Com ciência a partir de 06/11/2026, decidir antes, nos dez dias, se cabe a reanálise do art. 8º-A, que o recurso direto preclui.

### Revisão administrativa
Somente com documento novo concreto. ALERTA — Portaria 462/2026 pode trancar recurso subsequente.

### Reclamação na Ouvidoria
Exigências documentais abusivas e prazo de análise.

### LAI
Tabelas CID, taxas de indeferimento por CID, dados de pontuação PMF. Instrumento estratégico para instruir ações individuais e coletivas.

### ACP / Representação ao MPF
Padrão sistêmico de indeferimentos por CID. Depende de dados via LAI.

### Requerimento administrativo de B31/B91/B94
Quando o caso exigir novo requerimento administrativo de incapacidade (primeiro requerimento ou novo requerimento após cessação/indeferimento), acionar a skill `requerimento-administrativo-inss` para gerar a peça no formato adequado ao servidor do INSS, integrando os requisitos documentais das Portarias 13, 14 e 15/2026 mapeados por esta skill.

## Médicos Conferentes, acionamento obrigatório (Onda 141)

Na análise documental, o INSS decide sem examinar o segurado, e por isso o documento precisa demonstrar sozinho. Despachar o médico da área com os documentos ANTES de orientar o requerimento, porque é ele que diz se o dossiê se sustenta na via documental ou se o caso exige perícia presencial.

| Se os documentos tratarem de | Despachar ao agente |
|---|---|
| Coluna, lombar, cervical, hérnia de disco, ciática, estenose, artrodese, CID M40 a M54 | `base-conhecimento-inss:medico-coluna` |
| Joelho, menisco, ligamento cruzado, artrose de joelho, prótese, quadril, tornozelo, fascite plantar | `base-conhecimento-inss:medico-membro-inferior` |
| Ombro, manguito rotador, supraespinhal, bursite, capsulite, CID M75 | `base-conhecimento-inss:medico-ombro` |
| Punho, mão, dedo, amputação, túnel do carpo, tenossinovite, epicondilite, LER e DORT | `base-conhecimento-inss:medico-membro-superior` |
| Depressão, ansiedade, bipolar, esquizofrenia, TEPT, burnout, CAPS, CID F20 a F48 | `base-conhecimento-inss:medico-psiquiatra` |
| Fibromialgia, artrite reumatoide, lúpus, espondilite, artrose difusa, osteoporose | `base-conhecimento-inss:medico-reumatologista` |
| Visão monocular, cegueira, glaucoma, retinopatia, surdez, audiometria, PAIR, implante coclear | `base-conhecimento-inss:medico-sensorial` |
| Câncer, infarto, insuficiência cardíaca, AVC, epilepsia, Parkinson, DPOC, insuficiência renal, HIV | `base-conhecimento-inss:medico-doencas-graves` |

Havendo mais de uma área nos documentos, despachar até TRÊS agentes, os das áreas que decidem o caso. Os pareceres voltam em uma página cada, em linguagem simples, e o que eles apontarem entra na orientação do requerimento e no que se pede ao médico assistente.

O parecer médico é instrumento INTERNO. Ele orienta a peça, alimenta quesitos e indica o que pedir ao médico assistente, e NÃO vai aos autos como prova nem substitui laudo de assistente nem assistente técnico habilitado.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Três pilares

Esta skill serve à demonstração do direito e fornece a norma, o requisito, a prova ou o precedente. Na peça, a `convencimento-juridico` escolhe qual fundamento abre, a `peticao-previdenciaria` conduz a redação e a `revisao-gramatical` confere a língua.
