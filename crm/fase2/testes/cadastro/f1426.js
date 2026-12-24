// F1426 · a frase começa com maiúscula ao digitar no campo de anotação, resposta e tarefa; abreviatura, data, número, link, colagem e texto antigo ficam como estão.
// Uso: node f1424.js (lê o trecho F1426 do app.html e digita tecla a tecla num campo do componente)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const html = fs.readFileSync(path.join(__dirname, "../../app.html"), "utf8");
const ini = html.indexOf("// F1426:"), fim = html.indexOf('document.addEventListener("compositionend", anMaiAplica);', ini);
if (ini < 0 || fim < 0) { console.log("FALHOU  trecho F1426 no app.html"); process.exit(1); }
const trecho = html.slice(ini, fim) + 'document.addEventListener("compositionend", anMaiAplica);';
const casos = [
  ["procurar o CNIS", "Procurar o CNIS"],
  ["pedi o CNIS. falta o PPP", "Pedi o CNIS. Falta o PPP"],
  ["03.12.2026 (A): benefício solicitado (P): ok.", "03.12.2026 (A): Benefício solicitado (P): Ok."],
  ["falar com o Dr. marcos", "Falar com o Dr. marcos"],
  ["ver o art. 29 e fls. dez", "Ver o art. 29 e fls. dez"],
  ["prazo em 12.01.2027. depois", "Prazo em 12.01.2027. depois"],
  ["site gov.br e email a@b.com", "Site gov.br e email a@b.com"],
  ["ligou? sim! veio", "Ligou? Sim! Veio"],
  ["aguardando... talvez", "Aguardando... talvez"],
  ["ver item A. depois", "Ver item A. depois"],
  ["linha um\nlinha dois", "Linha um\nLinha dois"],
  ["eSocial pendente", "eSocial pendente"], ["iPhone. ok", "iPhone. Ok"],
];
const ok = [], conf = (n, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + n); };
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.setContent(`<div class="an-esc"><textarea id="t"></textarea></div><div class="an-campo"><input id="r" type="text"></div><input id="fora" type="text"><script>${trecho}<\/script>`);
  for (const [dig, esp] of casos) {
    await p.fill("#t", ""); await p.focus("#t");
    for (const ch of dig) { if (ch === "\n") await p.keyboard.press("Shift+Enter"); else await p.keyboard.type(ch); }
    const v = await p.inputValue("#t"); conf(`${JSON.stringify(dig)} → ${JSON.stringify(v)}`, v === esp);
  }
  // cursor no lugar: digita no meio, depois da maiúscula
  await p.fill("#t", ""); await p.focus("#t"); await p.keyboard.type("procurar");
  conf("cursor fica ao fim da palavra", await p.$eval("#t", t => t.selectionStart === 8 && t.selectionEnd === 8));
  // colar e texto já existente não mudam
  await p.fill("#t", "texto antigo"); conf("valor preexistente intacto", (await p.inputValue("#t")) === "texto antigo");
  await p.$eval("#t", t => { t.value = ""; t.focus(); }); await p.evaluate(() => document.execCommand("insertText", false, "x")); // insertText de uma letra conta como digitação
  conf("digitação por insertText corrige", (await p.inputValue("#t")) === "X");
  await p.fill("#t", "teste"); conf("preenchimento de uma vez (fill) intacto", (await p.inputValue("#t")) === "teste");
  await p.$eval("#t", t => { t.value = ""; t.dispatchEvent(new InputEvent("input", { inputType: "insertFromPaste", bubbles: true })); t.value = "colado"; t.dispatchEvent(new InputEvent("input", { inputType: "insertFromPaste", bubbles: true })); });
  conf("texto colado intacto", (await p.inputValue("#t")) === "colado");
  // Responder (campo da tarefa) corrige; campo fora do componente, não
  await p.focus("#r"); await p.keyboard.type("ok, feito"); conf("Responder corrige", (await p.inputValue("#r")) === "Ok, feito");
  await p.focus("#fora"); await p.keyboard.type("busca"); conf("campo fora do componente intacto", (await p.inputValue("#fora")) === "busca");
  await b.close();
  const f = ok.filter(x => !x).length; console.log(f ? `${f} FALHA(S)` : `TUDO OK (${ok.length})`); process.exit(f ? 1 : 0);
})();
