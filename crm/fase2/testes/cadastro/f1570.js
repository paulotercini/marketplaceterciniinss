// F1570 · data livre no Anotar, antigo e novo, e no calendário pequeno (Paulo, 29.12.2026). Banco simulado e dados fictícios. Uso: node f1570.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: FIX.clientes, casos: FIX.casos, atribuicoes: FIX.atribuicoes || [],
  documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento });
const bancoDe = novo => new Banco({ ...JSON.parse(JSON.stringify(dados)),
  config_app: [...(FIX.config_app || []), ...(novo ? [{ chave: "anotar_novo", valor: "1" }] : [])] });
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
const iso = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    r.end(fs.readFileSync(path.join(__dirname, "app.html"))); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const rodar = async novo => {
    const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco: bancoDe(novo) });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    const p = await ctx.newPage();
    const erros = []; p.on("pageerror", e => erros.push(e.message));
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
    await p.waitForSelector("#app.logado", { timeout: 20000 });
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    const k = FIX.casos[0];
    await p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [k.cliente_id, k.id]);
    await p.waitForSelector(".esc-v12 textarea", { timeout: 15000 }); await p.waitForTimeout(500);
    await p.click(".esc-v12 textarea"); await p.keyboard.type("Pedir o CNIS atualizado"); await p.waitForTimeout(300);
    const nome = novo ? "novo Anotar" : "Anotar atual";
    if (novo) {
      await p.locator(".esc-v12 [data-pc=pa-cal]").click(); await p.waitForTimeout(300);
      const tx = p.locator(".esc-v12 .mcal-tx");
      conf(`${nome}: o calendário traz o campo de escrever a data`, await tx.isVisible());
      if (process.env.FOTO) { await tx.fill("em 30 dias"); await p.locator(".esc-v12").first().screenshot({ path: process.env.FOTO }); }
      await tx.fill("em 30 dias"); await tx.press("Enter"); await p.waitForTimeout(300);
      const dm = iso(30).slice(8, 10) + "/" + iso(30).slice(5, 7);
      conf(`${nome}: "em 30 dias" e Enter escolhem ${dm} e fecham o calendário`, (await p.locator(".esc-v12 .pa-res").innerText()).includes(dm) && !(await p.locator(".esc-v12 .mcal").count()));
      await p.locator(".esc-v12 [data-pc=pa-cal]").click(); await p.waitForTimeout(300);
      await p.locator(".esc-v12 .mcal-tx").fill("xyz"); await p.locator(".esc-v12 .mcal-tx").press("Enter"); await p.waitForTimeout(200);
      conf(`${nome}: texto que não é data fica com o contorno vermelho e o calendário aberto`,
        await p.locator(".esc-v12 .mcal-tx").evaluate(e => e.classList.contains("ruim")) && await p.locator(".esc-v12 .mcal").count() === 1);
    } else {
      await p.locator(".esc-v12 [data-pc=pa-outra]").click(); await p.waitForTimeout(300);
      const tx = p.locator(".esc-v12 .pa-data-tx");
      conf(`${nome}: Outra mostra o campo de escrever a data, com o calendário ao lado`, await tx.isVisible() && await p.locator(".esc-v12 .pa-data").isVisible());
      const vale = async (t, esperado) => { await tx.fill(t); await p.waitForTimeout(150);
        const d = await p.locator(".esc-v12 .pa-data").inputValue(); conf(`${nome}: "${t}" vira ${esperado} (${d})`, d === esperado); };
      await vale("em 30 dias", iso(30)); await vale("amanhã", iso(1)); await vale("hoje", iso(0));
      const f = iso(40); await vale(f.slice(8, 10) + "/" + f.slice(5, 7), f);
      await tx.fill("xyz"); await p.waitForTimeout(150);
      conf(`${nome}: texto que não é data fica com o contorno vermelho e não troca a data`,
        await tx.evaluate(e => e.classList.contains("ruim")) && await p.locator(".esc-v12 .pa-data").inputValue() === f);
    }
    conf(`${nome}: sem erro na página`, !erros.length);
    await ctx.close();
  };
  await rodar(false); await rodar(true);
  await nav.close(); s.close();
  const n = ok.filter(x => !x[1]).length; console.log(`\n${ok.length - n}/${ok.length}`); process.exit(n ? 1 : 0);
})();
