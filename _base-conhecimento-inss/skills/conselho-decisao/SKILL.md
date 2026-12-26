---
name: conselho-decisao
description: Convoca o conselho de decisão previdenciária do escritório, quatro juristas em contexto isolado (do contra, do zero, expansionista e executor) e um conselheiro leigo, avaliação cega com notas e veredito do presidente com o próximo passo. Use quando o titular pedir "chama o conselho", "conselho" ou "leva ao conselho", ou pedir opinião sobre estratégia de caso (qual benefício pedir, via administrativa ou judicial, recorrer ou não, aceitar acordo, ajuizar ou aguardar) ou decisão grande do escritório (honorários, aceitar cliente, nova rotina). Use também SEMPRE sobre a peça pronta, na etapa 3-A da peticao-previdenciaria, para avaliar a decisão que ela executa. NÃO use para conferir texto, citação ou defesa do INSS, função do red-team-peticao, do julgador-opositor e do black-team.
---

# Conselho de Decisão

## Escopo

O modelo tende a concordar com quem pergunta e a defender o lado sugerido pela pergunta. O conselho corrige esse viés. Cinco agentes independentes examinam a mesma questão por ângulos opostos, avaliam os pareceres uns dos outros sem saber a autoria, e um presidente decide.

Serve a decisão de gestão do escritório (honorários, contratação, aceitar ou recusar cliente, nova rotina, produto, captação) e a decisão de estratégia de caso (via administrativa ou judicial, ajuizar ou aguardar, recorrer ou não, aceitar proposta de acordo, qual benefício pedir). Serve ainda à peça pronta, na forma da seção "Peça pronta". Não serve à conferência do texto e das citações nem à simulação da defesa, que pertencem ao `red-team-peticao`, ao `julgador-opositor` e ao `black-team`, nem à simulação de decisor, que pertence ao `servidor-chefe-inss`, aos conselheiros do CRPS e ao `juiz-catanduva`. O conselho usa esses decisores apenas para testar a via escolhida, na etapa 7.

## Agentes

1. `conselho-do-contra`, jurista com o olhar da defesa do INSS, que procura prazo fatal, barreira processual, requisito não provado e efeito colateral ao cliente.
2. `conselho-do-zero`, jurista do direito material, que reconstrói o caso pelos requisitos e aponta o melhor benefício.
3. `conselho-expansionista`, jurista do cálculo e dos pedidos, que procura tempo não aproveitado, regra mais vantajosa, pedido cumulável e DIB mais antiga.
4. `conselho-de-fora`, o único leigo, sem ferramenta e sem contexto técnico, que lê a questão como o segurado.
5. `conselho-executor`, processualista, que define o ato, o foro, o prazo, os documentos e o responsável.
6. `conselho-presidente`, sócio sênior, que confere os gatilhos obrigatórios, decide e entrega o próximo passo.

## Procedimento

1. **Formular a questão neutra.** Reescreva o pedido do titular como pergunta aberta, sem a resposta desejada ("devo subir os honorários para X?" vira "qual política de honorários adotar para o caso tipo Y, considerada a alternativa X"). Liste as opções em pé de igualdade. Anexe o contexto objetivo, com fatos, números, datas e documentos. Mostre a questão neutra ao titular em uma linha antes de convocar, sem esperar resposta.
2. **Montar o dossiê do caso.** Em caso de cliente, leia a ficha no CRM (`ficha_cliente`, `processo_inteiro`, `documentos_caso`) e os documentos que decidem a questão em leitura integral. Havendo CNIS, rode antes o `analista-cnis` e anexe a contagem. Havendo documento médico que decide a questão, rode o `medico-*` da área (coluna, ombro, membro superior, membro inferior, psiquiatra, reumatologista, sensorial ou doenças graves) e anexe o parecer interno. O dossiê traz espécie pretendida, DER, DIB, NB, decisões já proferidas, prazos correndo e cidade do segurado, sem nome e CPF quando o dado não decidir a questão. Os quatro juristas recebem o mesmo dossiê, e assim a divergência entre eles nasce do ângulo, e não da informação.
3. **Indicar as skills da casa.** Consulte o `ponte-orquestrador-previdenciario` para listar as skills base- e ponte- do benefício e da via. Cada jurista recebe o caminho de duas a quatro delas, as que tocam a sua função: o do contra, as de prazo e barreira (`decadencia-revisao-previdenciaria`, `tema-1124-instrucao-administrativa`, `periodo-graca-qualidade-segurado`, `coisa-julgada-previdenciaria`); o do zero, as base- da espécie; o expansionista, as de cálculo e pedido (`base-planejamento-previdenciario`, `reafirmacao-der`, `base-termo-inicial-dib-por-especie`, `base-calculo-rmi-ec103`); o executor, as ponte- da via e as de rito e competência (`base-jef-previdenciario`, `ponte-workflow-crps`, `base-rito-ordinario-trf`). O limite de quatro preserva a independência dos ângulos, porque o mesmo material para todos aproxima os pareceres. O `conselho-de-fora` não recebe skill.
4. **Primeira rodada, em paralelo.** Dispare os cinco conselheiros na mesma mensagem, os quatro juristas com a questão neutra e o dossiê. O `conselho-de-fora` recebe apenas a questão neutra, sem documentos e sem jargão desnecessário. Nenhum conselheiro recebe o parecer de outro nesta rodada.
5. **Anonimizar.** Embaralhe os pareceres dos quatro juristas e atribua as letras A a D. Troque o título de cada seção por "Ponto 1", "Ponto 2" e assim por diante, porque os títulos da Saída de cada agente revelam o autor, e retire apenas as frases sobre falha de ferramenta, sem apagar o ponto que as contém, porque ponto vazio é lido pelos avaliadores como parecer truncado. Guarde a chave letra e autor apenas na sessão principal.
6. **Segunda rodada, avaliação cega, em paralelo.** Cada jurista avalia os outros três pareceres de jurista, e o conselheiro de fora avalia os quatro. Cada parecer de jurista recebe quatro notas. Calcule a média por letra. O parecer do conselheiro de fora não recebe nota, porque os critérios jurídicos o reprovariam por construção, e vai ao presidente como teste final de compreensão do cliente.
7. **Presidente.** Envie ao `conselho-presidente` a questão neutra, o dossiê, os cinco pareceres com a autoria revelada e a tabela de notas.
8. **Testar a via no decisor.** Envie a recomendação do presidente e o dossiê ao decisor simulado da instância escolhida: `servidor-chefe-inss` para requerimento, exigência ou revisão no INSS; `conselheiro-junta-de-recursos` para recurso ordinário; `conselheiro-camara-de-julgamento` para recurso especial; `juiz-catanduva` para ação na Subseção de Catanduva. Fora dessas instâncias, ou em decisão de gestão do escritório, pule a etapa e diga por quê em uma linha. Se o decisor prever derrota, devolva ao presidente o relatório do decisor uma única vez, para manter ou trocar a via.
9. **Entregar.** Apresente ao titular o veredito do presidente na íntegra, no formato de resposta sobre caso (recomendação na primeira linha, o que fazer em lista e o risco principal) e, abaixo, a tabela de notas e a previsão do decisor com a lista do que mudaria o resultado. O próximo passo nomeia a skill que redige o ato: `base-recurso-crps-peca-enxuta` ou `recursos-superiores-crps` no CRPS, `requerimento-administrativo-inss` ou `inicial-inss` no INSS, `inicial` ou `peticao-previdenciaria` em juízo, e a peça segue a cadeia de revisão do escritório. Os cinco pareceres vão em anexo ou recolhidos, nunca antes do veredito.

## Peça pronta

Por decisão do titular (26/12/2026), o conselho examina toda peça depois da `base-revisao-peticao-aprofundada` e antes da conversão em .docx. Os revisores já conferiram o texto. O conselho responde a outra pergunta: **a peça, como está, é a melhor decisão para o cliente neste momento?** As opções são protocolar como está, ajustar antes do protocolo, aguardar prova que falta ou mudar o pedido, a tese ou a via.

Seguem-se as etapas 4 a 7 do Procedimento, com estas diferenças.

1. **Dossiê.** Os quatro juristas recebem o `peca.md`, o `peca.dossie.md`, o `peca.controversia.md`, o relatório da revisão, a data-limite e, se houve conselho antes da redação, o veredito anterior. O `analista-cnis` e o `medico-*` não rodam de novo quando o parecer já existe. O `conselho-de-fora` recebe, colados na mensagem, apenas a abertura e os pedidos.
2. **Pergunta de cada um.** Do contra: que efeito irreversível o protocolo desta peça produz (coisa julgada, preclusão, renúncia, DIB pior)? Do zero: o pedido corresponde ao melhor direito que os fatos permitem? Expansionista: que pedido, período ou DIB ficou de fora? De fora: o segurado entenderia o que se pede e por quê? Executor: a peça pode ser protocolada agora, neste foro, com estes documentos e neste prazo?
3. **Fora do exame.** Redação, gramática, formatação, citação e contestação provável já foram examinadas. Achado já tratado no relatório da revisão não se repete. O conselheiro sem achado novo diz isso em uma linha.
4. **Decisor.** A etapa 8 se dispensa quando a revisão já simulou o julgador.
5. **Destino do veredito.** O ajuste que não muda tese, pedido, via nem fato se aplica no `peca.md`, sem perguntar, e a peça não termina maior, salvo elo ausente. A mudança de tese, de pedido ou de via e a espera por prova voltam ao titular, com a recomendação e o prazo, e a peça se entrega como minuta.
6. **Registro.** O veredito se grava em `peca.revisao.md`, no bloco VEREDITO DO CONSELHO, com a recomendação, os ajustes aplicados e a questão ao titular. A mensagem ao titular traz o veredito em até três linhas.

O conselho roda uma única vez por peça. Apenas o titular o dispensa, e a dispensa se registra no mesmo bloco (`VEREDITO DO CONSELHO: dispensado pelo titular`).

## Regras

- Quem convoca o conselho é a sessão principal, porque subagente não dispara outro agente. Delegar a orquestração inteira a um subagente faz um único modelo simular os cinco papéis, e a avaliação deixa de ser cega. Se o tipo `conselho-*` ainda não estiver registrado na sessão, dispare `general-purpose` com a instrução de ler o arquivo do agente em `agents/` e assumir o papel.
- O conselho decide com o que recebe. Dado que falta vira o próximo passo do veredito, e não suposição.
- A sessão principal não reescreve o veredito para aproximá-lo da preferência do titular. Se discordar, registre a discordância em uma frase separada e diga o fundamento.
- Decisão sobre caso de cliente identificado termina com `registrar_analise` no CRM, com título curto e o veredito completo.
- Antes de qualquer peça decorrente do veredito, toda citação [NÃO CONFIRMADO] passa pela conferência na fonte oficial, e a peça segue a peticao-previdenciaria.
- Custo. São doze chamadas de agente por conselho (cinco, cinco, o presidente e o decisor), treze quando o decisor prevê derrota, além do `analista-cnis` e do `medico-*` quando o dossiê os exige. O teste de 23/12/2026, com doze chamadas, consumiu cerca de 2 milhões de tokens e sete minutos. Para questão pequena, reversível ou de resposta normativa direta, responda sem o conselho e diga por quê em uma linha.
- Precedente ou artigo citado por conselheiro sai [NÃO CONFIRMADO] até a conferência na fonte oficial, conforme o protocolo operacional do escritório.

## Três pilares

O texto que sai daqui demonstra cada afirmação com a prova ou a norma. Ele convence porque começa pela conclusão e pela providência, na linguagem de quem lê, conforme o `PADRAO-DE-ESCRITA.md` da `base-protocolo-operacional-escritorio`. A língua se confere pela `revisao-gramatical`.
