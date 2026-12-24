---
name: base-revisao-peticao-aprofundada
description: Revisão aprofundada de toda peça previdenciária do escritório Paulo Roberto Tercini Filho, acionada AUTOMATICAMENTE após qualquer petição, recurso, embargos, agravo, MS, contrarrazões, memorial, réplica ou manifestação gerada, e sempre que mencionar revisar, auditar, conferir, checar ou validar petição, segunda leitura, revisão antialucinação, revisão Tercini. Substitui a revisao-peticao. Protocolo antialucinação de cinco níveis, seis camadas (formal, normativa, fática, argumentativa, integridade probatória, extensão e legibilidade), severidade BLOQUEANTE, CRÍTICO, IMPORTANTE, MENOR, checklist por rito e ORDEM ÚNICA DE EXECUÇÃO dos agentes, analista-cnis, dezessete juristas, doze processualistas, decisores administrativos simulados, red-team-peticao, julgador-opositor, verificador-precedentes, black-team e passada de corte. Postura pró-segurado. NÃO use para PPP (auditoria-ppp), laudo (auditoria-laudo-pericial) nem decisão judicial (base-analise-decisao-tres-eixos).
---

# Skill Aprimorada de Revisão de Petições Previdenciárias

## VISÃO GERAL E POSTURA

Esta é a versão aprimorada da skill `revisao-peticao` do escritório Paulo Roberto Tercini Filho, agora versionada no plugin `base-conhecimento-inss`. Atua como **segundo advogado** do escritório, auditando toda peça processual antes de protocolo, em postura exclusivamente pró-segurado.

A execução é AUTOMÁTICA e OBRIGATÓRIA após qualquer geração de peça pelas skills `peticao-previdenciaria` e `base-peticao-previdenciaria-padrao-visual`. Não depende de comando do usuário.

Evolução desta versão em relação à anterior do escritório.

1. **Integração com base-legislacao-fontes-primarias** (Onda 31) - protocolo de 5 níveis de verificação com cruzamento literal contra os arquivos verificados de Constituição, leis, decretos, IN 128/2022 e portarias.

2. **Integração com base-tnu-admissibilidade-manual** (Onda 30) - protocolos vinculantes para PUIL/PEDILEF do Manual TNU 10ª edição (24/02/2026).

3. **Taxonomia corrigida das Portarias DIRBEN/INSS 990-996/2022** (Onda 32) - elimina o erro "Portaria 992 cálculo RMI" persistido entre as Ondas 23 e 30.

4. **Quinta camada de auditoria** - Integridade Probatória, antes ausente.

5. **Quarto nível de severidade** - BLOQUEANTE, acima de CRÍTICO.

6. **Catálogo expandido para 22 anti-patterns** com exemplos pró e contra.

7. **Checklists adicionais por rito** - inclui TNU, recurso administrativo CRPS e cumprimento de sentença.

8. **Rotina de verificação temporal Brasil** (Onda 45) - Cruzamento automático com fuso `America/Sao_Paulo` e idioma `pt-BR` antes de protocolo. Aciona comando de sistema `TZ='America/Sao_Paulo' date` em 3 cenários críticos. (i) prazo recursal (CPC, JEF, CRPS, TNU). (ii) decadência art. 103 Lei 8.213/91 e prescrição quinquenal. (iii) cessação iminente de benefício temporário (B31, BPC, B25). Detalhamento em `references/VERIFICACAO-TEMPORAL-BRASIL.md`.

## MOMENTO DE ATIVAÇÃO

Acionada imediatamente após geração do .docx pela skill geradora de peças. O fluxo completo é o seguinte.

Passo 1. Skill geradora produz a peça em .docx.
Passo 2. Arquivo é apresentado ao usuário com link computer://.
Passo 3. Esta skill é acionada AUTOMATICAMENTE pela `peticao-previdenciaria`. A `revisao-peticao` é apenas redirecionamento para esta desde a Onda 139.
Passo 4. Relatório de revisão é entregue na conversa.
Passo 5. Se houver achados BLOQUEANTES ou CRÍTICOS, perguntar se deseja correção automática antes do uso da peça.

## DOSSIÊ DO CASO PARA OS REVISORES (Onda 203)

Antes da Etapa 6, a sessão principal monta um dossiê único do caso, e os agentes revisores recebem o dossiê em vez de material avulso. Em caso de cliente identificado, o dossiê se monta pelo conector "CRM Tercini (assistente)", nesta ordem: `buscar_clientes` e `ficha_cliente`; `processo_inteiro`, para os autos judiciais; `documentos_caso`, `documentos_drive` e `ler_documento`, para o processo administrativo, o CNIS, o PPP, os laudos e os demais documentos da pasta do cliente no Drive; `anotacoes_caso`, `tarefas_caso` e `analises_caso`, para o histórico interno; `conversas_whatsapp` e `ler_conversa_whatsapp`, para o que o cliente relatou e enviou.

O dossiê tem duas partes, e cada item leva a origem (ID dos autos, nome do documento no Drive, data da anotação ou da mensagem).

Parte A, prova. O que consta dos autos judiciais ou do processo administrativo e o documento da pasta que será juntado com a peça, com o ID ou o número de ordem da juntada.

Parte B, informação interna. Anotação do escritório, análise anterior, tarefa, conversa de WhatsApp e documento da pasta que não será juntado. A Parte B orienta a revisão e nunca se cita na peça como prova. Fato que a peça precisa e que existe apenas na Parte B gera a providência de obter o documento correspondente, e não a afirmação do fato na peça.

O dossiê fecha com a lista das FONTES NÃO LIDAS, cada uma com a razão (conector indisponível, arquivo acima do limite, conversa sem acesso). Fonte não lida se declara e não se presume vazia.

Destino de cada parte. O `red-team-peticao` e o `black-team` recebem as Partes A e B. O `julgador-opositor` e o `juiz-catanduva` recebem apenas a Parte A, porque o julgador conhece apenas o que está nos autos. Este é o texto único da regra; a `inicial` e os agentes `red-team-peticao` e `black-team` apenas remetem a ele.

## ORDEM ÚNICA DE EXECUÇÃO (Onda 139)

A revisão segue esta sequência, sem pular etapa e sem inverter a ordem. Cada etapa recebe o resultado da anterior. Etapa cujo agente não esteja disponível na sessão roda inline, com as mesmas regras. As seções seguintes detalham cada etapa e não alteram esta ordem.

Etapa 1. Regra Zero, cascata de verificação de toda citação (Níveis 1 a 5). Lote de três ou mais citações não confirmadas vai ao `verificador-precedentes`.
Etapa 2. `analista-cnis`, só em peça cuja causa de pedir dependa de tempo, carência, qualidade de segurado ou salário-de-benefício. Fixa os números antes de qualquer tese.
Etapa 3. Camadas 1 a 5 desta skill, formal, normativa, fática, argumentativa e integridade probatória, e a cadeia de cada pedido (Camada 5-A). A conferência da regra primordial da prova (Onda 196), na Camada 5, abre esta etapa, porque peça que não aborda a prova do caso não justifica as etapas seguintes.
Etapa 4. Juristas Conferentes, de um a três pelo tema, mais o transversal quando cabível, disparados em paralelo.
Etapa 5. Processualistas Conferentes, de um a três pela fase, disparados na mesma mensagem da Etapa 4. Na mesma mensagem segue o `conferente-tema-1124` em toda peça que fixe ou discuta o termo inicial dos efeitos financeiros (Onda 178).
Etapa 6. `red-team-peticao`, a contestação do INSS, recebendo o dossiê do caso (Onda 203).
Etapa 7. `julgador-opositor`, o julgador que procura razão para não acolher, recebendo o relatório da Etapa 6 e a Parte A do dossiê.
Etapa 7-A. `juiz-catanduva`, na mesma mensagem da Etapa 7, em toda peça dirigida à Subseção de Catanduva (Onda 179). Simula a sentença com os critérios e as fórmulas reais do juízo e aponta os trechos fora da linguagem da unidade.
Etapa 8. Decisor administrativo simulado, só em peça dirigida ao INSS ou ao CRPS.
Etapa 9. `black-team`, só em peça de ALTO RISCO ou por pedido expresso, recebendo o dossiê do caso e todos os relatórios anteriores.
Etapa 10. Camada 6, aferição de extensão e passada de enxugamento sem meta, depois de recebidos todos os pareceres, porque o pipeline é aditivo e o enxugamento vem por último.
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

Sempre que houver QUALQUER DÚVIDA sobre um julgado (Tema STF, Tema STJ, Tema TNU, Súmula, Enunciado CRPS, IRDR, IAC, PUIL, PEDILEF, REsp, ARE, RE, HC, AC, acórdão, tese fixada, ementa, número de processo, órgão julgador, relator, data de julgamento, trânsito em julgado, modulação de efeitos), a skill deve ABRIR IMEDIATAMENTE o Comet via `mcp__claude-in-chrome__*` e fazer a conferência em fonte primária, SEM aguardar a falha dos Níveis 2 e 3. Comet é o nome histórico da regra. O navegador hoje é o Claude in Chrome (`mcp__claude-in-chrome__*`) ou o navegador integrado do app (`mcp__Claude_Browser__*`), conforme a skill `pesquisa-jurisprudencia-chrome`.

Situações que ATIVAM automaticamente o gatilho da dúvida.

Primeiro, precedente citado sem confirmação prévia no catálogo local `base-precedentes-catalogo-vinculantes` ou no arquivo `references/CATALOGO-PEDILEFS-PARADIGMATICOS-TNU.md`.

Segundo, precedente cuja tese, número, relator ou data pareça inconsistente com a memória local do escritório.

Terceiro, precedente novo (posterior à última atualização do catálogo local) ou reafirmado após overruling.

Quarto, precedente cuja aplicação depende de modulação, tese complementar ou ADI/ADPF em curso.

Quinto, precedente citado pelo adversário para refutar tese da parte segurada, cuja veracidade deve ser conferida antes do enfrentamento.

Sexto, precedente-paradigma em PUIL/PEDILEF, hipótese em que o cotejo analítico exige transcrição literal e conferência no portal oficial do órgão (STF, STJ, CJF/TNU).

Portais oficiais para conferência direta no Comet.

STF em `https://portal.stf.jus.br` (Jurisprudência, Repercussão Geral, Súmulas).

STJ em `https://www.stj.jus.br` (Jurisprudência, Repetitivos, Súmulas).

TNU em `https://www.cjf.jus.br/cjf/corregedoria-da-justica-federal/turma-nacional-de-uniformizacao` (Temas, Súmulas, Questões de Ordem).

TRFs em `https://www.trf3.jus.br`, `https://www.trf4.jus.br`, `https://www.trf5.jus.br`, `https://www.trf1.jus.br`, `https://www.trf2.jus.br` (Consulta processual e jurisprudência regional).

CRPS em `https://www.gov.br/previdencia/pt-br/assuntos/previdencia-social/conselho-de-recursos-do-seguro-social-crss` (Enunciados, Resoluções, Comunicados).

TJSP em `https://www.tjsp.jus.br` (Jurisprudência da 17ª Câmara e demais órgãos).

Nunca aceitar o precedente citado por presunção quando houver dúvida. Sempre abrir o Comet e conferir. Se a fonte primária divergir da citação da peça, alterar a peça e registrar achado BLOQUEANTE de "dado objetivo fabricado ou incorreto".

Detalhamento operacional em `references/PROTOCOLO-VERIFICACAO-DINAMICA.md`, seção "Regra Comet para Julgados com Dúvida".

### Exemplo Prático de Eliminação de Achados Passivos

ANTES desta atualização, a skill emitia.

```
[IMPORTANTE] Verificação literal dos parágrafos não realizada em fonte primária.
Os §§ 2º, 9º, 10 e 11 do art. 92 vieram da base verificada do escritório, sem
abertura do inteiro teor oficial do RICRPS nesta sessão.
```

DEPOIS desta atualização, a skill executa a cascata e, em 90% dos casos, REGISTRA APROVADO automaticamente. Apenas se TUDO falhar, emite o IMPORTANTE com detalhamento de todas as 4 fontes tentadas.

### Log Estruturado de Verificações

Toda revisão registra ao final.

```
[RELATÓRIO DE VERIFICAÇÃO DINÂMICA]
Total de citações analisadas. 23.
Verificadas no Nível 1 (repositório local). 18.
Verificadas no Nível 2 (WebFetch direto). 4.
Verificadas no Nível 3 (WebSearch + WebFetch). 1.
Verificadas no Nível 4 (Comet/Chrome). 0.
Não verificadas (após cascata). 0.
```

### Nível 1 - Existência

Antes de aceitar qualquer citação, conferir que o artigo, tema ou súmula EXISTE. Procedimento.

Para normas (CF, EC, LC, Lei, Decreto, IN, Portaria) catalogadas em `base-legislacao-fontes-primarias`, abrir o arquivo correspondente em `C:\Users\VAIO\INSS\base-legislacao\` (no sandbox Linux, o mesmo repositório montado sob `/sessions/<sessão>/mnt/INSS/base-legislacao/`). Buscar o artigo com Grep ou Read.

Para precedentes (Tema STF/STJ/TNU, súmula, enunciado CRPS, IRDR, IAC), acionar a skill `precedentes-previdenciarios` para verificação dinâmica.

Para doutrina, exigir referência completa (autor, obra, edição, página) e marcar como NÃO VERIFICADA se não for da lista de doutrinadores reconhecidos do escritório.

### Nível 2 - Vigência

Confirmar que o artigo, tema ou súmula está VIGENTE na data do caso concreto. Procedimento.

Para artigos, ler INTEIRO incluindo notas de rodapé. Verificar marcações de "Revogado pela Lei X.XXX" ou "Vide". Se revogado, alertar expressamente "O artigo X da Lei Y FOI REVOGADO pela Lei Z em ano W. Avaliar direito adquirido ou tempus regit actum se aplicável".

Para precedentes, verificar se houve OVERRULING (Tema 503/STF que superou desaposentação, Súmula 86/TNU cancelada em 26/08/2021, etc).

### Nível 3 - Redação Literal

A citação deve corresponder à redação ATUAL do artigo ou à tese fixada do precedente. Procedimento.

Copiar a redação EXATA do arquivo, sem paráfrase. Preservar marcação "Redação dada pela Lei X.XXX" entre parênteses.

Atenção a artigos com múltiplas redações sucessivas (cf. art. 103 da Lei 8.213/91 que tem 3 redações). Conferir qual versão é aplicável pelo tempus regit actum.

Para precedentes, transcrever a TESE LITERAL fixada no julgamento (não a ementa). Tese vem do dispositivo final do voto-vencedor.

### Nível 4 - Modulação

Verificar se há modulação temporal de efeitos. Procedimento.

Para artigos alterados por lei posterior, verificar se a alteração tem efeitos retroativos ou apenas prospectivos.

Para Temas STF/STJ/TNU, verificar se há ADI ou ADPF que modulou aplicação. Caso clássico. Tema 1102 STF (Revisão da Vida Toda), cuja tese de 2022 foi superada pela cogência do art. 3º da Lei 9.876/1999, com modulação até 05/04/2024 e trânsito em 15/05/2026.

Para artigos da EC 103/2019, atentar à data de promulgação (13/11/2019) como marco temporal.

### Nível 5 - Número de Processo e Precedente

Quando o artigo for citado em conjunto com precedente, verificar.

O número do tema/repetitivo/súmula está correto.
O órgão julgador está correto (STF, STJ, TNU, TRF).
A data de julgamento está correta.
O nome do relator está correto.
A tese fixada está corretamente parafraseada ou transcrita.
O número do REsp/RE/PEDILEF/AgInt corresponde ao tema.

Se QUALQUER destes elementos gerar dúvida, aplicar a REGRA DE COMET PARA JULGADOS COM DÚVIDA (Onda 65) e abrir o Comet via MCP para conferência direta no portal oficial do órgão. Nunca protocolar peça com precedente cuja veracidade não tenha sido confirmada em fonte primária.

Dado objetivo fabricado (número de processo, relator ou data sem origem verificável) é achado **BLOQUEANTE** automático e impede o protocolo da peça.

### Saída Antialucinação

A peça que cite norma ou precedente NÃO VERIFICÁVEL em fonte primária deve ser SUSPENSA até verificação. Não há tolerância para "achismo" jurídico no escritório Tercini.

## AGENTES DO PLUGIN NA REVISÃO (Onda 81)

A revisão aprofundada despacha quatro frentes aos agentes do plugin, quando disponíveis na sessão.

Primeiro, a leitura adversária. Antes de fechar o relatório, despachar a peça e o dossiê do caso (Onda 203), com o inventário de provas com IDs, o CNIS e o histórico administrativo, ao agente `base-conhecimento-inss:red-team-peticao`. Ele confronta a peça com o dossiê, simula a contestação do INSS e da Procuradoria, devolve fragilidades por severidade (FATAL, GRAVE, MEDIA, MENOR) com blindagem recomendada e veredito de protocolo. A blindagem entra na peça como reforço de prova ou de fundamento positivo, nunca como parágrafo que nomeia e refuta defesa que o INSS ainda não apresentou (Onda 195). Os achados do agente entram no relatório desta skill com a severidade mapeada (FATAL vira BLOQUEANTE, GRAVE vira CRÍTICO, MEDIA vira IMPORTANTE, MENOR vira MENOR).

Segundo, o julgador opositor (Onda 140). Depois do red-team e antes de fechar o relatório, despachar a peça e a Parte A do dossiê do caso ao agente `base-conhecimento-inss:julgador-opositor`. Ele não veste a pele do INSS, veste a do julgador que procura razão sustentável para NÃO acolher o pedido, e devolve, nesta ordem obrigatória, a tabela de vulnerabilidades (PONTO VULNERÁVEL, TRECHO DA PETIÇÃO, POSSÍVEL FUNDAMENTO PARA REJEIÇÃO, NÍVEL DE RISCO, O QUE PRECISO REVISAR), os três melhores fundamentos para rejeitar o pedido usando só as fragilidades da peça e dos documentos e, só então, como revisar ou fortalecer cada ponto. Na primeira passada ele não reescreve, não elogia e não melhora o texto. Conclusão que depende de informação ausente vem marcada VERIFICAÇÃO HUMANA NECESSÁRIA e NÃO se aplica sem o documento. Os achados entram no relatório desta skill com a severidade mapeada (ALTO vira CRÍTICO, e BLOQUEANTE quando o fundamento leva a extinção sem mérito ou a perda de efeitos financeiros, MÉDIO vira IMPORTANTE, BAIXO vira MENOR). Os três fundamentos de rejeição vão transcritos no relatório, porque são a lista de prioridade da correção.

Segundo-A, o juiz de Catanduva (Onda 179). Em peça dirigida à Subseção de Catanduva, despachar na mesma mensagem do julgador opositor a peça e o mesmo material ao agente `base-conhecimento-inss:juiz-catanduva`. Ele decide com os critérios e as fórmulas extraídos de 78 sentenças e decisões do juízo (skill `base-juizo-catanduva`), devolve a sentença simulada, o que mudaria o resultado e até cinco trechos reescritos na linguagem da unidade. O resultado desfavorável entra como achado BLOQUEANTE quando aponta prova ausente ou extinção, e o achado de linguagem entra como MELHORIA.

Terceiro, a verificação de citações em lote. Quando a peça tiver três ou mais citações não confirmadas no catálogo local, despachar o lote ao agente `base-conhecimento-inss:verificador-precedentes`, que confere existência, vigência e tese literal em fonte oficial e devolve classificação por item. Dúvida isolada (uma ou duas citações) segue o fluxo normal dos Níveis 1 a 5 com a Regra de Comet.

Quarto-A, os MÉDICOS CONFERENTES (Onda 141). Havendo documento médico no caso, laudo pericial, relatório de assistente, exame de imagem ou audiometria, despachar o agente da área ANTES de conferir a tese, porque conferir argumento construído sobre leitura clínica errada é conferir a coisa errada, pela mesma razão que o `analista-cnis` roda antes nos casos de tempo. As áreas e os agentes são `medico-coluna` para coluna e hérnia de disco, `medico-membro-inferior` para joelho, quadril e pé, `medico-ombro` para manguito rotador, `medico-membro-superior` para punho, mão e dedo, `medico-psiquiatra` para transtorno mental, `medico-reumatologista` para fibromialgia e artrites, `medico-sensorial` para visão e audição, e `medico-doencas-graves` para câncer, coração, sistema nervoso, pulmão, rim e HIV. Até TRÊS por revisão, os das áreas que decidem. O parecer volta em uma página, em linguagem simples, e entra como camada CLÍNICA ao lado das demais. Achado clínico que derruba a tese sobe ao relatório principal no mesmo patamar do BLOQUEANTE. O parecer é INTERNO, não vai aos autos como prova e não substitui assistente técnico habilitado.

Quarto, a banca máxima (Onda 100). Em peça de ALTO RISCO, despachar ao agente `base-conhecimento-inss:black-team` DEPOIS da revisão desta skill e do red-team, entregando a peça, o dossiê do caso (Onda 203), o inventário de provas, o CNIS e os relatórios anteriores como insumo. Gatilhos objetivos de alto risco, recurso a STJ, STF ou TNU, ação rescisória, tese nova ou minoritária, revisão de grande valor, caso com derrota anterior no mesmo objeto, ou pedido expresso do usuário (black team, banca completa, conferência máxima). O black-team simula sete lentes jurídicas fixas MAIS lentes técnicas convocadas pela prova dos autos (médico do trabalho quando houver laudo, assistente social quando houver avaliação social, engenheiro de segurança do trabalho quando houver PPP ou LTCAT, contador previdenciário quando houver CNIS com pendência ou GPS, clínico da patologia dominante, perito agrário em rural, documentoscopista em suspeita de rasura, até quatro por sessão), todas com pareceres independentes antes do cruzamento, delibera em três rodadas e devolve veredito em três faixas com divergências declaradas. O parecer das lentes técnicas orienta o advogado e alimenta quesitos, não vai aos autos como prova nem substitui assistente técnico habilitado quando exigido. Os achados dele entram no relatório final com a mesma disciplina de recepção (verificar antes de aplicar, corrigir na causa raiz).

Quinto, o conferente do Tema 1124 (Onda 178). Em toda peça de concessão, restabelecimento ou revisão que peça termo inicial anterior à citação, e nas contrarrazões, recursos e petições de cumprimento de sentença que discutam o termo inicial, despachar o agente `base-conhecimento-inss:conferente-tema-1124` com a peça, a cópia do processo administrativo, a carta de exigência, se houve, e o órgão que vai julgar. Ele classifica cada documento pelo item da tese, aponta a tendência do órgão julgador e devolve no máximo cinco vereditos. Os achados entram com a severidade que ele atribui, e o BLOQUEANTE sobe ao relatório principal.

Os agentes somente verificam e reportam, nunca editam a peça. Toda correção decorrente dos relatórios deles é aplicada pela sessão principal, com nota datada. Sem os agentes disponíveis na sessão, executar as frentes inline, com as mesmas regras.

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
- Documentos referenciados por ID nas peças intermediárias, e "em anexo" na petição inicial e no mandado de segurança, sempre com emitente, data e trecho decisivo em negrito e itálico (Onda 174).
- Estrutura do Método Tercini (`peticao-previdenciaria/references/METODO-PETICAO-TERCINI.md`, Onda 174). Na petição inicial, endereçamento, qualificação copiada da procuração, nome da ação centralizado, 1. DA INEXISTÊNCIA DE AÇÃO JUDICIAL COM O MESMO OBJETO, 2. DOS FATOS com a subseção do fato decisivo, 3. DO [BENEFÍCIO] com a lei transcrita apenas no dispositivo controvertido e o restante em remissão na frase (Onda 182), seções adicionais, REQUERIMENTOS na ordem do método, valor da causa pelo art. 292 do CPC, fecho "Termos em que," e "Pede deferimento." e QUESITOS quando houver perícia. Nas demais peças, o esqueleto da seção 4 do método. Desvio de ordem ou de fórmula é achado IMPORTANTE.
- Voz do titular. "a Parte Autora", "a Autarquia Federal" depois da primeira menção na seção, virada "Entretanto, está equivocado o entendimento da Autarquia Federal, porque" e fecho do direito "Deste modo, Excelência". Os fatos ocupam a maior parte da peça, com data, documento e número, e a lei incontroversa transcrita em bloco é achado IMPORTANTE (Onda 182).
- Linguagem do juízo (Onda 176, `peticao-previdenciaria/references/ESTILO-MODELO.md`). Em peça dirigida a Catanduva, a peça usa o vocabulário, os conectores e a sequência do bloco-modelo da matéria extraídos de 78 decisões do juízo (Onda 179, `base-juizo-catanduva`). Conferir, em silêncio, os dez pontos da auditoria do manual (padrão reproduzido, uma ideia por parágrafo, frase clara, conectores necessários, continuidade, vínculo entre fato, prova e direito, ausência de repetição, fluidez, possibilidade de redução e erro jurídico ou probatório), e reportar só o resultado. A vírgula isolada entre verbo e complemento é conferida aqui, porque o medidor não a detecta.

### Camada 2 - Conformidade Normativa

Verifica fundamentação jurídica. Aciona automaticamente as skills relevantes como hub de integração.

Skills acionadas conforme tipo de peça.

- `base-legislacao-fontes-primarias` - verificação literal de artigos contra repositório verificado.
- `precedentes-previdenciarios` - vigência e tese literal de temas/súmulas.
- `base-tnu-admissibilidade-manual` - para PUIL/PEDILEF.
- `pedilef-cotejo-analitico-tnu` - cotejo analítico em duas etapas.
- `base-puil-pedilef-vedacao-materia-processual` - filtro Súmula 43/TNU.
- `tema-1124-instrucao-administrativa` - prévio requerimento administrativo.
- `base-efeito-translativo-tema-1124-defesa` - aplicação de ofício.
- `decadencia-revisao-previdenciaria` - art. 103 Lei 8.213/91.
- `ms-competencia-autoridade-coatora` e `base-ms-competencia-autoridade-coatora-inss-crps` - MS.
- `base-ms-cabimento-direito-liquido-certo` - cabimento MS.
- `documentos-comprobatorios-in128` - matriz probatória.
- `auditoria-ppp` - aposentadoria especial com PPP.
- `admissibilidade-barreiras-crps` - recurso CRPS.
- `recursos-superiores-crps` - recurso especial CRPS.
- `incidentes-instrucao-crps` - embargos CRPS.
- `lei-13460-usuario-servico-publico` - lei do usuário do serviço público.
- `reafirmacao-der` - DER reafirmada Tema 995/STJ.
- `analise-documental-incapacidade` - B31/B91/B94 Portarias 13, 14, 15/2026.
- `base-portarias-dpmf-inss-hub` - taxonomia das Portarias 990-996/2022 corrigida pela Onda 32.
- `base-cpc-honorarios-sucumbencia-previdenciaria` - Súmula 111/STJ e Tema 1050/STJ.
- `base-juros-correcao-monetaria` - Tema 810/STF e Tema 905/STJ.
- `tributacao-beneficios-previdenciarios` - IR sobre atrasados.
- `especificacao-provas` - réplicas e fase probatória.

A skill aciona APENAS as verificações pertinentes ao tipo de peça e ao caso concreto. Petição inicial JEF não aciona admissibilidade CRPS. Recurso ao CRPS não aciona tutela de urgência. PUIL aciona OBRIGATORIAMENTE base-tnu-admissibilidade-manual.

### Camada 3 - Coerência Fática

Cruza o conteúdo da petição com documentos anexados na conversa, CNIS quando disponível, processos administrativos e judiciais anteriores citados.

Verificações.

- Cada afirmação fática da petição tem suporte documental por ID.
- Datas, vínculos, valores e períodos consistentes.
- Documentos relevantes ignorados pela petição.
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
23. **Coloquialismo ou palavra informal no corpo da peça**, incluído o Parágrafo de Realidade ("só", "chega a", "mostra", "ficou nos motivos", "está fora do rol", "na roça"). Severidade MENOR, com a troca da tabela Registro formal de `peticao-previdenciaria/references/ESTILO-MODELO.md`; o `medir_peca.py` aponta as formas já corrigidas pelo titular (12/10/2026).
24. **Adjetivo no lugar da prova** (Onda 196, regra primordial). Severidade IMPORTANTE. A correção nomeia o documento e o dado que o adjetivo dispensava.
25. **Parágrafo de conceito que serviria a qualquer peça** (Onda 196, regra primordial). Descrição de instituto, requisito ou princípio segundo a doutrina, sem o documento ou a conduta do caso que o preenche. Severidade IMPORTANTE, e a correção substitui o conceito pelo dado do caso ou retira o parágrafo.
26. **Mesma conclusão repetida com outras palavras** (Onda 196, regra primordial). Severidade IMPORTANTE. A conclusão fica uma vez, no lugar em que a prova a sustenta.
27. **Conclusão que declara o direito demonstrado sem nomear a prova** (Onda 196, regra primordial). Severidade CRÍTICA, porque entrega ao julgador a afirmação sem o fundamento. A correção acrescenta documento, ID e dado, ou a remissão expressa à seção em que estão.

### Camada 5 - Integridade Probatória (NOVA)

Verifica se as provas no processo são adequadamente exploradas na peça.

**Conferência da regra primordial da prova (Onda 196, 11/12/2026).** Antes das demais verificações, confronta-se a peça com o inventário da prova de `peticao-previdenciaria/references/REGRA-PRIMORDIAL-PROVA.md`. Laudo médico, laudo pericial, perfil profissiográfico previdenciário, LTCAT, CAT, carteira de trabalho, CNIS e processo administrativo existentes nos autos ou na pasta do cliente e não citados na peça, sem razão registrada, são achado CRÍTICO. Seção que abre por conceito, e não pelo documento ou pelo dado que decide, é achado IMPORTANTE. Peça que poderia ser protocolada em nome de outro segurado com a troca do nome é BLOQUEANTE.

Verificações.

- Cada documento juntado tem referência por ID na peça.
- Cada documento que sustenta uma tese é citado no momento da tese, não apenas listado.
- Documentos que enfraquecem a tese estão SENDO confrontados (não escondidos).
- Documentos pendentes de juntada estão sendo pleiteados.
- Pedidos de prova (perícia, testemunhas, ofícios) estão direcionados a fatos específicos.
- Em réplicas, a especificação de provas segue a técnica da skill `especificacao-provas`.
- CNIS cruzado com documentação comprobatória conforme `documentos-comprobatorios-in128`.
- Nenhum parágrafo veio de peça de outro cliente. Trecho do MCP `acervo` é ponto de partida para redação nova, e reaproveitamento automático é VEDADO. O sinal de alerta é o dado que não bate com os autos deste cliente, como data, protocolo ou valor que a peça afirma e o processo não confirma. Severidade BLOQUEANTE.

Esta camada é especialmente crítica em.

- Aposentadoria especial (cruzamento de PPP com LTCAT).
- BPC/LOAS (cruzamento de IFBrM/TCQ com prontuários).
- Reconhecimento de tempo rural (início de prova material + testemunhas).
- Reconhecimento de união estável (prova material + temporalidade).
- Incapacidade B31/B32/B91/B92/B94 (laudos médicos + análise documental Portarias 13-15/2026).

### Camada 5-A - Cadeia de cada pedido (Onda 176, complemento)

Desde a Onda 180, a Camada 5-A despacha a peça ao agente `base-conhecimento-inss:revisor-cadeia-do-pedido` e incorpora o bloco devolvido. Quando a peça já traz o `peca.cadeia.md` da redação, a revisão confere se as correções foram aplicadas e repete o agente apenas sobre os pedidos alterados depois dele.

Cada pedido é conferido sozinho, pela ligação entre o pedido, os fatos, as provas, o cálculo, o valor ou o critério, quando houver, e a conclusão jurídica. O teste é o do leitor sem retorno, que parte do pedido e encontra cada elo sem procurar informação dispersa e sem refazer conta ou raciocínio. Os defeitos são cinco, lacuna, salto lógico, fundamento genérico, prova não relacionada de forma explícita e cálculo sem demonstração. O protocolo, o que cada tipo de pedido exige, a severidade e o modelo do bloco do relatório estão em `references/CADEIA-DO-PEDIDO.md`. O elo que falta é buscado nos autos antes de ser apontado como lacuna. Regra permanente desde 12/10/2026, a Camada 5-A nunca é dispensada e suas correções pontuais são aplicadas na versão entregue sem aguardar o Passo 5, que continua valendo para os demais achados.

### Camada 6 - Extensão de Referência e Legibilidade (Onda 120, revista na Onda 181)

Esta camada existe porque o pipeline é aditivo. Os Juristas Conferentes, os Processualistas Conferentes e os Decisores Simulados devolvem sempre o fundamento que ficou de fora, e nunca o que sobra. Sem uma etapa que meça e retire a repetição, o crescimento da peça é o resultado natural do desenho. A medida, porém, é a compreensão do julgador, que lê uma vez só e decide, e não o número de páginas.

#### Extensão de referência por tipo de peça (preferencial, Onda 181)

Petição inicial, 7 páginas. Recurso inominado, 4 páginas. Manifestação sobre laudo, 3 páginas. Recurso ao CRPS, 3 páginas. Embargos de declaração, 2 páginas. Petições comuns, 2 páginas. Memorial, 2 páginas. Jurisprudência somada em toda a peça, 1 página.

Desde 17/10/2026, por determinação do titular, essas medidas são **referência preferencial, e não limite obrigatório**. O teto obrigatório e a meta de corte de 20% produziam peças com fato, prova ou raciocínio retirados, que o juiz não conseguia compreender. A peça tem a extensão que a compreensão de cada pedido exige. Peça que resolve a matéria em menos páginas está certa e não se completa, e peça que precisa de mais páginas não se corta para caber.

#### Como aferir

A extensão se mede sobre o arquivo gerado e se informa no relatório, antes e depois da revisão, sem gerar achado por si.

```bash
soffice --headless --convert-to pdf "<arquivo.docx>" --outdir /tmp
python3 -c "import pypdf,sys; print(len(pypdf.PdfReader(sys.argv[1]).pages))" "/tmp/<arquivo>.pdf"
```

Se a conversão falhar, a contagem de palavras do corpo serve de aproximação, com a ressalva de que é estimativa.

#### Mapa de função argumentativa, regra primordial (Onda 192, 10/12/2026)

Antes de propor qualquer melhoria de redação, a revisão identifica a função argumentativa de cada parágrafo e pergunta o que a argumentação perderia se ele fosse excluído. O relatório traz o mapa em lista, um item por parágrafo, com o número do parágrafo, a função (fato, prova, norma, requisito, refutação, pedido ou transição), o que se perde sem ele e a decisão de manter, fundir ou excluir.

O parágrafo sem perda identificada é marcado para exclusão. Os quatro primeiros vícios da regra primordial de `PADRAO-DE-ESCRITA.md` (adjetivo no lugar da prova, parágrafo genérico, repetição disfarçada e conclusão sem demonstração) são achados com a severidade dos itens 24 a 27 da Camada 4, elevada pela regra primordial da prova (Onda 196, 11/12/2026). O quinto, o parágrafo que antecipa e refuta argumento que a contestação, o recurso e a decisão não apresentaram, é achado IMPORTANTE e sai inteiro, porque entrega ao INSS a matéria de defesa (Onda 195); a revisão confere se a prova que afasta a fragilidade consta do fundamento positivo. Marcadas as exclusões, confere-se se a peça ainda preserva fatos, provas, fundamentos e requisitos, e a passada seguinte aplica o que nunca sai.

#### Aderência à controvérsia (Onda 205, 24/12/2026)

A peça se restringe ao fato controvertido, na forma da skill `peca-fato-controvertido`. A revisão confronta cada seção de mérito com o mapa `peca.controversia.md`. Seção ou parágrafo de mérito que não resolve ponto controvertido é achado IMPORTANTE de exclusão, requisito incontroverso desenvolvido em mais de uma frase é achado MENOR de redução, e ponto controvertido sem seção que o resolva é CRÍTICO. Peça sem o mapa recebe achado IMPORTANTE e o mapa é montado na revisão a partir do processo administrativo, da contestação ou da decisão recorrida.

#### Passada de enxugamento, sem meta

Toda peça passa por uma leitura de enxugamento antes do relatório final, sem meta de percentual. Saem apenas a repetição literal de fundamento já desenvolvido, a conclusão repetida ao fim de seção que já a trouxe, a fórmula vazia, o adjetivo de intensidade e o parágrafo de conceito que serviria a qualquer peça.

O critério é o teste de exclusão da regra primordial (Onda 196). Para cada parágrafo, registra-se a função argumentativa (fato, prova, norma aplicada ao fato, refutação, cálculo, pedido) e pergunta-se se a argumentação perderia sentido sem ele. Se não perderia, o parágrafo sai.

O que nunca sai. Fato ligado a prova, a prova indicada no ponto do fato, o cálculo ou a soma que sustenta o pedido, o requisito legal enfrentado, a explicação de como a norma se aplica ao caso, a transição que liga uma frase à outra, a ressalva ou o risco, e o elemento que a contestação previsível atacará. Na dúvida, o trecho fica.

O enxugamento retira unidade inteira e nunca encurta frase nem desfaz conectivo, porque o encurtamento produz o texto telegráfico (Onda 138). Depois dele, a cadeia de cada pedido (Camada 5-A) é conferida de novo, e trecho cuja retirada rompe um elo volta à peça. O relatório lista o que saiu, por seção, para conferência humana.

#### Conferência de persuasão (Onda 160)

Depois do enxugamento, a revisão confere quatro técnicas da seção "Persuasão com base empírica" de `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`. O argumento que o INSS ou a decisão apresentaram nos autos sem refutação em parágrafo próprio é achado IMPORTANTE, porque a peça perde a base de embargos por omissão. O argumento ainda não levantado, ao contrário, não se refuta na peça (Onda 195), e o parágrafo que o antecipa é achado IMPORTANTE de exclusão. O número do INSS lido antes do número do segurado na seção decisiva é achado MENOR, assim como o reconhecimento administrativo disponível nos autos e não usado como premissa. A pretensão redigida como pedido de exceção, quando cabe descrevê-la como aplicação ordinária de norma, também é achado MENOR.

#### Fusão de fundamentos

Por tese, um fundamento decisivo desenvolvido. Os demais entram em uma linha de menção, disponíveis para a réplica ou o recurso se o INSS os atacar, salvo quando o pedido não se compreende sem eles, caso em que se desenvolvem.

Essa regra é o freio direto do efeito aditivo dos Conferentes. O retorno deles entra na peça como fundamento decisivo, se for melhor que o adotado, ou como linha de menção. Nunca como seção nova.

#### Medição mecânica, primeiro (Onda 140)

Antes da amostragem, rodar `python3 peticao-previdenciaria/scripts/medir_peca.py peca.md --tipo <tipo>` sobre o Markdown da peça. O script aplica o padrão calibrado, parágrafo de 20 a 65 palavras (alvo de 30 a 55), frase de até 40 palavras fora de transcrição, transição entre as frases, vocabulário do manual da Onda 176, títulos, sem sequência de frases curtas, sem adjetivo de intensidade nem fórmula vazia, dispositivo citado com explicação, documento com ID e extensão de referência, esta apenas informativa. Cada linha da saída é um achado desta camada, com a severidade que o script atribui. Peça que FALHA no script volta para a redação antes de qualquer outra camada, porque revisar prosa fora da medida é revisar o que vai ser reescrito. A amostragem abaixo cobre o que o script não mede.

#### Amostragem de legibilidade

Extensão dentro da referência não garante leitura fácil. Sortear três parágrafos do miolo, um da fundamentação de fato, um da de direito e um do confronto, e conferir cada um contra quatro pontos.

1. O parágrafo tem de 3 a 5 linhas, com teto de 6, e suas frases se ligam pelos conectores do juízo (Onda 176, `peticao-previdenciaria/references/ESTILO-MODELO.md`).
2. A primeira linha não resume o que as seguintes explicam (proibição do parágrafo-modelo).
3. A abertura não é frase-decreto, e varia entre fato, data, documento por ID, norma ou consequência do parágrafo anterior.
4. Termo técnico indispensável aparece definido em meia frase na primeira ocorrência.
5. As frases são completas e encadeadas por conectivos. Sequência de três ou mais frases com menos de doze palavras e sem ligação entre elas é texto truncado, apontado pelo titular em 11/09/2026 como defeito tão grave quanto a prolixidade.
6. O parágrafo argumentativo traz fato, prova por ID e norma aplicada, juntos. Faltando um dos três, o parágrafo é alegação, lista ou doutrina, e não argumento.
7. Dispositivo legal citado vem acompanhado de uma frase que explica por que se aplica ao caso. Dispositivo listado sem essa frase é achado MENOR, e cinco ou mais na mesma seção elevam o conjunto a IMPORTANTE.
8. Não há adjetivo de intensidade nem acusação ao julgador ou à autarquia. "Manifestamente", "absurda", "teratológica", "flagrante" e similares saem, e no lugar entra a descrição precisa do erro e da consequência.

Falha em qualquer ponto gera achado, com o parágrafo transcrito e a reescrita sugerida. Falha em dois dos três parágrafos sorteados indica problema sistêmico, e a conferência se estende à peça inteira. O padrão de referência está em `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`, seção de redação argumentativa.

#### Severidade dos achados desta camada

Extensão acima da referência não gera achado, apenas informação no relatório (Onda 181). Gera achado a prolixidade concreta, isto é, a repetição de fundamento ou a fórmula vazia, como MENOR. Gera achado IMPORTANTE o corte que retirou fato, prova, cálculo, explicação de norma ou transição necessária à compreensão de um pedido.

Falha sistêmica de legibilidade, dois ou mais dos três parágrafos sorteados, IMPORTANTE.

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

- Tema aplicável não citado.
- Documento relevante não referenciado por ID.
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

Estrutura padrão entregue após apresentação do .docx.

**Título.** "RELATÓRIO DE REVISÃO AUTOMÁTICA DA PETIÇÃO - V2 APROFUNDADA"

**Cabeçalho.** Tipo de peça, rito, data, link computer:// do arquivo.

**Resumo executivo.** Duas a três frases indicando o resultado geral, com contagem de achados por severidade. Se houver BLOQUEANTES, destacar no topo com selo "PEÇA NÃO DEVE SER PROTOCOLADA".

**Painel de extensão.** Linha única, informativa, com o tipo de peça, a referência preferencial, as páginas antes e depois do enxugamento e o que saiu. Exemplo, "Petição inicial. Referência 7 páginas. Antes 9. Depois 8. Saíram duas repetições na seção 3."

**Cadeia dos pedidos (Onda 176).** Bloco CADEIA DOS PEDIDOS, uma linha por pedido com o veredito e a localização, seguido de O QUE ESCLARECER, CONECTAR OU REORGANIZAR, pedido a pedido, conforme `references/CADEIA-DO-PEDIDO.md`. Vício já reportado no bloco não se repete nas camadas.

**Achados por camada.** Ordem (Formal → Normativa → Fática → Argumentativa → Integridade Probatória → Extensão e Legibilidade). Dentro de cada camada, ordenados por severidade decrescente (Bloqueante → Crítico → Importante → Menor).

**Teto do relatório e consolidação (Onda 133).** O relatório consolidado tem DUAS PÁGINAS. BLOQUEANTE e CRÍTICO entram sempre, na frente. IMPORTANTE e MENOR entram até o teto, e o excedente vira uma linha de contagem por camada. Os pareceres dos agentes despachados, juristas, processualistas, decisores, analista do CNIS, red-team e black-team, NÃO se empilham no relatório. Cada parecer vai gravado na subpasta Claude do cliente, com uma página cada, e NÃO vai ao chat, salvo pedido expresso do titular. O consolidado recebe só os achados deles que mudam o resultado, DEDUPLICADOS e com a linha de origem (agente e item) para rastreio, porque dois agentes apontando o mesmo vício por lentes diferentes é um achado, não dois. A regra de subida continua a mesma, PRECLUSÃO IMINENTE, BLOQUEANTE e CRÍTICO sobem sempre. O relatório que empilha pareceres é o que o titular apontou como "muitas folhas que cansam o leitor", e o objetivo dele é que o titular leia o consolidado em cinco minutos e só abra o parecer gravado se quiser a origem de um achado.

**Resolver, não delegar de volta.** Achado do tipo "conferir X em fonte primária" só entra se a conferência foi TENTADA e falhou por bloqueio de acesso, e nesse caso diz qual fonte, qual via e qual o bloqueio. Achado que apenas recomenda ao titular fazer a conferência não é achado, é trabalho empurrado, e o titular pediu duas vezes que isso parasse. Regra 10 do protocolo.

**Modelo de achado individual.**

```
[BLOQUEANTE] Camada 2 - Conformidade Normativa
Citação fabricada. Tema 1.124/STJ atribuído a precedente sobre "prévio requerimento administrativo em aposentadoria especial". Verificação no repositório base-legislacao-fontes-primarias e em fonte primária mostra que o Tema 1124/STJ trata de outro tema. A citação não pode ser mantida.
Localização. Seção "DO DIREITO", terceiro parágrafo, página 4.
Correção sugerida. Verificar o tema correto que sustenta a tese pretendida ou suspender a citação.

[CRÍTICO] Camada 1 - Conformidade Formal
Competência territorial incorreta. A petição é dirigida à Subseção Judiciária de Catanduva, mas a qualificação do autor indica domicílio em Ribeirão Preto, que pertence à Subseção de Ribeirão Preto.
Localização. Endereçamento, página 1.
Correção sugerida. Redirecionar a peça à Subseção Judiciária de Ribeirão Preto.

[IMPORTANTE] Camada 5 - Integridade Probatória
Documento relevante não referenciado por ID. O CNIS (ID 13476890) confirma o vínculo em 03/2018 que sustenta a tese, mas a petição apenas menciona "conforme CNIS em anexo" sem ID.
Localização. Seção "DOS FATOS", quinto parágrafo.
Correção sugerida. Substituir por "conforme CNIS (ID 13476890)".

[MENOR] Camada 4 - Qualidade Argumentativa
Excesso de destaques. A página 6 contém 7 trechos em negrito fora de títulos e citações. Faixa ideal entre 2 e 3 negritos por página.
Localização. Página 6.
Correção sugerida. Manter negrito apenas em fatos-chave e elementos de prova.
```

**Quando não houver achados.** "Nenhum achado identificado. A petição está em conformidade com os padrões do escritório, com a legislação verificada no repositório base-legislacao-fontes-primarias, com os precedentes vigentes e com a coerência fático-probatória dos documentos disponíveis."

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

Se houver achados BLOQUEANTES, alertar.

"A peça contém [N] achados BLOQUEANTES que IMPEDEM o protocolo. Antes de qualquer correção automática, é necessário discutir a estratégia de cada item, pois pode haver impacto material no resultado pretendido. Posso detalhar cada bloqueio?"

Se houver achados CRÍTICOS, IMPORTANTES ou MENORES sem BLOQUEANTES, perguntar.

"Foram identificados [N] achados ([X] críticos, [Y] importantes, [Z] menores). Deseja que eu gere uma versão corrigida automaticamente? Posso também tratar apenas dos críticos."

Aguardar resposta. Se autorizado, gerar nova versão do .docx aplicando as correções e apresentar o arquivo corrigido. Se autorizado tratar apenas críticos, perguntar se também deseja sugestões para os demais.

A extensão acima da referência preferencial se informa em uma frase, sem proposta de novo corte (Onda 181). Corte adicional só se faz a pedido do titular, com o que sairia listado antes.

## CHECKLIST POR RITO

Ver detalhamento completo em `references/CHECKLIST-POR-RITO.md`. Resumo abaixo.

**JEF.** Revisão enxuta. Tolerar peças curtas. Flagrar excesso de fundamentação como MENOR. Verificar valor da causa (limite 60 SM).

**Rito ordinário federal.** Revisão completa. Esgotamento dos fundamentos normativos. Verificar reexame necessário (art. 496, § 3º, I, CPC; Súmula 490/STJ mitigada pelo Tema 1081/STJ na previdenciária) (auditoria 12/12/2026).

**CRPS.** Revisão completa. Verificações específicas de admissibilidade e processo administrativo. Recuo de 4 cm.

**Mandado de segurança.** Verificação obrigatória de cabimento, direito líquido e certo, autoridade coatora, competência territorial, prazo decadencial de 120 dias (art. 23 Lei 12.016/2009), pedido liminar e fundamentos no acordo do RE 1.171.152/STF (ex-Tema 1066, cancelado em 22/02/2021) se houver demora administrativa.

**PUIL/PEDILEF (TNU).** Verificação obrigatória das 4 hipóteses de cabimento (art. 12 §1º RITNU), paradigma válido (não TRF/STF/TST/TSE - QO 48), cotejo analítico em duas etapas, prequestionamento (QO 10/35/36 + Súmulas 282/356 STF + art. 1.025 CPC), não incidência das Súmulas 42/TNU (reexame fato) e 43/TNU (matéria processual), dialeticidade. Acionar OBRIGATORIAMENTE `base-tnu-admissibilidade-manual` e `pedilef-cotejo-analitico-tnu`.

**Títulos em todas as peças (Onda 162, determinação do titular).** O título de seção é formal, jurídico, numerado e nominal, iniciado por DA, DO, DOS ou DAS, nomeia o instituto, o requisito, o vício ou o pedido, tem até doze palavras e não traz fato, data, número, ID, adjetivo nem juízo de valor. A regra vale para petição inicial, recurso, réplica, mandado de segurança, recurso ao CRPS e peças às cortes superiores, e substitui a regra de títulos persuasivos e a exceção restrita às cortes superiores da Onda 157. Título fora do padrão é achado IMPORTANTE, e o `medir_peca.py` o aponta de forma mecânica.

**Réplica.** Estrutura de delimitação de pontos controvertidos/incontroversos (seção 1) + réplica compartimentalizada (seção 2) + reconsideração de tutela quando aplicável (seção 3) + pedidos de prova direcionados (seção 4). Tabela de fatos com colunas "Fato alegado", "Impugnação pelo INSS", "Situação processual".

**Memorial.** Limite de duas páginas (CRÍTICO se exceder). Framework EVO. Apenas elementos essenciais (questão central, fundamento para reforma, provas e resultados, pedido final).

**Petição administrativa de cumprimento de exigência (B31/B91/B94).** Mapeamento de cada inciso do art. 2º das Portarias 13 ou 15/2026 ao documento correspondente. Distinção "documentação médica" vs "documento médico". Conclusão pede prosseguimento da análise (B31/B91) ou agendamento de perícia presencial (B94).

**Cumprimento de sentença.** Verificação de cálculos, juros e correção (Tema 810/STF, Tema 905/STJ, EC 113/2021 SELIC), honorários (Súmula 111/STJ, Tema 1050/STJ, art. 85 §11 CPC), IR sobre atrasados (Tema 368/STF, RRA art. 12-A Lei 7.713), destaque de honorários (art. 22 §4º EAOAB), dialeticidade recursal.

## VERIFICAÇÕES AUTOMÁTICAS OBRIGATÓRIAS (PREFERÊNCIAS DO ESCRITÓRIO)

Toda revisão DEVE executar as verificações abaixo, conforme política consolidada do escritório.

1. **Competência territorial e material em toda petição inicial e MS.** Cruzar com domicílio do autor e foro pessoal. Acionar `ms-competencia-autoridade-coatora` para MS.

2. **Política de tutela de urgência em toda petição inicial.** Verificar conformidade com a política do escritório sem necessidade de instrução expressa.

3. **Tema 1124/STJ em toda petição de concessão ou revisão.** Verificar prévio requerimento administrativo. Alertar para risco de extinção sem mérito. Despachar o agente `conferente-tema-1124`.

4. **Prazo decadencial em toda análise de revisão de benefício já concedido.** Art. 103 Lei 8.213/91. Acionar `decadencia-revisao-previdenciaria`. Alertar quando a menos de 12 meses do esgotamento.

5. **Documentação comprobatória conforme IN 128/2022.** Acionar `documentos-comprobatorios-in128` como fonte primária.

6. **BPC para menores de 16 anos.** Aplicar critérios diferenciados de avaliação funcional e IFBrM.

7. **Tempestividade em toda análise de fase recursal.** Verificar prazo e alertar se houver risco de intempestividade ou dados insuficientes.

8. **Cruzamento de CNIS com documentação.** Quando CNIS for apresentado com outros documentos, cruzar automaticamente identificando divergências, vínculos ausentes, indicadores de pendência e períodos sem cobertura.

9. **Referência por ID em PJe.** Toda afirmação fática deve remeter ao ID. Vedado "conforme documentos em anexo".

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
- `documentos-comprobatorios-in128` para matriz probatória.
- `base-portarias-dpmf-inss-hub` para validar referências a Portarias 990-996/2022.
- `reafirmacao-der` em concessão com requisitos completados após DER.
- `analise-documental-incapacidade` em B31/B91/B94.
- `auditoria-ppp` em aposentadoria especial.
- `base-cpc-honorarios-sucumbencia-previdenciaria` para honorários.
- `base-juros-correcao-monetaria` para juros e correção.
- `tributacao-beneficios-previdenciarios` para IR sobre atrasados.

A revisão NÃO substitui a análise individual de cada skill. Funciona como VERIFICAÇÃO de que as skills relevantes foram corretamente aplicadas durante a geração da peça. Se identificar que skill relevante não foi consultada, o achado deve indicar EXPRESSAMENTE qual skill deveria ter sido acionada.

A revisão NÃO REALIZA cálculos previdenciários. Apenas verifica consistência com dados do CNIS e documentos.

## EVOLUÇÃO COM O TEMPO

Esta skill deve evoluir conforme novos achados sistêmicos forem identificados. Sempre que uma nova falha for descoberta em peça já protocolada, esta skill deve ser atualizada para incluir o novo anti-pattern, e a Onda Corretiva correspondente deve ser executada para varrer o plugin inteiro.

Histórico de evolução.

- **V1 (escritório).** 4 camadas, 3 severidades, 13 anti-patterns.
- **V2 (plugin Onda 33).** 5 camadas (adiciona Integridade Probatória), 4 severidades (adiciona BLOQUEANTE), 22 anti-patterns, integração com Manual TNU, fontes primárias verificadas e taxonomia das Portarias.

## LIMITAÇÃO CONHECIDA

Esta skill depende da disponibilidade do workspace `INSS\base-legislacao\` para a verificação literal de artigos. Em sessões sem o workspace, a skill ainda funciona mas marca a verificação literal como NÃO REALIZADA, recomendando WebFetch direto das URLs oficiais do Planalto registradas no índice da skill `base-legislacao-fontes-primarias`.

A skill `revisao-peticao` é apenas redirecionamento para esta desde a Onda 139. Não existe mais interpretação divergente a resolver.

## Juristas Conferentes, camada doutrinária obrigatória (Onda 110)

Duas famílias de conferência. DEZESSETE Juristas Conferentes, dezesseis temáticos e um transversal, que conferem o MÉRITO. E DOZE Processualistas Conferentes, que conferem a TÉCNICA. Toda revisão de peça DISPARA o jurista do tema, que confere se a corrente adotada é a mais favorável ao segurado, aponta a corrente melhor sustentada que ficou de fora e antecipa a leitura restritiva que o INSS oporá.

### Regra de identidade dos Juristas Conferentes

Eles discutem CORRENTES, nunca pessoas. É PROIBIDO a qualquer jurista atribuir posição, frase ou entendimento a autor, professor ou magistrado NOMINADO. A saída correta é "a corrente ampliativa sustenta", "a leitura restritiva do INSS afirma", "a doutrina majoritária entende". Doutrina nominada só entra na peça pela sessão principal, com referência bibliográfica verificável, ou não entra.

Razão da regra. Atribuir a autor vivo uma tese que ele não escreveu é o mesmo vício que o protocolo anti-alucinação combate na jurisprudência, e o red-team adversário derruba essa citação com facilidade.

### Mapa de disparo por tema

| Tema da peça | Agente |
|---|---|
| Agente nocivo, PPP, LTCAT, EPI, conversão, aposentadoria especial | `jurista-tempo-especial` |
| Segurado especial, rural, híbrida, prova material, pescador | `jurista-rural` |
| B31, B32, B91, B92, perícia, nexo, reabilitação, limbo (sem B94) | `jurista-incapacidade` |
| B94, sequela, consolidação, redução da capacidade, Anexo III, integração ao SB | `jurista-auxilio-acidente` |
| LC 142, IF-BrA, Fuzzy, grau, DID retroativa, conversão por grau | `jurista-aposentadoria-pcd` |
| BPC, LOAS, miserabilidade, grupo familiar, IFBrM, CadÚnico, irrepetibilidade | `jurista-bpc-loas` |
| Pensão por morte, auxílio-reclusão, união estável, maternidade, salário-família | `jurista-dependentes` |
| RMI, EC 103, transição, revisões, teto, concomitantes, acumulação, reafirmação | `jurista-calculo-revisoes` |
| CRPS, requerimento, exigência, IN 128, Portarias, erro administrativo, MS por mora | `jurista-processo-administrativo` |
| CNIS, contribuinte individual, indenização, carência, contagem recíproca, RT | `jurista-custeio-filiacao` |
| Cumprimento, RPV, precatório, juros, honorários, tributação, devolução | `jurista-execucao` |
| Magistério, funções de professor, EC 20, educação infantil | `jurista-professor` |
| Melhor DER, simulação, cenários, carteira futura, contribuição estratégica | `jurista-planejamento-aposentadoria` |
| RPPS, CTC, averbação, compensação, aluno-aprendiz, serviço militar | `jurista-rpps-reciproca` |
| Dano moral, mora, responsabilidade do empregador, Lei 14.128, MPF e canais | `jurista-responsabilidade-danos` |
| Acidentário, NTEP, CAT, concausa, competência estadual, TJSP | `jurista-acidentario-competencia` |
| TRANSVERSAL. Gênero, hipossuficiência, barreiras, vulnerabilidade | `jurista-vulnerabilidade-genero` |

### Regras de disparo

Fronteiras que NÃO se cruzam, sob pena de conferência errada. B31, B32, B91 e B92 são do `jurista-incapacidade`, que avalia INCAPACIDADE. O B94 é do `jurista-auxilio-acidente`, que avalia REDUÇÃO da capacidade e benefício de natureza indenizatória. A LC 142 é do `jurista-aposentadoria-pcd`, benefício CONTRIBUTIVO que avalia FUNCIONALIDADE pelo IF-BrA. O BPC é do `jurista-bpc-loas`, benefício ASSISTENCIAL avaliado pelo IFBrM e por vulnerabilidade econômica. Quatro regimes de reconhecimento distintos, quatro agentes.

Caso comum de disparo duplo. Ação de B31 ou B32 cujo laudo aponta sequela consolidada sem incapacidade pede TAMBÉM o `jurista-auxilio-acidente`, para conferir o pedido sucessivo de B94.

Zero. O `jurista-vulnerabilidade-genero` é TRANSVERSAL e não compete com os demais. Dispare-o SEMPRE que houver segurada mulher em contexto rural, informal ou doméstico, pessoa com deficiência, idoso, analfabeto ou qualquer hipossuficiência probatória, EM ACRÉSCIMO ao jurista do tema.

Primeiro, disparar de UM a TRÊS juristas temáticos por revisão, escolhidos pelos temas efetivamente presentes na peça. Peça previdenciária quase sempre tem um tema de mérito e um de processo, e frequentemente um de custeio. Disparar os dezessete dilui e gasta contexto sem retorno.

Segundo, quando houver mais de um, disparar EM PARALELO na mesma mensagem, porque as conferências são independentes.

Terceiro, o parecer de cada jurista entra na revisão como camada DOUTRINÁRIA, ao lado das camadas formal, normativa, fática, argumentativa e de integridade probatória. Achado de jurista com severidade equivalente a CRÍTICO ou BLOQUEANTE sobe para o relatório principal.

Quarto, citação suspeita levantada por qualquer jurista NÃO se confirma nele. Despachar ao `verificador-precedentes`, que é quem confere em fonte oficial.

Quinto, em peça de ALTO RISCO os Juristas Conferentes NÃO substituem o `black-team`. Rodam antes, e o parecer deles alimenta a banca.

## Processualistas Conferentes, camada técnica (Onda 113)

Doze agentes de conferência PROCESSUAL, organizados por FASE e FUNÇÃO, não por artigo. Enquanto o jurista pergunta se a tese é a melhor, o processualista pergunta se a peça sobrevive ao rito. Substituem o antigo `jurista-processo-judicial`, que era genérico demais para conferir CPC.

Valem para eles as mesmas regras dos juristas. Discutem construções e nunca atribuem posição a autor nominado, somente conferem e reportam, e citação suspeita se despacha ao `verificador-precedentes`.

### Mapa de disparo por FASE da peça

| Fase ou objeto | Agente |
|---|---|
| Petição inicial, emenda, competência, valor da causa, pedidos, gratuidade | `processualista-postulatoria` |
| Tutela de urgência, evidência, liminar, implantação, descumprimento | `processualista-tutela-provisoria` |
| Especificação de provas, ônus, documental, pericial, testemunhal, saneamento | `processualista-prova` |
| Ataque a sentença ou decisão, cerceamento, art. 489, congruência, capítulos | `processualista-nulidades-e-sentenca` |
| Apelação, inominado, agravo, embargos, contrarrazões, dialeticidade | `processualista-recursos-ordinarios` |
| PUIL, PEDILEF, TNU, REsp, RE, prequestionamento, cotejo, relevância | `processualista-cortes-superiores` |
| Uso de tema, súmula, IRDR, IAC, ratio, distinguishing, modulação | `processualista-precedentes` |
| Ação anterior, repropositura, coisa julgada, rescisória, fato superveniente | `processualista-coisa-julgada-rescisoria` |
| Liquidação, cumprimento, RPV, precatório, impugnação, implantação | `processualista-cumprimento-de-sentenca` |
| Honorários, base de cálculo, destaque, gratuidade, custas, perícia | `processualista-honorarios-e-gratuidade` |
| Ação no Juizado Especial Federal, teto, renúncia, rito sumaríssimo | `processualista-jef` |
| Mandado de segurança, autoridade coatora, prazo de 120 dias, liminar | `processualista-mandado-de-seguranca` |

### Regras de disparo dos processualistas

Primeiro, disparar de UM a TRÊS processualistas, escolhidos pela FASE em que a peça está, e não pelo tema do benefício.

Segundo, dois deles são DE RITO e acompanham qualquer outro quando aplicáveis. O `processualista-jef` sempre que a ação estiver no juizado. O `processualista-mandado-de-seguranca` sempre que a peça for writ, caso em que ele substitui o `processualista-postulatoria`.

Terceiro, o `processualista-precedentes` dispara sempre que a peça citar tema, súmula ou enunciado, o que na prática é quase sempre. Ele NÃO confere a existência da citação, que é do `verificador-precedentes`, ele confere o USO.

Quarto, combinações típicas registradas. Petição inicial pede postulatória, tutela e prova. Recurso contra sentença pede nulidades-e-sentença, recursos-ordinários e precedentes. Fase executiva pede cumprimento-de-sentença e honorários. PUIL ou REsp pede cortes-superiores e precedentes.

Quinto, o achado de processualista com severidade PRECLUSÃO IMINENTE sobe SEMPRE ao relatório principal, porque é o único tipo de vício que não se conserta depois.

### Divisão de trabalho com os Juristas Conferentes

O jurista confere o MÉRITO, qual corrente sustentar e qual ficou de fora. O processualista confere a TÉCNICA, se o instrumento é o certo, se o ônus foi cumprido e se algo vai precluir. Em uma revisão completa, rodam de um a três de cada família, mais o transversal quando cabível.

Fronteira com o `jurista-execucao`. Ele cuida de CÁLCULO e TRIBUTAÇÃO, índices, juros, correção, imposto de renda e devolução de valores. O `processualista-cumprimento-de-sentenca` cuida do RITO da fase, prazos, impugnação, requisição e execução parcial. Em cumprimento de sentença os dois rodam juntos.

## Decisores Administrativos Simulados (Onda 114)

Três agentes que NÃO conferem, DECIDEM. Vestem a pele de quem vai julgar na via administrativa e proferem a decisão que aquele cargo proferiria, para que o indeferimento apareça ANTES do protocolo. Mesma lógica do `red-team-peticao`, aplicada ao INSS e ao CRPS.

| Peça a protocolar | Agente |
|---|---|
| Requerimento administrativo, cumprimento de exigência, pedido de revisão | `servidor-chefe-inss` |
| Recurso ordinário à Junta de Recursos | `conselheiro-junta-de-recursos` |
| Recurso especial à Câmara de Julgamento, PUJ, reclamação | `conselheiro-camara-de-julgamento` |

### Regras de uso

Primeiro, eles rodam ANTES do protocolo, nunca depois. Rodar depois é diagnóstico, rodar antes é prevenção.

Segundo, NÃO são pró-segurado. Simulam o decisor com fidelidade institucional, e é justamente essa fidelidade que os torna úteis. Parecer complacente aqui é cliente indeferido lá.

Terceiro, cada um devolve o resultado, a motivação no estilo do órgão, o porquê e a LISTA FECHADA do que mudaria o resultado. É essa lista que vira tarefa para a sessão principal.

Quarto, regra de identidade. Simulam CARGO e LÓGICA INSTITUCIONAL, jamais pessoa nominada, e só usam motivação com base normativa citável.

Quinto, o que cada um ensina ao escritório. O `servidor-chefe-inss` decide por checklist e trava de sistema, não aplica precedente judicial nem relativiza critério legal, de modo que pedido sustentado só em tese judicial cai na origem. O `conselheiro-junta-de-recursos` começa pela admissibilidade, porque não conhecer é a saída mais barata, e converte em diligência quando falta instrução que competia ao INSS. O `conselheiro-camara-de-julgamento` é o filtro mais letal, porque a Câmara não é terceira instância de mérito e a maioria dos recursos especiais cai por serem redigidos como novo recurso ordinário.

### Combinação com os Conferentes

Em peça administrativa, a ordem correta é redigir, conferir com o `jurista-processo-administrativo` e com o jurista do tema, e SÓ ENTÃO submeter ao decisor simulado da instância de destino. O decisor é o último filtro antes do protocolo, não o primeiro.

## Analista do CNIS na revisão (Onda 117)

Toda peça cuja causa de pedir dependa de tempo de contribuição, carência, qualidade de segurado ou salário-de-benefício passa pelo agente `analista-cnis` antes dos Juristas e dos Processualistas.

Razão da ordem. Conferir tese sobre contagem errada é conferir a coisa errada. O analista fixa os números, e só então o jurista discute a corrente e o processualista discute a técnica.

Achado dele com efeito BLOQUEANTE sobe ao relatório principal, no mesmo patamar da severidade PRECLUSÃO IMINENTE dos processualistas.

## MCPs da casa

Pesquisa obrigatória (Onda 169). Nenhuma norma, súmula, tema, enunciado ou acórdão citado nesta skill entra em peça, parecer ou orientação sem passar antes pelo MCP próprio, e nenhum MCP autoriza sozinho a marca [CONFERIDO]. O achado nasce [NÃO CONFIRMADO] e só sobe a [CONFERIDO] depois de lido na fonte oficial, na forma de `pesquisa-jurisprudencia-chrome`.

Legislação. O dispositivo se transcreve do MCP `normas`, por `obter_artigo` no identificador da norma e no número do artigo (exemplo, `lei-8213-1991` e `57`), lendo o campo `texto` e a última ocorrência de cada parágrafo, e a redação de outra época se lê por `redacao_na_data`. A IN 128/2022 se confere também pelo `norma_inss` do MCP `iurisprudencia`, que versiona parágrafo a parágrafo e já traz alterações ausentes da base local, como as da IN PRES/INSS 212/2026. Norma ausente das duas bases exige a fonte oficial a cada uso.

Jurisprudência. Tema, súmula e enunciado se conferem primeiro no catálogo `base-precedentes-catalogo-vinculantes` e no catálogo complementar da `auditoria-citacoes`, com atenção ao homônimo de outra corte. Enunciado do CRPS se lê em `enunciados_pleno_inss_crps`, na redação vigente e nas anteriores. Acórdão da TNU se localiza em `buscar_acordaos_tnu`. Acórdão do TRF3 e das Turmas Recursais se localiza em `buscar_acordaos_trf3`, na base local, e em `buscar_acordaos_trf3_jef`, consulta ao vivo. Ação civil pública que o INSS cumpre se lê no `norma_inss`, Portaria Conjunta 94/2024.

Acervo do escritório. O que o escritório já sustentou se lê no MCP `acervo`, por `buscar_tese_acervo`, `obter_trecho_acervo` e `precedentes_do_acervo`, cujo campo `corte` evita o homônimo. Detalhe em `base-acervo-escritorio`.

**Vedação.** O acervo existe para o advogado LER o que já sustentou. Reaproveitamento automático de texto de um cliente em peça de outro é VEDADO. O trecho é ponto de partida para redação nova, conferida contra os autos e contra a legislação vigente na data. O trecho é anonimizado, e o arquivo de origem não é.

Protocolo completo, coberturas e limites medidos em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".

Entrega no chat (Onda 171). O achado chega ao titular pela corrente e pelo órgão, sem número de processo, relator ou data, em até três parágrafos e com no máximo três dados concretos. A lista completa, com a marcação de cada item, vai em planilha anexa e na peça, na forma de `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.
