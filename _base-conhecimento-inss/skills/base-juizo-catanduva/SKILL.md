---
name: base-juizo-catanduva
description: "Perfil decisório e linguagem do juízo federal de Catanduva/SP (1ª Vara Federal e 1ª Vara Gabinete JEF), extraídos de 78 decisões do CRM e de cerca de 2.000 sentenças do DJEN (26/12/2026). Use SEMPRE que a peça for dirigida à Subseção Judiciária de Catanduva (Monte Alto, Vista Alegre do Alto, Pirangi, Catanduva e região), e sempre que for preciso escrever como o juízo escreve, prever como o juízo decide, redigir inicial, réplica, manifestação sobre laudo pericial, embargos de declaração, impugnação de cálculo ou alegações no JEF ou na Vara de Catanduva, ou consultar os blocos-modelo literais do juízo sobre incapacidade, auxílio-acidente, BPC, pensão por morte, auxílio-reclusão, aposentadoria por idade, qualidade de segurado, carência, coisa julgada, tempo especial, ruído, agentes biológicos e químicos, EPI, PPP, LTCAT, reafirmação da DER, revisões, gratuidade, prescrição, interesse de agir, termo inicial, acordo, cumprimento e honorários. Alimenta o agente juiz-catanduva."
---

# Juízo federal de Catanduva

## Escopo e origem

Onda 179, 16/10/2026. O titular determinou que a peça dirigida a Catanduva traga o que o juízo escreveria, com as palavras, a sequência e os critérios que ele usa ao sentenciar. A skill reúne o resultado da leitura integral de **78 sentenças e decisões** do juízo guardadas no CRM (tabela `anexos`, origem PJe), sem duplicatas, e substitui a premissa da Onda 176, extraída de nove decisões.

O corpus tem 53 documentos do JEF e 25 da Vara. Os resultados são 26 improcedências, 14 embargos de declaração rejeitados, 9 acordos homologados, 9 procedências, 7 procedências parciais, 4 extinções e 6 decisões de instrução e de cumprimento. Nenhuma tutela de urgência foi concedida nesse corpus.

Onda 226, 26/12/2026. A leitura do DJEN em 12 meses por matéria somou cerca de 2.000 sentenças, com repetição entre matérias, em um total de 6.461 sentenças e acordos homologados publicados pelo juízo (4.073 na fase de conhecimento contra o INSS), e corrigiu quatro pontos do corpus do CRM. **O JEF concede tutela na sentença de procedência** em BPC e em idade rural. A Vara, no modelo A, reafirma a DER e confere o CA do EPI. O JEF extingue de forma sistemática o capítulo de tempo especial ou rural não assinalado no Meu INSS. A taxa de resultado por matéria, o fundamento decisivo e o método estão em `references/PERFIL-DJEN-2026-12.md`.

**Peso do juízo.** O entendimento do juízo é parâmetro. Prevalecem o TRF3, no processo da Vara, e as Turmas Recursais, no processo do JEF. A peça atende ao critério do juízo quando há prova e adota o fundamento do tribunal quando ele é mais favorável.

Os sete arquivos se leem nesta ordem.

1. Este `SKILL.md`, com o perfil, as regras de redação e a tabela de precedentes.
2. `references/BLOCOS-BENEFICIOS.md`, com os blocos-modelo literais e o raciocínio do juízo em incapacidade, auxílio-acidente, BPC, pensão por morte, auxílio-reclusão, idade, qualidade de segurado, carência, coisa julgada e ausência à perícia.
3. `references/BLOCOS-ESPECIAL-PROCESSO.md`, com os blocos de tempo especial, ruído, agentes biológicos e químicos, EPI, PPP e LTCAT, categoria profissional, tempo de contribuição, reafirmação da DER, revisões e as questões processuais, mais o esqueleto completo da sentença do JEF e da Vara e o vocabulário com contagem.
4. `references/PERFIL-DJEN-2026-12.md`, com a taxa de resultado por matéria em 12 meses, o fundamento que decide cada uma e a extinção pelo formulário do Meu INSS.
5. `references/TEMAS-DJEN-2026-12.md`, com o resultado de 26 temas pela frase exata da sentença, o fundamento indicado nos trechos lidos, quando apurado, e a orientação do escritório para a peça.
6. `references/TRF3-RECURSAIS-CRPS.md`, com a comparação por tema entre o juízo, o TRF3, as Turmas Recursais e o CRPS, e a escolha da via.
7. `references/RECURSO-FUNDAMENTOS-ACEITOS.md`, com os fundamentos que o TRF3 e as Turmas Recursais aceitaram ou recusaram, para decidir se o recurso cabe.
8. `../auditoria-ppp/references/MATRIZ-ACEITACAO-AGENTES.md`, com a aceitação de cada agente nocivo, por período e forma de prova, em cada instância.

**Alerta prévio.** O requisito que o juízo exige em cada assunto, a providência antes de ajuizar e a redação para a peça estão na `alerta-juizo-catanduva`.

**Mandado de segurança.** Esta skill não se aplica ao mandado de segurança sobre a regularidade do processo no INSS (demora, reabertura, falta de motivação). A 1ª Vara de Catanduva tem, no juízo comum, competência apenas previdenciária e declina desses casos para São José do Rio Preto (Súmula 38/TRF3 e Provimentos CJF3R 74/2023 e 158/2025). O escritório impetra em São Paulo, capital. Ver `ms-competencia-autoridade-coatora`, seção 2.4.

## Quem escreve

O juízo não tem uma única voz. O corpus traz três modelos de texto, e a peça fala a linguagem comum aos três, que é a linguagem da unidade.

**Modelo A, do titular.** Sentenças da Vara e parte do JEF, em prosa longa e na primeira pessoa ("Saliento", "Penso", "Discordo do entendimento", "Na minha visão"). Repete o pedido na fundamentação, fixa a questão por "cabe saber se o autor tem, ou não, direito" e analisa o PPP período a período. Fecha com "Custas ex lege. PRI.".

**Modelo B, das juízas federais substitutas.** Texto numerado ("I – Relatório", "II – Fundamentação", "II.1"), histórico normativo em alíneas, temas transcritos e abertura do caso por "Com as premissas acima, passo à análise do caso concreto". Aplica o item III do Tema 1090/STJ e a reafirmação da DER. No DJEN, o modelo A também reafirma a DER e confere o CA do EPI anotado no PPP.

**Modelo C, da assessoria do JEF.** Embargos, acordos, extinções e cumprimento, em fórmulas curtas e assinatura "data da assinatura eletrônica".

O agente `juiz-catanduva` simula a unidade e os seus modelos, nunca uma pessoa. Nenhum arquivo desta skill nomeia magistrado ou servidor.

## As medidas do juízo e as do escritório

| Tipo de decisão | Parágrafos da fundamentação | Palavras por parágrafo |
|---|---|---|
| Acordo homologado | 1 a 4 | 25 a 30 |
| Incapacidade improcedente no JEF | 7 a 12 | 60 a 75 |
| Procedência no JEF | 9 a 25 | 70 a 90 |
| Embargos de declaração | 5 a 16 | 50 a 60 |
| Sentença da Vara em tempo especial | 22 a 55 | 30 a 120, com blocos acima de 300 |

A frase do juízo tem cerca de 40 palavras. A peça mantém a frase de 12 a 25 palavras e o parágrafo de até 65, porque essas medidas vêm do manual único de redação e prevalecem. O parágrafo de caso concreto do juízo, de 50 a 70 palavras, confirma o teto.

## O que a peça adota do juízo

A peça adota a linguagem da unidade em seis pontos.

1. **Vocabulário técnico.** enquadramento especial, caracterização especial, viés especial do período, tempo comum majorado, fatores de risco, agentes prejudiciais, superior à tolerância normativa, profissiografia estampada no formulário, formulário de PPP, metodologia, de modo habitual e permanente, acentuado risco de contaminação, capacidade laborativa, ostentava a qualidade de segurado, perda da qualidade de segurado, período de graça, data de início da incapacidade, prestação assistencial, apontado como instituidor, requerimento administrativo indeferido, mediante a reafirmação da DER, efeitos financeiros, DIP. O juízo ainda escreve "auxílio-doença" e "aposentadoria por invalidez". A peça usa a denominação vigente e acrescenta a antiga entre parênteses na primeira menção, como "auxílio por incapacidade temporária (auxílio-doença)".
2. **A pergunta do juízo.** A seção controvertida formula a questão como o juízo a formula ao delimitar a causa: "Cabe saber, assim, se a Parte Autora tem, ou não, direito à [prestação], o que depende do enquadramento especial dos períodos de [datas]". A resposta vem na mesma seção.
3. **A sequência do bloco-modelo.** A seção de direito segue a ordem do bloco-modelo da matéria (requisitos legais, regime de prova da época, prova exigida, caso concreto, soma ou conclusão), para que o juiz encontre cada requisito no lugar em que ele próprio o examina. Os blocos estão nos dois arquivos de referência.
4. **Os conectores da unidade.** Assim, Desta forma, Como visto, Por outro lado, Além disso, Daí, Ou seja, No ponto, No caso concreto, Por fim. O mesmo conector não se repete em parágrafos seguidos.
5. **A remissão normativa acessória.** Transcreve-se em bloco apenas o dispositivo que o INSS contestou ou que decide o requisito controvertido, no máximo um por seção, pela regra da lei na medida (Onda 182). O dispositivo acessório pode vir na forma do juízo, entre parênteses e com "v.", como "(v. art. 15, § 2.º, da Lei n.º 8.213/91)".
6. **O fecho com número.** O juízo conclui pela soma, por exemplo "passa o autor a somar, na DER, tempo de contribuição de [x]". A seção da peça fecha com o mesmo número, e o demonstrativo vai em anexo.

## O que a peça não adota

A peça não adota a primeira pessoa do julgador, as fórmulas de relatório ("em apertada síntese", "em cujo bojo", "Junta documentos"), a conclusão curta seguida de explicação ("Explico."), os advérbios e adjetivos de intensidade ("inconteste", "deveras", "Muito pelo contrário"), a doutrina e a Súmula 32 da TNU, que o juízo ainda cita, mas está cancelada. Esses itens continuam vedados pelo `ESTILO-MODELO.md` e pelas preferências do titular.

## Como o juízo decide

Os critérios abaixo se repetem no corpus. Cada um traz a frase do juízo e o que a peça precisa trazer. O detalhe por matéria está nos arquivos de referência.

1. **Interesse de agir.** Sem comprovante do indeferimento ou da DER, extingue. A peça junta o processo administrativo completo e limita o pedido ao que o INSS negou.
2. **Laudo pericial.** Acolhe o laudo por fórmula ("o laudo está muito bem fundamentado, e, assim, goza de inconteste credibilidade"; a perícia "equidistante dos interesses das partes" prevalece) e indefere quesito complementar "englobado nos quesitos já respondidos". A manifestação sobre o laudo pericial aponta vício formal, quesito não respondido ou contradição interna, com o trecho do laudo e o ID. O quesito complementar é novo. A divergência com relatório particular, sozinha, não altera o resultado.
3. **Incapacidade.** Confere a qualidade de segurado e a carência na DII fixada pelo perito, e não na DER. A peça demonstra os dois requisitos na DII provável e leva à perícia exames datados que permitam fixá-la. O pedido dos 25% exige quesito sobre a assistência permanente de terceiro.
4. **Qualidade de segurado.** Conta as contribuições uma a uma ("apenas 118 recolhimentos"), não conta o benefício intercalado para as 120 e exige, do contribuinte individual, prova positiva da cessação involuntária da atividade. CadÚnico e auxílio emergencial não bastaram.
5. **Prova testemunhal exclusiva.** Recusada em união estável, em tempo de serviço e em tempo de Prefeitura. A peça traz início de prova material contemporâneo.
6. **PPP e LTCAT.** "A prova do enquadramento especial das atividades laborais é procedida pela apresentação dos formulários de PPP". Erro do formulário se discute "entre o trabalhador e as empresas" na Justiça do Trabalho. Perícia técnica apenas com empresa inativa ou recusa documentada. Mensagens antigas e genéricas à empresa não provaram a tentativa. O juízo deferiu ofício à empregadora para juntar o LTCAT, e a peça o requer já na inicial, com prazo, rol fechado de documentos e a antiga prestadora de medicina do trabalho entre os destinatários. O ofício costuma trazer PPRA ou PGR no lugar do LTCAT, e a resposta diversa do pedido se impugna.
7. **Ruído.** Depois de 18/11/2003, exige NHO-01 ou NR-15 e nível normalizado. A menção apenas a "decibelímetro" foi recusada. O EPI não descaracteriza o ruído.
8. **Agentes biológicos e químicos.** Depois de 05/03/1997, o biológico exige "acentuado risco de contaminação" e contato direto, e o EPI anotado como eficaz o afasta. O químico exige contato habitual e permanente, e não eventual. A peça ataca o EPI por um dos itens do Tema 1090/STJ, com prova, na inicial, porque nos embargos o argumento foi rejeitado como rediscussão.
9. **Termo inicial.** Regra na DER. Documento ausente do processo administrativo desloca os efeitos para a citação, e o pedido de revisão fixa os efeitos da revisão. O juízo aplica essa lógica sem citar o Tema 1124/STJ. A prova vai ao INSS antes da ação.
10. **Gratuidade.** Na Vara, renda de cerca de R$ 4.000 no CNIS levou à revogação, com honorários de 10% sobre o valor da causa. A réplica que defende apenas "o padrão remuneratório" é censurada. A peça traz as despesas comprovadas, e o recurso eficaz é o agravo de instrumento.
11. **Embargos de declaração.** Rejeitados em todos os casos de inconformismo, como "caráter infringente, visando rediscutir o mérito da decisão". As correções vieram de erro material e de erro de fato documentado. Embargos apenas com o trecho da sentença ao lado do ponto omitido e o ID onde ele foi suscitado.
12. **Tutela e cumprimento.** No JEF, a procedência de BPC e de idade rural concede a tutela na própria sentença ("examinando o pedido de medida antecipatória... reputo estarem presentes os pressupostos"). Nos demais casos, a implantação ocorre após o trânsito, pela CEAB-DJ e pelo PREVJUD, e os cálculos vêm da Cecalc no JEF ou do INSS na Vara, com 5 dias úteis para impugnar. Tutela de urgência não entra na peça, pela regra do escritório; o juízo a examina de ofício na sentença.
13. **Acordo.** Homologa nos termos da proposta. A cláusula de cálculo se lê antes de aceitar, porque a cláusula "que constam na Carta de Concessão" limitou uma revisão do Tema 1070/STJ.
14. **Revisão da vida toda.** Improcedente pelo Tema 1102/STF, com dispensa de honorários pela modulação.
15. **Formulário do Meu INSS.** O capítulo de tempo especial ou rural não assinalado no requerimento é extinto pelo art. 485, VI, com o Tema 350/STF e o enunciado do Boletim Periódico nº 03 da Comissão Permanente de Jurisprudência dos JEFs da 3ª Região (30 sentenças no JEF em 12 meses; 3 na Vara). O requerimento assinala os campos, e a inicial junta o print.
16. **Prova do tempo especial.** Laudo de terceiro, laudo particular sem a empresa e documento sem relação direta com o autor são desconsiderados. A Vara confere o CA do EPI anotado no PPP e, completado o tempo no curso do processo, reafirma a DER. A peça confere o CA antes do protocolo, pela `consultar_ca_epi_mte` do MCP `iurisprudencia`.
17. **BPC sem avaliação social.** A sentença proferida apenas com o perito médico, que preencheu a CIF sem graduar o impedimento, foi anulada em embargos com efeitos infringentes pelo Tema 385/TNU. A inicial pede a avaliação social, e a sentença sem ela se ataca já nos embargos.
18. **Auxílio-acidente.** Procede quando o laudo ou os esclarecimentos reconhecem redução da capacidade para a atividade habitual da época do acidente, com DIB no dia seguinte à cessação do benefício temporário (Tema 862/STJ). A avaliação do INSS que reconheceu a sequela e a negou pelo Anexo III serve de prova. A manifestação sobre o laudo pede o esclarecimento sobre a repercussão na função.
19. **Boia-fria sem prova material.** O período sem documento contemporâneo é extinto sem mérito pelo art. 485, IV, e pelo Tema 629/STJ, e não julgado improcedente, o que preserva a repropositura com prova nova.

## Precedentes que o juízo cita

A conferência de 16/10/2026 não abriu as fontes oficiais, que estavam inacessíveis, e todos os itens seguem [NÃO CONFIRMADO] até a conferência no navegador pela `pesquisa-jurisprudencia-chrome`. A coluna "Situação" vem do catálogo `base-precedentes-catalogo-vinculantes`.

| Precedente | Uso pelo juízo | Situação no catálogo |
|---|---|---|
| Súmula 9 da TNU | EPI não descaracteriza o ruído | vigente |
| Súmula 32 da TNU | níveis de ruído | **cancelada**, não se cita |
| Súmula 68 da TNU | laudo extemporâneo | vigente |
| Súmula 87 da TNU | EPI antes de 03/12/1998 | vigente |
| Tema 174 da TNU | NHO-01 ou NR-15 e LTCAT | vigente, reforçado pelo Tema 317 da TNU |
| Tema 208 da TNU | responsável técnico do PPP | vigente, sem tese de representatividade de período |
| Tema 239 da TNU | desemprego do contribuinte individual | vigente |
| Tema 246 da TNU | DCB e prazo do benefício temporário | vigente |
| Tema 365 da TNU | benefício intercalado fora das 120 contribuições | vigente, **adverso** |
| Tema 862 do STJ | termo inicial do auxílio-acidente | vigente |
| Tema 1018 do STJ | opção pelo benefício mais vantajoso | vigente |
| Tema 1031 do STJ | vigilante | superado pelo Tema 1209/STF (18/02/2026) (auditoria 12/12/2026) |
| Tema 1070 do STJ | atividades concomitantes | vigente |
| Tema 1083 do STJ | ruído variável e NEN | vigente |
| Tema 1090 do STJ | EPI no PPP, ônus e dúvida | vigente |
| Tema 1125 do STF | benefício intercalado como carência | vigente, apenas carência |
| Tema 555 do STF | EPI e ruído | vigente |
| Tema 1102 do STF | revisão da vida toda | vigente, **adverso** |
| Tema 350 do STF | prévio requerimento | vigente |
| Enunciado 203 do FONAJEF | o juízo o cita para remeter à Justiça do Trabalho a discussão sobre o PPP; o texto diz que a Justiça Federal não resolve controvérsia sobre a ausência ou a inexatidão das informações do PPP ou do LTCAT | existe (XVI FONAJEF), **adverso**; não se cita a favor e, se invocado, enfrenta-se com a prova do período (auditoria 12/12/2026; https://www.ajufe.org.br/foruns/fonajef/enunciados-fonajef/enunciados-xvi-fonajef/enunciado-n-203) |
| Enunciado 52 dos JEFs da 3ª Região | gratuidade em 40% do teto | **não localizado**, não se cita |
| Res. CNJ 595/2024, art. 6º | prazo de cumprimento | o artigo delega o prazo ao comitê do art. 7º |
| Tema 1124 do STJ | prova apresentada apenas em juízo | vigente; o DJEN mostra extinções que o citam (sentença tipo C) |
| Tema 385 da TNU | avaliação social obrigatória no BPC | julgado em 24/06/2026, no catálogo |
| Tema 629 do STJ | extinção sem mérito por falta de prova material | vigente |
| Súmula 75 da TNU | presunção da anotação em CTPS | tese localizada; abrir a página oficial |
| Súmula 62 da TNU | tempo especial do contribuinte individual | tese localizada; abrir a página oficial |
| Enunciado do Boletim Periódico nº 03 da Comissão de Jurisprudência dos JEFs da 3ª Região | campos "rural e/ou especial" no Meu INSS | a conferir na fonte, **adverso** |

## Repetir o estudo

O estudo se repete a cada semestre, com a contagem por modelo e por resultado. O corpus do DJEN se refaz pelo método de `references/PERFIL-DJEN-2026-12.md` e de `references/TEMAS-DJEN-2026-12.md`. O corpus do CRM se reconstrói no Supabase com a consulta abaixo.

```sql
with c as (select distinct on (md5(texto)) id, nome, texto from anexos
  where origem='pje' and (nome ilike 'Senten%' or (nome ilike 'Decis%' and nome not ilike '%Monocr%'))
  and substr(texto,1,800) ilike '%Catanduva%' and length(texto)>600)
select id, nome, length(texto) from c order by id;
```

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** `buscar_comunicacoes_djen` com `tribunal` `TRF3` e `orgao` igual a `vara federal de Catanduva` atualiza o perfil do juízo, com o resultado lido do dispositivo. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.

## Posição de cada instância (tabela do caso)

Em todo caso com período especial, entregue ao titular a tabela com a posição do INSS, do CRPS, de Catanduva, das Turmas Recursais, da TNU, STJ e STF e do TRF3 sobre cada período e agente. O roteiro e o programa que a monta a partir da matriz estão em `auditoria-ppp/references/TABELA-DO-CASO.md`. A tabela é interna e não entra na peça.

## Três pilares

Esta skill serve à demonstração do direito e fornece a norma, o requisito, a prova ou o precedente. Na peça, a `convencimento-juridico` escolhe qual fundamento abre, a `peticao-previdenciaria` conduz a redação e a `revisao-gramatical` confere a língua.
