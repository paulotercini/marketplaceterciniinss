// F834 · piso de 12px: nenhuma regra de estilo do app declara letra abaixo de 12px. Uso: node f834.js
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../../app.html"), "utf8");
// exceção ordenada pelo Paulo (26.12.2026): as datas da linha do tempo diminuem quando não cabem em 12px (F1487)
const achados = src.replace(/^.*ltc-datas\.mn .*$/m, "").match(/font(-size)?:[^;}"']*?(?<![\d.])(\d|1[01])(\.\d+)?px/g) || [];
console.log((achados.length ? "FALHOU  " : "PASSOU  ") + "nenhuma letra abaixo de 12px" + (achados.length ? ": " + achados.slice(0, 5).join(" | ") : ""));
process.exit(achados.length ? 1 : 0);
