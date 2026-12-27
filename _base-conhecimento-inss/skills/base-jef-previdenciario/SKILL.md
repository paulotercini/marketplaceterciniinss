---
name: base-jef-previdenciario
description: "Juizado Especial Federal previdenciário, Lei 10.259/2001, competência pelo valor da causa, teto de 60 salários-mínimos, dispensa de reexame necessário, prova técnica simplificada. Use SEMPRE que mencionar JEF, Juizado Especial Federal, Lei 10.259, competência JEF, valor da causa JEF, 60 salários-mínimos JEF, renúncia excedente, prova técnica simplificada, Enunciado FONAJEF, competência absoluta JEF, Tema 1030 STJ, art. 3º Lei 10.259, art. 17 §4º Lei 10.259, teto JEF, art. 12 Lei 10.259, petição inicial JEF, citação JEF, contestação JEF, rito sumaríssimo previdenciário, competência delegada JEF, economicidade JEF, simplicidade JEF, oralidade JEF, informalidade, TRF3."
---

# Juizado Especial Federal Previdenciário

## Escopo

Skill pró-segurado que orienta a atuação processual no JEF, competência pelo valor da causa (até 60 salários-mínimos), renúncia ao excedente, dispensa de reexame necessário, princípios (oralidade, simplicidade, informalidade, economia processual e celeridade) e prova técnica simplificada. Fonte operacional do escritório para demandas previdenciárias de médio valor.

## Marco normativo central

CF/88, art. 98, §1º. Autorização para criação dos Juizados Especiais Federais.

Lei 10.259/2001. Estatui os Juizados Especiais Federais Cíveis e Criminais.

Lei 9.099/1995. Aplicação subsidiária.

Regimentos dos Juizados Especiais Federais (RI-JEF) de cada Região Federal.

TRF3, jurisprudência consolidada da Terceira Região, em especial pela 7ª, 8ª, 9ª e 10ª Turmas.

## Regras de competência

Art. 3º, Lei 10.259/2001. Competência absoluta do JEF para causas de valor até 60 salários-mínimos no momento da distribuição.

Art. 3º, §3º, Lei 10.259/2001. Competência absoluta, no foro onde há JEF instalado.

Art. 17, §4º, Lei 10.259/2001. Execução no próprio JEF, RPV até o teto.

Art. 109, §3º, CF/88, combinado com Súmulas. Competência delegada à Justiça Estadual onde não houver JEF.

Tema 1030 STJ. Renúncia ao excedente valor da causa.

Art. 3º, §2º, Lei 10.259/2001. Prestações vincendas entram na alçada pela soma de doze parcelas, e a renúncia do Tema 1030 STJ pode alcançá-las (auditoria 03/10/2026, retirado o Tema 1086/STJ, que trata de licença-prêmio de servidor).

## Princípios processuais

Oralidade. Audiência como momento central.

Simplicidade. Peças enxutas, foco na tese e nos documentos.

Informalidade. Rigidez formal mitigada.

Economia processual. Menor número de atos.

Celeridade. Duração razoável.

Gratuidade da primeira instância.

## Espaço pró-segurado

Primeiro, o JEF é o rito mais célere e econômico para segurados. Demandas de até 60 salários-mínimos devem, em regra, ser propostas no JEF.

Segundo, renúncia ao excedente é estratégia para enquadramento no rito, quando vantajoso.

Terceiro, dispensa de reexame necessário. Decisão de 1º grau contra o INSS produz efeitos imediatos, exceto se houver recurso.

Quarto, tutela de urgência é amplamente admitida.

Quinto, prova técnica simplificada (perícia médica, social, contábil) é ágil.

Sexto, execução da RPV no mesmo juízo, com prazo de 60 dias para pagamento após requisição.

## Estratégia processual

Primeiro, análise do valor da causa e estimativa dos atrasados.

Segundo, se couber no teto, JEF. Se ultrapassar, avaliar renúncia ao excedente.

Terceiro, petição inicial enxuta, com foco nos fatos, na tese e nos documentos.

Quarto, sem requerimento de tutela de urgência (política em `peticao-previdenciaria`).

Quinto, lista de documentos por ID.

Sexto, audiência una preparada (testemunhas e perícia).

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** `buscar_decisoes_cnj` traz o que o CNJ decidiu sobre a prática do juízo, como a exigência de procuração atualizada, sem tratar de mérito de benefício. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.

## Integração com outras skills

Ao redigir petição, acionar `peticao-previdenciaria`.
Ao manejar recursos no JEF, acionar `base-recursos-jef`.
Ao cumprir sentença, acionar `base-cumprimento-sentenca-rpv-precatorio`.
Em pedidos especiais, acionar `defesa-probatoria-especial`.
Em casos com tutela, acionar a política do escritório de tutela de urgência.

## Alertas

Primeiro, competência é absoluta. Erro de rito gera deslocamento.

Segundo, renúncia ao excedente é irretratável e vincula a execução.

Terceiro, o JEF não admite intervenção de terceiros, salvo assistência simples em regra restrita.

Quarto, FAZENDA pública recorre no JEF somente por recurso inominado, embargos de declaração, IUJEF e pedidos de uniformização.

Quinto, na fase de cumprimento de sentença do JEF, a decisão, inclusive interlocutória, é impugnada por recurso à Turma Recursal em dez dias, pelo art. 2º, I, parte final, e § 7º, da Resolução CJF 347/2015, na redação da Resolução CJF 1.010/2026, em vigor desde 18/12/2026. Detalhe em `base-recursos-jef`.

## Hub de portarias administrativas

Hub das Portarias DPMF/DIRBEN/INSS aplicáveis a este benefício. Acionar `base-portarias-dpmf-inss-hub` para identificar quais Portarias regem o procedimento administrativo, o cálculo, as ratificações e os recursos no caso concreto.

## Doutrina de apoio

Frederico Amado, processo previdenciário.

Hugo Goes, JEF.

Marco Aurélio Serau Junior, processo previdenciário.

Daniel Pulino, procedimento.

Jane Berwanger, processo previdenciário.

IBDP, advocacia previdenciária.

## O que NÃO está nesta skill

Rito ordinário em Vara Federal está em `base-rito-ordinario-trf`. Recursos no JEF estão em `base-recursos-jef`. CRPS está em `base-crps-panorama-geral`. Cumprimento de sentença está em `base-cumprimento-sentenca-rpv-precatorio`.

## Juízo de Catanduva (Onda 179)

O perfil do JEF de Catanduva, com as fórmulas de dispensa do relatório, de regularidade, de dispositivo e de fecho, está na skill `base-juizo-catanduva`, e o esqueleto completo da sentença em `base-juizo-catanduva/references/BLOCOS-ESPECIAL-PROCESSO.md`.

**Skills relacionadas.** `precedentes-previdenciarios`, `revisao-peticao`.

O entendimento do juízo é parâmetro. Prevalecem o TRF3, na Vara, e as Turmas Recursais, no JEF. A comparação por tema, com o CRPS e a via mais favorável, está em `base-juizo-catanduva/references/TRF3-RECURSAIS-CRPS.md`.

## Três pilares

Esta skill serve à demonstração do direito e fornece a norma, o requisito, a prova ou o precedente. Na peça, a `convencimento-juridico` escolhe qual fundamento abre, a `peticao-previdenciaria` conduz a redação e a `revisao-gramatical` confere a língua.
