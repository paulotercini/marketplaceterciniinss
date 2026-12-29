// INVENTÁRIO DA AUTONOMIA (auditoria de 29.12.2026): cada tipo de registro do CRM x o que a pessoa faz com ele pela tela
// (criar, editar, excluir, desfazer) e se a mudança permanece depois de recarregar a página. Tudo por clique e digitação;
// o estado conferido é o do banco simulado, que recusa o que o banco real recusaria (esquema.js). A nota é itens aprovados
// ÷ itens do inventário; o que não chega a rodar conta como reprovado.
// FALHAR=1: as gravações passam a ser recusadas (internet fora do ar): a tela tem de avisar, sem erro solto e sem gravar pela metade.
// Uso: [PAPEL=recepcao|advogado] [CELULAR=1] [FALHAR=1] node inventario.js [saida.json] [regex do registro]
const path = require("path"), http = require("http"), fs = require("fs");
const { chromium } = require("playwright");
const CAD = path.join(__dirname, "..", "cadastro");
const { SESSAO } = require(path.join(CAD, "fixturas"));
const { Banco, instalarBanco } = require(path.join(CAD, "banco-simulado"));
const { comEsquema } = require("./esquema"), { montarDados, comPapel, dia } = require("./dados");
const SUPA = "https://ficticio.supabase.co", APP = process.env.APP_HTML || path.join(__dirname, "..", "..", "app.html");
// F1551 · restrições de desenho do CRM por perfil (podeExcluir, podeEstrutural, souAdmin e podeAtender)
const PAP = process.env.PAPEL || "", SO_ADMIN = /^(Rotina do escritório|Modelo de |Regra da etapa|Setor do WhatsApp|Prospecto|Colaborador|Duração da agenda|Expediente|Feriado|Instruções da IA|Cadastro repetido)|^Caso · (desfazer )?(dividir|excluir|levar)|^Cliente · (desfazer )?excluir/,
  SO_ADV = /^(Exigência|Frase pronta|Pré-caso) · /, restrito = n => !!PAP && (SO_ADMIN.test(n) || (PAP === "recepcao" && SO_ADV.test(n)));   // a recepção registra a exigência pela Gestão do caso (gestao-itens.js)
const SAIDA = process.argv[2] || "", RX = new RegExp(process.argv[3] || ".", "i"), VER = process.env.VER === "1", FALHAR = process.env.FALHAR === "1";
const ITENS = require(process.env.ITENS ? path.resolve(__dirname, process.env.ITENS) : "./inventario-itens");
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(APP)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), res = [];
  const url = `http://127.0.0.1:${s.address().port}/app.html`;
  // quatro registros de cada vez, cada um com a sua página e o seu banco
  const fila = ITENS.filter(i => RX.test(i.nome)); await Promise.all([1, 2, 3, 4].map(async () => { let it; while ((it = fila.shift())) await rodar(it); }));
  async function rodar(it) {
    const dados = montarDados(), quem = comPapel(dados, process.env.PAPEL), banco = comEsquema(new Banco(dados)); banco.quem = quem;
    banco.rpc = { zap_assumir: a => { Object.assign(banco.tabela("zap_conversas").find(c => c.id === a.p_conversa) || {}, { atendente_id: quem && quem.id, bot_ativo: false }); return null; } };
    const ctx = await nav.newContext(process.env.CELULAR ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(([u, ss]) => {
      localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss));
      localStorage.setItem("crm_passos_tudo", "1"); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1");
      Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }); window.open = () => null;
    }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|ficticio)/, r => r.abort());
    const agenda = await require("./agenda-simulada").ligarAgenda(ctx, banco);
    const p = await ctx.newPage(); let erros = []; p.setDefaultTimeout(4000);
    p.on("pageerror", e => erros.push(VER ? e.stack : e.message)); p.on("dialog", d => d.accept());
    // o banco voltou no tempo: a cópia guardada no aparelho não serve mais
    const semCache = () => p.evaluate(async () => { guardarSessao = async () => {}; await cacheApagar(); }).catch(() => {});
    const entrar = async () => { await p.goto(url); await p.waitForSelector("#app.logado", { timeout: 20000 }); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0, null, { timeout: 20000 }); await p.evaluate(() => { etapasVaziasPeloLote = async () => {}; });   // a etapa automática muda o banco no meio do passo
      await p.waitForTimeout(500); };
    const T = {
      p, banco, dia, agenda, falha: () => { banco.falhar = FALHAR; },
      tab: n => banco.tabela(n), js: (f, a) => p.evaluate(f, a), espera: ms => p.waitForTimeout(ms),
      // clica o primeiro visível; abre antes o details ou o ⋯ que o esconde
      async clicar(sel, n = 0) {
        await p.evaluate(([q, n]) => { const el = [...document.querySelectorAll(q)][n]; for (let d = el && el.closest("details:not([open])"); d; d = d.parentElement && d.parentElement.closest("details:not([open])")) d.open = true; }, [sel, n]).catch(() => {});
        const l = p.locator(sel), q = await l.count(); if (!q) throw new Error(`sem o comando ${sel}`);
        let alvo = null; for (let i = 0; i < q; i++) if (await l.nth(i).isVisible()) { alvo = l.nth(i); if (n-- <= 0) break; }
        for (let i = 0; !alvo && i < q; i++) if (await l.nth(i).isVisible()) alvo = l.nth(i);
        if (!alvo) throw new Error(`comando oculto ${sel}`);
        await alvo.scrollIntoViewIfNeeded().catch(() => {}); await alvo.click(); await p.waitForTimeout(350);
      },
      async por(sel, v) { await p.evaluate(q => { for (let d = document.querySelector(q); d; d = d.parentElement) if (d.tagName === "DETAILS") d.open = true; }, sel).catch(() => {}); const l = p.locator(sel).first(); const tag = await l.evaluate(e => e.tagName + (e.type || "")); if (/^SELECT/.test(tag)) await l.selectOption(v); else if (/checkbox|radio/.test(tag)) await l.setChecked(!!v); else await l.fill(String(v)); },
      // a janela padrão: preenche os campos pelo nome e confirma
      async janela(campos) { for (const [k, v] of Object.entries(campos || {})) await T.por(`#modal [data-pcm="${k}"]`, v); await p.click("#pcm-ok"); await p.waitForTimeout(450); },
      async confirma() { await p.click('dialog.confirmar button[value="sim"]'); await p.waitForTimeout(500); },
      async desfazer() { await p.waitForSelector("#aviso.com-bt .aviso-bt"); await p.click("#aviso .aviso-bt"); await p.waitForTimeout(500); },
      aviso: () => p.evaluate(() => (document.getElementById("aviso") || {}).innerText || ""),
      tela: async v => { await p.evaluate(v => irPara(v), v); await p.waitForTimeout(500); },
      ficha: async (cli, aba = 0, sub) => { await p.evaluate(async ([i, aba, sub]) => { casoSel = null; await abrirFicha(i); const k = (D.casosDoCliente.get(i) || [])[0]; if (k) escolhido(i, k.id); abaAtiva = aba; if (sub) subCad = sub; repintarFicha(); if (celular() && !aba && typeof celCadIr === "function") celCadIr("mais"); }, [cli, aba, sub]); await p.waitForTimeout(500); },
      caso: async k => { await p.evaluate(async ([i, id]) => { abaAtiva = 0; casoSel = null; await abrirFicha(i); escolhido(i, id); irAoCaso(id); }, [k.cliente_id, k.id]); await p.waitForTimeout(600); },
      texto: () => p.evaluate(() => document.body.innerText + [...document.querySelectorAll("input,textarea")].filter(e => e.offsetParent).map(e => "\n" + e.value).join("")),
      async ve(t, quer = true) { let tx; for (let i = 0; i < 12 && (tx = await T.texto()).includes(t) !== quer; i++) await p.waitForTimeout(250); if (tx.includes(t) !== quer) throw new Error(quer ? `a tela não mostra "${t}"` : `a tela ainda mostra "${t}"`); },
      sim(v, msg) { if (!v) throw new Error(msg || "o banco não recebeu a mudança"); },
    };
    const reg = (passo, ok, det) => { res.push({ registro: it.nome, passo, ok, det }); console.log(`${ok ? "PASSOU " : "FALHOU "} ${it.nome} · ${passo}${ok ? "" : "  → " + det}`); };
    const falhaAvisa = async (it, f) => {
      if (!it.falhaNoMeio) T.falha();
      await f(T).catch(e => { if (/^sem o comando|^comando oculto/.test(e.message)) throw e; });
      if (!banco.falhar) throw new Error("não chegou a gravar");
      await p.waitForTimeout(900); banco.falhar = false; erros = erros.filter(e => !/falha simulada|Sem internet/.test(e));   // o api() avisa a pessoa mesmo sem try/catch
      if (erros.length) throw new Error("a falha não é avisada: " + erros[0].split("\n")[0]);
      const tx = await T.aviso() + " " + await p.evaluate(() => (document.getElementById("aviso-extra") || {}).innerText + " " + (document.getElementById("modal") || {}).innerText || "");
      if (!/não (foi|deu|grav|guard|consegui)|falh|tente|sem internet|erro/i.test(tx)) throw new Error("nenhum aviso da falha: " + tx.replace(/\s+/g, " ").slice(0, 80));
    };
    let vivo = true; try { await entrar(); } catch (e) { vivo = false; }
    for (const [passo, f] of Object.entries(it.passos)) {
      if (FALHAR && /^desfazer|e desfazer/.test(passo)) continue;
      if (!vivo) { reg(passo, false, "a página não abriu"); continue; }
      erros = []; banco.recusas.length = 0; const rep = it.repor === "sempre" || it.repor === passo, antes = rep ? JSON.parse(JSON.stringify(banco.t)) : null;
      const agEv = rep ? JSON.stringify(agenda.eventos) : null, agPr = { ...agenda.props };
      try {
        // o que é do administrador e do gestor: ao colaborador, o comando não aparece ou é recusado, e nada se grava
        if (restrito(`${it.nome} · ${passo}`)) { let fez = true; p.setDefaultTimeout(900); try { if (it.abrir) await it.abrir(T); await f(T); } catch (e) { fez = false; } p.setDefaultTimeout(4000);
          if (fez) throw new Error("o perfil executou um comando restrito"); reg(passo + " (restrito ao administrador)", true); await entrar(); continue; }
        if (it.abrir) await it.abrir(T); if (FALHAR) { await falhaAvisa(it, f, rep); throw null; } await f(T);
        if (erros.length) throw new Error("erro de página: " + erros[0]);
        const rec = banco.recusas.filter(r => r.metodo !== "GET"); if (rec.length) throw new Error("o banco recusaria: " + rec[0].er.join("; "));
        // permanece: a página recarregada mostra o mesmo estado que o banco guardou
        const copia = rep ? JSON.stringify(antes) : null;
        if (it.apos && it.apos[passo]) { await entrar(); if (it.abrir) await it.abrir(T); await it.apos[passo](T); }
        if (copia) { banco.t = JSON.parse(copia); await semCache(); await entrar(); }
        reg(passo, true);
      } catch (e) {
        banco.falhar = false; if (e === null) { reg(passo, true); if (rep) { banco.t = antes; await semCache(); } await entrar(); continue; }
        reg(passo, false, e.message.split("\n")[0].slice(0, 220)); if (VER) await p.screenshot({ path: `${SAIDA || "inv"}-${it.nome.replace(/\W+/g, "_")}-${passo.replace(/\W+/g, "_")}.png` }).catch(() => {});
        if (rep) { banco.t = antes; await semCache(); } try { await entrar(); } catch (x) { vivo = false; }
      }
      if (rep) { agenda.eventos.splice(0, Infinity, ...JSON.parse(agEv)); Object.assign(agenda.props, agPr); }
    }
    await ctx.close();
  }
  const ok = res.filter(r => r.ok).length; console.log(`\n${ok}/${res.length} itens aprovados · nota ${(100 * ok / res.length).toFixed(1)}`);
  if (SAIDA) fs.writeFileSync(SAIDA, JSON.stringify(res, null, 1));
  await nav.close(); s.close();
})().catch(e => { console.error(e); process.exit(2); });
