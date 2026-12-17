// F1246 · + Honorários: lançamento no balcão, estrela Importante, tarefa a quem recebeu, conferência cruzada, Paulo por último, Recusar.
// Banco simulado e dados fictícios. Uso: node f1246.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1246";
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
  conf("1 · o botão + Honorários está no topo, ao lado de + Cliente", await p.locator("#btn-v10-hon").isVisible());
  await p.click("#btn-v10-hon"); await p.waitForSelector("#mh-cli");
  await p.fill("#mh-cli", "cliente tes"); await p.waitForTimeout(200);
  conf("2 · a busca sem acento sugere o cliente e oferece quem não é cliente", await p.locator("#mh-sug .mh-op").count() === 2 && /Não é cliente/.test(await p.locator("#mh-sug").innerText()));
  await p.click("#mh-sug .mh-op >> nth=0"); await p.waitForTimeout(200);
  conf("2 · o caso traz a parcela aberta e o valor vem preenchido", (await p.inputValue("#mh-valor")) === "500");
  await p.check('input[name=mh-forma][value="Dinheiro"]'); await p.check(`input[name=mh-rec][value="${MARCOS}"]`);
  await p.screenshot({ path: `${OUT}/1-lancar.png` });
  await p.click("#modal button.adr-primario"); await p.waitForTimeout(800);
  const tfs = () => T.andamento_tarefas.filter(t => !t.concluida_em);
  conf("3 · a parcela guarda quem recebeu e a forma", parc.recebido_por === MARCOS && parc.forma === "Dinheiro" && parc.status === "aberto");
  conf("4 · o caso ganha a estrela Importante", T.casos[0].importante === true);
  conf("5 · Marcos ganha a tarefa de hoje", tfs().length === 1 && tfs()[0].colaborador_id === MARCOS);
  const como = q => p.evaluate(q => { eu = D.colPorId.get(q); }, q);
  await como(MARCOS);
  await p.evaluate(id => { receberPgto(id); }, parc.id); await p.waitForSelector("#rc-valor");
  await p.evaluate(id => confirmarRecebido(id), parc.id); await p.waitForTimeout(1200);
  conf("6 · Marcos conclui: a tarefa dele baixa e a Amanda confere", parc.status === "recebido" && tfs().length === 1 && tfs()[0].colaborador_id === AMANDA);
  await como(AMANDA); await p.evaluate(() => { abaAtiva = 4; repintarFicha(); }); await p.waitForTimeout(500);
  conf("7 · Amanda vê conferi e Recusar; os valores ficam em Ver valores", await p.locator(`[data-confere="${parc.id}"]`).count() === 1
    && await p.locator("button", { hasText: "Recusar" }).count() === 1 && await p.locator("details.hon-valores summary").count() === 1);
  await p.screenshot({ path: `${OUT}/2-aba.png`, fullPage: true });
  await p.click(`[data-confere="${parc.id}"]`); await p.waitForTimeout(1200);
  conf("8 · Amanda confere: a tarefa vai ao Paulo", tfs().length === 1 && tfs()[0].colaborador_id === PAULO);
  // recusa: segundo pagamento avulso, Amanda recebe, Marcos recusa
  await como(PAULO);
  await p.click("#btn-v10-hon"); await p.fill("#mh-cli", "Cliente Teste"); await p.click("#mh-sug .mh-op >> nth=0");
  await p.selectOption("#mh-caso", `c:${k1.id}`); await p.fill("#mh-valor", "300"); await p.check('input[name=mh-forma][value="Dinheiro"]'); await p.check(`input[name=mh-rec][value="${AMANDA}"]`);
  await p.click("#modal button.adr-primario"); await p.waitForTimeout(800);
  const av = T.pagamentos.find(x => x.descricao === "Pagamento no escritório");
  conf("9 · Outro valor cria lançamento avulso no caso", av && +av.valor === 300 && av.recebido_por === AMANDA);
  await como(AMANDA); await p.evaluate(id => { receberPgto(id); }, av.id); await p.waitForSelector("#rc-valor");
  await p.evaluate(id => confirmarRecebido(id), av.id); await p.waitForTimeout(1200);
  conf("10 · Amanda recebe: quem confere é o Marcos", tfs().some(t => t.colaborador_id === MARCOS));
  await como(MARCOS); await p.evaluate(id => recusarPgto(id), av.id); await p.fill("#rp-motivo", "Faltam R$ 50,00");
  await p.evaluate(id => confirmarRecusaPgto(id), av.id); await p.waitForTimeout(1200);
  conf("11 · Recusar volta o pagamento a aberto e a tarefa à Amanda, sem ir ao Paulo",
    av.status === "aberto" && !tfs().some(t => t.colaborador_id === MARCOS) && tfs().some(t => t.colaborador_id === AMANDA));
  // F1349 · Pix não pede repasse: a tarefa vai direto ao Paulo e ele fecha sem conferência cruzada
  await como(PAULO); await p.click("#btn-v10-hon"); await p.fill("#mh-cli", "Cliente Teste"); await p.click("#mh-sug .mh-op >> nth=0");
  await p.selectOption("#mh-caso", `c:${k1.id}`); await p.fill("#mh-valor", "150");
  conf("18 · com Pix a escolha do repasse fica oculta", await p.locator("#mh-rec-campo").isHidden() && await p.locator("#mh-direto").isVisible());
  await p.check('input[name=mh-forma][value="Dinheiro"]');
  conf("18 · com Dinheiro aparece Repassar o dinheiro a", await p.locator("#mh-rec-campo").isVisible() && /Repassar o dinheiro a/.test(await p.locator("#mh-rec-campo").innerText()));
  await p.check('input[name=mh-forma][value="Pix"]'); await p.click("#modal button.adr-primario"); await p.waitForTimeout(800);
  const px = T.pagamentos.find(x => +x.valor === 150);
  conf("19 · Pix grava o Paulo e a tarefa vai a ele", px && px.recebido_por === PAULO && tfs().some(t => t.colaborador_id === PAULO));
  conf("19 · Pix não passa pela conferência cruzada", await p.evaluate(([q, r]) => proximoElo(q, r).alvos.length === 0, [PAULO, { recebido_por: PAULO, forma: "Pix", conferencias: [] }]));
  // quem não é cliente: cadastro mínimo, pagamento sem caso e tarefa particular a quem recebeu
  await como(PAULO); await p.click("#btn-v10-hon"); await p.fill("#mh-cli", "Pagador Avulso"); await p.click("#mh-sug .mh-novo");
  await p.fill("#mh-valor", "200"); await p.check('input[name=mh-forma][value="Dinheiro"]'); await p.check(`input[name=mh-rec][value="${MARCOS}"]`); await p.click("#modal button.adr-primario"); await p.waitForTimeout(800);
  const nc = T.clientes.find(c => c.nome === "Pagador Avulso"), pa = nc && T.pagamentos.find(x => x.cliente_id === nc.id);
  conf("16 · quem não é cliente ganha cadastro mínimo, pagamento sem caso e tarefa ao Marcos", pa && !pa.caso_id && T.tarefas.some(t => t.cliente_id === nc.id && t.particular_de === MARCOS && !t.concluida));
  await como(MARCOS); await p.evaluate(id => { receberPgto(id); }, pa.id); await p.waitForSelector("#rc-valor"); await p.evaluate(id => confirmarRecebido(id), pa.id); await p.waitForTimeout(1000);
  conf("17 · sem caso, Marcos conclui e a Amanda recebe a conferência", T.tarefas.some(t => t.cliente_id === nc.id && t.particular_de === AMANDA && !t.concluida) && !T.tarefas.some(t => t.particular_de === MARCOS && !t.concluida));
  await como(RECEP); await p.evaluate(() => { abaAtiva = 4; repintarFicha(); }); await p.waitForTimeout(500);
  conf("14 · a recepção lança, mas não vê Concluir, recebido nem conferi", await p.locator("[data-recebe],[data-confere]").count() === 0 && await p.locator("#btn-v10-hon").isVisible());
  await p.evaluate(() => renderRecebimentos()); await p.waitForTimeout(300);
  conf("15 · os totais e a inadimplência do escritório não aparecem para a recepção", await p.locator(".rc-tot").count() === 0);
  await como(PAULO); await p.evaluate(() => renderRecebimentos()); await p.waitForTimeout(300);
  conf("15 · o Paulo vê os totais", await p.locator(".rc-tot").count() === 1);
  await ctx.close();
  const c2 = await nav.newContext({ viewport: { width: 390, height: 844 } });
  await c2.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await instalarBanco(c2, { SUPA, SESSAO, banco }); await c2.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
  const m = await c2.newPage(); m.on("pageerror", e => erros.push(e.message));
  await m.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await m.waitForSelector("#app.logado", { timeout: 15000 }); await m.waitForTimeout(800);
  await m.evaluate(() => abrirMaisHonorarios()); await m.waitForTimeout(300);
  conf("12 · no celular a tela de lançamento abre e cabe na largura", await m.locator("#mh-cli").isVisible() && await m.evaluate(() => document.documentElement.scrollWidth <= 400));
  await m.screenshot({ path: `${OUT}/3-celular.png` });
  conf("13 · nenhum erro de script", !erros.length); if(erros.length) console.log(erros);
  await nav.close(); s.close();
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
