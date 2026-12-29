---
name: inicial
description: Monta a petição inicial pronta para distribuir - lê toda a pasta do cliente no Drive e as instruções do To Do, confere as citações de jurisprudência/legislação, faz leitura adversária (red-team), ajusta a peça e organiza a subpasta "Documentos da Peticao Inicial" (numerada, fatiada, curada) para PJe/ESAJ/Eproc. Use quando o pedido for montar/preparar a inicial e o jogo de provas de um cliente já triado, deixando tudo pronto para distribuição (nunca protocola).
---

**Redação da peça.** Toda peça redigida por esta skill segue o manual único `peticao-previdenciaria/references/ESTILO-MODELO.md`, que prevalece sobre qualquer regra de redação daqui. A peça é curta e trata apenas do que está em disputa. Cada ponto traz o fato e a prova que o decide, uma vez, e nenhum ID, data, artigo ou transcrição que não mude a decisão.

Monte a peticao inicial e o jogo de provas de UM cliente, deixando tudo pronto
para distribuicao. ARGUMENTO: `<Cliente|CPF>`. Leia ANTES o `CLAUDE.md` (doutrina;
legenda P/M/I/D/A/C; limitacoes do Drive; **Modelos de peticao - Padrao Ouro**;
**Analise de PPP**; **Leitura de documentos - cadeia OBRIGATORIA**; nomenclatura
nome + DDMMAAAA; estilo do escritorio). Gravacao automatica, com relatorio ao
final. NAO protocole, NAO envie nada, NAO sobrescreva arquivos. So prepare.

## 1. Acesso e carregamento
- `python3 graph_bootstrap.py`.
- Localize a tarefa do cliente no To Do (por nome/CPF) com `graph_client`
  (`list_lists`/`list_tasks`); use a tarefa ATIVA. Extraia list_id, task_id e
  **leia TODAS as instrucoes do corpo** (historico inteiro), checklist e anexos.
- Antes de ajustar a peca, consultar o MCP `acervo` para ver como o escritorio ja sustentou a tese, na Fase 0 da `peticao-previdenciaria`. O trecho e ponto de partida para redacao nova, e reaproveitamento automatico de texto de um cliente em peca de outro e VEDADO.

## 2. Leitura integral (cadeia obrigatoria)
- Localize a pasta do cliente no Drive e **leia a INTEGRALIDADE** de cada documento
  (CNIS, PPP, laudos, CTPS, processo/PA, procuracoes, comprovantes). Use OCR/
  `download_file_content` em base64 quando `read_file_content` falhar; se um arquivo
  exceder ~10 MB para download, **sinalize** e registre como nao lido.
- Leia tambem os anexos da tarefa (`todo_anexo.py`).
- Localize e leia a **peticao inicial ja existente** (subpasta `Claude`) e o
  **MODELO OURO** correspondente (beneficio + esfera) na pasta Peticoes Ouro.
- Leia o `peticao-previdenciaria/references/METODO-PETICAO-TERCINI.md` (Onda 174) e o
  `ESTILO-MODELO.md` (manual único de redação, que prevalece em conflito) e, em ação de
  Catanduva, a skill `base-juizo-catanduva` (Onda 179), com o bloco-modelo da
  matéria e o agente `juiz-catanduva` antes do protocolo. A
  peca ajustada segue a ordem de secoes, as formulas e a voz do titular, e a
  conferencia do item 7 inclui a estrutura do metodo, alem das citacoes e do visual.

## 3. Conferencia de citacoes (anti-citacao falsa)
- Para CADA sumula, Tema (STF/STJ/TNU), Enunciado CRPS, REsp/precedente e
  dispositivo legal citado na peca: confira no catalogo interno
  (`base-precedentes-catalogo-vinculantes/references/CATALOGO-*`) e, quando a rede
  permitir, na fonte oficial (STF/STJ/TNU/Planalto) via WebSearch/WebFetch.
- Marque cada citacao como `[CONFERIDO]` ou `[NAO CONFIRMADO - revisar]`. **Nunca**
  mantenha citacao nao verificada nem invente jurisprudencia. Corrija numeros/teses
  trocados.

## 4. Leitura adversaria (red-team)
- Despache a leitura adversaria ao agente do plugin
  `base-conhecimento-inss:red-team-peticao` (Onda 79), entregando a peca e o
  dossie do caso (`peticao-previdenciaria/references/DOSSIE-DO-CASO.md`),
  com processo, pasta do Drive, anotacoes, analises, tarefas e conversas de
  WhatsApp do CRM, separados em prova e informacao interna, e a lista das
  fontes nao lidas. O agente
  confronta a peca com o dossie e simula a contestacao do INSS, devolve relatorio de
  fragilidades por severidade (FATAL, GRAVE, MEDIA, MENOR) com blindagem
  recomendada e veredito de protocolo. Ele so critica, nunca edita - o reforco
  da peca e feito aqui, na sessao principal, pela prova e pelo fundamento
  positivo, nunca por paragrafo que antecipa defesa nao levantada ("nem se
  diga que"), vedado na Onda 195. Sem o agente disponivel, execute
  o mesmo roteiro inline.
- Roteiro minimo (do agente ou inline): previo requerimento administrativo
  (Tema 350/STF) e Tema 1124/STJ; decadencia; prescricao quinquenal; qualidade
  de segurado/carencia; PPP extemporaneo ou sem NEN; EPI eficaz (Tema 555/STF, ARE 664.335; auditoria 12/12/2026);
  coabitacao na pensao; etc.
- Consulte `base-revisao-peticao-aprofundada`, `base-efeito-translativo-tema-1124-defesa`
  e as `base-especial-*`/`defesa-probatoria` pertinentes. Reforce a peca contra cada
  fragilidade encontrada. Citacao suspeita apontada pelo red-team segue ao agente
  `verificador-precedentes` para conferencia em fonte oficial.
- Na mesma rodada, despache ao agente `base-conhecimento-inss:conferente-tema-1124`
  (Onda 178) a peca, a copia do processo administrativo, a carta de exigencia e o
  orgao que vai julgar. Ele confronta o termo inicial pedido com a tese do Tema 1124,
  com os 17 acordaos do STJ e com a tendencia do orgao julgador, e classifica cada
  documento pelo item da tese.

## 5. Coerencia fato x prova x valor
- Toda alegacao de fato e o valor da causa devem estar amparados por um documento
  na pasta. Aponte os **fatos orfaos** (sem prova) e ajuste. A peca cita apenas o
  documento que decide cada ponto; os demais entram na relacao de anexos.

## 6. Curadoria das provas (incluir SO o que ajuda)
- Selecione apenas a prova que beneficia o segurado. **Exclua** documento incorreto
  ou prejudicial (ex.: PPP errado, laudo contrario, documento de outro cliente).
- No parecer, mantenha uma secao **"NAO JUNTAR"** listando cada documento excluido
  e o motivo.
- Para prova fraca porem **sanavel**, indique como fortalece-la (retificar PPP,
  pedir LTCAT/PGR, pericia indireta - Sumula 198/TFR, justificacao administrativa,
  CTC) e o que falta solicitar antes de distribuir.

## 7. Ajuste da peca (sem sobrescrever)
- Antes do ajuste, grave ou confira o mapa `peca.controversia.md` com o bloco
  CONVENCIMENTO (skill `convencimento-juridico`). Se o plano mudar o fundamento que
  abre ou a prova a juntar, a peca se ajusta ao plano.
- Aplique as correcoes (citacoes, red-team, coerencia, padrao ouro/visual) e salve
  a versao ajustada como **NOVO** arquivo na subpasta `Claude`:
  `Peticao Inicial - <Cliente> - DDMMAAAA (revisada)`. Preserve o original.

## 8. Revisao aprofundada OBRIGATORIA (base-revisao-peticao-aprofundada) — autocorrecao
- SEMPRE, antes de fechar a peca, rode a skill `base-revisao-peticao-aprofundada`
  sobre a versao revisada (passo 7): protocolo anti-alucinacao de 5 niveis
  (existencia, vigencia, redacao literal, modulacao, numero de processo/precedente)
  e as 5 camadas (formal, normativa, fatica, argumentativa, integridade probatoria),
  com severidade quadrupla (BLOQUEANTE / CRITICO / IMPORTANTE / MENOR).
- **Corrija automaticamente** os achados sanaveis, sem voltar a perguntar (coerente
  com a gravacao automatica deste fluxo): padrao visual/formatacao, dois-pontos
  logicos, referencia por ID, redacao literal de artigos, numero/tese de precedente
  trocado (substituir pela versao `[CONFERIDO]`), competencia territorial/material,
  fato classificado como "incontroverso" que o INSS impugnou (reclassificar como
  controvertido), fatos orfaos e provas orfas. Gere a peca ja corrigida mantendo o
  versionamento do passo 7 — **sem sobrescrever** o original.
- **Honestidade radical (nao autocorrigir as cegas):** citacao de norma ou
  precedente NAO CONFIRMADA em fonte primaria e **removida/suspensa**, jamais
  inventada ou mantida. Achado BLOQUEANTE que exija decisao estrategica do Paulo
  (tese central apoiada em precedente inexistente, pedido incompativel com o rito,
  ausencia de previo requerimento Tema 1124/STJ, dado fatico que contraria o CNIS)
  **nao se resolve sozinho** — aplique o que for tecnico e **sinalize o restante em
  destaque** no relatorio de prontidao.
- Registre no parecer e no relatorio o **log da revisao**: total de achados por
  severidade, o que foi autocorrigido e o que permanece pendente (com localizacao e
  a correcao aplicada/sugerida).

## 9. Montar a subpasta "Documentos da Peticao Inicial"
- Crie, dentro da pasta do cliente, a subpasta **`Documentos da Peticao Inicial`**
  (mime folder).
- **Ordem, nome, regra do documento de terceiro e limites do PJe e do e-SAJ:**
  skill `organizacao-arquivos-protocolo`, que prevalece sobre este passo.
- Para cada documento a juntar, garanta um PDF proprio nomeado
  **`NN - <Tipo do Documento> - DDMMAAAA.pdf`** (NN = ordem de distribuicao, 2
  digitos). Ex.: `01 - Procuracao Judicial - 17062026.pdf`.
- **Fatie PDFs combinados**: baixe o original (`download_file_content` base64) para
  um arquivo local; separe por faixas de pagina com pypdf; suba cada parte com `create_file` na subpasta de destino. Os
  originais permanecem intactos na pasta principal.
- Limite por sistema, divisao em partes (`09a`, `09b`) e renomeacao no Drive:
  `organizacao-arquivos-protocolo`, secoes 5 e 6; confira com
  `organizacao-arquivos-protocolo/scripts/conferir_protocolo.py`.
- Primeiro arquivo da subpasta: **`00 - Indice de Provas - DDMMAAAA`** (Google Doc),
  com a tabela *documento -> fato que prova -> item/paragrafo da inicial* e o
  checklist de admissibilidade por sistema/rito (PJe-JEF / ESAJ-TJSP / Eproc-Federal),
  inclusive previo requerimento administrativo.
- Apague os arquivos temporarios locais criados no fatiamento.

## 10. Gravar e relatar
- Conclusao (C) no To Do (`todo_conclusao.py`): max. 4 linhas, com o que foi
  montado, citacoes corrigidas/nao confirmadas, provas excluidas e bloqueios.
- Atualize o parecer na subpasta `Claude` (inclua a secao "NAO JUNTAR", o indice de
  provas e o resultado do red-team).
- **Relatorio de prontidao**: "Pronto para distribuir? SIM/NAO", sistema/rito
  sugerido, e a lista de bloqueios (ex.: falta procuracao assinada, falta comprovar
  previo requerimento, arquivo > 10 MB nao lido, citacao nao confirmada).

## Regras
- So juntar prova que ajuda; nunca jogar documento inutil/prejudicial no jogo de
  provas. Nunca citar jurisprudencia nao conferida.
- NAO renomear/apagar no Drive os originais (so criar novos na subpasta). NAO
  protocolar/distribuir (por ora; no futuro a juntada sera feita por controle do
  navegador). NAO enviar mensagens (so deixar prontas).
- Toda saida em portugues do Brasil com acentuacao correta; datas em BRT.

## Dependencias (necessarias no ambiente, inclusive no cowork)
Esta skill executa ferramentas. Para rodar, o ambiente precisa de:
- **Scripts Python (raiz do repo):** `graph_bootstrap.py`, `graph_client.py`,
  `todo_anexo.py`, `todo_conclusao.py`, `docx_escritorio.py` (geracao
  da peca em .docx no padrao do escritorio) e `graph_tokens.json` valido.
- **MCP:** Google Drive (search_files, read_file_content, download_file_content,
  create_file, copy_file) e Microsoft To Do via Microsoft Graph.
- **Skills de apoio (base/ponte):** `base-precedentes-catalogo-vinculantes`,
  `base-revisao-peticao-aprofundada`, `base-peticao-previdenciaria-padrao-visual`,
  `base-efeito-translativo-tema-1124-defesa`, as `base-especial-*` e a `ponte-*` do
  beneficio, alem do `CLAUDE.md` do escritorio.
- **Acervo no Drive:** pasta "Peticoes Ouro" (Modelos Ouro por beneficio e tipo de peca).

## Extensão

Extensão de referência da petição inicial, 7 páginas, com jurisprudência transcrita em cerca de 1 página. É o limite esperado, e a maioria das peças fica abaixo dele. Para caber, sai o que não decide, nunca o fato, a prova, o requisito e a conta do ponto controvertido. A peça com várias teses excede o limite apenas na medida que cada tese exige, e o excesso e o motivo se informam ao titular fora da peça (`peticao-previdenciaria/references/ESTILO-MODELO.md`, seção "A mesma peça em todos os ritos"). Antes de escrever, nomear em uma frase o ponto que decide, e o dado que o prova acompanha cada pedido. Regra 10 do protocolo e `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## Alerta do juízo de Catanduva

Antes de redigir ação de Catanduva, abrir a `alerta-juizo-catanduva`, conferir cada assunto do caso e comunicar ao titular o requisito em aberto, a começar pelo LTCAT quando o PPP for omisso. A redação prossegue, com o item registrado na lista do que falta, e o titular decide se ajuíza. Os alertas se gravam no mapa, sob o título ALERTA DE CATANDUVA, sem o qual o `md2docx.js` não gera o .docx.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Cadeia de cada pedido (regra permanente, 12/10/2026)

Toda peça produzida com esta skill passa, antes da entrega, pela conferência individual de cada pedido, ligando pedido, fatos, provas por ID, cálculo ou critério e conclusão jurídica, com correção pontual e sem reescrever a peça. Protocolo em `base-revisao-peticao-aprofundada/references/CADEIA-DO-PEDIDO.md` e Fase 2-A da `peticao-previdenciaria`.

## Posição de cada instância (tabela do caso)

Em todo caso com período especial, entregue ao titular a tabela com a posição do INSS, do CRPS, de Catanduva, das Turmas Recursais, da TNU, STJ e STF e do TRF3 sobre cada período e agente. O roteiro e o programa que a monta a partir da matriz estão em `auditoria-ppp/references/TABELA-DO-CASO.md`. A tabela é interna e não entra na peça.

## Três pilares

Esta skill orienta ato a redigir. Antes da redação, o direito se demonstra no mapa da `peca-fato-controvertido` e o fundamento que abre se escolhe pela `convencimento-juridico`. Depois dela, a língua se confere pela `revisao-gramatical`. A ordem das fases está na `peticao-previdenciaria`.
