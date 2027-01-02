// F1617 · botão "Gravando…", CPF formatado e conferido ao digitar e desenho da tela na espera (Paulo, 01.01.2027).
// Dados fictícios. Uso: node f1617.js [pasta das fotos]
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co", OUT = process.argv[2], BOM = "52998224725";
let falhas = 0;
const conf = (nome, ok, d = "") => { if (!ok) falhas++; console.log((ok ? "PASSOU  " : "FALHOU  ") + nome + (ok ? "" : `: ${JSON.stringify(d)}`)); };
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(path.join(__dirname, "app.html"))); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  await Promise.all([1440, 390].map(async larg => {
    const cel = larg < 500, onde = cel ? "celular" : "computador", c = (n, ok, d) => conf(`${onde}: ${n}`, ok, d);
    const ctx = await nav.newContext({ viewport: { width: larg, height: cel ? 844 : 900 }, isMobile: cel, hasTouch: cel });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    let demora = 0, falha = false, grav = 0, lentas = null;
    await ctx.route(SUPA + "/**", async rota => { const u = rota.request().url(), m = rota.request().method(), t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
      if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
      if (m !== "GET") { if (t === "t_grava") { grav++; await new Promise(r => setTimeout(r, demora)); if (falha) return rota.fulfill({ status: 500, body: "x" }); } return rota.fulfill({ status: 204, body: "" }); }
      if (t === lentas) await new Promise(r => setTimeout(r, 1500));
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FIX[t] || []) }); });
    await ctx.route(/script\.google\.com|fonts\.g/, r => r.abort());
    const p = await ctx.newPage(), erros = []; p.on("pageerror", e => erros.push(e.message));
    await p.goto(`http://127.0.0.1:${s.address().port}/`); await p.waitForSelector("#app.logado");
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    const foto = async n => OUT && p.screenshot({ path: path.join(OUT, `${n}-${larg}.png`) });

    // ── botão
    await p.evaluate(() => { window.tGrava = () => api("/rest/v1/t_grava", { method: "POST", body: "{}" }).catch(() => {});
      caixa(`<h3>Teste</h3><div class="form-linha"><input id="t-i" onkeydown="if(event.key==='Enter')tGrava()"><button id="t-b" onclick="tGrava()">Guardar<span class="sr-only"> o teste</span></button>
        <button id="t-o" onclick="tGrava()">Abrir</button></div>`); });
    const b = p.locator("#t-b"), txt = () => b.textContent();
    demora = 900; grav = 0; await b.click(); await p.waitForTimeout(450);
    c("gravação lenta: o botão informa Gravando…", await txt() === "Gravando…" && await b.getAttribute("aria-busy") === "true", await txt()); await foto("botao");
    await b.click({ force: true }); await p.waitForTimeout(900);
    c("o segundo clique não grava de novo", grav === 1, grav);
    c("ao fim, o rótulo volta inteiro", await txt() === "Guardar o teste" && !await b.getAttribute("aria-busy"), await txt());
    grav = 0; await p.locator("#t-i").focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(450);
    c("o Enter no campo também informa", await txt() === "Gravando…", await txt());
    await p.keyboard.press("Enter"); await p.waitForTimeout(900); c("o segundo Enter não grava de novo", grav === 1, grav);
    falha = true; await b.click(); await p.waitForTimeout(1300); c("com erro do banco, o botão volta", await txt() === "Guardar o teste", await txt()); falha = false;
    demora = 50; await b.click(); await p.waitForTimeout(120); c("gravação rápida: o rótulo não pisca", await txt() === "Guardar o teste", await txt());
    await p.waitForTimeout(400); demora = 700; await p.locator("#t-o").click(); await p.waitForTimeout(400); c("botão que não é de gravar fica como está", await p.locator("#t-o").textContent() === "Abrir");
    await p.waitForTimeout(600);

    // ── CPF
    await p.evaluate(() => { fecharCaixa(); chegouNovo({ titulo: "Cliente Teste" }); });
    const i = p.locator("#bal-cpf"), rec = () => p.locator("#bal-msg").innerText();
    await i.pressSequentially(BOM.slice(0, 10)); c("sem recado antes do 11º dígito", await rec() === "" && await i.inputValue() === "529.982.247-2", await i.inputValue());
    await i.pressSequentially(BOM[10]); c("CPF formatado e válido", await i.inputValue() === "529.982.247-25" && await rec() === "CPF válido.", await rec());
    await p.keyboard.press("Backspace"); await i.pressSequentially("6"); c("dígito errado: aviso na hora", /inválido/.test(await rec()), await rec()); await foto("cpf");
    await i.evaluate(e => { e.focus(); e.setSelectionRange(2, 2); }); await p.keyboard.press("Backspace");
    c("apagar no meio mantém o cursor", await i.inputValue() === "599.822.472-6" && await i.evaluate(e => e.selectionStart) === 1, await i.inputValue());
    await p.evaluate(b => { D.clientes[0]._c = D.clientes[0].cpf; D.clientes[0].cpf = b; }, BOM); await i.fill(BOM);
    c("CPF de cliente cadastrado: aviso com o nome", /^Este CPF já é de /.test(await rec()), await rec());
    await p.evaluate(() => { D.clientes[0].cpf = D.clientes[0]._c; fecharCaixa(); irNovoCliente(); }); await p.waitForSelector("#ncl-cpf");
    await p.locator("#ncl-cpf").pressSequentially(BOM); c("Novo Cliente: CPF formatado", await p.locator("#ncl-cpf").inputValue() === "529.982.247-25");

    // ── desenho da tela
    lentas = "contato_pendencias"; await p.evaluate(() => { visao = "contatar"; ctLista = null; renderContatar(); }); await p.waitForTimeout(400);
    c("Contatar: desenho das linhas durante a espera", await p.locator("#conteudo-meio .sk-ag").count() === 8); await foto("contatar");
    await p.waitForTimeout(1600); c("Contatar: o desenho sai com a resposta", await p.locator("#conteudo-meio .sk-ag").count() === 0);
    c("sem erro de página", !erros.length, erros); await ctx.close();
  }));
  await nav.close(); s.close(); process.exit(falhas ? 1 : 0);
})();
