---
name: alerta-juizo-catanduva
description: "Alerta prévio sobre o entendimento do juízo federal de Catanduva/SP (JEF e Vara), por assunto, antes de requerer ao INSS, ajuizar ou redigir. Use SEMPRE que o cliente for de Monte Alto, Vista Alegre do Alto, Pirangi, Catanduva ou região e o assunto for LTCAT, PPP, ruído, calor, químico, biológico, EPI, categoria profissional, vigilante, contribuinte individual, perícia técnica, empresa encerrada, reafirmação da DER, incapacidade, DII, acréscimo de 25%, auxílio-acidente, BPC, renda per capita, auxílio-reclusão, pensão, união estável, rural, boia-fria, autodeclaração, idade híbrida, CTPS, pessoa com deficiência, salário-maternidade, MEI em atraso, atividades concomitantes, isenção de imposto de renda, contribuição acima do teto, exigência do INSS ou prévio requerimento. Use também quando o titular perguntar o que o juiz de Catanduva entende ou exige sobre um assunto, e na triagem, no requerimento, na inicial e na especificação de provas. Informa o que o juízo exige, o que falta obter e como escrever o ponto."
---

# Alerta do juízo de Catanduva

Onda 226, 26/12/2026. O titular determinou que o entendimento do juízo lhe seja comunicado quando o assunto for tratado e, sobretudo, antes do ajuizamento. A skill `base-juizo-catanduva` ensina como o juízo escreve e decide. Esta informa, por assunto, o que ele exige e o que se providencia antes.

## O peso do alerta

**O entendimento do juízo é parâmetro, e não verdade absoluta.** O que prevalece é o TRF3, no processo da Vara, e as Turmas Recursais, no processo do JEF. O alerta previne a perda evitável e nunca basta para descartar o direito. Antes de aconselhar o não ajuizamento, consulte `base-juizo-catanduva/references/TRF3-RECURSAIS-CRPS.md`, que compara o juízo, os tribunais e o CRPS por tema e indica a via mais favorável.

## Quando o alerta é obrigatório

1. **Consulta ou análise** de caso com foro em Catanduva. O alerta do assunto vem na própria resposta.
2. **Triagem e requerimento ao INSS**. O alerta orienta o documento a pedir, porque o que não passa pelo INSS retorna como extinção.
3. **Antes de redigir a inicial**. O item crítico em aberto se comunica ao titular antes da redação, que prossegue com a lacuna registrada. O titular decide se ajuíza.
4. **Especificação de provas e manifestação sobre laudo pericial**. O alerta indica a prova que o juízo admite.

Fora de Catanduva, a skill não se aplica. Ação acidentária corre na Justiça Estadual. Mandado de segurança sobre o processo no INSS segue `ms-competencia-autoridade-coatora`, seção 2.4.

## Formato do alerta

O alerta tem até cinco linhas por assunto e entra fora da peça.

> **Alerta de Catanduva: [assunto].**
> O juízo exige: [requisito].
> Neste caso: [o que consta dos autos ou da pasta e o que falta].
> Antes de ajuizar: [providência, com quem a cumpre].
> Em recurso ou no CRPS: [posição mais favorável, se houver].

Sem lacuna, basta uma frase: "Catanduva: requisito de [assunto] atendido por [documento]". Assunto fora do índice recebe "Catanduva: [assunto] sem registro no levantamento". Não se dispara alerta de assunto alheio ao caso.

**Registro obrigatório na peça (Onda 234).** Em peça endereçada a Catanduva, os alertas se gravam no mapa `peca.controversia.md`, sob o título ALERTA DE CATANDUVA, antes da redação. O `md2docx.js` não gera o .docx sem esse bloco. A trava confere que o alerta foi feito, e não que o requisito esteja atendido: o requisito em aberto fica registrado, e o titular decide se ajuíza.

## Alerta principal: LTCAT

**O juízo não exige o LTCAT em toda ação. Exige-o quando o PPP omite o dado que decide ou deixa dúvida sobre ele.** O PPP completo, lastreado em laudo, é a prova normal do período posterior a 28/04/1995. Antes dessa data, a categoria profissional dispensa o laudo, e o ruído exige medição em qualquer época.

Peça o LTCAT antes de ajuizar em qualquer destas situações.

1. Ruído posterior a 18/11/2003 com técnica descrita como "decibelímetro" ou apenas "dosimetria", sem NHO-01 ou NR-15. Um período de 92 dB, de 2005 a 2011, foi negado por isso, "tampouco havendo LTCAT juntado aos autos que pudesse suprir essa lacuna". Período de 94 dB com NHO-01 foi reconhecido. A Vara aceitava a "dosimetria" sem norma até o início de outubro de 2025; a recusa foi localizada desde 17/10/2025. Até 18/11/2003, a dosimetria sem norma ainda foi aceita em sentenças de 10 e 12/2026.
2. Calor sem IBUTG ou, no período recente, sem a NHO-06 e a taxa metabólica.
3. Agente químico descrito de forma genérica ("óleo", "graxa", "hidrocarbonetos"), sem o componente.
4. PPP sem responsável técnico, sem o nível do agente ou com datas ou lotação divergentes.
5. Contribuinte individual, que não tem empregador a emitir o PPP. O juízo reconheceu período com LTCAT e ruído medido.

**Ordem das providências.** Pedir à empresa a retificação do PPP e a cópia do LTCAT, por escrito, com o campo e o período de cada falha e com prova do recebimento (`retificacao-ppp/references/ENVIO-E-PROVA.md`). Mensagens antigas e genéricas não bastaram ao juízo. Levar os dois ao INSS em requerimento, novo se o anterior já terminou. Ajuizar depois. Quando a empresa se recusa, a prova da recusa acompanha a inicial, que requer o ofício à empregadora, único meio de instrução que o juízo costuma deferir. A discussão sobre o conteúdo do PPP o juízo remete à Justiça do Trabalho, pela ação de `base-rt-ajuizamento-vinculo-previdenciario/references/ACAO-RETIFICACAO-PPP.md`, proposta antes da ação previdenciária.

**Efeito de ajuizar sem o documento.** O período é negado por falta de prova, ou o capítulo é extinto quando o INSS pediu o documento em exigência e ele não foi entregue. O LTCAT juntado apenas em juízo, quando admitido, leva os efeitos financeiros à citação. Em um caso, a 9ª Turma do TRF3 reformou a extinção parcial, porque "a apresentação, na via judicial, de documento de atividade especial não apresentado no procedimento administrativo não caracteriza falta de interesse de agir". O julgado serve ao recurso, e não à decisão de ajuizar sem o documento.

**Base.** "LTCAT" aparece em 263 sentenças de 12 meses, com 135 parciais, 54 improcedentes, 24 extintas e 16 procedentes. A contagem mede a sentença inteira, e não o capítulo do laudo.

## Índice dos alertas

Localize o assunto e leia a seção correspondente em `references/ALERTAS-REQUERIMENTO-E-TEMPO.md` (seções 1 a 4) ou em `references/ALERTAS-BENEFICIOS.md` (seções 5 a 14). Cada seção traz o entendimento, a providência e a redação para a peça.

| Assunto | O que evita a perda | Seção |
|---|---|---|
| Requerimento, exigência e formulário do Meu INSS | Mesmos períodos e provas no INSS e em juízo; campos "especial" e "rural" assinalados | 1 |
| Ruído, calor, químico, biológico, EPI e categoria | Técnica, nível, componente e eficácia do EPI conferidos no PPP | 2 |
| Empresa encerrada e perícia técnica | Tentativa provada junto à empresa ou aos sócios, falha do PPP por período e tarefas descritas | 3 |
| Reafirmação da DER | Pedido expresso e contribuição no valor mínimo | 4 |
| Incapacidade, DII e falta à perícia | Relatório datado do dia da DCB; ausência à perícia faz coisa julgada | 5 |
| Acréscimo de 25% | Requerimento próprio e espécie por incapacidade permanente | 6 |
| Auxílio-acidente | Redução para a função habitual medida em exame funcional | 7 |
| BPC | Renda do cônjuge, despesas provadas e avaliação social | 8 |
| Auxílio-reclusão | Média dos 12 meses calculada e vínculo anterior à prisão | 9 |
| Pensão e união estável | Documento dos 24 meses anteriores ao óbito | 10 |
| Rural, CTPS e idade híbrida | Documento da época para cada período e híbrida pedida pelo nome | 11 |
| Pessoa com deficiência | Soma das pontuações abaixo de 7.585; nenhuma concessão em 12 sentenças | 12 |
| Salário-maternidade | Contribuição em dia antes do parto | 13 |
| Matérias acolhidas e pouco exploradas | Isenção de IR, restituição acima do teto e concomitantes | 14 |

## Como o entendimento entra na peça

1. A peça demonstra o requisito que o juízo exige, com o dado, a página e o ID do documento. Não atribui entendimento ao juiz nem escreve "este juízo exige".
2. A redação sugerida nas referências é modelo do escritório, com lacunas entre colchetes. Lacuna sem documento não se preenche. Volta como item de "Falta".
3. Sentença do próprio juízo se cita apenas depois de aberta no DJEN ou no PJe, com número, data e link, pela `pesquisa-jurisprudencia-chrome`. Este repositório não guarda número de processo.
4. O ponto adverso se informa ao titular, fora da peça. A peça não o antecipa quando os autos não o trazem.
5. Precedente segue a situação do `base-precedentes-catalogo-vinculantes`. O que constar como [NÃO CONFIRMADO] fica fora do corpo da peça.

## Limites

O levantamento reúne sentenças de 26/12/2025 a 26/12/2026. As contagens abrangem todas as sentenças localizadas pela frase do tema. O fundamento vem da leitura integral de um conjunto menor. Entendimento lido em uma única sentença está assinalado e serve de cautela, e não de regra. O juízo tem mais de um modelo de texto, e a distribuição não se prevê. Assunto fora do índice recebe "sem registro no levantamento" e se pesquisa no MCP `iurisprudencia`, pelo método de `base-juizo-catanduva/references/TEMAS-DJEN-2026-12.md`. A medição se repete a cada semestre.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

**Ferramentas do `iurisprudencia` para esta skill (Onda 227).** `buscar_comunicacoes_djen` com `tribunal` `TRF3` e `orgao` igual a `vara federal de Catanduva` confere se o alerta continua atual. Mapa completo em `pesquisa-jurisprudencia-chrome/references/MCP-IURISPRUDENCIA-MAPA.md`.

## Posição de cada instância (tabela do caso)

Em todo caso com período especial, entregue ao titular a tabela com a posição do INSS, do CRPS, de Catanduva, das Turmas Recursais, da TNU, STJ e STF e do TRF3 sobre cada período e agente. O roteiro e o programa que a monta a partir da matriz estão em `auditoria-ppp/references/TABELA-DO-CASO.md`. A tabela é interna e não entra na peça.

## Três pilares

Esta skill serve à demonstração do direito e indica, antes da peça, a prova que o juízo exige. Na peça, a `convencimento-juridico` escolhe qual fundamento abre, a `peticao-previdenciaria` conduz a redação e a `revisao-gramatical` confere a língua.
