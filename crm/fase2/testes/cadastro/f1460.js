// F1460 · A TAREFA QUE FOI PARA 🙏 APOSENTADORIAS FUTURAS (pedido do Paulo, 24.12.2026): ela vive no card (lembretes) e o caso antigo, da
// mesma tarefa, encerrou com o prazo e as anotações de então. O painel lateral e a grade do celular leem o card, como o To Do: data, quem faz,
// etapas e anotações. O prazo do caso encerrado não aparece; o caso aberto vale antes do encerrado; a leitura do CNIS é registro automático.
// Dados fictícios. Uso: node f1460.js   (FOTOS=pasta grava as imagens; VP=pc ou VP=cel roda só um dos tamanhos)
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co", PAULO = FIX.colaboradores[0].id, AMANDA = "33333333-3333-3333-3333-333333333333";
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10), ts = n => `${iso(n)}T12:00:00-03:00`, dm = n => iso(n).slice(5).split("-").reverse().join("/"), br = n => iso(n).split("-").reverse().join("/");
const FOTOS = process.env.FOTOS, ok = [], conf = (n, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + n); };
const montar = () => {
  const d = {}; for(const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas", "lembrar_motivos", "rotinas", "rotinas_feitas",
    "aposentadorias", "lista_pref", "zap_conversas", "zap_mensagens", "inss_calendario", "andamento_tarefas", "lembretes", "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis",
    "analises_direito", "apagados", "credenciais", "meudia_horario", "historico_edicoes", "qualidade_planos", "clientes", "casos", "atribuicoes", "todo_atribuicoes", "caso_seguidores"]) d[t] = [];
  Object.assign(d, { colaboradores: [...FIX.colaboradores, { id: AMANDA, auth_id: "cccccccc-cccc-cccc-cccc-cccccccccccc", nome: "Amanda Fictícia", inicial: "A", cor: "#f2c811", papel: "colaborador", ativo: true, cargo: "advogado" }],
    documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app || [] });
  const banco = new Banco(d), T = banco.t; let seq = 0; banco.rpc = { zap_painel: () => ({ totais: {}, setores: [], atendentes: [] }) };
  const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
  const cli = (nome, tel) => { const c = { id: id("c"), nome, cpf: "00000000000", telefone: tel, campos: {}, telefones: [], criado_em: ts(-400) }; T.clientes.push(c); return c; };
  const caso = (c, o) => { const k = { id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false,
    urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS", beneficio: "Aposentadoria por idade", especie: "B41", fase: "inss", criado_em: ts(-300), ...o }; T.casos.push(k); return k; };
  const and = (k, n, texto, o = {}) => T.andamentos.push({ id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n), publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o });
  // o cliente da foto: caso encerrado e card da mesma tarefa
  const c1 = cli("Cliente Teste Futura", "5500000000011"), k1 = caso(c1, { fase: "encerrado", encerrado_em: ts(-130), prazo: iso(-45), todo_prazo: iso(-45), todo_task_id: "tk-1", origem_lista: "🙏 Aposentadorias Futuras", especie: null });
  and(k1, -140, "Conferido o CNIS em agosto.", { origem: "todo" }); and(k1, -135, "Combinado por telefone o retorno.");
  and(k1, 0, "CNIS do dossiê lido pelo CRM: 9 página(s), 12 vínculo(s)."); and(k1, 0, "Declaração de Benefícios do dossiê lida pelo CRM: 0 benefício(s), 0 em manutenção.");
  T.lembretes.push({ id: id("a"), cliente_id: c1.id, tipo: "aposentadoria_futura", titulo: "Aposentadoria por idade", ativo: true, proximo_em: iso(15), todo_prazo: iso(15), responsavel_id: null, lembrete_avisos: [], crm: {},
    detalhes: { todo_task_id: "tk-1", checklist: [{ texto: "Possível aposentadoria por idade", feito: true }, { texto: "Ligar para o cliente", feito: false }],
      anotacoes: [{ data: iso(-38), inicial: "P", texto: "Analisado: faltam 2 contribuições." }, { data: iso(-140), inicial: "P", texto: "Conferido o CNIS em agosto. Falta a carteira." }] } });
  T.todo_atribuicoes.push({ todo_task_id: "tk-1", responsavel: "Amanda", colaborador_id: AMANDA }); T.atribuicoes.push({ caso_id: k1.id, colaborador_id: AMANDA });
  // sem card: o encerrado tem prazo antigo e o aberto não tem prazo
  const c2 = cli("Cliente Teste Aberto", "5500000000012"), k2 = caso(c2, { fase: "encerrado", encerrado_em: ts(-90), prazo: iso(-60), especie: "B31" }), k3 = caso(c2, { especie: "B42" });
  and(k3, -2, "Anotação do caso aberto.");
  return { banco, T, c1, k1, c2, k2, k3 };
};

(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url.split("?")[0]); if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [];
  for(const [nome, vp, cel] of [["pc", { width: 1440, height: 1000 }, false], ["cel", { width: 390, height: 844 }, true]].filter(x => !process.env.VP || x[0] === process.env.VP)){
    const { banco, T, c1, k1, c2, k3 } = montar(), C = (n, v) => conf(`${nome}: ${n}`, v);
    const ctx = await nav.newContext({ viewport: vp, isMobile: cel, hasTouch: cel, deviceScaleFactor: FOTOS ? 2 : 1 });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_painel_cli", "1"); }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco }); await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    ctx.setDefaultTimeout(8000); const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await p.waitForSelector("#app.logado", { timeout: 20000 }); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    const foto = async n => { if(FOTOS) await p.screenshot({ path: path.join(FOTOS, `${nome}-${n}.png`) }); };
    const painel = async c => { await p.evaluate(id => { fecharPainelCli(); const e = document.createElement("div"); e.className = "cartao"; e.dataset.cli = id; document.body.append(e); abrirPainelCli(e); }, c.id); await p.waitForFunction(() => !document.querySelector("#pcli .pa-lista .sk")); await p.waitForTimeout(400); };
    const P = p.locator("#pcli"), txt = () => P.innerText();
    // 1 · o painel do cliente em Aposentadorias Futuras
    await painel(c1); await foto("1-painel"); let t = await txt();
    C("a data é a do card, e a do caso encerrado não aparece", (t.includes(dm(15)) || t.includes(br(15))) && !t.includes(dm(-45)));
    C("quem faz é o atribuído no To Do", await P.locator(".un-tq .an-m [title*='Amanda'], .un-tq .an-m [aria-label*='Amanda']").count() === 1);
    C("as etapas do To Do aparecem, com a feita marcada", /Ligar para o cliente/.test(t) && await P.locator(".card-check li.feito").count() === 1);
    C("a última anotação do To Do está na lista, e a escrita no CRM antes da mudança também", /faltam 2 contribuições/.test(t) && /Combinado por telefone/.test(t) || await (async () => { await P.locator("[data-a=anteriores]").click(); await p.waitForTimeout(200); t = await txt(); return /faltam 2 contribuições/.test(t) && /Combinado por telefone/.test(t); })());
    C("a versão antiga da mesma anotação não se repete", (t.match(/Conferido o CNIS em agosto/g) || []).length <= 1);
    C("CNIS e Declaração ficam numa linha cinza, fora das anotações da equipe", await P.locator(".an-autos, .an-auto").count() >= 1 && !await P.locator(".an-nota", { hasText: "do dossiê" }).count());
    // 2 · anotar: vai ao cliente, não ao caso encerrado
    const nA = T.andamentos.length; await P.locator(".ae-nota").fill("Ligar em janeiro."); await P.locator("[data-pc=anotar]").click(); await p.waitForTimeout(600);
    const at = () => (T.clientes.find(x => x.id === c1.id).campos.atendimento || []);
    C("a anotação grava no cliente, uma vez, e aparece no painel", T.andamentos.length === nA && at().length === 1 && /Ligar em janeiro/.test(await txt()) && await P.locator(".ae-nota").inputValue() === "");
    await P.locator(".ae-nota").fill("Pedir a carteira"); await P.locator(`.pa-tf-op [data-pc=pa-quem][data-id='${AMANDA}']`).click(); await foto("2-tarefa");
    C("o card do Anotar abre sem Prazo fatal (não há caso)", !await P.locator("[data-pc=pa-fatal]").count());
    await P.locator("[data-pc=anotar]").click(); await p.waitForTimeout(600);
    C("com a pessoa, vira tarefa do cliente e entra em Prazos e tarefas", T.tarefas.length === 1 && T.tarefas[0].particular_de === AMANDA && !T.tarefas[0].caso_id && /Pedir a carteira/.test(await P.locator(".un-tq").innerText()));
    await P.locator(".un-tq button", { hasText: "Feita" }).click(); await p.waitForTimeout(500);
    C("Feita tira a linha do painel", !/Pedir a carteira/.test(await P.locator(".un-tq").innerText()));
    C("nada transborda na largura do painel", await P.evaluate(e => e.scrollWidth <= e.clientWidth + 1));
    // 3 · sem card, o caso aberto vale antes do encerrado
    // F1461 · adiar o card grava a data no CRM, e Prazos e tarefas exibe a nova na hora, uma vez (a ponte F1220 a leva ao To Do)
    const card = T.lembretes.find(l => l.cliente_id === c1.id && l.ativo), antes = card.proximo_em, dt = iso(40);
    await p.evaluate(([i, d]) => { window.confirmar = async () => true; return adiarLembrete(i, d); }, [card.id, dt]); await painel(c1);
    const tq = await P.locator(".un-tq").innerText();
    C("card adiado: grava no CRM e o painel traz apenas a data nova", T.lembretes.find(l => l.id === card.id).proximo_em === dt && (tq.includes(dm(40)) || tq.includes(br(40))) && !tq.includes(dm(15)) && !/Juntar os documentos/.test(tq));
    await p.evaluate(([i, d]) => { const l = D.lembretes.find(x => x.id === i); l.proximo_em = l.todo_prazo = d; }, [card.id, antes]);
    await painel(c2); C("com caso aberto, o painel é o dele", await p.evaluate(() => document.getElementById("pcli")._it.k.id) === k3.id && /Anotação do caso aberto/.test(await txt()));
    // 4 · a ficha
    await p.evaluate(() => fecharPainelCli()); await p.evaluate(id => { celInicio = celular(); return abrirFicha(id); }, c1.id); await p.waitForTimeout(900);
    if(cel){ await p.evaluate(k => { casoSel = k; celInicio = true; repintarFicha(); }, k1.id); await p.waitForTimeout(300); await foto("3-grade"); const g = await p.locator(".cel-grade").innerText();
      C("a grade traz a data do card, sem o prazo do caso encerrado nem lembrete vencido", g.includes(dm(15)) && !g.includes(dm(-45)) && !/vencido/.test(g));
      C("o cartão Futura traz a última anotação do cliente", /Ligar em janeiro/.test(await p.locator(".cg-un").innerText()) && !await p.locator(".cg-esc").count()); }
    else { await p.evaluate(() => { abaAtiva = ABA_UNIDADE; repintarFicha(); }); await p.waitForTimeout(300); await foto("3-unidade"); const u = await p.locator(".un-notas").innerText();
      C("a ficha tem as mesmas anotações, com a escrita no CRM antes da mudança", /faltam 2 contribuições/.test(u) && (/Combinado por telefone/.test(u) || await p.locator(".un-notas [data-a=anteriores]").count() > 0)); }
    await ctx.close();
  }
  conf("sem erro de página" + (erros[0] ? ": " + erros[0] : ""), !erros.length);
  await nav.close(); s.close(); const f = ok.filter(x => !x).length; console.log(f ? `${f} FALHA(S)` : `TUDO CERTO (${ok.length})`); process.exit(f ? 1 : 0);
})().catch(e => { console.error("ERRO", e); process.exit(1); });
