// F1252 · abas do WhatsApp sem repetição (pedido do Paulo, 13.12.2026): os nomes ficam, Minhas deixa de repetir as Novas,
// Encerradas sai do ⋯ para a última aba (F1253: só para o gestor) e cada aba explica o conteúdo ao passar o mouse. Dados fictícios.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO, EU } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const ha = min => new Date(Date.now() - min * 60000).toISOString();
const Z = n => `d1252000-0000-0000-0000-00000000000${n}`;
const T = {
  zap_conversas: [
    { id: Z(1), telefone: "5500000000001", chave: "1", nome_perfil: "Cliente Novo", atendente_id: EU, status: "aberta", nao_lidas: 2, ultima_em: ha(5), ultimo_texto: "oi" },
    { id: Z(2), telefone: "5500000000002", chave: "2", nome_perfil: "Cliente Aguarda", atendente_id: EU, status: "aberta", nao_lidas: 0, ultima_em: ha(50), ultimo_texto: "ok" },
    { id: Z(3), telefone: "5500000000003", chave: "3", nome_perfil: "Cliente Pendente", atendente_id: null, status: "aberta", nao_lidas: 1, ultima_em: ha(9), ultimo_texto: "bom dia" },
    { id: Z(4), telefone: "5500000000004", chave: "4", nome_perfil: "Cliente Encerrado", atendente_id: EU, status: "resolvida", nao_lidas: 0, ultima_em: ha(90), ultimo_texto: "obrigado" },
  ],
};
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ok = []; const conf = (n, v) => ok.push([n, !!v]); const erros = [];
  for (const [larg, alt, rot] of [[1440, 1000, "computador"], [390, 844, "celular"], [1440, 1000, "colaborador"]]) {
    if (rot === "colaborador") FIX.colaboradores[0] = { ...FIX.colaboradores[0], papel: "colaborador", cargo: "estagiario", gestor_zap: false };
    const ctx = await nav.newContext({ viewport: { width: larg, height: alt } });
    await ctx.addInitScript(([u, ss]) => {
      localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10");
    }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => {
      const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (m !== "GET") return rota.fulfill({ status: 204, body: "" });
      const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(T[t] || FIX[t] || []) });
    });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
    await p.waitForSelector("#app.logado");
    await p.waitForFunction(() => typeof D !== "undefined" && Array.isArray(D.casos) && D.colPorId && D.colPorId.size > 0);
    await p.evaluate(() => { zapFiltro = "novas"; irPara("whatsapp"); });
    await p.waitForSelector(".zl-filas button");
    const abas = await p.$$eval(".zl-filas button", bs => bs.map(b => [b.dataset.zf, b.title, b.scrollWidth <= b.clientWidth + 1]));
    const lista = async f => { await p.click(`.zl-filas [data-zf="${f}"]`); await p.waitForTimeout(150); return p.textContent(".zl-lista"); };
    if (rot === "computador") {
      conf("os nomes atuais ficam e Encerradas é a última aba", abas.map(a => a[0]).join() === (await p.evaluate(() => zapGestor()) ? "novas,minhas,sem,ia,todas,fim" : "novas,minhas,sem,ia,fim"));
      conf("cada aba explica o conteúdo ao passar o mouse", abas.every(a => a[1].length > 10));
      conf("Encerradas saiu do menu ⋯", !(await p.$('.zl-mais [data-zf="fim"]')));
      const nv = await lista("novas"), mi = await lista("minhas"), fi = await lista("fim");
      conf("Novas traz a conversa com mensagem nova", nv.includes("Cliente Novo") && !nv.includes("Cliente Aguarda"));
      conf("Minhas não repete a de Novas e traz a que aguarda o cliente", mi.includes("Cliente Aguarda") && !mi.includes("Cliente Novo"));
      conf("Encerradas traz a resolvida e não as abertas", fi.includes("Cliente Encerrado") && !fi.includes("Cliente Aguarda"));
    }
    if (rot === "colaborador") conf("F1253 · o colaborador não tem Todas nem Encerradas", abas.map(a => a[0]).join() === "novas,minhas,sem,ia");
    conf(`no ${rot}, todas as abas cabem sem corte`, abas.every(a => a[2]) && await p.$eval(".zl-filas", e => e.scrollWidth <= e.clientWidth + 1));
    await p.screenshot({ path: `f1252-${rot}.png` });
    await ctx.close();
  }
  conf("sem erro de página", !erros.length);
  await nav.close(); s.close();
  let falhou = 0;
  for (const [n, v] of ok) { console.log((v ? "ok   " : "FALHA ") + n); if (!v) falhou++; }
  if (erros.length) console.log(erros.join("\n"));
  console.log(`${ok.length - falhou}/${ok.length}`);
  process.exit(falhou ? 1 : 0);
})();
