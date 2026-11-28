---
name: ponte-workflow-cumprimento-sentenca
description: "Workflow pró-segurado de cumprimento de sentença previdenciária, costurando elaboração de cálculos, expedição de RPV ou precatório, IR sobre atrasados, destaque de honorários e impugnação ao cumprimento deficiente do INSS. Use SEMPRE que mencionar workflow cumprimento, pipeline cumprimento, execução previdenciária, RPV precatório, cálculo de atrasados, planilha contadoria, IR atrasados, RRA, deságio JEF, dialeticidade, impugnação cumprimento INSS, descumprimento Tema 1.070, Cecalc Fábrica de Cálculos, destaque honorários, base sucumbencial. Cruza com execucao-cumprimento-previdenciario, impugnacao-cumprimento-concomitantes, peticao-previdenciaria. NÃO use para fase de conhecimento ou recurso de mérito."
---

# Workflow Cumprimento de Sentença

## 1. Quando acionar

Sempre que houver sentença ou acórdão transitado em julgado favorável ao segurado e necessidade de implementação. Inclui RPV, precatório, cumprimento de revisão pelo Tema 1.070/STJ, cumprimento de acordo homologado, impugnação ao cumprimento promovido pelo INSS e execução invertida.

## 2. Pipeline executável

### Passo 1. Triagem do título executivo

Identificar o título. Sentença, acórdão, acordo homologado. Verificar trânsito em julgado e o exato comando do dispositivo.

Acionar `coisa-julgada-previdenciaria` para mapear os limites objetivos e subjetivos da coisa julgada.

Quando houver coisa julgada progressiva (parcela transitada e parcela pendente), acionar `base-cpc-coisa-julgada-progressiva`.

Quando o título remeter o termo inicial dos efeitos financeiros ao cumprimento de sentença por causa do Tema 1124/STJ, despachar o agente `conferente-tema-1124` antes do cálculo. No TRF3, o que o título afirmou sobre a prova decide a execução, e a tese se aplica sem esperar o trânsito no STJ. O PPP apresentado ao INSS com defeito e sem carta de exigência sustenta a DER também nessa fase.

### Passo 2. Cotejo com o CNIS

Acionar `base-cnis-acerto-indicadores` para conferir o CNIS atualizado contra a planilha do INSS. Identificar vínculos não computados, salários de contribuição divergentes, indicadores PEXT que ainda bloqueiem implementação.

Quando o cumprimento for de revisão pelo Tema 1.070/STJ, acionar `impugnacao-cumprimento-concomitantes` desde já para identificar padrões de descumprimento e contribuições não somadas.

### Passo 3. Cálculo dos atrasados

Acionar `base-juros-correcao-monetaria` para definição dos índices aplicáveis. Benefício previdenciário corrige pelo INPC (Lei 8.213, art. 41-A; Tema 905/STJ) até 11/2021, SELIC de 12/2021 a 08/2025 (EC 113/2021) e o regime de 09/2025 descrito naquela skill. O IPCA-E vale para o BPC.

Acionar `base-cumprimento-sentenca-rpv-precatorio` para regime de pagamento.

Quando houver concomitância de atividades, acionar `base-revisao-atividades-concomitantes-tema1070` para garantir soma correta.

### Passo 4. Tributação

Acionar `tributacao-beneficios-previdenciarios` para IR sobre atrasados (RRA, art. 12-A da Lei 7.713/88, Tema 368/STF). Considerar isenção por doença grave (Súmula 627/STJ; Tema 1373/STF, conferir a situação em `tributacao-beneficios-previdenciarios`). Verificar tabela vigente na Lei 15.270/2025.

### Passo 5. Honorários

Acionar `honorarios-contrato-previdenciario` para cálculo da base sucumbencial (Tema 1050/STJ, Súmula 111/STJ) e destaque em RPV ou precatório (art. 22 §4º EAOAB).

Acionar `base-cpc-honorarios-sucumbencia-previdenciaria` para fundamentação adicional.

### Passo 6. Estratégia de renúncia

Quando a execução no JEF passar de 60 salários mínimos, o pagamento é por precatório, salvo renúncia ao excedente para receber o saldo por RPV (Lei 10.259, art. 17, §4º). Essa renúncia é distinta da renúncia ao valor da causa do Tema 1030/STJ. Comparar o valor renunciado com o tempo do precatório; análise em `execucao-cumprimento-previdenciario`.

### Passo 7. Recursos do INSS

Quando o INSS recorrer parcialmente, acionar `execucao-cumprimento-previdenciario` para checklist de dialeticidade (art. 1.010 III CPC, art. 932 III CPC). Recurso dissociado não merece conhecimento.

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

Benefício administrativo mais vantajoso concedido no curso da ação, inclusive quando o judicial veio por reafirmação da DER: o segurado opta pelo administrativo e executa os atrasados do judicial até a implantação dele (Tema 1018/STJ). A TNU segue a mesma corrente (PUIL 5078746-52.2018.4.04.7100, j. 22/10/2021); julgado do STJ sobre a reafirmação da DER: Não localizado em fonte oficial.

INSS apresenta cálculo deficiente como regra. Cotejo independente é obrigatório.

Cecalc tem tendência a importar cálculo do INSS sem cotejo. Impugnar com `impugnacao-cumprimento-concomitantes`.

Renúncia ao excedente na execução do JEF (Lei 10.259, art. 17, §4º) apenas se avalia quando o crédito passa de 60 salários mínimos.

IR retido na fonte sobre atrasados deve respeitar RRA. Excesso é repetível.

Honorários sucumbenciais incidem sobre o proveito econômico, observada a Súmula 111/STJ. Destaque em RPV ou precatório é direito do advogado.

Dialeticidade. Recurso do INSS sem impugnar fundamentos específicos é dissociado e não deve ser conhecido.

## 5. Postura

Pró-segurado e pró-advogado integral. Maximizar o valor recebido pelo segurado, garantir destaque dos honorários, refutar deduções indevidas pelo INSS e usar a impugnação como ferramenta ofensiva sempre que o cumprimento for deficiente.

## Hub de portarias administrativas

As Portarias DPMF, DIRBEN e INSS que regem procedimento, cálculo e recurso estão em `base-portarias-dpmf-inss-hub`.

## MCPs da casa

Consulta obrigatória aos MCPs. Toda análise, peça ou orientação feita com esta skill parte de pesquisa prévia nos MCPs, antes da redação. O `normas` dá o dispositivo e o `norma_inss` do `iurisprudencia` dá a IN 128/2022; o `superiores` dá o tema e a decisão do STF e do STJ; o `iurisprudencia` e o `trf3` dão os acórdãos da TNU, do CRPS, do TRF3 e das Turmas Recursais de SP e MS sobre a mesma questão; o `acervo` dá o que o escritório já sustentou. As decisões localizadas servem de controle da tese. A resposta informa se elas confirmam ou contrariam o caminho adotado, e a divergência é enfrentada antes do protocolo. Norma, súmula, tema, enunciado ou acórdão não localizado no MCP nem lido na fonte oficial leva [NÃO CONFIRMADO] e fica fora da peça. A ordem de consulta, a cobertura de cada base e os catálogos (`base-precedentes-catalogo-vinculantes` e catálogo complementar da `auditoria-citacoes`) estão em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs". O reaproveitamento automático de texto do acervo de um cliente em peça de outro é vedado. A entrega no chat segue `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## Cadeia de cada pedido

Toda peça produzida com esta skill passa, antes da entrega, pela conferência individual de cada pedido, ligando pedido, fatos, provas por ID, cálculo ou critério e conclusão jurídica, com correção pontual e sem reescrever a peça. Protocolo em `base-revisao-peticao-aprofundada/references/CADEIA-DO-PEDIDO.md` e Fase 2-A da `peticao-previdenciaria`.
