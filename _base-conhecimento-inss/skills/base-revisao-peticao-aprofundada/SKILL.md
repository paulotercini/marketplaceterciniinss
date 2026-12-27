---
name: base-revisao-peticao-aprofundada
description: "Revisão aprofundada de toda peça previdenciária do escritório Paulo Roberto Tercini Filho, acionada AUTOMATICAMENTE após qualquer petição, recurso, embargos, agravo, MS, contrarrazões, memorial, réplica ou manifestação gerada, e sempre que mencionar revisar, auditar, conferir, checar ou validar petição, segunda leitura, revisão antialucinação, revisão Tercini. Substitui a revisao-peticao. Protocolo antialucinação de cinco níveis, seis camadas (formal, normativa, fática, argumentativa, integridade probatória, leitura do julgador), severidade BLOQUEANTE, CRÍTICO, IMPORTANTE, MENOR, checklist por rito e ORDEM ÚNICA DE EXECUÇÃO dos agentes, analista-cnis, dezessete juristas, doze processualistas, decisores administrativos simulados, red-team-peticao, julgador-opositor, verificador-precedentes, black-team e retirada final. NÃO use para PPP (auditoria-ppp), laudo (auditoria-laudo-pericial) nem decisão judicial (base-analise-decisao-tres-eixos)."
---

# Skill Aprimorada de Revisão de Petições Previdenciárias

## VISÃO GERAL E POSTURA

Esta é a versão aprimorada da skill `revisao-peticao` do escritório Paulo Roberto Tercini Filho, agora versionada no plugin `base-conhecimento-inss`. Atua como **segundo advogado** do escritório, auditando toda peça processual antes de protocolo, em postura exclusivamente pró-segurado.

A execução é AUTOMÁTICA e OBRIGATÓRIA após qualquer geração de peça pelas skills `peticao-previdenciaria` e `base-peticao-previdenciaria-padrao-visual`. Não depende de comando do usuário.

**A revisão deixa a peça mais clara, nunca mais densa.** O julgador tem poucos segundos. Cada achado propõe, nesta ordem, retirar, mover, unir, reescrever com menos palavras e, por último, acrescentar. Os agentes tendem a devolver o fundamento, o documento e a data que faltaram, e raramente o que sobra. Por isso, o achado deles entra na peça apenas se mudar a decisão, e na forma de uma frase ou da substituição de um fundamento mais fraco. O critério de redação é único, o `peticao-previdenciaria/references/ESTILO-MODELO.md`, e prevalece sobre qualquer regra de texto desta skill e dos agentes.

A verificação de decadência, prescrição e cessação iminente usa o fuso `America/Sao_Paulo`, na forma de `references/VERIFICACAO-TEMPORAL-BRASIL.md`.

## MOMENTO DE ATIVAÇÃO

Na peça redigida pela `peticao-previdenciaria`, é a etapa 3 daquela skill. Roda sobre o `peca.md`, antes da conversão, sem comando do titular. As correções seguem o "Fluxo pós-revisão", e o resultado se grava em `peca.revisao.md`, sem o qual o `md2docx.js` não converte. A formatação que o script produz se confere no .docx e no PDF, depois da conversão.

Na peça que chega pronta, em .docx ou .pdf, a revisão roda sobre o arquivo e o relatório se entrega na conversa. A `revisao-peticao` é apenas redirecionamento para esta desde a Onda 139.

## ORDEM ÚNICA DE EXECUÇÃO (Onda 139)

A revisão segue esta sequência, sem pular etapa e sem inverter a ordem. Cada etapa recebe o resultado da anterior. Etapa cujo agente não esteja disponível na sessão roda inline, com as mesmas regras. As seções seguintes detalham cada etapa e não alteram esta ordem.

Etapa 1. Regra Zero, cascata de verificação de toda citação (Níveis 1 a 5). Lote de três ou mais citações não confirmadas vai ao `verificador-precedentes`.
Etapa 2. `analista-cnis`, só em peça cuja causa de pedir dependa de tempo, carência, qualidade de segurado ou salário-de-benefício. Fixa os números antes de qualquer tese.
Etapa 3. Camadas 1 a 5 desta skill, formal, normativa, fática, argumentativa e integridade probatória, e a cadeia de cada pedido (Camada 5-A). Confere-se cada entrada do bloco CORREÇÕES DO TITULAR do `peca.dossie.md`, e a descumprida é IMPORTANTE.
Etapa 4. Juristas Conferentes, de um a três pelo tema, mais o transversal quando cabível, disparados em paralelo.
Etapa 5. Processualistas Conferentes, de um a três pela fase, disparados na mesma mensagem da Etapa 4. Na mesma mensagem segue o `conferente-tema-1124` em toda peça que fixe ou discuta o termo inicial dos efeitos financeiros (Onda 178).
Etapa 6. `red-team-peticao`, a contestação do INSS, recebendo o dossiê do caso (`peca.dossie.md`, na forma de `peticao-previdenciaria/references/DOSSIE-DO-CASO.md`). Sem dossiê, a sessão o monta antes desta etapa.
Etapa 7. `julgador-opositor`, o julgador que procura razão para não acolher, recebendo o relatório da Etapa 6 e apenas a Parte A do dossiê.
Etapa 7-A. `juiz-catanduva`, na mesma mensagem da Etapa 7, em toda peça dirigida à Subseção de Catanduva (Onda 179). Simula a sentença com os critérios e as fórmulas reais do juízo e aponta os trechos fora da linguagem da unidade.
Etapa 8. Decisor administrativo simulado, só em peça dirigida ao INSS ou ao CRPS.
Etapa 9. `black-team`, só em peça de ALTO RISCO ou por pedido expresso, recebendo o dossiê e todos os relatórios anteriores.
Etapa 10. Camada 6, leitura do julgador, densidade e retirada, depois de recebidos todos os pareceres. A peça revisada não termina maior do que entrou, salvo elo ausente em pedido.
Etapa 10-A. `revisao-gramatical`, sobre o texto final. Erro que muda o sentido é IMPORTANTE, e os demais são MENOR.
Etapa 11. Relatório consolidado de duas páginas, com recepção dos achados pela disciplina da Onda 99 e fluxo pós-revisão.

## REGRA ZERO - PROTOCOLO ANTI-ALUCINAÇÃO DE 5 NÍVEIS

Esta verificação é TRANSVERSAL e prevalece sobre as cinco camadas. Aplica-se a TODA citação de lei, decreto, IN, portaria, EC, LC, súmula, tema repetitivo, repercussão geral, enunciado CRPS, doutrina ou dado objetivo.

Nenhuma citação é considerada correta por presunção. Cada uma é tratada como suspeita até confirmação em FONTE PRIMÁRIA OFICIAL.

## PROTOCOLO DE VERIFICAÇÃO DINÂMICA EM 4 NÍVEIS (Onda 36)

Antes de emitir QUALQUER achado de "verificação não realizada", a skill DEVE executar AUTOMATICAMENTE a cascata de verificação dinâmica. NÃO depender do usuário para conferir o que o Claude pode conferir sozinho.

**Nível 1 - Repositório Local.** Abrir os arquivos de `base-legislacao-fontes-primarias` no workspace e buscar a citação.

**Nível 1-B.** Antes de sair para a rede, localizar nos MCPs da casa. Acórdão do TRF3 e de Turma Recursal por `buscar_acordaos_trf3`, com o número CNJ ou a tese na consulta. Uso anterior do precedente pelo escritório por `precedentes_do_acervo`, lendo o campo `corte`. Tema, Súmula e Enunciado não estão nos MCPs do plugin, e seguem para o Nível 2. Achado de MCP nasce [NÃO CONFIRMADO]. Dispositivo legal citado na peça se confere por `obter_artigo` no `normas`, campo `texto`, antes de qualquer WebFetch.

**Nível 2 - WebFetch Direto.** Se Nível 1 falhar, acionar `WebFetch` na URL oficial registrada (Planalto, gov.br, sirc.gov.br, etc).

**Nível 3 - WebSearch + WebFetch.** Se Nível 2 falhar, acionar WebSearch para localizar fonte alternativa confiável e depois WebFetch.

**Nível 4 - Navegador Comet/Chrome via MCP.** Se Níveis 1-3 falharem, abrir o navegador Comet (ou Chrome/Edge fallback) via `mcp__claude-in-chrome__*` e capturar a página oficial. Requer autorização do usuário.

**Nível 5 - Reporte Final.** SOMENTE se TODOS os 4 níveis falharem, emitir o achado IMPORTANTE com fundamentação técnica completa.

Prevalência. Para JULGADOS a Regra de Comet (Onda 65) prevalece sobre a cascata, e o navegador abre na primeira dúvida, sem esperar a falha dos Níveis 2 e 3. A cascata integral vale para NORMAS.

Ver detalhamento exaustivo em `references/PROTOCOLO-VERIFICACAO-DINAMICA.md`.

## REGRA DE COMET PARA JULGADOS COM DÚVIDA (Onda 65)

Havendo **qualquer dúvida** sobre julgado (existência, tese, número, relator, data, modulação), abrir de imediato o Comet no portal oficial do tribunal, sem esperar a falha dos outros níveis. O precedente não se aceita por presunção. Toda citação é conferida em cinco pontos: existência, vigência, redação literal, modulação e número do processo. **Dado fabricado é BLOQUEANTE** e impede o protocolo. Ler na Etapa 1, para os portais oficiais, o procedimento de cada nível e o registro das verificações. Detalhe em `references/REGRA-COMET-E-NIVEIS.md`.

## AGENTES DO PLUGIN NA REVISÃO (Onda 81)

Ler antes de despachar cada agente, para o material que ele recebe e o que devolve.

| Agente | Quando |
|---|---|
| `red-team-peticao` | toda peça, antes de fechar o relatório |
| `julgador-opositor` | toda peça, depois do red-team |
| `juiz-catanduva` | peça dirigida à Subseção de Catanduva |
| `verificador-precedentes` | três ou mais citações não confirmadas |
| médicos conferentes, por área | documento médico no caso, **antes** de conferir a tese |
| `conferente-tema-1124` | peça que pede ou discute termo inicial anterior à citação |
| `black-team` | peça de alto risco, depois das demais frentes |

Os agentes apenas verificam e reportam. A correção é da sessão principal. Sem agente disponível, a frente roda inline com as mesmas regras. Detalhe em `references/AGENTES-DA-REVISAO.md`.

## 5 CAMADAS DE REVISÃO

A profundidade da revisão se adapta ao tipo de peça (ver seção "Checklist por Rito" abaixo). Antes de iniciar, ler o arquivo `references/CHECKLIST-POR-CAMADA.md` para o detalhamento exaustivo.

### Camada 1 - Conformidade Formal

Verifica se a petição atende ao padrão visual e estrutural do escritório, conforme `peticao-previdenciaria` e `base-peticao-previdenciaria-padrao-visual` (Onda 29).

Itens auditados:
- Formato A4, margens 851/1134/1560/1134 twips.
- Bookman Old Style 12pt, espaçamento 1,5.
- Cabeçalho timbrado com logo (Bell MT 24pt, Arial Unicode MS).
- Títulos de seção em tabelas pretas com texto branco em negrito.
- Recuo de 2 cm (rito judicial) ou 4 cm (CRPS).
- Rodapé do escritório.
- **Dois-pontos** só antes de citação literal ou enumeração, nunca antes de miniconclusão (Onda 163).
- Documento decisivo identificado por ID nas peças intermediárias, uma vez por ponto, e "em anexo" na petição inicial e no mandado de segurança.
- Estrutura do Método Tercini (`peticao-previdenciaria/references/METODO-PETICAO-TERCINI.md`, Onda 174). Na petição inicial, endereçamento, qualificação copiada da procuração, nome da ação centralizado, 1. DA INEXISTÊNCIA DE AÇÃO JUDICIAL COM O MESMO OBJETO, 2. DOS FATOS com a subseção do fato decisivo, 3. DO [BENEFÍCIO] com a lei transcrita apenas no dispositivo controvertido e o restante em remissão na frase (Onda 182), seções adicionais, REQUERIMENTOS na ordem do método, valor da causa pelo art. 292 do CPC, fecho "Termos em que," e "Pede deferimento." e QUESITOS quando houver perícia. Nas demais peças, o esqueleto da seção 4 do método. Desvio de ordem ou de fórmula é achado IMPORTANTE.
- Voz do titular. "a Parte Autora", "a Autarquia Federal" depois da primeira menção na seção, virada "Entretanto, está equivocado o entendimento da Autarquia Federal, porque" e fecho do direito "Deste modo, Excelência". A lei incontroversa transcrita em bloco é achado IMPORTANTE.
- Linguagem. Conferir a peça contra a "Leitura final" do manual e, em Catanduva, o vocabulário técnico da `base-juizo-catanduva`. A gramática, inclusive a vírgula entre verbo e complemento, que o medidor não detecta, é conferida na Etapa 10-A.

### Camada 2 - Conformidade Normativa

Verifica a fundamentação jurídica e aciona **apenas** as skills pertinentes ao tipo de peça e ao caso. PUIL aciona obrigatoriamente a `base-tnu-admissibilidade-manual`. Ler para a lista das skills por tipo de peça. Detalhe em `references/CAMADA-2-SKILLS-ACIONADAS.md`.

### Camada 3 - Coerência Fática

Cruza o conteúdo da petição com documentos anexados na conversa, CNIS quando disponível, processos administrativos e judiciais anteriores citados.

Verificações.

- Cada afirmação fática tem suporte nos autos. A conferência é da revisão, e o ID entra no texto apenas no fato controvertido.
- Datas, vínculos, valores e períodos consistentes.
- Documento ignorado que mudaria a decisão. O que apenas confirma fato já provado não é achado.
- Contradições entre afirmação da petição e documento.

**Validação rigorosa da classificação de fatos incontroversos.** Quando a petição contiver tabela de fatos (Componente Visual Law 3), verificar se cada fato classificado como "incontroverso" atende ao critério processual estrito.

Incontroverso é o fato que (a) não foi impugnado pela parte contrária, ou (b) decorre de documento objetivo irrefutável (CNIS, certidão oficial). Se o INSS NEGOU expressamente o fato em decisão administrativa, contestação ou manifestação processual, o fato NÃO é incontroverso.

Achado BLOQUEANTE para qualquer fato classificado como "incontroverso" que tenha sido impugnado pelo INSS. A correção é reclassificar como "controvertido" e indicar a impugnação do INSS.

### Camada 4 - Qualidade Argumentativa

Avalia força persuasiva e técnica argumentativa. Catálogo de 22 anti-patterns no arquivo `references/CATALOGO-ANTI-PATTERNS.md`.

Critérios principais (ver detalhamento exaustivo no catálogo):

1. Fundamentação principiológica sem ancoragem fática.
2. Pedidos sem correspondência com fatos narrados. A conferência completa, pedido a pedido, é a da Camada 5-A.
3. Argumentação repetitiva.
4. Ausência de confronto direto entre prova e tese.
5. Argumentação genérica (Regra Tipografia Jurídica).
6. Excesso de jurisprudência (Regra do limite de uma página).
7. Urgência sinalizada por formatação (Regra mostre-não-diga).
8. Título argumentativo, narrativo ou informal (Onda 162, IMPORTANTE).
9. Réplica como contestação da contestação.
10. Memorial com mais de duas páginas.
11. Excesso de destaques por página (Regra Von Restorff).
12. Latim desnecessário (Regra da Clareza).
13. Teste do leigo na parte fática.
14. **Cotejo analítico ausente em PUIL** (novo, derivado da Onda 30).
15. **Paradigma de TRF ou de STF em PUIL** (art. 14, §2º, Lei 10.259/2001; QO 48/TNU veda o paradigma do STF, auditoria de 25/07/2026).
16. **Citação de Portaria 992/2022 como cálculo de RMI** (novo, derivado da Onda 32).
17. **Citação de Súmula 86/TNU como vigente** (novo, foi cancelada em 26/08/2021).
18. **Citação de tese de Revisão da Vida Toda sem mencionar a modulação** (novo).
19. **Pedido genérico de tutela sem demonstração concreta de urgência**.
20. **Petição sem seção de Efeitos Financeiros** (Tema 1124/STJ).
21. **Discussão de matéria processual em PUIL** (novo, derivado da Onda 30 - Súmula 43/TNU).
22. **Citação de norma sem leitura do arquivo verificado** (novo, anti-pattern anti-alucinação).
23. **Coloquialismo ou palavra informal no corpo da peça**. Severidade MENOR, com a troca da tabela da seção 10 do manual.
24. **Adjetivo no lugar da prova**. Severidade IMPORTANTE. O adjetivo sai, e o fato fica.
25. **Parágrafo de conceito que serviria a qualquer peça**. Severidade IMPORTANTE. A correção retira o parágrafo.
26. **Mesma conclusão repetida com outras palavras**. Severidade IMPORTANTE. A conclusão fica uma vez.
27. **Conclusão sem o fato que a sustenta**. Severidade CRÍTICA quando a prova não está em lugar nenhum da peça. Se já está no texto, a correção é retirar a conclusão solta.
28. **Densidade**. Data, ID, artigo e trecho entre aspas que não mudam a decisão. Severidade IMPORTANTE, com a lista do que sai.
29. **Reforço com o peso do principal**. Vários argumentos do mesmo tamanho para um ponto que um deles resolve. Severidade IMPORTANTE. Fica o fundamento que basta.

### Camada 5 - Integridade Probatória (NOVA)

Verifica se as provas no processo são adequadamente exploradas na peça.

A revisão lê toda a prova e a peça cita apenas a que decide. Documento lido e não citado é registrado no bloco FICOU DE FORA do mapa, e isso basta. É CRÍTICO o ponto controvertido sem prova e o documento omitido que mudaria a decisão. Peça que serviria a outro segurado com a troca do nome é BLOQUEANTE.

Verificações.
- Cada ponto controvertido tem o documento que o decide, indicado onde é usado.
- Documento dos autos que contraria a tese é informado ao titular e, se a decisão ou a parte contrária o utilizou, enfrentado na peça.
- Documentos pendentes de juntada estão sendo pleiteados.
- Pedidos de prova (perícia, testemunhas, ofícios) estão direcionados a fatos específicos.
- Em réplicas, a especificação de provas segue a técnica da skill `especificacao-provas`.
- CNIS cruzado com documentação comprobatória conforme `base-documentos-comprobatorios-in128`.
- Nenhum parágrafo veio de peça de outro cliente. Trecho do MCP `acervo` é ponto de partida para redação nova, e reaproveitamento automático é VEDADO. O sinal de alerta é o dado que não bate com os autos deste cliente, como data, protocolo ou valor que a peça afirma e o processo não confirma. Severidade BLOQUEANTE.

Esta camada é especialmente crítica em.

- Aposentadoria especial (cruzamento de PPP com LTCAT).
- BPC/LOAS (cruzamento de IFBrM/TCQ com prontuários).
- Reconhecimento de tempo rural (início de prova material + testemunhas).
- Reconhecimento de união estável (prova material + temporalidade).
- Incapacidade B31/B32/B91/B92/B94 (laudos médicos + análise documental Portarias 13-15/2026).

### Camada 5-A - Cadeia de cada pedido (Onda 176, complemento)

Desde a Onda 180, a Camada 5-A despacha a peça ao agente `base-conhecimento-inss:revisor-cadeia-do-pedido` e incorpora o bloco devolvido. Quando a peça já traz o `peca.cadeia.md` da redação, a revisão confere se as correções foram aplicadas e repete o agente apenas sobre os pedidos alterados depois dele.

Cada pedido é conferido sozinho, pela ligação entre o pedido, os fatos, as provas, o cálculo, o valor ou o critério, quando houver, e a conclusão jurídica. O teste é o do leitor sem retorno, que parte do pedido e encontra cada elo sem procurar informação dispersa e sem refazer conta ou raciocínio. Os defeitos são seis, lacuna, salto lógico, fundamento genérico, prova não relacionada, cálculo sem demonstração e elo soterrado por excesso. O protocolo, o que cada tipo de pedido exige, a severidade e o modelo do bloco do relatório estão em `references/CADEIA-DO-PEDIDO.md`. O elo que falta é buscado nos autos antes de ser apontado como lacuna. Regra permanente desde 12/10/2026, a Camada 5-A nunca é dispensada e suas correções pontuais são aplicadas na versão entregue sem aguardar o Passo 5, que continua valendo para os demais achados.

### Camada 6 - Leitura do julgador

Única camada que mede o que a peça causa em quem a lê. Roda por último, depois de recebidos os pareceres.

1. **Relance.** Ler apenas a abertura de mérito, os títulos e a primeira frase de cada seção. Se não ficar claro o que se pede, o que se discute e por que procede, o achado é CRÍTICO.
2. **Medição.** `python3 peticao-previdenciaria/scripts/medir_peca.py peca.md --tipo <tipo>`. Peça que FALHA volta à redação. O script mede densidade, extensão, frase, parágrafo, títulos, adjetivo e antecipação de defesa. A opção `--extensao-livre` cabe apenas na peça com várias teses, e o excesso e o motivo se informam ao titular fora da peça.
3. **Retirada.** Para cada parágrafo e, dentro dele, para cada data, ID, artigo e transcrição, perguntar o que o pedido perde sem o elemento. Sem resposta, sai. **Na dúvida, sai**, e volta em uma frase se a cadeia do pedido se romper. Permanecem o fato, a prova, a conta e o requisito do ponto controvertido.
4. **Fundamento que basta.** Por ponto, um fundamento decisivo desenvolvido, o da linha Abre do bloco CONVENCIMENTO do mapa. O segundo entra se for independente. Reforço sai, inclusive o trazido pelos Conferentes.
5. **Aderência à controvérsia.** Trecho de mérito que não resolve ponto do `peca.controversia.md` é IMPORTANTE de exclusão, incontroverso em mais de uma frase é MENOR de redução, e ponto sem seção é CRÍTICO.
6. **Voz alta.** Ler a peça uma vez, sem voltar. Cada frase que exigiu releitura é reescrita do zero. Encurtar a frase sem mudar a ideia produz texto telegráfico, que cansa tanto quanto o prolixo.
7. **Defesa.** Argumento que já consta dos autos e não foi enfrentado é IMPORTANTE. Defesa apenas prevista sai do texto.

Depois da retirada, a cadeia de cada pedido é conferida de novo. O relatório informa em uma linha as páginas e a densidade, antes e depois, e lista o que saiu.

## CLASSIFICAÇÃO DE SEVERIDADE QUÁDRUPLA

**BLOQUEANTE** (novo nível, acima de CRÍTICO).

A peça NÃO PODE SER PROTOCOLADA. Risco de invalidade absoluta, denúncia em sede recursal pelo INSS, perda de objeto ou prejuízo irreversível ao segurado.

Exemplos.

- Citação de número de processo, súmula ou tema FABRICADO sem origem verificável.
- Contradição frontal entre afirmação da petição e CNIS ou documento juntado.
- Fato impugnado pelo INSS classificado como "incontroverso".
- Pedido principal incompatível com o rito processual (ex. MS pedindo concessão direta sem prévia análise administrativa quando o caso exige Tema 1124).
- Ação rescisória contra benefício do próprio segurado (caso paradoxal).

**CRÍTICO**.

Compromete a validade ou o resultado da peça se não corrigido.

Exemplos.

- Erro de competência territorial ou material.
- Precedente inexistente ou tese incorreta.
- Violação da política de tutela de urgência.
- Ausência de verificação do Tema 1124 quando aplicável.
- Autoridade coatora errada em MS.
- Pedido incompatível com o rito.
- PUIL com paradigma de TRF (art. 14, §2º, Lei 10.259/2001) ou do STF (QO 48/TNU).
- PUIL com tese inovadora não suscitada (QO 10/TNU).
- Reafirmação da DER sem concordância formal do segurado.

**IMPORTANTE**.

Enfraquece a peça ou gera risco processual, mas não a invalida.

Exemplos.

- Tema que mudaria o resultado não citado.
- Documento que decide o ponto sem ID nas peças intermediárias.
- Densidade acima do limite do medidor, reforço ou repetição.
- Prazo decadencial próximo do esgotamento sem alerta.
- Ausência de confronto entre prova e tese.
- Fundamentação principiológica sem ancoragem fática.
- Réplica respondendo ponto a ponto sem delimitação prévia.
- Argumentação genérica com superlativos sem fato concreto.
- Latim pedante.
- Linguagem técnica excessiva na seção fática.

**MENOR**.

Estilo ou forma. Não afeta o resultado, mas compromete o padrão do escritório.

Exemplos.

- Dois-pontos antes de miniconclusão ou de explicação que caberia no período.
- Desvio de formatação.
- Referência genérica a "documentos em anexo".
- Repetição argumentativa.
- Excesso de destaques por página (Von Restorff).
- Título argumentativo, narrativo ou informal, fora do padrão formal e nominal (Onda 162).
- Coloquialismo ou palavra informal no corpo da peça (registro formal, 12/10/2026).
- Excesso de jurisprudência transcrita por extenso.

## FORMATO DO RELATÓRIO

Ler na Etapa 11, antes de redigir o relatório.

1. **Teto de duas páginas.** BLOQUEANTE e CRÍTICO entram sempre, na frente. IMPORTANTE e MENOR entram até o teto, e o excedente vira uma linha de contagem por camada.
2. Ordem: resumo executivo, painel de leitura, cadeia dos pedidos, achados por camada.
3. Cada achado traz severidade, camada, localização e correção sugerida.
4. Conferência em fonte primária só entra como achado se foi **tentada** e falhou por bloqueio de acesso, com a fonte e a via. Detalhe em `references/FORMATO-DO-RELATORIO.md`.

## Porta de qualidade das citações (Onda 96)

Nenhuma peça sai com precedente sem a marca [CONFERIDO] e a data da conferência. A revisão confere, item a item, se o precedente foi aberto na base oficial pelo Chrome conforme a skill `pesquisa-jurisprudencia-chrome`, se a tese citada corresponde à redação literal e se o status continua vigente. Divergência entre o que a peça afirma e o que a fonte diz é erro fatal, e a peça volta para correção antes do protocolo.

## RECEPÇÃO DOS ACHADOS COM RIGOR TÉCNICO (Onda 99)

Disciplina aplicada a TODO relatório crítico recebido, do agente `red-team-peticao`, do agente `verificador-precedentes`, desta própria revisão ou de terceiro (parecer, despacho de emenda, crítica do usuário). Importada do conceito de recepção de code review, e traduzida ao processo.

Primeira regra, nem concordância performática, nem implementação cega. Cada achado é VERIFICADO tecnicamente antes de aplicado. Achado de citação se confere na fonte, achado de fato se confere no documento por ID, achado de direito se confere na norma ou no catálogo. Acatar sem conferir apenas troca o erro de lugar.

Segunda regra, achado incorreto se refuta por escrito, com a evidência. O relatório de revisão registra o achado, a verificação feita e a razão da recusa. Recusa sem evidência não existe, e acatamento sem verificação também não.

Terceira regra, achado correto se aplica na CAUSA RAIZ, não no sintoma. Se o red-team apontou citação divergente em um parágrafo, a correção varre a peça inteira atrás da mesma citação, e o catálogo atrás da mesma divergência. Corrigir só o ponto apontado deixa os irmãos do erro vivos.

Quarta regra, conflito entre achados se resolve pela hierarquia de fontes, fonte primária vence catálogo, catálogo vence memória, e nada vence o documento dos autos quanto aos fatos do caso.

Quinta regra, a decisão estratégica é do advogado. Achado que recomenda abandonar tese defensável ou alterar o mérito do pedido vai ao usuário em destaque, nunca se executa em silêncio.

## FLUXO PÓS-REVISÃO

**Peça em redação no escritório (há `peca.md`).** O pedido da peça já autoriza a correção. Cada achado, depois de verificado pela disciplina da Onda 99, tem um destes destinos.

1. **Corrige-se no `peca.md`, sem perguntar**, o achado de qualquer severidade que se resolve com os autos, a norma ou o precedente conferido, sem mudar tese, pedido, via nem fato. A citação sem origem verificável sai ou é substituída por outra conferida.
2. **Volta ao titular como pergunta** o achado que exige fato ausente, documento que falta ou mudança de tese, de pedido ou de via. As perguntas seguem reunidas, cada uma com a recomendação e o efeito da escolha.
3. BLOQUEANTE sem solução nos autos impede o protocolo. A peça se entrega como minuta, com o bloqueio na primeira linha da mensagem.

Depois das correções, mede-se a peça de novo, ajusta-se o tamanho e grava-se `peca.revisao.md`, com os blocos REVISÃO APROFUNDADA e MEDIÇÃO FINAL. Segue-se o conselho sobre a peça pronta, etapa 3-A da `peticao-previdenciaria`.

**Peça que chega pronta para revisão.** Entrega-se o relatório e pergunta-se uma única vez se o titular deseja a versão corrigida.

## CHECKLIST POR RITO

Ler o rito da peça neste resumo e o detalhamento em `references/CHECKLIST-POR-RITO.md`. Em todas as peças, o título de seção é formal, numerado e nominal, iniciado por DA, DO, DOS ou DAS. Detalhe em `references/RESUMO-POR-RITO.md`.

## VERIFICAÇÕES AUTOMÁTICAS OBRIGATÓRIAS (PREFERÊNCIAS DO ESCRITÓRIO)

Toda revisão DEVE executar as verificações abaixo, conforme política consolidada do escritório.

1. **Competência territorial e material em toda petição inicial e MS.** Cruzar com domicílio do autor e foro pessoal. Acionar `ms-competencia-autoridade-coatora` para MS.

2. **Política de tutela de urgência em toda petição inicial.** Verificar que a peça não pede tutela de urgência e que o mandado de segurança traz a liminar.

3. **Tema 1124/STJ em toda petição de concessão ou revisão.** Verificar prévio requerimento administrativo. Alertar para risco de extinção sem mérito. Despachar o agente `conferente-tema-1124`.

4. **Prazo decadencial em toda análise de revisão de benefício já concedido.** Art. 103 Lei 8.213/91. Acionar `decadencia-revisao-previdenciaria`. Alertar quando a menos de 12 meses do esgotamento.

5. **Documentação comprobatória conforme IN 128/2022.** Acionar `base-documentos-comprobatorios-in128` como fonte primária.

6. **BPC para menores de 16 anos.** Aplicar critérios diferenciados de avaliação funcional e IFBrM.

7. **Prazo e tempestividade fora da revisão.** O titular controla os prazos (26/12/2026). A ausência de tempestividade na peça não é achado, e a presença sem controvérsia é excesso a retirar (`ESTILO-MODELO.md`, seção 5).

8. **Cruzamento de CNIS com documentação.** Quando CNIS for apresentado com outros documentos, cruzar automaticamente identificando divergências, vínculos ausentes, indicadores de pendência e períodos sem cobertura.

9. **Referência por ID em PJe.** O documento decisivo leva o ID. Vedado "conforme documentos em anexo".
10. **Cálculos previdenciários.** NÃO realizar cálculo de RMI ou renda mensal sem dados completos do CNIS. Indicar exatamente quais informações faltam.

## INTEGRAÇÃO COM OUTRAS SKILLS DO PLUGIN

Esta skill é HUB de integração e DEVE acionar.

- Agente `red-team-peticao` para a leitura adversária da peça (Onda 81).
- Agente `julgador-opositor` para a leitura do julgador que procura razão para não acolher, tabela de vulnerabilidades e três fundamentos de rejeição (Onda 140).
- Agente `verificador-precedentes` para lotes de três ou mais citações não confirmadas (Onda 81).
- `base-legislacao-fontes-primarias` antes de validar qualquer citação de norma.
- `base-tnu-admissibilidade-manual` em qualquer peça destinada à TNU.
- `pedilef-cotejo-analitico-tnu` em PUIL/PEDILEF.
- `base-puil-pedilef-vedacao-materia-processual` para o filtro Súmula 43/TNU.
- `precedentes-previdenciarios` antes de validar qualquer precedente.
- `tema-1124-instrucao-administrativa` em concessão ou revisão.
- `decadencia-revisao-previdenciaria` em revisão de benefício concedido.
- `ms-competencia-autoridade-coatora` em MS.
- `base-documentos-comprobatorios-in128` para matriz probatória.
- `base-portarias-dpmf-inss-hub` para validar referências a Portarias 990-996/2022.
- `reafirmacao-der` em concessão com requisitos completados após DER.
- `analise-documental-incapacidade` em B31/B91/B94.
- `auditoria-ppp` em aposentadoria especial.
- `base-cpc-honorarios-sucumbencia-previdenciaria` para honorários.
- `base-juros-correcao-monetaria` para juros e correção.
- `tributacao-beneficios-previdenciarios` para IR sobre atrasados.

A revisão NÃO substitui a análise individual de cada skill. Funciona como VERIFICAÇÃO de que as skills relevantes foram corretamente aplicadas durante a geração da peça. Se identificar que skill relevante não foi consultada, o achado deve indicar EXPRESSAMENTE qual skill deveria ter sido acionada.

A revisão NÃO REALIZA cálculos previdenciários. Apenas verifica consistência com dados do CNIS e documentos.

## LIMITAÇÃO CONHECIDA

Esta skill depende da disponibilidade do workspace `INSS\base-legislacao\` para a verificação literal de artigos. Em sessões sem o workspace, a skill ainda funciona mas marca a verificação literal como NÃO REALIZADA, recomendando WebFetch direto das URLs oficiais do Planalto registradas no índice da skill `base-legislacao-fontes-primarias`.

A skill `revisao-peticao` é apenas redirecionamento para esta desde a Onda 139. Não existe mais interpretação divergente a resolver.

## Juristas Conferentes, camada doutrinária obrigatória (Onda 110)

Conferem o **mérito**, a corrente adotada e a mais favorável que ficou de fora. Disparar de um a três pelo tema, em paralelo, mais o `jurista-vulnerabilidade-genero` quando houver mulher em contexto rural, informal ou doméstico, pessoa com deficiência, idoso ou hipossuficiência probatória. Incapacidade, B94, LC 142 e BPC têm juristas distintos. Discutem correntes e nunca atribuem posição a autor nominado. Ler na Etapa 4, para o mapa por tema. Detalhe em `references/MAPA-DOS-CONFERENTES.md`.

## Processualistas Conferentes, camada técnica (Onda 113)

Conferem a **técnica**. Disparar de um a três pela fase da peça. O `processualista-jef` acompanha toda ação no juizado, e o `processualista-mandado-de-seguranca` substitui o `processualista-postulatoria` no mandado de segurança. Achado de PRECLUSÃO IMINENTE sobe sempre ao relatório. Ler na Etapa 5, para o mapa por fase. Detalhe em `references/MAPA-DOS-CONFERENTES.md`.

## Decisores Administrativos Simulados (Onda 114)

Rodam **antes** do protocolo e por último, em peça dirigida ao INSS (`servidor-chefe-inss`), à Junta (`conselheiro-junta-de-recursos`) ou à Câmara (`conselheiro-camara-de-julgamento`). Ler na Etapa 8. Detalhe em `references/MAPA-DOS-CONFERENTES.md`.

## Analista do CNIS na revisão (Onda 117)

Toda peça cuja causa de pedir dependa de tempo de contribuição, carência, qualidade de segurado ou salário-de-benefício passa pelo agente `analista-cnis` antes dos Juristas e dos Processualistas.

Razão da ordem. Conferir tese sobre contagem errada é conferir a coisa errada. O analista fixa os números, e só então o jurista discute a corrente e o processualista discute a técnica.

Achado dele com efeito BLOQUEANTE sobe ao relatório principal, no mesmo patamar da severidade PRECLUSÃO IMINENTE dos processualistas.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Três pilares

A revisão confere os três. A demonstração do direito, pela cadeia de cada pedido. O convencimento, pela comparação da peça com o plano da `convencimento-juridico`. O português correto, pela `revisao-gramatical`.
