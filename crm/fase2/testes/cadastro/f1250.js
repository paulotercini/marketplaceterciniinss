// F1250 · aviso explícito de transferência (pedido do Paulo, 13.12.2026): a conversa transferida para mim fica em
// destaque na lista e em Novas, a conversa mostra quem transferiu, quando e o motivo, e o cartão no alto avisa em
// qualquer tela. Dados fictícios.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO, EU } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const Z1 = "d1250000-0000-0000-0000-000000000001", Z2 = "d1250000-0000-0000-0000-000000000002";
const OUTRO = "c1250000-0000-0000-0000-000000000001";
const ha = min => new Date(Date.now() - min * 60000).toISOString();
const T = {
  colaboradores: [...FIX.colaboradores, { id: OUTRO, nome: "Marcos Teste", inicial: "M", cor: "#2564cf", papel: "colaborador", ativo: true, atende_zap: true, cargo: "advogado" }],
  zap_conversas: [
    { id: Z1, telefone: "5500000000001", chave: "00000001", nome_perfil: "Cliente Teste", atendente_id: EU, status: "aberta", nao_lidas: 0,
      ultima_em: ha(30), ultimo_texto: "preciso de ajuda", atendente_viu_em: ha(60) },
    { id: Z2, telefone: "5500000000002", chave: "00000002", nome_perfil: "Outro Teste", atendente_id: EU, status: "aberta", nao_lidas: 0,
      ultima_em: ha(40), ultimo_texto: "ok", atendente_viu_em: ha(5) },
  ],
  zap_mensagens: [{ id: "m1", seq: 1, conversa_id: Z1, direcao: "entrada", tipo: "texto", texto: "preciso de ajuda", status: "entregue", criado_em: ha(30), momento: ha(30) }],
  zap_transferencias: [
    { conversa_id: Z1, de_id: OUTRO, para_id: EU, motivo: "cliente pediu o Dr. Paulo", tipo: "pessoa", por: OUTRO, em: ha(10) },
    { conversa_id: Z2, de_id: OUTRO, para_id: EU, motivo: null, tipo: "pessoa", por: OUTRO, em: ha(20) },
  ],
  mencoes: [{ id: "mc1", de_id: OUTRO, para_id: EU, conversa_id: Z1, texto: "💬 Marcos Teste transferiu para você a conversa com Cliente Teste — cliente pediu o Dr. Paulo", criado_em: ha(10), lida_em: null }],
};
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  const escritas = [];
  await ctx.route(SUPA + "/**", rota => {
    const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (m !== "GET") { const c = rota.request().postData(); escritas.push({ u, m, b: c ? JSON.parse(c) : null });
      if (/mencoes\?id=eq\.mc1/.test(u) && m === "PATCH") T.mencoes[0].lida_em = new Date().toISOString();
      return rota.fulfill({ status: 204, body: "" }); }
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    let corpo = T[t] || FIX[t] || [];
    const conv = u.match(/conversa_id=eq\.([0-9a-f-]+)/); if (conv) corpo = corpo.filter(x => x.conversa_id === conv[1]);
    const ids = u.match(/[?&]id=in\.\(([^)]*)\)/); if (ids) corpo = corpo.filter(x => ids[1].split(",").includes(x.id));
    if (t === "mencoes" && /lida_em=is\.null/.test(u)) corpo = corpo.filter(x => !x.lida_em);
    if (t === "zap_transferencias" && /para_id=eq\./.test(u)) corpo = corpo.filter(x => x.para_id === EU && x.por !== EU);
    if (t === "zap_transferencias" && conv) corpo = [...corpo].sort((a, b) => a.em < b.em ? 1 : -1);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = []; p.on("pageerror", e => erros.push("pageerror: " + e.message));
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.colPorId && D.colPorId.size > 1);

  // o cartão no alto, em qualquer tela
  await p.evaluate(() => { tocarAvisoZap = () => {}; zapSomVisto = null; return vigiarZapSom(); });
  await p.waitForSelector("#aviso-transf", { timeout: 5000 }).catch(() => {});
  const cart = await p.textContent("#aviso-transf").catch(() => "");
  conf("o cartão no alto avisa a transferência com quem transferiu e o motivo", /Conversa transferida para você/.test(cart) && cart.includes("Marcos Teste") && cart.includes("cliente pediu"));
  await p.screenshot({ path: "f1250-cartao.png" });

  // a lista: em destaque e em Novas, só a que eu ainda não abri depois da transferência
  await p.evaluate(() => { zapFiltro = "novas"; irPara("whatsapp"); });
  await p.waitForSelector(".zap-conv");
  conf("a transferida e não aberta fica em Novas, em destaque, com quem transferiu", await p.evaluate(id => {
    const el = document.querySelector(`.zap-conv[data-zc="${id}"]`);
    return !!el && el.classList.contains("transf") && /Transferida para você por Marcos/.test(el.textContent); }, Z1));
  conf("a transferida já aberta depois da transferência não fica em destaque", !(await p.$(`.zap-conv[data-zc="${Z2}"]`)));
  await p.screenshot({ path: "f1250-lista.png" });

  // a conversa: faixa com quem, quando e o motivo; Ciente esconde
  await p.click(`.zap-conv[data-zc="${Z1}"]`);
  await p.waitForSelector(".zap-topo");
  await p.waitForSelector(".zt-transf", { timeout: 5000 }).catch(() => {});
  const fx = await p.textContent(".zt-transf").catch(() => "");
  conf("a conversa mostra a faixa: Marcos transferiu para você, quando e o motivo", fx.includes("Marcos Teste") && fx.includes("transferiu esta conversa para você") && fx.includes("Motivo: cliente pediu o Dr. Paulo"));
  await p.screenshot({ path: "f1250-conversa.png" });
  conf("abrir pelo clique marca que vi e tira o destaque da lista", await p.evaluate(id => !document.querySelector(`.zap-conv[data-zc="${id}"]`)?.classList.contains("transf"), Z1));
  await p.click(".zt-transf .btn-mini");
  conf("Ciente esconde a faixa", !(await p.$(".zt-transf")));

  // o cartão some quando a conversa já foi aberta
  T.zap_conversas[0].atendente_viu_em = new Date().toISOString();
  await p.evaluate(() => vigiarZapSom());
  await p.waitForTimeout(300);
  conf("depois de abrir a conversa, o cartão some", !(await p.$("#aviso-transf")));

  // Abrir no cartão dá a menção por lida e abre a conversa
  T.zap_conversas[0].atendente_viu_em = ha(60);
  await p.evaluate(() => { irPara("inicio"); zapSomVisto = null; return vigiarZapSom(); });
  await p.waitForSelector("#aviso-transf .btn-rap", { timeout: 5000 }).catch(() => {});
  await p.click("#aviso-transf .btn-rap").catch(() => {});
  await p.waitForTimeout(400);
  conf("Abrir dá a menção por lida e abre a conversa", escritas.some(e => e.m === "PATCH" && /mencoes\?id=eq\.mc1/.test(e.u) && e.b.lida_em)
    && await p.evaluate(id => visao === "whatsapp" && zapAberta === id, Z1) && !(await p.$("#aviso-transf")));

  conf("sem erro de página", !erros.length);
  await nav.close(); s.close();
  let falhou = 0;
  for (const [n, v] of ok) { console.log((v ? "ok   " : "FALHA ") + n); if (!v) falhou++; }
  if (erros.length) console.log(erros.join("\n"));
  console.log(`${ok.length - falhou}/${ok.length}`);
  process.exit(falhou ? 1 : 0);
})();
