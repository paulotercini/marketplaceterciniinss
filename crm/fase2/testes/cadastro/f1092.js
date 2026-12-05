// F1092 · a placa de data mostra o ano quando não é o ano corrente ("jan/28"), para 03/01/2028 não parecer 2027. Uso: node f1092.js
const fs = require("fs"), path = require("path");
const js = fs.readFileSync(path.join(__dirname, "../../src/js/12-prazos.js"), "utf8");
const fn = js.match(/const MES_CURTO = [^\n]+\n/)[0] + js.match(/const mesCurtoAno = [\s\S]*?\n[^\n]*\};/)[0];
const mesCurtoAno = new Function(fn + "\nreturn mesCurtoAno;")();
const y = new Date().getFullYear();
const provas = [
  ["data de outro ano leva o ano", mesCurtoAno("2028-01-03") === "jan/28"],
  ["data do ano corrente fica só com o mês", mesCurtoAno(`${y}-03-02`) === "mar"],
  ["objeto Date também", mesCurtoAno(new Date(y + 1, 0, 3)) === `jan/${String(y + 1).slice(2)}`],
  ["sem data, vazio", mesCurtoAno("") === ""],
  ["nenhuma placa de data usa o mês sem o ano", !fs.readdirSync(path.join(__dirname, "../../src/js")).some(f => /<small>\$\{MES_CURTO\[/.test(fs.readFileSync(path.join(__dirname, "../../src/js", f), "utf8")))],
];
let falhas = 0;
for (const [nome, ok] of provas) { if (!ok) falhas++; console.log((ok ? "PASSOU  " : "FALHOU  ") + nome); }
process.exit(falhas ? 1 : 0);
