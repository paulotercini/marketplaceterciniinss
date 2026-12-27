---
name: ponte-workflow-cumprimento-sentenca
description: "Workflow pró-segurado de cumprimento de sentença previdenciária, costurando elaboração de cálculos, expedição de RPV ou precatório, IR sobre atrasados, destaque de honorários e impugnação ao cumprimento deficiente do INSS. Use SEMPRE que mencionar workflow cumprimento, pipeline cumprimento, execução previdenciária, RPV precatório, cálculo de atrasados, planilha contadoria, IR atrasados, RRA, deságio JEF, dialeticidade, impugnação cumprimento INSS, descumprimento Tema 1.070, Cecalc Fábrica de Cálculos, destaque honorários, base sucumbencial. NÃO use para fase de conhecimento ou recurso de mérito."
---

# Workflow Cumprimento de Sentença

## 1. Quando acionar

Sempre que houver sentença ou acórdão transitado em julgado favorável ao segurado e necessidade de implementação. Inclui RPV, precatório, cumprimento de revisão pelo Tema 1.070/STJ, cumprimento de acordo homologado, impugnação ao cumprimento promovido pelo INSS e execução invertida.

## 2. Pipeline executável

### Passo 1. Triagem do título executivo

Identificar o título. Sentença, acórdão, acordo homologado. Verificar trânsito em julgado e o exato comando do dispositivo.

Acionar `coisa-julgada-previdenciaria` para mapear os limites objetivos e subjetivos da coisa julgada.

Quando houver coisa julgada progressiva (parcela transitada e parcela pendente), acionar `base-cpc-coisa-julgada-progressiva`.

Quando o título remeter o termo inicial dos efeitos financeiros ao cumprimento de sentença por causa do Tema 1124/STJ, despachar o agente `conferente-tema-1124` antes do cálculo (Onda 178). No TRF3, o que o título afirmou sobre a prova decide a execução, e a tese se aplica sem esperar o trânsito no STJ. O PPP apresentado ao INSS com defeito e sem carta de exigência sustenta a DER também nessa fase.

### Passo 2. Cotejo com o CNIS

Acionar `cnis-acerto-indicadores` para conferir o CNIS atualizado contra a planilha do INSS. Identificar vínculos não computados, salários de contribuição divergentes, indicadores PEXT que ainda bloqueiem implementação.

Quando o cumprimento for de revisão pelo Tema 1.070/STJ, acionar `impugnacao-cumprimento-concomitantes` desde já para identificar padrões de descumprimento e contribuições não somadas.

### Passo 3. Cálculo dos atrasados

Acionar `base-juros-correcao-monetaria` para definição dos índices aplicáveis. Considerar Tema 905/STJ, Lei 11.960/2009, IPCA-E, Selic conforme o período.

Acionar `base-cumprimento-sentenca-rpv-precatorio` para regime de pagamento.

Quando houver concomitância de atividades, acionar `base-revisao-atividades-concomitantes-tema1070` para garantir soma correta.

### Passo 4. Tributação

Acionar `tributacao-beneficios-previdenciarios` para IR sobre atrasados (RRA, art. 12-A da Lei 7.713/88, Tema 368/STF). Considerar isenção por doença grave (Súmula 627/STJ, Tema 1373/STF). Verificar tabela vigente na Lei 15.270/2025.

### Passo 5. Honorários

Acionar `honorarios-contrato-previdenciario` para cálculo da base sucumbencial (Tema 1050/STJ, Súmula 111/STJ) e destaque em RPV ou precatório (art. 22 §4º EAOAB).

Acionar `base-cpc-honorarios-sucumbencia-previdenciaria` para fundamentação adicional.

### Passo 6. Estratégia de renúncia

Quando o valor exceder a alçada do JEF, avaliar renúncia ao excedente para garantir RPV mais célere. Acionar `execucao-cumprimento-previdenciario` para análise da estratégia (Tema 1030/STJ, art. 17 §4º Lei 10.259).

### Passo 7. Recursos do INSS

Quando o INSS recorrer parcialmente, acionar `execucao-cumprimento-previdenciario` para checklist de dialeticidade (art. 1.010 III CPC, art. 932 III CPC). Recurso dissociado não merece conhecimento.

No JEF, a decisão do cumprimento desfavorável ao segurado, inclusive interlocutória, comporta recurso à Turma Recursal em dez dias desde 18/12/2026 (art. 2º, I, parte final, e § 7º, da Resolução CJF 347/2015, na redação da Resolução CJF 1.010/2026). Lançar o prazo no CRM na intimação e acionar `base-recursos-jef`.

### Passo 8. Impugnação ao cumprimento promovido pelo INSS

Quando o INSS apresentar planilha menor que o devido, acionar `impugnacao-cumprimento-concomitantes` para padrões de descumprimento. Verificar se Cecalc validou cálculo do INSS sem cotejo independente.

### Passo 9. Verificações obrigatórias

Devolução de valores via `base-devolucao-valores-irrepetibilidade-tema979-tema692` quando o INSS pleitear repetição.

Dano moral via `base-dano-moral-previdenciario` quando o atraso ou descumprimento gerar dano moral autônomo.

### Passo 10. Redação da peça e revisão

Acionar `peticao-previdenciaria` para a peça executiva ou impugnação. Acionar `revisao-peticao` para auditoria final.

## 3. Documentos essenciais

Sentença ou acórdão transitado. Carta de Concessão. CNIS atualizado. Planilha do INSS quando houver. HISCRE. Hispag. Comprovantes de pagamento parcial quando houver. Contrato de honorários para destaque.

## 4. Pontos críticos pró-segurado

Benefício administrativo mais vantajoso concedido no curso da ação, inclusive quando o judicial veio por reafirmação da DER: o segurado opta pelo administrativo e executa os atrasados do judicial até a implantação dele (Tema 1018/STJ; AgInt no REsp 2.269.424/RS, 1ª Turma, DJEN 25/11/2026 [NÃO CONFIRMADO]).

INSS apresenta cálculo deficiente como regra. Cotejo independente é obrigatório.

Cecalc tem tendência a importar cálculo do INSS sem cotejo. Impugnar com `impugnacao-cumprimento-concomitantes`.

Deságio de 5% no JEF (art. 17 §4º Lei 10.259) é renunciável quando valor cabe na RPV sem renúncia.

IR retido na fonte sobre atrasados deve respeitar RRA. Excesso é repetível.

Honorários sucumbenciais incidem sobre o proveito econômico, observada a Súmula 111/STJ. Destaque em RPV ou precatório é direito do advogado.

Dialeticidade. Recurso do INSS sem impugnar fundamentos específicos é dissociado e não deve ser conhecido.

## 5. Postura

Pró-segurado e pró-advogado integral. Maximizar o valor recebido pelo segurado, garantir destaque dos honorários, refutar deduções indevidas pelo INSS e usar a impugnação como ferramenta ofensiva sempre que o cumprimento for deficiente.

## Hub de portarias administrativas

Hub das Portarias DPMF/DIRBEN/INSS aplicáveis a este benefício. Acionar `base-portarias-dpmf-inss-hub` para identificar quais Portarias regem o procedimento administrativo, o cálculo, as ratificações e os recursos no caso concreto.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Cadeia de cada pedido (regra permanente, 12/10/2026)

Toda peça produzida com esta skill passa, antes da entrega, pela conferência individual de cada pedido, ligando pedido, fatos, provas por ID, cálculo ou critério e conclusão jurídica, com correção pontual e sem reescrever a peça. Protocolo em `base-revisao-peticao-aprofundada/references/CADEIA-DO-PEDIDO.md` e Fase 2-A da `peticao-previdenciaria`.

## Três pilares

Esta skill orienta ato a redigir. Antes da redação, o direito se demonstra no mapa da `peca-fato-controvertido` e o fundamento que abre se escolhe pela `convencimento-juridico`. Depois dela, a língua se confere pela `revisao-gramatical`. A ordem das fases está na `peticao-previdenciaria`.
