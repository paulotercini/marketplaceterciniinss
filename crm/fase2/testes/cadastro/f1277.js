const { chromium, devices } = require("playwright");
const http = require("http"), fs = require("fs");
// F1277 · o cliente respondeu à confirmação e o Google não mostra Confirmado: a conversa mostra a faixa,
// o botão chama o Code.gs confirmar e registra na conversa. Dados fictícios.
const D0 = __dirname;
const { FIX, SESSAO, EU } = require(D0 + "/fixturas");
const SUPA = "https://ficticio.supabase.co", CONV = "d5990000-0000-0000-0000-000000001277", agora = new Date().toISOString();
const conf = { evento: "ev-teste-1277", rotulo: "quarta-feira, 16/12, às 09:45, com Paulo", data: "2099-12-16",
  estado: "confirmado", respondida_em: agora, enviada_em: agora, profissional: "Paulo" };
const T = { config_app: [...FIX.config_app],
  zap_conversas: [{ id: CONV, telefone: "5500000000077", chave: "00000077", nome_perfil: "Cliente Teste", cliente_id: null,
    atendente_id: EU, status: "aberta", nao_lidas: 0, ultima_em: agora, ultimo_texto: "sim", confirmacao: conf }],
  zap_mensagens: [{ id: "m1", seq: 1, conversa_id: CONV, direcao: "entrada", tipo: "texto", texto: "sim", status: "entregue", criado_em: agora }] };
const grav = [];
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, {"Content-Type":"text/html"}); r.end(fs.readFileSync(D0 + "/app.html")); }).listen(0);
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext(devices["iPhone 13"]);
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({url:u,key:"a".repeat(60)})); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema","v10"); }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => { const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({status:200,contentType:"application/json",body:JSON.stringify(SESSAO)});
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/)||[])[1];
    if (m !== "GET") { grav.push({m,t,u,c:rota.request().postData()});
      if (/zap_conf_equipe_confirmou/.test(u)) { conf.agenda = "ok"; return rota.fulfill({status:200,contentType:"application/json",body:'"ok"'}); }
      return rota.fulfill({status:204,body:""}); }
    return rota.fulfill({status:200,contentType:"application/json",body:JSON.stringify(T[t] || FIX[t] || [])}); });
  await ctx.route(/fonts\./, r => r.abort());
  const p = await ctx.newPage(); const er=[]; p.on("pageerror", e => er.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size >= 1);
  await p.evaluate(() => { window._ag = []; agendaApi = async (acao, dados) => { window._ag.push([acao, dados]); return {ok:true}; };
    zapFiltro = "minhas"; irPara("whatsapp"); });
  await p.waitForSelector(".zap-conv"); await p.click(".zap-conv");
  const faixa = p.locator(".zt-pergunta", { hasText: "ainda não mostra Confirmado" });
  await faixa.waitFor();
  const r1 = (await faixa.count()) === 1;
  await faixa.locator("button").click(); await p.waitForTimeout(800);
  const ag = await p.evaluate(() => window._ag.filter(x => x[0] === "confirmar"));
  const rpc = grav.find(g => /zap_conf_equipe_confirmou/.test(g.u));
  const r2 = ag.length === 1 && ag[0][0] === "confirmar" && ag[0][1].eventId === "ev-teste-1277";
  const r3 = !!rpc && JSON.parse(rpc.c).p_evento === "ev-teste-1277" && JSON.parse(rpc.c).p_conversa === CONV;
  await p.waitForTimeout(500);
  const r4 = (await p.locator(".zt-pergunta", { hasText: "ainda não mostra Confirmado" }).count()) === 0;
  const ok = r1 && r2 && r3 && r4 && !er.length;
  console.log((r1?"✔ ":"✘ ") + "faixa aparece com a resposta do cliente e sem a agenda confirmada");
  console.log((r2?"✔ ":"✘ ") + "o botão chama o Code.gs confirmar com o evento da confirmação");
  console.log((r3?"✔ ":"✘ ") + "registra na conversa (zap_conf_equipe_confirmou)");
  console.log((r4?"✔ ":"✘ ") + "a faixa some depois de confirmar", er.join(" "));
  await nav.close(); s.close(); process.exit(ok ? 0 : 1);
})();
