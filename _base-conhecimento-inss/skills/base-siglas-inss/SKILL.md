---
name: base-siglas-inss
description: "Glossário das siglas e abreviações do INSS, da Previdência Social e do contencioso previdenciário. Use SEMPRE que mencionar sigla ou abreviação do INSS, o que significa ou o que é uma sigla (CNIS, APS, CAT, DER, DIB, DCB, DIP, DAT, DDB, DIC, DID, DII, DN, DO, DRB, FAP, GEX, GFIP, GPS, HISCRE, INFBEN, JRPS, MR, NTEP, NB, NIT, PAB, PBC, PLENUS, SISBEN, RMI, RPV, SABI, SMR, CRPS, CTC, CONBAS, CONCAL, CONPRI, RPPS, RAC, RAT, SAT e outras), glossário INSS, dicionário previdenciário. Acionar AUTOMATICAMENTE para identificar sigla em documento do INSS, decisão, laudo pericial, CNIS, carta de concessão, comunicação de decisão ou despacho. NÃO use para conceito doutrinário sem ligação com sigla."
---

# Glossário Consolidado de Siglas do INSS, da Previdência Social e do Contencioso Previdenciário

## ATENÇÃO PRELIMINAR

Esta skill é o glossário operacional consolidado de siglas, acrônimos e abreviações usadas pelo INSS, pela Previdência Social, pelo CRPS, pelos tribunais e nas peças do contencioso previdenciário.

Fonte primária. Glossário do escritório Paulo Roberto Tercini Filho, consolidado a partir das normas vigentes (Lei 8.213/91, Decreto 3.048/99, IN 128/2022, Portarias DPMF/DIRBEN/INSS), Manual JEF TRF3, Manual TNU 10ª edição, jurisprudência catalogada e prática forense.

Objetivo. Permitir leitura técnica imediata de qualquer documento do INSS pelo advogado e tradução adequada ao cliente.

Postura pró-segurado exclusiva.

## 1 BLOCO A - CADASTROS E IDENTIFICAÇÃO

Localizar a sigla com busca no arquivo, sem leitura integral.

| Bloco | Conteúdo |
|---|---|
| A a C | cadastros e identificação, datas e marcos processuais, cálculo e salários |
| D a F | órgãos, conselhos e autoridades, benefícios e espécies, documentos e consultas |
| G a I | sistemas e plataformas, regimes e conceitos, FAP e nexo acidentário |
| J a L | contribuições e guias, indicadores do CNIS, execução e pagamento |
| M a O | processuais, reabilitação e deficiência, assistência social |
| P e Q | siglas recursais, tributação | Detalhe em `references/GLOSSARIO.md`.

## 18 USO ESTRATÉGICO

### Identificação rápida em decisão administrativa

Ao receber qualquer decisão do INSS (carta de concessão, indeferimento, comunicado), confrontar com este glossário para identificar siglas e seu significado técnico. Não pressupor entendimento prévio. Conferir.

### Tradução para o cliente

Cliente leigo. Usar nome por extenso da sigla + breve explicação. Exemplo. "Sua DIB (Data de Início do Benefício) foi fixada em 01/03/2024, o que significa que seu auxílio começa a contar dessa data, mesmo que o pagamento só ocorra a partir da DIP (Data do Início do Pagamento)."

### Identificação de armadilhas

Algumas siglas se confundem. Ex. DAT (Data de Afastamento) e DCB (Data de Cessação do Benefício) NÃO são sinônimas. Ex. DER (Data de Entrada do Requerimento) e DIB (Data de Início do Benefício) podem coincidir mas não obrigatoriamente.

### Verificação em CNIS e INFBEN

Após cada nova petição, conferir se o INFBEN e CONCAL/CONBAS refletem corretamente DIB, DIP, DCB e RMI.

## 19 CRUZAMENTO COM OUTRAS SKILLS

Esta skill deve ser acionada AUTOMATICAMENTE quando.

- Leitura de documentos do INSS (HISCRE, INFBEN, CONCAL, CONBAS, CONPRI).
- Análise de CNIS para identificar indicadores.
- Redação de petição ou recurso onde aparecerem siglas técnicas.
- Tradução para o cliente.

Cruzar com.

- `base-cnis-acerto-indicadores`. Indicadores CNIS.
- `base-meu-inss-pat-gerid-fluxo`. Plataformas do INSS.
- `base-legislacao-fontes-primarias`. Marcos normativos das siglas.
- `peticao-previdenciaria`. Geração da peça.
- `base-jef-trf3-manual-2025`. JEF TRF3.
- `base-jef-previdenciario`. JEF.

## 20 ALERTA FINAL

Este glossário é VIVO. Novas siglas aparecem com a edição de Portarias e a evolução do PJe/eSocial. Atualizar trimestralmente.

Fonte principal. Glossário do escritório Paulo Roberto Tercini Filho.

Última revisão. 13/06/2026.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Três pilares

Esta skill serve à demonstração do direito e fornece a norma, o requisito, a prova ou o precedente. Na peça, a `convencimento-juridico` escolhe qual fundamento abre, a `peticao-previdenciaria` conduz a redação e a `revisao-gramatical` confere a língua.
