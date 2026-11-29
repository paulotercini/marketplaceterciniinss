// F876 · paleta com grupos, trecho sublinhado e aria-activedescendant; lista vazia com botão de ação.
const fs = require("fs"), path = require("path");
const ler = f => fs.readFileSync(path.join(__dirname, "../../src/js/", f), "utf8");
const pega = (src, nome) => { const m = new RegExp(`function ${nome}\\([\\s\\S]*?\\n}\\n`).exec(src); if(!m) throw nome; return m[0]; };
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
const semAcento = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "");
let ok = 0, tot = 0; const conf = (n, v) => { tot++; if(v) ok++; console.log((v ? "PASSOU  " : "FALHOU  ") + n); };
const vazioAcao = new Function("esc", pega(ler("00-inicio.js"), "vazioAcao") + "return vazioAcao;")(esc);
conf("vazio com botão", /class="vazio-bt"[^>]*>Novo</.test(vazioAcao("Nada.", "Novo", "x()")));
conf("vazio sem ação não tem botão", !vazioAcao("Nada.", "", "").includes("button"));
const ul = { innerHTML: "", querySelectorAll: () => [], querySelector: () => null }, attr = {};
const inp = { setAttribute: (k, v) => attr[k] = v, removeAttribute: k => delete attr[k] };
const document = { getElementById: () => ul, querySelector: () => inp };
const itens = [{tipo:"Ação",rot:"Pesquisar"},{tipo:"Lista",rot:"Prazos"},{tipo:"Cliente",rot:"Cliente Teste"}];
const pintar = new Function("document","esc","semAcento","itensPaleta",
  "let _palIt, _palI;" + pega(ler("42-whatsapp.js"), "pintarPaleta") + "return pintarPaleta;")(document, esc, semAcento, () => itens);
pintar("tes", 2);
conf("três grupos", (ul.innerHTML.match(/pal-grupo/g) || []).length === 3);
conf("trecho sublinhado", ul.innerHTML.includes("Cliente <u>Tes</u>te"));
conf("opção ativa anunciada", attr["aria-activedescendant"] === "pal-o2" && attr.role === "combobox");
console.log(`${ok}/${tot} passaram`); process.exit(ok === tot ? 0 : 1);
