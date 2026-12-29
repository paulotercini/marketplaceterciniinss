// F1551 · Gestão do caso, botão a botão (itens em testes/auditoria/gestao-itens.js): administrador, recepção e gravação recusada.
// O inventário completo: ITENS=gestao-itens.js node testes/auditoria/inventario.js
const { spawn } = require("child_process"), path = require("path");
const roda = (regex, env) => new Promise(ok => { let t = ""; const f = spawn(process.execPath, [path.join(__dirname, "..", "auditoria", "inventario.js"), "", regex],
  { env: { ...process.env, ITENS: "gestao-itens.js", NODE_PATH: path.dirname(path.dirname(require.resolve("playwright"))), APP_HTML: path.join(__dirname, "app.html"), ...env } }); f.stdout.on("data", d => t += d); f.stderr.on("data", d => t += d); f.on("close", c => ok([c, t])); });
(async () => {
  let ruim = 0;
  for (const [regex, env] of [["datas do alto|· NB|automática|Fundidos", {}], ["Verificação|Cartões|Protocolos|janelas", { PAPEL: "recepcao" }], ["datas do alto|Verificação|Judicial", { FALHAR: "1" }]]) {
    const [c, t] = await roda(regex, env); console.log(Object.keys(env)[0] || "COMPUTADOR"); console.log(t);
    const m = /(\d+)\/(\d+) itens aprovados/.exec(t); if (c || !m || m[1] !== m[2] || m[2] === "0") ruim++;
  }
  console.log(ruim ? `\n${ruim} partes com falha` : "\nTudo certo"); process.exit(ruim ? 1 : 0);
})();
