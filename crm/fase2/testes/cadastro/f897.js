// F897 · botão Agendar ao lado do Indicar à IA abre as vagas da agenda para o cliente da conversa.
const fs = require("fs"), path = require("path");
const ler = f => fs.readFileSync(path.join(__dirname, "../../src/js/", f), "utf8");
let ok = 0, tot = 0; const conf = (n, v) => { tot++; if(v) ok++; console.log((v ? "PASSOU  " : "FALHOU  ") + n); };
conf("botão ao lado do Indicar à IA", /Indicar à IA<\/button>\s*<button[^>]*onclick="agendarAtendZap\(\)"[^>]*>Agendar</.test(ler("09-whatsapp.js")));
const m = /function agendarAtendZap\(\)\{.*\}/.exec(ler("41-agenda.js"));
let chamadas = [], aberta = false;
const f = new Function("zagAberta","zagAlternar","zagCarregar", m[0] + "return agendarAtendZap;")(
  () => aberta, () => { chamadas.push("alternar"); aberta = true; }, () => chamadas.push("carregar"));
f(); conf("fechada: abre a agenda", chamadas.join()==="alternar");
f(); conf("aberta: só recarrega as vagas", chamadas.join()==="alternar,carregar");
console.log(`${ok}/${tot} passaram`); process.exit(ok === tot ? 0 : 1);
