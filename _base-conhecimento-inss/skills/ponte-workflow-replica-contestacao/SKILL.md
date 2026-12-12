---
name: ponte-workflow-replica-contestacao
description: "Workflow pró-segurado para responder à contestação do INSS, do diagnóstico à arquitetura da réplica, fixando o incontroverso, repelindo preliminares e desmontando o mérito defensivo ponto a ponto até a peça. Use SEMPRE que mencionar workflow réplica, pipeline réplica, arquitetura da réplica, responder contestação, impugnar contestação, réplica à contestação, preliminares do INSS, fatos incontroversos, impugnação específica, especificação de provas, próximo passo após contestação. Encadeia base-analise-contestacao-inss, os eixos do CPC e a redação da peça. Cruza com base-analise-contestacao-inss, base-cpc-onus-prova-art373, base-cpc-prova-documental-juntada, base-cpc-nulidades-cerceamento, base-cpc-prescricao-decadencia-processual, tema-1124-instrucao-administrativa, coisa-julgada-previdenciaria, especificacao-provas, base-precedentes-catalogo-vinculantes, peticao-previdenciaria e revisao-peticao. NÃO use para decisão judicial (use ponte-workflow-recurso-sentenca) nem para mandado de segurança."
---

## NOTA DE COEXISTÊNCIA (unificação de linhas, Onda 67, 12/07/2026)

O plugin passou a conter duas famílias de skills sobre leitura de peças adversárias, vindas de linhas paralelas de trabalho unificadas na Onda 67. A família base-analise-contestacao-inss com ponte-workflow-replica-contestacao e ponte-workflow-recurso-sentenca, e a família base-auditoria-adversarial-contestacao-inss com base-auditoria-adversarial-decisao-judicial. Enquanto não houver racionalização definitiva pelo escritório, usar as duas de forma complementar e, em caso de conflito de orientação, prevalece a que tiver citação [CONFERIDO] em fonte primária. Não citar em peça nada que apenas uma delas afirme sem selo de conferência.


# Workflow Réplica à Contestação

**Regra primordial da prova (Onda 196, 11/12/2026).** Toda peça redigida por esta skill segue `peticao-previdenciaria/references/REGRA-PRIMORDIAL-PROVA.md`, que prevalece sobre as demais regras de redação. A peça se constrói sobre os documentos de prova do caso (laudo médico, laudo pericial, perfil profissiográfico previdenciário, LTCAT, CAT, carteira de trabalho, CNIS e processo administrativo), cada argumento nomeia documento, emitente, data, ID e dado, e ficam vedados o adjetivo no lugar da prova, o parágrafo de conceito que serviria a qualquer peça, a conclusão repetida e a conclusão sem prova, com teste de exclusão de cada parágrafo.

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

Pesquisa obrigatória (Onda 169). Nenhuma norma, súmula, tema, enunciado ou acórdão citado nesta skill entra em peça, parecer ou orientação sem passar antes pelo MCP próprio, e nenhum MCP autoriza sozinho a marca [CONFERIDO]. O achado nasce [NÃO CONFIRMADO] e só sobe a [CONFERIDO] depois de lido na fonte oficial, na forma de `pesquisa-jurisprudencia-chrome`.

Legislação. O dispositivo se transcreve do MCP `normas`, por `obter_artigo` no identificador da norma e no número do artigo (exemplo, `lei-8213-1991` e `57`), lendo o campo `texto` e a última ocorrência de cada parágrafo, e a redação de outra época se lê por `redacao_na_data`. A IN 128/2022 se confere também pelo `norma_inss` do MCP `iurisprudencia`, que versiona parágrafo a parágrafo e já traz alterações ausentes da base local, como as da IN PRES/INSS 212/2026. Norma ausente das duas bases exige a fonte oficial a cada uso.

Jurisprudência. Tema, súmula e enunciado se conferem primeiro no catálogo `base-precedentes-catalogo-vinculantes` e no catálogo complementar da `auditoria-citacoes`, com atenção ao homônimo de outra corte. Enunciado do CRPS se lê em `enunciados_pleno_inss_crps`, na redação vigente e nas anteriores. Acórdão da TNU se localiza em `buscar_acordaos_tnu`. Acórdão do TRF3 e das Turmas Recursais se localiza em `buscar_acordaos_trf3`, na base local, e em `buscar_acordaos_trf3_jef`, consulta ao vivo. Ação civil pública que o INSS cumpre se lê no `norma_inss`, Portaria Conjunta 94/2024.

Acervo do escritório. O que o escritório já sustentou se lê no MCP `acervo`, por `buscar_tese_acervo`, `obter_trecho_acervo` e `precedentes_do_acervo`, cujo campo `corte` evita o homônimo. Detalhe em `base-acervo-escritorio`.

**Vedação.** O acervo existe para o advogado LER o que já sustentou. Reaproveitamento automático de texto de um cliente em peça de outro é VEDADO. O trecho é ponto de partida para redação nova, conferida contra os autos e contra a legislação vigente na data. O trecho é anonimizado, e o arquivo de origem não é.

Protocolo completo, coberturas e limites medidos em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".

Entrega no chat (Onda 171). O achado chega ao titular pela corrente e pelo órgão, sem número de processo, relator ou data, em até três parágrafos e com no máximo três dados concretos. A lista completa, com a marcação de cada item, vai em planilha anexa e na peça, na forma de `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## Cadeia de cada pedido (regra permanente, 12/10/2026)

Toda peça produzida com esta skill passa, antes da entrega, pela conferência individual de cada pedido, ligando pedido, fatos, provas por ID, cálculo ou critério e conclusão jurídica, com correção pontual e sem reescrever a peça. Protocolo em `base-revisao-peticao-aprofundada/references/CADEIA-DO-PEDIDO.md` e Fase 2-A da `peticao-previdenciaria`.
