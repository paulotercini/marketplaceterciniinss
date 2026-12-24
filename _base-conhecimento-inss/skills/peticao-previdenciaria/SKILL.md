---
name: peticao-previdenciaria
description: "Criação de petições previdenciárias no padrão do escritório Paulo Roberto Tercini Filho (OAB/SP 331.110), incluindo política de tutela de urgência e liminar. Use SEMPRE que pedir para redigir, criar, gerar ou montar qualquer petição, recurso, contestação, embargos, agravo, pedido de uniformização, recurso administrativo, recurso especial ao CRPS, mandado de segurança ou qualquer peça processual previdenciária. Use quando mencionar petição inicial, recurso inominado, embargos de declaração, agravo interno, pedido TNU, recurso ordinário, recurso especial CRPS, ação de concessão, ação de restabelecimento, pensão por morte, aposentadoria, auxílio-doença, BPC/LOAS, tutela de urgência, tutela antecipada, liminar, antecipação de tutela, medida liminar. Fase 0, consultar o MCP acervo, vedado reaproveitar texto de um cliente em peça de outro. NÃO use para análise de casos, pareceres ou respostas que não resultem em documento formal. Toda peça segue o Método Tercini (Onda 174), em Markdown medido e convertido."
---

# Petições previdenciárias do escritório

A peça é **curta, direta e convincente**. O julgador deve bater o olho e entender o que se pede, o que está em disputa e por que o pedido procede. A redação e a formatação são etapas separadas, porque prosa escrita dentro de código perde qualidade.

**A redação tem um único manual, `references/ESTILO-MODELO.md`, lido inteiro antes da primeira linha.** Regra de redação que apareça em outra skill, agente ou modelo e o contrarie não se aplica. O histórico das Ondas não orienta a redação.

## Fluxo

**0. Acervo.** Consulta-se o MCP `acervo` por `buscar_tese_acervo`, sem filtro de benefício, e lê-se o trecho por `obter_trecho_acervo`, para saber como o escritório já sustentou a tese. Reaproveitamento automático de texto de um cliente em peça de outro é VEDADO. O trecho é anonimizado, e o arquivo de origem não é. Número de peças do acervo não entra em peça nem em parecer. Limites da base em `references/PESQUISA-NO-MCP-ACERVO.md`.

**0-C. Prova e mapa.** Os documentos do caso são lidos na íntegra, e deles se escolhe o que decide cada ponto. Grava-se `peca.controversia.md` na forma da skill `peca-fato-controvertido`, com as cinco linhas de cada pedido. O inventário completo fica no trabalho interno e não é transportado para a peça.

**1. Redigir.** Escreve-se `peca.md` a partir do mapa, na gramática abaixo, com a ordem de seções de `references/METODO-PETICAO-TERCINI.md`. Lê-se antes o bloco da espécie em `references/REDACAO-POR-ESPECIE.md`, que dá a voz do titular. A abertura se escreve por último.

**1-A. Retirar.** Relê-se cada parágrafo, ID, data, artigo e trecho entre aspas com uma pergunta: o que o pedido perde sem isso? Sem resposta, sai.

**2. Medir.** `python3 scripts/medir_peca.py peca.md --tipo inicial` (ou `inominado`, `laudo`, `crps`, `embargos`, `comum`, `memorial`, `ms`). O resultado FALHA se corrige reescrevendo ou retirando, nunca acrescentando texto para atender ao medidor.

**2-A. Conexão de cada pedido.** O `peca.md`, o mapa, a prova e, quando houver, o CNIS e a planilha seguem para o agente `base-conhecimento-inss:revisor-cadeia-do-pedido`. Em peça para Catanduva, seguem na mesma mensagem para o `base-conhecimento-inss:juiz-catanduva`. As correções se aplicam no `peca.md`, mede-se de novo, e os blocos devolvidos se gravam em `peca.cadeia.md` (o do juízo sob o título LINGUAGEM DO JUÍZO). A peça corrigida não fica maior do que a recebida, salvo quando faltava um elo da prova. Elo que depende de documento ausente é pendência de juntada.

**3. Converter.** `node scripts/md2docx.js peca.md saida.docx` (`--crps` para recuo de 4 cm; `--logo <caminho>` substitui a logo embutida; `--sem-cadeia` apenas em documento que não seja peça; na primeira vez, `npm install` em `scripts/`). O script não converte sem o mapa e sem o `peca.cadeia.md`. Depois, gera-se o PDF e confere-se a primeira página.

**4. Revisar e entregar.** `base-revisao-peticao-aprofundada` confere a peça. O negrito marca o dado decisivo de cada seção, e a data do fecho entra como `@fecho DD/MM/AAAA` quando o protocolo for em outro dia. O .docx e o .pdf se gravam em `G:\Meu Drive\Processos\<letra inicial>\<Nome> #<CPF>`. Pasta não localizada não se cria, e o caminho é informado ao titular. Registram-se no CRM a anotação e o Prazo da IA (`base-protocolo-operacional-escritorio`, seção 1). A mensagem ao titular informa em uma frase os pedidos conferidos e a pendência que restou.

## Gramática do Markdown da peça

`@endereco: texto` produz o endereçamento em negrito e caixa alta. `@processo: texto` produz a linha do processo. O parágrafo de qualificação é texto comum, com a qualificação e o INSS em `**negrito**`. `# TEXTO` produz a linha centralizada em negrito e caixa alta, usada no nome da ação ou do recurso, em "RAZÕES DO RECURSO INOMINADO" e em "QUESITOS". `## 1. TÍTULO` produz a tabela preta, e `### 1.1. SUBTÍTULO` também. `> texto` produz citação recuada em itálico, reservada a transcrição literal de lei, tese ou ementa, um parágrafo do dispositivo por bloco. `***"trecho"***` produz o trecho literal de documento em negrito e itálico. `| a | b |` produz tabela, e a primeira coluna sai em negrito. `@quebra` produz quebra de página, usada entre a interposição e as razões do recurso. `@fecho` produz "Termos em que,", "Pede deferimento.", a linha "Monte Alto/SP, [data por extenso]." e a assinatura, mantidos na mesma página. Todo o resto é parágrafo justificado com recuo.

Endereçamentos, qualificação, regra de títulos e peças de duas partes estão em `references/MECANICA-DOCX.md`. A linha impressa tem cerca de dez palavras. Componentes Visual Law são opcionais (`references/VISUAL-LAW.md`), no máximo três por peça e apenas quando substituem texto. Tabela que repete a prosa sai.

Os dois-pontos entram antes de citação literal e de enumeração, nunca antes de miniconclusão. Travessão longo não se usa. O curto fica restrito a formas como "Dr. [nome] – CRM nº [__]".

## Precedentes

Um precedente por ponto, quando a tese depende dele, transcrito apenas no trecho que decide. Tema repetitivo ou de repercussão geral vem primeiro, depois a súmula do tribunal competente e o julgado recente do próprio órgão. Os demais ficam na planilha do caso. Em toda a peça, a jurisprudência não passa de uma página. Doutrina não se cita sem pedido do titular. No CRPS valem os enunciados e pareceres vinculantes da `admissibilidade-barreiras-crps`.

## Política de Tutela de Urgência e Liminar

### Regra Geral — Petições Iniciais (JEF e Rito Ordinário)

**NÃO incluir pedido de tutela de urgência** nas petições iniciais. A petição contém apenas os pedidos de mérito. Esta é a conduta padrão do escritório para todas as ações previdenciárias (concessão, restabelecimento, revisão, conversão, pensão por morte, BPC/LOAS, aposentadoria especial, etc.).

**Exceção.** Somente incluir se o usuário expressamente solicitar ("inclua tutela de urgência", "quero tutela antecipada", "faça com liminar", "com pedido de urgência" ou equivalente inequívoco).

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

Pesquisa obrigatória (Onda 169). Nenhuma norma, súmula, tema, enunciado ou acórdão citado nesta skill entra em peça, parecer ou orientação sem passar antes pelo MCP próprio, e nenhum MCP autoriza sozinho a marca [CONFERIDO]. O achado nasce [NÃO CONFIRMADO] e só sobe a [CONFERIDO] depois de lido na fonte oficial, na forma de `pesquisa-jurisprudencia-chrome`.

Legislação. O dispositivo se transcreve do MCP `normas`, por `obter_artigo` no identificador da norma e no número do artigo (exemplo, `lei-8213-1991` e `57`), lendo o campo `texto` e a última ocorrência de cada parágrafo, e a redação de outra época se lê por `redacao_na_data`. A IN 128/2022 se confere também pelo `norma_inss` do MCP `iurisprudencia`, que versiona parágrafo a parágrafo e já traz alterações ausentes da base local, como as da IN PRES/INSS 212/2026. Norma ausente das duas bases exige a fonte oficial a cada uso.

Jurisprudência. Tema, súmula e enunciado se conferem primeiro no catálogo `base-precedentes-catalogo-vinculantes` e no catálogo complementar da `auditoria-citacoes`, com atenção ao homônimo de outra corte. Enunciado do CRPS se lê em `enunciados_pleno_inss_crps`, na redação vigente e nas anteriores. Acórdão da TNU se localiza em `buscar_acordaos_tnu`. Acórdão do TRF3 e das Turmas Recursais se localiza em `buscar_acordaos_trf3`, na base local, e em `buscar_acordaos_trf3_jef`, consulta ao vivo. Ação civil pública que o INSS cumpre se lê no `norma_inss`, Portaria Conjunta 94/2024.

Acervo do escritório. O que o escritório já sustentou se lê no MCP `acervo`, por `buscar_tese_acervo`, `obter_trecho_acervo` e `precedentes_do_acervo`, cujo campo `corte` evita o homônimo. Detalhe em `base-acervo-escritorio`.

**Vedação.** O acervo existe para o advogado LER o que já sustentou. Reaproveitamento automático de texto de um cliente em peça de outro é VEDADO. O trecho é ponto de partida para redação nova, conferida contra os autos e contra a legislação vigente na data. O trecho é anonimizado, e o arquivo de origem não é.

Protocolo completo, coberturas e limites medidos em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".

Entrega no chat (Onda 171). O achado chega ao titular pela corrente e pelo órgão, sem número de processo, relator ou data, em até três parágrafos e com no máximo três dados concretos. A lista completa, com a marcação de cada item, vai em planilha anexa e na peça, na forma de `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.
