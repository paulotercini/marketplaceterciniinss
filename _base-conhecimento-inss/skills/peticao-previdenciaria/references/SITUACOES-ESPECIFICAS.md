# Situações específicas da peça

Lê-se apenas a seção que o caso exigir. A redação segue `ESTILO-MODELO.md`, que prevalece.

## Proteção obrigatória dos efeitos financeiros

Toda petição inicial de concessão ou revisão protege o termo inicial na DER, e o método do titular (Onda 174) define onde. Quando toda a prova integrou o processo administrativo, DOS FATOS afirma que os documentos em anexo foram apresentados ao INSS na DER e o item 3 dos REQUERIMENTOS fixa o termo inicial na DER. Quando há documento que não foi ao INSS, duas ou mais DERs, prova técnica judicial que confirma documento do processo administrativo ou omissão do INSS em emitir exigência, entra a seção adicional "DOS EFEITOS FINANCEIROS", sem acréscimo de data ou de fato no título (regra de títulos da Onda 162), entre a seção do benefício e os REQUERIMENTOS.

A proteção é obrigatória porque o Tema 1124/STJ condiciona o termo inicial dos efeitos financeiros ao momento em que a prova foi produzida. Sem fundamentação expressa, o juiz pode deslocar a DIB da DER para a citação, causando perda substancial de atrasados.

**Conteúdo obrigatório.**

1. Classificar expressamente cada documento essencial em uma das três categorias, identificando-o pelo emitente e pela data (na inicial o documento segue "em anexo").

   a) **Já apresentado ao INSS na DER** — documento que integrava o processo administrativo desde o requerimento. Enquadra o caso no cenário 2.1 do Tema 1124 (DIB na DER)

   b) **Complementar a prova já existente** — documento não essencial ou prova técnica judicial que apenas confirma, detalha ou reforça o conjunto probatório já suficiente na via administrativa. Enquadra o caso no item 2.1 do Tema 1124 e na exceção final do item 1.6, com DIB na DER. Os embargos de declaração de 09/09/2026 confirmaram que a perícia judicial que confirma o PPP apresentado ao INSS leva a DIB à DER quando o INSS não ofertou a complementação da prova, desde que a prova em juízo solucione a controvérsia sobre o fato. No TRF3, a perícia que decide a especialidade sem documento do processo administrativo que já indicasse o agente tende a levar à citação, e por isso a peça aponta esse documento

   c) **Surgido depois do ajuizamento ou impossível de obter antes** — documento que só pôde existir em juízo. Enquadra o caso no item 2.3, com DIB na citação, e exige a demonstração da impossibilidade material. O documento que já existia e não foi levado ao INSS, como um novo PPP, NÃO entra nesta categoria, porque os embargos de 09/09/2026 determinam a extinção sem mérito nesse caso, e o caminho é o novo requerimento antes da ação

2. Fundamentar expressamente que a DIB deve ser fixada na DER (ou na data do preenchimento dos requisitos, se posterior à DER), invocando o cenário aplicável do Tema 1124/STJ, e pedir que a DIB e os efeitos financeiros coincidam, porque parte do TRF3 fixa a DIB na DER e os atrasados desde a citação

3. Se o INSS não emitiu carta de exigência nem ofereceu justificação administrativa quando deveria, fundamentar a omissão do dever legal (art. 88 da Lei 8.213/1991 e arts. 176 e 176-E do Decreto 3.048/99, conferidos no MCP `normas`) e enquadrar no item 2.2 do Tema 1124, citando o esclarecimento dos embargos de declaração de 09/09/2026, que vedou o indeferimento automático, por servidor ou por ferramenta automatizada, de requerimento apto sem essa oportunidade. O item 2.2 é faculdade do juiz ("poderá"), e por isso a omissão vem provada com o ID do processo administrativo, e não só afirmada

4. Se houver duas ou mais DERs, demonstrar a continuidade do conjunto probatório entre elas, indicando que os documentos da DER posterior "apenas confirmaram" o acervo já existente, para preservar os efeitos financeiros desde a DER mais antiga

**Posição na petição.** Como seção adicional, depois da seção do benefício (por exemplo, "3. DA APOSENTADORIA ESPECIAL") e de eventual DA REAFIRMAÇÃO DA DER, sempre a última antes dos REQUERIMENTOS.

**Conferência obrigatória (Onda 178).** Antes da entrega, a seção DOS EFEITOS FINANCEIROS e o pedido de termo inicial passam pelo agente `conferente-tema-1124`, que confronta o pedido com a tese, com os 17 acórdãos do STJ e com a tendência do órgão que vai julgar. Quando toda a prova integrou o processo administrativo e não há a seção adicional, a conferência recai sobre DOS FATOS e sobre o item do termo inicial nos REQUERIMENTOS.

**Exceções.** Não incluir esta seção em embargos de declaração, agravos internos, recursos ao CRPS (salvo quando o mérito recursal envolver efeitos financeiros) ou mandados de segurança.

## Gratuidade de justiça

O pedido de gratuidade de justiça não deve ser genérico. A hipossuficiência é evidenciada com dados concretos e documentos vinculados.

**Técnica obrigatória.** Quando renda e despesas do segurado estiverem disponíveis, a seção de gratuidade contém tabela de receitas e despesas com três colunas: "Receita/Despesa", "Valor" e "Documento (ID)". Lista o rendimento mensal total, as despesas fixas comprovadas (aluguel, plano de saúde, alimentação, medicamentos, contas básicas) e a renda livre resultante. Cada linha referencia o documento comprobatório por ID no PJe.

**Posição.** No método do titular, a gratuidade é o item 2 dos REQUERIMENTOS, pelos arts. 98 e 99 do CPC, nunca pelo art. 4º da Lei 1.060/50, revogado pelo art. 1.072, III, do CPC. A tabela entra como seção adicional só quando houver dado concreto e risco real de impugnação, e na réplica quando o INSS impugnar a gratuidade.

**Quando não usar a tabela.** Se os dados não estiverem disponíveis, usar formulação direta com referência à autodeclaração e ao art. 99 §3º do CPC, sem tabela. A tabela só agrega valor quando os dados são concretos e documentados.

## Petições Envolvendo Pendências do CNIS

Quando a petição envolver indeferimento ou não cômputo de período por pendência no CNIS, seguir o protocolo adicional obrigatório.

**Passo 1.** Consultar a skill `base-cnis-acerto-indicadores` para identificar a sigla, descrição e impacto do indicador que motivou a restrição.

**Passo 2.** Identificar os argumentos de impugnação específicos do indicador. Os indicadores mais contestáveis são PDIV-DADOS-GFIP (algoritmo Levenshtein), PEXT (extemporaneidade), PDT-NASC-FIL-INV (trabalho infantil), PVIN-MAND-ELETIVO-TOTAL, PVIN-TRAB-INTERM, indicadores de reclamatória trabalhista e indicadores de empresa encerrada (PADM-EMPR, PRES-EMPR, PREM-EMPR).

**Passo 3.** Na subseção do período controvertido, incluir subseção específica denominada "DO INDICADOR [SIGLA] NO CNIS" ou "DO ACERTO DO VÍNCULO NO CNIS", com os seguintes elementos.

1. Identificação precisa do indicador (sigla e descrição oficial da Portaria DIRBEN/INSS 990/2022, alterada pela 1.316/2025)
2. Demonstração de que o indicador opera como presunção relativa (juris tantum), ilidível por prova
3. Confronto entre o indicador e o documento que o afasta
4. O dispositivo que decide, conferido no MCP `normas`, um por conclusão
5. Quando a omissão for do empregador, a frase que afasta a punição do segurado por ela

**Passo 4.** Na seção "DOS EFEITOS FINANCEIROS", classificar os documentos que suprem o indicador nas categorias do Tema 1124/STJ, demonstrando que a prova já existia na DER.

## Técnica de Demonstração de Urgência

Quando a petição contiver pedido de urgência (liminar em MS ou tutela de urgência quando expressamente solicitada), NUNCA utilizar formatação gritante ("URGENTE" em letras garrafais, cores, sublinhados) para sinalizar urgência. Nos sistemas eletrônicos, isso não acelera o trâmite e pode gerar efeito negativo na credibilidade da peça.

Em vez de dizer que é urgente, demonstrar a urgência. A técnica exige três elementos.

1. **Prejuízo real, mensurável e imediato.** Quantificar o dano concreto (meses sem renda, valor das despesas médicas não custeadas, risco clínico documentado), sempre com referência a documento comprobatório por ID.

2. **Primeira página para gerar impacto.** Usar o espaço da primeira página (o início de DOS FATOS, ou o quadro-resumo quando o titular o pedir) para trazer os elementos fáticos principais e resumir o objeto urgente da petição. O julgador deve compreender a urgência antes de virar a página.

3. **Peso das consequências nos ombros do julgador.** Demonstrar que a demora gera consequência irreversível. Não é "o autor precisa do benefício com urgência". É "sem a concessão, o autor ficará sem acesso ao tratamento quimioterápico iniciado em [data], conforme relatório médico ID [xxx], com risco de progressão tumoral documentado no parecer ID [yyy]".

## Estrutura de Réplica Previdenciária

Quando a peça solicitada for réplica (art. 350 do CPC), seguir a estrutura abaixo em vez do formato tradicional de "contestação da contestação". No esqueleto do método, as seções 1 e 2 abaixo formam "1. DA CONTESTAÇÃO" e "2. DAS RAZÕES PARA REJEITAR A DEFESA", e o pedido de prova entra nos REQUERIMENTOS.

**Seção 1 — Delimitação dos pontos controvertidos e incontroversos.** Quando houver três fatos ou mais a separar, tabela de três colunas no padrão Visual Law preto/branco. Coluna 1, "Fato alegado na inicial". Coluna 2, "Impugnação pelo INSS". Coluna 3, "Situação processual" com rótulo `[INCONTROVERSO]` ou `[CONTROVERTIDO]`. Cada fato relevante da inicial é classificado com base na contestação. Fatos não impugnados especificamente presumem-se verdadeiros (art. 341 CPC). Essa tabela coloca o autor no controle da narrativa e orienta a leitura do juiz.

**Seção 2 — Réplica apenas aos pontos controvertidos.** Trabalhar exclusivamente sobre os pontos classificados como controvertidos. Cada ponto recebe subseção própria, com o argumento da contestação e a prova que o afasta.

**Seção 3 — Reconsideração do pedido de tutela (quando aplicável).** Se houve tutela de urgência na inicial que foi indeferida, a réplica pode ser o momento de pedir reconsideração com nova roupagem de evidência.

**Seção 4 — Pedidos de prova relevantes.** Reiterar apenas os pedidos de prova ainda relevantes à luz da contestação, de maneira específica e direcionada. Aplicar a técnica da skill `especificacao-provas`.

A regra central é que a réplica NÃO responde a cada linha da contestação. Falar demais sobre a contestação incha a peça, dá luz ao que tem menos impacto e pode até fortalecer a narrativa contrária. A réplica eficaz entrega foco ao juiz sobre o que é necessário, o que já está resolvido e o que ainda está pendente.

## Memorial Previdenciário (Framework EVO Adaptado)

Quando a peça for memorial (sustentação oral no CRPS, turma recursal, câmara do TRF3), aplicar o framework EVO (Essencial, Visual, Organizado) adaptado ao previdenciário.

**Extensão de referência.** Duas páginas, de preferência (Onda 181). O memorial curto é o que o julgador lê. O desembargador ou conselheiro só lê o memorial quando percebe, à primeira vista, que ele reduz o custo cognitivo. Memorial com cara e volume de petição elimina suas chances antes da primeira linha.

**Estrutura obrigatória.** Uma página ideal, duas máximo.

1. Questão central do recurso. Uma frase com o benefício, o segurado e o ponto de divergência
2. Fundamentos para reforma. O tema repetitivo ou precedente vinculante aplicável, com tese transcrita
3. Provas e resultados. Referência aos IDs dos documentos-chave e o que cada um demonstra
4. Um precedente visual de impacto (printscreen do precedente-chave com destaque, na lateral ou no corpo, usando técnica da skill `printscreen-impacto`)
5. Pedido final. Um parágrafo com o pedido e valor, quando aplicável

O memorial NÃO repete os argumentos da petição ou do recurso. Contém apenas o essencial que pode influenciar o voto.

## Confronto de Depoimentos em Audiência

Quando a peça (alegações finais, memoriais pós-audiência, recurso inominado) envolver análise de depoimentos colhidos em audiência, aplicar o protocolo abaixo em vez de transcrições longas ou simples referência às minutagens.

**O que NÃO funciona.** Transcrições integrais ou longas dos depoimentos. Simplesmente apontar minutagens sem confronto. Formato de texto corrido descrevendo o que cada testemunha disse. Esses formatos exigem que o julgador refaça mentalmente o trabalho de cruzamento, o que raramente acontece com a profundidade necessária.

**Técnica obrigatória.** Utilizar o Componente 4 (Tabela Comparativa) adaptado ao confronto testemunhal. A tabela cria contraste visual imediato e coloca a contradição em perspectiva sem exigir esforço interpretativo do julgador.

**Curadoria das contradições.** Um bom curador não aponta todas as contradições. Seleciona as principais, que geram maior impacto e fazem o julgador questionar todo o restante. Entre 2 e 4 contradições é o ideal. Acima de 5, o efeito se dilui.

**Parágrafo de fechamento.** Após a tabela, parágrafo único conectando as contradições à tese principal. O processo é uma disputa de narrativas. O julgador não analisa a tese isoladamente, mas a credibilidade dela frente à da parte contrária. As contradições demonstradas devem conduzir à conclusão de que a versão adversária é incoerente, fortalecendo a narrativa do segurado.
