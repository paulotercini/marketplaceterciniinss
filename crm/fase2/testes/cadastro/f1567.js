// F1567 · dia fechado no CRM aparece fechado no Google; reaberto, a vaga volta a "Livre"
const assert = require("assert");
const { criarAgenda, quartas } = require("./agendagas");
const g = criarAgenda({ "t-adm": { nome: "Paulo", papel: "admin" } }, { aberta: true });
const q = quartas(5)[4];  // fora do recesso e do 13/01 (já fechado pela ordem F1452)
g.evento(q, "09:00", "09:45", "001 - Livre (anote o telefone)", { colorId: "9", transparency: "transparent" });
g.evento(q, "09:45", "10:15", "002 - Livre (anote o telefone)", { colorId: "2", transparency: "transparent" }); // do Dr. Marcos
const ch = o => JSON.parse(JSON.stringify(g.chamar(JSON.stringify(Object.assign({ token: "t-adm" }, o)))));
const titulos = () => g.eventos.filter(e => e.start.dateTime && e.start.dateTime.slice(0, 10) === q).map(e => e.summary).sort();
const r = ch({ acao: "bloquearPeriodo", profissional: "paulo", de: q, ate: q, motivo: "Não atende" });
assert(r.ok && r.google.fechadas === 1, JSON.stringify(r));
assert.deepStrictEqual(titulos(), ["002 - Livre (anote o telefone)", "Fechado · 001 - Livre (anote o telefone)"], "só a vaga do Paulo fecha");
const d = ch({ acao: "disponibilidade", profissional: "paulo", dias: 10 }).dias.find(x => x.data === q);
assert(!d || !(d.eventos || []).length, "a vaga fechada não aparece como compromisso no CRM");
const u = ch({ acao: "desbloquearPeriodo", profissional: "paulo", datas: [q] });
assert(u.ok && u.google.reabertas === 1, JSON.stringify(u));
assert.deepStrictEqual(titulos(), ["001 - Livre (anote o telefone)", "002 - Livre (anote o telefone)"], "reaberto, volta a Livre");
// o dia já fechado antes desta versão (13/01, ordem F1452) fecha no Google na primeira chamada do dia
const g2 = criarAgenda({ "t-adm": { nome: "Paulo", papel: "admin" } }, { aberta: true });
g2.evento(quartas(3)[2], "09:00", "09:45", "001 - Livre (anote o telefone)", { colorId: "9", transparency: "transparent" });
g2.chamar(JSON.stringify({ token: "t-adm", acao: "quemSouEu" }));
assert(/^Fechado · /.test(g2.eventos.find(e => e.summary.indexOf("001") >= 0).summary), "13/01 fechado no Google");
console.log("PASSOU  dia fechado no CRM fecha a vaga no Google e reabre (F1567)\n1/1 passaram");
