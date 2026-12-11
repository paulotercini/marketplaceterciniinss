---
name: base-especial-ruido
description: "Base de teses de defesa do segurado em aposentadoria especial por ruído. Use SEMPRE que mencionar ruído, dB(A), NEN, NHO-01, NR-15, dosimetria, dosímetro, Tema 174 TNU, Tema 317 TNU, Enunciado 13 CRPS revisado 12/2024, PEDILEF 0001717, PEDILEF 0005459, Comunicado CRPS 99/2025, Nota 792/2025 CONJUR-MPS AGU, Despacho 301/2025, quatro critérios registro ruído PPP, presunção NEN pela NHO-01, limite de tolerância ruído, 80 85 90 dB, evolução normativa ruído, Decreto 53.831/64, Decreto 83.080/79, Decreto 2.172/97, Decreto 3.048/99 Anexo IV, Decreto 4.882/2003, normalização de jornada efetiva, horas extras habituais ruído, fórmula NEN, campo 15.5 PPP, campo 15.4 PPP, presunção relativa NR-15, cerceamento de defesa ruído, impugnação PPP ruído, EPI para ruído Tema 555 STF, Súmula 9 TNU, conversão ruído tempo especial, direito adquirido ruído, CTC ruído, método ponderado rotativo. Traz cenários de enquadramento, refutações ao INSS e roteiro argumentativo pró-segurado. NÃO use para outros agentes nocivos. Cruza com auditoria-ppp e peticao-previdenciaria."
---

# Ruído em aposentadoria especial

## Escopo

Referência para sustentar a tese do segurado exposto a ruído. A auditoria do PPP concreto fica em `auditoria-ppp`; a redação da peça, em `peticao-previdenciaria`. Precedentes em `references/JURISPRUDENCIA.md`, limites por período em `references/EVOLUCAO-NORMATIVA.md`, cenários de PPP em `references/CENARIOS-ENQUADRAMENTO.md` e respostas ao indeferimento em `references/TESES-REFUTACAO-INSS.md`.

## Limites por período

| Período | Limite | Fonte |
|---|---|---|
| Até 05/03/1997 | Acima de 80 dB(A) | Decreto 53.831/64, código 1.1.6; IN 128/2022, art. 292, I |
| 06/03/1997 a 18/11/2003 | Acima de 90 dB(A) | Decreto 2.172/97 e Decreto 3.048/99, Anexo IV, código 2.0.1 |
| Desde 19/11/2003 | NEN acima de 85 dB(A) | Decreto 4.882/2003, que alterou o código 2.0.1 do Anexo IV |

O Decreto 83.080/79 previa 90 dB, mas os dois decretos coexistiram até 05/03/1997 e prevalece o limite de 80 dB, como a própria IN 128/2022 admite. O limite de 85 dB não retroage a 1997 (Tema 694 do STJ). O Enunciado 13 do CRPS adota os mesmos três limites.

## Recorte por faixa de limite (Claude Science)

Antes de enquadrar, cada período se recorta pelas três faixas da tabela acima. O enquadramento por período inteiro esconde o trecho que fica abaixo do limite, como o vínculo medido em 86 dB que atravessa 06/03/1997 e perde o trecho até 18/11/2003. O cálculo roda no Claude Science (Regra geral do Claude Science (onde a conta roda, transcrição da fonte, anexação ao CRM e limite de uso) em `base-protocolo-operacional-escritorio`, seção 6.). `auditoria-ppp` e o agente `jurista-tempo-especial` aplicam este recorte e remetem a esta seção.

- Gerar tabela com empresa, subperíodo, nível medido, limite, enquadramento e dias, e somar o acréscimo da conversão (1,4 homem, 1,2 mulher) apenas sobre o período até 13/11/2019 (EC 103/2019, art. 25, § 2º).
- Marcar a origem de cada medição: medida pelo perito no local, medição extemporânea (feita anos depois do período) ou prova emprestada de outro processo.
- Verificar se o laudo técnico informa a metodologia (NHO-01 ou NR-15) e o NEN para o período posterior a 18/11/2003. Na ausência do NEN, o Tema 1083 do STJ admite o nível máximo (pico de ruído), desde que a perícia técnica judicial comprove a habitualidade e a permanência da exposição [CONFERIDO no MCP `superiores` e em `base-precedentes-catalogo-vinculantes`, em 05/12/2026]. A omissão da metodologia é o ataque previsível do INSS e se enfrenta pelas Teses 1 a 3.
- Vulcanização: o enquadramento pelo chumbo exige litargírio ou outro composto de chumbo identificado no laudo técnico (Decreto 83.080/79, Anexo I, código 1.2.4; Decreto 2.172/97 e Decreto 3.048/99, Anexo IV, código 1.0.8, alínea h). A partir de 06/03/1997 a fabricação e a vulcanização de artefatos de borracha se enquadram também pelo benzeno (código 1.0.3, alínea f) e pelo Grupo I do código 1.0.19, sem exigência de chumbo. Conferir qual agente o laudo técnico identifica.

## Teses estruturais

### Tese 1. Metodologia após 19/11/2003 (Tema 174 da TNU)

A TNU fixou que, desde 19/11/2003, a aferição segue a NHO-01 da Fundacentro ou a NR-15, com medição que reflita toda a jornada, vedada a medição pontual, e o PPP deve informar a técnica e a norma. Na omissão ou dúvida, o PPP cede ao LTCAT. Tese literal em `references/JURISPRUDENCIA.md`, seção 1.

O PUIL 0001717-22.2019.4.03.6318/SP (TNU, Rel. Juiz Federal Nagibe de Melo Jorge Neto) afirmou que a menção à NHO-01 ou à NR-15 no PPP induz presunção relativa de que a aferição observou a metodologia adequada durante toda a jornada. Cabe ao INSS impugnar de forma fundamentada a regularidade da medição.

### Tese 2. Dosimetria isolada (Tema 317 da TNU)

O Tema 317 (PUIL 5000648-28.2020.4.02.5002/ES, julgado em 18/09/2025) é contrário ao segurado. A menção a dose, dosímetro ou dosimetria não basta; exige-se menção expressa à NHO-01 ou à NR-15. Caminho do segurado: juntar o LTCAT que indique a norma, requerer sua exibição pelo empregador ou pedir a retificação do PPP (`retificacao-ppp`). O NEN informado no campo 15.4 indica a metodologia da NHO-01, mas essa leitura é argumento da casa e não consta da tese.

### Tese 3. Enunciado 13 do CRPS

A Resolução 29/2024 do Conselho Pleno do CRPS, de 09/12/2024 (DOU de 19/12/2024), revogou o inciso III do Enunciado 13, que exigia a menção conjunta à NR-15 e ao NEN. Citar a revogação no recurso ordinário à Junta e no recurso especial à Câmara de Julgamento. Redação vigente em `references/JURISPRUDENCIA.md`.

### Tese 4. Normalização pela jornada efetiva

Quando o segurado cumpria habitualmente jornada superior a 480 minutos, cabe pedir a normalização da NHO-01: NEN = NE + 10 × log(TE/480). Em jornada de 600 minutos o acréscimo é de 0,97 dB, de modo que apenas valores a partir de 84,1 dB(A) ultrapassam 85 dB(A). A jornada se prova por cartões de ponto, contracheques com horas extras, reclamatória trabalhista e CNIS. Passo a passo em `references/CENARIOS-ENQUADRAMENTO.md`, cenário 5.

### Tese 5. EPI não afasta o ruído (Tema 555 do STF)

O STF fixou no ARE 664.335: "Na hipótese de exposição do trabalhador a ruído acima dos limites legais de tolerância, a declaração do empregador, no âmbito do Perfil Profissiográfico Previdenciário (PPP), no sentido da eficácia do Equipamento de Proteção Individual - EPI, não descaracteriza o tempo de serviço especial para aposentadoria." A IN 128/2022, art. 291, § 2º, incluído pela IN 170/2024, reproduz a regra na via administrativa. A anotação "S" no campo do EPI é irrelevante para o ruído, e o segurado não tem ônus de provar a ineficácia do protetor auricular. Para os demais agentes vale o Tema 1090 do STJ (`base-especial-epi`).

### Tese 6. Nota 00792/2025/CONJUR-MPS/CGU/AGU

Emitida pela Consultoria Jurídica junto ao Ministério da Previdência Social (CONJUR-MPS/CGU/AGU), a Nota foi aprovada pelo Despacho 00301/2025/CONJUR-MPS/CGU/AGU, de 09/07/2025, e divulgada no CRPS pelo Comunicado 99/2025. Complementa o Parecer vinculante 00217/2023/CONJUR-MPS/CGU/AGU e vincula os membros do CRPS. Teor conferido no voto do Acórdão 9955/2026 da 4ª Câmara de Julgamento (sessão de 19/10/2026), que transcreve a Nota. Admite quatro registros do ruído no PPP:
1. apenas a NHO-01, com presunção de uso do NEN;
2. apenas o NEN, inerente à NHO-01;
3. o NEN com a indicação da NHO-01;
4. a NR-15, desde que acompanhada do NEN.

O Parecer 00217/2023 acrescenta que a mera referência à dosimetria não comprova o NEN e que a medição deve abranger toda a jornada, vedada a medição pontual. A íntegra da Nota não está em repositório público. Em peça, citar o número completo e requerer ao INSS a juntada. Pela corrente conferida no MCP iurisprudencia, as Câmaras de Julgamento do CRPS aplicam a Nota e o Comunicado 99/2025 (1ª CaJ, Acórdão 2751/2026; 4ª CaJ, Acórdãos 2315/2026 e 9955/2026), o que confirma as hipóteses 1 a 3 e afasta o PPP com NR-15 sem NEN. Para PPP apenas com NR-15 e sem NEN, usar a Tese 1 ou a retificação do PPP.

### Tese 7. Enunciado 12 da I Jornada do TRF4

Texto conferido no caderno da EMAGIS/TRF4 (I Jornada Regional de Direito Previdenciário da 4ª Região, 1º e 2 de setembro de 2025, p. 16): "(1) a referência à utilização da técnica da dosimetria no PPP ou no LTCAT enseja presunção relativa de cumprimento da metodologia de cálculo da NR-15 ou da NHO-01 da Fundacentro; (2) havendo aferição por ambos os métodos, NR-15 e NHO-01 da Fundacentro, no mesmo período, deve-se adotar a mais favorável ao trabalhador; e (3) a confirmação da habitualidade e permanência no laudo técnico elaborado pela empresa empregadora gera presunção relativa de cumprimento desses requisitos e dispensa a perícia técnica judicial referida na tese do Tema 1.083 do STJ."

O próprio TRF4 atribui aos enunciados caráter doutrinário. Citar como reforço, nunca como precedente, e indicar a Região de origem em peça na 3ª Região. O item 1 colide com o Tema 317 da TNU no JEF; os itens 2 e 3 seguem úteis.

## Juízo de Catanduva

Depois de 18/11/2003, o juízo exige a técnica NHO-01 ou NR-15 e o nível normalizado, e recusou PPP que mencionava apenas "decibelímetro" (Tema 174 da TNU). O EPI não descaracteriza o ruído (Tema 555 do STF). O juízo ainda cita a Súmula 32 da TNU, que está cancelada e não se cita. Blocos literais em `base-juizo-catanduva/references/BLOCOS-ESPECIAL-PROCESSO.md`, seção 2.

## Redação da peça

Seguir o bloco "Aposentadoria especial" de `peticao-previdenciaria/references/REDACAO-POR-ESPECIE.md`: afirmar o fato, localizar a prova por ID, explicar a relevância e formular a consequência.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `trf3`, `iurisprudencia` e `acervo` antes da redação, com as decisões paradigma como controle da tese e [NÃO CONFIRMADO] para o que não for lido na fonte oficial, na forma de `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".

## Hub de portarias administrativas

As Portarias DPMF, DIRBEN e INSS que regem procedimento, cálculo e recurso estão em `base-portarias-dpmf-inss-hub`.


## Integração com outras skills

Peça em `peticao-previdenciaria`. PPP concreto em `auditoria-ppp`. Laudo judicial em `auditoria-laudo-pericial`. Cerceamento de defesa em `defesa-probatoria-especial`. Precedentes em `precedentes-previdenciarios`. Retificação do PPP em `retificacao-ppp`.
