# Camada 2, skills acionadas na conformidade normativa

Detalhe da skill `base-revisao-peticao-aprofundada`, lido quando o SKILL.md remeter a este arquivo.

### Camada 2 - Conformidade Normativa

Verifica fundamentação jurídica. Aciona automaticamente as skills relevantes como hub de integração.

Skills acionadas conforme tipo de peça.

- `base-legislacao-fontes-primarias` - verificação literal de artigos contra repositório verificado.
- `precedentes-previdenciarios` - vigência e tese literal de temas/súmulas.
- `base-tnu-admissibilidade-manual` - para PUIL/PEDILEF.
- `pedilef-cotejo-analitico-tnu` - cotejo analítico em duas etapas.
- `base-puil-pedilef-vedacao-materia-processual` - filtro Súmula 43/TNU.
- `tema-1124-instrucao-administrativa` - prévio requerimento administrativo.
- `base-efeito-translativo-tema-1124-defesa` - aplicação de ofício.
- `decadencia-revisao-previdenciaria` - art. 103 Lei 8.213/91.
- `ms-competencia-autoridade-coatora` e `base-ms-competencia-autoridade-coatora-inss-crps` - MS.
- `base-ms-cabimento-direito-liquido-certo` - cabimento MS.
- `base-documentos-comprobatorios-in128` - matriz probatória.
- `auditoria-ppp` - aposentadoria especial com PPP.
- `admissibilidade-barreiras-crps` - recurso CRPS.
- `recursos-superiores-crps` - recurso especial CRPS.
- `incidentes-instrucao-crps` - embargos CRPS.
- `lei-13460-usuario-servico-publico` - lei do usuário do serviço público.
- `reafirmacao-der` - DER reafirmada Tema 995/STJ.
- `analise-documental-incapacidade` - B31/B91/B94 Portarias 13, 14, 15/2026.
- `base-portarias-dpmf-inss-hub` - taxonomia das Portarias 990-996/2022 corrigida pela Onda 32.
- `base-cpc-honorarios-sucumbencia-previdenciaria` - Súmula 111/STJ e Tema 1050/STJ.
- `base-juros-correcao-monetaria` - Tema 810/STF e Tema 905/STJ.
- `tributacao-beneficios-previdenciarios` - IR sobre atrasados.
- `especificacao-provas` - réplicas e fase probatória.

A skill aciona APENAS as verificações pertinentes ao tipo de peça e ao caso concreto. Petição inicial JEF não aciona admissibilidade CRPS. Recurso ao CRPS não aciona tutela de urgência. PUIL aciona OBRIGATORIAMENTE base-tnu-admissibilidade-manual.
