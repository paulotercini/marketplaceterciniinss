// F1002 · propostas 13 e 17 da análise dos vídeos de 01.12.2026: o Indicar à IA mantém a caixa aberta até a resposta,
// guarda o texto se falhar, confirma o envio e reabre a conversa encerrada; a faixa "outra pessoa fala por ele"
// tolera a grafia próxima do mesmo nome
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CLI_CHEIO, CASO1 } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";

const escritas = [];
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
  }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url(), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    if (m !== "GET") { escritas.push(m + " " + t); return rota.fulfill({ status: 200, contentType: "application/json", body: m === "POST" ? JSON.stringify([{ id: "and-f1002", texto: "x" }]) : "[]" }); }
    let corpo = FIX[t] || [];
    const f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
    if (f) corpo = corpo.filter(x => x.cliente_id === f[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED/.test(m.text())) erros.push("console: " + m.text()); });
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);


  const r = await p.evaluate(async (caso) => {
    const out = {}, k = D.casoPorId.get(caso), c = D.cliPorId.get(k.cliente_id);
    const conv = {id:"00000000-0000-0000-0000-0000000000c1", cliente_id:c.id, status:"resolvida", telefone:"550000000011", nome_perfil:c.nome.split(" ")[0]};
    zapConvs = [conv]; zapAberta = conv.id;
    window.barraAssumir = () => false; window.pintarConversaGuardando = () => {}; window.destinoComAgendada = async () => ({status:"fila"});
    const chamadas = []; const apiOrig = window.api;
    let modo = "falha";
    window.api = async (u, o = {}) => {
      chamadas.push((o.method || "GET") + " " + u.split("?")[0] + (o.body ? " " + o.body : ""));
      if(/zap_assistente/.test(u)) return modo === "falha" ? {erro:"tempo esgotado"} : {texto:"Mensagem redigida pela assistente."};
      if(/zap_mensagens/.test(u) && o.method === "POST") return [{id:"m1", status:"fila"}];
      if(/zap_mensagens\?id=eq\.m1/.test(u)) return [{status:"enviada"}];
      return [];
    };
    indicarIaZap();
    document.getElementById("ia-indica").value = "o INSS remarcou a perícia";
    await enviarIndicacaoZap();
    out.caixaAberta = !!document.getElementById("ia-indica");
    out.botaoLivre = !document.getElementById("ia-indica-env").disabled;
    out.guardado = lerRascunho("ia:" + conv.id);
    out.semEnvio = !chamadas.some(x => /POST \/rest\/v1\/zap_mensagens/.test(x));
    fecharCaixa(); indicarIaZap();
    out.voltou = document.getElementById("ia-indica").value;
    modo = "ok";
    await enviarIndicacaoZap();
    out.fechou = !document.getElementById("ia-indica");
    out.limpo = lerRascunho("ia:" + conv.id) === "";
    out.enviou = chamadas.some(x => /POST \/rest\/v1\/zap_mensagens .*"por_bot":true/.test(x));
    out.reabriu = chamadas.some(x => /PATCH \/rest\/v1\/zap_conversas .*"status":"aberta"/.test(x)) && conv.status === "aberta";
    out.aviso = document.getElementById("aviso").textContent;
    window.api = apiOrig;
    // 17 · grafia próxima do mesmo nome não é outra pessoa
    const n = c.nome.split(" ")[0];
    conv.nome_perfil = n.slice(0, 1) + n.slice(2, 3) + n.slice(1, 2) + n.slice(3);
    out.trocada = nomeDiferente(conv);
    conv.nome_perfil = "Zulmiro";
    out.outro = nomeDiferente(conv);
    return out;
  }, CASO1);
  conf("13 · falha da IA deixa a caixa aberta, com o botão livre", r.caixaAberta && r.botaoLivre);
  conf("13 · o texto indicado fica guardado e volta ao reabrir", r.guardado === "o INSS remarcou a perícia" && r.voltou === "o INSS remarcou a perícia");
  conf("13 · sem texto da IA, nada vai ao cliente", r.semEnvio);
  conf("13 · com o texto, envia como assistente e fecha a caixa", r.enviou && r.fechou && r.limpo);
  conf("13 · conversa encerrada volta a aberta com o envio", r.reabriu);
  conf("13 · o aviso diz que o WhatsApp confirmou", /confirmada pelo WhatsApp/.test(r.aviso));
  conf("17 · letra trocada no nome do perfil não dispara a faixa", r.trocada === false);
  conf("17 · nome de outra pessoa continua disparando a faixa", r.outro === true);

  conf("sem erro de página", !erros.length);
  for (const [n, v] of ok) console.log(`${v ? "ok  " : "FALHOU"}  ${n}`);
  if (erros.length) console.log(erros.join("\n"));
  const falhas = ok.filter(([, v]) => !v).length + erros.length;
  console.log(`${ok.length - ok.filter(([, v]) => !v).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error("FALHA", e); process.exit(1); });
