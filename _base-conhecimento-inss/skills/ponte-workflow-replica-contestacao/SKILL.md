---
name: ponte-workflow-replica-contestacao
description: "Workflow pró-segurado para responder à contestação do INSS, do diagnóstico à arquitetura da réplica, fixando o incontroverso, repelindo preliminares e desmontando o mérito defensivo ponto a ponto até a peça. Use SEMPRE que mencionar workflow réplica, pipeline réplica, arquitetura da réplica, responder contestação, impugnar contestação, réplica à contestação, preliminares do INSS, fatos incontroversos, impugnação específica, especificação de provas, próximo passo após contestação. Encadeia base-analise-contestacao-inss, os eixos do CPC e a redação da peça. NÃO use para decisão judicial (use ponte-workflow-recurso-sentenca) nem para mandado de segurança."
---

## NOTA DE COEXISTÊNCIA (unificação de linhas, Onda 67, 12/07/2026)

O plugin passou a conter duas famílias de skills sobre leitura de peças adversárias, vindas de linhas paralelas de trabalho unificadas na Onda 67. A família base-analise-contestacao-inss com ponte-workflow-replica-contestacao e ponte-workflow-recurso-sentenca, e a família base-auditoria-adversarial-contestacao-inss com base-auditoria-adversarial-decisao-judicial. Enquanto não houver racionalização definitiva pelo escritório, usar as duas de forma complementar e, em caso de conflito de orientação, prevalece a que tiver citação [CONFERIDO] em fonte primária. Não citar em peça nada que apenas uma delas afirme sem selo de conferência.


# Workflow Réplica à Contestação

**Redação da peça.** Toda peça redigida por esta skill segue o manual único `peticao-previdenciaria/references/ESTILO-MODELO.md`, que prevalece sobre qualquer regra de redação daqui. A peça é curta e trata apenas do que está em disputa. Cada ponto traz o fato e a prova que o decide, uma vez, e nenhum ID, data, artigo ou transcrição que não mude a decisão.

## 1. Quando acionar

Sempre que houver contestação do INSS a responder. Pressupõe o mapa de ataque já produzido pela `base-analise-contestacao-inss`. A réplica é devida quando o INSS arguiu preliminar, juntou documento ou alegou fato impeditivo, modificativo ou extintivo. Sem gatilho, avaliar se a réplica agrega.

## 2. Pipeline executável

### Passo 1. Importar o mapa de ataque

Trazer da `base-analise-contestacao-inss` os cinco blocos, preliminares, fatos incontroversos, mérito defensivo, impugnação à prova e provas a especificar.

### Passo 2. Fixar o incontroverso

Abrir a réplica fixando os fatos que a contestação não impugnou de forma específica, art. 341 do CPC, cada um por ID. Isso reduz a controvérsia e blinda o núcleo do direito. Acionar `base-peticao-previdenciaria-padrao-visual` para o quadro de fatos incontroversos.

### Passo 3. Repelir as preliminares

Rebater cada preliminar do INSS. Prévio requerimento e interesse de agir, acionar `tema-1124-instrucao-administrativa` e `base-efeito-translativo-tema-1124-defesa`. Prescrição e decadência, acionar `base-cpc-prescricao-decadencia-processual`. Coisa julgada e litispendência, acionar `coisa-julgada-previdenciaria`. Cerceamento e nulidade, acionar `base-cpc-nulidades-cerceamento`.

### Passo 4. Desmontar o mérito defensivo

Para cada tese de mérito do INSS, opor a prova por ID e o precedente que a contraria. Acionar a skill base-* do benefício, `base-cpc-onus-prova-art373` para o ônus e a distribuição dinâmica, e `precedentes-previdenciarios` para o contraponto vinculante.

### Passo 5. Documento novo e prova

Havendo documento novo juntado pelo INSS, exercer o contraditório no prazo, art. 437, §1º. Acionar `base-cpc-prova-documental-juntada`. Requerer a produção da prova necessária e não aceitar o julgamento antecipado quando houver prova a produzir.

### Passo 6. Especificação de provas

Encadear com a fase de especificação de provas, fixando os pontos controvertidos e a prova de cada um, sem a resposta genérica de nada a requerer. Acionar `especificacao-provas`.

### Passo 7. Precedentes conferidos

Para cada tese oposta, confirmar o precedente na fonte, na ordem STF, STJ, TNU, Enunciado do CRPS e Súmula da TRU3. Acionar `base-precedentes-catalogo-vinculantes`. Só entra citação [CONFERIDO].

### Passo 8. Arquitetura da peça

Montar a estrutura na ordem, fatos incontroversos, repulsa das preliminares, impugnação do mérito ponto a ponto, contraditório dos documentos novos, especificação de provas e pedido. Incluir o parágrafo de realidade quando for pessoa física, acionar `base-peticao-paragrafo-de-realidade`.

### Passo 9. Redação e revisão

Acionar `peticao-previdenciaria` para a peça e `base-peticao-previdenciaria-padrao-visual` para o padrão visual. Acionar `revisao-peticao` e `base-revisao-peticao-aprofundada` para a auditoria pós-redação.

## 3. Documentos essenciais

Contestação e seus anexos. Petição inicial e documentos por ID. CNIS atualizado. Documentos que provam os fatos afirmados na inicial.

## 4. Pontos críticos pró-segurado

Ônus da impugnação específica, art. 341. O que o INSS não negou de forma específica presume-se verdadeiro. Fixar isso primeiro.

Não reabrir o incontroverso. Réplica que rediscute o que já está a favor do segurado enfraquece a peça.

Especificar prova. Não responder de forma genérica na fase probatória, sob risco de preclusão e julgamento antecipado desfavorável.

Precedente só [CONFERIDO], com conferência na fonte.

## 4-A. Fontes integradas e conferentes (Onda 194)

Antes de redigir, leia as fontes na ordem da seção "Fontes integradas" da `contrarrazoes-recurso-previdenciario`: CRM, andamentos, petição inicial e decisão, Drive, WhatsApp, agenda, Modelos Ouro pelo acervo e MCPs. A peça segue a `peticao-previdenciaria`, a regra da prova e a `humanizador-tedson`, e passa pela `base-revisao-peticao-aprofundada` (`revisor-cadeia-do-pedido`, `red-team-peticao`, `julgador-opositor`, `juiz-catanduva` e `black-team` em alto risco). Na réplica, a contestação abre cada seção, refutada com o que o INSS já reconheceu no processo administrativo, e a preliminar vem antes do mérito. Quando a réplica vier junto com manifestação sobre laudo, a parte do laudo segue a `manifestacao-laudo-pericial`.

## 5. Postura

Pró-segurado integral. A réplica não reitera a inicial. Ela fixa o incontroverso, repele preliminar por preliminar, desmonta o mérito defensivo com prova por ID e precedente conferido, e prepara a instrução.

## Hub de portarias administrativas

Hub das Portarias DPMF/DIRBEN/INSS aplicáveis. Acionar `base-portarias-dpmf-inss-hub` quando o mérito defensivo envolver procedimento, cálculo ou ratificações regidos por portaria.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Cadeia de cada pedido (regra permanente, 12/10/2026)

Toda peça produzida com esta skill passa, antes da entrega, pela conferência individual de cada pedido, ligando pedido, fatos, provas por ID, cálculo ou critério e conclusão jurídica, com correção pontual e sem reescrever a peça. Protocolo em `base-revisao-peticao-aprofundada/references/CADEIA-DO-PEDIDO.md` e Fase 2-A da `peticao-previdenciaria`.

## Posição de cada instância (tabela do caso)

Em todo caso com período especial, entregue ao titular a tabela com a posição do INSS, do CRPS, de Catanduva, das Turmas Recursais, da TNU, STJ e STF e do TRF3 sobre cada período e agente. O roteiro e o programa que a monta a partir da matriz estão em `auditoria-ppp/references/TABELA-DO-CASO.md`. A tabela é interna e não entra na peça.

## Três pilares

Esta skill orienta ato a redigir. Antes da redação, o direito se demonstra no mapa da `peca-fato-controvertido` e o fundamento que abre se escolhe pela `convencimento-juridico`. Depois dela, a língua se confere pela `revisao-gramatical`. A ordem das fases está na `peticao-previdenciaria`.
