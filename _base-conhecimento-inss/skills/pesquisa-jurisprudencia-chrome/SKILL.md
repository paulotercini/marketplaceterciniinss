---
name: pesquisa-jurisprudencia-chrome
description: Protocolo obrigatório de pesquisa de jurisprudência. Use SEMPRE que for preciso localizar, conferir ou citar acórdão, ementa, Tema, Súmula, Enunciado, PEDILEF, PUIL, IRDR, IAC, REsp ou RE, e sempre que o pedido mencionar pesquisar jurisprudência, buscar precedente, achar julgado, conferir tese, verificar redação literal, base textual do TRF3, Turmas Recursais, TRU da 3ª Região, CJF, TNU, CRPS, STJ, STF ou TRF4. Pedido como "verifique na jurisprudência do TRF3" segue esta ordem, MCP superiores (tema do STF ou do STJ), MCP trf3 do escritório (não a ferramenta homônima do conector Iurisprudencia) e conferência OBRIGATÓRIA no portal do TRF3. O navegador confere, não localiza. TNU e CRPS, localizados no MCP iurisprudencia e conferidos na base oficial (eproctnu-jur do CJF; gov.br do CRPS). Demais tribunais vão direto ao navegador. Nenhum MCP autoriza CONFERIDO. NÃO use para legislação compilada nem para consulta processual de cliente.
---

# Pesquisa de jurisprudência, protocolo do escritório

Todos os endereços e campos abaixo foram abertos e testados no navegador em 30.07.2026.

## 1. Regra primária

Toda pesquisa de jurisprudência começa no **Claude in Chrome**, operando o formulário oficial do tribunal no navegador do Paulo. Os sistemas de busca dos tribunais dependem de POST com sessão e de JavaScript, e nenhuma raspagem automatizada do escritório executa esses formulários. Quem não abre a base oficial não está pesquisando jurisprudência, está garimpando índice de terceiro.

Julgado do TRF3 e de Turma Recursal da 3ª Região começa antes disso, no servidor MCP `trf3`, e julgado da TNU e do CRPS no MCP `iurisprudencia`. Um e outro LOCALIZAM e não conferem, de modo que o achado nasce `[NÃO CONFIRMADO]` e depende da abertura da base oficial no Chrome, na forma da seção "MCP trf3, localizar no servidor e CONFERIR no portal" e da referência `PESQUISA-NOS-MCPS-TRF3-E-IURISPRUDENCIA.md`.

Firecrawl e SearXNG entram como apoio, nunca como fonte final da citação. **Firecrawl sem créditos ou fora do ar não autoriza marcar [NÃO CONFIRMADO] de imediato.** A busca segue pelos MCPs locais (`superiores`, `trf3`, `normas`, `iurisprudencia`) e a conferência pelo Obscura ou pelo Chrome, nesta ordem.

## 2. Hierarquia de fontes

**Nível 1, Claude in Chrome.** Base oficial do tribunal, formulário preenchido, resultado lido na tela e inteiro teor aberto. Autoriza a marca [CONFERIDO].

**Nível 1-A, Obscura (ordem do Paulo, 29/11/2026).** O navegador sem tela Obscura, instalado no computador do escritório em `%LOCALAPPDATA%\Programs\obscura\obscura.exe`, também confere. Com a URL oficial já conhecida (inteiro teor, página do tema, enunciado), rodar `obscura fetch <URL oficial> --dump markdown` e ler ementa e dispositivo no texto devolvido. Várias URLs em lote vão por `--file`, e página que recusa robô por `--stealth`. Formulário de pesquisa se preenche com `obscura serve` (porta 9222, protocolo do Chrome) e Playwright conectado a ela. A marca [CONFERIDO] vale apenas quando o domínio lido é o oficial do tribunal ou do órgão, nunca agregador. É a via preferida quando o Chrome não está conectado.

**Nível 2, Firecrawl local mais SearXNG.** Serve para localizar candidatos rápido (`firecrawl_search` com operador `site:`) e para converter em markdown limpo um inteiro teor cuja URL já é conhecida (`firecrawl_scrape`). O achado nasce como [NÃO CONFIRMADO] e só muda de status depois de aberto no Nível 1.

**Nível 2-A, os servidores MCP `trf3` e `iurisprudencia`.** Localizam rápido dentro de base própria, e o achado nasce [NÃO CONFIRMADO] como qualquer Nível 2. A forma de pesquisar em cada um, com os filtros, as particularidades de acentuação, a ausência de operador OU e a via oficial de conferência de cada base, está em `references/PESQUISA-NOS-MCPS-TRF3-E-IURISPRUDENCIA.md`. O `trf3` cobre a 7ª à 10ª Turma, a 3ª Seção, as Turmas Recursais de SP e MS e a TRU3. O `iurisprudencia` cobre a TNU, o CRPS e a norma do INSS e, desde dezembro de 2026, os precedentes e acórdãos do STF e do STJ, o TRF3 ao vivo (Turmas Recursais e tribunal), os demais TRFs, o TJCE, o DJEN, o DataJud, os atos do CJF, as decisões do CNJ, os quadros do tempo especial e a validade do CA do EPI, com o mapa por pergunta em `references/MCP-IURISPRUDENCIA-MAPA.md`. O `superiores` cobre os temas e as decisões do STF e do STJ, na forma da seção "MCPs da casa". No `trf3`, a palavra se digita normalmente, com acento, porque nas Turmas Recursais o CJF apaga a letra acentuada ("ruído" chega como "rudo") e a busca já procura as duas formas. Consulta com mais de 10.000 resultados volta com o aviso `consulta_pesada` e sem ordenação por relevância. Nesse caso, acrescente termo ou filtro (órgão, acervo, datas) antes de ler a lista.

**Conferência do que vem do `iurisprudencia`.** O `link_portal` que ele devolve aponta para `iurisprudencia.com.br`, que NÃO é fonte oficial e não autoriza [CONFERIDO]. Acórdão da TNU se confere em `https://eproctnu-jur.cjf.jus.br`, na forma da seção 4.4. Enunciado do CRPS se confere na página oficial do Conselho no gov.br, e o texto vigente e as redações anteriores saem de `enunciados_pleno_inss_crps`. Para acórdão do CRPS a consulta pública oficial não foi localizada até 19/09/2026, e o julgado fica [NÃO CONFIRMADO] até que a via seja definida.

**Nível 3, catálogo do escritório.** `base-precedentes-catalogo-vinculantes` e o CATALOGO-COMPLEMENTAR-VERIFICADO valem como conferência prévia de redação literal e de status. Se o item já está lá com redação verificada e data, basta conferir se houve mudança de status.

Ordem de consulta por origem do precedente, vinculantes de STF, STJ e TNU antes de TRF3, e TRF3 antes de qualquer outro Regional. Julgado de outro TRF entra só como persuasivo e vai sinalizado como tal na peça.

## 3. Fluxo padrão

1. Definir a pergunta de pesquisa em uma linha, com o agente nocivo, o benefício, o dispositivo ou a tese em disputa.
2. Checar o catálogo do escritório antes de abrir o navegador.
3. Rodar a consulta pelo caminho da origem. TRF3 e Turmas Recursais da 3ª Região pelo MCP `trf3`, com conferência obrigatória no portal do TRF3. TNU e CRPS pelo MCP `iurisprudencia`, com conferência obrigatória na base oficial de cada um. Demais tribunais direto no navegador, o do Comet ou o interno. O detalhe de cada caminho está na seção do MCP trf3 e na referência `PESQUISA-NOS-MCPS-TRF3-E-IURISPRUDENCIA.md`.
4. Ler a ementa inteira, não o trecho do resultado. Ementa favorável com dispositivo contrário é armadilha frequente.
5. Abrir o inteiro teor e confirmar relator, órgão julgador, data de julgamento, data de publicação e resultado.
6. Preencher a ficha da seção 7.
7. Marcar [CONFERIDO], com a via usada (Chrome ou Obscura), e só então levar para a peça.

## 4. Bases e caminhos

Ler o tribunal do caso, para o endereço, o passo a passo no Chrome e os operadores.

- **TRF3.** Acórdãos, monocráticas e Turmas Recursais são acervos separados. Em matéria de JEF, consultar os três. A TRU está no acervo das Turmas Recursais.
- **TNU.** Julgados a partir de julho de 2017 estão na base nova do eproc.
- **STJ.** Tese de repetitivo exige a redação literal e a situação do trânsito.
- **STF.** Jurisprudência e repercussão geral são bases distintas.
- **TRF4.** Apenas persuasivo, sinalizado como de outra Região. Detalhe em `references/BASES-E-CAMINHOS.md`. Em caso travado, com o TRF3 e a TNU contrários, divididos ou omissos, a pesquisa no TRF4 é obrigatória, pelo `buscar_acordaos_trf4` do `iurisprudencia`, nas bases `tribunal` e `jef` (`references/MCP-IURISPRUDENCIA-MAPA.md`, Onda 227).

## 5. Quando o Chrome não é o caminho

Legislação em texto compilado sai do Planalto. Norma infralegal do INSS sai do portal do INSS ou do Diário Oficial. Consulta processual de cliente segue o fluxo do PJe e do Meu INSS, com as skills próprias. Conversão de um inteiro teor já localizado em markdown para arquivo da pasta do cliente sai pelo Firecrawl local, que faz isso melhor e sem ocupar o navegador.

## 6. Marcação obrigatória

[CONFERIDO] só depois de abrir a fonte oficial e ler a ementa e o dispositivo. Registrar data da conferência.

[NÃO CONFIRMADO] para tudo que veio de busca indireta, de portal jurídico, de resumo ou de memória. Item nesse estado não entra no corpo da peça, fica na quarentena "A CONFERIR — NÃO USAR" do Modelo Ouro.

Precedente cancelado, suspenso, superado ou sem tese firmada não se cita como vigente, e a situação vai anotada mesmo quando o julgado for citado por contexto histórico.

Não existe citação por conveniência. Sem fonte aberta, a resposta é "Não localizado".

## 7. Ficha do achado

Registrar em uma linha por precedente, para colar na peça e no catálogo.

`Tribunal | Órgão julgador | Classe e número | Relator | Julgamento DD.MM.AAAA | Publicação DD.MM.AAAA | Tese em uma frase | URL do inteiro teor | Status [CONFERIDO] em DD.MM.AAAA`

A ficha vai para a peça, para o catálogo e para a planilha anexa à resposta, nunca para o corpo do chat. O chat recebe a corrente, o órgão e o efeito no caso, em até três parágrafos e com no máximo três dados concretos, na forma da seção "Resposta de chat com pesquisa" de `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md` (Onda 171).

## 8. Falhas conhecidas e contorno

Formulário do TRF3 não responde a raspagem automatizada. O Firecrawl self-hosted recusa interação com página, erro `SCRAPE_ACTIONS_NOT_SUPPORTED`, porque depende do Fire Engine, componente fechado. Testado. Por isso o Chrome é primário.

STJ e STF bloqueiam raspagem simples e o portal do STF ainda devolve 403 em diretório sem página. Testado. No Chrome funcionam normalmente.

No TRF3, clique na lupa. O botão identificado como "Fazer Pesquisa" pela árvore de acessibilidade não submeteu o formulário no teste, a lupa submeteu.

Busca por índice de terceiro devolve rede social e portal de escritório no topo. Testado com o SearXNG local. Nunca citar a partir desse tipo de resultado.

Consulta ampla devolve volume inútil. `"aposentadoria especial" e "ruído" e "EPI"` retornou 90.325 acórdãos. Refinar por período, órgão julgador e campo de ementa antes de começar a ler.

Sessão do TRF3 expira. Se a lista vier vazia depois de um tempo parado, recarregar a página inicial e refazer a consulta em vez de insistir na paginação.

## 9. Endereços e técnicas conferidos na auditoria de 03/10/2026

Ler quando o portal não abrir ou ao conferir súmulas e temas em lote. O arquivo `VerbetesSTJ_asc.txt` está desatualizado e não serve de fonte. Detalhe em `references/ENDERECOS-AUDITORIA-2026-10-03.md`.

## MCP trf3, localizar no servidor e CONFERIR no portal (Onda 144)

Julgado do TRF3 ou de Turma Recursal da 3ª Região passa a ser localizado primeiro no servidor MCP `trf3`, que guarda base local montada da Jurisprudência Unificada do CJF, com a 7ª à 10ª Turma, a 3ª Seção e as Recursais de SP e MS, sem monocráticas.

**O MCP localiza, o portal confirma.** Todo julgado vindo do MCP nasce marcado `[NÃO CONFIRMADO]` e não entra em peça nessa condição. Só recebe `[CONFERIDO em DD/MM/AAAA]` depois de aberto em `https://web.trf3.jus.br/jurisprudencia/`. Não achado no portal, não entra. Divergindo os dois, prevalece o portal.

**A busca por número faz-se pela PESQUISA LIVRE**, com o número CNJ completo e pontuado. O campo `numero` preenchido sozinho devolve erro, testado em 19/09/2026. O campo de pesquisa livre tem `id` `txtPesqLivre` e `name` `txtPesquisaLivre`.

**Lidos os demais acórdãos do processo, e não só o que casa a data.** Escolhido pela data de julgamento o julgado que corresponde ao registro do MCP, leem-se os outros acórdãos daqueles autos, porque a tese completa raramente está num só. Embargos rejeitados confirmam sem acrescentar. Embargos com efeito modificativo, agravo interno provido e retratação alteram o resultado, e o acórdão anterior deixa de valer sozinho. Cita-se o que traz a razão de decidir, indicando os posteriores que a mantiveram ou modificaram. Seção "Vários acórdãos no mesmo processo" de `references/PESQUISA-NOS-MCPS-TRF3-E-IURISPRUDENCIA.md`, com o caso medido do processo 5248998-80.2020.4.03.9999, em que a tese estava na monocrática confirmada por agravo interno, e não nos embargos que o MCP devolveu.

**O número devolve o PROCESSO, não o acórdão.** A pesquisa por número CNJ traz todos os julgados colegiados daqueles autos, e o certo é o que tem a DATA DE JULGAMENTO igual à do MCP. A classe não distingue, porque o TRF3 mantém a classe originária mesmo em embargos e agravo interno, conferido em 19/09/2026 nos processos 5248998-80.2020.4.03.9999 e 5003069-93.2024.4.03.6110, que devolveram dois resultados de mesma classe cada.

**E há julgamento anulado no acervo.** No 5003069-93.2024.4.03.6110, o acórdão de 02/03/2026 traz "NULIDADE DO JULGAMENTO" por questão de ordem, e o de 29/06/2026 é o refeito. A lista não sinaliza isso. Vindo mais de um resultado, ler a ementa dos demais à procura de anulação, retratação ou efeitos infringentes antes de citar qualquer um.

**Por que a conferência vale.** O portal traz as PARTES, que o MCP não tem, e é ali que se confirma quem recorreu, em vez de confiar no `polo_recorrente`, que é inferido. O campo `resultado` também é inferido, e "provido" não significa favorável ao segurado.

**Alerta que decide peça.** A ementa do próprio tribunal pode conter citação incorreta. No acórdão usado no teste, a tese de julgamento ancorava a exceção do ruído no Tema 534 do STJ, que fixou o caráter exemplificativo do rol de agentes nocivos e não trata de ruído nem de EPI (auditoria 12/12/2026), e numa IN PRES/INSS nº 170/2024 não localizada no DOU. Toda citação de tema, súmula ou norma que venha dentro de ementa do TRF3 passa pelo `base-precedentes-catalogo-vinculantes` antes de ser reproduzida, porque copiar ementa importa os erros da ementa.

Enquanto a carga não cobrir um ano, `perfil_orgao_trf3` e `perfil_relator_trf3` não entram em relatório, porque semanas não fazem amostra e a distribuição por órgão reflete a ordem da coleta.

Roteiro completo, mecânica do portal e o caso do teste em `references/MCP-TRF3-E-CONFERENCIA-NO-PORTAL.md`.

## Ordem de consulta entre os MCPs superiores e trf3 (11/10/2026)

Os dois servidores funcionam interligados, e a ordem é fixa. O TRF3 só se pesquisa depois de saber o que o STF e o STJ decidiram.

**Primeiro passo, no `superiores`.** Antes de qualquer pesquisa no TRF3, verifique se o STF ou o STJ já decidiu a matéria. Rode `buscar_temas` com a expressão da tese e `previdenciario=true`, e depois `obter_tema` no tema encontrado, para ler a tese literal, a situação, o leading case e o tema vinculado do outro tribunal. Não havendo tema, procure em `buscar_decisoes_superiores` os acórdãos do STJ sobre a matéria. Não havendo tema nem acórdão, registre "Não localizado" nos tribunais superiores, e só então vá ao TRF3 e à TNU.

**Segundo passo, no `trf3`, que só começa depois do primeiro.** Havendo tema ou julgado superior, a pergunta passa a ser como o TRF3 e as Turmas Recursais o interpretam e aplicam. Busque nos acervos `trf3` e `recursais` pelo número do tema nas duas grafias, porque os acórdãos escrevem das duas formas e a busca não tem operador OU. No Tema 1124 do STJ, por exemplo, "tema 1124" e "tema 1.124" trazem conjuntos diferentes. Combine o número com a expressão da tese para reduzir o volume. Classifique o que o TRF3 faz com o tema, se aplica, se faz distinção, se sobrestá o processo à espera do julgamento ou se decide contra a tese. Siga a regra de escolher o acórdão pela data de julgamento e de revisitar os demais acórdãos do mesmo processo. Confira o `polo_recorrente`, porque "provido" não quer dizer favorável ao segurado.

**Resultado.** O relatório de pesquisa apresenta, nesta ordem, a tese do tribunal superior, com a situação e o `link_oficial`, e depois a leitura que o TRF3 e as Turmas Recursais fazem dela, com dois ou três acórdãos representativos. Se o TRF3 decide contra a tese vinculante, isso aparece como argumento de reforma, com fundamento no art. 927 do CPC, e não como jurisprudência a seguir. Nada vai para a peça sem a conferência do tema no `link_oficial` e do acórdão do TRF3 no portal.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

STF e STJ (MCP `superiores`). O servidor local `superiores` guarda os temas de repercussão geral do STF, os temas repetitivos, IAC, PUIL, SIRDR e controvérsias do STJ, a Jurisprudência em Teses do previdenciário e as decisões e acórdãos dos dois tribunais. Antes de citar tema do STF ou do STJ, use `obter_tema` (por `tribunal` e `numero`, como STF 1102 ou STJ 1124) e confira a tese e a situação no `link_oficial` devolvido, porque situação e tese são as da data da coleta. A Jurisprudência em Teses é a fotografia da data de cada edição e pode estar superada, como a tese da desaposentação da edição 67, afastada pelo Tema 503 do STF. Antes de usá-la, confira o tema vinculante. Para ver como o STJ aplica o tema, use `buscar_decisoes_superiores` com o filtro `tema` pelo número e leia o inteiro teor em `obter_decisao_superiores`. O MCP sozinho localiza e não confere, de modo que o achado nasce [NÃO CONFIRMADO] e sobe a [CONFERIDO] depois de lido no `link_oficial` ou quando coincidir com o `obter_precedente_stf_stj` do `iurisprudencia`, na regra de `base-legislacao-fontes-primarias`, seção "Conferência por coincidência entre MCPs".

## Posição de cada instância (tabela do caso)

Em todo caso com período especial, entregue ao titular a tabela com a posição do INSS, do CRPS, de Catanduva, das Turmas Recursais, da TNU, STJ e STF e do TRF3 sobre cada período e agente. O roteiro e o programa que a monta a partir da matriz estão em `auditoria-ppp/references/TABELA-DO-CASO.md`. A tabela é interna e não entra na peça.

## Três pilares

Esta skill serve à demonstração do direito e fornece a norma, o requisito, a prova ou o precedente. Na peça, a `convencimento-juridico` escolhe qual fundamento abre, a `peticao-previdenciaria` conduz a redação e a `revisao-gramatical` confere a língua.
