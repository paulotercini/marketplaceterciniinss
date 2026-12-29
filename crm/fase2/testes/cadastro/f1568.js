// F1568 · atendimento lançado no Google sem a cor do advogado em dia em que o Paulo não atende: o aviso sai em toda agenda
const assert = require("assert");
const { criarAgenda, quartas } = require("./agendagas");
const g = criarAgenda({ "t-adm": { nome: "Paulo", papel: "admin" } }, { aberta: true });
const quinta = new Date(Date.parse(quartas(2)[1] + "T12:00:00Z") + 86400e3).toISOString().slice(0, 10);
g.evento(quinta, "11:00", "11:30", "002 - Cliente Teste 5500000000001");                    // sem cor
g.evento(quinta, "13:00", "13:30", "002 - Cliente Teste 5500000000002", { colorId: "2" });  // com a cor do Dr. Marcos
g.evento(quartas(2)[1], "09:00", "09:45", "001 - Cliente Teste 5500000000003");             // sem cor na quarta: é do Paulo
const ch = p => JSON.parse(JSON.stringify(g.chamar(JSON.stringify({ token: "t-adm", acao: "disponibilidade", profissional: p, dias: 10 }))));
const m = ch("marcos");
assert.strictEqual((m.semCor || []).length, 1, "apenas o da quinta sem cor: " + JSON.stringify(m.semCor));
assert(m.semCor[0].data === quinta && m.semCor[0].inicio === "11:00", "data e hora");
assert(/sem a cor do advogado/.test(m.alerta) && !/Cliente Teste/.test(m.alerta), "o aviso não traz o nome do cliente");
console.log("PASSOU  aviso do atendimento sem a cor do advogado (F1568)\n1/1 passaram");
