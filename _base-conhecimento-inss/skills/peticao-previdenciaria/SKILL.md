---
name: peticao-previdenciaria
description: "Criação de petições previdenciárias no padrão do escritório Paulo Roberto Tercini Filho (OAB/SP 331.110), incluindo política de tutela de urgência e liminar. Use SEMPRE que pedir para redigir, criar, gerar ou montar qualquer petição, recurso, contestação, embargos, agravo, pedido de uniformização, recurso administrativo, recurso especial ao CRPS, mandado de segurança ou qualquer peça processual previdenciária. Use quando mencionar petição inicial, recurso inominado, embargos de declaração, agravo interno, pedido TNU, recurso ordinário, recurso especial CRPS, ação de concessão, ação de restabelecimento, pensão por morte, aposentadoria, auxílio-doença, BPC/LOAS, tutela de urgência, tutela antecipada, liminar, antecipação de tutela, medida liminar. Fase 0, consultar o MCP acervo, vedado reaproveitar texto de um cliente em peça de outro. NÃO use para análise de casos, pareceres ou respostas que não resultem em documento formal. Toda peça segue o Método Tercini, em Markdown medido e convertido."
---

# Petições previdenciárias do escritório

A peça é **curta, direta e convincente**. O julgador deve bater o olho e entender o que se pede, o que está em disputa e por que o pedido procede. A redação e a formatação são etapas separadas, porque prosa escrita dentro de código perde qualidade.

**A redação tem um único manual, `references/ESTILO-MODELO.md`, lido inteiro antes da primeira linha.** Regra de redação que apareça em outra skill, agente ou modelo e o contrarie não se aplica. O histórico das Ondas não orienta a redação.

## Fluxo

**Um único pedido de peça executa todas as etapas, da 0 à 4, sem esperar novo comando entre elas**, também quando o pedido vem de outro Claude, como o Duet ou o coordenador de um projeto. Volta ao titular como pergunta apenas o que depende dele: fato ausente, documento decisivo que falta e mudança de tese, de pedido ou de via. As perguntas seguem reunidas em uma mensagem, e o que não depende da resposta continua.

**0. Acervo.** Consulta-se o MCP `acervo` por `buscar_tese_acervo`, sem filtro de benefício, e lê-se o trecho por `obter_trecho_acervo`, para saber como o escritório já sustentou a tese. Reaproveitamento automático de texto de um cliente em peça de outro é VEDADO. O trecho é anonimizado, e o arquivo de origem não é. Número de peças do acervo não entra em peça nem em parecer. Limites da base em `references/PESQUISA-NO-MCP-ACERVO.md`.

**0-B. Estratégia, quando houver escolha em aberto.** Benefício, via, recorrer ou não, acordo, ajuizar ou aguardar se decidem antes do mapa, pela skill `conselho-decisao`, quando o titular a pedir ou quando a dúvida mudar o pedido. Estratégia já definida dispensa esta consulta prévia, e não a da etapa 3-A. Veredito diferente do que o titular pediu volta a ele antes da redação.

**0-C. Fontes, prova e mapa.** Primeiro se monta o `peca.dossie.md`, na forma de `references/DOSSIE-DO-CASO.md`, com os autos, a pasta do Drive e, do CRM, as anotações, as análises, as tarefas e o WhatsApp do cliente. O dossiê traz também as correções que o titular já fez em peças anteriores e que se aplicam a esta (`references/CORRECOES-DO-TITULAR.md`). **A prova da peça é apenas a que está no processo** ou, na inicial e no requerimento, a que será juntada. A informação interna orienta e não se cita, e o documento fora do processo que muda um ponto vira alerta de juntada ao titular. Em seguida, os documentos do caso são lidos na íntegra, com dupla verificação na forma de `references/LEITURA-DOS-DOCUMENTOS.md`. Grava-se `peca.leitura.md`, com as páginas lidas e o trecho literal do começo, do meio e do fim de cada documento. Depois, `python3 scripts/conferir_leitura.py peca.leitura.md --pasta <pasta dos documentos>` compara o registro com os arquivos. **Sem PASSA, não se escreve o mapa.** Página ilegível é informada ao titular. Da prova lida se escolhe o que decide cada ponto, e grava-se `peca.controversia.md` na forma da skill `peca-fato-controvertido`, com as cinco linhas de cada pedido. Escrito o mapa, o agente `base-conhecimento-inss:auditor-independente` relê os originais e confere o mapa com eles, e o parecer se grava em `peca.auditoria.md`. **Sem AUDITORIA DA LEITURA: APROVADA, não se passa à etapa seguinte.** O inventário completo fica no trabalho interno e não é transportado para a peça.

**0-D. Convencimento.** A skill `convencimento-juridico` define, para cada ponto controvertido, quem decide, onde está a dúvida, de qual premissa se parte, que regra o pedido cria e qual fundamento abre, e grava o bloco CONVENCIMENTO no mesmo mapa. Em peça endereçada a Catanduva, a skill `alerta-juizo-catanduva` grava ali também o bloco ALERTA DE CATANDUVA, um alerta por assunto do caso, e o requisito em aberto se comunica ao titular antes da redação. O plano pode mudar a prova a juntar ou o pedido, e por isso precede a redação.

**1. Redigir.** A redação começa apenas com a linha AUDITORIA DA LEITURA: APROVADA gravada em `peca.auditoria.md`. A redação não corre em paralelo com a auditoria, porque a correção do mapa muda o texto, e o medidor reprova a peça escrita sem ela. Escreve-se `peca.md` a partir do mapa e das correções do titular, na gramática abaixo, com a ordem de seções de `references/METODO-PETICAO-TERCINI.md`. Lê-se antes o bloco da espécie em `references/REDACAO-POR-ESPECIE.md`, que dá a voz do titular. A abertura se escreve por último.

**1-A. Retirar.** Relê-se cada parágrafo, ID, data, artigo e trecho entre aspas com uma pergunta: o que o pedido perde sem isso? Sem resposta, sai.

**2. Medir.** `python3 scripts/medir_peca.py peca.md --tipo inicial` (ou `inominado`, `laudo`, `crps`, `embargos`, `comum`, `memorial`, `ms`). O resultado FALHA se corrige reescrevendo ou retirando, nunca acrescentando texto para atender ao medidor. As páginas são estimadas pela diagramação do modelo, e o número definitivo é o do PDF (etapa 4).

**2-A. Conexão de cada pedido.** O `peca.md`, o mapa, a prova e, quando houver, o CNIS e a planilha seguem para o agente `base-conhecimento-inss:revisor-cadeia-do-pedido`. Em peça para Catanduva, seguem na mesma mensagem para o `base-conhecimento-inss:juiz-catanduva`. As correções se aplicam no `peca.md`, mede-se de novo, e os blocos devolvidos se gravam em `peca.cadeia.md` (o do juízo sob o título LINGUAGEM DO JUÍZO). A peça corrigida não fica maior do que a recebida, salvo quando faltava um elo da prova. Elo que depende de documento ausente é pendência de juntada.

**2-B. Gramática e sentido.** A skill `revisao-gramatical` confere no `peca.md` a ligação entre os parágrafos, a frase completa, a ambiguidade, a vírgula, a crase, a concordância e a regência. Não altera tese, fato, número nem pedido. Depois dela, mede-se de novo, e a dúvida de sentido volta ao titular.

**3. Revisar, corrigir e ajustar o tamanho.** `base-revisao-peticao-aprofundada` confere o `peca.md`, inclusive o cumprimento de cada correção do titular. As correções se aplicam no próprio `peca.md`, sem pedir autorização, na forma do "Fluxo pós-revisão" daquela skill. Depois da última correção, repetem-se a medição e a 2-B. Grava-se `peca.revisao.md` com dois blocos: REVISÃO APROFUNDADA (achados, correções aplicadas e questões ao titular) e MEDIÇÃO FINAL, em uma linha, com o resultado do medidor e as páginas antes e depois (`MEDIÇÃO FINAL: PASSA, 6,8 páginas, antes 8,1`).

**3-A. Conselho sobre a peça pronta.** Em toda peça, a skill `conselho-decisao`, seção "Peça pronta", avalia se a peça, como está, é a melhor decisão para o cliente. O ajuste que não muda tese, pedido, via nem fato se aplica no `peca.md`, e repetem-se a medição e a 2-B. O restante volta ao titular. O veredito se grava em `peca.revisao.md`, no bloco VEREDITO DO CONSELHO, e a linha MEDIÇÃO FINAL se atualiza.

**3-B. Auditoria independente da peça final.** Aplicado o veredito do conselho, o mesmo agente `auditor-independente`, em contexto novo, confere cada fato, data, valor e transcrição do `peca.md` com o documento de origem e o cumprimento das etapas anteriores. Recebe os originais, a peça e os registros, sem a conclusão de quem executou. A reprovação se corrige e volta ao agente. O parecer se acrescenta ao `peca.auditoria.md`, e a peça alterada depois dele volta à auditoria.

**4. Converter e entregar.** `node scripts/md2docx.js peca.md saida.docx` (`--crps` para recuo de 4 cm; `--logo <caminho>` substitui a logo embutida; `--sem-cadeia` apenas em documento que não seja peça; na primeira vez, `npm install` em `scripts/`). O script não converte sem o `peca.dossie.md`, sem o `peca.leitura.md` conferido, sem o mapa (com o ALERTA DE CATANDUVA, na peça para esse juízo), sem o `peca.cadeia.md` e sem o `peca.revisao.md` completo, com o veredito do conselho, nem sem o `peca.auditoria.md`, com as duas auditorias aprovadas. Depois, gera-se o PDF, confere-se a primeira página e contam-se as páginas reais com `python3 scripts/medir_peca.py peca.md --tipo <tipo> --pdf saida.pdf`. A mensagem ao titular informa esse número e, quando houver excesso sobre o limite, o motivo. O negrito marca o dado decisivo de cada seção, e a data do fecho entra como `@fecho DD/MM/AAAA` quando o protocolo for em outro dia. O .docx e o .pdf se gravam em `G:\Meu Drive\Processos\<letra inicial>\<Nome> #<CPF>`. Pasta não localizada não se cria, e o caminho é informado ao titular. **Em petição inicial, em mandado de segurança e em requerimento novo ao INSS, a skill `organizacao-arquivos-protocolo` prepara, em seguida, os arquivos do protocolo.** Registra-se no CRM a anotação da peça (`base-protocolo-operacional-escritorio`, seção 1), sem cálculo de prazo, que é controlado pelo titular. A mensagem ao titular informa em uma frase a leitura do começo, do meio e do fim dos documentos, com o número de documentos e de páginas, as ilegíveis e o resultado da auditoria independente, e, em outra, os pedidos conferidos e a pendência que restou, com os alertas de juntada, as divergências e as fontes não lidas do dossiê. O protocolo é ato do titular. **A correção que ele fizer depois da entrega, inclusive por comentário no Word, se aplica e se registra na forma de `references/CORRECOES-DO-TITULAR.md` e vale para as peças seguintes.**

## Gramática do Markdown da peça

`@endereco: texto` produz o endereçamento em negrito e caixa alta. `@processo: texto` produz a linha do processo. O parágrafo de qualificação é texto comum, com a qualificação e o INSS em `**negrito**`. `# TEXTO` produz a linha centralizada em negrito e caixa alta, usada no nome da ação ou do recurso, em "RAZÕES DO RECURSO INOMINADO" e em "QUESITOS". `## 1. TÍTULO` produz a tabela preta, e `### 1.1. SUBTÍTULO` também. `> texto` produz citação recuada em itálico, reservada a transcrição literal de lei, tese ou ementa, um parágrafo do dispositivo por bloco. `***"trecho"***` produz o trecho literal de documento em negrito e itálico. `| a | b |` produz tabela, e a primeira coluna sai em negrito. `@quebra` produz quebra de página, usada entre a interposição e as razões do recurso. `@fecho` produz "Termos em que,", "Pede deferimento.", a linha "Monte Alto/SP, [data por extenso]." e a assinatura, mantidos na mesma página. Todo o resto é parágrafo justificado com recuo.

Endereçamentos, qualificação, regra de títulos e peças de duas partes estão em `references/MECANICA-DOCX.md`. A linha impressa tem cerca de dez palavras. Componentes Visual Law são opcionais (`references/VISUAL-LAW.md`), no máximo três por peça e apenas quando substituem texto. Tabela que repete a prosa sai.

Os dois-pontos entram antes de citação literal e de enumeração, nunca antes de miniconclusão. Travessão longo não se usa. O curto fica restrito a formas como "Dr. [nome] – CRM nº [__]".

## Precedentes

Um precedente por ponto, quando a tese depende dele, transcrito apenas no trecho que decide. Tema repetitivo ou de repercussão geral vem primeiro, depois a súmula do tribunal competente e o julgado recente do próprio órgão. Os demais ficam na planilha do caso. Em toda a peça, a jurisprudência não passa de uma página. Doutrina não se cita sem pedido do titular. No CRPS valem os enunciados e pareceres vinculantes da `admissibilidade-barreiras-crps`.

## Política de Tutela de Urgência e Liminar

### Regra Geral — Petições Iniciais (JEF e Rito Ordinário)

**NÃO incluir pedido de tutela de urgência** nas petições iniciais. A petição contém apenas os pedidos de mérito. Esta é a conduta padrão do escritório para todas as ações previdenciárias (concessão, restabelecimento, revisão, conversão, pensão por morte, BPC/LOAS, aposentadoria especial, etc.).

**Sem exceção fora do mandado de segurança.** A tutela de urgência não entra em inicial, recurso, réplica ou manifestação, nem a pedido genérico de urgência. Decisão do titular de 25/12/2026.

### Regra Especial — Mandado de Segurança

No mandado de segurança, o pedido de **medida liminar SEMPRE deve ser incluído** (art. 7º, III, Lei 12.016/2009), salvo pedido expresso em contrário. Fundamentar com relevância do fundamento (fumus boni iuris) e risco de ineficácia (periculum in mora). Seção própria após fundamentação jurídica e antes dos pedidos.

### Quadro-Resumo da Política

| Tipo de petição | Tutela/Liminar | Condição para alterar |
|---|---|---|
| Inicial JEF | NÃO incluir | Somente se pedir expressamente |
| Inicial rito ordinário | NÃO incluir | Somente se pedir expressamente |
| Mandado de segurança | SEMPRE incluir | Somente se pedir para omitir |
| Recursos, embargos, agravos | Não se aplica | Avaliar caso a caso |

## Quando o caso exigir

`references/SITUACOES-ESPECIFICAS.md` traz, em seções independentes, a proteção dos efeitos financeiros (Tema 1124/STJ, **obrigatória em toda inicial de concessão ou revisão**, com conferência pelo agente `conferente-tema-1124`), a gratuidade com renda e despesas, a pendência do CNIS, a demonstração de urgência, a réplica, o memorial e o confronto de depoimentos.

Skills de apoio, conforme o tema: `base-precedentes-catalogo-vinculantes`, `tema-1124-instrucao-administrativa`, `decadencia-revisao-previdenciaria`, `reafirmacao-der`, `base-documentos-comprobatorios-in128`, `mandado-seguranca-previdenciario` e `ms-competencia-autoridade-coatora`, `auditoria-laudo-pericial`, `auditoria-ppp`, `printscreen-impacto` e `triagem-caso-novo`.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Três pilares

Esta skill reúne os três na ordem das fases. A demonstração do direito está no mapa da controvérsia (`peca-fato-controvertido`) e na conferência do agente `revisor-cadeia-do-pedido`. O convencimento está na Fase 0-D (`convencimento-juridico`), e o português correto, na etapa 2-B (`revisao-gramatical`).
