// F1522 · o pré-caso tem o cartão da espécie com "Em formação" e a Gestão do caso (com Fundir);
// a linha de pré-caso com precaso.id "legado" aparece no menu Casos e na contagem.
// Dados fictícios. Uso: node f1522.js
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
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "analises_ia",
  "caso_claude_msgs", "djen_comunicacoes", "andamentos_editados", "andamentos_apagados", "caso_seguidores", "historico_edicoes"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, credenciais: FIX.credenciais, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados), T = banco.t;
const C1 = "c0000000-0000-0000-0000-0000000015b1", KA = "b0000000-0000-0000-0000-0000000015b1", KB = "b0000000-0000-0000-0000-0000000015b2";
const caso = o => ({ titulo: "Cliente Teste", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], criado_em: "2026-01-01T12:00:00Z", ...o });
T.clientes.push({ id: C1, nome: "Cliente Teste Formação", cpf: null, telefone: "5500000000018", sexo: "M", criado_em: "2025-01-01T12:00:00Z", campos: {} });
T.casos.push(
  caso({ id: KA, cliente_id: C1, beneficio: "Acerto de CNIS", fase: "escritorio", pre_caso: true, precaso: { marc: {} } }),
  caso({ id: KB, cliente_id: C1, beneficio: "Apos. Tempo de Contribuição", fase: "escritorio", pre_caso: true, precaso: { id: "legado", marc: {} } }));
let ok = 0, tot = 0; const conf = (nome, v) => { tot++; if (v) ok++; console.log(`${v ? "✔" : "✘"} ${nome}`); };
(async () => {
  const app = fs.readFileSync(path.join(__dirname, "../../app.html"));
  const s = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(app); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  const p = await ctx.newPage(); const erros = [];
  p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(([c, k]) => { abrirFicha(c); abaAtiva = 2; casoSel = k; repintarFicha(); }, [C1, KA]); await p.waitForTimeout(700);
  const st = await p.evaluate(c => ({ lista: pcDaFicha(D.cliPorId.get(c)).lista.map(x => x.caso_id), aba: (document.getElementById("btn-processos") || {}).textContent || "" }), C1);
  conf(`os dois pré-casos no menu (${st.lista.length})`, st.lista.length === 2 && st.lista.includes(KB));
  conf(`a aba diz Casos (2) (${st.aba.trim()})`, /Casos \(2\)/.test(st.aba));
  const cab = await p.evaluate(() => { const l = document.querySelector(".linha-caso"); return l ? l.innerText : ""; });
  conf("o pré-caso tem o cartão da espécie com a lista e o Criar caso (F1530)", /Acerto de CNIS/.test(cab) && /Escritório/.test(cab) && /Criar caso/.test(cab));
  conf("o cartão traz a Gestão do caso e o Pergunte à IA", /Gestão do caso/.test(cab) && !!(await p.$(".cx-topo.cx-ia")));
  await p.click(".lc-gestao-bt"); await p.waitForTimeout(500);
  const fb = await p.$("#lc-gestao-" + KA + " button[onclick^=\"janelaFundir\"]");
  conf("a Gestão do caso oferece Fundir", !!fb);
  if (fb) { await fb.click(); await p.waitForTimeout(300); }
  const jan = await p.evaluate(() => (document.getElementById("janela") || {}).innerText || "");
  conf("a janela de fusão lista o outro pré-caso", /Apos\. Tempo de Contribuição/.test(jan));
  await p.screenshot({ path: process.env.TMPDIR ? process.env.TMPDIR + "/f1522.png" : "/tmp/f1522.png" });
  conf("sem erro na página", !erros.length || (console.log(erros), false));
  await nav.close(); s.close();
  console.log(`${ok}/${tot}`); process.exit(ok === tot ? 0 : 1);
})();
