const { chromium } = require("playwright");
const http = require("http"), fs = require("fs");
// F1294 · núcleo (lote G4): gravação recusada avisa, versão mínima trava a gravação, falha ao abrir não
// desloga, CPF dos advogados vem de config_app. Dados fictícios.
const D0 = __dirname;
const { FIX, SESSAO } = require(D0 + "/fixturas");
const SUPA = "https://ficticio.supabase.co";
async function abrir(nav, porta, opc){
  const ctx = await nav.newContext();
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({url:u,key:"a".repeat(60)})); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema","v10"); }, [SUPA, SESSAO]);
  const grav = [];
  await ctx.route(SUPA + "/**", rota => { const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({status:200,contentType:"application/json",body:JSON.stringify(SESSAO)});
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/)||[])[1];
    if (t === "colaboradores" && opc.falhaInicio) return rota.fulfill({status:500,body:"falha simulada"});
    if (m !== "GET") { grav.push({t, c:rota.request().postData()});
      if (t === "tarefas") return rota.fulfill({status:500,body:"recusada"});
      return rota.fulfill({status:204,body:""}); }
    if (t === "config_app") return rota.fulfill({status:200,contentType:"application/json",body:JSON.stringify(
      /versao_minima/.test(u) ? (opc.minimo ? [{valor:opc.minimo}] : []) :
      [...(FIX.config_app||[]), {chave:"advogados_dados", valor:JSON.stringify({CPF_PAULO:"000.000.000-00"})}])});
    return rota.fulfill({status:200,contentType:"application/json",body:JSON.stringify(FIX[t] || [])}); });
  await ctx.route(/fonts\./, r => r.abort());
  const p = await ctx.newPage(); if(opc.relogio) await p.clock.install({ time: opc.relogio }); const er = []; p.on("pageerror", e => er.push(e.message));
  await p.goto(`http://127.0.0.1:${porta}/`);
  return { p, grav, er };
}
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, {"Content-Type":"text/html"}); r.end(fs.readFileSync(D0 + "/app.html")); }).listen(0);
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(process.env.PW_EXE ? {executablePath: process.env.PW_EXE} : {}), porta = s.address().port;
  // 1 · gravação engolida pela chamada: o aviso diz que não foi feita e o erro vai ao erros_tela
  const a = await abrir(nav, porta, {});
  await a.p.waitForSelector("#app.logado");
  await a.p.evaluate(() => api(`/rest/v1/tarefas?id=eq.x`, {method:"PATCH", body:"{}"}).catch(()=>{}));
  // lê o aviso assim que surge: a saudação da abertura usa o mesmo #aviso e pode entrar em seguida
  const r1 = await a.p.waitForFunction(() => /gravação não foi feita/.test(document.getElementById("aviso").innerText), null, { timeout: 8000 }).then(() => true, () => false);
  // a saudação das 8h logo após a recusa não cala nem cobre o aviso de erro
  const t = await abrir(nav, porta, { relogio: "2026-12-15T09:00:00-03:00" });   // terça-feira de expediente
  await t.p.waitForSelector("#app.logado"); await t.p.waitForTimeout(1200);
  const r2 = await t.p.evaluate(async () => {
    const d = new Date("2026-12-15T09:00:00");
    const falha = () => api(`/rest/v1/tarefas?id=eq.x`, {method:"PATCH", body:"{}"}).catch(()=>{}), el = document.getElementById("aviso"), zera = () => { guardar("crm_aviso8", ""); el.classList.remove("on"); el.textContent = ""; };
    const dita = () => /gravação não foi feita/.test(el.innerText), p = ms => new Promise(r => setTimeout(r, ms));
    zera(); await falha(); avisoDas8(d); const saudou = /Bom dia/.test(el.innerText); await p(900); const antes = dita();
    guardar("crm_aviso8", ""); avisoDas8(d); return saudou && antes && dita(); });
  // 4 · CPF dos advogados vem de config_app
  const r4 = await a.p.evaluate(() => preencherModeloDoc("CPF <CPF_PAULO> e <CPF_MARCOS>.", {nome:"Cliente Teste"}, "") === "CPF 000.000.000-00 e ____________________.");
  // 2 · abaixo da versão mínima a gravação é recusada
  const b = await abrir(nav, porta, { minimo: "99.0" });
  await b.p.waitForSelector("#app.logado"); await b.p.evaluate(() => conferirVersao()); await b.p.waitForTimeout(300);
  const r3 = await b.p.evaluate(() => api(`/rest/v1/andamentos`, {method:"POST", body:"{}"}).then(()=>false, e=>/desatualizada/.test(e.message)))
    && /não grava mais/.test(await b.p.locator("#nova-versao").innerText());
  // 3 · falha ao abrir não desloga nem apaga a sessão guardada
  const c = await abrir(nav, porta, { falhaInicio: true });
  await c.p.waitForSelector("#login-erro button", { timeout: 8000 }).catch(()=>{});
  const r5 = /Tentar de novo/.test(await c.p.locator("#login-erro").innerText())
    && await c.p.evaluate(() => !!localStorage.getItem("crm_sessao"));
  const er = [...a.er, ...t.er, ...b.er, ...c.er], ok = r1 && r2 && r3 && r4 && r5 && !er.length;
  console.log((r1?"✔ ":"✘ ") + "gravação recusada e engolida mostra o aviso");
  console.log((r2?"✔ ":"✘ ") + "a saudação das 8h não cala nem cobre o aviso de gravação recusada");
  console.log((r3?"✔ ":"✘ ") + "versão abaixo do mínimo não grava e avisa");
  console.log((r4?"✔ ":"✘ ") + "CPF dos advogados vem de config_app.advogados_dados");
  console.log((r5?"✔ ":"✘ ") + "falha ao abrir mantém a sessão e oferece Tentar de novo", er.join(" "));
  await nav.close(); s.close(); process.exit(ok ? 0 : 1);
})();
