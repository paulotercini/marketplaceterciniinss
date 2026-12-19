// F1378 · botão cinza que explica (Paulo, 19.12.2026): desativado, o botão mostra o que falta; ativo, volta ao rótulo.
// Banco simulado e dados fictícios.
// Uso: node f1378.js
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
  const r = await p.evaluate(() => {
    const mk = (cls, falta, dis) => { const b = document.createElement("button"); b.className = cls; b.textContent = "Agendar";
      if(falta !== null) b.dataset.falta = falta; b.disabled = dis; document.body.appendChild(b); return b; };
    const ver = b => { const c = getComputedStyle(b), a = getComputedStyle(b, "::after");
      return { fs: c.fontSize, after: a.content, afs: a.fontSize, w: b.getBoundingClientRect().width }; };
    const desl = mk("btn-rap forte", "Marque as duas orientações", true), lig = mk("btn-rap forte", "Marque as duas orientações", false),
      sem = mk("btn-rap forte", null, true), vazio = mk("btn-mini", "", true);
    const r = { desl: ver(desl), lig: ver(lig), sem: ver(sem), vazio: ver(vazio) };
    desl.disabled = false; r.reativado = ver(desl);
    return r;
  });
  conf("desativado mostra o que falta", r.desl.after.includes("Marque as duas orientações") && r.desl.fs === "0px" && r.desl.afs === "12px");
  conf("ativo mostra o rótulo", r.lig.fs !== "0px" && !r.lig.after.includes("Marque"));
  conf("ao reativar volta o rótulo", r.reativado.fs !== "0px");
  conf("sem data-falta nada muda", r.sem.fs !== "0px" && r.vazio.fs !== "0px");
  const fonte = fs.readFileSync(path.join(__dirname, "app.html"), "utf8");
  conf("botões com o que falta", ["Responda Não ou Sim", "Escolha o dia e o horário", "Marque as duas orientações", "Marque as mensagens",
    "Marque procuração e contrato", "Registre a espécie na análise", "Digite a hora e marque o dia", "Já liberada hoje", "cadastre o CPF para consultar"]
    .every(t => fonte.includes(t)));
  conf("sem erro na página", !erros.length);
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length; console.log(`\n${ok.length - f}/${ok.length}`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
