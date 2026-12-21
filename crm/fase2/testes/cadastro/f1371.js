// F1371 · WHATSAPP NO CELULAR (390 px): o gestor assume pelo topo a conversa de um colega (o link "tirar de" não
// cabia e ficava escondido), com confirmação; a situação "não abriu" cabe inteira e o "Sem cliente vinculado" sai do
// topo (Vincular segue no ⋯). Nenhum botão do topo sai da tela. Dados fictícios.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const DIR = __dirname;
const { FIX, SESSAO, EU } = require(DIR + "/fixturas");
const SUPA = "https://ficticio.supabase.co";
const AM = "a2000000-0000-0000-0000-000000000001", CV = "d2000000-0000-0000-0000-000000000001", CV2="d2000000-0000-0000-0000-000000000002";
const agora = new Date().toISOString(), dep = new Date(Date.now()+2*864e5).toISOString();
const T = {
  colaboradores: [...FIX.colaboradores, { id: AM, nome: "Meissa", inicial: "M", cor: "#0a7d43", papel: "colaborador", ativo: true, atende_zap: true, cargo: "advogado" }],
  zap_conversas: [{ id: CV, telefone: "5516999990011", chave: "99990011", nome_perfil: "contatoficticio81", cliente_id: null, atendente_id: AM, status: "aberta", nao_lidas: 2,
      ultima_em: agora, ultima_entrada_em: agora, ultimo_texto: "oi", bot_ativo: false, retorno_em: dep, retorno_nota: "Cliente enviou segundo áudio ainda sem transcrição, precisa ser ouvido",
      plantao: { modo: "equipe", pergunta: "Cliente enviou segundo áudio ainda sem transcrição; precisa ser ouvido" } },
    { id: CV2, telefone: "5516999990012", chave: "99990012", nome_perfil: "semninguem", cliente_id: null, atendente_id: null, status: "aberta", nao_lidas: 1, ultima_em: agora, ultimo_texto: "oi" }],
  zap_mensagens: [{ id: "m1", seq: 1, conversa_id: CV, direcao: "entrada", tipo: "texto", texto: "Segunda ferro na lateral", status: "entregue", criado_em: agora },
                  { id: "m2", seq: 1, conversa_id: CV2, direcao: "entrada", tipo: "texto", texto: "oi", status: "entregue", criado_em: agora }],
};
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(DIR, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => { const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (m !== "GET") return rota.fulfill({ status: 200, contentType: "application/json", body: /zap_painel/.test(u)?JSON.stringify({totais:{},setores:[],atendentes:[]}):"null" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1]; let c = T[t] || FIX[t] || [];
    const cv = u.match(/conversa_id=eq\.([0-9a-f-]+)/); if (cv && t !== "mencoes") c = c.filter(x => x.conversa_id === cv[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(c) }); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage(); p.on("pageerror", e => { console.log("FALHA pageerror " + e.message); process.exitCode = 1; });
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado.celular");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  const escritas = [];
  p.on("request", q => { if (q.method() !== "GET" && q.url().includes("/rpc/")) escritas.push(q.url()); });
  const topo = () => p.evaluate(() => [...document.querySelectorAll(".zap-topo button, .zap-topo summary, .zap-topo .zt-sit")]
    .filter(e => { const r = e.getBoundingClientRect(); return getComputedStyle(e).display !== "none" && r.width > 0; })
    .map(e => { const r = e.getBoundingClientRect(); return { t: (e.getAttribute("aria-label") || e.innerText).trim().replace(/\s+/g, " "), dir: r.right, cortado: e.scrollWidth > e.clientWidth + 1 }; }));
  await p.evaluate(() => { zapFiltro = "todas"; irPara("whatsapp"); });
  await p.waitForSelector(".zap-conv");
  await p.evaluate(id => abrirConversa(id), CV); await p.waitForSelector(".zap-topo"); await p.waitForTimeout(300);
  let t = await topo();
  const ass = t.find(x => x.t.startsWith("Assumir"));
  conf("gestor no celular: Assumir à vista no topo da conversa da colega", ass && ass.dir <= 390);
  conf("nenhum controle do topo sai da tela", t.every(x => x.dir <= 391));
  conf(`a situação “com Meissa · não abriu” cabe sem corte (${JSON.stringify(t.filter(x => /Meissa/.test(x.t)))})`, t.some(x => /^com Meissa · não abriu$/.test(x.t) && !x.cortado));
  conf("“Sem cliente vinculado” não ocupa o topo do celular", !t.some(x => x.t === "Sem cliente vinculado"));
  await p.evaluate(() => document.querySelector(".zt-mais").open = true);
  conf("Vincular continua no ⋯", (await p.textContent(".zt-mais .zt-menu")).includes("Vincular"));
  await p.evaluate(() => document.querySelector(".zt-mais").open = false);
  let pergunta = "";
  p.once("dialog", d => { pergunta = d.message(); d.dismiss(); });
  await p.tap(".zt-acoes .zt-tomar"); await p.waitForTimeout(300);
  conf("tirar da colega pede confirmação", pergunta === "Tirar a conversa de Meissa e assumir?");
  conf("recusada a confirmação, nada é gravado", !escritas.some(u => /zap_assumir/.test(u)));
  p.once("dialog", d => d.accept());
  await p.tap(".zt-acoes .zt-tomar"); await p.waitForTimeout(400);
  conf("confirmada, chama zap_assumir", escritas.some(u => /zap_assumir/.test(u)));
  await p.evaluate(id => abrirConversa(id), CV2); await p.waitForTimeout(300);
  t = await topo();
  conf("conversa sem atendente: Assumir comum no topo, sem o de gestor", t.some(x => x.t.startsWith("Assumir")) && !(await p.$(".zt-tomar")));
  await p.evaluate(() => localStorage.setItem("crm_ver_como", "colab"));
  await p.evaluate(id => abrirConversa(id), CV); await p.waitForTimeout(300);
  conf("colaborador não vê o Assumir de gestor", !(await p.$(".zt-tomar")));
  const falhas = ok.filter(([, v]) => !v);
  for (const [n, v] of ok) console.log((v ? "ok   " : "FALHA") + " " + n);
  await nav.close(); s.close(); process.exit(falhas.length ? 1 : 0);
})();
