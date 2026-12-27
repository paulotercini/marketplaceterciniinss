---
name: base-legislacao-fontes-primarias
description: "Repositório verificado da legislação previdenciária em texto literal e regra de consulta aos MCPs da casa. Use SEMPRE ANTES de citar ou afirmar a redação de artigo, parágrafo ou regra processual, e antes de redigir petição, recurso, mandado de segurança ou auditoria. Cobre CF/88, EC 20/1998, EC 103/2019, Leis 8.213/91, 8.212/91, 8.742/93 (LOAS), 9.876/99, 10.666/2003, 13.135/2015, 13.146/2015, 13.460/2017, 13.846/2019, 14.768/2023, 15.176/2025, LC 142/2013, CPC, Leis 9.099/95, 10.259/2001, 12.016/2009 e 9.784/99, Decretos 3.048/99, 53.831/64, 83.080/79, 2.172/97, 6.214/2007 e 6.949/2009, IN 128/2022, Portarias DIRBEN/INSS 990 a 998, 1.309 e 1.318/2025, Portaria Interministerial 1/2014, Portaria Conjunta MDS/INSS 2/2015, Portaria INSS 914/2021 e Portaria MPS 125/2026 (RICRPS). Traz as limitações do MCP normas, que localiza e não confere. NUNCA invente texto de artigo. Enunciado do CRPS segue no iurisprudencia."
---

# Repositório de Fontes Primárias da Legislação Previdenciária

## OBJETIVO E POSTURA

Esta skill é o repositório de fontes primárias verificadas da legislação previdenciária brasileira do escritório Paulo Roberto Tercini Filho (OAB/SP 331.110). Postura pró-segurado exclusiva.

A skill foi criada na **Onda 31** (31/05/2026) como resposta ao protocolo de honestidade radical do escritório. Toda citação de artigo de lei, decreto, instrução normativa ou portaria DEVE ser verificada CONTRA os arquivos do workspace `C:\Users\VAIO\INSS\base-legislacao\` ANTES de ser inserida em qualquer petição, recurso, parecer ou orientação.

## MCP `normas`, primeira via de localização (Onda 149)

Desde 20/09/2026 existe o servidor MCP `normas`, base local montada deste mesmo corpus, e é por ele que a localização do dispositivo COMEÇA. Ele responde qual é o texto do artigo, qual era a redação em determinado ano e onde a expressão aparece no corpus, sem abrir arquivo a arquivo.

**Ele LOCALIZA e não confere.** É a mesma regra do `trf3` e do `iurisprudencia`. Nenhuma resposta dele autoriza sozinha a marca `[CONFERIDO]`, e a citação em peça exige a `fonte_oficial` que a própria resposta devolve, salvo a coincidência com o `norma_inss` na regra da seção "Conferência por coincidência entre MCPs". O protocolo anti-alucinação abaixo continua valendo inteiro, e o MCP entra como Passo 1, sem substituir a transcrição literal.

**A idade do texto é critério.** Toda resposta traz `data_download`, `idade_dias` e `verificacao`, e o corpus foi baixado em 31/05/2026, com a Lei 8.213 já registrando alteração de 2026 no cabeçalho do arquivo. Antes de citar dispositivo de norma que muda com frequência, roda-se `verificar_atualizacao`. Medido em 20/09/2026, o Planalto NÃO responde a cliente HTTP comum na máquina do escritório, e a ferramenta devolve estado `exige_navegador` com a URL e o que conferir à mão, sem jamais reportar a norma como inexistente.

**Quatro limitações mudam a conduta e precisam ser ditas na resposta.**

1. **Vigência inferida, e o parágrafo vem empilhado.** O servidor toma como vigente a última versão não revogada da pilha, o que é inferência de ordem e não leitura de marca, e o bloco `inferencia` diz isso em TODA resposta. Pior que o caput, o parágrafo e o inciso também vêm empilhados dentro do texto do artigo, sem marca de qual vale. Medido, o § 1º do art. 57 da Lei 8.213 aparece com os 85% antes dos 100% da Lei 9.032/1995, e o § 3º do art. 20 da LOAS aparece quatro vezes, uma delas com o meio salário mínimo que não vale. **Transcrever a primeira ocorrência de um parágrafo é o erro mais caro aqui.**
2. **Histórico por ANO, e o ano da alteração é ambíguo.** Pedir data completa não devolve erro, devolve o ano. Medido no art. 29 da Lei 8.213, `1998-06-15` traz a redação original, correta, e `1999-01-10` traz a redação da Lei 9.876 **de 26/11/1999**, que naquele janeiro ainda não existia. Caindo a consulta no ano em que a norma alteradora entrou, a data exata se confere na norma alteradora.
3. **Os Anexos II, III e IV do Decreto 3.048/99 ficaram de fora,** por serem pseudo-tabela. Medido, uma busca por ruído devolve dez resultados e nenhum do Decreto 3.048. O substituto é o **Decreto 53.831/1964**, mas o Quadro Anexo dele foi gravado dentro do art. 6º, que é a cláusula de vigência, de modo que a busca por agente nocivo casa sempre naquele artigo e o quadro se lê abrindo o artigo inteiro.
4. **O campo `texto` é fiel, o `dispositivos` não é.** Em artigo com remissão interna o separador quebra, e no art. 20 da LOAS o § 3º-A foi cortado em "ressalvadas as hipóteses previstas no", virando um falso § 14. Para transcrever em peça lê-se o `texto`, e o `dispositivos` serve para navegar.

**Enunciado do CRPS não está no `normas`.** Continua no MCP `iurisprudencia`, cujo `enunciados_pleno_inss_crps` devolve o texto vigente, as redações anteriores e a resolução que alterou cada uma, e cujo `acordaos_por_precedente_inss_crps` devolve os acórdãos que o aplicaram. Não achar enunciado no `normas` não significa que ele não exista.

A forma de pesquisar, com as cinco ferramentas, os casos de exercício e o estado da medição, está em `references/PESQUISA-NO-MCP-NORMAS.md`. Os agentes do plugin chamam o `normas` diretamente desde a Onda 156, com a mesma regra de marcação.

## Os outros três MCPs da casa

O `normas` é um de quatro servidores locais, ao lado do `trf3`, do `iurisprudencia` e do `acervo`. O mapa dos quatro e a regra de articulação entre eles estão na `ponte-orquestrador-previdenciario`.

## PROTOCOLO ANTI-ALUCINAÇÃO OBRIGATÓRIO

Toda vez que for citar um artigo de norma primária, o Claude DEVE seguir este protocolo de 4 passos.

**Passo 1. Identificar a norma.** Localizar pelo MCP `normas`, e não estando ele disponível, localizar em `references/INDICE-DO-REPOSITORIO.md` qual arquivo do workspace contém a norma.

**Passo 2. Abrir o arquivo.** Usar o Read tool no caminho absoluto do workspace correspondente ao mount Linux `/sessions/fervent-bold-lovelace/mnt/INSS/base-legislacao/...` ou no caminho Windows `C:\Users\VAIO\INSS\base-legislacao\...`.

**Passo 3. Buscar o artigo.** Usar Grep ou Read com offset/limit para localizar o artigo, parágrafo, inciso ou alínea exato. Para o Quadro Anexo do Decreto 53.831/1964, consultar o arquivo `Decreto-53831-1964-quadro-agentes-nocivos.md` que tem o quadro em formato tabular.

**Passo 4. Transcrever LITERALMENTE.** Copiar a redação preservando notas de "Redação dada pela Lei X.XXX", "Incluído pela Lei X.XXX" ou "Revogado pela Lei X.XXX". Estas marcações são essenciais para o trabalho pró-segurado.

Se o artigo NÃO for localizado, declarar expressamente "Não localizado no arquivo X" e propor alternativa (consultar fonte oficial em link, contactar fonte direta, ou suspender a afirmação).

## ÍNDICE COMPLETO DO REPOSITÓRIO

Ler para o nome do arquivo de cada norma e para os caminhos no Windows e no Cowork. **Trava de citação.** A Portaria DIRBEN 992/2022 trata de manutenção de benefícios, e não de cálculo de RMI. Detalhe em `references/INDICE-DO-REPOSITORIO.md`.

## REGRA DE OURO PARA O CLAUDE

ANTES de citar QUALQUER artigo destas normas em uma petição, recurso, MS, auditoria ou orientação ao cliente, o Claude DEVE.

1. Identificar o arquivo correspondente em `references/INDICE-DO-REPOSITORIO.md`.
2. Abrir o arquivo no caminho do mount Linux.
3. Buscar o artigo com Grep ou Read.
4. Transcrever LITERALMENTE preservando notas de redação.

SE NÃO LOCALIZAR O ARTIGO, declarar "Não localizado no arquivo X em fonte verificada" e propor caminho de verificação adicional. NÃO INVENTAR.

## CRUZAMENTO COM OUTRAS SKILLS DO PLUGIN

Esta skill deve ser acionada AUTOMATICAMENTE em conjunto com.

- `peticao-previdenciaria` antes de qualquer redação que cite artigos das normas listadas.
- `revisao-peticao` durante a auditoria, conferindo cada citação contra o repositório.
- `base-portarias-dpmf-inss-hub` quando for citar Portarias 990-996/2022 (a taxonomia corrigida está aqui).
- `precedentes-previdenciarios` quando for amarrar artigo de norma a precedente jurisprudencial.
- `base-documentos-comprobatorios-in128` quando for citar arts. da IN 128/2022 sobre documentação.
- `base-cnis-acerto-indicadores` quando for citar arts. das Portarias 990/2022 e 991/2022.

## ATUALIZAÇÃO DO REPOSITÓRIO

Texto baixado em 31/05/2026. Norma alterada depois dessa data exige conferência na fonte oficial. Ler ao atualizar o repositório ou quando faltar uma norma. Detalhe em `references/ATUALIZACAO-E-MANUTENCAO.md`.

## LIMITAÇÃO CONHECIDA

Esta skill APONTA para os arquivos no workspace, NÃO duplica o conteúdo nas references. Isso preserva o tamanho do plugin. O acesso ao texto literal exige o workspace do escritório Tercini disponível. Em sessões sem o workspace, a skill ainda serve como índice e protocolo, e a verificação deve ser feita via WebFetch direto da URL oficial registrada no índice acima.

## VERIFICAÇÃO DINÂMICA EM CASCATA (Onda 36 - v1.26.0)

Quando o artigo solicitado NÃO estiver no repositório local (o índice atual cobre mais de 50 arquivos de normas), esta skill aciona a cascata de verificação dinâmica documentada em `base-revisao-peticao-aprofundada/references/PROTOCOLO-VERIFICACAO-DINAMICA.md`.

**Fluxo automatizado.**

1. Nível 1 - Repositório local em `INSS\base-legislacao\`.
2. Nível 2 - WebFetch direto da URL oficial registrada no índice.
3. Nível 3 - WebSearch + WebFetch em fonte alternativa.
4. Nível 4 - Navegador Comet/Chrome via MCP (requer autorização do usuário).
5. Nível 5 - Reporte de falha apenas se TUDO falhar.

A skill NUNCA registra "verificação não realizada" antes de esgotar os 4 níveis automáticos.

**URLs oficiais prioritárias.** Conforme catálogo na seção INDICE-FONTES-COMPLETO.md.

**Operação.** Esta skill é fonte de URLs oficiais e do repositório literal. A execução da cascata é responsabilidade da skill `base-revisao-peticao-aprofundada` quando acionada durante revisão de petição.

## Protocolo de pesquisa obrigatória nas MCPs (Onda 169)

Todas as skills remetem a este protocolo pelo bloco "MCPs da casa". A regra é uma só. Norma, súmula, tema, enunciado ou acórdão só entra em peça, parecer ou orientação depois de localizado no MCP próprio e lido na fonte oficial, e até lá leva [NÃO CONFIRMADO].

Cada tipo de citação tem um MCP de primeira via. O dispositivo de lei, decreto, emenda e portaria do corpus local se lê no `normas`, por `obter_artigo` e `redacao_na_data`. A IN 128/2022 se lê primeiro no `norma_inss` do `iurisprudencia`, texto consolidado pelo INSS e versionado parágrafo a parágrafo, que já traz alterações ausentes da base local, como o art. 369-A incluído pela IN PRES/INSS 212, de 06/08/2026. O mesmo `norma_inss`, com `norma` igual a `portaria-conjunta-94`, traz as ações civis públicas que o INSS cumpre, com a situação de cada uma. O enunciado do CRPS se lê em `enunciados_pleno_inss_crps`, com a redação vigente e as anteriores. O acórdão da TNU se localiza em `buscar_acordaos_tnu`, pelo número CNJ ou por termo. O acórdão do TRF3 se localiza no `trf3` local e, ao vivo, em `buscar_acordaos_trf3` do `iurisprudencia`, com `base` igual a `jef` ou `tribunal`. O procedimento do INSS se lê nos Livros das Normas Procedimentais, pelo mesmo `norma_inss` (`portaria-990` a `portaria-999` e `portaria-1208`). O Regimento e a IN CRPS 1/2022 se leem em `regimento_inss_crps` e `norma_inss_crps`. Tema e súmula do STF e do STJ se localizam também em `buscar_precedentes_stf_stj`, com a situação atual e o endereço `conferir_em`, e os acórdãos dos dois tribunais em `buscar_acordaos_stf` e `buscar_acordaos_stj`. No caso travado, com o TRF3 e a TNU contrários, divididos ou omissos, o TRF4 se pesquisa em `buscar_acordaos_trf4`, como persuasivo sinalizado. O mapa das dezessete fontes do `iurisprudencia` está em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`. Tema e súmula se conferem antes no catálogo `base-precedentes-catalogo-vinculantes` e no catálogo complementar da `auditoria-citacoes`.

As coberturas foram medidas em 03/10/2026. A base local de normas é fotografia de 31/05/2026. Em 27/12/2026, a TNU no `iurisprudencia` cobre de 18/01/2019 a 18/12/2026 e o CRPS de 03/01/2022 a 18/12/2026. O MCP da TNU cobria, em 03/10/2026, de 18/01/2019 a 02/10/2026, e o PEDILEF anterior a 2019 só aparece citado em acórdão posterior. O `trf3` local cobre acórdãos de 10/2021 a 09/2026, sem o Órgão Especial e sem as 3ª, 4ª e 6ª Turmas, e o JEF ao vivo não alcança a 2ª Seção e aceita de 12 a 15 consultas por minuto. Ausência em MCP não prova inexistência.

A pesquisa obrigatória não se confunde com a forma de entregá-la. O resultado chega ao titular, no chat, pela corrente e pelo órgão, sem número de processo, relator ou data, e a lista completa, com a marcação de cada item, vai em planilha anexa e na peça (`base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`, Onda 171).

Os portais do STF, do STJ (repetitivos e SCON), do CJF e do TST recusam o acesso automatizado por WebFetch, e a leitura oficial desses itens se faz pelo navegador do usuário, com os endereços e a técnica da seção 9 de `pesquisa-jurisprudencia-chrome`. O arquivo de verbetes do STJ (www.stj.jus.br/docs_internet/VerbetesSTJ_asc.txt) abre por WebFetch, mas está desatualizado e não serve de fonte. O que foi lido em fonte oficial fica registrado no catálogo complementar da `auditoria-citacoes`, que as próximas auditorias reconhecem. A cota de WebSearch de uma sessão se esgota em cerca de duzentas buscas, e a conferência em massa deve poupá-la.

A auditoria da base usa três scripts, rodados depois de cada lote de Ondas. O `scripts/auditoria_normas.py`, nesta skill, confere a existência de artigo, parágrafo e inciso no banco do `normas`. O `auditoria_citacoes.py` e o `triagem_catalogo.py`, na `auditoria-citacoes`, extraem os precedentes e os cruzam com o catálogo. Os erros mais frequentes da rodada de 03/10/2026 foram o número de tema atribuído a assunto de outro tema, o homônimo de outra corte (Súmula 632 do STJ e do STF, Súmula 44 da TNU e do STJ, Tema 640 do STJ e do STF) e o dispositivo existente citado para conteúdo que está em outro parágrafo, como o art. 26, §3º, II, da EC 103/2019 citado para a regra de 60% mais 2%, que está no §2º, III.

## Norma do INSS e do CRPS, consulta obrigatória (Onda 227)

Decisão do titular de 27/12/2026. Toda análise, peça, requerimento ou recurso que envolva ato do INSS ou do CRPS consulta SEMPRE, no MCP `iurisprudencia`, a norma que o órgão aplica. Afirmar o que o INSS exige, como o servidor procede ou como o CRPS julga sem essa leitura é vedado.

- **O que o INSS exige**: IN PRES/INSS 128/2022 em `norma_inss` (`norma` `in-128`). É a primeira via, à frente da fotografia de 31/05/2026 do `normas` local, porque traz as alterações posteriores parágrafo a parágrafo.
- **Como o servidor do INSS procede**: o Livro pertinente das Normas Procedimentais, em `norma_inss`. Livro I, `portaria-990` (filiação, CNIS, segurado especial, autodeclaração, eSocial). Livro II, `portaria-991` (dependentes, carência, qualidade de segurado, tempo de contribuição, cálculo, cada benefício, CTC). Livro III, `portaria-992` (manutenção e pagamento). Livro IV, `portaria-993` (processo administrativo, exigência, justificação administrativa). Livro V, `portaria-994` (acumulação). Livro VI, `portaria-995` (acordos internacionais). Livro VII, `portaria-996` (recursos). Livro VIII, `portaria-997` (revisão). Livro IX, `portaria-998` (compensação previdenciária). Livro X, `portaria-999` (reabilitação profissional). Livro XI, `portaria-1208` (Serviço Social).
- **Ação civil pública que o INSS cumpre**: `norma_inss` com `portaria-conjunta-94`, modo `decisao`.
- **Como o CRPS julga**: a IN CRPS 1/2022 em `norma_inss_crps` (diligência, novos elementos, meios de prova, distinguishing, BPC e aposentadoria da pessoa com deficiência, auxílio por incapacidade temporária). Quem julga, o recurso cabível e o prazo, no Regimento em `regimento_inss_crps`. O enunciado vinculante em `enunciados_pleno_inss_crps` e o parecer vinculante em `obter_parecer_inss_crps`.

A citação usa o artigo na redação vigente que a resposta indica. Trecho marcado como revogado não se cita como vigente, e ACP suspensa não se invoca. Para fato anterior à alteração, a redação da época está em `anteriores` (IN 128 e Livros) ou na publicação original no DOU (IN CRPS 1/2022, que traz apenas a redação vigente).

## Conferência por coincidência entre MCPs (Onda 227)

Decisão do titular de 27/12/2026. O precedente ou o dispositivo localizado em dois MCPs distintos, com a mesma identificação e o mesmo texto literal, recebe [CONFERIDO] sem a abertura da fonte oficial. A identificação é o número do tema, da súmula, do enunciado, do artigo ou do processo. O texto literal é o da tese, do enunciado, do dispositivo ou da ementa.

Os pares que permitem a coincidência são três:
- **Tema e súmula do STF e do STJ**: `obter_tema` do `superiores` e `obter_precedente_stf_stj` do `iurisprudencia`.
- **Acórdão do TRF3 e das Turmas Recursais**: `obter_acordao_trf3` do `trf3` local e `obter_acordao_trf3` do `iurisprudencia`, consulta ao vivo.
- **IN 128/2022 e Portarias DIRBEN 990 a 996**: `obter_artigo` do `normas` e `norma_inss` do `iurisprudencia`.

O `acervo` não entra no par, porque guarda texto do próprio escritório. A coincidência não vale em três situações. A primeira é a divergência de qualquer palavra da tese, do dispositivo ou da ementa, e nesse caso prevalece a fonte oficial. A segunda é o aviso de cancelamento, superação, suspensão, sobrestamento, revogação ou decisão posterior em qualquer dos dois MCPs. A terceira é o item que existe em um MCP apenas, como o enunciado do CRPS, o acórdão da TNU, do STJ, do STF e do CRPS, que continua a exigir a fonte oficial.

A marca leva os dois ids e a data da consulta, como `[CONFERIDO por MCP: superiores stf-555 + iurisprudencia stf-tema-555, 27/12/2026]`. Na peça, a citação usa o endereço oficial que a resposta devolve (`link_oficial` ou `conferir_em`). No tema do STF, a base do `iurisprudencia` não informa suspensão nacional, embargos pendentes nem trânsito, e por isso a data da consulta acompanha sempre a marca.

## Auditoria mecânica das citações normativas (Onda 167)

O script `scripts/auditoria_normas.py` varre skills e agentes, extrai cada citação de artigo, parágrafo e inciso e a confere no banco local do MCP `normas`, sem internet. Roda com `python scripts/auditoria_normas.py --so-problemas` depois de cada lote de Ondas, e com `--demo` para o autoteste.

A saída classifica cada ocorrência em artigo inexistente, revogado, parágrafo inexistente ou só em redação anterior, inciso inexistente e número divergente. Achado não é erro certo. A base é fotografia de 31/05/2026, e norma posterior aparece como inexistente, como os arts. 369-A, 532, §4º, e 566, §9º, da IN 128/2022, incluídos pela IN PRES/INSS 212, de 06/08/2026 (DOU de 11/08/2026). Todo achado se confere na fonte oficial antes da correção.

O script confere a existência do dispositivo, e não a fidelidade da paráfrase. A paráfrase se confere pela leitura do campo `texto` de `obter_artigo`, e a primeira rodada (03/10/2026) mostrou o padrão de erro mais frequente, que é o dispositivo existente atribuído ao conteúdo errado, como o art. 26, §3º, II, da EC 103/2019 citado para a regra de 60% mais 2%, que está no §2º, III.

Normas citadas na base e ausentes do banco exigem fonte oficial a cada uso. As mais frequentes na rodada de 03/10/2026 foram o Decreto 6.214/2007, a IN PRES/INSS 21/2026, a Lei 10.779/2003, o Decreto 10.410/2020, a Lei 8.870/1994, a Portaria Conjunta MPS/INSS 13/2026, a Lei 13.709/2018 e a IN PRES/INSS 212/2026.

## MCPs da casa

Pesquisa obrigatória (Onda 169). Nenhuma norma, súmula, tema, enunciado ou acórdão citado nesta skill entra em peça, parecer ou orientação sem passar antes pelo MCP próprio, e nenhum MCP autoriza sozinho a marca [CONFERIDO]. O achado nasce [NÃO CONFIRMADO] e só sobe a [CONFERIDO] depois de lido na fonte oficial, na forma de `pesquisa-jurisprudencia-chrome`.

Legislação. O dispositivo se transcreve do MCP `normas`, por `obter_artigo` no identificador da norma e no número do artigo (exemplo, `lei-8213-1991` e `57`), lendo o campo `texto` e a última ocorrência de cada parágrafo, e a redação de outra época se lê por `redacao_na_data`. A IN 128/2022 se confere também pelo `norma_inss` do MCP `iurisprudencia`, que versiona parágrafo a parágrafo e já traz alterações ausentes da base local, como as da IN PRES/INSS 212/2026. Norma ausente das duas bases exige a fonte oficial a cada uso.

Jurisprudência. Tema, súmula e enunciado se conferem primeiro no catálogo `base-precedentes-catalogo-vinculantes` e no catálogo complementar da `auditoria-citacoes`, com atenção ao homônimo de outra corte. Enunciado do CRPS se lê em `enunciados_pleno_inss_crps`, na redação vigente e nas anteriores. Acórdão da TNU se localiza em `buscar_acordaos_tnu`. Acórdão do TRF3 e das Turmas Recursais se localiza em `buscar_acordaos_trf3`, na base local, e no `buscar_acordaos_trf3` do `iurisprudencia`, consulta ao vivo com `base` igual a `jef` ou `tribunal`. Tema e súmula do STF e do STJ se localizam em `buscar_precedentes_stf_stj`, que avisa cancelamento, sobrestamento e decisão posterior. Ação civil pública que o INSS cumpre se lê no `norma_inss`, Portaria Conjunta 94/2024.

Acervo do escritório. O que o escritório já sustentou se lê no MCP `acervo`, por `buscar_tese_acervo`, `obter_trecho_acervo` e `precedentes_do_acervo`, cujo campo `corte` evita o homônimo. Detalhe em `base-acervo-escritorio`.

**Vedação.** O acervo existe para o advogado LER o que já sustentou. Reaproveitamento automático de texto de um cliente em peça de outro é VEDADO. O trecho é ponto de partida para redação nova, conferida contra os autos e contra a legislação vigente na data. O trecho é anonimizado, e o arquivo de origem não é.

Protocolo completo, coberturas e limites medidos em `base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs".

Entrega no chat (Onda 171). O achado chega ao titular pela corrente e pelo órgão, sem número de processo, relator ou data, em até três parágrafos e com no máximo três dados concretos. A lista completa, com a marcação de cada item, vai em planilha anexa e na peça, na forma de `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`.

## Três pilares

Esta skill serve à demonstração do direito e fornece a norma, o requisito, a prova ou o precedente. Na peça, a `convencimento-juridico` escolhe qual fundamento abre, a `peticao-previdenciaria` conduz a redação e a `revisao-gramatical` confere a língua.
