---
name: inicial
description: Monta a petição inicial pronta para distribuir - lê toda a pasta do cliente no Drive e as instruções do caso (CRM e To Do em transição), confere as citações de jurisprudência/legislação, faz leitura adversária (red-team), ajusta a peça e organiza a subpasta "Documentos da Peticao Inicial" (numerada, fatiada, curada) para PJe/ESAJ/Eproc. Use quando o pedido for montar/preparar a inicial e o jogo de provas de um cliente já triado, deixando tudo pronto para distribuição (nunca protocola).
---

Monte a peticao inicial e o jogo de provas de UM cliente, deixando tudo pronto
para distribuicao. ARGUMENTO: `<Cliente|CPF>`. Leia ANTES as preferências do titular e o `CLAUDE.md` da pasta de trabalho, nessa ordem de precedência sobre esta skill (doutrina;
legenda P/M/I/D/A/C; limitacoes do Drive; **Modelos de peticao - Padrao Ouro**;
**Analise de PPP**; **Leitura de documentos - cadeia OBRIGATORIA**; nomenclatura
nome + DDMMAAAA; estilo do escritorio). Gravacao automatica, com relatorio ao
final. NAO protocole, NAO envie nada, NAO sobrescreva arquivos. So prepare.

## 1. Acesso e carregamento
- **Fase 0-CRM (Onda 189, 05.12.2026).** Antes de pedir qualquer anexo ao titular, ler o caso pelo conector "CRM Tercini (assistente)" na ordem fixada em `base-protocolo-operacional-escritorio`, seção 1, Fase 0-CRM (`buscar_clientes`, `ficha_cliente`, `tarefas_caso` e `anotacoes_caso`, `processo_inteiro`, `documentos_caso` e `ler_documento`). Ao titular pede-se apenas o documento que o conector não devolver, pelo nome. Sem o conector na sessão, dizê-lo em uma linha e então pedir o anexo.
- Leia o caso no CRM antes do To Do: `buscar_clientes` (nome ou CPF), `ficha_cliente`, `analises_caso` e `anotacoes_caso`. O To Do segue em transição como histórico, na forma da regra 1 de `base-protocolo-operacional-escritorio`.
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
  **MODELO OURO** correspondente (beneficio + esfera), na pasta da regra 3 de `base-protocolo-operacional-escritorio`.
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
  `base-conhecimento-inss:red-team-peticao` (Onda 79), entregando a peca, o
  inventario de provas com IDs, o CNIS e o historico administrativo. O agente
  simula a contestacao do INSS e o voto contrario, devolve relatorio de
  fragilidades por severidade (FATAL, GRAVE, MEDIA, MENOR) com reforco
  recomendado e veredito de protocolo. Ele apenas critica, nunca edita - o reforco
  da peca e feito aqui, na sessao principal, pela prova e pelo fundamento
  positivo, nunca por paragrafo que antecipa defesa nao levantada ("nem se
  diga que"), vedado na Onda 195. Sem o agente disponivel, execute
  o mesmo roteiro inline.
- Roteiro minimo (do agente ou inline): os alertas de previo requerimento
  (Tema 350/STF), Tema 1124/STJ, decadencia (art. 103) e competencia seguem a
  secao VERIFICACOES AUTOMATICAS OBRIGATORIAS da `base-revisao-peticao-aprofundada`;
  somam-se prescricao quinquenal; qualidade
  de segurado/carencia; PPP extemporaneo ou sem NEN; EPI eficaz (Tema 555);
  coabitacao na pensao; etc.
- Consulte `base-revisao-peticao-aprofundada`, `base-efeito-translativo-tema-1124-defesa`
  e as `base-especial-*`/`defesa-probatoria-especial` pertinentes. Reforce a peca contra cada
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

## 8. Revisao aprofundada OBRIGATORIA (base-revisao-peticao-aprofundada). autocorrecao
- SEMPRE, antes de fechar a peca, rode a skill `base-revisao-peticao-aprofundada`
  sobre a versao revisada (passo 7): protocolo anti-alucinacao de 5 niveis
  (existencia, vigencia, redacao literal, modulacao, numero de processo/precedente)
  e as 5 camadas (formal, normativa, fatica, argumentativa, integridade probatoria),
  com severidade quadrupla (BLOQUEANTE / CRITICO / IMPORTANTE / MENOR).
- **Corrija automaticamente** os achados sanaveis, sem voltar a perguntar (coerente
  com a gravacao automatica deste fluxo): padrao visual/formatacao, dois-pontos fora
  de citacao literal ou enumeracao, referencia por ID, redacao literal de artigos, numero/tese de precedente
  trocado (substituir pela versao `[CONFERIDO]`), competencia territorial/material,
  fato classificado como "incontroverso" que o INSS impugnou (reclassificar como
  controvertido), fatos orfaos e provas orfas. Gere a peca ja corrigida mantendo o
  versionamento do passo 7, **sem sobrescrever** o original.
- **Honestidade radical (nao autocorrigir as cegas):** citacao de norma ou
  precedente NAO CONFIRMADA em fonte primaria e **removida/suspensa**, jamais
  inventada ou mantida. Achado BLOQUEANTE que exija decisao estrategica do Paulo
  (tese central apoiada em precedente inexistente, pedido incompativel com o rito,
  ausencia de previo requerimento (Tema 350/STF) ou de documento
  essencial nao levado ao INSS (Tema 1124/STJ), dado fatico que contraria o CNIS)
  **nao se resolve sozinho**, aplique o que for tecnico e **sinalize o restante em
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
- Grave a análise no CRM por `registrar_analise` (cliente por `buscar_clientes`, caso, título curto e texto completo), na forma da regra 1 de `base-protocolo-operacional-escritorio`.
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
  create_file, copy_file) e Microsoft To Do via Microsoft Graph, em transição.
- **MCP `crm`:** `buscar_clientes`, `ficha_cliente`, `analises_caso`, `anotacoes_caso` e `registrar_analise`. Os scripts do Microsoft Graph valem enquanto o To Do estiver em transição.
- **Skills de apoio (base/ponte):** `base-precedentes-catalogo-vinculantes`,
  `base-revisao-peticao-aprofundada`, `base-peticao-previdenciaria-padrao-visual`,
  `base-efeito-translativo-tema-1124-defesa`, as `base-especial-*` e a `ponte-*` do
  beneficio, alem das preferências do titular e do `CLAUDE.md` da pasta de trabalho.
- **Modelos Ouro 3.0:** pasta da regra 3 de `base-protocolo-operacional-escritorio`.

## Extensão

Extensão de referência da petição inicial, cerca de 7 páginas e 6 seções; a tabela única por tipo de peça está na Camada 6 da `base-revisao-peticao-aprofundada`. É referência, e não limite obrigatório: a peça tem a extensão que a compreensão de cada pedido exige, e dela sai apenas a repetição, nunca fato, prova, cálculo, explicação de norma ou transição. Antes de escrever, nomear em uma frase o ponto que decide, e o dado que o prova acompanha cada pedido. Regra 10 do protocolo e `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `trf3`, `iurisprudencia` e `acervo` antes da redação, com as decisões paradigma como controle da tese e [NÃO CONFIRMADO] para o que não for lido na fonte oficial, na forma de `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".

## Cadeia de cada pedido (regra permanente, 12/10/2026)

Toda peça produzida com esta skill passa, antes da entrega, pela conferência individual de cada pedido, ligando pedido, fatos, provas por ID, cálculo ou critério e conclusão jurídica, com correção pontual e sem reescrever a peça. Protocolo em `base-revisao-peticao-aprofundada/references/CADEIA-DO-PEDIDO.md` e Fase 2-A da `peticao-previdenciaria`.
