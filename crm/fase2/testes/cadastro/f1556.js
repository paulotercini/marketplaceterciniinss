// F1556 (Paulo, 29.12.2026): aviso de tarefa pelo WhatsApp do escritório. O celular de cada pessoa em Configurações e o meu em
// Horário dos avisos; a conversa da equipe na tela; o link ?tarefa=<id> abre a anotação da tarefa.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO, EU } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co", COL = "c1556000-0000-0000-0000-000000000002", CV = "d1556000-0000-0000-0000-000000000001",
      TC = "e1556000-0000-0000-0000-000000000001", TP = "e1556000-0000-0000-0000-000000000002";
FIX.colaboradores.push({ ...FIX.colaboradores[0], id: COL, nome: "Colega Teste", inicial: "C", auth_id: null, papel: "colaborador", cargo: "recepcao" });
const caso = FIX.casos.find(k => k.fase !== "encerrado"), and = (FIX.andamentos || []).find(a => a.caso_id === caso.id);
for (const t of ["zap_avisos", "zap_bot_passos", "zap_setores", "colaborador_setores"]) FIX[t] = FIX[t] || [];
FIX.equipe_fones = [{ colaborador_id: COL, fone: "00000000061", ativo: true, de: "10:00:00", ate: "16:00:00", todo_dia: true }];
FIX.zap_conversas = [{ id: CV, telefone: "5500000000061", chave: "00000061", nome_perfil: "Colega Teste", status: "resolvida", nao_lidas: 0, automatica: true, equipe: true, sem_ia: true, ultima_em: new Date().toISOString(), ultimo_texto: "CRM: nova tarefa" }];
FIX.zap_mensagens = [];
FIX.tarefas = [...(FIX.tarefas || []), { id: TP, titulo: "Comprar café", prazo: null, concluida: false, particular_de: EU, anotacoes: [], anotacoes_todo: [] }];
(async () => {
  const s = http.createServer((q, r) => { const u = q.url.split("?")[0], a = path.join(__dirname, u === "/" ? "app.html" : u);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), ok = [], erros = [], conf = (n, v, x) => ok.push([n, !!v, x]);
  for (const cel of [false, true]) {
    const pre = cel ? "cel · " : "pc · ", grav = []; let meuFone = [];
    const ctx = await nav.newContext({ viewport: cel ? { width: 390, height: 844 } : { width: 1440, height: 1000 }, isMobile: cel, hasTouch: cel });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await ctx.route(SUPA + "/**", rota => { const q = rota.request(), u = decodeURIComponent(q.url());
      const json = b => rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(b) });
      if (/\/auth\/v1\//.test(u)) return json(SESSAO);
      const t = (u.match(/\/rest\/v1\/(?:rpc\/)?([a-z_]+)/) || [])[1];
      if (q.method() !== "GET") { grav.push([q.method(), t, u, JSON.parse(q.postData() || "{}")]); return rota.fulfill({ status: 204, body: "" }); }
      if (t === "equipe_fones" && u.includes("eq." + EU)) return json(meuFone);
      if (t === "andamento_tarefas" && u.includes("id=eq." + TC)) return json([{ caso_id: caso.id, andamento_id: and ? and.id : null }]);
      if (t === "andamento_tarefas" && /[?&]id=eq\./.test(u)) return json([]);
      return json(FIX[t] || []); });
    await ctx.route(/fonts\./, r => r.abort());
    const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
    const base = "http://127.0.0.1:" + s.address().port + "/";
    const abrir = async q => { await p.goto(base + q); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0); await p.waitForTimeout(1200); };
    await abrir("?tarefa=" + TC);
    conf(pre + "o link abre a tarefa no caso", await p.evaluate(([c, id]) => clienteAberto === c && casoSel === id && !location.search, [caso.cliente_id, caso.id]));
    await abrir("?tarefa=" + TP);
    conf(pre + "sem caso, abre Minhas Tarefas", await p.evaluate(() => visao === "particulares"));
    await abrir("?tarefa=" + TP.replace(/2$/, "9"));
    conf(pre + "tarefa que não existe avisa", await p.evaluate(() => /não está mais aberta/.test(document.body.innerText)));
    await p.evaluate(() => irPara("config")); await p.waitForSelector("[data-efone]"); await p.waitForTimeout(300);
    conf(pre + "Configurações mostra o celular e o avisar", await p.evaluate(([c, e]) => document.querySelector(`[data-efone="${c}"]`).value.replace(/\D/g, "") === "00000000061"
      && document.querySelector(`[data-eavisa="${c}"]`).checked && document.querySelector(`[data-eavisa="${e}"]`).disabled, [COL, EU]));
    conf(pre + "sem rolagem lateral", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.FOTOS) { await p.locator(`[data-efone="${COL}"]`).scrollIntoViewIfNeeded(); await p.screenshot({ path: `${process.env.FOTOS}/config-${cel ? "cel" : "pc"}.png` }); }
    const muda = (sel, v) => p.evaluate(([q, x]) => { const e = document.querySelector(q); if (typeof x === "boolean") e.checked = x; else e.value = x; return e.onchange(); }, [sel, v]);
    grav.length = 0; await muda(`[data-efone="${EU}"]`, "123"); await p.waitForTimeout(200);
    conf(pre + "número incompleto não grava", !grav.some(g => g[1] === "equipe_fones"));
    await muda(`[data-efone="${EU}"]`, "+55 (00) 00000-0060"); await p.waitForTimeout(300);
    let g = grav.find(x => x[1] === "equipe_fones");
    conf(pre + "grava com DDD, ligado", g && g[0] === "POST" && g[3].colaborador_id === EU && g[3].fone === "00000000060" && g[3].ativo === true, JSON.stringify(g && g[3]));
    conf(pre + "F1622 · trocar o número pelo administrador não altera o horário da pessoa", g && !("de" in g[3]) && !("todo_dia" in g[3]));
    grav.length = 0; await muda(`[data-eavisa="${COL}"]`, false); await p.waitForTimeout(300); g = grav.find(x => x[1] === "equipe_fones");
    conf(pre + "desliga sem perder o número", g && g[3].fone === "00000000061" && g[3].ativo === false);
    grav.length = 0; await muda(`[data-efone="${COL}"]`, ""); await p.waitForTimeout(300); g = grav.find(x => x[1] === "equipe_fones");
    conf(pre + "vazio retira", g && g[0] === "DELETE" && g[2].includes("eq." + COL));
    // a própria pessoa
    await p.evaluate(() => horarioAvisos()); await p.waitForSelector("#zh-fone");
    if (process.env.FOTOS) await p.screenshot({ path: `${process.env.FOTOS}/horario-${cel ? "cel" : "pc"}.png` });
    grav.length = 0; await p.fill("#zh-fone", "00 00000-0060"); await p.click("#zh-ok"); await p.waitForTimeout(300); g = grav.find(x => x[1] === "equipe_fones");
    conf(pre + "o meu celular grava no Horário dos avisos", g && g[3].fone === "00000000060" && g[3].colaborador_id === EU);
    await p.evaluate(() => horarioAvisos()); await p.waitForSelector("#zh-fone"); grav.length = 0; await p.click("#zh-ok"); await p.waitForTimeout(300);
    conf(pre + "sem mudança, o celular não é gravado de novo", !grav.some(x => x[1] === "equipe_fones"));
    // F1622 (Paulo, 02.01.2027): cada pessoa escolhe as horas e os dias do aviso de tarefa
    const janela = async () => { await p.evaluate(() => horarioAvisos()); await p.waitForSelector("#zh-zde"); grav.length = 0; };
    const salva = async () => { await p.click("#zh-ok"); await p.waitForTimeout(300); return grav.find(x => x[1] === "equipe_fones"); };
    await janela();
    conf(pre + "F1622 · sem escolha, dia útil das 8h às 19h", await p.evaluate(() => document.getElementById("zh-zde").value === "08:00" && document.getElementById("zh-zate").value === "19:00" && document.getElementById("zh-util").checked));
    await p.fill("#zh-zde", "10:00"); g = await salva();
    conf(pre + "F1622 · horário sem celular pede o celular", !g && await p.locator("#zh-zde").isVisible());
    await p.fill("#zh-fone", "00 00000-0060"); await p.fill("#zh-zate", "09:00"); g = await salva();
    conf(pre + "F1622 · fim antes do início não grava", !g && !grav.length);
    await p.fill("#zh-zate", "16:00"); await p.uncheck("#zh-util"); g = await salva();
    conf(pre + "F1622 · grava o horário e os dias", g && g[3].de === "10:00" && g[3].ate === "16:00" && g[3].todo_dia === true && g[3].fone === "00000000060", JSON.stringify(g && g[3]));
    meuFone = [{ fone: "00000000060", ativo: true, de: "10:00:00", ate: "16:00:00", todo_dia: true }];
    await janela();
    conf(pre + "F1622 · volta com a escolha", await p.evaluate(() => document.getElementById("zh-zde").value === "10:00" && document.getElementById("zh-zate").value === "16:00" && !document.getElementById("zh-util").checked));
    if (process.env.FOTOS) { await p.waitForTimeout(600); await p.screenshot({ path: `${process.env.FOTOS}/escolha-${cel ? "cel" : "pc"}.png` }); }
    conf(pre + "F1622 · a janela cabe na tela", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.getElementById("zh-ok").getBoundingClientRect().right <= innerWidth));
    g = await salva(); conf(pre + "F1622 · sem mudança, não grava de novo", !g);
    await p.evaluate(id => { irPara("whatsapp"); return abrirConversa(id); }, CV); await p.waitForTimeout(800);
    conf(pre + "a conversa da equipe se identifica, sem Humana", await p.evaluate(() => /Conversa da equipe/.test(document.body.innerText) && !/outra empresa/.test(document.body.innerText) && !document.querySelector('[onclick="naoEhAutomatica()"]')));
    await ctx.close();
  }
  await nav.close(); s.close();
  console.log("=== F1556 · aviso de tarefa pelo WhatsApp ===");
  for (const [n, v, x] of ok) if (!v) console.log("✗", n, x || "");
  if (erros.length) console.log("erros:", erros.slice(0, 5));
  console.log(`${ok.filter(x => x[1]).length}/${ok.length} passaram`);
  process.exit(ok.every(x => x[1]) && !erros.length ? 0 : 1);
})();
