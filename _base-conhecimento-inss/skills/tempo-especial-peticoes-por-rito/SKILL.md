---
name: tempo-especial-peticoes-por-rito
description: "Skill para transposição de análise de PPP em petições de tempo especial adaptadas ao rito e posicionamento do órgão julgador. Use SEMPRE que análise de PPP estiver concluída e for necessário redigir petição perante CRPS, JEF ou rito ordinário TRF3. Use quando mencionar 'petição tempo especial', 'recurso CRPS tempo especial', 'ação JEF aposentadoria especial', 'ação rito comum tempo especial', 'recurso inominado tempo especial', 'apelação TRF3', 'posicionamento CRPS sobre EPI', 'posicionamento TRF3 ruído', 'diferença JEF rito comum especial', 'estratégia processual tempo especial', ou conversão de análise técnica de PPP em peça processual adaptada ao órgão julgador. Complementar a auditoria-ppp, ppp-agentes-especializados e peticao-previdenciaria. NÃO use para análise isolada de PPP sem peticionamento."
---

# Skill de Transposição de Análise de PPP em Petições por Rito e Órgão Julgador

## Visão Geral

Esta skill converte o resultado da análise de PPP (produzida pelas skills `auditoria-ppp` e `ppp-agentes-especializados`) em petições adaptadas ao rito processual e ao posicionamento específico do órgão julgador. A mesma tese de tempo especial exige argumentação, estrutura, ênfase probatória e fundamentação normativa diferentes conforme tramite perante o CRPS, o JEF ou o rito ordinário do TRF3. Em qualquer rito, a forma da peça é a do `peticao-previdenciaria/references/METODO-PETICAO-TERCINI.md` (Onda 174), com o Perfil Profissiográfico Previdenciário descrito pelo emitente e pela data e o trecho do agente nocivo transcrito em negrito e itálico, e o esqueleto pronto está nos Modelos Ouro 3.0 de aposentadoria especial.

O erro mais grave que um advogado pode cometer ao peticionar tempo especial é tratar todos os ritos e órgãos julgadores como se fossem idênticos. Cada instância tem sua cultura decisória, seus precedentes dominantes, seu grau de receptividade a determinados argumentos e suas limitações normativas. Esta skill mapeia essas diferenças e orienta a redação.

## Fluxo de Trabalho

1. Leia este SKILL.md completamente
2. Identifique o rito e o órgão julgador
3. Leia o arquivo de referência correspondente
   - CRPS (recurso ordinário ou especial) → `references/CRPS-TEMPO-ESPECIAL.md`
   - JEF (petição inicial ou recurso inominado) → `references/JEF-TEMPO-ESPECIAL.md`
   - Rito ordinário federal (petição inicial, apelação, TRF3) → `references/RITO-COMUM-TRF3-TEMPO-ESPECIAL.md`
4. Leia SEMPRE `references/EPI-ESTRATEGIA-POR-ORGAO.md` quando houver controvérsia sobre EPI
5. Leia SEMPRE a skill `base-especial-ruido` quando o agente nocivo for ruído (auditoria 03/10/2026, a remissão anterior apontava arquivo inexistente)
6. Aplique as regras de transposição ao redigir a petição
6. Acione a skill `peticao-previdenciaria` para formatação do .docx
7. Acione a skill `regras-tutela-urgencia` para verificar a política de urgência

## Princípios Fundamentais da Transposição

### Princípio 1 – Conhecer o interlocutor
Antes de redigir qualquer argumento, o advogado deve saber QUEM vai ler a petição. O conselheiro do CRPS é servidor administrativo vinculado a pareceres e enunciados. O juiz do JEF é magistrado federal com cultura de informalidade processual e contato direto com as partes. O desembargador do TRF3 é magistrado de segunda instância que analisa o processo com base no acervo probatório já produzido.

### Princípio 2 – Adaptar a linguagem normativa
O CRPS decide com base no Decreto 3.048/99, na IN 128/2022, nos enunciados do CRPS e nos pareceres vinculantes. A fundamentação primária deve ser administrativa. A jurisprudência judicial é argumento subsidiário.

O JEF e o rito ordinário decidem com base na CF, na Lei 8.213/91, no Decreto 3.048/99 e na jurisprudência do STF, STJ, TNU e TRF3. A IN 128/2022 é referência interpretativa, mas não vincula o juízo. Enunciados do CRPS não vinculam o Judiciário.

### Princípio 3 – Adequar a estratégia probatória
No CRPS, a prova é essencialmente documental. Não há perícia. O PPP e o LTCAT são praticamente as únicas provas técnicas disponíveis.

No JEF, a perícia indireta é corriqueira, a prova testemunhal é colhida em audiência e o juiz tem amplo poder instrutório. O PPP é ponto de partida, não ponto final.

No rito ordinário, a instrução é mais formal, com prazo para perícia, laudos escritos, quesitos das partes e possibilidade de assistente técnico.

### Princípio 4 – Prevenir a contestação pela prova
O INSS apresenta contestações padronizadas, mas com ênfases diferentes conforme o rito. No CRPS, a contraparte é a própria estrutura administrativa do INSS. No JEF e no rito ordinário, a AGU contesta com teses específicas. Cada arquivo de referência mapeia as contestações típicas por agente nocivo e por rito, e o mapa orienta a prova que a inicial junta e descreve, como a técnica de medição e o campo do EPI no PPP. A inicial não nomeia nem refuta a tese que o INSS ainda não apresentou, porque o parágrafo de antecipação entrega a matéria de defesa (Onda 195); a refutação expressa fica para a réplica e as razões de recurso, sobre o argumento efetivamente deduzido.

## Regras Críticas

### Dois-pontos
Dois-pontos só antes de citação literal ou de enumeração de pedidos ou requisitos, e nunca antes de miniconclusão. O complemento lógico entra no mesmo período por conectivo ou subordinação, sem picar o texto em frases soltas (Onda 163).

### Verificação de Posicionamento Atualizado
Os posicionamentos dos órgãos julgadores mudam. Esta skill registra os posicionamentos conhecidos até a data de sua criação. Antes de afirmar categoricamente que determinado órgão adota determinada posição, verificar se houve mudança recente via pesquisa em fontes primárias. Se não houver confirmação segura, escrever "posicionamento a ser confirmado em jurisprudência atualizada".

### Honestidade sobre Riscos Processuais
Se o PPP é frágil e a tese é difícil perante determinado órgão, dizer isso com clareza. Nunca omitir risco processual. A petição deve ser persuasiva, mas o advogado deve saber onde estão os pontos vulneráveis.

### Integração com Skills Existentes
Esta skill NÃO substitui as skills de CRPS (recurso-especial-crps, admissibilidade-relevacao-crps, embargos-revisao-incidentes-crps). Ela COMPLEMENTA essas skills com o conteúdo específico de tempo especial. Ao redigir recurso ao CRPS sobre tempo especial, acionar AMBAS as skills (esta e a de procedimento recursal).

## Mapa de Decisão Rápido

**O caso é administrativo (indeferimento ou cessação pelo INSS)?**
→ Recurso ordinário ao CRPS. Leia `references/CRPS-TEMPO-ESPECIAL.md`.
→ Acione `recurso-especial-crps` se já houver acórdão de JR para impugnar.

**O caso é judicial e o valor da causa é até 60 salários mínimos?**
→ JEF. Leia `references/JEF-TEMPO-ESPECIAL.md`.
→ Foro conforme skill `competencia-foro-escritorio` (Catanduva, 36ª Subseção).

**O caso é judicial e o valor da causa ultrapassa 60 salários mínimos?**
→ Rito ordinário. Leia `references/RITO-COMUM-TRF3-TEMPO-ESPECIAL.md`.
→ Foro conforme skill `competencia-foro-escritorio`.

**Há controvérsia sobre EPI em qualquer dos ritos?**
→ Leia SEMPRE `references/EPI-ESTRATEGIA-POR-ORGAO.md`.

**O agente nocivo é ruído?**
→ Leia SEMPRE a skill `base-especial-ruido`. De 06/03/1997 a 18/11/2003, CRPS e Judiciário adotam o mesmo limite de 90 dB (Enunciado 13 do CRPS e Tema 694/STJ); a divergência que pode definir a escolha entre via administrativa e judicial está no PPP sem NEN, que o Comunicado CRPS 99/2025 recusa e o Tema 1.083/STJ admite pelo pico de ruído com perícia judicial (auditoria 03/10/2026).

**O PPP indica NR-15 sem NEN expresso?**
→ Via administrativa (CRPS) rejeitará o PPP pelo Comunicado 99/2025. Via judicial aceita com presunção de regularidade (PEDILEF 0001717, TNU novembro/2025). Esta divergência estrutural CRPS/Judiciário é critério de decisão estratégica entre vias, à luz do Tema 1124/STJ.

**O empregador se recusa a emitir ou retificar o PPP?**
→ A Justiça do Trabalho é alternativa com fundamento no Tema 132/TST (IRR, j. 16/05/2025), que firmou a imprescritibilidade da pretensão de retificação do PPP. Se o PPP retificado for apresentado ao INSS antes da ação previdenciária, os efeitos financeiros retroagem à DER pelo Tema 1124/STJ.

**O segurado é frentista?**
→ O CRPS tende a reconhecer mais facilmente que o Judiciário (CRPS Processo 44236.169855/2023-61). No Judiciário, especialmente no TRF2 e TRF6, há resistência ao reconhecimento pela questão da permanência. A TNU reafirmou a tese do benzeno qualitativo em fevereiro/2026 (PEDILEF 0136882). Consultar skill ppp-agentes-especializados para fundamentação.

**O caso envolve agente com presunção de ineficácia do EPI?**
→ Consultar skill epi-tema-1090-irdr15 para o rol de hipóteses excepcionais. No TRF3, invocar o IRDR 15/TRF4 como precedente persuasivo qualificado, conjugado com o Tema 1090/STJ e a ratio decidendi do Tema 555/STF.

**A sentença julgou antecipadamente sem perícia?**
→ Consultar skill cerceamento-defesa-especial. A deficiência do PPP gera perícia, não improcedência (Min. Regina Helena Costa, REsp 2.152.968/RS).

## Referências Obrigatórias

- `references/CRPS-TEMPO-ESPECIAL.md` – Posicionamento e estratégia perante o CRPS
- `references/JEF-TEMPO-ESPECIAL.md` – Posicionamento e estratégia perante o JEF e Turma Recursal
- `references/RITO-COMUM-TRF3-TEMPO-ESPECIAL.md` – Posicionamento e estratégia perante Varas Federais e TRF3
- `references/EPI-ESTRATEGIA-POR-ORGAO.md` – Tratamento da questão do EPI conforme o órgão julgador
- skill `base-especial-ruido`, com as teses de defesa do segurado em aposentadoria especial por ruído (auditoria 03/10/2026, a remissão anterior apontava arquivo inexistente)

## Extensão

Extensão de referência da peça por rito, 7 páginas na inicial, 4 no recurso inominado e 3 no recurso ao CRPS. É o limite esperado, e a maioria das peças fica abaixo dele. Para caber, sai o que não decide, nunca o fato, a prova, o requisito e a conta do ponto controvertido. A peça com várias teses excede o limite apenas na medida que cada tese exige, e o excesso e o motivo se informam ao titular fora da peça (`peticao-previdenciaria/references/ESTILO-MODELO.md`, seção "A mesma peça em todos os ritos"). Antes de escrever, nomear em uma frase o ponto que decide, e o dado que o prova acompanha cada pedido. Regra 10 do protocolo e `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## Redação da peça neste tema

Ao transpor esta matéria para peça, seguir o bloco "Aposentadoria especial" de `peticao-previdenciaria/references/REDACAO-POR-ESPECIE.md`, que traz os pares de redação genérica e precisa fixados pelo titular. A fórmula é afirmar o fato, localizar a prova por ID, explicar a relevância e formular a consequência, em parágrafos de três a quatro linhas e sem adjetivo de intensidade.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** `enquadramento_tempo_especial_inss` traz o item do decreto pela data da atividade, com a redação daquele dia; `validade_ca_epi_mte` diz, dia a dia, se o CA do EPI anotado no PPP estava válido; `ocupacao_cbo` e `agentes_nocivos_cbo` indicam os agentes que a ocupação sugere e a categoria profissional até 28/04/1995; `localizar_prova_emprestada_djen` acha, pela empresa e pelo cargo, processos em que o LTCAT, o PPP ou a perícia dela já foram discutidos, com `TJSP` em `tribunais_estaduais`. CA vencido não prova sozinho a ineficácia do EPI, e indício de agente não prova a exposição. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.

## Juízo de Catanduva (Onda 179)

O juízo examina o PPP período a período, pelo regime de prova de cada época, parte do que o INSS já reconheceu no processo administrativo e extingue por falta de interesse o período já enquadrado. A peça separa os períodos por regime de prova, indica o código do decreto, requer na inicial o ofício à empregadora para juntar o LTCAT e pede, em ordem subsidiária, especial, tempo de contribuição, reafirmação da DER e declaração dos períodos. Blocos literais e esqueleto da sentença em `base-juizo-catanduva/references/BLOCOS-ESPECIAL-PROCESSO.md`.

O entendimento do juízo é parâmetro. Prevalecem o TRF3, na Vara, e as Turmas Recursais, no JEF. A comparação por tema, com o CRPS e a via mais favorável, está em `base-juizo-catanduva/references/TRF3-RECURSAIS-CRPS.md`.

## Posição de cada instância (tabela do caso)

Em todo caso com período especial, entregue ao titular a tabela com a posição do INSS, do CRPS, de Catanduva, das Turmas Recursais, da TNU, STJ e STF e do TRF3 sobre cada período e agente. O roteiro e o programa que a monta a partir da matriz estão em `auditoria-ppp/references/TABELA-DO-CASO.md`. A tabela é interna e não entra na peça.

## Três pilares

Esta skill orienta ato a redigir. Antes da redação, o direito se demonstra no mapa da `peca-fato-controvertido` e o fundamento que abre se escolhe pela `convencimento-juridico`. Depois dela, a língua se confere pela `revisao-gramatical`. A ordem das fases está na `peticao-previdenciaria`.
