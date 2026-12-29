// F1533 · a carta e o laudo do NB do caso corrigem a data que ficou do benefício anterior, com Desfazer; o painel do WhatsApp conta os
// casos como a ficha (Pagamentos = Honorários), e a DCB do mesmo NB não se repete. Dados fictícios. Uso: node f1533.js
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
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10), br = d => d.split("-").reverse().join("/");
const C = "c0000000-0000-0000-0000-000000001533", id = n => `b0000000-0000-0000-0000-00000000153${n}`;
const DER = iso(-90), VELHA = iso(-480), DCB = iso(90), DCB0 = iso(-5);
const caso = o => ({ cliente_id: C, titulo: "Cliente Teste", especie: "B31", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {},
  dcb_prorrogacao_pedida: false, criado_em: "2025-01-01T12:00:00Z", ...o });
T.clientes.push({ id: C, nome: "Cliente Teste Datas", cpf: null, telefone: "5500000000033", sexo: "F", campos: {}, criado_em: "2025-01-01T12:00:00Z" });
T.casos.push(caso({ id: id(1), fase: "pagamento", nb: "111.111.111-1", der: DER, dib: DER, dcb: DCB }),
  caso({ id: id(2), fase: "inss", nb: "111.111.111-1", der: VELHA, dib: VELHA, dcb: DCB0, dcb_prorrogacao_pedida: true }),
  caso({ id: id(3), fase: "inss", nb: "222.222.222-2", der: iso(-1), dib: null }),                     // novo pedido: a DER posterior à da carta fica
  caso({ id: id(4), fase: "judicial", nb: "333.333.333-3", der: VELHA }));                              // na ação, a DER discutida pode ser a antiga
const doc = (n, nome) => ({ id: `a0000000-0000-0000-0000-00000000153${n}`, cliente_id: C, caso_id: null, origem: "dossie", nome, caminho: `dossie/1/${n}.pdf`, texto: null, paginas: 1 });
T.anexos.push(doc(1, `Cartas de concessao · ${DER} Carta B31 NB 1111111111 DER ${DER} DIB ${DER}.pdf`), doc(2, `Laudos · ${iso(-7)} Laudo B31 NB 1111111111 INCAPAZ DCB ${DCB} M51 (2 pericias).pdf`),
  doc(3, `Laudos · ${iso(-2)} Laudo B31 NB 1111111111 CAPAZ M51.pdf`),
  doc(4, `Cartas de concessao · x Carta B31 NB 2222222222 DER ${VELHA} DIB ${VELHA}.pdf`), doc(5, `Cartas de concessao · x Carta B31 NB 3333333333 DER ${DER} DIB ${DER}.pdf`));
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
  const k = n => T.casos.find(x => x.id === id(n));
  await p.evaluate(i => abrirFicha(i), C);
  await p.waitForFunction(([i, d]) => D.casoPorId.get(i).der === d, [id(2), DER], { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(400);
  conf("a carta do NB do caso corrige a DER e a DIB do benefício anterior", k(2).der === DER && k(2).dib === DER);
  conf("a perícia que reconheceu a incapacidade corrige a DCB e reabre a prorrogação", k(2).dcb === DCB && k(2).dcb_prorrogacao_pedida === false && /perícia do INSS/.test(k(2).ronda.fontes.dcb.fonte));
  conf("a fonte e o valor anterior ficam gravados", k(2).ronda.fontes.der.fonte === "carta de concessão" && k(2).ronda.fontes.der.antes === VELHA);
  conf("a DER de pedido posterior não muda: vira sugestão", k(3).der === iso(-1) && k(3).ronda.sugere.der.v === VELHA);
  conf("no caso judicial a DER não muda: vira sugestão", k(4).der === VELHA && k(4).ronda.sugere.der.v === DER);
  const txt = (await p.textContent("#aviso")).replace(/\s+/g, " ");
  conf("o aviso diz o que mudou e de onde veio", txt.includes(`DER corrigida de ${br(VELHA)} para ${br(DER)}, pela carta de concessão`));
  const pz = await p.evaluate(i => prazosDoCliente(i).lista.filter(x => x.prorrogDe || x.dcbDe).map(x => [x.casoId, x.prorrogDe ? "p" : "d"].join()), C);
  conf(`a DCB e a prorrogação aparecem uma vez, no caso em andamento (${pz.length})`, pz.length === 2 && pz.every(x => x.startsWith(id(2))));
  const z = await p.evaluate(i => { const ks = zpCasos(i); return ks.map(k => zpRotCaso(k, ks)); }, C);
  conf(`o painel do WhatsApp numera os processos e chama Pagamentos de Honorários (${z.join(", ")})`, z.join() === "Caso 1,Caso 2,Caso 3,Honorários");
  await p.evaluate(() => [...document.querySelectorAll("button")].filter(b => /^Desfazer/.test(b.textContent.trim()) && b.getClientRects().length).pop().click());
  await p.waitForTimeout(600);
  conf("Desfazer volta as três datas", k(2).der === VELHA && k(2).dib === VELHA && k(2).dcb === DCB0);
  await p.evaluate(i => adotarQuadro(i), C);
  conf("desfeita, a correção não se repete ao abrir de novo", k(2).der === VELHA && k(2).dcb === DCB0);
  conf("sem erro na página", !erros.length);
  await nav.close(); s.close();
  console.log(`${ok}/${tot}`); process.exit(ok === tot ? 0 : 1);
})();
