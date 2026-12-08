// F1154 · o botão Lembrete do cronograma de pagamentos ao INSS (atendimento) existia sem função: cria um lembrete
// repetido com as competências e se desliga depois do último vencimento. Banco simulado e dados fictícios. Uso: node f1154.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";

const PAULO = FIX.colaboradores[0].id;
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores], clientes: [], casos: [], atribuicoes: [],
  documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = (n, h = "12:00") => `${iso(n)}T${h}:00-03:00`;
let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const cA = { id: id("c"), nome: "Cliente Teste", cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400) };
T.clientes.push(cA);
const kA = { id: id("b"), cliente_id: cA.id, titulo: cA.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {},
  marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS",
  criado_em: ts(-300), beneficio: "Aux. Incapacidade Temporária", especie: "B31", fase: "inss" };
T.casos.push(kA); T.atribuicoes.push({ caso_id: kA.id, colaborador_id: PAULO });
const ok = [];
const conf = (nome, v, x) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); if (!v && x !== undefined) console.log(JSON.stringify(x)); };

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
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const erros = [];
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.waitForTimeout(600);

  conf("a função do botão existe", await p.evaluate(() => typeof criarCronogramaINSS === "function"));
  await p.evaluate(() => {
    const f = document.createElement("div"); f.id = "f1154";
    f.innerHTML = `<select id="at-gps"><option value="1007" selected>1007</option></select><input id="at-valor" value="303.60">
      <input id="at-dia" value="15"><input id="at-comp" value="2026-11"><input id="at-qtd" value="3">
      <select id="at-passo"><option value="3" selected>3</option></select>`;
    document.body.appendChild(f);
  });
  await p.evaluate(id => criarCronogramaINSS(id), cA.id);
  await p.waitForTimeout(600);
  const l = T.lembretes[0] || {};
  conf("grava um lembrete de contribuição do cliente", l.cliente_id === cA.id && l.tipo === "contribuicao", l);
  conf("primeiro aviso no vencimento da 1ª competência (dia 15 do mês seguinte)", l.proximo_em === "2026-12-15", l.proximo_em);
  conf("repete no passo escolhido", l.intervalo_meses === 3, l.intervalo_meses);
  const d = l.detalhes || {};
  conf("guarda GPS, valor e a última competência", d.codigo === "1007" && d.valor === "303.60" && d.competencia_final === "2027-05" && d.fim === "2027-06-15", d);

  // depois do último vencimento, Avisado desliga o lembrete
  await p.evaluate(id => { const x = D.lembretes.find(y => y.id === id); x.detalhes.fim = "2000-01-15"; }, l.id);
  await p.evaluate(id => lembreteAvisado(id, "manual"), l.id);
  await p.waitForTimeout(500);
  conf("passado o último vencimento, o aviso desliga o lembrete", T.lembretes[0].ativo === false, T.lembretes[0]);
  conf("sem erro de página", !erros.length, erros);

  await nav.close(); s.close();
  const falhas = ok.filter(x => !x[1]).length;
  console.log(`${ok.length - falhas}/${ok.length} provas`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
