# Mapa do MCP iurisprudencia (Onda 227)

Levantamento de 27/12/2026, feito nas visões gerais do próprio servidor e na página de novidades do portal. O servidor passou de duas bases (TNU e CRPS) para dezessete fontes. Este arquivo diz qual ferramenta responde a cada pergunta do escritório. A regra de conferência é a de `base-legislacao-fontes-primarias`: um MCP sozinho localiza e não confere, e a coincidência em dois MCPs confere.

## Cobertura medida em 27/12/2026

- **CRPS**: 2.499.552 acórdãos, de 03/01/2022 a 18/12/2026, 51 unidades julgadoras.
- **TNU**: 13.703 julgados (10.310 acórdãos e 3.393 monocráticas), de 18/01/2019 a 18/12/2026.
- **STF e STJ, precedentes**: 4.824 súmulas, temas, IAC, PUIL e teses. Temas do STF até 26/12/2026; temas do STJ até 22/12/2026, pelos Dados Abertos do STJ; súmulas do STJ pela lista oficial de 05/12/2025.
- **STJ, acórdãos**: cerca de 148 mil desde 1989, com relatório e voto de cerca de 17.600 acórdãos de 2021 em diante. **STF, acórdãos**: cerca de 38 mil.
- **TRF3, TRF4, TRF5, TRF6, TJCE e CJF (TRF1)**: consulta ao vivo ao sistema de cada tribunal, sem cópia própria. Cada busca devolve o total exato do momento.
- **DataJud**: última carga do TRF3 em 10/11/2026, da TNU em 04/11/2026 e do TJSP em 26/10/2026, medida em 23/12/2026.

Ausência de resultado fora do período coberto não prova inexistência. Toda pesquisa começa pela `visao_geral_*` da fonte.

## Qual ferramenta para qual pergunta

**Tema e súmula do STF e do STJ.** `buscar_precedentes_stf_stj` acha por assunto, com a tese literal, a situação (cancelado, sobrestado, suspensão nacional, decisão posterior) e o endereço `conferir_em`. `obter_precedente_stf_stj` traz o tema pelo número, com os processos e as decisões posteriores. Complementa o MCP `superiores` local e não o substitui. No STF, a própria ferramenta avisa que não informa suspensão nacional, embargos pendentes nem trânsito em julgado.

**Acórdão do STF e do STJ.** `buscar_acordaos_stf`, `obter_acordao_stf` (votos por ministro), `buscar_acordaos_stj` e `obter_acordao_stj` (relatório e voto de 2021 em diante). `buscar_informativo_stj` traz o destaque e o resumo do voto desde 1998. O Informativo não é repositório oficial, e a peça cita o acórdão.

**TNU.** `buscar_acordaos_tnu`, `obter_acordao_tnu`, `citar_acordaos_tnu` (ementa literal e referência pronta de até 20 julgados), `perfil_relator_tnu` e `perfil_classe_tnu`.

**TRF3.** `buscar_acordaos_trf3` e `obter_acordao_trf3` do servidor `iurisprudencia`, com `base` igual a `jef` (Turmas Recursais e TRU) ou `tribunal` (Turmas, Seções e Órgão Especial). Os dois acervos são separados. A TRU uniformiza para o JEF e não para as Turmas do tribunal. O motor é o do TRF3: não radicaliza (use `$` para truncar), não expande sinônimo legal, e `OU` e `NAO` são operadores. Para decisão sobre um assunto, filtre por `ementa`, e não por `termo`. O limite é de 15 consultas por minuto. O MCP `trf3` local, de mesmo nome de ferramenta, continua a base de estatística por relator e órgão.

**Outras regiões e Justiça Estadual.** TRF4, TRF5 e TRF6 (`buscar_acordaos_trf4`, `_trf5`, `_trf6`), TRF1 pela busca do CJF (`buscar_acordaos_cjf` com `tribunal` igual a `trf1`) e TJCE (`buscar_acordaos_tjce`). São persuasivos e se sinalizam como tais. O TJCE serve de paradigma do acidentário, que no escritório corre no TJSP.

**CRPS e via administrativa.** `buscar_acordaos_inss_crps`, `obter_acordao_inss_crps` (com os pareceres invocados e a cadeia recursal), `citar_acordaos_inss_crps`, `perfil_unidade_inss_crps`, `perfil_relator_inss_crps`, `enunciados_pleno_inss_crps`, `acordaos_por_precedente_inss_crps`, `buscar_resolucoes_pleno_inss_crps`, `pareceres_vinculantes_inss_crps` e `obter_parecer_inss_crps` (item a item, como o Parecer CONJUR 3.136/2003 sobre prova rural). `regimento_inss_crps` diz quem julga o quê, o recurso cabível e o prazo. `norma_inss_crps` traz a IN CRPS 1/2022, que diz como o Conselho julga (diligência, novos elementos, distinguishing). `comparar_fontes_inss_crps_tnu` põe a mesma tese no CRPS e na TNU lado a lado.

**Norma do INSS.** `norma_inss`, pelo parâmetro `norma`: `in-128` (padrão) e os Livros das Normas Procedimentais, `portaria-990` (I, filiação, CNIS e segurado especial), `portaria-991` (II, benefícios, carência, cálculo e CTC), `portaria-992` (III, manutenção e pagamento), `portaria-993` (IV, processo administrativo e justificação administrativa), `portaria-994` (V, acumulação), `portaria-995` (VI, acordos internacionais), `portaria-996` (VII, recursos), `portaria-997` (VIII, revisão), `portaria-998` (IX, compensação previdenciária), `portaria-999` (X, reabilitação profissional) e `portaria-1208` (XI, Serviço Social). `portaria-conjunta-94` traz as 132 ações civis públicas que o INSS cumpre, com a situação de cada uma. Cada trecho vem versionado, e trecho revogado não se cita como vigente.

**Tempo especial.** `enquadramento_tempo_especial_inss` traz o item dos Decretos 53.831/1964, 83.080/1979, 2.172/1997 e 3.048/1999 pela data da atividade, com a redação daquele dia. As fronteiras são 28/04/1995, 05/03/1997, 06/05/1999 e 18/11/2003, e o período longo se consulta por trecho. `validade_ca_epi_mte` diz, dia a dia, se o CA do EPI do PPP estava válido, até 15 pares por chamada. `consultar_ca_epi_mte` traz a ficha do CA e o que ele protege. `ocupacao_cbo` acha a ocupação e converte a CBO/94. `agentes_nocivos_cbo` aponta os agentes que a ocupação sugere e a categoria profissional até 28/04/1995. Indício de agente não é prova de exposição, CA vencido não prova sozinho a ineficácia do EPI, e CA válido não prova a eficácia (Tema 1090/STJ).

**Prova emprestada e juízo de 1º grau.** `localizar_prova_emprestada_djen` acha, pela empresa e pelo cargo, os processos da Justiça do Trabalho, dos TRFs e de até três TJs em que LTCAT, PPP, PCMSO ou perícia dela foram discutidos. No caso do escritório, inclua `TJSP` em `tribunais_estaduais`. O laudo se pede nos autos de origem. `buscar_comunicacoes_djen` mostra como uma vara julga um assunto, com o resultado lido do dispositivo. `obter_processo_djen` traz o teor de uma publicação. `publicacoes_por_oab_djen` lista as intimações de uma OAB. O controle de prazo continua manual, pelo titular.

**Andamento de um processo.** `obter_processo_datajud` diz por onde o processo passou, com o resultado e o trânsito de cada fase. Serve para checar litispendência e coisa julgada antes de ajuizar. São metadados com semanas de atraso, e fase ausente não prova que o recurso não existe. Cada consulta demora até um minuto e meio, com limite de quatro por minuto.

**Atos da Justiça Federal e do CNJ.** `buscar_atos_cjf` e `obter_ato_cjf` trazem resolução do CJF (honorários periciais, RPV e precatório, cálculos) e nota técnica dos Centros de Inteligência, com o que alterou ou revogou cada ato. `buscar_decisoes_cnj` e `obter_decisao_cnj` trazem o que o CNJ decidiu sobre a prática de juízos e tribunais, como a exigência de procuração atualizada. Não tratam de mérito de benefício, e o CNJ não revê decisão judicial.

**Caso travado no TRF3 e na TNU (Onda 227, decisão do titular de 27/12/2026).** Quando a corrente do TRF3, das Turmas Recursais de SP e MS e da TNU for contrária ao segurado, dividida ou ausente, a pesquisa no TRF4 é obrigatória, pelo `buscar_acordaos_trf4` do `iurisprudencia`, nas duas bases: `tribunal` (Turmas e 3ª Seção) e `jef` (Turmas Recursais do RS, SC e PR e TRU4). O TRF4 é a vanguarda da jurisprudência previdenciária e costuma antecipar a tese que o STJ e a TNU adotam depois. O acórdão entra na peça como persuasivo de outra Região, sinalizado, depois do vinculante e do regional, e serve para três fins. O primeiro é a divergência: o acórdão de Turma Recursal da 4ª Região é paradigma do PUIL à TNU contra Turma Recursal de SP ou MS (art. 14, § 2º, da Lei 10.259/2001), e o acórdão de Turma do TRF4 é paradigma do recurso especial pela alínea c contra acórdão do TRF3. O segundo é o distinguishing. O terceiro é mostrar ao julgador a evolução da matéria. Nunca substitui tema ou súmula contrários, que se enfrentam pela distinção ou pela superação.

## Conferência

O `link_portal` do iurisprudencia aponta para `iurisprudencia.com.br`, que não é fonte oficial. O campo `conferir_em` e a citação que o tribunal oferece apontam para a fonte oficial, e é ali que se confere. Desde 27/12/2026, por decisão do titular, o achado que coincide em dois MCPs, com a mesma identificação e o mesmo texto literal, recebe [CONFERIDO] sem a abertura da fonte oficial. Os pares válidos e as exceções estão em `base-legislacao-fontes-primarias`, seção "Conferência por coincidência entre MCPs". Item que existe neste servidor apenas, como o enunciado do CRPS e o acórdão da TNU, do STJ e do STF, continua a exigir a fonte oficial.
