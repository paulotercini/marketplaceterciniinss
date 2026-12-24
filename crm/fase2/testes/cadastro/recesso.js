// Recesso (03.12.2026): o Code.gs de verdade bloqueia todo dia a partir de CONFIG.FECHADO_DESDE, para os três profissionais.
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "..", "..", "agenda-quarta", "Code.gs"), "utf8"), ctx);
const { desde, f, bloq } = vm.runInContext("({ desde: CONFIG.FECHADO_DESDE, f: fechado_, bloq: diaBloqueado_ })", ctx);
if (desde) {
  const antes = new Date(Date.parse(desde + "T12:00:00Z") - 86400e3).toISOString().slice(0, 10);
  assert(!f(antes), "a véspera do recesso fica aberta");
  assert(f(desde) && f("2027-01-03"), "o recesso fica fechado até 03/01/2027");
  // F1452 · ordem do Paulo (24.12.2026): o recesso acaba em 03/01/2027 para os três, com ou sem usuário
  assert(!f("2027-01-04") && !f("2099-01-01", { id: "paulo" }), "depois do recesso, ninguém fica fechado");
  ["paulo", "marcos", "amanda"].forEach(id => assert(bloq(desde, { id }), "bloqueado para " + id));
  // F1404 · Marcos e Amanda reabrem em 04/01/2027 para a equipe; o robô do WhatsApp também (Paulo, 23.12)
  const equipe = { nome: "Amanda", papel: "equipe" }, robo = { nome: "Robô do WhatsApp", papel: "equipe" };
  ["marcos", "amanda"].forEach(id => {
    assert(f("2027-01-03", { id }, equipe), "recesso segue fechado para " + id);
    assert(!f("2027-01-04", { id }, equipe) && !f("2027-02-15", { id }, equipe), "2027 aberto para " + id + " pela equipe");
    assert(!f("2027-01-04", { id }, robo), "o robô do WhatsApp também oferece 2027 de " + id);
  });
  assert(!f("2027-01-06", { id: "paulo" }, equipe), "Paulo atende em 2027 (F1452)");
}
// F1431 · cada advogado mexe apenas na própria agenda; o Paulo, nas três; o robô, em nenhuma. Abrir a partir de vale sem publicar.
{
  const { pode, meu, prof } = vm.runInContext("({ pode: podeMexer_, meu: meuProfissional_, prof: id => ({ id }) })", ctx);
  assert(pode({ nome: "Marcos", papel: "equipe" }, { id: "marcos" }) && !pode({ nome: "Marcos", papel: "equipe" }, { id: "amanda" }), "Marcos apenas na dele");
  assert(pode({ nome: "Paulo", papel: "admin" }, { id: "amanda" }), "Paulo nas três");
  assert(!pode({ nome: "Ingrid", papel: "equipe" }, { id: "paulo" }) && !pode({ nome: "Robô do WhatsApp", papel: "equipe" }, { id: "paulo" }), "recepção e robô em nenhuma");
  assert(meu({ nome: "amanda" }) === "amanda", "nome sem diferença de caixa");
  const equipe = { nome: "Amanda", papel: "equipe" };
  if (desde) {
    assert(!f("2027-01-02", { id: "paulo", reabre: "2027-01-02" }, equipe), "Paulo reaberto pelo botão dentro do recesso");
    assert(f("2027-01-02", { id: "marcos", reabre: "" }, equipe), "data vazia fecha até o fim do recesso");
    assert(vm.runInContext("fimDoRecesso_('') === '2027-01-04' && fimDoRecesso_('2027-03-01') === '2027-01-04' && fimDoRecesso_('2027-01-02') === '2027-01-02'", ctx), "a reabertura nunca passa de 04/01/2027");
  }
}
console.log("PASSOU  recesso a partir de " + (desde || "(nenhum)") + "\n1/1 passaram");
