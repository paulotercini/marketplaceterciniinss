// F1534 · Lançar honorários com a data do pagamento: vem com hoje, aceita dia anterior, recusa futuro; o Receber parte dela.
// Banco simulado e dados fictícios. Uso: node f1534.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1534";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222", AMANDA = "33333333-3333-3333-3333-333333333333", RECEP = "44444444-4444-4444-4444-444444444444";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" },
    { id: AMANDA, auth_id: "cccccccc-cccc-cccc-cccc-cccccccccccc", nome: "Amanda Fictícia", inicial: "A", cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" },
    { id: RECEP, auth_id: "dddddddd-dddd-dddd-dddd-dddddddddddd", nome: "Recepção Fictícia", inicial: "R", cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "recepcao" }],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = (n, h = "12:00") => `${iso(n)}T${h}:00-03:00`;
let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const base = (c, extra) => ({ id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {},
  marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, criado_em: ts(-300), ...extra });
const cli = nome => { const c = { id: id("c"), nome, cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400) }; T.clientes.push(c); return c; };
const and = (k, n, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n, o.h || "12:00"),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o }; delete a.h; T.andamentos.push(a);
  T.andamentos_lidos.push({ andamento_id: a.id, colaborador_id: PAULO }); return a; };




const c1 = cli("Cliente Teste");
const k1 = base(c1, { beneficio: "Aposentadoria especial", especie: "B46", fase: "judicial" });
T.casos.push(k1); T.atribuicoes.push({ caso_id: k1.id, colaborador_id: PAULO });
const parc = { id: id("p"), caso_id: k1.id, cliente_id: c1.id, descricao: "Honorários · parcela 3 de 10", valor: 500, natureza: "contrato", status: "aberto",
  vencimento: iso(5), pago_em: null, conferencias: [] };
T.pagamentos.push(parc);
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const erros = [];
  const pagina = async (c, k) => {
    const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
    await ctx.addInitScript(([u, ss]) => {
      localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss));
      localStorage.setItem("crm_tema", "v10");
      localStorage.setItem("crm_dash_caso", "1");
    }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    const p = await ctx.newPage();
    p.on("pageerror", e => erros.push(e.message));
    p.on("dialog", d => d.accept());
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
    await p.waitForSelector("#app.logado", { timeout: 15000 });
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await p.evaluate(([cid, kid]) => { abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }); }, [c.id, k.id]);
    await p.waitForSelector(".db-dash");
    await p.waitForTimeout(400);
    return { p, ctx };
  };

  let { p, ctx } = await pagina(c1, k1);
  const dmy = d => d.split("-").reverse().join(".");
  await p.click("#btn-v10-hon"); await p.waitForSelector("#mh-data");
  conf("1 · a data do pagamento vem com hoje e não aceita dia futuro", (await p.inputValue("#mh-data")) === iso(0) && (await p.getAttribute("#mh-data", "max")) === iso(0));
  await p.fill("#mh-cli", "Cliente Teste"); await p.click("#mh-sug .mh-op >> nth=0"); await p.waitForTimeout(200);
  await p.fill("#mh-data", iso(3)); await p.click("#modal button.adr-primario"); await p.waitForTimeout(500);
  conf("2 · data futura não lança", !parc.recebido_por && await p.locator("#mh-data").isVisible());
  await p.fill("#mh-data", iso(-3));
  await p.screenshot({ path: `${OUT}/1-lancar.png` });
  await p.click("#modal button.adr-primario"); await p.waitForTimeout(800);
  conf("3 · a parcela guarda a data do pagamento", parc.recebido_em === iso(-3) && parc.status === "aberto" && parc.vencimento === iso(5));
  conf("4 · o andamento diz o dia em que o cliente pagou", T.andamentos.some(a => a.texto.includes(`pagos no escritório em ${dmy(iso(-3))}`)));
  conf("5 · a tarefa de conferência continua com a data de hoje", T.andamento_tarefas.some(t => !t.concluida_em && t.lembrar_em === iso(0)));
  await p.evaluate(id => { receberPgto(id); }, parc.id); await p.waitForSelector("#rc-data");
  conf("6 · o Receber já vem com a data do pagamento", (await p.inputValue("#rc-data")) === iso(-3));
  await p.evaluate(id => confirmarRecebido(id), parc.id); await p.waitForTimeout(1200);
  conf("7 · recebido com pago_em na data do pagamento, e não hoje", parc.status === "recebido" && parc.pago_em === iso(-3));
  // outro valor sem parcela: o lançamento avulso nasce na data escolhida
  await p.click("#btn-v10-hon"); await p.fill("#mh-cli", "Cliente Teste"); await p.click("#mh-sug .mh-op >> nth=0");
  await p.selectOption("#mh-caso", `c:${k1.id}`); await p.fill("#mh-valor", "300"); await p.fill("#mh-data", iso(-10));
  await p.click("#modal button.adr-primario"); await p.waitForTimeout(800);
  const av = T.pagamentos.find(x => x.descricao === "Pagamento no escritório");
  conf("8 · o lançamento avulso nasce na data do pagamento", av && av.recebido_em === iso(-10) && av.vencimento === iso(-10));
  // lançado hoje: o texto não muda
  await p.click("#btn-v10-hon"); await p.fill("#mh-cli", "Cliente Teste"); await p.click("#mh-sug .mh-op >> nth=0");
  await p.selectOption("#mh-caso", `c:${k1.id}`); await p.fill("#mh-valor", "120"); await p.click("#modal button.adr-primario"); await p.waitForTimeout(800);
  const hj = T.pagamentos.find(x => +x.valor === 120);
  conf("9 · pago hoje grava hoje e o texto fica como antes", hj && hj.recebido_em === iso(0) && T.andamentos.some(a => /de R\$\s?120,00 pagos no escritório \(/.test(a.texto)));
  await ctx.close();
  const c2 = await nav.newContext({ viewport: { width: 390, height: 844 } });
  await c2.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await instalarBanco(c2, { SUPA, SESSAO, banco }); await c2.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
  const m = await c2.newPage(); m.on("pageerror", e => erros.push(e.message));
  await m.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await m.waitForSelector("#app.logado", { timeout: 15000 }); await m.waitForTimeout(800);
  await m.evaluate(() => abrirMaisHonorarios()); await m.waitForTimeout(300);
  conf("10 · no celular a data aparece e a tela cabe na largura", await m.locator("#mh-data").isVisible() && await m.evaluate(() => document.documentElement.scrollWidth <= 400));
  await m.screenshot({ path: `${OUT}/2-celular.png` });
  conf("11 · nenhum erro de script", !erros.length); if(erros.length) console.log(erros);
  await nav.close(); s.close();
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
