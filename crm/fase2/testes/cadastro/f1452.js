// F1452 · ordem do Paulo (24.12.2026): o recesso termina em 03/01/2027; o Dr. Paulo atende em 06/01 e 20/01, com os horários
// da última quarta com vagas, e não atende em 13/01; o Abrir o dia copia horários e códigos da semana anterior. Code.gs de verdade.
const assert = require("assert");
const { criarAgenda } = require("./agendagas");
const g = criarAgenda({ "t-adm": { nome: "Paulo", papel: "admin" }, "t-rec": { nome: "Ingrid", papel: "equipe" } });
// a quarta de 16/12/2026 do Dr. Paulo: duas vagas e um atendimento marcado (cor 9)
g.evento("2026-12-16", "09:00", "09:45", "001 - Livre", { colorId: "9" });
g.evento("2026-12-16", "09:45", "10:15", "002 - Cliente Teste 5500000000001", { colorId: "9" });
g.evento("2026-12-16", "10:15", "10:45", "002 - Livre", { colorId: "9" });
g.evento("2026-12-16", "12:30", "13:30", "Almoço", { colorId: "9" });
const ch = (token, acao, d) => g.chamar(JSON.stringify({ token, acao, ...d }));
const m = ch("t-adm", "modeloDoDia", { profissional: "paulo", data: "2027-01-27" });   // a primeira chamada cumpre a ordem
assert(!ch("t-rec", "modeloDoDia", { profissional: "paulo", data: "2027-01-27" }).ok, "a recepção não lê o modelo do advogado");
const disp = ch("t-adm", "disponibilidade", { profissional: "paulo", dias: 3 });
assert(disp.ajustes.reabre === "2027-01-04", "o Dr. Paulo reabre no fim do recesso: " + disp.ajustes.reabre);
assert(disp.ajustes.folgas.includes("2027-01-13") && disp.ajustes.motivos["2027-01-13"] === "Não atende", "13/01 fechado com o motivo");
const sp = e => new Date(new Date(e.start.dateTime).getTime() - 3 * 3600e3).toISOString();
const vagasEm = d => g.eventos.filter(e => /Livre/.test(e.summary) && sp(e).slice(0, 10) === d).map(e => sp(e).slice(11, 16) + " " + e.summary.slice(0, 3)).sort();
assert.deepStrictEqual(vagasEm("2027-01-06"), ["09:00 001", "09:45 002", "10:15 002"], "06/01 recebe os horários de 16/12, o atendimento vira vaga do mesmo tipo e o almoço fica de fora");
assert.deepStrictEqual(vagasEm("2027-01-20"), vagasEm("2027-01-06"), "20/01 igual");
assert.strictEqual(vagasEm("2027-01-13").length, 0, "13/01 sem vaga");
assert(m.ok && m.fonte === "2027-01-20" && m.horarios.length === 3, "Abrir o dia de 27/01 copia a quarta anterior com vagas: " + JSON.stringify(m));
const n = g.eventos.length; ch("t-adm", "disponibilidade", { profissional: "paulo", dias: 3 });
assert.strictEqual(g.eventos.length, n, "a ordem é cumprida uma vez só");
// o recesso de 24/12 a 03/01 continua; depois, nenhum advogado fica fechado pelo recesso
const marcos = ch("t-adm", "disponibilidade", { profissional: "marcos", dias: 3 });
assert(marcos.ajustes.reabre === "2027-01-04", "Dr. Marcos também reabre em 04/01");
console.log("PASSOU  fim do recesso, ordem de 06, 13 e 20/01 e Abrir o dia (F1452)\n1/1 passaram");
