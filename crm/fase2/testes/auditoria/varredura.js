// Varredura de cliques do CRM (auditoria de 29.12.2026, pedido do Paulo).
// Abre cada tela do menu, a ficha, cada caso e o painel lateral com dados FICTÍCIOS, clica os botões da página inteira
// (não só os da primeira dobra) e o que cada um abre, preenche os campos antes de Salvar e anota: erro de JavaScript,
// recusa do banco (coluna, tipo e valor conferidos por esquema.js), texto quebrado na tela (undefined, NaN) e botão sem efeito.
// Botões iguais em linhas repetidas são clicados até REPETE vezes. Não fala com banco real nem envia mensagem. Uso:
//   [LOTE=0/4] [PAPEL=colab|recepcao] [CELULAR=1] [FALHAR=1] node varredura.js saida.json [regex de telas]
// ESTADO=1: depois de cada gravação, a tela tem de ser igual à recarregada, e o Desfazer tem de devolver o banco ao que era.
// FALHAR=1: o banco recusa toda gravação, e a tela precisa avisar quem clicou.
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const CAD = path.join(__dirname, "..", "cadastro");
const { SESSAO, EU } = require(path.join(CAD, "fixturas"));
const { Banco, instalarBanco } = require(path.join(CAD, "banco-simulado"));
const { comEsquema } = require("./esquema");
const { montarDados } = require("./dados");
const SUPA = "https://ficticio.supabase.co";
const APP = process.env.APP_HTML || path.join(__dirname, "..", "..", "app.html");
const SAIDA = process.argv[2] || "/tmp/varredura.json", FILTRO = new RegExp(process.argv[3] || ".");
const { PAPEL, CELULAR, FALHAR, ESTADO } = process.env;
const [LOTE, LOTES] = (process.env.LOTE || "0/1").split("/").map(Number); let ordem = 0;   // LOTE=0/4 a 3/4: quatro partes ao mesmo tempo
const REPETE = Number(process.env.REPETE || 2), MAX_FILHOS = Number(process.env.MAX_FILHOS || 25);
const RX_FORA = /\bSair\b|sair\(\)|location\.reload/, RX_GRAVA = /salvar|gravar|criar|adicionar|incluir|confirmar|registrar|^ok$|anotar|agendar|concluir|aplicar|enviar|guardar/i;
const RX_QUEBRA = /\bundefined\b|\bNaN\b|\[object Object\]|Invalid Date|\bnull\b/;

// roda na página: elementos clicáveis visíveis, com assinatura que resiste ao reinício e uma chave que junta os repetidos
function navegador() {
  const vis = el => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none" || cs.pointerEvents === "none") return false;
    const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
    if (el.tagName !== "SUMMARY" && el.closest("details:not([open])")) return false;
    const t = document.elementFromPoint(x, y); return t && (t === el || el.contains(t) || t.contains(el)); };
  window.__lista = () => {
    const vistos = new Map();
    // além dos botões, tudo que mostra a mãozinha do ponteiro (linhas de lista, cartões, valores que copiam)
    const mao = el => getComputedStyle(el).cursor === "pointer" && (!el.parentElement || getComputedStyle(el.parentElement).cursor !== "pointer");
    return [...document.querySelectorAll("body *")].filter(el => el.matches("button, [role=button], [onclick], a[href^='javascript'], summary, .bt, input[type=checkbox]") || (!el.matches("select,option,input,label,a[href],svg *") && mao(el)))
      .filter(el => !el.disabled && !el.closest(".lista-item") && vis(el)).map(el => {
        const txt = (el.getAttribute("aria-label") || el.title || el.innerText || el.value || "").trim().replace(/\s+/g, " ").slice(0, 60);
        const base = `${el.tagName}.${[...el.classList].slice(0, 2).join(".")}|${txt}`, n = vistos.get(base) || 0; vistos.set(base, n + 1);
        const oc = (el.getAttribute("onclick") || "").slice(0, 100);
        // chave: o mesmo comando em outra linha (muda o id, o nome ou o número) conta como repetido
        const chave = `${el.tagName}.${[...el.classList].slice(0, 2).join(".")}|${oc.replace(/'[^']*'|"[^"]*"|\d+/g, "#") || txt.replace(/\d+/g, "#")}|${txt.length < 22 && !/Teste|Tarefa|Provid/.test(txt) ? txt.replace(/\d+/g, "#") : ""}`;
        return { el, sig: base + "#" + n, txt, oc, chave };
      });
  };
  window.__colher = () => window.__lista().map(({ el, ...r }) => r);
  window.__ponto = sig => { const a = window.__lista().find(x => x.sig === sig); if (!a) return null;
    window.__mut = 0; window.__mo && window.__mo.disconnect(); window.__mo = new MutationObserver(m => { window.__mut += m.length; });
    window.__mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
    window.__foco = document.activeElement; window.__rola = [...document.querySelectorAll("*")].reduce((s, e) => s + e.scrollTop, 0);
    const r = a.el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  window.__efeito = () => { window.__mo && window.__mo.disconnect(); return window.__mut || (document.activeElement !== window.__foco ? 1 : 0) || ([...document.querySelectorAll("*")].reduce((s, e) => s + e.scrollTop, 0) !== window.__rola ? 1 : 0); };
  window.__quebra = src => { const rx = new RegExp(src), out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (!e || /SCRIPT|STYLE/.test(e.tagName)) continue; if (rx.test(n.data) && e.getClientRects().length) out.push(`${n.data.trim().slice(0, 80)} em .${e.className || e.tagName}`); }
    document.querySelectorAll("input,textarea,[title],[aria-label],a[href]").forEach(e => { for (const v of [e.value, e.title, e.getAttribute("aria-label"), e.getAttribute("href")]) if (typeof v === "string" && rx.test(v) && e.getClientRects().length) out.push(`${v.slice(0, 80)} no campo/dica de ${e.id || e.className || e.tagName}`); });
    return [...new Set(out)].slice(0, 5); };
  window.__preencher = () => { let n = 0; document.querySelectorAll("input,textarea,select").forEach(e => { if (!vis(e) || e.disabled || e.readOnly || e.value) return;
    const ph = `${e.placeholder} ${e.name} ${e.id} ${e.getAttribute("aria-label")} ${e.dataset.pcm}`.toLowerCase();
    if (e.tagName === "SELECT") { const o = [...e.options].find(o => o.value); if (o) e.value = o.value; }
    else if (["checkbox", "radio", "file"].includes(e.type)) return;
    else e.value = e.type === "date" ? "2027-02-10" : e.type === "time" ? "10:00" : e.type === "datetime-local" ? "2027-02-10T10:00" : e.type === "number" ? "1" : e.type === "month" ? "2027-02"
      : /cpf/.test(ph) ? "529.982.247-25" : /tel|whats|fone/.test(ph) ? "(16) 55000-0009" : /valor|r\$/.test(ph) ? "100,00" : /dd\/mm|data|nasc/.test(ph) ? "10/02/2027" : /hora/.test(ph) ? "10:00" : "Texto de teste";
    n++; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); }); return n; };
}

(async () => {
  const s = http.createServer((q, r) => { if (q.url.split("?")[0] !== "/app.html") { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(html); });
  const html = fs.readFileSync(APP);
  s.listen(0, "127.0.0.1"); await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const achados = [], cobertura = {}, gravacoes = [], chavesFilhos = new Map(), contagem = {};
  let ctx, p, banco, eventos = [], sujo = false;

  async function iniciar() {
    if (ctx) await ctx.close().catch(() => {});
    const dados = montarDados();
    if (PAPEL) Object.assign(dados.colaboradores.find(c => c.id === EU), { papel: "colab", cargo: PAPEL === "recepcao" ? "recepcao" : "advogado" });
    banco = comEsquema(new Banco(dados)); sujo = false; banco.rpc = { zap_painel: () => ({}) };
    ctx = await nav.newContext(CELULAR ? { viewport: { width: 390, height: 2600 }, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 2600 } });
    await ctx.addInitScript(([u, ss]) => {
      localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss));
      localStorage.setItem("crm_passos_tudo", "1"); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1");
      // o app desliga partes sob automação (painel lateral, linha estendida, Voltar): a varredura vê o que o usuário vê
      Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
      window.__fora = []; window.open = u => { window.__fora.push("janela " + u); return null; }; window.print = () => window.__fora.push("impressão");
      HTMLInputElement.prototype.showPicker = function () { window.__fora.push("seletor"); };
      const ck = HTMLElement.prototype.click; HTMLElement.prototype.click = function () { if (this.type === "file" || this.download) { window.__fora.push("arquivo"); if (this.type === "file") return; } return ck.call(this); };
      try { Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { window.__fora.push("copiou " + t); }, readText: async () => "" } }); } catch (e) {}
    }, [SUPA, SESSAO]);
    await ctx.addInitScript(navegador);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|ficticio)/, r => r.abort());
    p = await ctx.newPage(); const principal = p; ctx.on("page", np => { if (np !== principal) np.close().catch(() => {}); });
    p.on("pageerror", e => eventos.push({ tipo: "erro_js", msg: e.message, pilha: String(e.stack || "").split("\n").slice(0, 4).join(" | ") }));
    p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|net::ERR|favicon|bad HTTP response code/.test(m.text())) eventos.push({ tipo: "console", msg: m.text().slice(0, 300) }); });
    p.on("dialog", dlg => { eventos.push({ tipo: "dialogo", msg: dlg.message().slice(0, 160) }); (dlg.type() === "prompt" ? dlg.accept("Teste") : dlg.accept()).catch(() => {}); });
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
    await p.waitForFunction(() => document.querySelector("#app.logado") && typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0, null, { timeout: 20000 });
    await p.waitForTimeout(500);
    if (FALHAR) banco.falhar = true;
  }
  // espera a tela parar de mudar, em vez de um tempo fixo
  const assentar = (max = 1200) => p.evaluate(max => new Promise(res => { let t = setTimeout(res, 160); const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(fim, 160); });
    const fim = () => { mo.disconnect(); res(); }; clearTimeout(t); t = setTimeout(fim, 220); mo.observe(document.body, { subtree: true, childList: true, attributes: true }); setTimeout(fim, max); }), max).catch(() => {});

  async function abrir(entrar) {
    if (sujo) await iniciar();
    try { await p.evaluate(() => { typeof fecharCaixa === "function" && fecharCaixa(); }); await p.keyboard.press("Escape"); await entrar(); }
    catch (e) { await iniciar(); await entrar(); }
    await assentar(); 
  }
  // clica e devolve o que houve; null quando o botão não está na tela
  async function clicar(sig, preencher) {
    if (preencher) await p.evaluate(() => window.__preencher()).catch(() => {});
    const antes = ESTADO ? foto() : null;
    eventos = []; const pos = await p.evaluate(x => window.__ponto(x), sig).catch(() => null); if (!pos) return null;
    const e0 = banco.escritas.length, t0 = banco.tentadas, r0 = banco.recusas.length, url0 = p.url(); await p.evaluate(() => { window.__fora = []; });
    await p.mouse.click(pos.x, pos.y).catch(e => eventos.push({ tipo: "clique", msg: e.message.slice(0, 120) })); await assentar();
    const tentou = banco.tentadas > t0; if (tentou) await p.waitForTimeout(FALHAR ? 900 : 250);
    let mut = 1, fora = [], quebra = [], avisou = false;
    try { [mut, fora, quebra, avisou] = await p.evaluate(rx => [window.__efeito(), window.__fora, window.__quebra(rx), !!document.querySelector("#aviso.on, #aviso-extra.on, #modal:not([hidden]) .erro, .toast-erro")], RX_QUEBRA.source); } catch (e) { sujo = true; }
    if (tentou || banco.escritas.length > e0 || p.url().split("#")[0] !== url0.split("#")[0]) sujo = true;
    const ev = eventos.splice(0);
    for (const r of banco.recusas.slice(r0)) ev.push({ tipo: "recusa", msg: `${r.metodo} ${r.tab}: ${r.er.join("; ")}`, url: r.url });
    for (const f of fora) if (RX_QUEBRA.test(f)) ev.push({ tipo: "texto", msg: f.slice(0, 200) });
    for (const q of quebra) ev.push({ tipo: "texto", msg: q });
    if (FALHAR && tentou && !avisou && !ev.some(e => e.tipo === "dialogo")) ev.push({ tipo: "falha_muda", msg: "gravação recusada e nenhum aviso na tela" });
    if (!mut && !tentou && !fora.length && !ev.length) ev.push({ tipo: "morto", msg: "clique sem efeito na tela, no banco ou em diálogo" });
    const escreveu = banco.escritas.slice(e0).filter(x => !VOLATEIS.test(x.t)).map(x => `${x.m} ${x.t}`);
    return { ev, mut, avisou, escreveu, antes };
  }
  // a tela de depois da gravação tem de ser igual à tela recarregada; e o Desfazer tem de devolver o banco ao que era
  const VOLATEIS = /^(historico_edicoes|insumos_mov|andamentos_apagados|andamentos_editados|pagamentos_log|config_app|config_app_log|andamentos_lidos|credencial_vis|apagados|erros_tela)$/;
  const foto = () => Object.fromEntries(Object.entries(banco.t).filter(([t]) => !VOLATEIS.test(t)).map(([t, ls]) => [t, ls.filter(l => !l.excluida_em && !l.excluido_em && l.excluido !== true).map(l => { const o = Object.fromEntries(Object.entries(l).filter(([k, v]) => v !== null && !/^(etapa|mudou_em|atualizado_em|editado_em|editado_por|criado_em)$/.test(k)).sort()); return JSON.stringify(o); }).sort()]));
  const difere = (a, b) => { const o = []; for (const t of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = new Set(a[t] || []), y = new Set(b[t] || []); const m = [...x].filter(v => !y.has(v)), n = [...y].filter(v => !x.has(v));
    m.forEach((v, i) => { const A = JSON.parse(v), B = n[i] ? JSON.parse(n[i]) : null; o.push(B ? `${t}: ${[...new Set([...Object.keys(A), ...Object.keys(B)])].filter(k => JSON.stringify(A[k]) !== JSON.stringify(B[k])).map(k => `${k} ${JSON.stringify(A[k])} → ${JSON.stringify(B[k])}`).join(", ")}` : `${t}: sumiu uma linha`); });
    if (n.length > m.length) o.push(`${t}: ${n.length - m.length} linha(s) a mais`); } return o; };
  const lerTela = () => p.evaluate(() => { const limpa = t => t.replace(/\s+/g, " ").trim(); const vis = [...document.querySelectorAll(".meio, #meio")].find(e => e.offsetParent);
    return { menu: [...document.querySelectorAll(".lista-item[data-v]")].map(e => `${e.dataset.v}=${(e.textContent.match(/\d+/g) || []).join("+")}`), meio: vis ? vis.innerText.split("\n").map(limpa).filter(Boolean) : [] }; });
  async function recarregar(entrar) { await p.goto("about:blank"); await p.goto(`http://127.0.0.1:${s.address().port}/app.html`); await p.waitForFunction(() => document.querySelector("#app.logado") && typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0, null, { timeout: 20000 }); await p.waitForTimeout(500); await entrar(); await assentar(2000); }
  async function conferirGravacao(antes, entrar) {
    const ev = []; await p.waitForTimeout(700); const url = p.url();
    const agora = await lerTela().catch(() => null), tem = await p.evaluate(() => { const a = document.querySelector("#aviso.on"); return a && a.querySelector(".aviso-bt") && !/Etapa preenchida/.test(a.innerText) ? a.innerText.replace(/\s+/g, " ") : ""; }).catch(() => "");
    if (tem) { await p.evaluate(() => desfazerAgora()); await p.waitForTimeout(1100); const d = difere(antes, foto()); if (d.length) ev.push({ tipo: "desfazer", msg: `[${tem}] ${d.join(" | ").slice(0, 400)}` });
      const t1 = await lerTela().catch(() => null); await recarregar(entrar); const t2 = await lerTela(); compara(t1, t2, "após Desfazer", ev, url); }
    else { await recarregar(entrar); compara(agora, await lerTela(), "após gravar", ev, url); }
    sujo = true; return { ev, desfaz: tem };
  }
  const compara = (a, b, quando, ev) => { if (!a) return; const x = a.menu.filter((v, i) => v !== b.menu[i]), y = b.menu.filter((v, i) => v !== a.menu[i]); if (x.length) ev.push({ tipo: "menu_velho", msg: `${quando}: ${x.slice(0, 4).join(", ")}; recarregado: ${y.slice(0, 4).join(", ")}` });
    if (!a.meio.length || !b.meio.length || a.meio[0] !== b.meio[0]) return; const sa = new Set(a.meio), sb = new Set(b.meio), so1 = a.meio.filter(v => !sb.has(v)), so2 = b.meio.filter(v => !sa.has(v)); if (so1.length || so2.length) ev.push({ tipo: "lista_velha", msg: `${quando}: só na tela [${so1.slice(0, 4).join(" / ").slice(0, 160)}]; só após recarregar [${so2.slice(0, 4).join(" / ").slice(0, 160)}]` }); };
  const anotar = (tela, botao, oc, r) => { const g = r.ev.filter(e => e.tipo !== "dialogo"); if (!g.length) return;
    const k = `${oc.replace(/'[^']*'|\d+/g, "#")}|${g.map(e => e.tipo + e.msg.replace(/\d+/g, "#")).join()}`; contagem[k] = (contagem[k] || 0) + 1; if (contagem[k] > 2) return;   // o mesmo defeito em 40 telas aparece duas vezes
    achados.push({ tela, botao, oc, eventos: r.ev }); console.log("  !", tela, "·", botao, "·", g.map(e => `${e.tipo}: ${e.msg.slice(0, 160)}`).join(" ; ")); };
  const jaConferidas = new Set();
  async function estado(r, tela, botao, oc, entrar) { if (!ESTADO || !r.escreveu.length) return; const k = tela.split(":")[0] + oc.replace(/'[^']*'|\d+/g, "#") + r.escreveu.join() + botao.replace(/\d+/g, "#"); if (jaConferidas.has(k)) return; jaConferidas.add(k);
    try { const c = await conferirGravacao(r.antes, entrar); r.ev.push(...c.ev); r.conferido = true; gravacoes.push({ tela, botao, escreveu: [...new Set(r.escreveu)], desfazer: c.desfaz }); } catch (e) { sujo = true; r.conferido = true; console.log("  (robô) estado", tela, botao, e.message.slice(0, 100)); } }
  const salvar = () => fs.writeFileSync(SAIDA, JSON.stringify({ modo: { PAPEL, CELULAR, FALHAR }, cobertura, contagem, achados, gravacoes }, null, 1));

  async function varrer(nome, entrar) {
    if (!FILTRO.test(nome) || ordem++ % LOTES !== LOTE) return; const t0 = Date.now();
    const c = cobertura[nome] = { botoes: 0, distintos: 0, clicados: 0, naoReencontrados: [], filhos: 0, filhosPulados: 0, terminou: false };
    await iniciar(); eventos = [];
    try { await entrar(); await assentar(2500); } catch (e) { achados.push({ tela: nome, botao: "(abrir a tela)", oc: "", eventos: [{ tipo: "nao_abriu", msg: e.message.slice(0, 300) }] }); console.log(nome, "NÃO ABRIU", e.message.slice(0, 200)); return salvar(); }
    const q = await p.evaluate(rx => window.__quebra(rx), RX_QUEBRA.source).catch(() => []);
    anotar(nome, "(abrir a tela)", "", { ev: [...eventos.splice(0), ...banco.recusas.map(r => ({ tipo: "recusa", msg: `${r.metodo} ${r.tab}: ${r.er.join("; ")}`, url: r.url })), ...q.map(msg => ({ tipo: "texto", msg }))] });
    const todos = await p.evaluate(() => window.__colher()); c.botoes = todos.length;
    const rep = new Map(), lista = todos.filter(b => { const n = rep.get(b.chave) || 0; rep.set(b.chave, n + 1); return n < REPETE && !RX_FORA.test(b.txt + b.oc); }); c.distintos = lista.length;
    const base = new Set(todos.map(x => x.sig)); console.log(`${nome}: ${c.botoes} botões, ${c.distintos} distintos`);
    for (const b of lista) {
      if (process.env.VER) console.log(Date.now() - t0, b.txt || b.sig);
      try {
        await abrir(entrar);
        const r = await clicar(b.sig, RX_GRAVA.test(b.txt) && rep.get(b.chave + "p")); if (!r) { c.naoReencontrados.push(b.txt || b.sig); continue; }
        c.clicados++; await estado(r, nome, b.txt || b.sig, b.oc, entrar); anotar(nome, b.txt || b.sig, b.oc, r); if (r.conferido) continue;
        if (!r.mut || r.ev.some(e => e.tipo === "erro_js")) continue;
        // segundo nível: o que o botão abriu (menu, painel, janela), cada comando distinto uma vez por rodada
        const filhos = (await p.evaluate(() => window.__colher()).catch(() => [])).filter(x => !base.has(x.sig) && !RX_FORA.test(x.txt + x.oc));
        let n = 0;
        for (const f of filhos) {
          const passes = RX_GRAVA.test(f.txt) ? [false, true] : [false];
          for (const cheio of passes) {
            const k = `${f.chave}${/#pcm|pcm-ok|^BUTTON\.adr/.test(f.chave) ? b.chave : ""}${cheio}`; if (chavesFilhos.has(k)) { c.filhosPulados++; continue; }
            if (++n > MAX_FILHOS) { c.filhosPulados++; continue; }
            chavesFilhos.set(k, 1); await abrir(entrar);
            if (!await clicar(b.sig)) continue;
            const g = await clicar(f.sig, cheio); if (!g) { chavesFilhos.delete(k); continue; }
            c.filhos++; await estado(g, nome, `${b.txt || b.sig} > ${f.txt || f.sig}${cheio ? " (preenchido)" : ""}`, f.oc, entrar); anotar(nome, `${b.txt || b.sig} > ${f.txt || f.sig}${cheio ? " (preenchido)" : ""}`, f.oc, g); if (g.conferido) continue;
            // terceiro nível: apenas os comandos de uma janela aberta pelo filho (Editar > Salvar, Excluir > Confirmar)
            const netos = (await p.evaluate(() => { const m = document.getElementById("modal"); return m && m.children.length && m.style.display !== "none" ? window.__colher() : []; }).catch(() => [])).filter(x => !base.has(x.sig) && x.sig !== f.sig && !filhos.some(y => y.sig === x.sig) && RX_GRAVA.test(x.txt)).slice(0, 4);
            for (const t of netos) { const k3 = `${f.chave}>${t.chave}`; if (chavesFilhos.has(k3)) continue; chavesFilhos.set(k3, 1); await abrir(entrar); if (!await clicar(b.sig) || !await clicar(f.sig, cheio)) continue;
              const h = await clicar(t.sig, true); if (h) { c.filhos++; await estado(h, nome, `${b.txt} > ${f.txt} > ${t.txt}`, t.oc, entrar); anotar(nome, `${b.txt} > ${f.txt} > ${t.txt} (preenchido)`, t.oc, h); } }
          }
        }
      } catch (e) { console.log("  (robô)", nome, b.txt, e.message.slice(0, 120)); await iniciar(); }
    }
    c.terminou = true; salvar();
    console.log(`${nome} · botões ${c.botoes}, distintos ${c.distintos}, clicados ${c.clicados}, internos ${c.filhos}, ${Math.round((Date.now() - t0) / 1000)} s`);
  }

  await iniciar();
  const telas = await p.evaluate(() => [...document.querySelectorAll(".lista-item[data-v]")].map(e => [e.dataset.v, e.innerText.trim().split("\n")[0]]));
  const casos = await p.evaluate(() => D.casos.filter(k => /Cliente Teste/.test((D.cliPorId.get(k.cliente_id) || {}).nome)).map(k => ({ id: k.id, cli: k.cliente_id, fase: k.fase, ben: k.beneficio })));
  const cli = casos[0].cli, feitas = new Set();
  for (const [v, rot] of telas) if (!feitas.has(v)) { feitas.add(v); await varrer(`menu:${v}:${rot}`, () => p.evaluate(v => { irPara(v); }, v)); }
  // telas que não estão no menu lateral, mas têm atalho em outra tela
  for (const v of ["rotinas", "dashboard", "tabela", "calendario", "marketing", "vendas", "parcerias", "portais", "auditoria", "direito", "periciasaviso", "semtodo", "novocliente", "pessoas"])
    if (!feitas.has(v)) { feitas.add(v); await varrer(`fora:${v}`, () => p.evaluate(v => { irPara(v); }, v)); }
  const ficha = (aba, sub) => p.evaluate(async ([i, k, aba, sub]) => { casoSel = null; await abrirFicha(i); escolhido(i, k); abaAtiva = aba; if (sub) subCad = sub; repintarFicha(); }, [cli, casos[0].id, aba, sub]);
  for (const sub of await p.evaluate(() => SUB_CAD.map(x => x[0]))) await varrer(`ficha:cadastro:${sub}`, () => ficha(0, sub));
  for (const aba of [3, 4, 5, 6, 7, 8, 9]) await varrer(`ficha:aba${aba}`, () => ficha(aba));
  for (const k of casos) if (!feitas.has(k.fase + k.ben)) { feitas.add(k.fase + k.ben);
    await varrer(`caso:${k.fase}:${k.ben}`, async () => { await p.evaluate(async k => { abaAtiva = 0; casoSel = null; await abrirFicha(k.cli); escolhido(k.cli, k.id); irAoCaso(k.id); }, k); }); }
  for (const v of ["meudia", "fase:inss", "importante", "tarefas"]) await varrer(`painel:${v}`, async () => { await p.evaluate(v => irPara(v), v); await assentar(); const l = p.locator("#lista .linha, .linha[data-caso], .linha").first(); await l.click({ timeout: 3000, position: { x: 120, y: 12 } }); });
  salvar(); console.log(`\n${achados.length} achados em ${SAIDA}`); await nav.close(); s.close();
})().catch(e => { console.error(e); process.exit(2); });
