---
name: base-protocolo-operacional-escritorio
description: "Protocolo operacional do escritório Paulo Roberto Tercini Filho, aplicável a toda sessão, abaixo das preferências do titular e do CLAUDE.md da pasta de trabalho. Use SEMPRE ao registrar análise ou atendimento, ao fechar parecer, ao partir de Modelo Ouro, ao ler documento recebido, ao calcular tempo, RMI ou valor da causa, e ao pesquisar fonte oficial. Gatilhos. Registro no CRM, registrar_analise, analises_caso, ficha do cliente, To Do em transição, Modelo Ouro 3.0, Análise da Vida Completa, documento por ID no PJe, Prévius, subpasta Claude do cliente, MCPs de pesquisa, Obscura, fonte oficial arquivada, Prazo da IA. Registro da análise no CRM por registrar_analise, demais gravações a pedido. Fechamento do parecer com próximo passo e pendências. Peça a partir do Modelo Ouro 3.0 e no fluxo da peticao-previdenciaria. Parecer de uma página. Leitura integral com OCR e auditoria ponto a ponto. Cálculo é do Prévius. Skills centrais obrigatórias, com dados de cliente jamais em skill ou memória. Pesquisa nos MCPs da casa e conferência na fonte oficial. Rigor de fonte fora do previdenciário. Tetos dos documentos que as preferências não tratam. Balanço pós-ação ao fim de decisão desfavorável, recurso julgado, peça devolvida ou tarefa refeita, com as quatro perguntas, autoexame do escritório e retorno da lição à base."
---

# Protocolo Operacional do Escritório

Anexo operacional do escritório Paulo Roberto Tercini Filho (OAB/SP 331.110). Aplica-se a toda sessão. Vigente desde 05/09/2026, reorganizado na Onda 187 (29/11/2026).

**Precedência.** As preferências do titular prevalecem sobre o CLAUDE.md, e o CLAUDE.md prevalece sobre esta skill. Esta skill detalha a operação e não repete regra de escrita, extensão, rigor, postura ou gatilho, que ficam nas preferências.

Cada assunto tem um lugar único. Escrita, extensão, rigor, postura e gatilhos estão nas preferências do titular. Pasta, registro, ferramentas e ordem de pesquisa estão no CLAUDE.md da pasta de trabalho, e esta skill os detalha. O detalhe técnico de cada benefício, peça ou conector está na skill própria.

---

## 1. Registro da análise e do atendimento

**Leitura livre.** O CRM se lê sem pedido, pelo MCP `crm` (`buscar_clientes` e `ficha_cliente` para localizar, `analises_caso`, `anotacoes_caso`, `tarefas_caso`, `agenda`, `documentos_caso`, `ler_documento` e `processo_inteiro` para o caso). Antes de processar um cliente, ler todas as tarefas e anotações dele. Um cliente com vários pedidos simultâneos tem tarefas distintas, e isso é intencional.

**Fase 0-CRM (Onda 189, 05.12.2026).** Antes de pedir qualquer anexo ao titular, leia o caso pelo conector "CRM Tercini (assistente)", nesta ordem:
1. `buscar_clientes` pelo nome do Projeto, pelo nome ou pelo CPF.
2. `ficha_cliente`.
3. `tarefas_caso` e `anotacoes_caso`, para os prazos e o último despacho.
4. `processo_inteiro`, para os autos judiciais.
5. `documentos_caso` e `ler_documento`, para CNIS, PPP, laudo, carta de concessão e HISCRE.

Peça ao titular apenas o que o conector não devolver, com o nome do documento que falta. Se o conector não estiver disponível na sessão, diga isso em uma linha e então peça o anexo. Este é o texto único da regra; `triagem`, `triagem-caso-novo`, `peticao-previdenciaria`, `inicial`, `inicial-inss`, `requerimento-administrativo-inss`, `ponte-orquestrador-previdenciario` e `auditoria-ppp` apenas remetem a ele.

**Data e prazo só com fonte (Onda 189, 05.12.2026).** Toda data citada em peça, e-mail, mensagem ou parecer tem uma de duas origens:
- o prazo registrado no CRM (`tarefas_caso`, campo de exigência ou prazo fatal anotado), citado como tal;
- a contagem mostrada passo a passo, com o termo inicial, a regra (dias úteis ou corridos, art. 219 do CPC, art. 224 do CPC, calendário do escritório) e o termo final.

Quando a data contada divergir da registrada no CRM, o texto não segue: aponte as duas e peça a conferência. Nunca afirme cópia, anexo, destinatário ou protocolo sem ter visto o documento original. Sem o original, escreva "Não localizado". A `base-revisao-peticao-aprofundada` aplica esta regra na Regra Zero e na Camada 3.

**Análise jurídica.** A análise jurídica de cliente identificado se grava no CRM por `registrar_analise` ao final, sem pedido, na forma das preferências do titular (cliente localizado por `buscar_clientes` pelo nome do Projeto, pelo nome ou pelo CPF, caso se houver, título curto e texto completo, `feita_em` para análise antiga). Antes de gravar, ler `analises_caso` para complementar e não duplicar. Conversa sem cliente identificado não se grava. Gravou, conferir que gravou.

**Fechamento de peça no CRM (29/11/2026).** Concluída a peça, registrar no caso, pelo MCP do CRM (`registrar_anotacao` e `atualizar_caso`), a anotação da providência e o prazo calculado como Prazo da IA, nunca fatal. Antes de gravar, ler o prazo existente do caso. Havendo divergência de data, informar as duas datas ao Paulo na resposta e não sobrescrever o prazo fatal. A anotação feita no CRM e a nova data seguem ao Microsoft To Do pela sincronização, de modo que não se digita a mesma data duas vezes.

**Demais gravações.** `registrar_anotacao`, `criar_tarefa`, `concluir_tarefa`, `reagendar_tarefa`, `atualizar_caso`, `completar_cadastro` e as ferramentas de WhatsApp (`rascunhar_whatsapp`, `retorno_whatsapp`, `transferir_whatsapp`, `whatsapp_para_anotacao`) dependem de pedido do titular, salvo o fechamento de peça acima. Toda gravação apenas acrescenta, e o histórico nunca se edita nem se apaga.

**Microsoft To Do em transição.** O To Do fica como consulta de histórico até a desativação. Nele, a tarefa segue o padrão `Nome #CPF`, nenhuma entrada existente se edita ou se apaga, e a conclusão `(C)` dos fluxos que ainda a gravam (triagem, inicial e inicial-inss) entra no topo das Notes, com duas a três linhas, complementando a `(C)` da mesma data sem refazê-la. Sem os scripts do Microsoft Graph, o fluxo segue pelo CRM e registra no relatório que o To Do não foi lido.

## 2. Fechamento do parecer

O parecer em .docx gravado na pasta do cliente e o relatório de triagem terminam com duas seções, nesta ordem. A resposta de chat e o relatório com estrutura pedida pelo titular seguem as preferências.

**Próximo passo recomendado.** Um de três estados. `Pronto para /inicial`, `Pronto para /inicial-inss`, ou `Aguardando`, e neste caso nomeando exatamente o que falta.

**Pendências em aberto.** Carregada de uma rodada para a outra. Pendência que sai da lista sem ter sido resolvida é pendência perdida.

## 3. Toda peça parte do MODELO OURO

Origem em `G:\Meu Drive\Acervo de Modelos\Modelos Ouro 3.0`, lugar único desta referência, ao qual as demais skills remetem. Não havendo modelo do tipo, usar o mais próximo e SINALIZAR expressamente qual foi usado e por quê.

A peça segue o fluxo da skill `peticao-previdenciaria`, e o fluxo fica descrito apenas nela.

No PJe, documento SEMPRE referenciado por ID. Nunca "conforme anexo", nunca "documento em anexo".

Procuração, RAC e formulários saem dos modelos vivos do Drive, não de reconstrução.

## 4. Parecer

Parecer em .docx de ATÉ UMA PÁGINA, salvo na subpasta Claude do cliente.

Exceção com formato próprio. Aposentadoria com PPP, caso rural e processo judicial seguem a **Análise da Vida Completa**, com conclusão no topo, vida contributiva em ordem cronológica, contagem e caminhos ranqueados em a, b e c.

## 5. Documento recebido é lido na íntegra

Leitura integral, com OCR em português quando necessário, e análise crítica. Nunca leitura por amostragem.

Em processo administrativo de incapacidade ou de auxílio-acidente, LOCALIZAR a perícia médica federal e a decisão, extraindo NB, data e o motivo EXATO.

Laudo pericial, PPP e documentos rurais passam por auditoria ponto a ponto ANTES de qualquer peça.

## 6. Cálculo é do Prévius e do Claude Science

Cálculo de tempo, RMI e valor da causa é do Prévius. Não estimar, não improvisar.

Sem CNIS completo, NÃO calcular. Apontar o que falta.

Antes de pedir o print do Prévius, PROCURAR na pasta do cliente. Pedir o que já está na pasta gera retrabalho.

**Cálculo e leitura técnica (Claude Science, 05/12/2026).** O Prévius continua a fonte do cálculo oficial de tempo, RMI e valor da causa que entra na peça. Toda outra conta sobre dados do cliente roda no Claude Science, que executa o cálculo em código e guarda o registro de cada número, e nunca no texto da resposta.

- Toda conta sobre dados do cliente (média de salários, tempo, ruído, atrasados) roda no Claude Science, nunca no texto da resposta.
- Antes de calcular, transcrever a tabela-fonte (memória de cálculo, CNIS, PPP, laudo) para arquivo, com a fonte e a folha.
- Conferir a soma e o divisor declarados no documento do INSS antes de qualquer cenário alternativo.
- Gráfico e tabela saem como arquivo e são anexados ao CRM pela `registrar_analise`.
- O Claude Science não funciona em Projeto com threads. A parte de cálculo se faz em chat novo, fora do Projeto.

O uso fica restrito a cálculo, leitura de documento técnico extenso e pesquisa em literatura médica. Tese, peça e precedente continuam com as skills `base-` e `ponte-`. Este é o lugar único da regra; as skills de cálculo, laudo, ruído, fibromialgia, citações e triagem trazem apenas o roteiro próprio e remetem a esta seção. O mesmo bloco vai ao CLAUDE.md da pasta de trabalho, que fica fora do repositório.

## 7. Skills centrais, acionamento obrigatório

`base-precedentes-catalogo-vinculantes` antes de citar qualquer precedente.
`base-cnis-acerto-indicadores` em todo CNIS, com o agente `analista-cnis`.
`base-documentos-comprobatorios-in128` para checklist documental.
`base-revisao-peticao-aprofundada` em toda peça.
`base-peticao-previdenciaria-padrao-visual` para .docx.
`base-ms-cabimento-direito-liquido-certo` e `base-ms-competencia-autoridade-coatora-inss-crps` em mandado de segurança.
`base-validacao-formal-laudo-medico-checklist-ab` e `base-modelo-relatorio-medico-*` em laudos.
`base-calculo-rmi-ec103` em cálculo.
`ponte-workflow-*` para orquestração.
`auditoria-citacoes` para manutenção da base.
`base-acervo-escritorio` e o MCP `acervo` antes de redigir qualquer peça ou parecer, para ler o que o escritório já sustentou no tema.

Achado que se REPETE gera sugestão de skill nova.

Dados de cliente NUNCA entram em skill nem em memória permanente.

O MCP `acervo` responde pela produção do escritório e é base LOCAL. Reaproveitamento automático de texto de um cliente em peça de outro é VEDADO, e o trecho devolvido é ponto de partida para redação nova.

## 8. Pesquisa em fonte oficial

A pesquisa segue o texto único de `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs": MCPs da casa para localizar, Obscura para abrir a página pública oficial, navegador conectado indicado nas preferências do titular para a base com formulário ou sessão iniciada. O inteiro teor lido na fonte oficial se arquiva, e o relatório registra a via usada. O `portalin.inss.gov.br` traz a IN 128 consolidada com carimbo de atualização.

## 9. Consultas fora do previdenciário

Consultas de saúde do Paulo recebem terminologia técnica, verificação em BULA BRASILEIRA e pesquisa aprofundada. Sem simplificação e sem generalidade.

Decisão clínica continua sendo do profissional que acompanha, e a informação técnica serve para qualificar a conversa com ele, não para substituí-la.

Temas fora do previdenciário também exigem informação VERIFICADA. O rigor de fonte não é regra do direito previdenciário, é regra da casa.

## 10. Documentos que as preferências não tratam

As regras de escrita e de extensão do chat e das peças estão nas preferências do titular, e esta skill não as repete. Ficam aqui apenas os tetos dos documentos que as preferências não tratam, detalhados em `references/PADRAO-DE-ESCRITA.md`, e a seção Persuasão com base empírica do mesmo arquivo, citada pela preferência 1.9.

**Teto antes de redigir.** Todo entregável que não é peça nasce dentro de um teto declarado ANTES da redação. Parecer, uma página. Síntese do caso, duas ou três linhas. Relatório de auditoria ou de agente, resultado no chat na forma das preferências (itens 2.1 e 5.7), com o detalhamento gravado em arquivo na pasta do cliente.

**Linguagem pelo destinatário.** Cliente recebe texto simples, autoexplicativo e com o ponto que ele deve sustentar. Documento interno recebe técnica seca, sem didática. Juiz e conselheiro recebem o mínimo que prova o ponto.

**Sem quebra de linha artificial** em texto destinado ao CRM, ao WhatsApp ou a campo de formulário. Cada bloco em uma linha corrida.

**Medição da peça.** O `peticao-previdenciaria/scripts/medir_peca.py` aponta o parágrafo acima do teto para ser dividido em dois, ligados por transição, e nunca para ter conteúdo retirado.

## 11. Balanço pós-ação

Texto único do balanço pós-ação (Onda 190, 09/12/2026), adaptado do After Action Review. As demais skills remetem a esta seção e não o repetem.

**Quando se faz.** Decisão desfavorável total ou parcial (sentença, acórdão, decisão do CRPS, indeferimento, exigência, laudo pericial contrário), julgamento de recurso interposto pelo escritório, peça devolvida pela revisão com achado BLOQUEANTE ou CRÍTICO (FATAL ou GRAVE na leitura adversária), tarefa refeita por correção do titular e encerramento de sessão de trabalho no plugin. Pergunta objetiva não gera balanço.

**As quatro perguntas.**
1. **Resultado obtido.** O que a decisão, a exigência, o laudo pericial ou a revisão fixou, com data, órgão e ID.
2. **Resultado pretendido.** O pedido formulado e o fundamento que o sustentava, com o ID da peça.
3. **Causa da diferença.** Uma ou mais causas desta lista fechada: prova (faltou ou não foi valorada), tese (rejeitada ou não enfrentada), procedimento (prazo, rito, competência, admissibilidade), perícia, cálculo, vício da decisão. Cada causa leva a marca **atribuível ao escritório** ou **atribuível ao julgador**.
4. **Correção.** (a) No caso, a providência que leva ao objetivo (embargos, recurso, novo requerimento, prova nova), com o prazo registrado no CRM conforme a seção 1. (b) Na base, a skill a ajustar ou a anotação "sem lição sistêmica".

**Autoexame do escritório.** A auditoria da decisão (Fase 0 da `base-analise-decisao-tres-eixos` e `base-auditoria-adversarial-decisao-judicial`) cuida da causa atribuível ao julgador. O balanço acrescenta a causa atribuível ao escritório: documento disponível e não juntado, pedido mal delimitado, prova levada apenas a juízo com efeito no Tema 1124/STJ, quesito não formulado, prazo perdido, tese não prequestionada. A causa atribuível ao escritório gera sempre a saída 4(b).

**Forma no chat.** Bloco final **Balanço**, de no máximo três linhas, dentro do teto de palavras das preferências: resultado e objetivo; diferença e causa; correção com prazo ou skill. Trata de resultado e correção, nunca de rodadas, agentes ou versões. Quando a tarefa foi refeita por correção do titular, nada aparece no chat, e a lição segue apenas para a base.

**Forma fora do chat.** Com cliente identificado, o balanço completo se grava no CRM por `registrar_analise`, com o título "Balanço pós-ação" seguido da data da decisão. No trabalho do plugin, a lição vai à memória do projeto.

**Retorno da lição à base.** A lição sistêmica, a que vale além do caso, entra em `_base-conhecimento-inss/LICOES-APRENDIDAS.md`, uma linha por lição, com data, skill atingida e causa, **sem nome, CPF, NB ou número de processo**, porque o repositório é público. Lição que nasce de achado BLOQUEANTE ou FATAL, ou a mesma causa registrada duas vezes, entra na Onda seguinte como alteração da skill, e a linha sai do arquivo com o número da Onda que a aplicou.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `trf3`, `iurisprudencia` e `acervo` antes da redação, com as decisões paradigma como controle da tese e [NÃO CONFIRMADO] para o que não for lido na fonte oficial, na forma de `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".
