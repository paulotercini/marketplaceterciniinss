// F1377 · botão vira progresso (Paulo, 19.12.2026): durante a ação o botão fica travado, com o texto do que faz e a barra;
// ao fim, mesmo com erro, volta como era. Banco simulado e dados fictícios.
// Uso: node f1377.js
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
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [],
  modelos_documento: FIX.modelos_documento, config_app: FIX.config_app || [] });
const banco = new Banco(dados);
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
(async () => {
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    r.end(fs.readFileSync(path.join(__dirname, "app.html"))); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = []; p.on("pageerror", e => erros.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  const r = await p.evaluate(async () => {
    const bt = document.createElement("button"); bt.innerHTML = "<span>Buscar</span>"; document.body.appendChild(bt);
    let solta, n = 0; const espera = new Promise(x => solta = x);
    const fn = async () => { n++; await espera; return 7; };
    const pr = comProgresso(bt, "Buscando…", fn);
    const durante = { dis: bt.disabled, busy: bt.getAttribute("aria-busy"), txt: bt.textContent, cls: bt.classList.contains("bt-prog") };
    bt.click(); await comProgresso(bt, "Buscando…", fn);   // clique em dobro não roda de novo
    solta(); const ret = await pr;
    const depois = { dis: bt.disabled, busy: bt.getAttribute("aria-busy"), html: bt.innerHTML, cls: bt.classList.contains("bt-prog") };
    let erroVolta = false; try{ await comProgresso(bt, "Buscando…", async () => { throw new Error("x"); }); }catch(e){ erroVolta = !bt.disabled && bt.innerHTML === "<span>Buscar</span>"; }
    const barra = (() => { const b = document.createElement("button"); b.className = "bt-prog"; document.body.appendChild(b);
      const c = getComputedStyle(b, "::after"), v = [c.content, c.height]; b.remove(); return v; })();
    return { durante, depois, ret, n, erroVolta, barra };
  });
  conf("durante a ação o botão fica travado e ocupado", r.durante.dis && r.durante.busy === "true" && r.durante.cls);
  conf("durante a ação o botão diz o que faz", r.durante.txt === "Buscando…");
  conf("o clique em dobro não repete a ação", r.n === 1);
  conf("ao fim o botão volta como era e devolve o resultado", !r.depois.dis && r.depois.busy === null && !r.depois.cls && r.depois.html === "<span>Buscar</span>" && r.ret === 7);
  conf("com erro o botão também volta", r.erroVolta);
  conf("a barra de 2 px aparece na base", r.barra[0] !== "none" && r.barra[1] === "2px");
  const fontes = fs.readFileSync(path.join(__dirname, "app.html"), "utf8");
  conf("Buscar DJEN, Enviar pela IA, Atualizar dossiê e Organizar usam o progresso",
    ["'Buscando…',buscarDjenAgora", "'Enviando…',()=>enviarPelaIA(", "'Atualizando…',()=>atualizarDossie(", "'Organizando…',arOrganizar"].every(x => fontes.includes(x)));
  conf(`sem erro na página${erros.length ? " (" + erros[0] + ")" : ""}`, !erros.length);
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length; console.log(`${ok.length - f}/${ok.length} passaram`); process.exit(f ? 1 : 0);
})();
