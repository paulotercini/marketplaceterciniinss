// Recesso (03.12.2026): o Code.gs de verdade bloqueia todo dia a partir de CONFIG.FECHADO_DESDE, para os três profissionais.
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "..", "..", "agenda-quarta", "Code.gs"), "utf8"), ctx);
const { desde, f, bloq } = vm.runInContext("({ desde: CONFIG.FECHADO_DESDE, f: fechado_, bloq: diaBloqueado_ })", ctx);
if (desde) {
  const antes = new Date(Date.parse(desde + "T12:00:00Z") - 86400e3).toISOString().slice(0, 10);
  assert(!f(antes), "a véspera do recesso fica aberta");
  assert(f(desde) && f("2099-01-01"), "o recesso e o que vem depois ficam fechados");
  ["paulo", "marcos", "amanda"].forEach(id => assert(bloq(desde, { id }), "bloqueado para " + id));
  // F1404 · Marcos e Amanda reabrem em 04/01/2027 para a equipe; Paulo segue fechado; o robô do WhatsApp também (Paulo, 23.12)
  const equipe = { nome: "Amanda", papel: "equipe" }, robo = { nome: "Robô do WhatsApp", papel: "equipe" };
  ["marcos", "amanda"].forEach(id => {
    assert(f("2027-01-03", { id }, equipe), "recesso segue fechado para " + id);
    assert(!f("2027-01-04", { id }, equipe) && !f("2027-02-15", { id }, equipe), "2027 aberto para " + id + " pela equipe");
    assert(!f("2027-01-04", { id }, robo), "o robô do WhatsApp também oferece 2027 de " + id);
    assert(f("2027-01-04", { id }), "sem usuário, fechado");
  });
  assert(f("2027-01-04", { id: "paulo" }, equipe), "Paulo segue fechado em 2027");
}
console.log("PASSOU  recesso a partir de " + (desde || "(nenhum)") + "\n1/1 passaram");
