// node --experimental-strip-types testes/funcoes/zap_indicar.test.mjs
// F1257 · Indicar à IA: conferência determinística, avisos, fato com validade e a pergunta pronta do plantão
import assert from "node:assert/strict";
import { numerosDe, guardarNumeros, conferirIndicacao, marcasErradas, avisosIndicacao, fatoDe, NUM_ESCRITORIO } from "../../zap_assistente/index.ts";
import { ESQUEMA, esquemaPlantao, PENDENCIA_TIPOS, pendenciaDe, promptPlantao, INSTRUCAO_PENDENCIA, anotacoesEquipe, valeDoFato } from "../../zap_plantao/index.ts";

// numerosDe é o mesmo extrator do guardarNumeros
assert.deepEqual(numerosDe("perícia 12/01/2027 às 9h30, protocolo 123.456"), ["12/01/2027", "9", "30", "123.456"]);
assert.deepEqual(numerosDe("sem número"), []);
assert.deepEqual(guardarNumeros("dia 12/01 às 9h30").nums, numerosDe("dia 12/01 às 9h30"));

const IND = "Informar a data da perícia: 12/01/2027, às 09:30, local: agência do INSS de Bebedouro.";
const nomes = { nomes: ["Cliente", "Paulo"] };
// a saída fiel passa, com saudação, endereço e horário do escritório e o colega que indicou
assert.deepEqual(conferirIndicacao("Bom dia, Cliente. O Dr. Paulo informou que a sua perícia será em 12/01/2027, às 09:30, na agência do INSS de Bebedouro. Dúvidas, das 7h às 17h na Rua Rui Barbosa, 663, Centro, Monte Alto.", IND, nomes),
  { sobram: [], faltam: [] });
assert.deepEqual(NUM_ESCRITORIO, ["663", "7", "17"]);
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
assert.deepEqual(marcasErradas("dia ⟦1⟧ e de novo ⟦1⟧ às ⟦2⟧h⟦3⟧", 3), [1]);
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

// fato com validade, no fuso de Brasília
const K = "00000000-0000-0000-0000-0000000000a1";
const f1 = fatoDe({ tipo: "data_ato", caso_id: K, ato: "perícia", data: "2027-01-12", hora: "09:30", local: "agência do INSS" }, new Date("2026-12-15T01:00:00Z"));
assert.equal(f1.validade, "data");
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
console.log("zap_indicar: ok");
