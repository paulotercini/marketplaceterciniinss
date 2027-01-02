// F1621 · o comentário do Claude tem a autoria e o avatar do Claude, como o de qualquer colaborador; a conferência de rotina recolhe
// Dados fictícios. Uso: node f1621.js   (FOTOS=pasta grava as imagens)
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co", PAULO = FIX.colaboradores[0].id;
const AMANDA = "33333333-3333-3333-3333-333333333333", RECEP = "44444444-4444-4444-4444-444444444444", ROBO = "55555555-5555-5555-5555-555555555555", AUTH_R = "dddddddd-dddd-dddd-dddd-dddddddddddd";
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10), ts = (n, h = "12:00") => {
  if(n) return `${iso(n)}T${h}:00-03:00`;
  // hoje: a hora é proporcional ao dia já decorrido, para a nota nunca ficar depois do que o teste grava agora
  const m0 = Date.parse(`${iso(0)}T00:00:00-03:00`), [hh, mm] = h.split(":").map(Number);
  return new Date(m0 + (Date.now() - m0) * (hh * 60 + mm) / 1440).toISOString();
};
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

const c1 = cli("Cliente Teste"), k1 = caso(c1, { prazo: iso(0), todo_task_id: "T1" });
T.atribuicoes.push({ caso_id: k1.id, colaborador_id: PAULO });
const PEDIDO = "@Paulo (Claude): requeira hoje a prorrogação; o benefício cessa amanhã.";
and(k1, 0, PEDIDO, { autor_id: ROBO, h: "10:00" });
and(k1, -1, "Laudo juntado ao processo.", { autor_id: AMANDA });
and(k1, -2, "Conferido o portal: sem novidade", { autor_id: ROBO });
and(k1, -2, "✎ Caso atualizado: fase", { autor_id: ROBO, h: "13:00" });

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
  const ficha = async (p, c, k) => { await p.evaluate(async ([cid, kid]) => { await abrirFicha(cid); if(kid){ casoSel = kid; abaAtiva = 2; repintarFicha(); } }, [c.id, k && k.id]); if(!await p.locator(".anots:visible").first().waitFor().then(() => 1, () => 0)) console.log("anotações fora da vista:", (await p.locator(".mt:visible").allInnerTexts()).join("|"), await p.evaluate(() => abaAtiva)); await p.waitForTimeout(400); };
  const painel = async (p, c) => { await p.evaluate(cid => { fecharFicha(false); const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = cid; document.body.appendChild(el); abrirPainelCli(el); }, c.id); await p.waitForSelector("#pcli .anots"); await p.waitForTimeout(900); };
  const foto = async (l, n) => { if(FOTOS) await l.screenshot({ path: path.join(FOTOS, n + ".png") }); };
  const tx = async l => (await l.innerText()).replace(/\s+/g, " ").trim();
  const cor = (p, t) => p.locator(`.anots .an-tq[data-t="${t.id}"]:visible`).first();

  for(const [nome, vp, cel, escuro] of [["computador", { width: 1440, height: 1000 }, false, false], ["celular", { width: 390, height: 844 }, true, false], ["celular escuro", { width: 390, height: 844 }, true, true]]){
    const p = await abrir(vp, cel); if(escuro) await p.evaluate(() => document.querySelector('[data-conta="modo"]').click());
    await ficha(p, c1, k1); await p.waitForTimeout(500);
    const an = p.locator(".anots:visible").first(), fala = an.locator(".an-fl", { hasText: "requeira hoje" }).first();
    conf(nome + " · o comentário do Claude aparece inteiro, sem recolher", await fala.locator(".an-txt").isVisible());
    conf(nome + " · avatar C, com o nome Claude e a cor dele", await fala.locator(".an-avf").first().evaluate(e => e.textContent === "C" && /^Claude/.test(e.title) && getComputedStyle(e).backgroundColor === "rgb(217, 119, 87)"));
    conf(nome + " · a tarefa do To Do não fica presa ao comentário do Claude", await an.locator(".an-nota", { hasText: "requeira hoje" }).first().locator(".an-tq").count() === 0 && await an.locator(".an-nota", { hasText: "Laudo juntado" }).first().locator(".an-tq").count() === 1);
    const mais = an.locator("[data-a=anteriores]"); if(await mais.count()) await mais.click();
    conf(nome + " · a conferência de rotina continua recolhida", /2 registros automáticos/.test(await tx(an)));
    await foto(an, "f1621-" + nome.replace(" ", "-")); await p.context().close();
  }
  conf("sem erro de página", !erros.length); if(erros.length) console.log(erros.slice(0, 5));
  await nav.close(); s.close(); console.log(`${ok.filter(Boolean).length}/${ok.length} passaram`); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
