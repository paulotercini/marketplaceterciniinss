// F1400 · vincular a novidade: cada caso vago mostra o que o identifica e o mais provável recebe o selo.
// Dados fictícios. Uso: node f1397.js   (FOTOS=pasta grava as imagens; VP=pc ou VP=cel roda só um dos tamanhos)
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co", PAULO = FIX.colaboradores[0].id;
const AMANDA = "33333333-3333-3333-3333-333333333333", RECEP = "44444444-4444-4444-4444-444444444444", ROBO = "55555555-5555-5555-5555-555555555555", AUTH_R = "dddddddd-dddd-dddd-dddd-dddddddddddd";
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10), ts = (n, h = "12:00") => `${iso(n)}T${h}:00-03:00`;
const br = n => iso(n).split("-").reverse().join("/"), dm = n => br(n).slice(0, iso(n).slice(0, 4) === iso(0).slice(0, 4) ? 5 : 10);
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "meudia_horario",
  "historico_edicoes", "qualidade_planos", "clientes", "casos", "atribuicoes"]) dados[t] = [];
const col = (id, auth_id, nome, inicial, cor, cargo, papel = "colaborador") => ({ id, auth_id, nome, inicial, cor, papel, ativo: true, cargo });
Object.assign(dados, { colaboradores: [...FIX.colaboradores, col(AMANDA, "cccccccc-cccc-cccc-cccc-cccccccccccc", "Amanda Fictícia", "A", "#f2c811", "advogado"),
  col(RECEP, AUTH_R, "Ingrid Fictícia", "I", "#8a4b9e", "recepcao"), col(ROBO, null, "Claude", "C", "#d97757", null, "assistente_ia")],
  documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento,
  config_app: [...(FIX.config_app || []), { chave: "crm_transicao", valor: JSON.stringify({ ligada: true, onda: 6, v: 2, niveis: { [PAULO]: 4, [AMANDA]: 4, [RECEP]: 3 } }) }] });
const banco = new Banco(dados), T = banco.t; let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const cli = (nome, o = {}) => { const c = { id: id("c"), nome, cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400), ...o }; T.clientes.push(c); return c; };
const caso = (c, o) => { const k = { id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {},
  prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS", beneficio: "Aposentadoria por idade", especie: "B41",
  fase: "inss", criado_em: ts(-300), ...o }; T.casos.push(k); return k; };
const and = (k, n, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n, o.h || "12:00"),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o }; delete a.h; T.andamentos.push(a); return a; };
const tarefa = (a, quem, d, o = {}) => { const t = { id: id("f"), andamento_id: a.id, caso_id: a.caso_id, colaborador_id: quem, atribuido_por: PAULO, lembrar_em: d, natureza: "compromisso", papel: "faz",
  concluida_em: null, titulo: null, importante: false, criado_em: a.criado_em, ...o }; T.andamento_tarefas.push(t); return t; };

const ok = [], conf = (nome, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
const FOTOS = process.env.FOTOS;
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [];
  const abrir = async (vp, cel, auth) => {
    const ctx = await nav.newContext({ viewport: vp, isMobile: !!cel, hasTouch: !!cel, deviceScaleFactor: FOTOS ? 2 : 1 }), SS = auth ? { ...SESSAO, user: { id: auth, email: "colaborador@exemplo.invalido" } } : SESSAO;
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss));
      for(const [c, v] of [["crm_tema", "v10"], ["crm_painel_cli", "1"], ["crm_dash_caso", "1"]]) localStorage.setItem(c, v); }, [SUPA, SS]);
    await instalarBanco(ctx, { SUPA, SESSAO: SS, banco });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    ctx.setDefaultTimeout(8000); const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await p.waitForSelector("#app.logado", { timeout: 20000 });
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    return p; };

let c1, kI, kJ, kG1, kG2, cSem;
const monta = () => { for(const t of ["clientes", "casos"]) T[t].length = 0;
  c1 = cli("Cliente Teste"); kI = caso(c1, { fase: "inss", der: iso(-200), protocolos: ["123456789"] });
  kJ = caso(c1, { fase: "judicial", criado_em: ts(-10) });
  const c2 = cli("Cliente Gemea Teste"); kG1 = caso(c2, {}); kG2 = caso(c2, {}); cSem = cli("Cliente Sem Caso Teste"); };
  for(const [nome, vp, cel] of [["pc", { width: 1440, height: 1100 }, false], ["cel", { width: 390, height: 844 }, true]].filter(x => !process.env.VP || x[0] === process.env.VP)){
    monta(); const p = await abrir(vp, cel);
    const lista = async (partes, busca) => p.evaluate(([pa, b]) => { planoPjeAtual = { coleta_id: null, semCaso: [{ numero: "5000001-11.2026.4.03.6100", partes: pa, sistema: "pje" }] };
      escolherCasoPje("5000001-11.2026.4.03.6100"); const i = document.getElementById("esc-pje-busca"); i.value = b; filtrarEscolhaPje("5000001-11.2026.4.03.6100");
      return [...document.querySelectorAll("#esc-pje-lista .vinc-linha")].map(e => ({ t: e.innerText, sug: e.classList.contains("vinc-sug"), ver: !!e.querySelector("button[title^=abrir]") })); }, [partes, busca]);
    let L = await lista("CLIENTE TESTE X INSTITUTO NACIONAL DO SEGURO SOCIAL", "Cliente Teste");
    const linhas = L.filter(x => /INSS|Judicial/.test(x.t)).slice(0, 2);
    conf(`${nome}: cada caso mostra a fase e o que o identifica (${JSON.stringify(linhas.map(x => x.t.replace(/\n/g, " / ")))})`, linhas.length === 2 && linhas.some(x => /protocolo 123456789/.test(x.t) && /DER/.test(x.t)) && linhas.every(x => /criado em/.test(x.t) && x.ver));
    conf(`${nome}: ação comum: o caso Judicial sem número é o mais provável`, L.find(x => x.sug && /Judicial/.test(x.t)) && L.filter(x => x.sug).length === 1);
    L = await lista("CLIENTE TESTE X .Gerente da AGÊNCIA DA PREVIDÊNCIA SOCIAL CEAB", "Cliente Teste");
    conf(`${nome}: mandado de segurança contra a agência: o caso no INSS é o mais provável`, L.find(x => x.sug && /protocolo/.test(x.t)) && L.filter(x => x.sug).length === 1);
    if(FOTOS) { await lista("CLIENTE TESTE X .Gerente da AGÊNCIA CEAB", "Cliente Teste"); await p.locator("#esc-pje-lista").locator("xpath=..").screenshot({ path: path.join(FOTOS, `${nome}-ms.png`) }); }
    L = await lista("x", "Cliente Gemea");
    conf(`${nome}: dois casos iguais na mesma fase ficam sem selo`, L.length === 2 && !L.some(x => x.sug));
    if(FOTOS) await p.locator("#esc-pje-lista").locator("xpath=..").screenshot({ path: path.join(FOTOS, `${nome}-vincular.png`) }).catch(()=>{});
    // F1432 · o nome do cliente sem caso ativo vincula: cria o caso Judicial com o número, após a confirmação
    await lista("x", "Cliente Sem Caso");
    await p.evaluate(() => { window.__confirmarProprio = true; });
    await p.locator("#esc-pje-lista button.vinc-cli").first().click(); await p.waitForTimeout(300);
    const dlg = await p.locator("dialog.confirmar").innerText().catch(() => "");
    await p.locator("dialog.confirmar button", { hasText: "Criar" }).click().catch(() => {}); await p.waitForTimeout(800);
    await p.evaluate(() => { window.__confirmarProprio = false; });
    conf(`${nome}: clicar no nome do cliente sem caso pede confirmação e cria o caso Judicial com o processo`, /Criar um caso Judicial novo para Cliente Sem Caso Teste/.test(dlg) && T.casos.some(k => k.cliente_id === cSem.id && k.processo === "5000001-11.2026.4.03.6100" && k.fase === "judicial"));
    await p.context().close();
  }
  await nav.close(); s.close();
  console.log(erros.length ? "ERROS: " + erros.join(" | ") : "sem erro de página");
  process.exit(ok.every(Boolean) && !erros.length ? 0 : 1);
})();
