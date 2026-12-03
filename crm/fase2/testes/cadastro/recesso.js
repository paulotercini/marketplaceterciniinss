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
}
console.log("PASSOU  recesso a partir de " + (desde || "(nenhum)") + "\n1/1 passaram");
