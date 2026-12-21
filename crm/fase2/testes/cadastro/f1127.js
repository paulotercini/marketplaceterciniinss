// F1126 e F1127 · o quadro Anotações do painel do cliente (aberto pela lista) nunca fica no esqueleto: com o banco fora do ar
// desiste em 15 s, mostra "Não carregou" e Tentar de novo; recusa imediata também; sem caso diz que não há anotação.
// Banco simulado e dados fictícios. Uso: node f1127.js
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
const nota = { id: id("e"), caso_id: kA.id, autor_id: PAULO, texto: "Anotação fictícia do escritório.", origem: "app", origem_id: null,
  criado_em: ts(-1), publico: false, excluir: false, importante: false, urgente: false, responde_a: null, todo_sync: false };
T.andamentos.push(nota);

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
    localStorage.setItem("crm_tema", "v10");
    localStorage.setItem("crm_painel_cli", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const erros = [];
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.waitForTimeout(900);
  const ult = () => p.evaluate(() => [...document.querySelectorAll("#pcli .pa-lista")].map(e => e.textContent.trim()).join(" | "));
  const esqueleto = () => p.evaluate(() => !!document.querySelector("#pcli .pa-lista .sk-caixa"));
  const abrir = async () => { await p.evaluate(() => { fecharPainelCli(); irPara("fase:inss"); }); await p.waitForTimeout(500);
    await p.click(`.cartao[data-cli="${cA.id}"]`); await p.waitForTimeout(300); };
  const ANOT = /\/rest\/v1\/andamentos\?select=[^&]*texto,criado_em,autor_id,origem[^&]*&.*limit=15/;   // F1382 · o select traz também id, caso_id e responde_a

  // 1 · banco que não responde: desiste em 15 s
  const presos = [];
  await ctx.route(ANOT, r => { presos.push(r); });
  await abrir();
  conf("enquanto espera, o esqueleto aparece", await esqueleto());
  await p.waitForTimeout(16000);
  conf("depois de 15 s sem resposta, sai do esqueleto e diz que não carregou", !(await esqueleto()) && /Não carregou/.test(await ult()), await ult());
  conf("oferece Tentar de novo", await p.evaluate(() => !!document.querySelector('#pcli .pa-lista [data-pc="ult"]')));
  await ctx.unroute(ANOT);
  await p.click('#pcli .pa-lista [data-pc="ult"]'); await p.waitForTimeout(800);
  conf("Tentar de novo traz as anotações", /Anotação fictícia do escritório/.test(await ult()), await ult());

  // 2 · banco que recusa na hora (522)
  await ctx.route(ANOT, r => r.fulfill({ status: 522, body: "" }));
  await abrir(); await p.waitForTimeout(800);
  conf("erro do banco também sai do esqueleto", !(await esqueleto()) && /Não carregou/.test(await ult()), await ult());
  await ctx.unroute(ANOT);

  // 3 · linha sem caso: não espera nada
  await p.evaluate(id => { fecharPainelCli(); D.casosDoCliente.delete(id); const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = id; document.body.appendChild(el); abrirPainelCli(el); }, cA.id);   // F1155 · tira os casos do cliente: com caso, o painel traz as anotações deles
  await p.waitForTimeout(400);
  conf("sem caso, o quadro diz que não há anotação", !(await esqueleto()) && /Sem anotação/.test(await ult()), await ult());

  // 4 · F1127 · versões do mesmo bloco do To Do (cada resposta do dia gravava linha nova): uma só, a mais completa
  const vers = await p.evaluate(([kid, pid]) => {
    const d = "2026-12-03T12:00:00-03:00", t = (id, texto, o) => ({ id, caso_id: kid, autor_id: pid, texto, origem: o || "todo", criado_em: d, excluir: false });
    const ns = [t("a1", "Digitalizar os documentos. (I): Feito."), t("a2", "Digitalizar os documentos. (I): Feito. (P): Ok, montar a inicial."),
      t("a3", "Digitalizar os documentos. (I): Feito. (P): Ok, montar a inicial."), t("b1", "ME): Trouxe o exame. (P): Ok."), t("b2", "Trouxe o exame. (P): Ok."),
      t("c1", "Anotação do app.", "app")];
    const fica = dbSemVersoes(ns).map(x => x.id).sort().join(",");
    const h = document.createElement("div"); h.innerHTML = dbDespacho(D.casoPorId.get(kid), ns);
    return { fica, falas: h.querySelectorAll(".an-txt").length, txt: [...h.querySelectorAll(".an-txt")].map(e => e.textContent) };
  }, [kA.id, PAULO]);
  conf("versões repetidas do bloco somem: ficam a mais completa, a sem 'ME):' e a do app", vers.fica === "a2,b2,c1", vers);
  conf("o cartão mostra 3 + 2 falas do To Do e 1 do app, sem repetir", vers.falas === 6 && new Set(vers.txt).size === 6, vers);

  presos.forEach(r => r.abort().catch(() => {}));
  conf("sem erro de página", !erros.length, erros);
  await nav.close(); s.close();
  console.log(`${ok.filter(x => x[1]).length}/${ok.length} passaram`);
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
