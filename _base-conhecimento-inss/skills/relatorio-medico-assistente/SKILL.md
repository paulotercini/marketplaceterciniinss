---
name: relatorio-medico-assistente
description: Geração de modelos de relatório médico para o médico assistente do segurado, no padrão do escritório Paulo Roberto Tercini Filho, em duas vias (incapacidade B31 e deficiência LC 142/2013). Use SEMPRE que pedir para criar, montar ou redigir relatório para médico assistente, relatório para a reumatologista, relatório para encaminhar ao médico, pedido de relatório médico, modelo de laudo para o INSS, relatório de incapacidade, relatório de deficiência, relatório para perícia, relatório para auxílio-doença, relatório para aposentadoria PCD, relatório para BPC/LOAS, ou quando o usuário enviar documentos médicos (atestados, laudos, exames, ultrassom, relatórios de especialista) pedindo para sintetizar em um relatório a ser assinado pelo médico assistente. Acionar mesmo sem a palavra "skill". Complementar a aposentadoria-deficiencia, analise-documental-incapacidade, formacao-documentacao-did-pcd, documentos-comprobatorios-in128. NÃO use para petições.
---

# Relatório médico para o médico assistente

Sintetiza a documentação médica do segurado em um relatório claro, no padrão do escritório, para o médico assistente revisar, completar e assinar. O documento sai pronto, com os dados já preenchidos, e o médico apenas confirma o que está dentro da sua especialidade.

O objetivo é produzir prova médica que sobreviva à perícia do INSS. Relatório genérico não sustenta benefício.

## Passo 1: escolher a via

Há dois modelos. A escolha define tudo.

**Incapacidade (B31).** Quando o pedido é benefício por incapacidade temporária. O foco é a impossibilidade atual de trabalhar e a data de início da incapacidade (DII). Leia `references/modelo-incapacidade.md`.

**Deficiência (LC 142/2013, BPC/LOAS).** Quando o pedido é aposentadoria da pessoa com deficiência ou benefício assistencial. O foco é o impedimento de longo prazo de no mínimo 2 anos e a avaliação biopsicossocial por domínios. Leia `references/modelo-deficiencia.md`.

Se o caso comportar as duas vias, ou se não estiver claro, pergunte ao usuário antes de gerar. Não escolha sozinho quando houver dúvida real. Quando o médico assistente já vem emitindo atestados de afastamento, a via natural é incapacidade. Quando o quadro é crônico, estabilizado e antigo, em paciente perto da aposentadoria, alerte sobre a via de deficiência mesmo que o pedido tenha começado como incapacidade.

## Passo 2: ler toda a documentação antes de redigir

Leia cada documento enviado. Atestados, relatórios de especialista, exames de imagem, exames laboratoriais seriados, declarações. Extraia diagnósticos, CIDs, datas, achados objetivos e a evolução temporal. Não resuma por cima. O relatório se constrói com fato concreto, não com fórmula.

Cruze os documentos entre si. Procure a data mais antiga que ancora a doença, a progressão, a resposta ao tratamento e os marcadores objetivos que provam atividade da doença.

## Passo 3: aplicar os checks obrigatórios

Estes pontos são onde a maioria dos relatórios falha. Verifique todos antes de entregar.

**Enfrentar notações periciais adversas.** Expressões como "sem sinais de atividade", "marcha normal", "amplitude preservada" em exames anteriores serão usadas pelo perito para negar. O relatório precisa interpretar e distinguir essas notações, não ignorá-las. Exemplo de distinção válida, dano estrutural é permanente e independe de atividade inflamatória aguda no momento do exame; marcador laboratorial elevado prova atividade sistêmica ainda que a imagem focal esteja quiescente.

**DII ancorada no histórico.** A data de início da incapacidade ou da deficiência se fixa pelo documento mais antigo e pela evolução, nunca pela data de emissão do relatório. Aponte a data e a prova que a sustenta.

**Limitação amarrada à profissão real.** O impacto funcional só convence quando ligado à atividade habitual concreta do segurado. Se a profissão não constar nos documentos, NÃO invente. Deixe campo marcado como `[profissão da segurada]` e avise o usuário que precisa preencher.

**Respeitar o escopo do médico.** Cada médico atesta o que é da sua especialidade. Reumatologista não diagnostica transtorno mental. O relatório do especialista pode referir comorbidade de outra área como contexto, mas não pode atestar diagnóstico fora do seu campo. Não force.

**Alertar quando faltar laudo de especialista.** Se houver componente psíquico documentado só por psicólogo, avise que CID lançado por psicólogo tem peso probatório fraco e que relatório de psiquiatra fortalece o caso. O mesmo vale para qualquer comorbidade relevante sem laudo do especialista próprio.

**Não classificar grau de deficiência nem decidir a perícia.** O relatório descreve achados e limitações. A graduação (IF-BrA, grau leve, moderado, grave) é da perícia do INSS. Não asserte classificação no documento.

**Marcadores objetivos.** Sempre que houver exame que comprove atividade ou gravidade (VHS, PCR, imagem com dano estrutural, exames seriados), traga o valor, a data e o valor de referência. Objetividade vence a perícia.

## Passo 4: gerar o .docx no padrão do escritório

Antes de criar qualquer arquivo, leia `/mnt/skills/public/docx/SKILL.md`.

Formatação fixa do escritório. Fonte Bookman Old Style 12pt. Espaçamento entre linhas 1,5 (line 360). Página A4 (largura 11906, altura 16838). Margens superior e inferior 1440, esquerda e direita 1134. Rótulos de campo em negrito. Títulos de seção em negrito. Texto em prosa corrida e justificada, parágrafos curtos.

Gere o arquivo, valide com `validate.py`, copie para `/mnt/user-data/outputs/` e apresente com `present_files`.

## Passo 5: entregar com análise crítica

No corpo da conversa, comece pelo problema mais crítico do caso, não pelo elogio ao trabalho. Aponte fragilidades, lacunas e riscos de indeferimento. Liste o que o usuário ainda precisa resolver antes de mandar ao médico, como profissão faltante, laudo de especialista ausente ou data a confirmar.

## Carta de pedido ao médico (padrão do escritório, Onda 193)

O modelo de relatório vai ao médico com uma carta de rosto, "A/C MÉDICO", que lista o que o relatório precisa conter para servir à perícia:

1. Letra legível, data, carimbo e CRM.
2. Diagnóstico com CID e data de início.
3. No B94, descrição do acidente, consolidação da lesão, sequela definitiva e as tarefas da profissão que exigem maior esforço (`base-modelo-relatorio-medico-auxilio-acidente-b94`).
4. Na incapacidade, limitações funcionais concretas e prazo estimado de afastamento (`base-modelo-relatorio-medico-incapacidade-b31-b91-b92`).

A carta termina com a observação de que o texto é apenas modelo e de que o médico altera o que não corresponder ao seu exame. A carta não cita norma nem tese jurídica.

## Estilo

Siga as regras de escrita do escritório. Sem travessão. Sem dois pontos para introduzir explicações no texto corrido (rótulos de campo de formulário podem usar). Sem a estrutura "não é X, é Y". Sem listas com bullet no relatório, prosa corrida. Linguagem formal e jurídico-médica.

## Sigilo

Esta skill guarda o método, nunca o caso concreto. Não registre nomes de clientes, CIDs específicos de um paciente real, nem dados pessoais nos arquivos da skill.

## Extensão

Teto de o relatório para o médico assistente, 1 folha, no modelo já em uso pelo escritório. Declarado antes de redigir, aferido no arquivo gerado, e documento que estoura volta para o corte com lista do que saiu. Antes de escrever, nomear em uma frase o ponto que decide, e só o dado que o prova entra. Regra 10 do protocolo e `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## Médicos Conferentes, acionamento obrigatório (Onda 141)

Antes de gerar o modelo, despachar o médico da área com os documentos já existentes, porque é ele que identifica a lacuna que o novo relatório precisa fechar.

| Se os documentos tratarem de | Despachar ao agente |
|---|---|
| Coluna, lombar, cervical, hérnia de disco, ciática, estenose, artrodese, CID M40 a M54 | `base-conhecimento-inss:medico-coluna` |
| Joelho, menisco, ligamento cruzado, artrose de joelho, prótese, quadril, tornozelo, fascite plantar | `base-conhecimento-inss:medico-membro-inferior` |
| Ombro, manguito rotador, supraespinhal, bursite, capsulite, CID M75 | `base-conhecimento-inss:medico-ombro` |
| Punho, mão, dedo, amputação, túnel do carpo, tenossinovite, epicondilite, LER e DORT | `base-conhecimento-inss:medico-membro-superior` |
| Depressão, ansiedade, bipolar, esquizofrenia, TEPT, burnout, CAPS, CID F20 a F48 | `base-conhecimento-inss:medico-psiquiatra` |
| Fibromialgia, artrite reumatoide, lúpus, espondilite, artrose difusa, osteoporose | `base-conhecimento-inss:medico-reumatologista` |
| Visão monocular, cegueira, glaucoma, retinopatia, surdez, audiometria, PAIR, implante coclear | `base-conhecimento-inss:medico-sensorial` |
| Câncer, infarto, insuficiência cardíaca, AVC, epilepsia, Parkinson, DPOC, insuficiência renal, HIV | `base-conhecimento-inss:medico-doencas-graves` |

Havendo mais de uma área nos documentos, despachar até TRÊS agentes, os das áreas que decidem o caso. Os pareceres voltam em uma página cada, em linguagem simples, e o que eles apontarem entra no conteúdo que o modelo pede ao assistente.

O parecer médico é instrumento INTERNO. Ele orienta a peça, alimenta quesitos e indica o que pedir ao médico assistente, e NÃO vai aos autos como prova nem substitui laudo de assistente nem assistente técnico habilitado.

## MCPs da casa

Pesquisa obrigatória (Onda 169). Nenhuma norma, súmula, tema, enunciado ou acórdão citado nesta skill entra em peça, parecer ou orientação sem passar antes pelo MCP próprio, e nenhum MCP autoriza sozinho a marca [CONFERIDO]. O achado nasce [NÃO CONFIRMADO] e só sobe a [CONFERIDO] depois de lido na fonte oficial, na forma de `pesquisa-jurisprudencia-chrome`.

Legislação. O dispositivo se transcreve do MCP `normas`, por `obter_artigo` no identificador da norma e no número do artigo (exemplo, `lei-8213-1991` e `57`), lendo o campo `texto` e a última ocorrência de cada parágrafo, e a redação de outra época se lê por `redacao_na_data`. A IN 128/2022 se confere também pelo `norma_inss` do MCP `iurisprudencia`, que versiona parágrafo a parágrafo e já traz alterações ausentes da base local, como as da IN PRES/INSS 212/2026. Norma ausente das duas bases exige a fonte oficial a cada uso.

Jurisprudência. Tema, súmula e enunciado se conferem primeiro no catálogo `base-precedentes-catalogo-vinculantes` e no catálogo complementar da `auditoria-citacoes`, com atenção ao homônimo de outra corte. Enunciado do CRPS se lê em `enunciados_pleno_inss_crps`, na redação vigente e nas anteriores. Acórdão da TNU se localiza em `buscar_acordaos_tnu`. Acórdão do TRF3 e das Turmas Recursais se localiza em `buscar_acordaos_trf3`, na base local, e em `buscar_acordaos_trf3_jef`, consulta ao vivo. Ação civil pública que o INSS cumpre se lê no `norma_inss`, Portaria Conjunta 94/2024.

Acervo do escritório. O que o escritório já sustentou se lê no MCP `acervo`, por `buscar_tese_acervo`, `obter_trecho_acervo` e `precedentes_do_acervo`, cujo campo `corte` evita o homônimo. Detalhe em `base-acervo-escritorio`.

**Vedação.** O acervo existe para o advogado LER o que já sustentou. Reaproveitamento automático de texto de um cliente em peça de outro é VEDADO. O trecho é ponto de partida para redação nova, conferida contra os autos e contra a legislação vigente na data. O trecho é anonimizado, e o arquivo de origem não é.

Protocolo completo, coberturas e limites medidos em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".

Entrega no chat (Onda 171). O achado chega ao titular pela corrente e pelo órgão, sem número de processo, relator ou data, em até três parágrafos e com no máximo três dados concretos. A lista completa, com a marcação de cada item, vai em planilha anexa e na peça, na forma de `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.
