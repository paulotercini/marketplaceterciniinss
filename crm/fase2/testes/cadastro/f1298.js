const { chromium } = require("playwright");
const http = require("http"), fs = require("fs");
// F1298 · lote G4: erro com cor e texto legível (VIS-01), aviso não cancela o Desfazer (VIS-03),
// WhatsApp lê só o que mudou (NUC-05). Dados fictícios.
const D0 = __dirname;
const { FIX, SESSAO } = require(D0 + "/fixturas");
const SUPA = "https://ficticio.supabase.co";
const CONV = { id: "d5990000-0000-0000-0000-000000001295", telefone: "5500000000095", chave: "00000095", nome_perfil: "Cliente Teste",
  status: "aberta", nao_lidas: 0, ultima_em: "2026-12-15T10:00:00Z", ultimo_texto: "oi", alterado_em: "2026-12-15T10:00:00Z" };
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, {"Content-Type":"text/html"}); r.end(fs.readFileSync(D0 + "/app.html")); }).listen(0);
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(process.env.PW_EXE ? {executablePath: process.env.PW_EXE} : {});
  const ctx = await nav.newContext();
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({url:u,key:"a".repeat(60)})); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema","v10"); }, [SUPA, SESSAO]);
  const leituras = [];
  await ctx.route(SUPA + "/**", rota => { const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({status:200,contentType:"application/json",body:JSON.stringify(SESSAO)});
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/)||[])[1];
    if (m !== "GET") return rota.fulfill({status:204,body:""});
    if (t === "zap_conversas") { leituras.push(u); return rota.fulfill({status:200,contentType:"application/json",body:JSON.stringify(/alterado_em=gt/.test(u) ? [] : [CONV])}); }
    return rota.fulfill({status:200,contentType:"application/json",body:JSON.stringify(FIX[t] || [])}); });
  await ctx.route(/fonts\./, r => r.abort());
  const p = await ctx.newPage(); const er = []; p.on("pageerror", e => er.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/`);
  await p.waitForSelector("#app.logado");
  // VIS-01
  // tudo em uma leitura só: um aviso da abertura da tela pode vir entre uma leitura e outra
  const [t1, c1, l1] = await p.evaluate(() => { aviso("Não foi possível gravar. 500: {\"code\":\"PGRST\"}"); const e = document.getElementById("aviso"); return [e.innerText, e.className, e.getAttribute("role")]; });
  const r1 = /código 500/.test(t1) && !/PGRST/.test(t1) && /erro/.test(c1) && l1 === "alert";
  // VIS-03
  await p.evaluate(() => { window._volta = 0; avisoDesfazer("Concluída", () => { window._volta++; }); aviso("Outro aviso"); });
  const r2 = await p.evaluate(() => !!_desfazer) && /Outro aviso/.test(await p.locator("#aviso-extra").innerText())
    && (await p.locator("#aviso .aviso-bt").count()) === 1;
  // NUC-05
  await p.evaluate(() => irPara("whatsapp")); await p.waitForSelector(".zap-conv");
  const n0 = leituras.length;
  await p.evaluate(() => recarregarZap(true)); await p.waitForTimeout(300);
  const r3 = leituras.length === n0 + 1 && /alterado_em=gt\.2026-12-15T10:00:00Z/.test(leituras[leituras.length - 1]);
  const ok = r1 && r2 && r3 && !er.length;
  console.log((r1?"✔ ":"✘ ") + "erro técnico vira texto legível, com cor de erro e role=alert");
  console.log((r2?"✔ ":"✘ ") + "aviso novo aparece acima e o Desfazer continua valendo");
  console.log((r3?"✔ ":"✘ ") + "a volta de 6 s do WhatsApp lê só as conversas alteradas", er.join(" "));
  await nav.close(); s.close(); process.exit(ok ? 0 : 1);
})();
