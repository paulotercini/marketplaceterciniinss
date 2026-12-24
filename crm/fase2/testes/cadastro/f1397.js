// F1397 · a estrela ao lado do Anotar: marca a anotação, acende a do cliente, a dica diz qual é, o clique lista e retira.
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

let c1, k1, k2, c2, antiga;
const monta = () => { for(const t of ["clientes", "casos", "andamentos", "andamento_tarefas", "atribuicoes"]) T[t].length = 0;
  c1 = cli("Cliente Teste"); k1 = caso(c1, {}); k2 = caso(c1, { beneficio: "Pensão por morte", especie: "B21" }); T.atribuicoes.push({ caso_id: k1.id, colaborador_id: PAULO });
  antiga = and(k1, -20, "Marca antiga do assistente", { autor_id: ROBO, importante: true }); and(k1, -3, "Aguardando a carta de concessão", { autor_id: AMANDA });
  c2 = cli("Cliente Teste Sem Caso"); };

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

  for(const [nome, vp, cel] of [["pc", { width: 1440, height: 1100 }, false], ["cel", { width: 390, height: 844 }, true]].filter(x => !process.env.VP || x[0] === process.env.VP)){
    monta(); const p = await abrir(vp, cel);
    const K = i => T.casos.find(k => k.id === i), A = x => T.andamentos.find(a => a.texto === x), C = i => T.clientes.find(c => c.id === i).campos, esp = (n = 700) => p.waitForTimeout(n);
    const toca = async l => { await l.scrollIntoViewIfNeeded(); cel ? await l.tap() : await l.click(); await esp(250); };
    const topo = () => p.evaluate(i => { const c = document.createElement("div"); c.innerHTML = botaoEstrelaFicha(i); const b = c.firstElementChild; return { on: b.classList.contains("on"), dica: b.title }; }, c1.id);
    const amarela = async (onde, min) => { const r = await p.evaluate(() => { const L = ".acao-card:is([data-estrela],[data-estrela-cli],[data-estrela-t]),.det-imp[aria-pressed],.pcl-imp,.tq-imp,.an-est,.an-imp,.lista-item[data-v=importante] .ic";
      const v = [...document.querySelectorAll(L)].filter(e => e.offsetParent && e.querySelector("svg path")).map(e => ({ on: e.matches(".on,[aria-pressed=true],span"), cor: getComputedStyle(e.querySelector("svg path")).fill, c: e.className })); return { on: v.filter(x => x.on), off: v.filter(x => !x.on) }; }), Y = "rgb(245, 184, 0)";
      conf(`${nome}: F1410 · ${onde}, estrela acesa amarela (${r.on.length}) e apagada neutra (${r.off.length}) ${JSON.stringify([...r.on.filter(x => x.cor !== Y), ...r.off.filter(x => x.cor === Y)])}`, r.on.length >= min && r.on.every(x => x.cor === Y) && r.off.every(x => x.cor !== Y)); };
    const foto = async (n, l) => { if(FOTOS) await (l || p).screenshot({ path: path.join(FOTOS, `${nome}-${n}.png`) }); };
    const ficha = async () => { await p.evaluate(async ([c, k, m]) => { await abrirFicha(c); casoSel = k; abaAtiva = 2; if(m) celGradeIr?.("esc"); repintarFicha(); fecharCaixa(); /* a janela "Em qual caso?" */ }, [c1.id, k1.id, !!cel]); await esp(900); };
    const CS = ".escrever.esc-v12", est = r => p.locator(`${r} .an-est`).filter({ visible: true }).first(), acesa = async r => await est(r).getAttribute("aria-pressed") === "true";
    const escreve = async (r, txt) => { const t = p.locator(`${r} .an-esc textarea`).filter({ visible: true }).first(); await toca(t); await t.fill(txt); };
    const anota = async r => { await toca(p.locator(`${r} .an-esc button`).filter({ visible: true, hasText: /^Anotar$/ }).first()); await esp(); };
    const marca = async (r, x, on) => { const b = p.locator(`${r} .anots .an-nota`).filter({ hasText: x }).first().locator("button.an-imp").first(); await b.scrollIntoViewIfNeeded(); if (await b.getAttribute("aria-pressed") === String(on)) throw new Error("a estrela já estava assim"); await toca(b); await esp(); };
    await ficha();
    conf(`${nome}: a marca antiga do assistente não acende a estrela do cliente`, !(await topo()).on && !K(k1.id).importante);
    // ao lado do Anotar, na mesma linha, com o tamanho do toque
    const g = await p.evaluate(() => { const v = e => e.offsetParent, e = [...document.querySelectorAll(".escrever.esc-v12 .an-est")].find(v), b = [...e.closest(".an-esc").querySelectorAll("button")].find(x => x.textContent.trim() === "Anotar"), E = e.getBoundingClientRect(), B = b.getBoundingClientRect();
      return { h: E.height, w: E.width, junto: B.left - E.right, nivel: Math.abs((E.top + E.bottom) / 2 - (B.top + B.bottom) / 2), dentro: B.right <= innerWidth, cor: getComputedStyle(e).color, fundo: getComputedStyle(e).backgroundColor }; });
    conf(`${nome}: estrela de ${g.w} por ${g.h} px ao lado do Anotar, na mesma linha (${JSON.stringify(g)})`, g.h === (cel ? 44 : 32) && g.w === g.h && g.junto >= 0 && g.junto <= 12 && g.nivel <= 2 && g.dentro);
    // caso: marcar e anotar
    await escreve(CS, "Prazo do recurso vence nesta semana"); await toca(est(CS)); conf(`${nome}: o toque acende a estrela do campo e mantém o texto`, await acesa(CS) && await p.locator("#and-texto").inputValue() === "Prazo do recurso vence nesta semana");
    await foto("campo", p.locator(CS)); await amarela("campo do caso", 1); await anota(CS);
    const a1 = A("Prazo do recurso vence nesta semana");
    conf(`${nome}: a anotação grava com a estrela e quem marcou`, a1 && a1.importante === true && a1.importante_por === PAULO);
    conf(`${nome}: a estrela do cliente acende sozinha, apenas no caso da anotação`, K(k1.id).importante === true && K(k1.id).importante_por === "anotacao" && !K(k2.id).importante && (await topo()).on);
    const d1 = (await topo()).dica; conf(`${nome}: a dica diz a qual anotação se refere (${d1.replace(/\n/g, " / ")})`, /Prazo do recurso vence/.test(d1) && /\d\d\/\d\d/.test(d1) && !/Marca antiga/.test(d1));
    conf(`${nome}: depois de gravar, a estrela do campo se apaga`, !await acesa(CS));
    const L = p.locator(".db-desp .anots .an-fl").filter({ hasText: "Prazo do recurso vence" }).first(), px = await L.evaluate(e => { const s = e.querySelector(".an-imp"), t = e.querySelector(".an-txt"), S = s?.getBoundingClientRect(), T = t.getBoundingClientRect(), R = e.getBoundingClientRect(); return S && { direita: Math.round(R.right - S.right), aposTexto: S.left >= T.right, nivel: Math.round(Math.abs(S.top + S.height / 2 - T.top - parseFloat(getComputedStyle(t).lineHeight) / 2)) }; });
    conf(`${nome}: a estrela aparece no canto direito da anotação, na primeira linha; as demais têm a estrela vazia (${JSON.stringify(px)})`, px && Math.abs(px.direita) <= 8 && px.aposTexto && px.nivel <= 3 && await p.locator(".db-desp .anots .an-imp[aria-pressed=true]").count() === 1 && await p.locator(".db-desp .anots .an-imp[aria-pressed=false]").count() >= 1);
    await foto("caso");
    // clique na de cima: lista
    if(cel) await p.evaluate(() => celGradeIr?.("")); await toca(p.locator(".det-imp[onclick^=estrelaFicha]").filter({ visible: true }).first()); await esp();
    const J = p.locator("#modal .im-ls"); conf(`${nome}: o clique na estrela de cima lista a anotação marcada, com Retirar, sem apagar`, await J.locator(".im-l").count() === 1 && /Prazo do recurso vence/.test(await J.innerText()) && K(k1.id).importante);
    await foto("lista"); await toca(J.locator(".im-tira")); await esp();
    conf(`${nome}: Retirar tira a marca e, sendo a última, apaga a de cima e fecha a lista`, A("Prazo do recurso vence nesta semana").importante === false && !A("Prazo do recurso vence nesta semana").importante_por && !K(k1.id).importante && !K(k1.id).importante_por && !(await topo()).on && !await J.count());
    // a estrela da anotação já escrita
    await ficha(); await marca(".db-desp", "Prazo do recurso vence", true);
    conf(`${nome}: um clique na estrela vazia marca depois de escrita e acende a de cima`, A("Prazo do recurso vence nesta semana").importante_por === PAULO && K(k1.id).importante);
    await marca(".db-desp", "Prazo do recurso vence", false); conf(`${nome}: um clique na estrela cheia apaga as duas`, !A("Prazo do recurso vence nesta semana").importante && !K(k1.id).importante);
    // acesa à mão: continua
    await p.evaluate(i => estrelaFicha(i), c1.id); await esp(); conf(`${nome}: à mão, a de cima acende nos dois casos`, K(k1.id).importante && K(k2.id).importante && !K(k1.id).importante_por);
    await marca(".db-desp", "Prazo do recurso vence", true); await marca(".db-desp", "Prazo do recurso vence", false);
    conf(`${nome}: acesa à mão, não se apaga quando a anotação perde a marca`, K(k1.id).importante && K(k2.id).importante);
    await marca(".db-desp", "Prazo do recurso vence", true); await p.evaluate(i => estrelaFicha(i), c1.id); await esp(); await foto("lista-mao"); await toca(p.locator("#modal .im-pe button")); await esp(900);
    conf(`${nome}: Retirar todas e apagar a estrela apaga também a acesa à mão`, !K(k1.id).importante && !K(k2.id).importante && !A("Prazo do recurso vence nesta semana").importante && !await p.locator("#modal .im-ls").count());
    await p.evaluate(i => estrelaFicha(i), c1.id); await esp(); await p.evaluate(i => estrelaFicha(i), c1.id); await esp(); conf(`${nome}: à mão, sem anotação marcada, o clique apaga direto`, !K(k1.id).importante && !K(k2.id).importante && !await p.locator("#modal .im-ls").count());
    // painel lateral, com Desfazer
    const PN = "#pcli .pa-sec"; await p.evaluate(cid => { fecharFicha(false); const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = cid; document.body.appendChild(el); abrirPainelCli(el); }, c1.id); await esp(900);
    await escreve(PN, "Cliente internado, prioridade"); await toca(est(PN)); await foto("painel", p.locator(PN)); await amarela("painel lateral", 1); await anota(PN);
    const a2 = A("Cliente internado, prioridade"); conf(`${nome}: painel lateral, a estrela marca a anotação e acende a de cima do painel`, a2 && a2.importante_por === PAULO && T.casos.some(k => k.importante && k.importante_por === "anotacao") && /internado/.test(await p.locator("#pcli [data-pc=estrela]").first().getAttribute("title")));
    await p.evaluate(() => desfazerAgora()); await esp(); conf(`${nome}: Desfazer retira a anotação e apaga a de cima`, !A("Cliente internado, prioridade") && !T.casos.some(k => k.importante));
    // + Tarefa
    await escreve(PN, "Protocolar o recurso"); await toca(est(PN)); await toca(p.locator(PN + " [data-pc=pa-modo]")); await toca(p.locator(PN + " .pcl-seg button").nth(1)); await toca(p.locator(PN + " [data-pc=pa-dia]").nth(1));
    conf(`${nome}: a estrela continua acesa ao passar para + Tarefa`, await acesa(PN)); await toca(p.locator(PN + " .an-esc .btn-mini").filter({ visible: true }).first()); await esp(900);
    const a3 = A("Protocolar o recurso"); conf(`${nome}: + Tarefa com estrela marca a anotação e a tarefa`, a3 && a3.importante_por === PAULO && T.andamento_tarefas.length > 0 && T.andamento_tarefas.every(t => t.importante) && T.casos.some(k => k.importante));
    await foto("tarefa", p.locator(PN)); await amarela("cartão da tarefa", 2);
    conf(`${nome}: no cartão da tarefa, uma única estrela, fora do ⋯`, await p.evaluate(() => { const n = [...document.querySelectorAll("#pcli .anots .an-tq")].find(e => /Protocolar o recurso/.test(e.textContent)); return n.querySelectorAll(".an-imp").length === 1 && [...n.querySelectorAll("details button")].every(b => !/mportante$/.test(b.textContent)); }));
    await p.evaluate(() => fecharPainelCli());
    // lista Importante
    await p.evaluate(() => { visao = "importante"; render(); }); await esp(500);
    const li = await p.evaluate(() => { const d = document.querySelector(".im-ant"); return { aberta: d?.open, dentro: d?.textContent || "", fora: [...document.querySelectorAll(".nov")].filter(e => !e.closest(".im-ant")).map(e => e.textContent).join("|") }; });
    conf(`${nome}: a lista Importante separa a marcada pela equipe das antigas, recolhidas`, li.aberta === false && /Marca antiga/.test(li.dentro) && /Protocolar o recurso/.test(li.fora) && !/Marca antiga/.test(li.fora)); await foto("importante"); await amarela("lista Importante", 1);
    // excluir a anotação marcada
    await p.evaluate(async ([c, k]) => { await abrirFicha(c); casoSel = k; abaAtiva = 2; repintarFicha(); fecharCaixa(); }, [c1.id, a3.caso_id]); await esp(900); await p.evaluate(i => apagarAndamento(i), a3.id); await esp(900);
    conf(`${nome}: apagada a anotação, a de cima se apaga`, !T.casos.some(k => k.importante));
    await p.evaluate(() => desfazerAgora()); await esp(900); conf(`${nome}: Desfazer devolve a anotação com a marca e acende de novo`, T.andamentos.some(a => a.texto === "Protocolar o recurso" && !a.excluir && a.importante_por === PAULO) && T.casos.some(k => k.importante));
    // cliente sem caso: a marca fica na ficha
    await p.evaluate(i => { abaAtiva = 0; return abrirFicha(i); }, c2.id); await esp(700);
    await p.evaluate(i => { const c = D.cliPorId.get(i), d = document.createElement("div"); d.id = "zz"; d.style.cssText = "position:fixed;inset:0;z-index:40;background:#fff;overflow:auto;padding:16px"; d.innerHTML = conversaAtendimento(c); document.body.appendChild(d); }, c2.id); await esp(400);
    await escreve("#zz", "Pediu urgência no atendimento"); await toca(est("#zz")); await anota("#zz");
    conf(`${nome}: cliente sem caso, a marca fica na anotação da ficha e acende a do cliente`, (C(c2.id).atendimento || []).some(n => n.importante_por === PAULO) && C(c2.id).importante === true && C(c2.id).importante_por === "anotacao");
    await p.evaluate(i => { document.getElementById("zz").remove(); return apagarNotaAtendimento(i, 0); }, c2.id); await esp(); conf(`${nome}: cliente sem caso, apagada a anotação, a do cliente se apaga`, !C(c2.id).importante);
    // anotação rápida nasce acesa (F403)
    await p.evaluate(i => { fecharFicha(false); anotacaoRapida(null, i); }, c2.id); await esp(500); conf(`${nome}: a anotação rápida abre com a estrela acesa`, await acesa("#modal"));
    await p.context().close();
  }
  conf(`nenhum erro de página (${erros.join(" | ").slice(0, 200)})`, !erros.length);
  await nav.close(); s.close(); console.log(`\n${ok.filter(Boolean).length} de ${ok.length}`); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(String(e).slice(0, 1500)); process.exit(1); });
