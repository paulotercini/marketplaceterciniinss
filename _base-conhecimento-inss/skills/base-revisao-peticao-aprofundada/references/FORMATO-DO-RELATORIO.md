# Formato do relatório de revisão e modelo de achado

Detalhe da skill `base-revisao-peticao-aprofundada`, lido quando o SKILL.md remeter a este arquivo.

## FORMATO DO RELATÓRIO

Estrutura padrão entregue após apresentação do .docx.

**Título.** "RELATÓRIO DE REVISÃO AUTOMÁTICA DA PETIÇÃO - V2 APROFUNDADA"

**Cabeçalho.** Tipo de peça, rito, data, link computer:// do arquivo.

**Resumo executivo.** Duas a três frases indicando o resultado geral, com contagem de achados por severidade. Se houver BLOQUEANTES, destacar no topo com selo "PEÇA NÃO DEVE SER PROTOCOLADA".

**Painel de leitura.** Linha única com páginas e densidade antes e depois e o que saiu. Exemplo, "Petição inicial. Páginas 9 para 6. Densidade 6,8 para 3,9. Saíram três documentos convergentes e a seção de carência."

**Cadeia dos pedidos (Onda 176).** Bloco CADEIA DOS PEDIDOS, uma linha por pedido com o veredito e a localização, seguido de O QUE ESCLARECER, CONECTAR OU REORGANIZAR, pedido a pedido, conforme `references/CADEIA-DO-PEDIDO.md`. Vício já reportado no bloco não se repete nas camadas.

**Achados por camada.** Ordem (Formal → Normativa → Fática → Argumentativa → Integridade Probatória → Leitura do julgador). Dentro de cada camada, ordenados por severidade decrescente (Bloqueante → Crítico → Importante → Menor).

**Teto do relatório e consolidação (Onda 133).** O relatório consolidado tem DUAS PÁGINAS. BLOQUEANTE e CRÍTICO entram sempre, na frente. IMPORTANTE e MENOR entram até o teto, e o excedente vira uma linha de contagem por camada. Os pareceres dos agentes despachados, juristas, processualistas, decisores, analista do CNIS, red-team e black-team, NÃO se empilham no relatório. Cada parecer vai gravado na subpasta Claude do cliente, com uma página cada, e NÃO vai ao chat, salvo pedido expresso do titular. O consolidado recebe só os achados deles que mudam o resultado, DEDUPLICADOS e com a linha de origem (agente e item) para rastreio, porque dois agentes apontando o mesmo vício por lentes diferentes é um achado, não dois. A regra de subida continua a mesma, PRECLUSÃO IMINENTE, BLOQUEANTE e CRÍTICO sobem sempre. O relatório que empilha pareceres é o que o titular apontou como "muitas folhas que cansam o leitor", e o objetivo dele é que o titular leia o consolidado em cinco minutos e só abra o parecer gravado se quiser a origem de um achado.

**Resolver, não delegar de volta.** Achado do tipo "conferir X em fonte primária" só entra se a conferência foi TENTADA e falhou por bloqueio de acesso, e nesse caso diz qual fonte, qual via e qual o bloqueio. Achado que apenas recomenda ao titular fazer a conferência não é achado, é trabalho empurrado, e o titular pediu duas vezes que isso parasse. Regra 10 do protocolo.

**Modelo de achado individual.**

```
[BLOQUEANTE] Camada 2 - Conformidade Normativa
Citação fabricada. Tema 1.124/STJ atribuído a precedente sobre "prévio requerimento administrativo em aposentadoria especial". Verificação no repositório base-legislacao-fontes-primarias e em fonte primária mostra que o Tema 1124/STJ trata de outro tema. A citação não pode ser mantida.
Localização. Seção "DO DIREITO", terceiro parágrafo, página 4.
Correção sugerida. Verificar o tema correto que sustenta a tese pretendida ou suspender a citação.

[CRÍTICO] Camada 1 - Conformidade Formal
Competência territorial incorreta. A petição é dirigida à Subseção Judiciária de Catanduva, mas a qualificação do autor indica domicílio em Ribeirão Preto, que pertence à Subseção de Ribeirão Preto.
Localização. Endereçamento, página 1.
Correção sugerida. Redirecionar a peça à Subseção Judiciária de Ribeirão Preto.

[IMPORTANTE] Camada 5 - Integridade Probatória
Documento relevante não referenciado por ID. O CNIS (ID 13476890) confirma o vínculo em 03/2018 que sustenta a tese, mas a petição apenas menciona "conforme CNIS em anexo" sem ID.
Localização. Seção "DOS FATOS", quinto parágrafo.
Correção sugerida. Substituir por "conforme CNIS (ID 13476890)".

[MENOR] Camada 4 - Qualidade Argumentativa
Excesso de destaques. A página 6 contém 7 trechos em negrito fora de títulos e citações. Faixa ideal entre 2 e 3 negritos por página.
Localização. Página 6.
Correção sugerida. Manter negrito apenas em fatos-chave e elementos de prova.
```

**Quando não houver achados.** "Nenhum achado identificado. A petição está em conformidade com os padrões do escritório, com a legislação verificada no repositório base-legislacao-fontes-primarias, com os precedentes vigentes e com a coerência fático-probatória dos documentos disponíveis."
