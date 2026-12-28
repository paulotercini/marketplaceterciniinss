// node --experimental-strip-types testes/funcoes/zap_indicar.test.mjs
// F1258 · Indicar à IA: conferência determinística, avisos, fato com validade e a pergunta pronta do plantão
import assert from "node:assert/strict";
import { numerosDe, guardarNumeros, conferirIndicacao, colegasNaConversa, marcasErradas, avisosIndicacao, fatoDe, RX_FIXO_ESCRITORIO, promptIndicar, promptOutra } from "../../zap_assistente/index.ts";
import { ESQUEMA, esquemaPlantao, PENDENCIA_TIPOS, pendenciaDe, promptPlantao, INSTRUCAO_PENDENCIA, anotacoesEquipe, valeDoFato, caiNoF893, prometeSemEquipe, semPromessaSolta, ehGolpe, RX_GOLPE_FALA, urgenteComMotivo, promete, semEspera } from "../../zap_plantao/index.ts";

// numerosDe é o mesmo extrator do guardarNumeros
assert.deepEqual(numerosDe("perícia 12/01/2027 às 9h30, protocolo 123.456"), ["12/01/2027", "9", "30", "123.456"]);
assert.deepEqual(numerosDe("sem número"), []);
assert.deepEqual(guardarNumeros("dia 12/01 às 9h30").nums, numerosDe("dia 12/01 às 9h30"));

const IND = "Informar a data da perícia: 12/01/2027, às 09:30, local: agência do INSS de Bebedouro.";
const nomes = { nomes: ["Cliente", "Paulo"] };
// a saída fiel passa, com saudação, endereço do escritório e o colega que indicou
assert.deepEqual(conferirIndicacao("Bom dia, Cliente. O Dr. Paulo informou que a sua perícia será em 12/01/2027, às 09:30, na agência do INSS de Bebedouro. Dúvidas, na Rua Rui Barbosa, 663, Centro, Monte Alto.", IND + " Qualquer dúvida, pode passar no escritório.", nomes),
  { sobram: [], faltam: [] });
// o endereço sai antes da conferência; F1265 · o horário de funcionamento não sai mais (contradizia "às 18h30", "qualquer horário")
assert.deepEqual(conferirIndicacao("Atendemos na Rua Rui Barbosa, nº 663.", IND + " Pode passar no escritório.", nomes).sobram, []);
// F1268 · sem pedido de presença na indicação, o endereço é sobra; F1272: "aguardo a senhora" (aguardar a pessoa) pede presença,
// "aguardo o retorno da senhora" não
assert.deepEqual(conferirIndicacao("Aguardo a senhora na Rua Rui Barbosa, 663.", "Aguardo a senhora.", nomes).sobram, []);
assert.deepEqual(conferirIndicacao("Aguardo o senhor na Rua Rui Barbosa, 663.", "aguardamos o senhor", nomes).sobram, []);
assert.deepEqual(conferirIndicacao("Aguardo o retorno da senhora na Rua Rui Barbosa, 663.", "Aguardo o retorno da senhora.", nomes).sobram, ["663"]);
assert.deepEqual(conferirIndicacao("Pode ir até o escritório, na Rua Rui Barbosa, 663, que ajudamos a enviar.", "Sim, pode ir até o escritório que eles ajudam a enviar.", nomes).sobram, []);   // F1325
// F1523 · "levar no escritório" pede presença; o advogado que solicitou é o citado, e outro é sobra
{ const ind = "Pedir ao cliente o documento: Carteiras de trabalho físicas. Levar no escritório para digitalizarmos a partir do dia 04/01/2027.", ok = { nomes: ["Paulo"], indicou: "Paulo" };
  const s = "O Dr. Paulo solicitou as suas carteiras de trabalho físicas. Pode levá-las ao escritório a partir de 04/01/2027, na Rua Rui Barbosa, 663, Centro, Monte Alto.";
  assert.deepEqual(conferirIndicacao(s, ind, ok), { sobram: [], faltam: [] });
  assert.ok(conferirIndicacao(s.replace("Dr. Paulo", "Dr. Marcos"), ind, { ...ok, nomes: ["Paulo", "Marcos"] }).sobram.includes('"Marcos"')); }
assert.deepEqual(conferirIndicacao("Pode ir até a agência; o escritório fica na Rua Rui Barbosa, 663.", "Pode ir até a agência.", nomes).sobram, ["663"]);   // F1325 · ir a outro lugar não isenta
assert.deepEqual(conferirIndicacao("Pode deixar os documentos na Rua Rui Barbosa, 663.", "Pode deixar os documentos aqui.", nomes).sobram, []);
{ const s = conferirIndicacao("Venha às 18h30. Atendemos das 7h às 17h, na Rua Rui Barbosa, 663.", "Atendimento hoje às 18h30.", nomes).sobram;
  assert.ok(s.includes("7") && s.includes("17") && !s.includes("663"), JSON.stringify(s)); }
assert.ok(RX_FIXO_ESCRITORIO.flags.includes("g"));
assert.ok(conferirIndicacao("O pedido está em análise no INSS e deve sair em 7 dias.", "em análise no INSS", nomes).sobram.includes("7"));
assert.ok(conferirIndicacao("O pedido está em análise no INSS desde o dia 17.", "em análise no INSS", nomes).sobram.includes("17"));
// número repetido na indicação (campo e texto livre) leva uma marca só
{ const g = guardarNumeros("Informar a data da perícia: 12/01/2027, às 09:00. A perícia é dia 12/01/2027 em Bebedouro.");
  assert.deepEqual(g.nums, ["12/01/2027", "09:00"]);
  assert.equal(g.sem, "Informar a data da perícia: ⟦1⟧, às ⟦2⟧. A perícia é dia ⟦1⟧ em Bebedouro.");
  assert.deepEqual(marcasErradas("A perícia será em ⟦1⟧, às ⟦2⟧, em Bebedouro.", g.nums.length), [], "a data citada uma vez passa"); }
// tratamento e nome de quem escreve (parente, nome composto) não bloqueiam
for (const t of ["Bom dia, Dona Maria. O pedido está em análise no INSS.", "Prezada senhora, o pedido está em análise no INSS."])
  assert.deepEqual(conferirIndicacao(t, "em análise no INSS", { nomes: ["Maria"] }).sobram, [], t);
assert.deepEqual(conferirIndicacao("Bom dia, Joana. O pedido da sua mãe está em análise no INSS.", "em análise no INSS", { nomes: ["Maria", "Joana"] }).sobram, []);
assert.deepEqual(conferirIndicacao("Bom dia, Ana Paula. O pedido está em análise no INSS.", "em análise no INSS", { nomes: ["Ana", "Paula", "Souza"] }).sobram, []);
assert.deepEqual(conferirIndicacao("A Perícia Médica será na Agência do INSS em 12/01/2027, às 09:30, em Bebedouro.", IND, nomes).sobram, []);
// prazo por extenso, tempo vago e promessa
for (const t of ["deve sair em trinta dias", "a decisão sai em breve", "deve ser aprovado", "com certeza sairá favorável", "será liberado logo", "o INSS vai pagar tudo desde o pedido"])
  assert.ok(conferirIndicacao(`O pedido está em análise no INSS e ${t}.`, "em análise no INSS", nomes).sobram.length, t);
// borda de palavra na consequência; o valor em reais da indicação pode voltar
assert.deepEqual(conferirIndicacao("Valorizamos o seu contato. O pedido está em análise no INSS.", "em análise no INSS", nomes).sobram, []);
assert.deepEqual(conferirIndicacao("O valor de R$ 1.500,00 será pago em 10/01/2027.", "pagamento de R$ 1.500,00 em 10/01/2027", nomes).sobram, []);
// número inventado
assert.deepEqual(conferirIndicacao("A perícia será em 13/01/2027, às 09:30, na agência do INSS de Bebedouro.", IND, nomes).sobram, ["13/01/2027"]);
// número da indicação perdido
assert.deepEqual(conferirIndicacao("A perícia será às 09:30, na agência do INSS de Bebedouro.", IND, nomes).faltam, ["12/01/2027"]);
// dia e mês por extenso e tempo relativo
{ const x = conferirIndicacao("A perícia será na segunda-feira, 12 de janeiro de 2027, às 09:30, em Bebedouro.", IND, nomes).sobram;
  assert.ok(x.includes('"segunda-feira"') && x.includes('"janeiro"'), x.join()); }
assert.ok(conferirIndicacao("A perícia é amanhã, 12/01/2027, às 09:30, em Bebedouro.", IND, nomes).sobram.includes('"amanha"'));
assert.deepEqual(conferirIndicacao("Hoje o Dr. Paulo confirmou: 12/01/2027, 09:30, Bebedouro.", "hoje confirmou 12/01/2027 09:30 Bebedouro", nomes).sobram, [], "o que a indicação traz pode voltar");
assert.deepEqual(conferirIndicacao("Peça a segunda via do RG.", "pedir a 2ª via do RG", nomes).sobram, [], "segunda via não é dia da semana");
// nome trocado (no meio da frase) e lugar inventado
assert.ok(conferirIndicacao("O Dr. Marcos informou que a perícia será em 12/01/2027, às 09:30, em Bebedouro.", IND, nomes).sobram.includes('"Marcos"'));
assert.ok(conferirIndicacao("A perícia será em 12/01/2027, às 09:30, em Jaboticabal.", IND, nomes).sobram.includes('"Jaboticabal"'));
// frase de consequência jurídica
for (const f of ["o benefício está garantido", "a senhora tem direito a receber", "os atrasados serão pagos", "o valor sai em breve", "o pedido será concedido"])
  assert.ok(conferirIndicacao(`A perícia será em 12/01/2027, às 09:30, em Bebedouro, e ${f}.`, IND, nomes).sobram.length, f);
assert.deepEqual(conferirIndicacao("O valor de R$ 500,00 vence em 10/01/2027.", "Lembrar o cliente do pagamento dos honorários: valor R$ 500,00 em 10/01/2027", nomes).sobram, [], "valor indicado pode voltar");
// marca repetida, perdida ou inventada
assert.deepEqual(marcasErradas("dia ⟦1⟧ às ⟦2⟧h⟦3⟧", 3), []);
assert.deepEqual(marcasErradas("dia ⟦1⟧ e de novo ⟦1⟧ às ⟦2⟧h⟦3⟧", 3), [], "repetir um número da indicação não inventa nada");
assert.deepEqual(marcasErradas("dia ⟦1⟧ às ⟦2⟧", 3), [3]);
assert.deepEqual(marcasErradas("dia ⟦1⟧ ⟦4⟧", 1), [4]);

// avisos: data diferente no caso e andamento do portal mais novo que a última anotação
const agora = new Date("2026-12-14T15:00:00Z");
const ands = [
  { caso_id: "k1", origem: "app", criado_em: "2026-12-01T10:00:00Z", texto: "Cliente avisado do agendamento" },
  { caso_id: "k1", origem: "pat", criado_em: "2026-12-10T10:00:00Z", texto: "Perícia médica agendada para 15/01/2027 às 8h" },
  { caso_id: "k2", origem: "pje", criado_em: "2026-12-12T10:00:00Z", texto: "Audiência em 20/02/2027" },
];
const av = avisosIndicacao({ tipo: "data_ato", caso_id: "k1", ato: "perícia", data: "2027-01-12" }, ands, agora);
assert.equal(av.length, 1, "o mesmo andamento não gera dois avisos");
assert.match(av[0].motivo, /outra data para perícia/);
assert.equal(av[0].origem, "pat");
assert.deepEqual(avisosIndicacao({ tipo: "data_ato", caso_id: "k1", ato: "perícia", data: "2027-01-15" }, ands.slice(0, 1).concat({ ...ands[1], origem: "app" }), agora), [], "mesma data e anotação mais recente: sem aviso");
const av2 = avisosIndicacao({ tipo: "situacao", caso_id: "k1", situacao: "em análise no INSS" }, ands, agora);
assert.equal(av2.length, 1); assert.match(av2[0].motivo, /portal mais recente/);
assert.deepEqual(avisosIndicacao({ tipo: "situacao", caso_id: "k1", situacao: "x" }, ands, new Date("2027-03-01T00:00:00Z")), [], "andamento de mais de 30 dias não avisa");
assert.deepEqual(avisosIndicacao(null, ands, agora), [], "sem campos, sem aviso");
assert.deepEqual(avisosIndicacao({ tipo: "outro", caso_id: "k1", texto: "x" }, ands, agora), [], "outro assunto não diverge do portal");
assert.deepEqual(avisosIndicacao({ tipo: "documento", caso_id: "k1", documento: "RG" }, ands, agora), [], "documento não diverge do portal");
assert.deepEqual(avisosIndicacao({ tipo: "situacao", situacao: "x" }, ands, agora), [], "sem caso escolhido não mistura o de outro caso");
assert.deepEqual(avisosIndicacao({ tipo: "situacao", caso_id: "k1", situacao: "x" }, ands.slice(0, 1).concat({ caso_id: "k1", origem: "dou", criado_em: "2026-12-11T10:00:00Z", texto: "Publicação" }), agora), [],
  "dou não é portal, como no andamento_vigente");
assert.deepEqual(avisosIndicacao({ tipo: "data_ato", caso_id: "k1", ato: "perícia", data: "2027-01-12" },
  [{ caso_id: "k1", origem: "app", criado_em: "2026-12-12T10:00:00Z", texto: "Publicado em 05/12/2026: perícia médica agendada para 12/01/2027" }], agora), [],
  "uma das datas do andamento bate: sem aviso");

// fato com validade, no fuso de Brasília
const K = "00000000-0000-0000-0000-0000000000a1";
const f1 = fatoDe({ tipo: "data_ato", caso_id: K, ato: "perícia", data: "2027-01-12", hora: "09:30", local: "agência do INSS" }, new Date("2026-12-15T01:00:00Z"));
assert.equal(f1.validade, "data");
assert.equal(f1.em, "2026-12-15T01:00:00.000Z", "o instante da redação vai no fato");
assert.equal(f1.vale_ate, "2027-01-13T03:00:00.000Z", "vale até a 00h de Brasília do dia seguinte à data");
assert.equal(f1.texto, "Informado ao cliente em 14/12/2026 (Indicar à IA): perícia em 12/01/2027 às 09:30, local: agência do INSS", "às 22h de Brasília ainda é dia 14");
const f2 = fatoDe({ tipo: "situacao", caso_id: K, situacao: "aguardando perícia" }, agora);
assert.equal(f2.validade, "situacao"); assert.equal(f2.vale_ate, null);
const f3 = fatoDe({ tipo: "documento", caso_id: K, documento: "CNIS atualizado" }, agora);
assert.equal(f3.validade, "30d"); assert.equal(f3.vale_ate, new Date(agora.getTime() + 30 * 864e5).toISOString());
assert.equal(fatoDe({ tipo: "pagamento", caso_id: K, data: "2027-01-10" }, agora), null, "pagamento não vira fato");
assert.equal(fatoDe({ tipo: "outro", caso_id: K, texto: "o benefício está garantido" }, agora), null, "consequência jurídica não vira fato");
assert.equal(fatoDe({ tipo: "outro", caso_id: K, texto: "valor de R$ 100" }, agora), null, "valor não vira fato");
assert.equal(fatoDe({ tipo: "documento", documento: "RG" }, agora), null, "sem caso não grava");
assert.equal(fatoDe({ tipo: "data_ato", caso_id: K, data: "12/01" }, agora), null, "data inválida não grava");

// a leitura do fato pela IA: anotação, com quando foi informado e até quando vale
assert.equal(valeDoFato({ origem: "app", em: "2026-12-14T15:00:00Z" }), "");
assert.equal(valeDoFato({ origem: "indicar", em: "2026-12-14T15:00:00Z", vale_ate: "2027-01-13T03:00:00.000Z" }), "(informado ao cliente em 14/12; vale até 12/01) ");
assert.match(valeDoFato({ origem: "indicar", em: "2026-12-14T15:00:00Z", vale_ate: null, validade: "situacao" }), /vale até chegar andamento novo do portal/);
const anot = anotacoesEquipe({ casos: [{ beneficio: "B31", fase: "inss", andamentos: [
  { em: "2026-12-14T15:00:00Z", origem: "indicar", texto: "Informado ao cliente em 14/12/2026 (Indicar à IA): perícia em 12/01/2027", vale_ate: "2027-01-13T03:00:00.000Z" },
  { em: "2026-12-10T15:00:00Z", origem: "pat", texto: "Perícia agendada" }] }] });
assert.equal(anot.length, 1, "o fato do Indicar é anotação, nunca andamento de portal");
assert.match(anot[0].texto, /^\(informado ao cliente em 14\/12; vale até 12\/01\) Informado ao cliente/);
// dois fatos do mesmo dia não somem um pelo outro (o prefixo fica fora da chave)
{ const fa = fatoDe({ tipo: "documento", caso_id: K, documento: "CNIS atualizado" }, agora), fb = fatoDe({ tipo: "documento", caso_id: K, documento: "laudo do ortopedista" }, agora);
  const dois = anotacoesEquipe({ casos: [{ beneficio: "B31", fase: "inss", andamentos: [fa, fb].map((f) => ({ em: agora.toISOString(), origem: "indicar", texto: f.texto, vale_ate: f.vale_ate })) }] });
  assert.equal(dois.length, 2); }

// pergunta pronta: com a chave 'nao' o esquema é o de sempre; com 'sim' ganha a pendência
assert.equal(esquemaPlantao(false), ESQUEMA);
assert.ok(!("pendencia" in ESQUEMA.properties) && !ESQUEMA.required.includes("pendencia"), "o ESQUEMA de produção não muda");
const e2 = esquemaPlantao(true);
assert.ok(e2.required.includes("pendencia") && e2.properties.pendencia.additionalProperties === false);
assert.deepEqual(e2.properties.pendencia.properties.tipo.enum, PENDENCIA_TIPOS);
assert.deepEqual(PENDENCIA_TIPOS, ["data_ato", "situacao", "documento", "pagamento", "outro", "nenhuma"]);
assert.equal(e2.properties.pendencia.properties.pergunta.maxLength, 200);
const base = { contato: "Cliente Teste", advogado: "Dr. Marcos", advogados: ["Dr. Marcos"], modo: "", respostas: 0, horario: true, agenda: true, agora: "14/12/2026 10:20",
  mensagens: [{ direcao: "entrada", por_bot: false, tipo: "texto", texto: "quando é a perícia?", momento: "2026-12-14T13:00:00Z" }], cliente: null };
assert.equal(promptPlantao(base), promptPlantao({ ...base, perguntaPronta: false }), "chave desligada: prompt igual");
assert.ok(!promptPlantao(base).includes(INSTRUCAO_PENDENCIA) && promptPlantao({ ...base, perguntaPronta: true }).endsWith(INSTRUCAO_PENDENCIA));
// sem pendência do modelo, o motivo (assunto) vira a pergunta, tipo outro
assert.deepEqual(pendenciaDe({ acao: "equipe", assunto: "quer saber da perícia" }), { tipo: "outro", pergunta: "quer saber da perícia", caso: "", assunto: "quer saber da perícia" });
assert.deepEqual(pendenciaDe({ assunto: "x", pendencia: { tipo: "data_ato", pergunta: "Qual a data da perícia?", caso: "B31" } }),
  { tipo: "data_ato", pergunta: "Qual a data da perícia?", caso: "B31", assunto: "x" });
assert.equal(pendenciaDe({ assunto: "y", pendencia: { tipo: "nenhuma", pergunta: "", caso: "" } }).tipo, "outro");
assert.equal(pendenciaDe({ assunto: "z".repeat(300) }).pergunta.length, 200);
// ── F1265 · ajustes do teste pela assinatura ──
// A3 · o 663 que a indicação traz não falta porque o endereço saiu da saída antes de comparar
assert.deepEqual(conferirIndicacao("Pode retirar na Rua Rui Barbosa, 663, Centro.", "Pode retirar na Rua Rui Barbosa, 663.", nomes), { sobram: [], faltam: [] });
// A3 · "30 minutos" omitido não se esconde atrás de 11h30 e 16h30
assert.deepEqual(conferirIndicacao("O atendimento será às 11h30 ou às 16h30.", "Atendimento às 11h30 ou às 16h30, com duração de 30 minutos.", nomes).faltam, ["30"]);
assert.deepEqual(conferirIndicacao("O atendimento será às 11h30, com duração de 30 minutos.", "Atendimento às 11h30, duração de 30 minutos.", nomes).faltam, []);
// a mesma data repetida na indicação (campo e texto livre) basta uma vez na saída
assert.deepEqual(conferirIndicacao("A perícia será em 12/01/2027, às 09:00.", "Perícia 12/01/2027, às 09:00. A perícia é dia 12/01/2027.", nomes).faltam, []);
// A5 · promessa de retorno que a indicação não traz vai a sobram; a que a indicação traz passa
assert.deepEqual(conferirIndicacao("Recebemos os documentos e o escritório vai conferir e retornará.", "Recebemos os documentos.", nomes).sobram, ['"vai conferir"', '"retornara"']);
assert.deepEqual(conferirIndicacao("O Dr. Paulo foi comunicado.", "Recebemos os documentos.", nomes).sobram, ['"foi comunicado"']);
assert.deepEqual(conferirIndicacao("O Dr. Paulo vai conferir os documentos.", "O Dr. Paulo vai conferir os documentos.", nomes).sobram, []);
assert.deepEqual(conferirIndicacao("Fico no aguardo do seu retorno.", "Aguardo o retorno.", nomes).sobram, [], "o retorno do cliente não é promessa");
// A4/A5 · o prompt do Indicar não manda o horário nem a promessa de retorno; os demais prompts continuam com ela
{ const pi = promptIndicar("Cliente Teste", [], "", "Recebemos os documentos.");
  assert.ok(!/das 7h às 17h|vai conferir e retorna|vai conferir a data e retorna/.test(pi), "Indicar sem horário e sem promessa");
  assert.ok(pi.includes("Não acrescente informação") && pi.includes("Data de pagamento:"));
  assert.ok(promptOutra("Cliente Teste", [], "", "").includes("se faltar informação, diga que vai conferir e retorna"), "a Outra sugestão continua igual"); }
// A1 · com a pergunta pronta, o que depende da equipe é "equipe" e urgente só na urgência; desligada, nada muda
{ const pp = promptPlantao({ ...base, perguntaPronta: true });
  assert.ok(pp.includes('use "equipe", e não "responder", sempre que a resposta depender do advogado ou da equipe'));
  assert.ok(pp.includes('marque "urgente" só nos casos urgentes'));
  assert.ok(!promptPlantao(base).includes('use "equipe", e não "responder"'));
  assert.equal(esquemaPlantao(false), ESQUEMA); }
// A2 · a regra do servidor: com a pergunta pronta, a pendência é guardada também quando a resposta sai (urgente, golpe)
{ const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../../zap_plantao/index.ts", import.meta.url), "utf8");
  assert.ok(src.includes('if (acao === "equipe" && x.conversa_id && (x.perguntaPronta || !(varSolta ? "" : resposta)))'));
  assert.ok(caiNoF893("equipe", { urgente: true }, {}) === false, "urgente responde (e com a pergunta pronta guarda a pendência)");
  const srcA = fs.readFileSync(new URL("../../zap_assistente/index.ts", import.meta.url), "utf8");
  assert.ok(srcA.includes('if (!String(r ?? "").trim()) return json({ erro: "a IA devolveu o texto vazio; nada foi enviado" }, 422);'), "A6 · servidor recusa texto vazio"); }
// F1266 · A1: a promessa que a indicação já faz na 1ª pessoa passa na 3ª; sem ela, continua barrada
{ const n = { nomes: ["Maria", "Paulo"] };
  assert.deepEqual(conferirIndicacao("Maria, o Dr. Paulo vai enviar o documento.", "Maria, te mando o documento.", n).sobram, []);
  assert.deepEqual(conferirIndicacao("Maria, o Dr. Paulo vai conferir o extrato.", "Vou conferir o extrato, Maria.", n).sobram, []);
  assert.ok(conferirIndicacao("Maria, o Dr. Paulo vai conferir o extrato.", "O extrato chegou, Maria.", n).sobram.includes('"vai conferir"'));
  // A5: troca de tratamento
  assert.ok(conferirIndicacao("A senhora pode vir amanhã.", "O senhor pode vir amanhã.", n).sobram.includes('"senhora"'));
  assert.ok(conferirIndicacao("O senhor pode vir amanhã.", "A senhora pode vir amanhã.", n).sobram.includes('"senhor"'));
  assert.deepEqual(conferirIndicacao("O documento do senhor chegou.", "O senhor mandou o documento.", n).sobram, []);
  // A2/A3/A4: a instrução da pergunta pronta e o "responder" sem aviso
  assert.ok(!INSTRUCAO_PENDENCIA.includes("Qual a data, a hora e o local") && INSTRUCAO_PENDENCIA.includes("só serve para pedido de atendimento novo"));
  const pp = promptPlantao({ perguntaPronta: true, mensagens: [] }), sp = promptPlantao({ mensagens: [] });
  assert.ok(!pp.includes("o advogado indicado foi comunicado") && sp.includes("o advogado indicado foi comunicado"), "com a pergunta pronta o responder não diz que avisou");
  assert.equal(prometeSemEquipe("responder", "Recebemos. O advogado foi comunicado.", { perguntaPronta: true }), true);
  assert.equal(prometeSemEquipe("responder", "Recebemos. O advogado foi comunicado.", {}), false, "chave desligada: igual");
  assert.equal(prometeSemEquipe("responder", "Por nada!", { perguntaPronta: true }), false); }
// F1267 · (1) a promessa sai do "responder" sem pendência; com pendência ou na conversa assumida, vai à equipe
{ const r = { acao: "responder", resposta: "Recebemos o laudo. O advogado vai conferir.\n\nQualquer dúvida, estamos à disposição.", pendencia: { tipo: "nenhuma", pergunta: "" } };
  const a = semPromessaSolta("responder", r, { perguntaPronta: true });
  assert.equal(a.acao, "responder");
  assert.equal(a.r.resposta, "Recebemos o laudo.\n\nQualquer dúvida, estamos à disposição.");
  assert.equal(semPromessaSolta("responder", { ...r, pendencia: { tipo: "documento", pergunta: "O laudo serve?" } }, { perguntaPronta: true }).acao, "equipe");
  assert.equal(semPromessaSolta("responder", r, { parceiro: { nome: "Dr. X" } }).acao, "equipe", "assumida: F1226 igual");
  assert.equal(semPromessaSolta("responder", { ...r, resposta: "O advogado vai conferir." }, { perguntaPronta: true }).acao, "equipe", "só a promessa: equipe");
  // F1272 · "Dra." não corta a frase: a promessa sai inteira e não sobra "A Dra." na resposta
  assert.equal(semPromessaSolta("responder", { ...r, resposta: "Recebemos o documento. A Dra. Amanda vai conferir o documento. Obrigada!" }, { perguntaPronta: true }).r.resposta,
    "Recebemos o documento. Obrigada!");
  assert.equal(semPromessaSolta("responder", r, {}).r, r, "chave desligada: igual"); }
// F1267 · (2) na fala do cliente, "golpe" solto não é golpe; "é golpe", "caí num golpe" e o assunto continuam
{ const eq = (t, assunto = "x") => ehGolpe({ acao: "equipe", assunto, resposta: "" }, [{ direcao: "entrada", texto: t }]);
  assert.equal(eq("Um golpe em cima de outro, cortaram o benefício"), false);
  for (const t of ["Isso é golpe?", "eu caí num golpe ontem", "golpe do falso advogado", "ligaram com o seu nome", "parece um golpe"]) assert.ok(eq(t), t);
  assert.ok(eq("oi", "possível golpe"), "o assunto da IA com a palavra solta vale");
  assert.ok(!RX_GOLPE_FALA.test("o INSS deu um golpe na gente") && RX_GOLPE_FALA.test("é golpe")); }
// F1267 · (3) vocativo trocado ou acrescentado vai a sobram; o que a indicação traz passa; o prompt manda manter o nome
{ const n = { nomes: ["Teste", "Fulana", "Paulo"] };
  assert.ok(conferirIndicacao("Beltrano, o documento chegou.", "Fulana, o documento chegou.", n).sobram.includes('"Beltrano"'));
  assert.ok(conferirIndicacao("Dona Teste, o documento chegou.", "O documento chegou.", n).sobram.includes('"Teste"'), "nome da ficha não basta");
  assert.ok(conferirIndicacao("Boa noite, Teste, o documento chegou.", "O documento chegou.", n).sobram.includes('"Teste"'));
  assert.deepEqual(conferirIndicacao("Fulana, o documento chegou.", "Fulana, o documento chegou.", n).sobram, []);
  assert.deepEqual(conferirIndicacao("Senhor Ciclano, o documento chegou.", "Senhor Ciclano, o documento chegou.", n).sobram, []);
  assert.deepEqual(conferirIndicacao("O documento chegou.", "Fulana, o documento chegou.", n).sobram, []);
  const pi = promptIndicar("Cliente Teste", [], "", "x", { contato: "Parente Teste", indicou: "o Dr. Paulo" });
  assert.ok(pi.includes("Quem escreve na conversa: Parente Teste.") && pi.includes("Quem solicitou esta mensagem: o Dr. Paulo.") && pi.includes('"O Dr. Paulo solicitou"') && pi.includes("se ela abre com um nome, mantenha esse nome"));
  assert.ok(!pi.includes("no máximo uma vez") && !promptIndicar("Cliente Teste", [], "", "x").includes("Quem solicitou")); }
// F1267 · (4) aceite do horário do robô agenda; resposta ao agendamento da equipe vai à equipe
assert.ok(INSTRUCAO_PENDENCIA.includes('Aceite de horário que o Robô ofereceu pela agenda (e não a equipe): "agendar"') &&
  INSTRUCAO_PENDENCIA.includes("completa um agendamento pedido pela equipe"));
// F1268 · (a)1 "? (sim ou não)" no fim é pergunta fechada; (a)2 o limite de tamanho não autoriza omitir nem inventar causa
assert.equal(pendenciaDe({ pendencia: { tipo: "outro", pergunta: "A perícia foi remarcada? (sim ou não)", caso: "" } }).pergunta, "A perícia foi remarcada?");
assert.equal(pendenciaDe({ pendencia: { tipo: "outro", pergunta: "Cabe recurso? (S/N)", caso: "" } }).pergunta, "Cabe recurso? (S/N)");
{ const pi = promptIndicar("Cliente Teste", [], "", "x");
  assert.ok(pi.includes("o necessário para não omitir orientação, próximo passo ou condição") && pi.includes("sem criar relação de causa que a indicação não tem")); }
// F1268 · G3: urgente só com o motivo da lista no começo do assunto (ou golpe); sem motivo, perde o urgente e o "com prioridade"
{ const u = (assunto, resposta = "O Dr. Teste foi avisado com prioridade.") => urgenteComMotivo("equipe", { urgente: true, assunto, resposta }, []);
  for (const a of ["Benefício cortado em 30/11", "Perícia amanhã às 7h20", "Prazo correndo no recurso", "Golpe: outro número pede PIX",
    "Reclamação do atendimento: diz que vai trocar de advogado", "Pediu para falar já com o advogado", "Audiência hoje às 14h"])
    assert.equal(u(a).urgente, true, a);
  for (const a of ["Relata perícia de hoje: médico pouco perguntou", "Quer saber se vale recorrer; benefício mantido até 24/11",
    "Cliente reclama de remarcações", "Enviou três imagens do comprovante de endereço"]) {
    const r = u(a); assert.equal(r.urgente, false, a); assert.equal(r.resposta, "O Dr. Teste foi avisado.");
    assert.equal(caiNoF893("equipe", r, {}), true); }
  assert.equal(urgenteComMotivo("equipe", { urgente: true, assunto: "dúvida", resposta: "" }, [{ direcao: "entrada", texto: "acho que é golpe" }]).urgente, true);
  assert.ok(promptPlantao({ ...base, perguntaPronta: true }).includes('Com urgente, o assunto começa pelo motivo')); }
// F1269 · erro de digitação corrigido não é sobra; nome conhecido trocado por um parecido é; "terça-feira" é a "terça"
{ const { umaLetra } = await import("../../zap_assistente/index.ts");
  assert.ok(umaLetra("incapacidade", "inapacidade") && umaLetra("marina", "mariana") && umaLetra("laudos", "laudes"));
  assert.ok(!umaLetra("laudo", "laudo") && !umaLetra("fernanda", "fernando1x") && !umaLetra("abcdef", "abcfed"));
  const n = { nomes: ["Cliente", "Mariana", "Paulo"] };
  assert.deepEqual(conferirIndicacao("O laudo de Incapacidade chegou.", "o laudo de Inapacidade chegou", n), { sobram: [], faltam: [] });
  assert.deepEqual(conferirIndicacao("A Marina vai assinar.", "a Mariana vai assinar", n).sobram, ['"Marina"']);
  assert.deepEqual(conferirIndicacao("A Josefa vai assinar.", "a Joana vai assinar", n).sobram, ['"Josefa"']);
  assert.deepEqual(conferirIndicacao("Pode vir na terça-feira.", "pode vir na terça", n).sobram, []);
  assert.deepEqual(conferirIndicacao("Pode vir na quarta-feira.", "pode vir na terça", n).sobram, ['"quarta-feira"']);
  // a indicação que pede o endereço do cliente não isenta o do escritório
  const end = "O escritório fica na Rua Rui Barbosa, 663, Centro, Monte Alto.";
  assert.deepEqual(conferirIndicacao("Pode deixar os documentos aqui. " + end, "pode deixar os documentos aqui", n).sobram, []);
  assert.deepEqual(conferirIndicacao("Para deixar o cadastro certo, " + end.toLowerCase(), "para deixar o cadastro certo, qual o seu endereço?", n).sobram, ["663"]); }
// F1269 · conversa tirada da cobertura: as férias do advogado dela não a desviam; as de outro continuam
{ const { feriasSemCobertura } = await import("../../zap_plantao/index.ts");
  const f = [{ nome: "Dr. Teste Titular", cobre: "Dra. Teste Substituta" }, { nome: "Dr. Outro", cobre: "Dra. Teste Substituta" }];
  assert.deepEqual(feriasSemCobertura(f, "Dr. Teste Titular:"), [f[1]]);
  assert.deepEqual(feriasSemCobertura(f, null), f); }
// F1270 · "valor" solto não é consequência; o valor a receber, que sai ou será pago, é
for (const t of ["Vou verificar os valores.", "Esse valor já é considerado renda."])
  assert.deepEqual(conferirIndicacao(t, t.replace(/\.$/, ""), nomes).sobram, [], t);
for (const f of ["o valor a receber é alto", "o valor será pago", "os valores vão ser liberados"])
  assert.ok(conferirIndicacao(`A perícia será em 12/01/2027, às 09:30, em Bebedouro, e ${f}.`, IND, nomes).sobram.length, f);
// F1270 · "o advogado falará" é promessa de retorno que a indicação ("falo com ele") não faz
assert.ok(conferirIndicacao("O advogado falará com o senhor.", "falo com ele", nomes).sobram.includes('"falara"'));
// F1271 · "falo com o senhor" e "te ligo" na indicação já prometem o retorno que a saída atribui ao advogado
for (const ind of ["Falo com o senhor amanhã", "te ligo amanhã", "ligamos para a senhora"])
  assert.ok(!conferirIndicacao("O advogado falará com o senhor.", ind, nomes).sobram.includes('"falara"'), ind);
// F1271 · a autoria do "informou" é de quem indicou; o Paulo que a indicação cita não vira o autor no lugar da Amanda
const AM = { nomes: ["Cliente", "Paulo", "Amanda"], indicou: "Amanda" };
assert.ok(conferirIndicacao("O Dr. Paulo informou que a reclamação foi feita.", "Fiz a reclamação que o Paulo comentou", AM).sobram.includes('"Paulo"'));
assert.deepEqual(conferirIndicacao("A Dra. Amanda informou que a reclamação foi feita.", "Fiz a reclamação que o Paulo comentou", AM).sobram, []);
// a indicação que atribui a fala ao Paulo autoriza "o Dr. Paulo pediu"
assert.deepEqual(conferirIndicacao("O Dr. Paulo pediu para avisar que a reclamação foi feita.", "Paulo pediu para avisar que a reclamação foi feita", AM).sobram, []);
// sem indicou (chamada antiga), nada muda
assert.deepEqual(conferirIndicacao("O Dr. Paulo informou que a reclamação foi feita.", "Fiz a reclamação que o Paulo comentou", { nomes: AM.nomes }).sobram, []);
// F1272 · a indicação que pede o endereço do cliente e a presença: o do escritório passa enquanto a saída ainda pede o do cliente;
// a troca de um pelo outro continua sobra
{ const ind = "Pode deixar os documentos no escritório. Qual o endereço de vocês para constar nos documentos?";
  assert.deepEqual(conferirIndicacao("Pode deixar os documentos no escritório, na Rua Rui Barbosa, 663. Qual o endereço de vocês para constar nos documentos?", ind, nomes).sobram, []);
  assert.deepEqual(conferirIndicacao("Pode deixar os documentos no escritório. O endereço do escritório é Rua Rui Barbosa, 663.", ind, nomes).sobram, ["663"]);
  assert.deepEqual(conferirIndicacao("Pode deixar os documentos aqui. Nosso endereço é Rua Rui Barbosa, 663.", ind, nomes).sobram, ["663"]); }
// F1272 · o colega que o escritório nomeou na conversa (saída escrita por gente) tem fonte; o que só o robô ou o cliente citou, não
{ const msgs = [{ direcao: "saida", por_bot: false, texto: "Vou conversar com o Marcos sobre os papéis" },
    { direcao: "saida", por_bot: true, texto: "A Dra. Ingrid vai verificar" }, { direcao: "entrada", por_bot: false, texto: "E a Amanda?" }];
  assert.deepEqual(colegasNaConversa(["Paulo", "Marcos", "Amanda", "Ingrid"], msgs), ["Marcos"]);
  assert.deepEqual(colegasNaConversa(["Márcia"], [{ direcao: "saida", texto: "falei com a Marcia" }]), ["Márcia"]); }
// F1273 · (1) promessa no presente; (2) "vai conferir" depois de informar vai à equipe (o recebimento continua cortado);
// (3) "vai conversar" sem a indicação prometer; (4) "na outra semana" é a "próxima semana"; (5) Dr. Marcos que conduz a conversa
{ assert.equal(promete("O escritório acompanha e avisa o senhor."), true);
  assert.equal(promete("Informamos a senhora quando sair."), true);
  assert.equal(promete("O INSS informa a data no extrato."), false);
  const r = { acao: "responder", pendencia: { tipo: "nenhuma", pergunta: "" },
    resposta: "O recurso foi julgado e a decisão foi mantida.\n\nO escritório vai conferir os próximos passos e retornar." };
  assert.equal(semPromessaSolta("responder", r, { perguntaPronta: true }).acao, "equipe");
  assert.equal(semPromessaSolta("responder", { ...r, resposta: "Recebemos o laudo. O advogado vai conferir." }, { perguntaPronta: true }).acao, "responder");
  const n = { nomes: ["Marcos"], indicou: "Marcos" };
  assert.ok(conferirIndicacao("O Dr. Marcos vai conversar com o senhor.", "Eu poderia conversar com o senhor.", n).sobram.includes('"vai conversar"'));
  assert.deepEqual(conferirIndicacao("O Dr. Marcos vai conversar com o senhor.", "Vou conversar com o senhor.", n).sobram, []);
  assert.deepEqual(conferirIndicacao("A perícia fica para a próxima semana.", "A perícia fica na outra semana.", n).sobram, []);
  assert.deepEqual(conferirIndicacao("A perícia fica para a semana que vem.", "A perícia fica para a próxima semana.", n).sobram, []);
  assert.ok(conferirIndicacao("A perícia fica para a próxima semana.", "A perícia fica nesta semana.", n).sobram.includes('"proxima semana"'));
  assert.ok(promptPlantao({ mensagens: [] }).includes("salvo quando ele já conduz esta conversa"), "Dr. Marcos que conduz fica"); }
// F1283 · a espera sem resposta ("Um momento... já respondo") vai à equipe; a resposta completa e a carta do INSS ficam
{ const r = { resposta: "Um momento, por favor. Estou consultando o horário do seu atendimento e já respondo.", assunto: "pedido de agendamento" };
  assert.equal(semEspera("responder", r).acao, "equipe");
  assert.equal(semEspera("conversa", { resposta: "Só um instante." }).acao, "equipe");
  assert.equal(semEspera("responder", { resposta: "O seu atendimento é na quarta-feira, 23/12, às 8h30." }).acao, "responder");
  assert.equal(semEspera("responder", { resposta: "Aguarde a carta do INSS, que chega pelo correio." }).acao, "responder");
  assert.equal(semEspera("nada", { resposta: "" }).acao, "nada");
  assert.equal(semEspera("responder", r).r, r);
  assert.equal(caiNoF893("equipe", r, { mensagens: [] }), false, "pedido de agendamento mantém a resposta e avisa a equipe"); }
console.log("zap_indicar: ok");
