const { chromium } = require("playwright");
const http = require("http"), fs = require("fs");
// F1311 · lote G4, propostas 10-NAV e 11-VIS: título da aba (VIS-36), endereço trocado à mão (NAV-04),
// aviso acima da janela (VIS-16) e nenhum aviso manda rodar .sql (VIS-44). Dados fictícios.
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
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({url:u,key:"a".repeat(60)})); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema","v10"); localStorage.setItem("crm_voltar","1"); }, [SUPA, SESSAO]);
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
  // VIS-36
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(() => irPara("whatsapp")); await p.waitForTimeout(200);
  const t1 = await p.title();
  const r1 = /AdvPrev$/.test(t1) && t1 !== "AdvPrev" && !/Cliente Teste/.test(t1);
  // NAV-04
  await p.evaluate(() => { location.hash = "#planejado"; }); await p.waitForTimeout(300);
  const r2 = await p.evaluate(() => visao === "planejado");
  // VIS-16
  await p.evaluate(() => { caixa("<p>janela</p>"); aviso("Por cima"); }); await p.waitForTimeout(100);
  const r3 = await p.evaluate(() => { const a = +getComputedStyle(document.getElementById("aviso")).zIndex, f = document.querySelector("#modal .modal-fundo"); return !f || a > (+getComputedStyle(f).zIndex || 0); });
  // VIS-44
  const r4 = !/[Rr]ode o crm\//.test(fs.readFileSync(D0 + "/app.html", "utf8"));
  // VIS-46 e VIS-30
  const r5 = await p.evaluate(() => !!document.querySelector('a.pular-conteudo[href="#principal"]') && !!document.getElementById("principal")
    && [...document.querySelectorAll("button[title]")].filter(b => !/[\p{L}\d]/u.test(b.textContent||"")).every(b => b.getAttribute("aria-label")));
  // F1328 · titular com até 8 telas à vista; Análise de Direito no "Mais"; Clientes e Importante à vista
  const r6 = await p.evaluate(() => { const vis=[...document.querySelectorAll("#grupo-dinamicas > .lista-item, #grupo-visoes > .lista-item")].map(e=>e.dataset.v);
    return vis.length<=8 && vis.includes("clientes") && vis.includes("importante") && !!document.querySelector('#grupo-mais [data-v="direito"]'); });
  // F1330 · NAV-09/10: ficha com Agendar e WhatsApp pelo telefone; VIS-35: campo marcado pelo aviso
  const r7 = await p.evaluate(async () => { const c=[...D.cliPorId.values()].find(x=>telefonesDe(x).length); if(!c) return false;
    try{ abrirFicha(c.id); }catch(e){ return "abrirFicha: "+e.message+" | "+(e.stack||"").split("\n").slice(1,3).join(" "); }
    await new Promise(r=>setTimeout(r,600));
    const ag=[...document.querySelectorAll("button")].find(b=>b.getAttribute("aria-label")==="Agendar" && b.getAttribute("onclick")?.includes("abrirFluxoAgenda"));
    const zp=document.querySelector('button[onclick^="zapDoTelefone"], button[onclick^="verZapCliente"]');
    const i=document.createElement("input"); document.body.appendChild(i); i.focus(); aviso("Informe o CPF"); const inv=i.getAttribute("aria-invalid")==="true";
    i.dispatchEvent(new Event("input")); const limpo=!i.hasAttribute("aria-invalid"); i.remove();
    return !!ag && !!zp && inv && limpo; });
  if(typeof r7==="string") console.log(r7);
  const ok = r1 && r2 && r3 && r4 && r5 && r6 && r7===true && !er.length;
  console.log((r1?"✔ ":"✘ ") + "a aba do navegador diz a tela, sem nome de cliente", t1);
  console.log((r2?"✔ ":"✘ ") + "trocar o endereço à mão leva à tela");
  console.log((r3?"✔ ":"✘ ") + "o aviso fica acima da janela aberta");
  console.log((r4?"✔ ":"✘ ") + "nenhum aviso manda rodar .sql no Supabase", er.join(" "));
  console.log((r5?"✔ ":"✘ ") + "link de salto ao conteúdo e botões de símbolo com nome acessível");
  console.log((r6?"✔ ":"✘ ") + "menu com até 8 telas à vista e o resto em Mais visões");
  console.log((r7===true?"✔ ":"✘ ") + "ficha com Agendar e WhatsApp; campo marcado pelo aviso");
  await nav.close(); s.close(); process.exit(ok ? 0 : 1);
})();
