# Manual único de redação da peça

Vale para toda peça do escritório, judicial ou administrativa. Em conflito com outra regra de redação do plugin, prevalece este arquivo. A voz se calibra pelos pares de `REDACAO-POR-ESPECIE.md`, escritos pelo titular.

A correção da língua (vírgula, crase, concordância, regência, ambiguidade e ligação entre parágrafos) é conferida pela skill `revisao-gramatical`, que não altera as regras deste manual.

## Os três pilares

"Nós precisamos demonstrar o direito, ter um português correto e sermos convincentes." (titular, 26/12/2026)

| Pilar | O que exige | Onde se confere |
|---|---|---|
| Demonstração do direito | Cada pedido com fato, prova, conta e norma | Mapa da controvérsia (`peca-fato-controvertido`) e agente `revisor-cadeia-do-pedido` |
| Português correto | Frase completa, sem erro nem ambiguidade | `revisao-gramatical` |
| Convencimento | Fundamento e prova escolhidos para a dúvida de quem decide | `convencimento-juridico` |

A peça sai quando atende aos três. A falta de um não se compensa com outro. O texto correto e bem escrito que não demonstra o direito perde, e o direito demonstrado sobre ponto que ninguém discute não convence.

## 1. O leitor

O julgador tem poucos segundos. Ele lê os títulos e a primeira frase de cada seção e decide se continua. A peça serve quando, nessa passada, ele entende **o que se pede, o que está em disputa e por que o pedido procede**. Depois disso, cada parágrafo precisa ser compreendido em uma única leitura, sem voltar atrás e sem procurar informação em outro lugar.

A peça cansa menos pelo tamanho do que pela **densidade**. Data, ID, artigo e trecho entre aspas são interrupções. Quatro delas numa frase escondem o argumento, ainda que todas sejam verdadeiras. Conferir tudo é trabalho do redator, e a peça recebe apenas o que decide.

## 2. O plano, antes da primeira linha

O mapa `peca.controversia.md` (skill `peca-fato-controvertido`) traz, para cada pedido, cinco linhas em palavras comuns.

1. **Pedido.** O que se quer, desde quando.
2. **Fato.** O que aconteceu e decide a questão.
3. **Prova.** O documento que demonstra esse fato, de preferência um, no máximo dois.
4. **Conta.** O cálculo, com as parcelas e o total, ou "não há".
5. **Conclusão.** Por que o fato provado preenche o requisito que foi negado.

Se as cinco linhas não convencem, a peça também não convencerá. Falta prova, fato ou raciocínio, e a solução não é escrever mais.

## 3. A abertura

O primeiro parágrafo de mérito diz, em duas a quatro frases de linguagem comum, quem é a parte pelo que ela faz, o que aconteceu, o que foi negado e por que o pedido procede. Não leva lei, ID, número de benefício nem CID, e leva no máximo um número. Escreve-se por último. Não começa por "Trata-se de" nem por "Em síntese".

## 4. O ponto controvertido

Cada ponto recebe uma subseção, na ordem do mais forte para o mais fraco, salvo a preliminar, que vem antes do mérito. São quatro movimentos, em geral em dois a quatro parágrafos.

1. O que a decisão, o laudo ou o INSS afirmou.
2. O fato que contraria essa afirmação e a prova que o demonstra.
3. O que esse fato significa para o requisito, dito com verbo simples.
4. A consequência, uma vez. A conclusão não volta em outra seção.

**O fundamento que basta.** Antes de redigir, escolhe-se o fundamento que, sozinho, faria o julgador decidir a favor. Ele abre a subseção e recebe o espaço. A escolha se faz pela skill `convencimento-juridico` e consta do mapa. O segundo entra se for independente do primeiro, isto é, se o pedido ainda procederia caso o primeiro fosse rejeitado. O que apenas reforça sai. Cinco razões do mesmo tamanho parecem cinco razões fracas, e o leitor não sabe qual decide.

Quando a decisão recorrida tem vários fundamentos e cada um a sustentaria, todos são enfrentados, os principais em um parágrafo cada e os demais reunidos em um só. Mesmo assim, a subseção não passa de seis parágrafos. Se passar, há mais de um ponto controvertido, ou há reforço a retirar.

## 5. O que entra e o que sai

| Elemento | Entra | Sai |
|---|---|---|
| Fato | o que muda a decisão | histórico que não será usado no argumento |
| Documento | o que decide o ponto; os convergentes, reunidos em uma frase | o inventário, um parágrafo por documento, o documento que repete outro |
| ID | uma vez por ponto, na frase em que o documento é usado como prova, com a página se o arquivo for longo | a repetição a cada menção; IDs de peças do processo que ninguém discute |
| Emitente, registro, página | quando a autoria ou o local exato é discutido, ou quando o documento é longo | nos demais casos |
| Data | a que define direito, termo inicial ou ordem dos fatos | as outras; "durante o benefício" e "meses antes da perícia" informam melhor |
| Transcrição | quando as palavras exatas decidem, no máximo uma por parágrafo | o mosaico de fragmentos entre aspas; diz-se com palavras próprias |
| Lei | o dispositivo do requisito negado, por remissão; transcrito apenas quando se discute o seu texto | artigo de rito (salvo quando o vício processual é o próprio ponto), artigo que todos conhecem, segundo artigo para a mesma conclusão |
| Precedente | um por pedido, quando a tese depende dele | os demais, que vão para a planilha do caso |
| Tabela | para comparar períodos, valores ou decisões, com dados que a prosa não repete | a que resume o texto ao lado |
| Prequestionamento | uma frase, no recurso ou nos embargos que o exigem | a lista de dispositivos |
| Incontroverso | uma frase que o registra | seção, demonstração ou lei |
| Exigência formal (cabimento, gratuidade) | uma frase, quando o rito exige | seção própria sem controvérsia |
| Tempestividade | quando ela própria é o ponto controvertido | nos demais casos, com a data da intimação e a contagem do prazo |

**Prazo e tempestividade não integram a peça nem a revisão.** O titular controla os prazos (decisão de 26/12/2026). A peça não traz seção, frase, data de intimação nem contagem para demonstrar que é tempestiva. O fluxo não calcula data-limite, e nenhum revisor, conselheiro ou decisor simulado aponta a ausência como falha. A matéria entra apenas quando é ela o ponto controvertido, como no recurso não conhecido por intempestividade, na relevação do art. 112 do Regimento Interno do CRPS ou no recurso intempestivo do INSS. Decadência e prescrição são direito material e continuam no exame. Regra de outra skill, agente ou modelo que exija tempestividade na peça não se aplica.

**Na dúvida, sai.** O que saiu fica no mapa e volta em uma frase se a revisão demonstrar que o pedido perdeu sustentação. Não saem o fato, a prova, o requisito e a conta do próprio ponto controvertido, nem a proteção dos efeitos financeiros (Tema 1124/STJ).

A vedação de inventar continua absoluta. O que entra é conferido nos autos. A marca [CONFERIDO] acompanha o precedente na minuta e sai na versão de protocolo.

## 6. A frase e o parágrafo

- Sujeito, verbo e complemento, nessa ordem. Quem fez aparece antes do que foi feito.
- Uma ideia por frase, em geral de 12 a 25 palavras. Acima de 30, dividir.
- Nada extenso entre o sujeito e o verbo. A ressalva vai para outra frase ou sai.
- O sujeito é nomeado. "Ela própria", "a mesma" e "aquele período" obrigam o leitor a voltar.
- O substantivo que exige complemento leva o complemento, também no título. Cessação de quê, recuperação de quê, alteração de quê, critério para quê, diferença entre o quê. A omissão do complemento nominal (elipse) obriga o leitor a deduzir o objeto, e cortar palavras não autoriza cortá-lo. A segunda menção pode trocar o complemento por pronome claro ("essa avaliação"), nunca suprimi-lo.
- Verbo no lugar do substantivo abstrato. "O perito não examinou o ultrassom", e não "ausência de exame do ultrassom pelo perito".
- Afirmação direta no lugar da dupla negação.
- Parágrafo de um raciocínio, com duas a quatro frases e até 65 palavras. A primeira frase diz o assunto, e a última pode ser curta.
- Conectivo apenas onde há relação lógica (Contudo, Porque, Assim, Além disso). Parágrafo que segue a ordem dos fatos dispensa conectivo.
- Frases curtas em sequência, sem ligação de sentido, também cansam. Quando uma explica a outra, elas se unem.

**Teste da voz alta.** A frase que precisa de duas leituras é reescrita do zero, a partir da pergunta "o que quero dizer ao juiz?".

## 7. O que convence

A ordem de causa e consequência, o fato específico, o argumento mais forte primeiro e o que o INSS já reconheceu usado como premissa. A limitação é descrita pela tarefa que a pessoa deixou de fazer. O adjetivo de intensidade, a acusação e a fórmula vazia ("é cediço", "resta claro", "senão vejamos") saem.

Refuta-se apenas o argumento que já consta dos autos. A defesa que o INSS não apresentou não é mencionada nem prevista ("nem se diga que", "o INSS sustentará"), e a fragilidade se resolve com prova.

## 8. Os pedidos

Cada pedido corresponde a um ponto demonstrado, com a providência, o benefício e o termo inicial. Não traz argumento novo. O artigo entra apenas quando dá nome à providência, como a diligência do art. 938, § 3º, do CPC, e na gratuidade e no valor da causa. O subsidiário diz em que hipótese se aplica. O pedido que o texto não sustentou sai, ou o texto é completado. A exceção é o pedido da petição inicial apenas mantido em peça intermediária, que se registra em uma frase, sem nova demonstração.

## 9. Exemplo

Situação hipotética de recurso contra sentença de improcedência.

**Antes, 89 palavras.** "Em 02/06/2026, antes da perícia, a Parte Autora juntou o relatório médico de 28/05/2026 (ID 111) e o exame de 25/05/2026 (ID 112), com VHS de 98 mm para referência de até 20 mm, e requereu, na petição de ID 110, que o perito tivesse ciência dos documentos. Ocorre que o laudo pericial de 06/07/2026 (ID 113, págs. 5 e 6) não os menciona, em desacordo com os arts. 473, IV, e 477, § 2º, do CPC, embora registre que a doença 'demanda acompanhamento', o que evidencia a lacuna."

**Depois, 50 palavras.** "O perito não examinou a prova mais importante do processo. O exame de sangue feito semanas antes da perícia indicava inflamação quase cinco vezes o limite de referência (ID 112). O laudo pericial não menciona esse resultado nem explica como a Parte Autora poderia trabalhar com a doença em atividade."

O segundo texto diz menos coisas e prova mais. A data, o segundo documento, a petição e os artigos não mudavam a decisão.

## 10. Vocabulário e registro

Registro formal com palavras comuns. A parte é "a Parte Autora" (Recorrente no CRPS, Impetrante no mandado de segurança, Exequente no cumprimento), e o INSS é "a Autarquia Federal" depois da primeira menção. O documento conserva o nome que o identifica ("laudo pericial", "carta de concessão"), sem repetir número, data ou emitente. O termo técnico não muda ao longo da peça.

| Evitar | Usar |
|---|---|
| só; ficou nos motivos; mostra | apenas; constou apenas dos motivos; indica |
| chega a 85 pontos; está fora do rol | alcança 85 pontos; não integra o rol |
| levou ao INSS; deu entrada; o recurso chegou | apresentou ao INSS; requereu; o recurso foi interposto |
| pediu; falou; achou; entrou com a ação | requereu, pleiteou ou solicitou; afirmou; concluiu; ajuizou a ação (verbo de cada ato na `revisao-gramatical`) |
| outrossim; exordial; restou comprovado; sendo que; é cediço que | além disso; petição inicial; o documento comprova; ponto ou "e"; nada (lista em "Vício forense" da `revisao-gramatical`) |
| o artigo manda; começou na roça | o artigo determina; iniciou o trabalho rural |
| a exigência; emitiu exigência (na primeira menção de cada tópico) | a exigência do INSS; o INSS emitiu carta de exigência |
| o requerimento; o pedido (na primeira menção) | o requerimento administrativo |
| livra do fator; lançou; tempo estadual | afasta o fator; computou; tempo de contribuição estadual |
| a Junta; a Câmara | a Junta de Recursos; a Câmara de Julgamento |
| posto que (causal); nada obstante; NCPC | porque; embora; CPC |
| a cessação; a recuperação; a alteração posterior à perícia | a cessação do benefício; a recuperação da capacidade laborativa; a alteração da incapacidade posterior à perícia |
| critério idôneo; a diferença entre as avaliações | critério idôneo para afastar a incapacidade; a diferença entre essa avaliação e o exame atual |

Em Catanduva, o vocabulário do juízo (`base-juizo-catanduva`) orienta a escolha do termo técnico, e não a imitação do tamanho ou da estrutura da sentença.

## A mesma peça em todos os ritos

| Peça | Páginas | O que se transcreve, quando as palavras decidem |
|---|---|---|
| Petição inicial | 7 | documento e decisão do INSS |
| Mandado de segurança | 5 | ato coator |
| Recurso inominado, apelação, contrarrazões, réplica | 4 | sentença ou contestação |
| Recurso ao CRPS, manifestação sobre laudo pericial | 3 | decisão administrativa ou laudo pericial |
| Embargos de declaração | 2 | o trecho da decisão e o ponto omitido |
| Petição comum, memorial | 1 a 2 | nada |

A página é o limite esperado, e a maioria das peças fica abaixo dele. A página é regra, e não verdade absoluta. A peça com várias teses excede o limite apenas na medida que cada tese exige, e o excesso e o motivo se informam ao titular na entrega, fora da peça. No CRPS e no INSS a linguagem é ainda mais simples, e o artigo entra apenas quando a decisão contrariou norma expressa.

## Leitura final

1. Os títulos e as primeiras frases, lidos sozinhos, explicam o caso?
2. Cada parágrafo é compreendido em uma leitura?
3. Cada ID, data, artigo e aspas que restou muda a decisão?
4. Alguma conclusão aparece duas vezes?
5. Cada pedido tem fato, prova e razão no texto, sem salto?
6. Cada substantivo que pede complemento (cessação, recuperação, alteração, critério, diferença) traz o complemento, inclusive nos títulos e fora das transcrições?
7. O fundamento que abre responde à dúvida de quem decide, registrada no mapa?
