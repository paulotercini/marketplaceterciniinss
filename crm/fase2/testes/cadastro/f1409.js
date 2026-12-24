// F1409 · o autor edita a anotação do resumo da gravação em toda lista da ficha (24.12.2026). Uso: node f1409.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1409";
fs.mkdirSync(OUT, { recursive: true });

const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const A = "c0000000-0000-0000-0000-000000001403", AN = "a0000000-0000-0000-0000-000000001403";
dados.clientes.push({ id: A, nome: "Cliente Teste", cpf: "70010061403", dn: "1966-03-10", sexo: "M", telefone: "5500000000015", criado_em: "2026-12-01T12:00:00Z",
  campos: { atendimento: [{ em: "2026-12-23T12:42:00Z", quem: "Paulo", texto: "Transcrição do atendimento (23/12/2026, 20 min, 2 falantes).", gravacao: true, origem: "rapida", autor_id: FIX.colaboradores[0].id, anexos: [{ id: AN, nome: "Transcrição do atendimento 23/12/2026" }] },
    { em: "2026-12-23T13:00:00Z", quem: "Paulo", autor_id: FIX.colaboradores[0].id, texto: "Resumo distribuído.", gravacao: true, origem: "rapida", distribuida: { em: "2026-12-23T13:05:00Z" } },
    { em: "2026-12-23T14:00:00Z", quem: "Marcos", autor_id: "22222222-2222-2222-2222-222222222222", texto: "Nota de colega.", origem: "rapida" }] } });
dados.anexos.push({ id: AN, cliente_id: A, caso_id: null, nome: "Transcrição do atendimento 23/12/2026", origem: "transcricao", tipo: "text/plain",
  texto: "Transcrição do atendimento (23/12/2026, 20 min, 2 falantes)\n\n[00:00] Falante 1: Bom dia.", criado_em: "2026-12-23T12:42:00Z" });
const banco = new Banco(dados);
const T = banco.t;
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
let p;

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_passos_tudo", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push(e.message));
  p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const r = await p.evaluate(async a => { const c = D.cliPorId.get(a), ed = (h, i) => new RegExp("editarNotaAtendimento\\('" + a + "'," + i + "\\)").test(h);
    const un = anHtml("un-t", ()=>notasUnidade(c, {}), {casos:[], dias:AN_DIAS});
    verRapidas(a); await new Promise(r=>setTimeout(r,300)); const rp = document.body.innerHTML;
    return { un0: ed(un, 0), un1: ed(un, 1), un2: ed(un, 2), rp0: ed(rp, 0), rp1: ed(rp, 1), rp2: ed(rp, 2), distrib: /Resumo distribuído/.test(rp), clip: /an-gb[^>]*abrirAnexo/.test(un) }; }, A);
  conf("Etapa fora do Casos: o autor tem Editar no resumo da gravação", r.un0);
  conf("Etapa fora do Casos: o autor tem Editar na rápida distribuída", r.un1);
  conf("Etapa fora do Casos: a nota da colega fica sem Editar", !r.un2);
  conf("Anotações rápidas: Editar na pendente e na distribuída", r.rp0 && r.rp1 && r.distrib);
  conf("Anotações rápidas: a nota da colega fica sem Editar", !r.rp2);
  conf("o anexo da transcrição continua na anotação", r.clip);
  await p.evaluate(a => editarNotaAtendimento(a, 0), A); await p.waitForSelector("#ed-nat");
  await p.fill("#ed-nat", "Resumo corrigido pelo autor."); await p.evaluate(a => gravarNotaAtendimento(a, 0), A); await p.waitForTimeout(500);
  const g = T.clientes.find(x => x.id === A).campos.atendimento;
  conf("Salvar grava o texto novo na mesma anotação, sem criar outra", g.length === 3 && g[0].texto === "Resumo corrigido pelo autor." && g[0].gravacao && g[0].anexos.length === 1);
  console.log(erros.length ? "erros: " + erros.join(" | ") : "sem erros de página");
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length; console.log(`${ok.length - f}/${ok.length}`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
