// F1443 · a mensagem do WhatsApp começa com maiúscula enquanto se escreve, com Ctrl+Z, sem tocar link, e-mail nem número. Uso: node f1443.js
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const app = [path.join(__dirname, "app.html"), path.join(__dirname, "../../app.html")].find(fs.existsSync);
const html = fs.readFileSync(app, "utf8");
const ini = html.indexOf("// F1443 ·"), fim = html.indexOf("}, true);", html.lastIndexOf('closest("#zap-enviar,#pp-zap-env")')) + 9;
let falhas = 0;
const conf = (nome, v) => { if (!v) falhas++; console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
(async () => {
  conf("bloco F1442 no app", ini > 0 && fim > ini);
  const b = await chromium.launch(), p = await b.newPage();
  await p.setContent('<textarea id="zap-txt"></textarea><textarea id="pp-zap-txt"></textarea><button id="pp-zap-env">E</button><script>' + html.slice(ini, fim) + "<\/script>");
  const escreve = async (campo, txt) => { await p.fill(campo, ""); await p.focus(campo); await p.keyboard.type(txt); return p.inputValue(campo); };
  for (const [e, s] of [["bom dia, tudo certo", "Bom dia, tudo certo"], ["oi, ok", "Oi, ok"], ["é isso", "É isso"], ["  bom dia", "  Bom dia"],
    ["www.site.com ok", "www.site.com ok"], ["https://x.com ok", "https://x.com ok"], ["fulano@x.com ok", "fulano@x.com ok"],
    ["123 ok", "123 ok"], ["/frase ok", "/frase ok"], ["eSocial ok", "eSocial ok"]]) conf(`"${e}" vira "${s}"`, (await escreve("#zap-txt", e)) === s);
  await escreve("#zap-txt", "bom "); await p.keyboard.press("Control+z"); await p.keyboard.type("dia");
  conf("Ctrl+Z volta a minúscula e não troca de novo", (await p.inputValue("#zap-txt")) === "bom dia");
  await escreve("#zap-txt", "ok"); await p.keyboard.press("Enter");
  conf("uma palavra com Enter", (await p.inputValue("#zap-txt")).startsWith("Ok"));
  await escreve("#pp-zap-txt", "sim"); await p.click("#pp-zap-env");
  conf("painel lateral: uma palavra pelo Enviar", (await p.inputValue("#pp-zap-txt")) === "Sim");
  conf("painel lateral: ao fechar a palavra", (await escreve("#pp-zap-txt", "obrigado pelo envio")) === "Obrigado pelo envio");
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
