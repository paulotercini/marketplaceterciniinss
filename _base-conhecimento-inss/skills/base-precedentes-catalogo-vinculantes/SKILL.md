---
name: base-precedentes-catalogo-vinculantes
description: "Catálogo verificado de precedentes vinculantes do direito previdenciário, com tese literal, por tribunal (Temas STF, STJ e TNU, Enunciados do CRPS, Súmulas e Pareceres CONJUR/AGU). Use SEMPRE ANTES de citar tema, súmula, enunciado ou parecer vinculante em petição, recurso, memorial, mandado de segurança ou peça processual. Use SEMPRE que mencionar precedente vinculante, tema repetitivo, repercussão geral, tese firmada, IRDR, IAC, súmula vinculante, Temas STF 27, 313, 350, 503, 555, 942 e 1102, Temas STJ 532, 982, 995, 1007, 1031, 1070, 1083, 1090, 1115 e 1124, Enunciados 1, 10 e 17 do CRPS. Ativa o Nível 1 do PROTOCOLO DE VERIFICAÇÃO DINÂMICA, com conferência local da tese antes da citação."
---

# Catálogo Verificado de Precedentes Vinculantes em Direito Previdenciário

## Alimentação e revalidação do catálogo (Onda 96)

Alimentação do catálogo. Item novo só entra depois de conferido pela skill `pesquisa-jurisprudencia-chrome`, na base oficial, com redação literal copiada da fonte. Cada registro guarda tribunal, órgão julgador, classe e número, relator, data de julgamento, data de publicação, URL do inteiro teor e data da conferência. Item conferido por busca indireta não entra, vai para a quarentena.

Revalidação. Antes de citar item catalogado há mais de doze meses, reabrir a fonte pelo Chrome e conferir se houve cancelamento, suspensão, superação ou modulação. A conferência atualiza a data no registro, sem apagar o histórico anterior.

## OBJETIVO E POSTURA

Esta skill consolida os precedentes vinculantes e qualificados em direito previdenciário, em postura exclusivamente pró-segurado do INSS. Funciona como CATÁLOGO LITERAL VERIFICADO, ativando o Nível 1 do protocolo de verificação dinâmica (Onda 36) ANTES de qualquer citação em peça processual.

A skill foi criada na Onda 37 (v1.27.0) a partir do material consolidado pelo escritório Paulo Roberto Tercini Filho (OAB/SP 331.110) com 290 precedentes catalogados ao todo.

## TOTAIS POR TRIBUNAL

| Categoria | Total Catalogado | Arquivo |
|---|---|---|
| Temas de Repercussão Geral do STF | 56 | `references/CATALOGO-TEMAS-STF.md` |
| Temas Repetitivos do STJ | 60 | `references/CATALOGO-TEMAS-STJ.md` |
| Temas Representativos de Controvérsia da TNU | 156 | `references/CATALOGO-TEMAS-TNU.md` |
| Enunciados do CRPS | 19 (texto oficial DOU, reescrito em 11/07/2026) | `references/CATALOGO-ENUNCIADOS-CRPS.md` |
| PEDILEFs Paradigmáticos TNU (não repetitivos) | 1 | `references/CATALOGO-PEDILEFS-PARADIGMATICOS-TNU.md` |
| **Total geral** | **291** | |

## PROTOCOLO DE USO OBRIGATÓRIO

ANTES de citar qualquer precedente em peça previdenciária.

1. Acionar esta skill.
2. Identificar a categoria (STF, STJ, TNU ou CRPS).
3. Abrir o arquivo de catálogo correspondente em `references/`.
4. Buscar a tese pelo número do Tema ou Enunciado.
5. Conferir literalmente a tese transcrita.
6. Confirmar vigência (atentar a temas SUSPENSOS, CANCELADOS ou AGUARDANDO JULGAMENTO).
7. Aplicar a tese ao caso concreto.

NUNCA citar um Tema, Súmula ou Enunciado sem ter aberto o arquivo de catálogo. Citação não verificada é achado BLOQUEANTE conforme `base-revisao-peticao-aprofundada` (Onda 33).

## INTEGRAÇÃO COM O PROTOCOLO DINÂMICO (Onda 36)

Esta skill é a fonte do Nível 1 do `PROTOCOLO-VERIFICACAO-DINAMICA.md` para precedentes.

**Nível 1 (esta skill).** Buscar no catálogo local em `references/`.

**Nível 1-B.** Antes de sair para a rede, localizar nos MCPs da casa. Acórdão do TRF3 e de Turma Recursal por `buscar_acordaos_trf3`, com o número CNJ ou a tese na consulta. Uso anterior do precedente pelo escritório por `precedentes_do_acervo`, lendo o campo `corte`. Tema, Súmula e Enunciado não estão nos MCPs do plugin, e seguem para o Nível 2. Achado de MCP nasce [NÃO CONFIRMADO].

**Nível 2.** Se não localizado nesta skill, acionar `WebFetch` na URL oficial.
- STF. https://portal.stf.jus.br
- STJ. https://www.stj.jus.br
- TNU. https://www.cjf.jus.br/cjf/jef/turma-nacional-de-uniformizacao
- CRPS. https://www.gov.br/previdencia (seção CRPS)

**Nível 3.** WebSearch + WebFetch em fonte alternativa.

**Nível 4.** Comet/Chrome via MCP com autorização.

**Nível 5.** Achado BLOQUEANTE apenas se TUDO falhar.

## DESTAQUES PRÓ-SEGURADO

Ler a matéria do caso para localizar o tema. A lista apenas localiza, e a tese literal está nos catálogos por tribunal. A lista inclui teses **adversas, restritivas ou superadas**, que não se citam como favoráveis, entre elas as seguintes.

- Tema 1102/STF, revisão da vida toda, tese adversa desde o trânsito de 15/05/2026.
- Tema 1031/STJ, vigilante, superado pelo Tema 1209/STF.
- Tema 982/STJ, acréscimo de 25%, superado pelo Tema 1095/STF. Detalhe em `references/DESTAQUES-PRO-SEGURADO.md`.

## ATENÇÃO ESPECIAL A TEMAS SUSPENSOS, CANCELADOS OU AGUARDANDO

### STATUS ATUALIZADO EM 08/06/2026 - VER ATUALIZACAO-STATUS-2026-06.md

A reference `ATUALIZACAO-STATUS-2026-06.md` consolida a verificação feita via Comet (Claude in Chrome MCP) em junho de 2026 nas fontes oficiais (STF, STJ, TNU, gov.br) e veículos de imprensa jurídica especializada.

### Temas STJ que SAÍRAM do status SUSPENSO (datas conferidas na página oficial em 11/07/2026)

- **Tema 1124/STJ** - JULGADO em 08/10/2025. Acórdão publicado em 06/11/2025.
- **Tema 1140/STJ** - JULGADO em 14/08/2024. Acórdão publicado em 27/08/2024 (RE pendente). Readequação aos tetos com limitadores da época.
- **Tema 1157/STJ** - JULGADO em 07/05/2026. Acórdão publicado em 06/07/2026. Tese contra segurado.
- **Tema 1162/STJ** - JULGADO em 12/11/2025. Acórdão publicado em 19/11/2025. Flexibilização do critério econômico do auxílio-reclusão só pré-MP 871/2019, com modulação.
- **Tema 1291/STJ** - JULGADO em 10/09/2025. Acórdão publicado em 18/09/2025 (RE pendente). Tese pró-segurado (contribuinte individual não cooperado).
- **Tema 1307/STJ** - JULGADO em 07/05/2026. Acórdão publicado em 20/05/2026. Tese pró-segurado (motoristas de ônibus/caminhão por penosidade).
- **Tema 1352/STJ** - JULGADO em 11/11/2026. Acórdão publicado em 18/11/2026. Tese pró-segurado (prorrogação do período de graça pelas 120 contribuições incorporada de forma permanente) (auditoria 12/12/2026).
- **Tema 1081/STJ** - JULGADO pela Corte Especial em 04/02/2026. Acórdão publicado em 12/02/2026. Dispensa da remessa necessária quando a condenação, aferível por cálculo, ficar abaixo do limite do art. 496, § 3º, I, do CPC (auditoria 12/12/2026).
- **Tema 1220/STJ** - CANCELADO em 14/10/2026 por questão de ordem da Primeira Seção no REsp 1.826.796, acórdão publicado em 26/10/2026; não citar (auditoria 12/12/2026).
- **Tema 1328/STJ** - CANCELADO; não citar (auditoria 12/12/2026).

### Temas STJ que CONTINUAM suspensos/afetados (conferido em 11/07/2026 e revisto em 12/12/2026)

- Tema 1321/STJ. Afetado na Corte Especial, sem tese. Prescrição e decadência contra pessoa com deficiência mental ou intelectual após a Lei 13.146/2015 (auditoria 12/12/2026).
- Tema 1341/STJ. Mérito julgado em 09/12/2026, acórdão não publicado. Filho maior inválido com benefício próprio recebendo pensão por morte (auditoria 02/01/2027).

### Temas STF que SAÍRAM do status AGUARDANDO

- **Tema 1209/STF** - JULGADO em 18/02/2026. Tese CONTRA vigilante (não é especial).
- **Tema 1300/STF** - JULGADO em 18/12/2025. Acórdão publicado em 10/04/2026 e transitado em julgado em 18/04/2026. Tese pró-INSS (cálculo aposentadoria por incapacidade EC 103).
- **Tema 1370/STF** - Mérito JULGADO em 16/12/2025 (RE 1.520.468, Rel. Min. Flávio Dino). Tese pró-segurada (violência doméstica), literal no catálogo STF. ED acolhidos (nova redação do item 3, i e ii), trânsito em julgado em 07/08/2026 (auditoria 12/12/2026).

### Temas STF que CONTINUAM aguardando

- Tema 1271/STF. Exclusão criança/adolescente sob guarda EC 103.
- Tema 1298/STF. Pensão a mulher transexual.
- Tema 1353/STF. Auxílio-doença a gestante de alto risco sem carência.

### Temas CANCELADOS confirmados em fontes oficiais

- Tema 30/TNU (cancelado em favor do Tema 692/STJ).
- Tema 66/TNU (revisado pelo Tema 355).
- Tema 338/TNU (afetado e pendente, conforme a Rcl 5000246-54.2026.4.90.0000, de 30/06/2026; não foi cancelado em favor do Tema 255) (auditoria 03/10/2026).
- Tema 130/TNU (cancelado; vigente o Tema 375, PUIL 0077764-65.2008.4.01.3800, D.E. 26/06/2025) (auditoria 03/10/2026).
- Tema 1066/STF (cancelado em 22/02/2021).

### Súmula CANCELADA com data corrigida

- **Súmula 86/TNU** - Cancelada em **26/08/2021** (Sexta Sessão Ordinária por videoconferência), DOU nº 166 de 01/09/2021. Precedente PEDILEF 0521830-35.2020.4.05.8100, Relatora Juíza Federal Suzana Galia. **Correção da data** anteriormente registrada como 26/08/2021.

### Tema SUPERADO

- Tema 58/TNU (superado por Tema 694/STJ e Tema 174/TNU).

Para CADA citação destes temas, aplicar protocolo de verificação dinâmica em até Nível 2 para confirmar status atual. Esta atualização foi feita pela Onda Corretiva 38 (v1.28.0).

## JURISPRUDÊNCIA REGIONAL PERSUASIVA (NÃO VINCULANTE)

Esta seção reúne acórdãos regionais de turma úteis à tese, sem força vinculante. Servem como reforço argumentativo, jamais como precedente obrigatório. NUNCA citar como se obrigassem o juízo. Verificados em fonte oficial na Onda 55 (v1.45.0).

### Justificação Administrativa. MS para processamento

Tese. Indeferir ou obstar o processamento da Justificação Administrativa, presente início de prova material, é ato ilegal que fere direito líquido e certo à instrução probatória do processo administrativo. Cabe MS para obrigar o INSS a processar a JA. O objeto do MS é o processamento, não o mérito. Fundamento no art. 108 da Lei 8.213/91 e no art. 142 do Decreto 3.048/99, redação do Decreto 10.410/2020. A JA só produz efeito com início de prova material contemporânea, art. 55, §3º, da Lei 8.213/91.

- TRF4, APELREEX 5021710-82.2014.4.04.7200/SC, 5ª Turma, Rel. Des. Federal Rogerio Favreto, julgado em 02/12/2014, juntado aos autos em 09/12/2014. Negou provimento à remessa e à apelação do INSS, mantida a segurança. Fonte oficial https://eproc-jur.trf4.jus.br
- TRF3, ApCiv 5012265-04.2020.4.03.6183, 4ª Turma, Rel. Des. Federal Marcelo Saraiva. Deu provimento à apelação do segurado e concedeu a segurança para o processamento da JA. Data do julgamento não consta do inteiro teor arquivado, conferir no andamento antes de datar em peça. Fonte oficial https://web.trf3.jus.br

Detalhamento da tese, cenários e ressalvas em `base-ms-cabimento-direito-liquido-certo`.

## ATUALIZAÇÃO DO CATÁLOGO

O catálogo deve ser revisado periodicamente conforme.

- Novos temas afetados.
- Julgamentos de temas suspensos.
- Cancelamentos ou revisões.
- Novos enunciados do CRPS.
- Novas súmulas do STF, STJ ou TNU.

A atualização é feita em onda corretiva específica no plugin, com bump de versão.

## CRUZAMENTO COM OUTRAS SKILLS DO PLUGIN

Esta skill DEVE ser acionada em conjunto com.

- `base-revisao-peticao-aprofundada` para o protocolo de verificação dinâmica de 5 níveis.
- `base-legislacao-fontes-primarias` para verificar normativos cruzados.
- `base-tnu-admissibilidade-manual` para PUIL/PEDILEF (paradigmas válidos).
- `base-recurso-crps-peca-enxuta` para usar Enunciados CRPS como fundamento principal.
- `base-puil-pedilef-vedacao-materia-processual` para filtro Súmula 43/TNU.
- `peticao-previdenciaria` e `base-peticao-previdenciaria-padrao-visual` para geração da peça.
- `precedentes-previdenciarios` (skill local) para análise estratégica do caso.

## REGRA OPERACIONAL FINAL

Em TODA peça que citar precedente, o Claude DEVE.

1. Acionar esta skill.
2. Abrir o arquivo de catálogo correspondente.
3. Buscar o número do tema.
4. Transcrever LITERALMENTE a tese.
5. Conferir vigência (suspenso, cancelado, aguardando).
6. Aplicar ao caso concreto.

NUNCA inventar tese. NUNCA presumir vigência. NUNCA confundir números (cf. caso prático da Onda 33 com Súmula 86/TNU que foi cancelada em 26/08/2021).

Honestidade radical não admite exceções.

## Boletins da TNU (Onda 105)

As teses de TNU deste catálogo têm fonte primária nos boletins oficiais, indexados na skill `base-boletins-tnu` (241 temas, 104 boletins, sessões de 18/02/2016 a 24/06/2026). Tema novo relevante se promove ao catálogo a partir da leitura do boletim, com redação literal, na forma da disciplina de alimentação acima.

## Citação vinda de ementa de tribunal (Onda 144)

Ementa de acórdão NÃO é fonte de precedente. Ela é uso de precedente por um terceiro, e pode estar errada.

Caso real, conferido em 19/09/2026. Acórdão da 9ª Turma do TRF3, ApCiv 5347474-56.2020.4.03.9999, sustenta na tese de julgamento que a exceção do ruído ao EPI decorre dos "STJ Temas 534, 694 e 1.083" e da "IN PRES/INSS nº 170/2024, art. 291, §2º". O Tema 534 do STJ, firmado em caso de eletricidade, fixou que as normas regulamentadoras de agentes nocivos são exemplificativas e não trata de ruído nem de EPI (auditoria 12/12/2026), e a IN 170/2024 não foi localizada no DOU em busca por expressão exata sem restrição de data.

**Regra.** Todo tema, súmula ou norma que chegar por dentro de uma ementa passa por este catálogo antes de ser reproduzido, e o que não constar aqui vai ao `verificador-precedentes`. O acórdão segue aproveitável pela RATIO, e o que não se reproduz é a cadeia de citações que ele carrega.

## Ordem de consulta entre os MCPs superiores e trf3 (11/10/2026)

Os dois servidores funcionam interligados, e a ordem é fixa. O TRF3 só se pesquisa depois de saber o que o STF e o STJ decidiram.

**Primeiro passo, no `superiores`.** Antes de qualquer pesquisa no TRF3, verifique se o STF ou o STJ já decidiu a matéria. Rode `buscar_temas` com a expressão da tese e `previdenciario=true`, e depois `obter_tema` no tema encontrado, para ler a tese literal, a situação, o leading case e o tema vinculado do outro tribunal. Não havendo tema, procure em `buscar_decisoes_superiores` os acórdãos do STJ sobre a matéria. Não havendo tema nem acórdão, registre "Não localizado" nos tribunais superiores, e só então vá ao TRF3 e à TNU.

**Segundo passo, no `trf3`, que só começa depois do primeiro.** Havendo tema ou julgado superior, a pergunta passa a ser como o TRF3 e as Turmas Recursais o interpretam e aplicam. Busque nos acervos `trf3` e `recursais` pelo número do tema nas duas grafias, porque os acórdãos escrevem das duas formas e a busca não tem operador OU. No Tema 1124 do STJ, por exemplo, "tema 1124" e "tema 1.124" trazem conjuntos diferentes. Combine o número com a expressão da tese para reduzir o volume. Classifique o que o TRF3 faz com o tema, se aplica, se faz distinção, se sobrestá o processo à espera do julgamento ou se decide contra a tese. Siga a regra de escolher o acórdão pela data de julgamento e de revisitar os demais acórdãos do mesmo processo. Confira o `polo_recorrente`, porque "provido" não quer dizer favorável ao segurado.

**Resultado.** O relatório de pesquisa apresenta, nesta ordem, a tese do tribunal superior, com a situação e o `link_oficial`, e depois a leitura que o TRF3 e as Turmas Recursais fazem dela, com dois ou três acórdãos representativos. Se o TRF3 decide contra a tese vinculante, isso aparece como argumento de reforma, com fundamento no art. 927 do CPC, e não como jurisprudência a seguir. Nada vai para a peça sem a conferência do tema no `link_oficial` e do acórdão do TRF3 no portal.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** `buscar_precedentes_stf_stj` e `obter_precedente_stf_stj` trazem a tese literal, a situação atual (cancelado, sobrestado, suspensão nacional, decisão posterior) e o endereço `conferir_em`; `buscar_acordaos_stf`, `buscar_acordaos_stj` e `obter_acordao_stj` trazem o acórdão, com relatório e voto do STJ de 2021 em diante; `buscar_informativo_stj` traz o destaque e o resumo do voto desde 1998, e a peça cita o acórdão, não o Informativo. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.

STF e STJ (MCP `superiores`). O servidor local `superiores` guarda os temas de repercussão geral do STF, os temas repetitivos, IAC, PUIL, SIRDR e controvérsias do STJ, a Jurisprudência em Teses do previdenciário e as decisões e acórdãos dos dois tribunais. Antes de citar tema do STF ou do STJ, use `obter_tema` (por `tribunal` e `numero`, como STF 1102 ou STJ 1124) e confira a tese e a situação no `link_oficial` devolvido, porque situação e tese são as da data da coleta. A Jurisprudência em Teses é a fotografia da data de cada edição e pode estar superada, como a tese da desaposentação da edição 67, afastada pelo Tema 503 do STF. Antes de usá-la, confira o tema vinculante. Para ver como o STJ aplica o tema, use `buscar_decisoes_superiores` com o filtro `tema` pelo número e leia o inteiro teor em `obter_decisao_superiores`. O MCP sozinho localiza e não confere, de modo que o achado nasce [NÃO CONFIRMADO] e sobe a [CONFERIDO] depois de lido no `link_oficial` ou quando coincidir com o `obter_precedente_stf_stj` do `iurisprudencia`, na regra de `base-legislacao-fontes-primarias`, seção "Conferência por coincidência entre MCPs".

## Três pilares

Esta skill serve à demonstração do direito e fornece a norma, o requisito, a prova ou o precedente. Na peça, a `convencimento-juridico` escolhe qual fundamento abre, a `peticao-previdenciaria` conduz a redação e a `revisao-gramatical` confere a língua.
