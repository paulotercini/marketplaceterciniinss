// F1119 · Andamentos do Escritório como conversa do dia (método do Paulo no To Do). Banco simulado e dados fictícios.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1119";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" }],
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


const AMANDA = "33333333-3333-3333-3333-333333333333";
T.colaboradores.push({ id: AMANDA, auth_id: "cccccccc-cccc-cccc-cccc-cccccccccccc", nome: "Amanda Fictícia", inicial: "A", cor: "#b08a00", papel: "colaborador", ativo: true, cargo: "advogado" });
const c1 = cli("Cliente Teste");
const k1 = base(c1, { origem_lista: "👪 Judicial", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "inss", prazo: iso(6) });
T.casos.push(k1); T.atribuicoes.push({ caso_id: k1.id, colaborador_id: PAULO });
and(k1, 0, "Em exigência para agendar perícia. Amanda, a cliente pode comparecer em Matão?", { h: "09:10" });
and(k1, 0, "Ela prefere Taquaritinga porque mora em Candido Rodrigues.", { h: "10:20", autor_id: AMANDA });
and(k1, 0, "Taquaritinga é o pior lugar para essas perícias. Mantemos em Taquaritinga mesmo?", { h: "11:30" });
// bloco do To Do importado com a conversa na mesma linha
and(k1, -6, "Carta de exigência recebida. (P): Separar laudos e cumprir até sexta. (A): Ok.", { autor_id: AMANDA, origem: "todo", criado_em: `${iso(-6)}T12:00:00-03:00` });
and(k1, -9, "Exigência cumprida pelo Meu INSS.", { autor_id: AMANDA });
and(k1, -12, "Imprimir a carta de concessão. (ME): Ok, já está pronto para a retirada. (P): Cliente avisado.", { origem: "todo", criado_em: `${iso(-12)}T12:00:00-03:00` }); and(k1, -15, "Documentos recebidos.");

const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); }   // o ícone do AdvPrev só existe em docs/crm
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const erros = [];
  const pagina = async (opc, c, k) => {
    const ctx = await nav.newContext(opc);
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
  const vis = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.offsetParent !== null; }, sel);

  let { p, ctx } = await pagina({ viewport: { width: 1440, height: 1000 } }, c1, k1);
  // F1386 · componente único (59-anotacoes.js): cada fala começa pelo avatar; a hora fica na dica dele
  const ler = () => p.locator(".db-desp .an-dia").evaluateAll(es => es.map(e => ({ data: e.querySelector(".an-cab").innerText.trim(),
    falas: [...e.querySelectorAll(".an-txt")].map(c => { const a = c.querySelector(".an-avf"), q = a.innerText.trim(); return [q, c.innerText.trim().slice(q.length).trim(), c.classList.contains("an-rp"), a.title]; }) })));
  const dias = await ler();
  const br = n => n === 0 ? "Hoje" : iso(n).split("-").reverse().join("/");
  conf("o cartão mostra os 3 últimos dias, cada um com a data uma vez", dias.length === 3 && dias[0].data === br(0) && dias[1].data === br(-6) && dias[2].data === br(-9));
  conf("as falas de hoje ficam em ordem decrescente (F1427): P, A, P, a mais nova no alto", dias[0].falas.map(f => f[0]).join("") === "PAP" && /Matão/.test(dias[0].falas[2][1]) && /Taquaritinga é o pior/.test(dias[0].falas[0][1]));
  conf("a data não se repete a cada fala e a fala nova do dia, sem ser resposta, fica sem recuo", dias[0].falas.every(f => !f[2]) && await p.locator(".db-desp .an-dia").first().locator(".an-cab").count() === 1);
  conf("o bloco do To Do com (P): e (A): vira três falas", dias[1].falas.map(f => f[0]).join("") === "APA" && dias[1].falas[2][1] === "Ok." && !dias[1].falas[0][2] && dias[1].falas[1][2] && dias[1].falas[2][2]);
  const ant = p.locator(".db-desp [data-a=anteriores]");
  conf("Ver mais conta as anotações dos dias fora da vista", /Ver mais \(2\)/.test(await ant.innerText()));
  conf("a hora de cada fala fica à vista (F1427)", await p.locator(".db-desp .an-dia").first().locator(".an-hora").count() === 3 && /09:10/.test(await p.locator(".db-desp .an-dia").first().innerText()));
  conf("cada dia tem um Responder (o componente único revoga o F1003)", await p.locator(".db-desp .an-dia .an-lks [data-a=responder]").count() === 3);
  await p.locator(".db-desp").screenshot({ path: path.join(OUT, "conversa.png") });
  await ant.click(); await p.waitForTimeout(300);
  const todos = await ler();
  conf("Ver mais abre os dias seguintes no próprio cartão", todos.length === 5);
  conf("a inicial (ME) do To Do, de quem não está na equipe do CRM, também abre fala", todos[3].falas.map(f => f[0]).join() === "P,ME,P");
  await ctx.close();
  ({ p, ctx } = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true }, c1, k1));
  conf("no celular a página não rola de lado", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await ctx.close();

  console.log("=== F1119 · Andamentos do Escritório como conversa do dia ===");
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
