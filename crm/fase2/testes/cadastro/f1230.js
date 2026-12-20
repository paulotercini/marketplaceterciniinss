// F1230 · a tarefa que recebeu baixa (substituída ou concluída) não aparece aberta no cartão Prazos e tarefas nem na aba Lembretes,
// nem como linha do Microsoft To Do na data antiga; Abrir e Reagendar em cada linha; a ficha aberta busca de novo ao voltar à frente.
// Banco simulado e dados fictícios. Uso: node f1230.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1230";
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



const br = n => iso(n).split("-").reverse().join("/");
// 1 · a tarefa antiga recebeu baixa ao ser substituída; a data do To Do ainda é a antiga (a ponte não rodou)
const c1 = cli("Cliente Teste");
const k1 = base(c1, { origem_lista: "👪 Judicial", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "judicial", prazo: iso(2), todo_prazo: iso(2), todo_task_id: "TD-F1230A" });
T.casos.push(k1); T.atribuicoes.push({ caso_id: k1.id, colaborador_id: PAULO });
const aVelha = and(k1, -5, `Protocolar o memorial até ${br(2).slice(0,5)}.`);
const aNova = and(k1, -1, `Protocolar o memorial até ${br(9).slice(0,5)}.`);
const tVelha = { id: id("t"), andamento_id: aVelha.id, caso_id: k1.id, colaborador_id: PAULO, lembrar_em: iso(2), concluida_em: ts(0, "09:17"), natureza: "compromisso", titulo: null, pai_id: null, criado_em: ts(-5) };
const tNova = { id: id("t"), andamento_id: aNova.id, caso_id: k1.id, colaborador_id: PAULO, lembrar_em: iso(9), concluida_em: null, natureza: "compromisso", titulo: null, pai_id: null, criado_em: ts(-1) };
T.andamento_tarefas.push(tVelha, tNova);
// 2 · caso apenas com a data do Microsoft To Do
const c2 = cli("Cliente Teste Com To Do");
const k2 = base(c2, { origem_lista: "👪 Judicial", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "judicial", prazo: iso(4), todo_prazo: iso(4), todo_task_id: "TD-F1230B" });
T.casos.push(k2); T.atribuicoes.push({ caso_id: k2.id, colaborador_id: PAULO });
and(k2, -1, "Anotação sem tarefa no CRM.");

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
  const aba = async (p, n) => { await p.evaluate(n => { abaAtiva = n; repintarFicha(); }, n); await p.waitForTimeout(500); };
  // F1341 · a linha do cartão abre o painel da tarefa (protótipo aprovado); a data muda ali, pelo Outra
  const abre = async l => { await l.click(); await p.waitForSelector("#pcli"); await p.waitForTimeout(400); };
  const reagendar = async (p, l, d) => { await l.click(); await p.waitForSelector("#pcli"); await p.waitForTimeout(400);
    if(await p.locator("#pcli .pcl-tf-data").count()){ await p.locator("#pcli [data-pc=outra]").click(); await p.fill("#pcli .pcl-tf-data", d); }
    else await p.evaluate(d => pcliReagendar(document.getElementById("pcli"), d), d);
    await p.waitForTimeout(700); if(await p.locator("#pcli").count()) await p.evaluate(() => fecharPainelCli()); await p.waitForTimeout(200); };

  let { p, ctx } = await pagina(c1, k1);
  await p.waitForSelector(".tq:not([hidden]) .tq-it");
  let ls = p.locator(".tq .tq-it");
  conf("1 · a tarefa com baixa não aparece aberta, nem como linha do To Do na data antiga", await ls.count() === 1 && /^Tarefa/.test(await ls.locator(".tq-dia").getAttribute("title")) && (await ls.locator(".tq-dia").getAttribute("title")).includes(br(9).slice(0, 5))
    && !(await p.locator(".tq").innerText()).includes(br(2).slice(0, 5)));
  conf("1 · a concluída fica no rodapé, recolhida", /ver concluídas \(1\)/.test(await p.locator(".tq-rod").innerText()));
  conf("2 · a linha aberta abre a tarefa pelo clique, sem o círculo de concluir (F1355)", /tqAbrir/.test(await ls.getAttribute("onclick")) && await ls.locator(".tq-ok").count() === 0);
  await aba(p, 5);
  const pz = () => p.locator("#pz-cli .pzc-lista").innerText();
  conf("3 · a aba Lembretes mostra a tarefa aberta uma vez e nenhuma linha na data da tarefa com baixa", (await p.locator("#pz-cli .pzc-lin").count()) === 1 && (await p.locator(`#pz-cli .pzc-lin[data-data="${iso(9)}"]`).count()) === 1);
  conf("3 · a tarefa com baixa fica nos itens concluídos do rodapé", /1 item concluído/.test(await p.locator(".pz-rodape").innerText()));
  await aba(p, 2); await p.waitForSelector(".tq:not([hidden]) .tq-it");
  await reagendar(p, p.locator(`.tq-it[data-tq="${tNova.id}"]`), iso(12));
  conf("4 · Reagendar grava a data nova da tarefa e o cartão a mostra", tNova.lembrar_em === iso(12) && (await p.locator(".tq .tq-it").first().innerText()).includes(br(12).slice(0, 5)));
  await aba(p, 5);
  conf("4 · a aba Lembretes acompanha a data reagendada", (await p.locator(`#pz-cli .pzc-lin[data-data="${iso(12)}"]`).count()) === 1 && (await p.locator("#pz-cli .pzc-lin").count()) === 1);
  // a baixa dada fora desta tela (conector, colega): a ficha aberta busca de novo ao voltar à frente
  tNova.concluida_em = ts(0, "10:00"); k1.prazo = k1.todo_prazo = iso(20); k1.mudou_em = new Date().toISOString();
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await p.waitForTimeout(1500);
  conf("5 · ao voltar à frente, a ficha aberta mostra a baixa dada fora dela e a data nova do To Do", (await p.locator(`#pz-cli .pzc-lin[data-data="${iso(12)}"]`).count()) === 0
    && (await p.locator(`#pz-cli .pzc-lin[data-data="${iso(20)}"]`).count()) === 1 && /2 itens concluídos/.test(await p.locator(".pz-rodape").innerText()));
  await ctx.close();

  ({ p, ctx } = await pagina(c2, k2));
  await p.waitForSelector(".tq:not([hidden]) .tq-it");
  const lt = p.locator(".tq .tq-it");
  conf("6 · a linha do Microsoft To Do abre pelo clique", await lt.count() === 1 && /To Do/.test(await lt.innerText()) && /tqAbrir/.test(await lt.getAttribute("onclick")));
  await abre(lt);
  conf("6 · o clique mostra o painel com a data do To Do e o Reagendar", await p.locator("#pcli").isVisible() && (await p.locator("#pcli .pcl-venc").first().innerText()).includes(br(4))
    && /Prazo do Microsoft To Do/.test(await p.locator("#pcli .pcl-tipo").innerText()) && await p.locator("#pcli .pcl-dias:not(.pa-sec .pcl-dias)").count() === 1);
  await p.locator("#pcli .pcl-x").click(); await p.waitForTimeout(200);
  await reagendar(p, p.locator(".tq .tq-it").first(), iso(7));
  conf("7 · Reagendar na linha do To Do grava a data do caso (a ponte a leva ao To Do) e a linha a mostra na hora", k2.prazo === iso(7) && k2.todo_prazo === iso(4)
    && (await p.locator(".tq .tq-it").first().innerText()).includes(br(7).slice(0, 5)) && await p.locator(".tq .tq-it").count() === 1);
  await p.screenshot({ path: path.join(OUT, "cartao.png") });
  await ctx.close();

  console.log("=== F1230 · baixa refletida no cartão e na aba Lembretes; Abrir e Reagendar em cada linha ===");
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
