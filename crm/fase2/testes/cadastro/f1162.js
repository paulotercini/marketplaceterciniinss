// F1162 · a etiqueta do atendimento na ficha acompanha a agenda: o atendimento remarcado direto no Google leva a marca
// do cliente à data nova, o desmarcado a apaga, e a marca fora do período carregado fica como está. Dados fictícios.
// Uso: node f1162.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const { criarGoogle, proximo, quando } = require("./google-simulado");
const SUPA = "https://ficticio.supabase.co";

const W = proximo(3);
const A = "c0000000-0000-4000-8000-000000000001", B = "c0000000-0000-4000-8000-000000000002", C = "c0000000-0000-4000-8000-000000000003";
const marca = (eventId, data, inicio) => ({ agenda_quarta: { eventId, data, inicio, tipo: "002", profissional: "paulo" } });
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores,
  clientes: [{ id: A, nome: "Ana Fictícia Remarcada", telefone: "(16) 99999-0001", campos: marca("OLD", W, "10:15"), telefones: [], criado_em: "2026-01-01T12:00:00Z" },
    { id: B, nome: "Bruno Fictício Desmarcado", telefone: "(16) 99999-0002", campos: marca("P1", W, "09:00"), telefones: [], criado_em: "2026-01-01T12:00:00Z" },
    { id: C, nome: "Clara Fictícia Distante", telefone: null, campos: marca("Z", "2099-01-07", "09:00"), telefones: [], criado_em: "2026-01-01T12:00:00Z" }],
  casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app || [] });
const banco = new Banco(dados);
const ev = (id, s, ini, fim, priv) => ({ id, summary: s, start: quando(W, ini), end: quando(W, fim), ...(priv ? { extendedProperties: { private: priv } } : {}) });
// a Ana foi remarcada no Google para as 13h30 (outro evento); a vaga das 9h voltou a ser vaga (o Bruno desmarcou)
const google = criarGoogle({ tokens: { "tok-adm": { nome: "Paulo", papel: "admin" } }, eventos: [
  ev("P1", "001 - Livre (anote o telefone)", "09:00", "09:45"),
  ev("NEW", "002 - Ana Fictícia Remarcada - Não confirmado", "13:30", "14:00", { origem: "crm-agenda", clienteId: A, nome: "Ana Fictícia Remarcada" })] });

const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, "app.html");
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10");
    localStorage.setItem("crm_agenda_token", "tok-adm");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route(/script\.google\.com/, r => r.fulfill({ status: 200, contentType: "application/json",
    body: JSON.stringify(google.post(JSON.parse(r.request().postData() || "{}"))) }));
  const p = await ctx.newPage();
  const erros = []; p.on("pageerror", e => erros.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.evaluate(async () => { await carregarAgenda("paulo"); });
  await p.waitForTimeout(800);
  const m = id => (banco.t.clientes.find(c => c.id === id).campos || {}).agenda_quarta;
  conf("a marca da remarcada vai à data e ao evento novos", m(A) && m(A).eventId === "NEW" && m(A).inicio === "13:30");
  conf("a marca do desmarcado sai", m(B) === undefined);
  conf("a marca fora do período carregado fica", m(C) && m(C).data === "2099-01-07");
  const chip = await p.evaluate(id => chipAgendaCliente(D.cliPorId.get(id)), A);
  conf("a etiqueta da ficha mostra 13h30", /13h30/.test(chip));
  conf(`sem erro na página${erros.length ? " (" + erros[0] + ")" : ""}`, !erros.length);
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length; console.log(`${ok.length - f}/${ok.length} passaram`); process.exit(f ? 1 : 0);
})();
