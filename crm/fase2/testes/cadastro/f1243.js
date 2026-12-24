// F1243 · autonomia, lote 3: anotação (apagar, levar, restaurar) e datas de prazo e tarefa no Histórico com Reverter. Banco simulado e dados fictícios. Uso: node f1242.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1243";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "historico_edicoes", "andamentos_apagados", "andamentos_editados"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" }],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: [...FIX.config_app, { chave: "zap_ia_agendar_botao", valor: "sim", atualizado: new Date().toISOString() }] });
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
const k1 = base(c1, { protocolos: ["1700000801"], origem_lista: "👪 Judicial", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "judicial", prazo: iso(6), der: iso(-400), ronda: { sugere: { der: { motivo: "data anterior ao 1º contato" } } } });
T.casos.push(k1); T.atribuicoes.push({ caso_id: k1.id, colaborador_id: PAULO });
const br = n => iso(n).split("-").reverse().join("/");
const nota = and(k1, -1, `⏰ [PRAZO ${iso(6).split("-").reverse().join(".")}] Manifestar sobre o laudo pericial. Tarefa Paulo ${br(3).slice(0,5)}.`);
const outra = and(k1, -3, `Cobrar documentos do cliente até ${br(14).slice(0,5)}.`);
T.andamento_tarefas.push({ id: id("t"), andamento_id: nota.id, caso_id: k1.id, colaborador_id: PAULO, lembrar_em: iso(3), concluida_em: null, natureza: "compromisso", titulo: null, pai_id: null, criado_em: ts(-1) });
T.andamento_tarefas.push({ id: id("t"), andamento_id: outra.id, caso_id: k1.id, colaborador_id: MARCOS, lembrar_em: iso(14), concluida_em: null, natureza: "compromisso", titulo: null, pai_id: null, criado_em: ts(-3) });
T.andamento_tarefas.push({ id: id("t"), andamento_id: outra.id, caso_id: k1.id, colaborador_id: PAULO, lembrar_em: iso(-2), concluida_em: ts(-2), natureza: "compromisso", titulo: null, pai_id: null, criado_em: ts(-5) });
and(k1, -6, "Perícia judicial designada."); and(k1, -8, "Cliente avisado."); and(k1, -9, "Processo distribuído.");
const c2 = cli("Cliente Teste Sem Tarefa");
const k2 = base(c2, { origem_lista: "👪 Judicial", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "judicial", prazo: iso(9) });
T.casos.push(k2); T.atribuicoes.push({ caso_id: k2.id, colaborador_id: PAULO });
and(k2, -1, "Retorno sem carimbo de prazo.");
const c3 = cli("Cliente Teste Com To Do");
const k3 = base(c3, { origem_lista: "👪 Judicial", beneficio: "Auxílio por incapacidade", especie: "B31", fase: "judicial", prazo: iso(4), todo_prazo: iso(4), todo_task_id: "TD-F1006" });
T.casos.push(k3); T.atribuicoes.push({ caso_id: k3.id, colaborador_id: PAULO });
and(k3, -1, "Anotação sem tarefa no CRM.");

const k1b = base(c1, { origem_lista: "👪 Judicial", beneficio: "Aposentadoria", especie: "B42", fase: "inss" });
T.casos.push(k1b); T.atribuicoes.push({ caso_id: k1b.id, colaborador_id: PAULO });
const ARQ = { id: "a0000000-0000-4000-8000-000000000001", caso_id: k1.id, cliente_id: c1.id, autor_id: PAULO, nome: "laudo.pdf", caminho: "teste/laudo.pdf", tipo: "application/pdf", tamanho: 2048, origem: null, criado_em: ts(-1) };
T.anexos.push(ARQ);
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
  const caixa = p => p.evaluate(() => { const t = document.querySelector(".cx-topo"); return t ? [...t.children].map(e => e.className.split(" ")[0]) : []; });

  // anotação apagada no gatilho do banco (o simulado não roda o gatilho) e marcada para sair do To Do
  const APAG = "e0000000-0000-4000-8000-0000000000a1";
  T.andamentos_apagados.push({ id: 1, andamento_id: APAG, caso_id: k1.id, autor_id: PAULO, origem: "app", origem_id: null, responde_a: null,
    texto: "Pedir cópia do processo administrativo.", criado_em: ts(-20), tarefas: [{ colaborador_id: MARCOS, natureza: "compromisso", papel: null, lembrar_em: iso(5), concluida_em: null }],
    apagado_em: ts(-1), apagado_por: PAULO });
  const marc = and(k1, -12, "Anotação marcada para sair do To Do.", { excluir: true });
  const { p, ctx } = await pagina({ viewport: { width: 1440, height: 1000 } }, c1, k1);
  const caso = id => T.casos.find(k => k.id === id);
  const reverterPrimeiro = async kid => { await p.evaluate(kid => verHistorico("caso", kid), kid); await p.waitForTimeout(400);
    await p.locator("button", { hasText: "Reverter" }).first().click(); await p.waitForTimeout(800); };
  // ── anotação: Apagar e Reverter ──
  await p.evaluate(id => apagarAndamento(id), outra.id); await p.waitForTimeout(800);
  conf("Apagar tira a anotação", !T.andamentos.some(a => a.id === outra.id));
  T.andamento_tarefas = T.andamento_tarefas.filter(t => t.andamento_id !== outra.id);   // o ON DELETE CASCADE do banco
  conf("o Histórico registra a anotação apagada", T.historico_edicoes.some(h => h.entidade === "anotacao" && h.acao === "excluir" && h.registro_id === k1.id));
  await p.evaluate(kid => verHistorico("caso", kid), k1.id); await p.waitForTimeout(400);
  conf("o Histórico mostra a anotação apagada com o trecho", await p.locator("li", { hasText: "Anotação apagada: Cobrar documentos" }).count() === 1);
  await p.locator("button", { hasText: "Reverter" }).first().click(); await p.waitForTimeout(900);
  conf("Reverter devolve a anotação com as tarefas", T.andamentos.some(a => a.id === outra.id) && T.andamento_tarefas.some(t => t.andamento_id === outra.id && t.colaborador_id === MARCOS && !t.concluida_em));
  // ── anotação: Levar e Reverter ──
  await p.evaluate(([a, k]) => levarAndamento(a, k), [nota.id, k1b.id]); await p.waitForTimeout(900);
  conf("Levar passa a anotação ao outro caso", T.andamentos.find(a => a.id === nota.id).caso_id === k1b.id);
  await reverterPrimeiro(k1.id);
  conf("Reverter devolve a anotação e a tarefa ao caso", T.andamentos.find(a => a.id === nota.id).caso_id === k1.id && T.andamento_tarefas.find(t => t.andamento_id === nota.id).caso_id === k1.id);
  // ── Apagadas: Restaurar ──
  await p.evaluate(kid => verApagadas(kid), k1.id); await p.waitForTimeout(500);
  conf("Apagadas mostra Restaurar nas duas anotações", await p.locator(".apagada button", { hasText: "Restaurar" }).count() === 2);
  await p.locator(".apagada", { hasText: "Pedir cópia" }).locator("button", { hasText: "Restaurar" }).click(); await p.waitForTimeout(900);
  conf("Restaurar regrava a anotação apagada com a tarefa", T.andamentos.some(a => a.id === APAG) && T.andamento_tarefas.some(t => t.andamento_id === APAG && t.colaborador_id === MARCOS));
  await p.evaluate(kid => verApagadas(kid), k1.id); await p.waitForTimeout(500);
  conf("a restaurada sai da lista Apagadas", await p.locator(".apagada", { hasText: "Pedir cópia" }).count() === 0);
  await p.locator(".apagada", { hasText: "marcada para sair" }).locator("button", { hasText: "Restaurar" }).click(); await p.waitForTimeout(800);
  conf("Restaurar desmarca a anotação que sairia do To Do", T.andamentos.find(a => a.id === marc.id).excluir === false);
  conf("Restaurar fica no Histórico", T.historico_edicoes.filter(h => h.acao === "restaurar" && h.entidade === "anotacao").length === 2);
  // ── datas: data de lembrar, início do prazo e data da tarefa ──
  const pzAntes = caso(k1.id).prazo;
  await p.evaluate(([kid, d]) => { const m = moverData({ k: D.casoPorId.get(kid) }, d); return m.p; }, [k1.id, iso(20)]); await p.waitForTimeout(500);
  conf("mudar a data de lembrar entra no Histórico", caso(k1.id).prazo === iso(20) && T.historico_edicoes.some(h => h.entidade === "caso" && (h.antes || {}).prazo === pzAntes));
  await reverterPrimeiro(k1.id);
  conf("Reverter devolve a data de lembrar", caso(k1.id).prazo === pzAntes);
  await p.evaluate(([kid, d]) => gravarInicioPrazo(kid, d), [k1.id, iso(1)]); await p.waitForTimeout(500);
  await reverterPrimeiro(k1.id);
  conf("Reverter devolve o início do prazo", !caso(k1.id).prazo_inicio);
  const tf = T.andamento_tarefas.find(t => t.andamento_id === nota.id), dAntes = tf.lembrar_em;
  await p.evaluate(([tid, kid, d]) => { const t = (D.tarefasPorCaso.get(kid) || []).find(x => x.id === tid); return moverData({ tc: t }, d).p; }, [tf.id, k1.id, iso(8)]); await p.waitForTimeout(500);
  conf("mudar a data da tarefa entra no Histórico", tf.lembrar_em === iso(8) && T.historico_edicoes.some(h => h.entidade === "tarefa"));
  await p.evaluate(kid => verHistorico("caso", kid), k1.id); await p.waitForTimeout(400);
  conf("o Histórico mostra a data da tarefa", await p.locator("li", { hasText: "Tarefa: data de" }).count() >= 1);
  await p.locator("button", { hasText: "Reverter" }).first().click(); await p.waitForTimeout(800);
  conf("Reverter devolve a data da tarefa", tf.lembrar_em === dAntes);
  // ── Reenviar ao To Do ──
  const sinc = and(k3, -2, "Anotação que já foi ao To Do.", { todo_sync: true, ao_todo: true });
  await p.evaluate(([cid, kid]) => abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }), [c3.id, k3.id]); await p.waitForTimeout(800);
  conf("Reenviar aparece na anotação que já foi ao To Do", await p.evaluate(id => itemReenviarTodo(D._andsFicha.find(x => x.id === id)) !== "", sinc.id));
  await p.evaluate(id => reenviarTodo(id), sinc.id); await p.waitForTimeout(500);
  conf("Reenviar devolve a anotação à fila do To Do", T.andamentos.find(a => a.id === sinc.id).todo_sync === false);
  // ── agenda: vagas e bloqueio por período (a agenda do Google é simulada pela função agendaApi) ──
  await p.evaluate(() => { window.__ag = []; agendaApi = async (acao, d) => { __ag.push([acao, d]);
      return acao === "abrirVagas" ? { ok: true, criadas: 3, ids: ["v1", "v2", "v3"], ocupadas: 1, bloqueadas: 0 }
        : acao === "fecharVagas" ? { ok: true, fechadas: 2, vagas: [{ data: "2027-01-12", inicio: "09:00", tipo: "001" }, { data: "2027-01-12", inicio: "09:45", tipo: "001" }] }
        : acao === "bloquearPeriodo" ? { ok: true, bloqueados: ["2027-01-13"], atendimentos: 1, afetados: [{ id: "ev9", nome: "Cliente Teste", data: "2027-01-13", inicio: "09:00", tipo: "002", profissional: "paulo" }] }
        : acao === "reabrir" ? { ok: true, reabre: d.data, antes: "" }
        : acao === "modeloDoDia" ? { ok: true, horarios: [["09:00", "001"], ["09:45", "002"]], fonte: "2098-12-27" }
        : acao === "compromisso" && !d.remover ? { ok: true, id: "c1", vagas: [{ data: "2099-01-06", inicio: "09:00", tipo: "001" }] } : { ok: true }; };
    carregarAgenda = async () => null; agq.cache.paulo = { papel: "admin", profissionais: [{ id: "paulo", nome: "Paulo" }, { id: "marcos", nome: "Marcos" }], dias: [], ajustes: { fechadoDesde: "2026-12-24", reabre: "" } }; agq.disp = agq.cache.paulo; });
  const ag = () => p.evaluate(() => __ag);
  await p.evaluate(() => abrirVagasAgenda("marcos")); await p.waitForTimeout(200);
  await p.fill("#vg-de", "2027-01-11"); await p.fill("#vg-ate", "2027-01-15"); await p.fill("#vg-hs", "9h00, 09:45 e 10:30");
  await p.click("#vg-abrir"); await p.waitForTimeout(400);
  let c = (await ag()).pop();
  conf("Abrir manda o período, o tipo e os horários à agenda", c[0] === "abrirVagas" && c[1].profissional === "marcos" && c[1].de === "2027-01-11" && c[1].ate === "2027-01-15" && c[1].horarios.join() === "09:00,09:45,10:30");
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(400);
  c = (await ag()).pop();
  conf("Desfazer o Abrir retira as vagas criadas", c[0] === "fecharVagas" && c[1].ids.join() === "v1,v2,v3");
  await p.evaluate(() => abrirVagasAgenda("marcos")); await p.waitForTimeout(200);
  await p.fill("#vg-de", "2027-01-12"); await p.fill("#vg-ate", "2027-01-12");
  await p.click("#vg-fechar"); await p.waitForTimeout(400);
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(400);
  c = (await ag()).pop();
  conf("Desfazer o Fechar recria as vagas retiradas", c[0] === "abrirVagas" && c[1].vagas.length === 2);
  await p.evaluate(() => abrirVagasAgenda("paulo")); await p.waitForTimeout(200);
  await p.fill("#vg-de", "2027-01-13"); await p.fill("#vg-ate", "2027-01-13");
  await p.selectOption("#vg-mot", "Audiência");
  await p.click("#vg-bloq"); await p.waitForTimeout(400);
  c = (await ag()).at(-1);
  conf("Fechar período manda o motivo", c[0] === "bloquearPeriodo" && c[1].motivo === "Audiência");
  conf("Fechar período lista o atendimento marcado com Remarcar e Manter", await p.locator(".aq-afet li", { hasText: "Cliente Teste" }).count() === 1
    && await p.locator("[data-afrem]").count() === 1 && await p.locator("[data-afman]").count() === 1);
  await p.click("[data-afman]"); await p.waitForTimeout(200);
  conf("Manter tira a linha e mantém o atendimento", await p.locator(".aq-afet").count() === 0 && !(await ag()).some(x => x[0] === "cancelar" || x[0] === "remarcar"));
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(400);
  c = (await ag()).pop();
  conf("Desfazer o Bloquear desbloqueia os mesmos dias", c[0] === "desbloquearPeriodo" && c[1].datas.join() === "2027-01-13");
  await p.evaluate(() => { fecharCaixa(); agq.cache.paulo = { papel: "admin", profissional: "paulo", profissionais: [{ id: "paulo", nome: "Paulo" }], dias: [], ajustes: { fechadoDesde: "2026-12-24", reabre: "" } }; agq.disp = agq.cache.paulo; abrirVagasAgenda("paulo"); }); await p.waitForTimeout(200);
  await p.fill("#vg-reabre", "2027-01-11"); await p.click("#vg-reabrir"); await p.waitForTimeout(400);
  c = (await ag()).pop();
  conf("Abrir a partir de grava a data sem publicar o script", c[0] === "reabrir" && c[1].profissional === "paulo" && c[1].data === "2027-01-11");
  // F1431 · cada advogado a própria agenda (decisão do Paulo, 24.12.2026)
  await p.evaluate(() => { fecharCaixa(); agq.cache.paulo = { papel: "equipe", meu: "marcos", profissionais: [{ id: "paulo", nome: "Paulo" }, { id: "marcos", nome: "Marcos" }], dias: [] }; agq.disp = agq.cache.paulo; abrirVagasAgenda("paulo"); }); await p.waitForTimeout(200);
  conf("advogado abre a própria agenda, sem a dos outros", await p.locator("[data-vgprof]").count() === 1 && await p.locator("[data-vgprof='marcos']").count() === 1 && await p.locator("#vg-bloq").count() === 1);
  // F1434 · Minha agenda: o mês do advogado, com o clique no dia
  await p.evaluate(() => { fecharCaixa(); agq.cache.marcos = { papel: "equipe", meu: "marcos", profissional: "marcos", profissionais: [{ id: "marcos", nome: "Marcos" }], dias: [],
    ajustes: { dias: [1, 2, 3, 4, 5], extras: [], folgas: ["2099-01-07"], motivos: { "2099-01-07": "Férias" },
      historico: [{ em: "24/12/2026 09:00", quem: "Marcos", prof: "marcos", acao: "fechou", datas: "2099-01-07", motivo: "Férias" }] } }; abrirMinhaAgenda(null, "2099-01"); }); await p.waitForTimeout(200);
  conf("Minha agenda mostra as últimas mudanças com quem, o quê e o motivo", (await p.locator(".aq-hist li").innerText()).includes("Marcos fechou 07/01/2099 (Férias)")
    && await p.locator("#ma-dias").count() === 1 && await p.locator("#ma-vagas").count() === 1);
  conf("Minha agenda mostra o mês do advogado com o dia fechado e o motivo", await p.locator("[data-madia]").count() === 31
    && (await p.locator("[data-madia='2099-01-07']").innerText()).includes("Férias") && (await p.locator("[data-madia='2099-01-06']").innerText()).includes("Atende")
    && !(await p.locator("[data-madia='2099-01-03']").innerText()).includes("Atende"));
  await p.click("[data-madia='2099-01-06']"); await p.waitForTimeout(200); await p.selectOption("#ma-mot", "Audiência"); await p.click("#ma-fechar"); await p.waitForTimeout(400);
  c = (await ag()).filter(x => x[0] !== "disponibilidade").at(-1);
  conf("Fechar o dia manda o dia e o motivo", c[0] === "bloquearPeriodo" && c[1].profissional === "marcos" && c[1].de === "2099-01-06" && c[1].ate === "2099-01-06" && c[1].motivo === "Audiência");
  await p.click("[data-afman]"); await p.waitForTimeout(200);
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(400);
  c = (await ag()).at(-1);
  conf("Desfazer o Fechar o dia reabre o mesmo dia", c[0] === "desbloquearPeriodo" && c[1].datas.join() === "2099-01-06");
  await p.evaluate(() => { fecharCaixa(); abrirMinhaAgenda("marcos", "2099-01", "2099-01-07"); }); await p.waitForTimeout(200);
  await p.click("#ma-reabrir"); await p.waitForTimeout(400); await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(400);
  const ultimos = (await ag()).slice(-2);
  conf("Reabrir o dia e Desfazer devolvem o fechamento com o motivo", ultimos[0][0] === "desbloquearPeriodo" && ultimos[1][0] === "bloquearPeriodo" && ultimos[1][1].motivo === "Férias");
  await p.evaluate(() => { fecharCaixa(); abrirMinhaAgenda("marcos", "2099-01", "2099-01-03"); }); await p.waitForTimeout(200);
  conf("Abrir o dia traz os horários e códigos da semana anterior", await p.inputValue("#ma-hs") === "09:00 001, 09:45 002" && (await p.locator("#ma-fonte").innerText()).includes("27/12/2098"));
  await p.click(".aq-ajuste summary"); await p.fill("#ma-hs", "09:00 001, 09:45 002, 10:15 002");
  await p.click("#ma-atender"); await p.waitForTimeout(400);
  const abre = (await ag()).slice(-2);
  conf("Abrir agenda abre o sábado e as vagas ajustadas", abre[0][0] === "trocarDia" && abre[0][1].para === "2099-01-03" && abre[1][0] === "abrirVagas"
    && abre[1][1].vagas.map(v => v.inicio + v.tipo).join() === "09:00001,09:45002,10:15002" && abre[1][1].vagas.every(v => v.data === "2099-01-03"));
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(500);
  const desf = (await ag()).slice(-2);
  conf("Desfazer o Abrir o dia retira as vagas e o dia", desf[0][0] === "fecharVagas" && desf[0][1].ids.join() === "v1,v2,v3" && desf[1][0] === "desfazerAjuste" && desf[1][1].data === "2099-01-03");
  await p.evaluate(() => { fecharCaixa(); abrirMinhaAgenda("marcos", "2099-01", "2099-01-06"); }); await p.waitForTimeout(200);
  await p.fill("#ma-ini", "14:00"); await p.fill("#ma-fim", "15:30"); await p.fill("#ma-txt", "Audiência"); await p.click("#ma-comp"); await p.waitForTimeout(400);
  c = (await ag()).at(-1);
  conf("Compromisso manda o dia, o horário e a descrição", c[0] === "compromisso" && c[1].data === "2099-01-06" && c[1].inicio === "14:00" && c[1].fim === "15:30" && c[1].texto === "Audiência");
  await p.locator("#aviso .aviso-bt", { hasText: "Desfazer" }).click(); await p.waitForTimeout(500);
  const volta = (await ag()).slice(-2);
  conf("Desfazer o compromisso apaga o evento e reabre a vaga fechada", volta[0][0] === "compromisso" && volta[0][1].remover === "c1" && volta[1][0] === "abrirVagas" && volta[1][1].vagas.length === 1);
  // F1453 · um clique no dia escolhido da agenda: Fechar agenda e Abrir agenda, com Desfazer
  const barra = await p.evaluate(() => { fecharCaixa(); agq.prof = "marcos"; agq.disp = agq.cache.marcos; const r = agq.cache.marcos;
    return [barraDiaAgenda({ data: "2099-01-06", eventos: [], livres: {}, atendimentos: 2 }, r), barraDiaAgenda({ data: "2099-01-07", eventos: [], livres: {} }, r),
      barraDiaAgenda({ data: "2099-01-03", eventos: [], livres: {} }, r)]; });
  conf("a barra do dia oferece Fechar agenda no dia com atendimento e Abrir agenda no fechado e no vazio",
    barra[0].includes("Fechar agenda") && barra[1].includes("Abrir agenda") && barra[1].includes("Férias") && barra[2].includes("Abrir agenda"));
  await p.evaluate(() => abrirFecharDia("marcos", "2099-01-06", false)); await p.waitForTimeout(400);
  c = (await ag()).filter(x => x[0] !== "disponibilidade").at(-1);
  conf("Fechar agenda fecha o dia com um clique e o motivo Não atende", c[0] === "bloquearPeriodo" && c[1].de === "2099-01-06" && c[1].motivo === "Não atende");
  await p.evaluate(() => document.querySelectorAll(".aq-menu,.caixa-fundo").forEach(x => x.remove())); await p.evaluate(() => fecharCaixa());
  await p.evaluate(() => abrirFecharDia("marcos", "2099-01-03", true)); await p.waitForTimeout(500);
  const um = (await ag()).filter(x => x[0] !== "disponibilidade").slice(-3);
  conf("Abrir agenda no dia vazio copia os horários das outras semanas e abre o dia", um[0][0] === "modeloDoDia" && um[1][0] === "trocarDia" && um[2][0] === "abrirVagas"
    && um[2][1].vagas.map(v => v.inicio + v.tipo).join() === "09:00001,09:45002");
  await p.evaluate(() => { fecharCaixa(); agq.cache.paulo = { papel: "equipe", meu: null, dias: [] }; agq.disp = agq.cache.paulo; abrirVagasAgenda("marcos"); }); await p.waitForTimeout(200);
  conf("recepção não abre nem fecha agenda", await p.locator("#vg-abrir").count() === 0 && !(await p.evaluate(() => agDono().pode)));
  // ── permissão: colaborador restaura apenas o que escreveu ou apagou ──
  conf("colaborador: Restaurar apenas na própria anotação", await p.evaluate(m => { const e = eu; eu = {...e, id:m, papel:"colaborador", gestor_zap:false};
    const r = !podeRestaurar({autor_id:"x", apagado_por:"y"}) && podeRestaurar({autor_id:m}); eu = e; return r; }, MARCOS));
  await ctx.close();
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
