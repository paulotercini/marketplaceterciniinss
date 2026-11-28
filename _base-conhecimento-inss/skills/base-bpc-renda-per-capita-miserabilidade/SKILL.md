---
name: base-bpc-renda-per-capita-miserabilidade
description: "BPC/LOAS critério de renda per capita e miserabilidade na jurisprudência, ótica pró-segurado. Use SEMPRE que mencionar renda per capita BPC, miserabilidade BPC, 1/4 salário mínimo, art. 20 §3º LOAS, art. 20 §11 LOAS, art. 20 §11-A meio salário mínimo, Tema 27 STF, RE 567985, Tema 312 STF, RE 580963, Tema 185 STJ, REsp 1112557, Tema 640 STJ, REsp 1355052, Tema 122 TNU presunção relativa, Tema 369 TNU, Súmula 79 TNU, Súmula 80 TNU, flexibilização critério renda, presunção absoluta abaixo de 1/4, prova da miserabilidade, estudo social, auto de constatação, renda conjuntural temporária, renda informal BPC, art. 20 §14 LOAS, Decreto 12.534/2025 Bolsa Família renda BPC, irrepetibilidade BPC. Grupo familiar, exclusões e deduções em bpc-renda-grupo-familiar e base-bpc-comprometimento-renda. Cruza com base-bpc-loas-requisitos, bpc-renda-grupo-familiar, analise-bpc-loas, peticao-previdenciaria e precedentes-previdenciarios."
---

# BPC/LOAS. Miserabilidade na Jurisprudência

## Escopo

Critério judicial de aferição da miserabilidade no BPC. A composição do grupo familiar, as exclusões de renda e o Decreto 12.534/2025 estão em `bpc-renda-grupo-familiar`; as deduções de gastos de saúde, em `base-bpc-comprometimento-renda`; os requisitos gerais, em `base-bpc-loas-requisitos`.

## Marco normativo

- CF, art. 203, V.
- LOAS, art. 20, §3º: renda per capita igual ou inferior a 1/4 do salário mínimo (redação da Lei 14.176/2021).
- Art. 20, §11: outros elementos probatórios da miserabilidade e da vulnerabilidade, conforme regulamento.
- Art. 20, §11-A: o regulamento pode ampliar o limite para até 1/2 salário mínimo, observado o art. 20-B. A ampliação depende de regulamento e não opera por si.
- Art. 20-B, I a III: grau da deficiência, dependência de terceiros e comprometimento do orçamento com gastos de saúde.
- Art. 20, §14: exclusão do BPC ou do benefício previdenciário de até 1 salário mínimo de idoso acima de 65 anos ou de pessoa com deficiência (Lei 13.982/2020).
- Decreto 6.214/2007, arts. 4º, VI, e 4º, §2º, na redação do Decreto 12.534/2025.

## Precedentes

| Precedente | Tese | Uso |
|---|---|---|
| Tema 27 STF (RE 567.985) | Declarada a inconstitucionalidade do §3º do art. 20 como critério exclusivo; a miserabilidade pode ser aferida por outros meios | Renda acima de 1/4 com vulnerabilidade concreta |
| Tema 312 STF (RE 580.963) | Inconstitucionalidade por omissão parcial do art. 34, parágrafo único, da Lei 10.741/2003, que excluía apenas o BPC de idoso | Excluir benefício de valor mínimo de idoso ou pessoa com deficiência |
| Tema 185 STJ (REsp 1.112.557) | A limitação do valor da renda per capita não é o único meio de prova; abaixo de 1/4 a miserabilidade é presumida de modo absoluto | Prova ampla; presunção abaixo do limite |
| Tema 640 STJ (REsp 1.355.052) | Aplica-se por analogia o art. 34, parágrafo único, da Lei 10.741/2003 ao BPC da pessoa com deficiência, excluindo o benefício previdenciário de 1 salário mínimo de idoso | Exclusão da aposentadoria mínima |
| Tema 122 TNU | O critério de 1/4 gera presunção relativa de miserabilidade, que pode ser afastada por outras provas | Tese adversa: rebater com prova social completa |
| Tema 369 TNU (PUIL 0001882-94.2021.4.05.8500/SE) | Benefício previdenciário superior a 1 salário mínimo de idoso ou pessoa com deficiência do núcleo familiar entra pelo valor integral na renda per capita | Tese adversa: provar a miserabilidade pelas circunstâncias concretas |
| Súmula 79 TNU | A condição socioeconômica se prova por laudo de assistente social, auto de constatação do oficial de justiça ou, inviáveis esses meios, por testemunhas | Exigir estudo social |
| Súmula 80 TNU | Nos pedidos de BPC da pessoa com deficiência, é necessária avaliação social para valorar os fatores ambientais, sociais, econômicos e pessoais | Nulidade da sentença sem avaliação social |

Divergência a enfrentar: o Tema 185 STJ trata a renda abaixo de 1/4 como presunção absoluta, e o Tema 122 TNU, como relativa. No JEF, antecipar a prova social para afastar a inversão.

## Aferição

1. **Data.** A miserabilidade é aferida na DER; a alteração posterior pode fixar DIB diversa ou fundamentar novo pedido.
2. **Renda.** Soma dos rendimentos dos membros do rol do art. 20, §1º, com as exclusões legais (`bpc-renda-grupo-familiar`).
3. **Renda informal ou instável.** Considerar a média e a natureza conjuntural; rendimento eventual não reflete capacidade de sustento, tese a sustentar com o estudo social (art. 20, §11).
4. **Deduções.** Gastos de saúde do Anexo I da Portaria Conjunta MDS/INSS 34/2025, na redação da Portaria Conjunta 45/2026, ou valor efetivo comprovado (`base-bpc-comprometimento-renda`).
5. **Análise global.** Moradia, bens, despesas fixas, dependência de terceiros, ajuda de parentes fora do rol (ponderável, sem compor a conta).

## Decreto 12.534/2025

A revogação das exclusões dos antigos incisos I, II, IV e V do art. 4º, §2º, do Decreto 6.214/2007 levou o INSS a computar o Bolsa Família. Tese pró-segurado: excesso regulamentar diante do art. 20, §4º, da LOAS (acumulação autorizada), Temas 27 e 312 STF e vedação ao retrocesso social. Argumento subsidiário: superação de 1/4 não afasta a miserabilidade (Tema 27 STF). Estratégia completa em `bpc-renda-grupo-familiar/references/DECRETO-12534-BOLSA-FAMILIA.md`.

## Refutação a argumentos típicos do INSS

- **Renda acima de 1/4.** Tema 27 STF, Tema 185 STJ e art. 20, §11.
- **Cunhado, tio ou sobrinho na conta.** Rol taxativo do art. 20, §1º.
- **Avó que cria o neto.** Fora do rol; o grupo do menor se forma pelos pais ou pelo tutor.
- **Bolsa de estágio ou aprendizagem.** Excluídas (art. 20, §9º, Lei 14.809/2024).
- **Aposentadoria de 1 salário mínimo do cônjuge idoso.** Art. 20, §14, e Tema 640 STJ.
- **Pensão especial indenizatória.** Acumulável com o BPC (art. 20, §4º); seu cômputo na renda deve ser confrontado com a natureza reparatória.
- **Presunção relativa do Tema 122 TNU.** Estudo social detalhado e prova das despesas.
- **Sentença sem estudo social.** Súmulas 79 e 80 TNU.

## Roteiro pró-segurado

1. Mapear o grupo familiar pelo rol taxativo.
2. Aplicar exclusões e deduções.
3. Requerer estudo social ou auto de constatação.
4. Em excesso marginal, sustentar a análise concreta.
5. Em cessação pelo Bolsa Família, impugnar o Decreto 12.534/2025 no caso concreto.
6. Mandado de segurança por mora tramita na Vara Federal comum; o JEF não processa MS (Lei 10.259/2001, art. 3º, §1º, I).
7. Devolução de valores recebidos de boa-fé: Decreto 6.214/2007, art. 49, e `base-devolucao-valores-irrepetibilidade-tema979-tema692`.

## Integração

Requisitos em `base-bpc-loas-requisitos`; grupo familiar em `bpc-renda-grupo-familiar`; deduções em `base-bpc-comprometimento-renda`; anuência ao desligamento do PBF em `base-bpc-pbf-anuencia-in54-2026`; impedimento em `base-bpc-impedimento-longo-prazo`; fungibilidade em `base-fungibilidade-previdenciaria`; portarias em `base-portarias-dpmf-inss-hub`; peça em `peticao-previdenciaria`; precedentes em `precedentes-previdenciarios`.

## MCPs da casa

Consulta obrigatória aos MCPs. Toda análise, peça ou orientação feita com esta skill parte de pesquisa prévia nos MCPs, antes da redação. O `normas` dá o dispositivo e o `norma_inss` do `iurisprudencia` dá a IN 128/2022; o `superiores` dá o tema e a decisão do STF e do STJ; o `iurisprudencia` e o `trf3` dão os acórdãos da TNU, do CRPS, do TRF3 e das Turmas Recursais de SP e MS sobre a mesma questão; o `acervo` dá o que o escritório já sustentou. As decisões localizadas servem de controle da tese. A resposta informa se elas confirmam ou contrariam o caminho adotado, e a divergência é enfrentada antes do protocolo. Norma, súmula, tema, enunciado ou acórdão não localizado no MCP nem lido na fonte oficial leva [NÃO CONFIRMADO] e fica fora da peça. A ordem de consulta, a cobertura de cada base e os catálogos (`base-precedentes-catalogo-vinculantes` e catálogo complementar da `auditoria-citacoes`) estão em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs". O reaproveitamento automático de texto do acervo de um cliente em peça de outro é vedado. A entrega no chat segue `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.
