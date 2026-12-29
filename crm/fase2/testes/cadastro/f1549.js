// F1549 · o inventário da autonomia (testes/auditoria) numa amostra fixa: o que se cria se edita, se exclui e se desfaz, a falha de
// gravação avisa, e no celular o Desfazer e o fim do menu ⋯ ficam ao alcance do toque. O inventário completo: node testes/auditoria/inventario.js
const { spawn } = require("child_process"), path = require("path");
const roda = (regex, env) => new Promise(ok => { let t = ""; const f = spawn(process.execPath, [path.join(__dirname, "..", "auditoria", "inventario.js"), "", regex],
  { env: { ...process.env, NODE_PATH: path.dirname(path.dirname(require.resolve("playwright"))), APP_HTML: path.join(__dirname, "app.html"), ...env } }); f.stdout.on("data", d => t += d); f.stderr.on("data", d => t += d); f.on("close", c => ok([c, t])); });
(async () => {
  let ruim = 0;
  for (const [regex, env] of [["Outra data|Regra da etapa|Cadastro repetido|Número do caso|Nome da visão|Cliente da conversa", {}], ["Outra data|Honorário|Regra da etapa", { FALHAR: "1" }], ["Campo nome do|Exigência|Perícia|Prospecto", { CELULAR: "1" }]]) {
    const [c, t] = await roda(regex, env); console.log(Object.keys(env)[0] || "COMPUTADOR"); console.log(t);
    const m = /(\d+)\/(\d+) itens aprovados/.exec(t); if (c || !m || m[1] !== m[2] || m[2] === "0") ruim++;
  }
  console.log(ruim ? `\n${ruim} partes com falha` : "\nTudo certo"); process.exit(ruim ? 1 : 0);
})();
