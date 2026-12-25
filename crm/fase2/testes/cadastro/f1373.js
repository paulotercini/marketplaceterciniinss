// F1373 · checagem de usabilidade (Paulo, 19.12.2026): + Honorários com cifrão no menu recolhido, flutuantes sem emoji e com nome,
// ⋯ na ficha do celular, área de toque de 44 px, escolhas das Configurações no desenho dos campos. Banco simulado e dados fictícios.
// Uso: node f1373.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1373";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222", MEISSA = "33333333-3333-3333-3333-333333333333";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" },
    { id: MEISSA, auth_id: "cccccccc-cccc-cccc-cccc-cccccccccccc", nome: "Meissa Fictícia", inicial: "ME", cor: "#2b7a4b", papel: "colaborador", ativo: true, cargo: "recepcao" }],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = (n, h = "12:00") => `${iso(n)}T${h}:00-03:00`;
let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const cli = (nome, campos = {}) => { const c = { id: id("c"), nome, cpf: null, telefone: null, campos, telefones: [], criado_em: ts(-400) }; T.clientes.push(c); return c; };
const caso = (c, o) => { const k = { id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {},
  marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS",
  criado_em: ts(-300), ...o }; T.casos.push(k); T.atribuicoes.push({ caso_id: k.id, colaborador_id: PAULO }); return k; };
const and = (k, n, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o }; T.andamentos.push(a); return a; };




// o último dia útil antes de hoje, como o CRM conta
const dUtil = (() => { let n = -1; for (;;) { const d = new Date(iso(n) + "T12:00:00"); if (d.getDay() % 6) return n; n--; } })();
const cA = cli("Luciana Aparecida Fictícia Mendes de Oliveira"); cA.telefone="16900000001"; cA.cpf = "52998224725";
cA.campos = { notas_todo: [{ tipo: "cnpj", texto: "12.345.678/0001-90" }, { tipo: "aposentadoria", texto: "Possível aposentadoria especial em 22/10/2027" }] };
const kA = caso(cA, { beneficio: "Aux. Incapacidade Temporária", especie: "B31", fase: "inss", importante: true, urgente: true, prazo: iso(10),
  ronda: { despacho: { em: ts(dUtil, "15:00"), por: PAULO, prazo: iso(10) } } });
and(kA, dUtil, "Cliente avisado. Verificar em 10 dias.");
const cB = cli("Bruna Fictícia Urgente");
const kB = caso(cB, { beneficio: "Apos. por Idade", especie: "B41", fase: "inss", urgente: true });
and(kB, dUtil, "Pedido de documento enviado.");
const cC = cli("Carla Fictícia Estrela");
caso(cC, { beneficio: "Pensão por Morte", especie: "B21", fase: "inss", importante: true });
caso(cli("Roseli Maria Fictícia Carvalho Sampaio"), { beneficio: "Aux. Incapacidade", especie: "B46", fase: "inss", prazo: iso(-90) });


cA.campos.atendimento = [{ em: ts(-6), quem: "Paulo", texto: `Benefício negado; ciência pelo AR em ${iso(-6).split("-").reverse().join("/")}. Quer recorrer.` }];

// mais dados fictícios para as listas terem linhas
for (let i = 0; i < 8; i++) { const c = cli("Cliente Teste " + (i + 1)); c.telefone = "55000000000" + (10 + i); const k = caso(c, { beneficio: "Apos. por Idade", especie: "B41", fase: ["inss","crps","judicial"][i%3], prazo: iso(i - 3) }); and(k, -i, "Anotação de teste " + i); }
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
(async () => {
  const s = http.createServer((q, r) => { try { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]); const b = fs.readFileSync(a); r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(b); } catch { if (!r.headersSent) r.writeHead(404); r.end(); } }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const erros = [];
  const pagina = async (opc) => {
    const ctx = await nav.newContext(opc);
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    const p = await ctx.newPage(); p.on("dialog", d => d.accept()); p.on("pageerror", e => erros.push(e.message));
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
    await p.waitForSelector("#app.logado", { timeout: 15000 });
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await p.waitForTimeout(600); return p;
  };
  const ficha = p => p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [cA.id, kA.id]);
  const emo = /\p{Extended_Pictographic}/u;

  // 1 · computador
  const p = await pagina({ viewport: { width: 1440, height: 900 } });
  const fabs = await p.evaluate(e => ({ r: document.getElementById("fab-rapida"), s: document.getElementById("fab-sug") }) && {
    rapNome: document.getElementById("fab-rapida").getAttribute("aria-label"), rapSvg: !!document.querySelector("#fab-rapida svg"),
    emoji: [document.getElementById("fab-rapida"), document.getElementById("fab-sug")].some(b => /\p{Extended_Pictographic}|✎/u.test(b.textContent)),
    sugTxt: document.querySelector("#fab-sug .fab-sug-t").textContent.trim() });
  conf("o flutuante da anotação rápida tem nome e ícone de traço, sem emoji", fabs.rapNome === "Anotação rápida" && fabs.rapSvg && !fabs.emoji);
  conf("Sugestões mantém o rótulo à vista", fabs.sugTxt === "Sugestões");
  await ficha(p); await p.waitForTimeout(800);
  const hon = await p.evaluate(() => { const b = document.getElementById("btn-v10-hon"), i = b.querySelector(".so-mini"); return { mini: document.getElementById("app").classList.contains("mini-lateral"), ic: i && i.getBoundingClientRect().width > 0, nome: b.getAttribute("aria-label") }; });
  conf("com o menu recolhido, o + Honorários mostra o cifrão e tem nome", hon.mini && hon.ic && hon.nome === "Lançar honorários");
  await p.screenshot({ path: OUT + "/pc-ficha.png" });
  await p.evaluate(() => { document.getElementById("app").classList.remove("mini-lateral"); });
  conf("com o menu aberto, o cifrão some e fica o texto", await p.evaluate(() => getComputedStyle(document.querySelector("#btn-v10-hon .so-mini")).display === "none"));
  await p.evaluate(() => { const e = [...document.querySelectorAll(".sidebar .lista-item[data-v]")].find(x => /Configura/.test(x.innerText)); e && e.click(); });
  await p.waitForTimeout(1200);
  const sel = await p.evaluate(() => { const s = document.querySelector(".cfg-cx select"), i = document.querySelector(".cfg-cx input"); return s && i ? { h: s.offsetHeight, r: getComputedStyle(s).borderRadius, ri: getComputedStyle(i).borderRadius } : null; });
  conf(`a escolha das Configurações tem 32 px (F1473) e o canto dos campos (${JSON.stringify(sel)})`, sel && sel.h === 32 && sel.r === sel.ri);
  await p.close();

  // 2 · celular
  const m = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ficha(m); await m.waitForTimeout(900);
  const cel = await m.evaluate(() => { const v = id => { const e = document.getElementById(id); return !!(e && e.getClientRects().length && getComputedStyle(e).display !== "none"); };
    return { juntos: v("fab-juntos"), sug: v("fab-sug"), rap: v("fab-rapida") }; });
  conf(`na ficha do celular os flutuantes se recolhem no ⋯ (${JSON.stringify(cel)})`, cel.juntos && !cel.sug && !cel.rap);
  await m.screenshot({ path: OUT + "/cel-ficha.png" });
  await m.click("#fab-juntos"); await m.waitForTimeout(300);
  conf("o ⋯ abre Sugestões", await m.evaluate(() => getComputedStyle(document.getElementById("fab-sug")).display !== "none"));
  await m.screenshot({ path: OUT + "/cel-ficha-aberto.png" });
  await m.click("#fab-juntos"); await m.waitForTimeout(200);
  const alvo = await m.evaluate(() => { const b = document.createElement("button"); b.className = "ajuda-bt"; b.textContent = "?"; document.querySelector(".det-topo .cli-nml").append(b);   // F1423 · a seta do nome saiu: o "?" entra na página para medir a regra
    const r = b.getBoundingClientRect(), y = r.top + r.height / 2, fora = document.elementFromPoint(r.right + 8, y);
    return { cls: b.className, w: Math.round(r.width), pega: !!fora && (fora === b || b.contains(fora)) }; });
  conf(`o botão pequeno aceita o toque 8 px fora do desenho (${JSON.stringify(alvo)})`, alvo && alvo.pega);
  await m.evaluate(() => { document.getElementById("app").classList.remove("detalhe-aberto"); });
  await m.waitForTimeout(200);
  conf("fora da ficha, o ⋯ não aparece", await m.evaluate(() => getComputedStyle(document.getElementById("fab-juntos")).display === "none"));
  conf("Menções vazia sem emoji", !fs.readFileSync(path.join(__dirname, "app.html"), "utf8").includes("nada pendente para você. 🎉"));

  conf("sem erro de página", !erros.length); if (erros.length) console.log(erros);
  console.log(`${ok.filter(x => x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
