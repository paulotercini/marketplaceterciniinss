---
name: inicial-inss
description: Monta o protocolo administrativo pronto para anexar no Meu INSS - lê toda a pasta do cliente no Drive e as instruções do To Do, confere a documentação obrigatória do benefício (IN 128/2022), antecipa exigências, cura as provas, ordena os arquivos pela lógica do INSS (categoria + cronologia interna) na subpasta "Documentos Protocolo INSS", redige a petição administrativa de 1 folha e a ficha de protocolo. Use quando o destino for o requerimento administrativo (Meu INSS), não o Judiciário (nunca protocola).
---

**Redação da peça.** Toda peça redigida por esta skill segue o manual único `peticao-previdenciaria/references/ESTILO-MODELO.md`, que prevalece sobre qualquer regra de redação daqui. A peça é curta e trata apenas do que está em disputa. Cada ponto traz o fato e a prova que o decide, uma vez, e nenhum ID, data, artigo ou transcrição que não mude a decisão.

Monte o requerimento administrativo de UM cliente, pronto para anexar no Meu INSS.
ARGUMENTO: `<Cliente|CPF>`. Leia ANTES o `CLAUDE.md` (doutrina; legenda P/M/I/D/A/C;
limitacoes do Drive; **Analise de PPP**; **Leitura de documentos - cadeia
OBRIGATORIA**; nomenclatura nome + DDMMAAAA; estilo do escritorio) e a(s)
skill(s) do beneficio (`ponte-*`, `base-*`). Gravacao automatica, com relatorio
ao final. NAO protocole, NAO envie nada, NAO sobrescreva arquivos. So prepare.

Diferenca para o `/inicial`: aqui o destino e o **Meu INSS** (administrativo), nao o
Judiciario. Muda a subpasta, a numeracao/ordem dos arquivos e a peca (peticao
administrativa de 1 folha, sem lei/decreto).

## 1. Acesso e carregamento
- `python3 graph_bootstrap.py`.
- Localize a tarefa do cliente no To Do (por nome/CPF) com `graph_client`; use a
  tarefa ATIVA. Leia TODAS as instrucoes do corpo (historico), checklist e anexos.
- Identifique o **beneficio pretendido** e a **DER pretendida**.
- Antes de ajustar a peca, consultar o MCP `acervo` para ver como o escritorio ja sustentou a tese, na Fase 0 da `peticao-previdenciaria`. O trecho e ponto de partida para redacao nova, e reaproveitamento automatico de texto de um cliente em peca de outro e VEDADO.

## 2. Leitura integral (cadeia obrigatoria)
- Localize a pasta do cliente no Drive e **leia a INTEGRALIDADE** de cada documento
  (CNIS, PPP, laudos/relatorios medicos, exames, CTPS, documentos rurais,
  procuracoes, certidoes, identificacao). Use OCR/`download_file_content` base64
  quando `read_file_content` falhar; arquivo > ~10 MB que nao baixa: **sinalize**.
- Leia os anexos da tarefa (`todo_anexo.py`).
- **Extraia as datas internas** que definem a ordem (ver passo 5): periodos de
  trabalho de CADA PPP; data de confeccao de cada relatorio/exame medico; data do
  fato em cada documento rural (NF, contrato, bloco de produtor etc.).

## 3. Documentacao obrigatoria (IN 128/2022) — checklist anti-exigencia
- Consulte a skill do beneficio e liste os documentos **exigidos** para aquele
  pedido (ex.: especial -> PPP/LTCAT; BPC -> CadUnico/composicao familiar/laudos;
  rural -> autodeclaracao + inicio de prova material; pensao -> certidao de obito +
  prova de uniao/dependencia; incapacidade -> documentos medicos).
- **Destaque o que falta** e deixe a lista pronta para o Paulo solicitar ao cliente.

## 4. Antecipar a carta de exigencia (red-team do analista)
- Simule o que o analista do INSS costuma exigir naquele beneficio (qualidade de
  segurado/carencia, PPP sem campo X, periodo de carencia rural, atualizacao de
  CadUnico, laudo recente, etc.) e ja resolva/anexe o que der, ou aponte a
  pendencia no relatorio.

## 5. Curadoria e ordenacao (logica do INSS)
- **Cure**: junte so o que ajuda; **exclua** documento prejudicial/incorreto (ex.:
  PPP errado, exame de outro cliente). Mantenha no parecer a secao **"NAO JUNTAR"**
  com cada exclusao e o motivo.
- **Ordem dos arquivos** = categoria (na sequencia abaixo) e, **dentro de cada
  categoria, ordem CRONOLOGICA do que esta escrito no documento** (nao a data do
  arquivo):
  1. Procuracao Administrativa
  2. Documento de Identificacao (RG/CPF/CNH)
  3. Certidao (Nascimento ou Casamento)
  4. **PPPs** — na ordem dos **periodos de trabalho** (mais antigo -> mais recente),
     lidos do proprio PPP
  5. **Relatorios medicos** — ordem cronologica (data do relatorio)
  6. **Exames medicos** — ordem cronologica (data do exame)
  7. **Documentos rurais** — ordem cronologica pelo conteudo (ex.: NF 1999 antes do
     contrato de parceria 2008)
  8. Demais (CNIS, comprovante de residencia, CadUnico, autodeclaracao etc.)

## 6. Montar a subpasta "Documentos Protocolo INSS"
- Crie, dentro da pasta do cliente, a subpasta **`Documentos Protocolo INSS`**.
- Nomeie cada arquivo com **prefixo de 2 digitos pela ordem de leitura** (passo 5):
  **`NN - <Tipo> - DDMMAAAA.pdf`**, tipo com ate quatro palavras, sem parenteses
  e sem ponto, nome com ate 50 caracteres (ex.: `04 - PPP Cica - 15032001.pdf`,
  `06 - Relatorio Medico - 12032019.pdf`, `08 - NF Rural - 10061999.pdf`).
- Primeiro arquivo: **`00 - Requerimento Administrativo - DDMMAAAA`** (a peticao de
  1 folha do passo 7).
- **Ordem, nome curto, renomeacao no Drive e divisao:** skill
  `organizacao-arquivos-protocolo`, que prevalece sobre este passo. No Meu INSS
  todo arquivo tem **menos de 5 MB**; o maior e dividido em `NNa`, `NNb`. Confira
  com `conferir_protocolo.py <pasta> --sistema inss`. Apague os temporarios.

## 7. Peticao administrativa de 1 folha (norte para o analista)
- **De preferencia uma folha** (limite da peticao comum no ESTILO-MODELO.md, 1 a 2 paginas). E um norte para bater o olho e entender o pedido — **sem
  explicacoes, sem fundamentacao**. Conteudo enxuto:
  - qualificacao minima do segurado e do procurador (OAB/SP 331.110);
  - **o que se requer** (beneficio + especie/B, DER pretendida);
  - **rol de documentos anexados** na ordem (espelha a subpasta).
- **NAO citar lei nem decreto.** Se for indispensavel citar legislacao, **apenas
  Instrucao Normativa do INSS ou suas portarias**. Tom direto, sem dois-pontos como
  separador logico. Salve como `00 - Requerimento Administrativo - DDMMAAAA` na
  subpasta e tambem na subpasta `Claude`.

## 8. Revisao aprofundada OBRIGATORIA (base-revisao-peticao-aprofundada) — autocorrecao
- SEMPRE, antes de fechar, rode a skill `base-revisao-peticao-aprofundada` sobre o
  requerimento de 1 folha (passo 7) e sobre a coerencia do conjunto: protocolo
  anti-alucinacao de 5 niveis e as 5 camadas, com severidade quadrupla (BLOQUEANTE /
  CRITICO / IMPORTANTE / MENOR).
- **Foco no rito administrativo:** a peca **nao cita lei/decreto** (so IN/portaria do
  INSS, se indispensavel — conferir a taxonomia correta via
  `base-portarias-dpmf-inss-hub`); revalidar o **checklist da IN 128/2022** do
  beneficio (faltantes em destaque), o cruzamento **CNIS x documentos** e a
  **ordenacao** por categoria/cronologia interna (passo 5).
- **Corrija automaticamente** os achados sanaveis, sem voltar a perguntar: retirar
  lei/decreto indevidos, dois-pontos logicos, divergencia de dado (nome, NIT, datas,
  periodos) contra os documentos lidos, ordem dos anexos, citacao de portaria com
  taxonomia errada. Gere a versao corrigida do requerimento (subpasta `Claude` e
  `00 - Requerimento Administrativo`), **sem sobrescrever** o original.
- **Honestidade radical:** dado que nao foi lido em documento, ou citacao nao
  confirmada em fonte primaria, e **removido/marcado "a confirmar"**, nunca
  inventado. Achado BLOQUEANTE que dependa de decisao do Paulo ou de documento
  faltante **nao se resolve sozinho** — sinalize em destaque no relatorio.
- Registre o **log da revisao** no parecer e no relatorio (achados por severidade, o
  que foi autocorrigido, o que permanece pendente).

## 9. Ficha de protocolo (Meu INSS) — folha de cola
- Gere `Ficha de Protocolo INSS - <Cliente> - DDMMAAAA` (na subpasta `Claude`) para
  quem vai protocolar: **servico/beneficio a selecionar** no Meu INSS, **dados do
  segurado** (nome, CPF, NIT/NIS, nascimento), **DER pretendida**, e a **ordem de
  upload** dos anexos (00 -> NN). Inclua avisos (ex.: atualizar CadUnico antes).

## 10. Gravar e relatar
- Conclusao (C) no To Do (`todo_conclusao.py`): max. 4 linhas, com o que foi
  montado, documentos obrigatorios faltantes, exclusoes e bloqueios.
- Atualize/crie o parecer na subpasta `Claude` (checklist IN 128/2022 com faltantes
  em destaque, secao "NAO JUNTAR", exigencias antecipadas, lista de renomeacoes
  sugeridas e mensagem pronta ao cliente quando aplicavel).
- **Relatorio de prontidao**: "Pronto para protocolar? SIM/NAO", beneficio/servico,
  e bloqueios (ex.: falta procuracao assinada, falta RG, CadUnico desatualizado,
  PPP a retificar, arquivo > 5 MB a quebrar).

## Regras
- So juntar documento que ajuda; nunca anexar prova prejudicial/inutil. Peticao de 1
  folha sem lei/decreto (so IN/portaria do INSS, se indispensavel).
- NAO renomear/apagar os originais no Drive (so criar novos na subpasta). NAO
  protocolar/anexar no Meu INSS (por ora; no futuro o anexo sera por controle do
  navegador). NAO enviar mensagens (so deixar prontas).
- Toda saida em portugues do Brasil com acentuacao correta; datas em BRT.

## Dependencias (necessarias no ambiente, inclusive no cowork)
Esta skill executa ferramentas. Para rodar, o ambiente precisa de:
- **Scripts Python (raiz do repo):** `graph_bootstrap.py`, `graph_client.py`,
  `todo_anexo.py`, `todo_conclusao.py` e `graph_tokens.json` valido.
- **MCP:** Google Drive (search_files, read_file_content, download_file_content,
  create_file, copy_file) e Microsoft To Do via Microsoft Graph.
- **Skills de apoio (base/ponte):** `base-documentos-comprobatorios-in128`,
  `base-revisao-peticao-aprofundada`, `base-portarias-dpmf-inss-hub`,
  `base-precedentes-catalogo-vinculantes`, `base-cnis-acerto-indicadores` e a `base-*`/
  `ponte-*` do beneficio, alem do `CLAUDE.md` do escritorio.

## Decisor simulado antes do protocolo (Onda 114)

Concluída a curadoria dos documentos e a petição administrativa, submeter ao agente `servidor-chefe-inss` antes de anexar no Meu INSS. Ele antecipa a EXIGÊNCIA que o INSS emitiria e a pendência de CNIS que travaria a conclusão, o que permite corrigir antes e evitar o ciclo de exigência com perda de semanas.

## CNIS auditado antes do protocolo (Onda 117)

Antes de montar o protocolo, despachar ao agente `analista-cnis`. Pendência bloqueante no extrato impede a conclusão do requerimento pelo servidor, e o processo trava em exigência sem que o mérito seja apreciado.

Ordem correta. Analista do CNIS, depois curadoria dos documentos, depois o decisor simulado `servidor-chefe-inss`, e só então o protocolo.

## Alerta do juízo de Catanduva

Em caso com foro em Catanduva, abrir a `alerta-juizo-catanduva`, seções 1 e 2 das referências, antes de montar o protocolo. Os campos "especial" e "rural" se assinalam, os períodos coincidem com os da futura inicial, e o PPP omisso segue com o LTCAT. O que falta no INSS leva o juízo a extinguir a ação.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Cadeia de cada pedido (regra permanente, 12/10/2026)

Toda peça produzida com esta skill passa, antes da entrega, pela conferência individual de cada pedido, ligando pedido, fatos, provas por ID, cálculo ou critério e conclusão jurídica, com correção pontual e sem reescrever a peça. Protocolo em `base-revisao-peticao-aprofundada/references/CADEIA-DO-PEDIDO.md` e Fase 2-A da `peticao-previdenciaria`.

## Posição de cada instância (tabela do caso)

Em todo caso com período especial, entregue ao titular a tabela com a posição do INSS, do CRPS, de Catanduva, das Turmas Recursais, da TNU, STJ e STF e do TRF3 sobre cada período e agente. O roteiro e o programa que a monta a partir da matriz estão em `auditoria-ppp/references/TABELA-DO-CASO.md`. A tabela é interna e não entra na peça.

## Três pilares

Esta skill orienta ato a redigir. Antes da redação, o direito se demonstra no mapa da `peca-fato-controvertido` e o fundamento que abre se escolhe pela `convencimento-juridico`. Depois dela, a língua se confere pela `revisao-gramatical`. A ordem das fases está na `peticao-previdenciaria`.
