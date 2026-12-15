// F1293 · SAÚDE DAS INTEGRAÇÕES E AVISO NO CELULAR NO MENU DA CONTA (lote G2): o menu tem os dois itens,
// a janela lista as rotinas com a situação e o erro de tela vai com a versão e sem repetição. Dados fictícios.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const SAUDE = [{ nome: "DataJud (CNJ)", estado: "parado", ultimo: null, detalhe: "DataJud recusou a chave (HTTP 401)" },
  { nome: "Ponte do WhatsApp", estado: "ok", ultimo: new Date().toISOString(), detalhe: "batimento do servidor" }];
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(process.env.PW_EXE ? { executablePath: process.env.PW_EXE } : {});
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  const erros_tela = [];
  await ctx.route(SUPA + "/**", rota => {
    const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (/rpc\/saude_integracoes/.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SAUDE) });
    if (m === "POST" && /erros_tela/.test(u)) { erros_tela.push(JSON.parse(rota.request().postData())); return rota.fulfill({ status: 201, body: "" }); }
    if (m !== "GET") return rota.fulfill({ status: 204, body: "" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = []; p.on("pageerror", e => erros.push(e.message));
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  const menu = await p.$eval("#menu-conta", m => m.textContent);
  conf("ACE-01: menu da conta tem Aviso no celular", menu.includes("Aviso no celular"));
  conf("INT-03: menu da conta tem Saúde das integrações", menu.includes("Saúde das integrações"));
  await p.evaluate(() => janelaSaude());
  await p.waitForSelector(".saude-tab tbody tr");
  const tab = await p.textContent(".saude-tab");
  conf("janela lista DataJud parado com o motivo", tab.includes("DataJud") && tab.includes("Parada") && tab.includes("401"));
  conf("janela lista a ponte em dia", tab.includes("Ponte do WhatsApp") && tab.includes("Em dia"));
  await p.evaluate(() => { registrarErroTela("falha X", "a"); registrarErroTela("falha X", "b"); aviso("Não foi possível salvar: teste"); });
  await p.waitForTimeout(300);
  conf("NUC-06: erro repetido vai uma vez e leva a versão", erros_tela.filter(e => e.mensagem === "falha X").length === 1 && /\d+\.\d+/.test(erros_tela[0].versao || ""));
  conf("NUC-06: aviso de falha mostrado ao usuário também é registrado", erros_tela.some(e => e.onde === "aviso"));
  for (const [n, v] of ok) console.log(`${v ? "PASSOU" : "FALHOU"}  ${n}`);
  console.log(`erros de console: ${erros.length ? erros.join(" | ") : "nenhum"}`);
  const falhas = ok.filter(([, v]) => !v).length + erros.length;
  await nav.close(); s.close(); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error("FALHA", e); process.exit(1); });
