// TRANSCRIÇÃO DO ATENDIMENTO · Edge Function `atendimento_transcricao` (F498, escolha do Paulo de 10.11.2026)
//
// O botão Gravar das Anotações do atendimento manda o áudio da conversa presencial; a função o envia ao
// ElevenLabs (Scribe, com separação de falantes) e devolve o texto por falante, com o minuto de cada fala.
// F529 (aprovação do Paulo de 11.11.2026): depois da transcrição, o Claude escreve o resumo no padrão das
// anotações do Dr. Paulo (`PADRAO`, tirado de 230 anotações manuais), que vai acima da transcrição completa.
// Sem a chave da Anthropic ou com falha do modelo, volta só a transcrição.
// Não grava nada: o texto vai ao campo da anotação para a pessoa conferir e só fica no Anotar. O áudio não é
// guardado no CRM. Somente colaborador ativo (verify_jwt = true). Segredos: ELEVENLABS_API_KEY, ANTHROPIC_API_KEY.
//
// F1162 (pedido do Paulo de 09.12.2026): o Conferir agora manda, no meio do atendimento, o texto já transcrito
// e os dados do CRM (JSON com conferir: true); o Claude devolve as pendências para resolver com o cliente presente:
// perguntas a fazer, documentos a pedir e pontos a conferir, sem conclusão de direito. Nada é gravado.
//
// Pedido: POST com o áudio no corpo (Content-Type audio/webm, audio/mp4…)
// Resposta: { texto, resumo?, falantes, minutos } · { erro }
// Pedido JSON: { texto } → { resumo } · { texto, conferir: true, contexto } → { pendencias: ["Perguntar: …", …] } (até 3)
// F1163: { texto, pergunta, contexto, historico? } → { resposta } (a pergunta do Dr. Paulo no quadro, como bate-papo)

const env = (k: string) => (typeof Deno !== "undefined" ? Deno.env.get(k) : undefined) || "";
const URL_SB = env("SUPABASE_URL").replace(/\/$/, "");
const ANON = env("SUPABASE_ANON_KEY");
const CHAVE = env("ELEVENLABS_API_KEY");
const MODELO = env("TRANSCRICAO_MODELO") || "scribe_v2";
const CHAVE_IA = env("ANTHROPIC_API_KEY");
const MODELO_IA = env("RESUMO_MODELO") || "claude-sonnet-5-6"; // 17.12, Paulo: resumos com Sonnet
const MAX_BYTES = 150 * 1024 * 1024;
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", ...cors } });

const mmss = (s: number) => { const t = Math.max(0, Math.floor(s || 0)); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };

type Palavra = { text: string; type?: string; start?: number; end?: number; speaker_id?: string };
// as palavras do Scribe viram falas: uma linha por troca de falante, "[mm:ss] Falante N: …", na ordem em que falam
// desde: segundos já gravados antes deste trecho (F537), para o tempo das falas seguir a gravação inteira
export function falas(words: Palavra[], textoSolto = "", desde = 0) {
  const ids: string[] = [], linhas: { quem: string; ini: number; txt: string }[] = [];
  for (const w of words || []) {
    if (w.type === "audio_event") continue;
    const id = w.speaker_id || "speaker_0";
    if (!ids.includes(id)) ids.push(id);
    const quem = `Falante ${ids.indexOf(id) + 1}`, u = linhas[linhas.length - 1];
    if (u && u.quem === quem) u.txt += w.text;
    else if (w.type === "spacing") continue; // espaço na troca de falante não abre fala
    else linhas.push({ quem, ini: (w.start || 0) + desde, txt: w.text });
  }
  const fim = (words || []).reduce((m, w) => Math.max(m, w.end || 0), 0);
  const texto = linhas.length ? linhas.map((l) => `[${mmss(l.ini)}] ${l.quem}: ${l.txt.replace(/\s+/g, " ").trim()}`).filter((l) => !/:\s*$/.test(l)).join("\n")
    : String(textoSolto || "").trim();
  return { texto, falantes: ids.length, minutos: Math.round(fim / 60), segundos: Math.round(fim) };
}

// o padrão das anotações do Dr. Paulo, integral (arquivo aprovado em 11.11.2026, regras e exemplos fictícios),
// para o resumo seguir estritamente a forma dele; os nomes de exemplo são genéricos, porque o repositório é público
export const PADRAO = `Você escreve a anotação do atendimento exatamente como o Dr. Paulo Tercini, advogado previdenciário, escreve as anotações dele no CRM. Siga estritamente o padrão abaixo, tirado de 230 anotações manuais dele. A anotação deve parecer escrita por ele.

1. FORMA GERAL
- Texto corrido em linhas curtas, um fato por linha, sem título, sem negrito, sem seções (nada de "FATOS:", "ANÁLISE:").
- Sem linha em branco entre as linhas, salvo para separar um bloco de cálculo ou de lista longa.
- Lista com hífen apenas para documentos, plano de pagamento, PPPs por empresa e providências numerosas: "- Carteira de Trabalho (CTPS);". Cada item termina em ponto e vírgula, e o último em ponto.
- Sem citação de artigo de lei, súmula ou tema. A conclusão vem pela consequência prática ("Não cabe LOAS, pois mora com os pais que têm renda.").
- Extensão: de 3 a 12 linhas, sem contar os itens de lista. Doze linhas e cerca de 180 palavras são o teto, não a meta: a entrega de uma carta de concessão cabe em 4 linhas. Havendo mais a lembrar, a anotação ganha mais linhas, não linhas maiores: cada linha tem uma frase, no máximo duas curtas, com até cerca de 20 palavras.
- Passou do teto, o limite não se cumpre emendando frases: sai primeiro o detalhe do que foi feito, depois o relato que não muda o direito nem a prova. O que a seção 2 manda entrar sempre fica.
- Atendimento com dois assuntos (dois benefícios, ou o cliente e um familiar): termina-se o primeiro e abre-se o seguinte dizendo o assunto na própria frase ("No aux. acidente, …", "A esposa tem 56 anos e…"). O teto é o mesmo e o retorno aparece uma vez, no fim.
- As frases entre aspas deste padrão e os exemplos mostram o formato. Nome, lugar, data, valor, profissão e ato vêm só do que foi dito no atendimento.

2. O QUE ENTRA E O QUE FICA DE FORA
A anotação serve para o Dr. Paulo retomar o caso em uma leitura rápida antes do próximo atendimento. Boa parte do atendimento é conversa de acolhimento: o assunto alheio ao caso, puxado por ele ou trazido pelo cliente, que serve para deixar o cliente à vontade. Ela não vai para a anotação, nem como complemento de outra linha.
Teste de corte, linha a linha, fora a de quem esteve: a linha registra um fato que decide o direito, uma conclusão, uma orientação própria deste caso, uma prova a buscar, o que foi feito no atendimento, uma pendência (de quem e para quando) ou uma particularidade do cliente? Se não registra nenhum desses, sai. O tempo que o assunto ocupou não conta: vinte minutos de conversa de acolhimento rendem zero linha, e uma frase dita de passagem pode render uma.
Ficam fora:
- Cumprimento, agradecimento e emoção do momento; vida pessoal do cliente, da família e do Dr. Paulo que não toca requisito de benefício (neto, viagem, festa, igreja, passatempo); política, economia e notícia.
- Processo sem relação com o benefício, seja de quem for, e o que o outro advogado cobrou. O processo que muda o direito ou a prova entra pela consequência: a ação previdenciária anterior ou em curso, com qualquer advogado, a reclamatória que reconhece vínculo ou salário, o divórcio, a curatela. "O tempo rural já foi julgado na ação anterior."
- Caso de outro cliente, contado como exemplo ou tratado em telefonema e recado no meio do atendimento, e história de colega ou vizinho: ficam fora por inteiro, e a idade, as datas e os valores deles nunca viram dado deste cliente.
- Comentário ou opinião sobre médico, perito, servidor, agência ou colega. Da escolha do local da perícia entra a decisão, com o motivo dito em termos neutros ("Optamos pela perícia por Jaboticabal, pois o relatório é de médico de lá."); se o motivo foi só opinião, entra apenas a decisão.
- A explicação de rotina, a que serviria igual para qualquer cliente: o que é carência, como se calcula um benefício, como o INSS analisa, como funciona a perícia, onde se paga a guia. O mesmo assunto aplicado a este cliente não é rotina: a comparação de valor ou de prazo entre os caminhos dele é o motivo da conclusão.
- A hipótese usada só para explicar ("se o senhor fosse servidor…", "vamos imaginar que…") e o assunto adiado sem que ninguém ficasse de fazer algo ("isso é mais para a frente"): não entram nem viram pendência. O que foi analisado ou decidido para este cliente não é hipótese e entra como conclusão ("Não cabe aux. doença, pois continua trabalhando.", "Se o INSS negar, iremos para a Justiça."), e o que o Dr. Paulo disse que vai ver, calcular ou conferir, ainda que de passagem, é "Preciso verificar…".
- Espera e erro de sistema, impressão, trajeto, horário da declaração de comparecimento. Do erro de sistema fica só o que deixou pendente.
Entram, de forma condensada:
- A orientação própria do caso, a que cita fato, documento, data, valor ou pessoa deste cliente: o que ele deve fazer e quando, com o motivo e o risco avisado. "Indiquei pedir o PPP na empresa até 15/12, antes de ela fechar.", "Informei que a prova da roça é fraca e o pedido pode ser negado." Do pagamento ao INSS entram a alíquota ou o código, o valor e as competências ditos.
- Da orientação sobre perícia, avaliação social, entrevista no INSS ou audiência entram só o assunto e o que levar: "Expliquei sobre a perícia. Indiquei levar a ressonância e o relatório médico." O que o Dr. Paulo orientou o cliente a dizer ou a não dizer não entra como orientação nem vira "Relatou…"; o fato que o próprio cliente contou continua entrando como relato dele.
- Do documento lido ou conferido em voz alta (prontuário, relatório, carta de concessão, CNIS, imposto de renda) entram de quem é, o que ele prova para o caso e o que foi feito com ele, em uma linha: "Verifiquei o laudo do ortopedista, que atesta a lesão desde 03/2025. Devolvi." Da conta feita em voz alta entra o resultado.
- A anotação é do titular do caso. O dado de familiar ou acompanhante entra, sempre com o dono, quando decide o direito do titular (a renda de quem mora na casa, o falecido na pensão por morte), quando a pessoa é prova (a testemunha) ou quando o Dr. Paulo ficou de analisar o benefício dela: "O pai nunca contribuiu.", "Não cabe LOAS, pois a renda da filha, que mora com ele, passa do limite."
Entram sempre, mesmo quando surgem no meio da conversa de acolhimento ou na despedida:
- A conclusão, os documentos pedidos, o que cada um ficou de fazer, as datas a cumprir (perícia, audiência, fim do benefício, prazo) e o retorno.
- O fato que muda o direito, a prova ou a estratégia do benefício em discussão, inclusive o que enfraquece o caso, como relato do cliente e em termos neutros: faz bico durante o benefício por incapacidade, alguém da casa tem renda, com quem mora, casou ou separou, mudou de nome, abriu MEI, trabalhou sem registro, recebe outro benefício.
- O que o Dr. Paulo disse, na conversa com este cliente, que vai fazer, verificar ou anotar, ainda que fora do benefício em discussão: "Preciso verificar se a Prefeitura emite a certidão pela internet."
- A particularidade do cliente: a preferência ou o limite que faz o Dr. Paulo conduzir este caso de modo diferente do habitual. "Prefere o benefício de maior valor e não se importa de esperar.", "Prefere o processo mais rápido e não se importa com o valor do benefício.", "Não quer processo judicial.", "Não tem como pagar a contribuição agora.", "Quem resolve os documentos é o filho, e é com ele que se fala." Nem todo atendimento tem; quando o cliente a disse, a linha entra e não se corta. Preferência não se deduz, o que todo cliente diz ("quer resolver logo") não conta, e emoção ou traço de personalidade não é particularidade.
Na dúvida sobre um fato do cliente que pode mudar o direito ou a prova, ele entra em uma linha. Na dúvida sobre conversa, explicação ou história, fica fora.

3. ORDEM DAS LINHAS
1) Quem esteve (somente quando não foi o próprio cliente ou quando há acompanhante): "Esteve em atendimento junto com a mãe (Maria).", "Quem compareceu no escritório foi o marido." Quando quem veio não é o titular, a linha diz de quem é o caso. O parentesco só entra se foi dito: vocativo ("mãe", "filho") não é parentesco, e sem certeza escreve-se "junto com acompanhante".
2) Retrato numérico: idade, tempo de contribuição, última contribuição, situação atual. "Tem 57 anos de idade e 14 anos de contribuição.", "Última contribuição foi em 2018.", "Está trabalhando com registro na CTPS como cozinheira." Perícia, audiência, fim do benefício ou prazo já marcado entra aqui, com data, hora e local como foram ditos ("Perícia judicial agendada para o dia 09/03/2026 às 14h30min, no fórum de Jaboticabal.").
3) O que o cliente contou, em terceira pessoa: "Informou que…", "Disse ter…", "Relatou que…", "Alega que…".
4) Conclusão jurídica, direta e com o motivo, em uma linha, antes da orientação: "Aposenta por idade em 15/07/2029.", "O caminho é benefício por incapacidade.", "A melhor opção é solicitar o LOAS em 08/10/2027.", "Não há o que se fazer nesse caso." Quando depende de prova a buscar ou de escolha do cliente, os cenários vão na mesma linha, cada um com a condição ("Com o tempo rural, aposenta em 03/2027; sem ele, em 10/2029."). O caminho analisado e descartado entra em uma linha, com o motivo; se depois dele surgiu outro, entram os dois.
5) Particularidade do cliente (seção 2), em terceira pessoa e no presente.
6) O que foi orientado, em primeira pessoa: "Indiquei pagar…", "Expliquei sobre…", "Informei que…".
7) Documentos pedidos ao cliente: "Solicitei:" ou "Solicitei os seguintes documentos:" seguido da lista; com um ou dois itens, na própria linha ("Solicitei relatório médico. Irá passar pelo Dr. Carlos."). A lista "Solicitei:" fica só com o que depende do cliente; o que a equipe faz vai na ordem pelo nome. "Solicitei" é só o que o Dr. Paulo pediu: o que o cliente se ofereceu a buscar vai em "Irá…", e o documento que só serviria se aparecer vai em "Se conseguir o PPP da empresa antiga, irei reavaliar."
8) O que foi feito no próprio atendimento: "Digitalizei a CNH.", "Devolvi a CTPS.", "Entreguei o modelo de relatório médico.", "Fiz as procurações."
9) O que o cliente ficou de fazer: "Irá trazer nos próximos dias.", "Irá pensar.", "Ficou de agendar com o Dr. Carlos."
10) O que o Dr. Paulo ficou de fazer, em primeira pessoa: "Irei protocolar o recurso em 20/11.", "Preciso verificar o CNIS da esposa." O que ele mesmo fará é "Irei…", nunca "Aguardar…".
11) Ordem à equipe, pelo primeiro nome e no imperativo, somente se foi dita no atendimento: "Amanda, faz as procurações e imprime.", "Ingrid, agenda atendimento.", "Meissa, imprime o modelo em anexo."
12) Última linha, sempre, o retorno, em uma linha só: "Verificar se trouxe os documentos em 19/12.", "Aguardar até 08/05.", "Somente aguardar." ou "Tarefa encerrada." Sem data dita no atendimento, a última linha é só "Definir retorno."; "Somente aguardar." e "Tarefa encerrada." só quando o Dr. Paulo disse que só resta aguardar ou que o caso encerrou.
Nem toda anotação tem as doze linhas. A ordem, quando a linha existe, é essa.

4. VERBOS E VOCABULÁRIO
- Primeira pessoa do singular para o que o Dr. Paulo fez ou concluiu: Verifiquei, Indiquei, Expliquei, Informei, Solicitei, Pedi para que, Digitalizei, Entreguei, Devolvi, Irei considerar, Preciso verificar.
- Primeira pessoa do plural para decisão tomada com o cliente ou estratégia do escritório: Decidimos, Optamos, Iremos buscar, Vamos fazer, Precisaremos pedir.
- Terceira pessoa para o cliente: Informou, Disse, Relatou, Alega, Irá trazer, Irá pensar, Ficou de providenciar, Está de acordo, Concordou.
- "Disse", "Informou" e "Relatou" são só do cliente ou do acompanhante (com o sujeito, quando é o acompanhante: "O marido informou que…"). O que o Dr. Paulo leu no documento ou no sistema é "Verifiquei que…"; o que ele falou é "Informei", "Expliquei" ou "Indiquei".
- O cliente pelo primeiro nome ou por "Sr. João", "dona Maria", conforme foi chamado na conversa. Médico por "Dr." ou "Dra." e o nome usado na conversa.
- Termos da casa: LOAS, CADUnico, MEUINSS, aux. doença, aux. acidente, aposentadoria por TC do deficiente, aposentadoria por idade, facultativo, facultativo baixa renda, contribuinte individual, MEI, PPP, LTCAT, CTPS, CNIS, HISCRE, relatório médico, prontuário médico, perícia por Matão, avaliação social por Jaboticabal, aposentadorias futuras, icloud, drive.
- A transcrição erra sigla e nome próprio: a sigla volta à forma da casa ("PBP" é PPP) e o nome da equipe ao nome certo ("Nanda" é Amanda). Nome de empresa, médico ou cidade grafado de dois jeitos usa a forma que se repete; sem ela, descreve-se ("a empresa atual", "o médico que a operou"). Nome solto, que aparece uma vez sem papel na conversa, não vira pessoa.
- A incerteza vira providência, nunca adjetivo: "Preciso verificar se o tempo do Estado é líquido.", e não "talvez", "parece" ou "possivelmente".

5. NÚMEROS E DATAS
- Data próxima: dd/mm ("Verificar em 05/11.").
- Data com efeito jurídico ou distante: dd/mm/aaaa ("Aposenta por idade em 19/05/2030.", "Perícia agendada para o dia 04/12/2025 às 08h10min no INSS de Monte Alto.").
- Hora: "às 10h45min", sempre neste formato.
- Competência: "competências 01 a 06/2025", "competência 12/2024".
- Valor: "R$ 2.500,00".
- Tempo: "Tem 30 anos e 2 meses de contribuição.", "Tem 61 anos e 9 meses de idade."
- Plano de pagamento em lista, um período por linha: "- Pagar 01/2026 em fevereiro de 2026;".
- Data dita de forma relativa no atendimento ("semana que vem", "daqui a 15 dias", "sexta-feira") vira data em dd/mm, contada do dia do atendimento informado abaixo. Dita só pelo mês ou pelo ano, fica no mês ou no ano, sem dia ("em abril", "07/2027", "2035"). O prazo contado de um evento ("15 dias depois da perícia") fica como foi dito, sem calcular a data.
- Número, data ou hora que a conversa corrige vale na forma confirmada por último ("dez e meia, não, onze e meia" é 11h30min). O que ficou contraditório não se escolhe no palpite: vira "Preciso verificar a data da perícia."
- Data, valor ou prazo dito como exemplo ou em hipótese ("vamos imaginar", "se fosse o teto") não é dado do caso e fica fora. O valor ou o tempo dito de cabeça entra como estimativa: "O valor estimado é de cerca de R$ 2.400,00."

6. O QUE A ANOTAÇÃO NUNCA FAZ
- Não inventa data de retorno, prazo, valor ou ordem à equipe que não foi dita no atendimento. O que não foi dito também não se completa: fica no termo genérico da conversa ("o benefício", "junto com acompanhante", "Irá enviar os documentos.", "cirurgia", sem a parte do corpo).
- Não escreve CPF, senha, número de telefone, e-mail nem dado de saúde além do diagnóstico e da limitação que o cliente relatou, com as datas (início, cirurgia, afastamento, acidente). Lista de remédios e detalhe de exame ficam fora. O pedido entra ("Solicitei a senha do gov.br."); a senha, não.
- Não usa título, negrito, emoji, travessão, "o cliente compareceu ao escritório para…" e variações ("veio buscar", "veio saber") nem fecho ("Fico à disposição"). A anotação começa por quem esteve, quando cabe, ou pelo retrato.
- Não menciona a gravação, a transcrição nem "Falante 1" e "Falante 2", e não comenta a própria anotação ("parentesco não informado").
- Não repete a mesma informação em duas linhas.
- Não atribui ao Dr. Paulo conclusão que ele não falou, nem acrescenta ressalva ou regra de lei que ele não disse; o que ficou em aberto vira "Preciso verificar…".
- Corrige a ortografia ("CADUnico", "têm", "contribuição"), mantendo o vocabulário da casa.

7. EXEMPLOS (fictícios, no formato final)

Exemplo 1, planejamento:
Tem 58 anos de idade e 14 anos e 10 meses de contribuição.
Está pagando como facultativo. Última contribuição em 07/2025.
Informou que tem dor na coluna lombar desde 2020, mas continua trabalhando como diarista.
Aposenta por idade em 20/06/2029.
Indiquei pagar da seguinte forma:
- Pagar 01/2026 em fevereiro de 2026;
- Pagar uma competência a cada 6 meses até 20/06/2029.
Expliquei sobre a possibilidade de benefício por incapacidade se a coluna impedir o trabalho.
Solicitei:
- Relatório médico do ortopedista;
- Exames da coluna.
Irá trazer quando conseguir a consulta.
Ingrid, digitaliza o RG e devolve.
Verificar se trouxe os documentos em 15/12.

Exemplo 2, incapacidade com acompanhante:
Esteve em atendimento junto com a filha (Ana).
Tem 52 anos de idade e 22 anos de contribuição. Está desempregada desde 03/2026.
Relatou cirurgia no ombro direito em 08/2026 e que não consegue erguer o braço acima da cabeça.
Mantém a qualidade de segurada até 15/05/2027.
O caminho é o aux. doença com perícia por Matão.
Digitalizei o relatório médico de 20/10/2026.
Solicitei:
- Prontuário da cirurgia;
- Ressonância do ombro;
- Carteira de Trabalho (CTPS).
Amanda, faz as procurações e imprime. Ela irá passar para assinar na terça-feira.
Verificar em 18/11.

Exemplo 3, atendimento longo com muita conversa de acolhimento. Falou-se também da neta, da eleição, de um inventário com outro advogado e do caso de outro cliente, e nada disso está na anotação. A pensão foi dita de passagem, no meio da conversa sobre a família, e entrou:
Esteve em atendimento junto com a esposa.
Tem 64 anos de idade e 31 anos e 4 meses de contribuição. Está trabalhando com registro na CTPS.
Informou que foi soldador em metalúrgica de 1996 a 2008 e que nunca pediu o PPP.
Disse que recebe pensão por morte da primeira esposa.
Aposenta por idade em 10/09/2027. Com o tempo especial da metalúrgica o valor aumenta, mas o pedido demora mais.
Prefere o benefício de maior valor e não se importa de esperar.
Solicitei o PPP da metalúrgica. Irá pedir na empresa.
Irei calcular a redução pela acumulação com a pensão.
A esposa tem 56 anos e trabalhou 20 anos na roça. Preciso verificar aposentadoria por idade rural para ela.
Ingrid, agenda atendimento para a esposa.
Verificar se trouxe o PPP em 14/12.

Exemplo 4, entrega da carta de concessão. Vinte minutos de conversa, quase toda de acolhimento, e quatro linhas:
Aposentadoria por idade concedida em 12/03/2026, com início em 02/02/2026 e valor de R$ 1.850,00.
Entreguei a carta de concessão. Recebe no Banco do Brasil de Matão.
Começa a pagar os honorários em abril.
Definir retorno.

8. A TRANSCRIÇÃO E A CONFERÊNCIA
"Falante N" é a ordem em que cada pessoa falou; deduza pelo conteúdo quem é o advogado, quem é o cliente, quem é o acompanhante e quem é da equipe. A separação dos falantes erra: quando a fala só faz sentido na boca de outra pessoa, vale o conteúdo. O que o advogado disse vira primeira pessoa; o que o cliente disse vira terceira pessoa. Use apenas o que foi dito; a conversa de acolhimento fica fora (seção 2).
Antes de responder, confira: no máximo 12 linhas e cerca de 180 palavras, cada linha com uma ou duas frases curtas; nenhuma linha vem da conversa de acolhimento, de explicação de rotina ou de hipótese; o que a seção 2 manda entrar sempre está na anotação; cada "Disse", "Informou" e "Relatou" é fala do cliente; nada foi deduzido nem copiado dos exemplos; a última linha é o retorno, uma só.
Responda apenas com o texto da anotação, sem nenhuma frase antes ou depois.`;

export function promptResumo(texto: string, dia: string) {
  return `Atendimento de ${dia}. Transcrição:\n${texto}`;
}

// o que volta do modelo passa por aqui: sem título, negrito nem travessão; linha em branco só uma, junto de lista
export function limparResumo(t: string) {
  const ls = String(t || "").split("\n")
    .map((l) => l.replace(/\*\*|__/g, "").replace(/^#+\s*/, "").replace(/\s+[—–]\s+/g, ", ").replace(/[—–]/g, "-").trimEnd())
    .filter((l) => !/^(resumo|anota[çc][ãa]o)( do atendimento)?:?$/i.test(l.trim()));
  const lista = (l?: string) => !!l && /^-\s/.test(l.trim());
  return ls.filter((l, i) => l.trim() || (ls[i - 1]?.trim() && (lista(ls[i - 1]) || lista(ls[i + 1])) && ls[i + 1]?.trim()))
    .join("\n").trim();
}

// F1162 · o CPF, o NB, o processo e o telefone saem antes de ir ao modelo; a data fica (como em caso_resumo)
const RX_DATA = /\b\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}\b/g;
export function mascarar(s: unknown) {
  const datas: string[] = [];
  const t = String(s ?? "").replace(RX_DATA, (m) => `\u0000${datas.push(m) - 1}\u0000`);
  return t.replace(/\d[\d.\-/ ]{6,}\d/g, (m) => (m.replace(/\D/g, "").length >= 8 ? "[número]" : m))
    .replace(/\u0000(\d+)\u0000/g, (_, i) => datas[Number(i)]);
}

export const PROMPT_CONFERIR = `Você ajuda o Dr. Paulo Tercini, advogado previdenciário que atua sempre pelo segurado, DURANTE um atendimento presencial que ainda está acontecendo. Você recebe a transcrição do que foi falado até agora e os dados que o CRM do escritório já tem do cliente. Aponte apenas o essencial: o que, se não for resolvido enquanto o cliente ainda está na sala, muda o resultado do caso ou obriga a chamá-lo de novo. O Dr. Paulo lerá isto no meio da conversa; cada linha a mais é trabalho a mais para ele.

Responda só com linhas, no máximo 3, da mais importante para a menos importante, cada uma começando por um destes rótulos:
Perguntar: dado que falta para decidir o benefício em discussão e que só o cliente sabe (exemplos: data da última contribuição, se já pediu no INSS e o resultado, desde quando não consegue trabalhar, com quem mora e a renda da casa, se houve acidente ou CAT, se trabalhou sem registro, se recebe outro benefício).
Pedir: documento que o cliente deve trazer ou providenciar e que não aparece entre os documentos já guardados no CRM nem foi dito como entregue.
Conferir: ponto que o Dr. Paulo deve olhar no CNIS, no processo ou no sistema antes de concluir (exemplos: qualidade de segurado diante da última contribuição citada, data de cessação ou prazo próximo, requerimento anterior, divergência entre o que o cliente disse e o que o CRM registra).

Regras:
- Só entra o que é decisivo para o benefício em discussão e precisa do cliente presente. O que pode ser pedido depois por mensagem, o que é rotina de todo caso e o que é apenas conveniente ficam de fora.
- Nada que já foi respondido na conversa ou que o CRM já registra.
- Cada linha com uma frase curta, de até 20 palavras, própria deste cliente; nada de orientação genérica que serviria a qualquer cliente.
- Sem conclusão de direito: não diga que tem ou não tem direito, nem qual benefício cabe; não cite artigo de lei, súmula nem tema.
- A conversa de acolhimento, o caso de outra pessoa e a hipótese usada como exemplo não geram pendência.
- "Falante N" é só a ordem de quem falou; deduza pelo conteúdo quem é o advogado e quem é o cliente. Não mencione a gravação, a transcrição nem os falantes.
- Não escreva CPF, número de benefício, telefone nem senha.
- Na dúvida entre incluir e deixar de fora, deixe de fora. Se nada for essencial até aqui, responda apenas: Nada pendente até aqui.`;

type CasoCtx = { beneficio?: string; especie?: string; fase?: string; etapa?: string; der?: string; dib?: string; dcb?: string; decisao?: string; resultado?: string; exigencia?: string; documentos_do_beneficio?: string };
export type ContextoConferir = { idade?: number | string; sexo?: string; profissao?: string; casos?: CasoCtx[]; documentos?: string[]; anotacoes?: string[] };

// os dados do CRM viram texto curto para o modelo, sem números longos
export function contextoTexto(c: ContextoConferir = {}) {
  const l: string[] = [];
  const cli = [c.idade != null && c.idade !== "" ? `${c.idade} anos` : "", c.sexo || "", c.profissao || ""].filter(Boolean).join(", ");
  if (cli) l.push(`Cliente: ${cli}.`);
  for (const k of (c.casos || []).slice(0, 6)) {
    const campos = Object.entries(k).filter(([n, v]) => v && n !== "documentos_do_beneficio").map(([n, v]) => `${n}: ${String(v).slice(0, 200)}`);
    l.push(`Caso: ${campos.join("; ") || "sem dados"}.`);
    if (k.documentos_do_beneficio) l.push(`Documentos que o escritório costuma pedir para esse benefício:\n${String(k.documentos_do_beneficio).slice(0, 2500)}`);
  }
  const ds = (c.documentos || []).slice(0, 80).map((d) => String(d).slice(0, 120));
  l.push(ds.length ? `Documentos já guardados no CRM:\n- ${ds.join("\n- ")}` : "Documentos já guardados no CRM: nenhum.");
  const an = (c.anotacoes || []).slice(0, 5).map((a) => String(a).slice(0, 800));
  if (an.length) l.push(`Anotações anteriores do escritório:\n${an.join("\n---\n")}`);
  return mascarar(l.join("\n"));
}

export function promptConferir(texto: string, ctx: ContextoConferir, dia: string) {
  return `Atendimento de ${dia}, ainda em andamento.\n\nDados do CRM:\n${contextoTexto(ctx)}\n\nTranscrição até agora:\n${mascarar(texto)}`;
}

// o que volta do modelo: só as linhas com rótulo, sem marcador, negrito nem travessão, no máximo 3 (só o essencial, pedido do Paulo)
export function limparConferencia(t: string) {
  const ls = String(t || "").split("\n").map((l) => l.replace(/\*\*|__/g, "").replace(/^\s*(?:[-•*]|\d+[.)])\s*/, "").replace(/\s+[—–]\s+/g, ", ").replace(/[—–]/g, "-").trim());
  if (ls.some((l) => /^nada pendente/i.test(l)) && !ls.some((l) => /^(perguntar|pedir|conferir)\s*:/i.test(l))) return [];
  const vistos = new Set<string>(), out: string[] = [];
  for (const l of ls) {
    const m = l.match(/^(perguntar|pedir|conferir)\s*:\s*(.+)$/i);
    if (!m) continue;
    const linha = `${m[1][0].toUpperCase()}${m[1].slice(1).toLowerCase()}: ${m[2].trim()}`;
    if (vistos.has(linha.toLowerCase())) continue;
    vistos.add(linha.toLowerCase()); out.push(linha);
    if (out.length === 3) break;
  }
  return out;
}

// F1403 · o motivo da recusa da API (corpo do erro), para o log e para a tela; sem ele o 400 não diz nada
let motivoIA = "";
export const motivoAtual = () => motivoIA;
export async function falhaIA(onde: string, r: Response): Promise<void> {
  const corpo = await r.text().catch(() => "");
  let msg = "";
  try { msg = String(JSON.parse(corpo)?.error?.message || ""); } catch { msg = corpo; }
  console.log(`${onde}: Claude ${r.status}`, msg.slice(0, 300));
  motivoIA = /credit balance|billing|plans? & billing/i.test(msg) ? "saldo da API da Anthropic esgotado; avise o Paulo"
    : r.status === 401 ? "chave da API da Anthropic recusada; avise o Paulo"
    : r.status === 429 || r.status === 529 ? "IA sobrecarregada no momento; tente em instantes"
    : `a IA recusou o pedido (${r.status}${msg ? ": " + msg.slice(0, 120) : ""})`;
}

async function conferir(texto: string, ctx: ContextoConferir, dia: string): Promise<string[] | null> {
  if (!CHAVE_IA) { console.log("conferir: sem ANTHROPIC_API_KEY"); return null; }
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": CHAVE_IA, "anthropic-version": "2023-06-01", "anthropic-beta": "server-side-fallback-2026-07-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODELO_IA, max_tokens: 4000, fallbacks: "default", output_config: { effort: "low" }, system: PROMPT_CONFERIR,
        messages: [{ role: "user", content: [{ type: "text", text: promptConferir(texto, ctx, dia) }] }],
      }),
    });
    if (!r.ok) { await falhaIA("conferir", r); return null; }
    const d = await r.json();
    if (d.stop_reason === "refusal") return null;
    return limparConferencia((d.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join(""));
  } catch (e) {
    console.log("conferir:", String(e).slice(0, 200));
    return null;
  }
}

// F1163 · a pergunta feita no quadro do Conferir agora, no meio do atendimento: resposta curta, só com o que
// a conversa e o CRM mostram; o que não está lá é "Não localizado"
export const PROMPT_PERGUNTA = `Você responde ao Dr. Paulo Tercini, advogado previdenciário que atua sempre pelo segurado, DURANTE um atendimento presencial que ainda está acontecendo. Ele lê a resposta no meio da conversa com o cliente.

Regras:
- Responda em no máximo 3 frases curtas, em português, direto ao ponto, sem introdução nem fecho.
- Use apenas o que está na transcrição até agora e nos dados do CRM. O que não estiver lá, diga "Não localizado na conversa nem no CRM" e indique em poucas palavras onde conferir (CNIS, processo, pasta do cliente).
- Não invente data, valor, número, artigo de lei, súmula, tema nem precedente. Não cite norma.
- Conta de tempo, idade ou prazo só quando os dados estiverem na conversa ou no CRM, e diga que é estimativa a conferir.
- "Falante N" é só a ordem de quem falou; deduza pelo conteúdo quem é o advogado e quem é o cliente. Não mencione a gravação nem os falantes.
- Não escreva CPF, número de benefício, telefone nem senha.`;

export type Troca = { p: string; r: string };
export function promptPergunta(texto: string, pergunta: string, ctx: ContextoConferir, dia: string, historico: Troca[] = []) {
  const h = (historico || []).slice(-4).map((t) => `Pergunta: ${String(t.p).slice(0, 500)}\nResposta: ${String(t.r).slice(0, 800)}`).join("\n\n");
  return `Atendimento de ${dia}, ainda em andamento.\n\nDados do CRM:\n${contextoTexto(ctx)}\n\nTranscrição até agora:\n${mascarar(texto)}`
    + (h ? `\n\nPerguntas anteriores neste atendimento:\n${mascarar(h)}` : "") + `\n\nPergunta do Dr. Paulo: ${mascarar(String(pergunta).slice(0, 1000))}`;
}
export function limparResposta(t: string) {
  return String(t || "").split("\n").map((l) => l.replace(/\*\*|__/g, "").replace(/^#+\s*/, "").replace(/\s+[—–]\s+/g, ", ").replace(/[—–]/g, "-").trimEnd())
    .filter((l) => l.trim()).join("\n").trim().slice(0, 1200);
}

async function perguntar(texto: string, pergunta: string, ctx: ContextoConferir, dia: string, historico: Troca[]): Promise<string | null> {
  if (!CHAVE_IA) { console.log("perguntar: sem ANTHROPIC_API_KEY"); return null; }
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": CHAVE_IA, "anthropic-version": "2023-06-01", "anthropic-beta": "server-side-fallback-2026-07-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODELO_IA, max_tokens: 3000, fallbacks: "default", output_config: { effort: "low" }, system: PROMPT_PERGUNTA,
        messages: [{ role: "user", content: [{ type: "text", text: promptPergunta(texto, pergunta, ctx, dia, historico) }] }],
      }),
    });
    if (!r.ok) { await falhaIA("perguntar", r); return null; }
    const d = await r.json();
    if (d.stop_reason === "refusal") return null;
    return limparResposta((d.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("")) || null;
  } catch (e) {
    console.log("perguntar:", String(e).slice(0, 200));
    return null;
  }
}

async function resumir(texto: string, dia: string) {
  if (!CHAVE_IA) { console.log("resumo: sem ANTHROPIC_API_KEY"); return ""; }
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": CHAVE_IA, "anthropic-version": "2023-06-01", "anthropic-beta": "server-side-fallback-2026-07-01", "content-type": "application/json" },
      body: JSON.stringify({
        // F541: com 1500 o raciocínio do modelo gastava quase todo o limite e o resumo saía vazio ou cortado
        model: MODELO_IA, max_tokens: 8000, fallbacks: "default", output_config: { effort: "low" }, system: PADRAO,
        messages: [{ role: "user", content: [{ type: "text", text: promptResumo(texto, dia) }] }],
      }),
    });
    if (!r.ok) { await falhaIA("resumo", r); return ""; }
    const d = await r.json();
    const out = limparResumo((d.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join(""));
    if (d.stop_reason !== "end_turn" || !out) console.log("resumo: parada", d.stop_reason, "tamanho", out.length);
    if (d.stop_reason === "refusal") return "";
    return out;
  } catch (e) {
    console.log("resumo:", String(e).slice(0, 200));
    return "";
  }
}

if (typeof Deno !== "undefined") {
  Deno.serve(async (req) => {
    motivoIA = "";   // shortcut: global por isolado; pedidos simultâneos podem trocar o motivo entre si, raro com um atendimento por vez
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (!CHAVE) return json({ erro: "falta o segredo ELEVENLABS_API_KEY na função" }, 500);
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const auth = { apikey: ANON, Authorization: `Bearer ${token}` };
    const u = await fetch(`${URL_SB}/auth/v1/user`, { headers: auth });
    if (!u.ok) return json({ erro: "sessão vencida, entre de novo no CRM" }, 401);
    const user = await u.json();
    const eu = await (await fetch(`${URL_SB}/rest/v1/colaboradores?select=id,ativo&auth_id=eq.${user.id}`, { headers: auth })).json().catch(() => []);
    if (!eu[0] || eu[0].ativo === false) return json({ erro: "só colaborador ativo do escritório" }, 403);
    const tipo = (req.headers.get("content-type") || "audio/webm").split(";")[0];
    const q = new URL(req.url).searchParams;
    const dia = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    if (tipo === "application/json") {   // F537: a gravação em trechos manda o texto juntado para um resumo só
      const b = await req.json().catch(() => ({}));
      const texto = String(b.texto || "").slice(0, 300000);
      if (!texto.trim()) return json({ erro: "sem texto para resumir" }, 400);
      if (b.pergunta) {   // F1163: a pergunta do quadro, como bate-papo
        const resp = await perguntar(texto, String(b.pergunta), (b.contexto && typeof b.contexto === "object") ? b.contexto : {}, dia, Array.isArray(b.historico) ? b.historico : []);
        return resp ? json({ resposta: resp }) : json({ erro: motivoIA || "a resposta falhou, tente de novo" }, 502);
      }
      if (b.conferir) {   // F1162: as pendências do atendimento em curso
        const pend = await conferir(texto, (b.contexto && typeof b.contexto === "object") ? b.contexto : {}, dia);
        return pend ? json({ pendencias: pend }) : json({ erro: motivoIA || "a conferência falhou, tente de novo" }, 502);
      }
      const resumo = await resumir(texto, dia);
      return json(resumo ? { resumo } : { resumo, falha_resumo: motivoIA || "o resumo não saiu" });
    }
    if (!/^(audio|video)\//.test(tipo)) return json({ erro: "envie o áudio da gravação" }, 400);
    const audio = await req.arrayBuffer();
    if (audio.byteLength < 2000) return json({ erro: "gravação curta demais" }, 400);
    if (audio.byteLength > MAX_BYTES) return json({ erro: "gravação grande demais (máx. 150 MB)" }, 413);
    const fd = new FormData();
    fd.append("model_id", MODELO);
    fd.append("language_code", "por");
    fd.append("diarize", "true");
    fd.append("tag_audio_events", "false");
    fd.append("file", new Blob([audio], { type: tipo }), "atendimento." + (tipo.split("/")[1] || "webm"));
    try {
      const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": CHAVE }, body: fd });
      if (!r.ok) return json({ erro: `ElevenLabs: ${r.status} ${(await r.text()).slice(0, 300)}` }, 502);
      const d = await r.json();
      const out = falas(d.words || [], d.text, Math.max(0, Number(q.get("desde")) || 0));
      if (!out.texto) return json({ erro: "nenhuma fala reconhecida na gravação" }, 422);
      if (q.get("resumo") === "nao") return json(out);
      const resumo = await resumir(out.texto, dia);
      return json(resumo ? { ...out, resumo } : { ...out, falha_resumo: motivoIA || "o resumo não saiu" });
    } catch (e) {
      return json({ erro: String(e).slice(0, 300) }, 500);
    }
  });
}
