---
name: inicial
description: Monta a petição inicial pronta para distribuir - lê toda a pasta do cliente no Drive e as instruções do To Do, confere as citações de jurisprudência/legislação, faz leitura adversária (red-team), ajusta a peça e organiza a subpasta "Documentos da Peticao Inicial" (numerada, fatiada, curada) para PJe/ESAJ/Eproc. Use quando o pedido for montar/preparar a inicial e o jogo de provas de um cliente já triado, deixando tudo pronto para distribuição (nunca protocola).
---

**Regra primordial da prova (Onda 196, 11/12/2026).** Toda peça redigida por esta skill segue `peticao-previdenciaria/references/REGRA-PRIMORDIAL-PROVA.md`, que prevalece sobre as demais regras de redação. A peça se constrói sobre os documentos de prova do caso (laudo médico, laudo pericial, perfil profissiográfico previdenciário, LTCAT, CAT, carteira de trabalho, CNIS e processo administrativo), cada argumento nomeia documento, emitente, data, ID e dado, e ficam vedados o adjetivo no lugar da prova, o parágrafo de conceito que serviria a qualquer peça, a conclusão repetida e a conclusão sem prova, com teste de exclusão de cada parágrafo.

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
  `ESTILO-MODELO.md` (Onda 176, linguagem do juízo de Catanduva) e, em ação de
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
  dossie do caso montado pela `base-revisao-peticao-aprofundada` (Onda 203),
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
  na pasta; todo documento juntado deve ser citado na peca. Aponte **fatos orfaos**
  (sem prova) e **provas orfas** (nao citadas) e ajuste.

## 6. Curadoria das provas (incluir SO o que ajuda)
- Selecione apenas a prova que beneficia o segurado. **Exclua** documento incorreto
  ou prejudicial (ex.: PPP errado, laudo contrario, documento de outro cliente).
- No parecer, mantenha uma secao **"NAO JUNTAR"** listando cada documento excluido
  e o motivo.
- Para prova fraca porem **sanavel**, indique como fortalece-la (retificar PPP,
  pedir LTCAT/PGR, pericia indireta - Sumula 198/TFR, justificacao administrativa,
  CTC) e o que falta solicitar antes de distribuir.

## 7. Ajuste da peca (sem sobrescrever)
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
- Para cada documento a juntar, garanta um PDF proprio nomeado
  **`NN - <Tipo do Documento> - DDMMAAAA.pdf`** (NN = ordem de distribuicao, 2
  digitos). Ex.: `01 - Procuracao Judicial - 17062026.pdf`.
- **Fatie PDFs combinados**: baixe o original (`download_file_content` base64) para
  um arquivo local; separe por faixas de pagina com
  `python3 pdf_split.py <entrada.pdf> "1-2:Procuracao Judicial" "3:Declaracao de Hipossuficiencia" ...`
  (usa pypdf); suba cada parte com `create_file` na subpasta de destino. Os
  originais permanecem intactos na pasta principal.
- Se um sistema impuser limite de tamanho por arquivo, quebre o PDF grande em
  partes que caibam (e nomeie `... (parte 1 de N)`).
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
  `todo_anexo.py`, `todo_conclusao.py`, `pdf_split.py`, `docx_escritorio.py` (geracao
  da peca em .docx no padrao do escritorio) e `graph_tokens.json` valido.
- **MCP:** Google Drive (search_files, read_file_content, download_file_content,
  create_file, copy_file) e Microsoft To Do via Microsoft Graph.
- **Skills de apoio (base/ponte):** `base-precedentes-catalogo-vinculantes`,
  `base-revisao-peticao-aprofundada`, `base-peticao-previdenciaria-padrao-visual`,
  `base-efeito-translativo-tema-1124-defesa`, as `base-especial-*` e a `ponte-*` do
  beneficio, alem do `CLAUDE.md` do escritorio.
- **Acervo no Drive:** pasta "Peticoes Ouro" (Modelos Ouro por beneficio e tipo de peca).

## Extensão

Extensão de referência da petição inicial, 7 páginas, com jurisprudência transcrita em cerca de 1 página. É referência preferencial, e não limite obrigatório (Onda 181): a peça tem a extensão que a compreensão de cada pedido exige, e dela sai apenas a repetição, nunca fato, prova, cálculo, explicação de norma ou transição. Antes de escrever, nomear em uma frase o ponto que decide, e o dado que o prova acompanha cada pedido. Regra 10 do protocolo e `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## MCPs da casa

Pesquisa obrigatória (Onda 169). Nenhuma norma, súmula, tema, enunciado ou acórdão citado nesta skill entra em peça, parecer ou orientação sem passar antes pelo MCP próprio, e nenhum MCP autoriza sozinho a marca [CONFERIDO]. O achado nasce [NÃO CONFIRMADO] e só sobe a [CONFERIDO] depois de lido na fonte oficial, na forma de `pesquisa-jurisprudencia-chrome`.

Legislação. O dispositivo se transcreve do MCP `normas`, por `obter_artigo` no identificador da norma e no número do artigo (exemplo, `lei-8213-1991` e `57`), lendo o campo `texto` e a última ocorrência de cada parágrafo, e a redação de outra época se lê por `redacao_na_data`. A IN 128/2022 se confere também pelo `norma_inss` do MCP `iurisprudencia`, que versiona parágrafo a parágrafo e já traz alterações ausentes da base local, como as da IN PRES/INSS 212/2026. Norma ausente das duas bases exige a fonte oficial a cada uso.

Jurisprudência. Tema, súmula e enunciado se conferem primeiro no catálogo `base-precedentes-catalogo-vinculantes` e no catálogo complementar da `auditoria-citacoes`, com atenção ao homônimo de outra corte. Enunciado do CRPS se lê em `enunciados_pleno_inss_crps`, na redação vigente e nas anteriores. Acórdão da TNU se localiza em `buscar_acordaos_tnu`. Acórdão do TRF3 e das Turmas Recursais se localiza em `buscar_acordaos_trf3`, na base local, e em `buscar_acordaos_trf3_jef`, consulta ao vivo. Ação civil pública que o INSS cumpre se lê no `norma_inss`, Portaria Conjunta 94/2024.

Acervo do escritório. O que o escritório já sustentou se lê no MCP `acervo`, por `buscar_tese_acervo`, `obter_trecho_acervo` e `precedentes_do_acervo`, cujo campo `corte` evita o homônimo. Detalhe em `base-acervo-escritorio`.

**Vedação.** O acervo existe para o advogado LER o que já sustentou. Reaproveitamento automático de texto de um cliente em peça de outro é VEDADO. O trecho é ponto de partida para redação nova, conferida contra os autos e contra a legislação vigente na data. O trecho é anonimizado, e o arquivo de origem não é.

Protocolo completo, coberturas e limites medidos em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".

Entrega no chat (Onda 171). O achado chega ao titular pela corrente e pelo órgão, sem número de processo, relator ou data, em até três parágrafos e com no máximo três dados concretos. A lista completa, com a marcação de cada item, vai em planilha anexa e na peça, na forma de `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## Cadeia de cada pedido (regra permanente, 12/10/2026)

Toda peça produzida com esta skill passa, antes da entrega, pela conferência individual de cada pedido, ligando pedido, fatos, provas por ID, cálculo ou critério e conclusão jurídica, com correção pontual e sem reescrever a peça. Protocolo em `base-revisao-peticao-aprofundada/references/CADEIA-DO-PEDIDO.md` e Fase 2-A da `peticao-previdenciaria`.
