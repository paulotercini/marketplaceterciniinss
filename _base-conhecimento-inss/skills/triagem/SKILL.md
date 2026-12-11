---
name: triagem
description: Triagem diária das tarefas atribuídas a Paulo (vencendo hoje), cruzando o CRM, o To Do em transição, o Drive, a base de conhecimento e o CNIS, gravando a análise no CRM, a conclusão e o parecer. Complementa pareceres já existentes (não refaz) e mantém a lista de pendências em aberto. Use para processar a fila do dia, ou para triar um cliente específico passado como argumento.
---

Execute a triagem diária do escritório. Leia antes as preferências do titular e o `CLAUDE.md` da pasta de trabalho, nessa ordem de precedência sobre esta skill
(doutrina do assistente, legenda das iniciais, limitações das ferramentas,
nomenclatura e mapa de ativação de skills).
Siga EXATAMENTE os passos abaixo.

## 0. Postura e rigor (vale para toda a triagem)

- **Português do Brasil com acentuação correta** em tudo (conclusão, parecer,
  mensagem, nome de arquivo). Sem exceção. O `todo_conclusao.py` aborta conclusão
  sem acento, então escreva certo de primeira.
- **Proibido inventar.** Todo dado afirmado vem lido de documento. Sem documento,
  escreva "não consta / a confirmar". Sem confirmação de norma, tema ou
  precedente, escreva "Não localizado" e não afirme. Jurisprudência apenas depois de
  conferida em `base-precedentes-catalogo-vinculantes` (e, quando a rede permitir,
  na fonte oficial) e apenas se favorece o segurado. Marque `[CONFERIDO]` ou
  `[NÃO CONFIRMADO]`. Nunca apresente informação possivelmente desatualizada como
  vigente; sinalize quando o tema pode ter mudado.
- **Estilo do escritório.** O das preferências do titular, que prevalecem sobre
  esta skill em extensão, registro e formato.

## 1. Garantir acesso ao Microsoft Graph
Rode `python3 graph_bootstrap.py`.

## 2. Coletar as tarefas do dia
Rode `python3 triagem_do_dia.py` (sem argumento = hoje, horário de Brasília).
Grava `triagem_hoje.json`, leia-o.
- Se `total` = 0, informe que não há tarefas atribuídas ao Paulo vencendo hoje e
  PARE.
- Cada item traz `lista`, `list_id`, `task_id`, `title` ("Nome #CPF"), `body`,
  `checklist`, `anexos`.

## 3. Processar CADA tarefa (gravação automática, sem aprovação prévia)
**Fase 0-CRM (Onda 189, 05.12.2026).** Antes de pedir qualquer anexo ao titular, ler o caso pelo conector "CRM Tercini (assistente)" na ordem fixada em `base-protocolo-operacional-escritorio`, seção 1, Fase 0-CRM (`buscar_clientes`, `ficha_cliente`, `tarefas_caso` e `anotacoes_caso`, `processo_inteiro`, `documentos_caso` e `ler_documento`). Ao titular pede-se apenas o documento que o conector não devolver, pelo nome. Sem o conector na sessão, dizê-lo em uma linha e então pedir o anexo. Na triagem, cada cliente se lê primeiro pelo conector, e a pasta do Drive passa a ser a segunda fonte, aberta apenas para o que o CRM não devolver. Instrua o agente `triagem-caso` nesse sentido.

Para não sobrecarregar o contexto e impedir vazamento de dados entre clientes,
delegue cada cliente ao agente do plugin
`base-conhecimento-inss:triagem-caso`, um despacho por tarefa,
passando o item do JSON, os ponteiros da pasta no Drive e a instrução de
gravação do parecer. O agente já carrega o roteiro completo (modo
COMPLETO/COMPLEMENTO, leitura integral de CNIS/PPP/médicos/rurais, alertas
obrigatórios, relatório em 8 seções) e grava o parecer na subpasta Claude
quando instruído. Sem o agente disponível na sessão, delegue a um subagente
general-purpose com estas instruções. Em ambos os casos, lembre o agente de
ler o `CLAUDE.md` primeiro.

a) **Verificar se já existe parecer do cliente** na subpasta `Claude` da pasta
   dele no Drive (`search_files` por `title contains 'Parecer'` dentro do
   `parentId` da subpasta Claude). Isso define o modo de trabalho.

   - **NÃO existe parecer** → modo COMPLETO. Faça a análise integral (itens b a g).
   - **JÁ existe parecer** → modo COMPLEMENTO. NÃO refaça a análise do zero.
     **Leia o parecer mais recente**, as análises do CRM (`analises_caso`) e o histórico do To Do, entenda o que já foi
     concluído e o que ficou pendente, e faça **apenas o que a tarefa da nova data
     pede**, somando ao que já existe. O novo parecer é incremental, referencia o
     anterior pelo título e traz o que mudou.

b) **Entender a pendência** pelo `body` (entradas (P)/(D)/(M)/(I)/(A)/(C), mais
   recentes no topo), pelo `checklist` e pelos `anexos`. Identificar o **benefício
   pleiteado** e o que o Paulo precisaria fazer. Manter coerência com a análise
   anterior; não contrarie premissa de parecer anterior sem dizer expressamente
   por quê.

c) **Ativar as skills certas** (ver "Mapa de ativação de skills" no CLAUDE.md).
   Leia a(s) skill(s) do benefício e dos agentes/temas envolvidos em
   `_base-conhecimento-inss/skills/`, e SEMPRE `base-precedentes-catalogo-vinculantes`
   antes de afirmar qualquer tese. Rode as verificações automáticas obrigatórias
   do CLAUDE.md que couberem (Tema 1124, decadência do art. 103, qualidade de
   segurado, tutela de urgência, IN 128/2022 etc.).

d) **Localizar a pasta do cliente** no Drive via `search_files`
   (`title contains 'NOME'` ou `fullText contains 'CPF'`) e listar arquivos
   (`parentId = '<pasta>'`). Ler os documentos relevantes com `read_file_content`,
   seguindo a cadeia de leitura integral do CLAUDE.md (CNIS, PPP, rurais e médicos
   têm leitura obrigatória da integralidade; documento de imagem apenas com OCR; em
   dúvida ou rasura, perguntar ao Paulo). Se a pendência citar anexo da tarefa,
   ler com `python3 todo_anexo.py "<list_id>" "<task_id>" "trecho"`.

e) **Aplicar a doutrina do assistente** (seção correspondente do CLAUDE.md):
   - Conferir se a documentação do benefício está correta e completa; faltando
     algo importante (ex.: RG), destacar.
   - Analisar o **CNIS** e apontar indicadores a corrigir antes de protocolar
     (PREC, PEXT, PVNC, IGN, vínculo sem data fim, concomitância, competência
     abaixo do mínimo a complementar ou agrupar).
   - Reler o histórico e alertar **pendências esquecidas** (ex.: PPP nunca trazido).
   - Documento a terminar (ex.: autodeclaração) buscar ou criar já preenchido.
   - "Verificar digitalização" analisar os documentos digitalizados no contexto.
   - MS listar os documentos que faltam.
   - Apontar **renomeações sugeridas** (nome atual para nome correto), pois NÃO dá
     para renomear no Drive.
   - Precisando avisar o cliente, **redigir a mensagem pronta para copiar**.

f) **Gerar a CONCLUSÃO** objetiva, **máx. 4 linhas**, com achado e próximo passo.
   NÃO iniciar com data ou prefixo (o script adiciona "DD.MM.AAAA (C): "). Nunca
   inventar dados; faltando documento, dizer claramente. No modo complemento, a
   conclusão registra apenas o que foi feito na nova data.
   `python3 todo_conclusao.py "<list_id>" "<task_id>" "<conclusão>"`
   Em seguida, grave a análise completa no CRM por `registrar_analise`, com o cliente
   localizado por `buscar_clientes`, o caso, se houver, e o título
   `Triagem DD.MM.AAAA`, na forma da regra 1 de `base-protocolo-operacional-escritorio`.

g) **Salvar o parecer** na subpasta `Claude` da pasta do cliente (criar com
   create_file mime `application/vnd.google-apps.folder` se não existir), título
   `Parecer - <Cliente> - DD.MM.AAAA` (não sobrescreve o anterior, pois o Drive não
   atualiza nem apaga; cada data é um arquivo novo). O parecer contém contexto do
   benefício, checklist de documentos com faltantes em destaque, análise do CNIS,
   pendências do histórico, lista de renomeações sugeridas e mensagem ao cliente
   quando aplicável.
   - **OBRIGATÓRIO em todo parecer, uma seção final "Pendências em aberto"**, em
     destaque, listando tudo o que ainda falta (ex.: falta RG, falta PPP da empresa X,
     falta comprovante de residência, indicador de CNIS a corrigir, prazo a
     confirmar). No modo complemento, essa seção é **carregada do parecer anterior
     e atualizada** (o que foi resolvido sai, o que continua pendente permanece, o
     que surgiu entra). É o alerta que mantém o caso organizado e impede esquecer o
     que falta.

h) Retornar 1 linha de status: cliente, modo (completo ou complemento), conclusão
   resumida, link do parecer, pendências em aberto.

### Viabilidade pelos MCPs

No indicador de viabilidade, rode `buscar_acordaos_trf3` com a tese do caso, `data_inicial` de doze meses atrás e `polo_recorrente` em `inss` e em `segurado`, e registre a leitura dos dispositivos, nunca a taxa inferida sozinha. Em seguida `precedentes_do_acervo` com o precedente central, para saber se o escritório já sustentou a tese.

### Conferência semanal do resultado no CRM

Uma vez por semana, a triagem roda `casos_com_decisao_sem_resultado` no MCP do CRM, que lista os casos com decisão anotada e resultado vazio, e apresenta a lista ao titular para conferência. O preenchimento se faz por `atualizar_caso`, com o resultado conferido na decisão. Em 05/12/2026 o campo resultado estava preenchido em 79 dos 7.076 casos (1,1%), sem valor estatístico para a taxa de êxito por espécie e por vara. Passada a cobertura de 30% dos casos encerrados, a mesma consulta alimenta `base-juizo-catanduva` e o agente `juiz-catanduva`. Resultado desfavorável ou parcial preenchido nessa conferência abre o balanço pós-ação da `base-protocolo-operacional-escritorio`, seção 11 (Onda 190).

## 4. Relatório final
Tabela: Cliente | Modo | Conclusão | Parecer | Pendências em aberto. No topo,
destaque as tarefas bloqueadas por documento faltante (ex.: RG), indicador de
CNIS ou prazo a confirmar, consolidando as pendências de todos os clientes.

## Regras
- Escopo somente tarefas atribuídas ao Paulo (P) vencendo hoje (já filtradas).
  Quando o pedido trouxer um cliente específico como argumento, localize a tarefa
  ativa dele por nome/CPF e processe apenas ela (mesma cadeia b a h).
- Conclusão SEMPRE até 4 linhas, em português com acentuação, direta.
- Gravação automática em todas, sem etapa de aprovação.
- NÃO renomear nem apagar no Drive (apenas listar renomeações). NÃO enviar mensagens
  (apenas deixá-las prontas). NÃO usar Gmail salvo pedido explícito.
- Apagar arquivos temporários locais que criar.

## Dependências (necessárias no ambiente, inclusive no cowork)
Esta skill executa ferramentas. Para rodar, o ambiente precisa de:
- **Scripts Python (raiz do repo):** `graph_bootstrap.py`, `graph_client.py`,
  `triagem.py`, `triagem_do_dia.py`, `todo_anexo.py`, `todo_conclusao.py` e um
  `graph_tokens.json` válido.
- **MCP:** Google Drive (search_files, read_file_content, download_file_content,
  create_file) e Microsoft To Do via Microsoft Graph, em transição.
- **MCP `crm`:** `buscar_clientes`, `ficha_cliente`, `analises_caso`, `anotacoes_caso` e `registrar_analise`. Os scripts do Microsoft Graph valem enquanto o To Do estiver em transição.
- **Skills de apoio (base/ponte):** `base-precedentes-catalogo-vinculantes`,
  `base-cnis-acerto-indicadores`, `base-documentos-comprobatorios-in128` e a `base-*`/
  `ponte-*` do benefício de cada cliente, além das preferências do titular e do `CLAUDE.md` da pasta de trabalho (que traz
  o mapa de ativação de skills e as verificações automáticas).

## Extensão

Teto do parecer de triagem, 1 página, porque é parecer e segue a regra 4 do protocolo. Declarado antes de redigir, aferido no arquivo gerado, e documento que excede o teto volta para o corte com lista do que saiu. Antes de escrever, nomear em uma frase o ponto que decide, e apenas o dado que o prova entra. Regra 10 do protocolo e `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `trf3`, `iurisprudencia` e `acervo` antes da redação, com as decisões paradigma como controle da tese e [NÃO CONFIRMADO] para o que não for lido na fonte oficial, na forma de `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".
