// F1392 · a data e a atribuição do Microsoft To Do são uma tarefa dentro da última anotação da equipe, com Alterar (quem faz), Reagendar,
// Responder e Concluir; por isso o painel lateral não tem Prazo nem Atribuição no alto. Nada é gravado em andamento_tarefas (a ponte
// repetiria a tarefa). Substitui o f1379 (Definir data no painel). Dados fictícios.
// Uso: node f1392.js   (FOTOS=pasta grava as imagens; VP=pc ou VP=cel roda um dos tamanhos)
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

const novo = (nome, o, quem) => { const c = cli(nome), k = caso(c, o); if(quem) T.atribuicoes.push({ caso_id: k.id, colaborador_id: quem }); return { c, k }; };
const A = novo("Cliente Teste Com Tarefa", { prazo: iso(6) }, PAULO), tA = tarefa(and(A.k, -2, "Pedir o CNIS atualizado"), AMANDA, iso(6));
const B = novo("Cliente Teste So Data", { prazo: iso(3), todo_prazo: iso(3), todo_task_id: "tt2" }, AMANDA); and(B.k, -4, "Aguardar a carta");
and(B.k, -3, "Ok", { autor_id: AMANDA, responde_a: T.andamentos[T.andamentos.length - 1].id }); and(B.k, -1, "INSS · em análise", { autor_id: ROBO });
const F = novo("Cliente Teste Fatal", { prazo: iso(5), todo_prazo: iso(9), todo_task_id: "tt3" }, PAULO); and(F.k, -4, `[PRAZO ${br(5).replace(/\//g, ".")}] Recurso`);
const N = novo("Cliente Teste Sem Anotacao", { prazo: iso(4), todo_prazo: iso(4), todo_task_id: "tt4" }, PAULO);
const S = novo("Cliente Teste So Atribuicao", { prazo: null, todo_prazo: null, todo_task_id: "tt5" }, AMANDA); and(S.k, -4, "Aguardar o alvara");
const C = novo("Cliente Teste Sem Nada", {}); and(C.k, -4, "Primeiro contato");
const V = novo("Cliente Teste Vencido", { prazo: iso(-2) }, PAULO); tarefa(and(V.k, -9, "Tarefa ja concluida"), AMANDA, iso(-5), { concluida_em: ts(-5) });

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

  for(const [nome, vp, cel] of [["pc", { width: 1440, height: 1000 }, false], ["cel", { width: 390, height: 844 }, true]].filter(x => !process.env.VP || x[0] === process.env.VP)){
    const p = await abrir(vp, cel), pn = p.locator("#pcli");
    const painel = async (x, foto) => { await p.evaluate(cid => { document.getElementById("pcli")?.remove(); const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = cid; document.body.appendChild(el); abrirPainelCli(el); }, x.c.id);
      await pn.waitFor(); await p.waitForTimeout(800); if(FOTOS && foto) await pn.screenshot({ path: path.join(FOTOS, `${nome}-${foto}.png`) }); };
    const cartoes = async () => (await pn.locator("section.pcl-cx").evaluateAll(e => e.map(x => x.classList.contains("pcl-cab") ? "Cliente" : (x.querySelector("h3")?.innerText || "?").trim().split(/\s/)[0]))).join("|");
    for(const [x, foto] of [[A, "com-tarefa"], [B, "so-data"], [S, "so-atribuicao"], [C, "sem-nada"], [V, "vencido"], [N, "sem-anotacao"]]){ await painel(x, foto); const c = await cartoes();
      conf(`${nome} · ${foto}: Cliente, Arquivos e Anotações, iguais em todos os casos (${c})`, c === "Cliente|Arquivos|Anotações" && await pn.locator(".pcl-para").count() === 0); }
    // caso sem data: Atribuir a e Prazo no card do Anotar dão a data e o responsável (F1427)
    await painel(C); await pn.locator(".pa-sec textarea").first().click(); await pn.locator(".pa-sec textarea").first().fill("Pedir a certidão");
    const quem = pn.locator(`.pa-sec .pcl-seg [data-id="${AMANDA}"]`); if(!/\bon\b/.test(await quem.getAttribute("class") || "")) await quem.click();
    const btAm = pn.locator('.pa-sec [data-pc="pa-dia"]', { hasText: "Amanhã" }), dAm = await btAm.getAttribute("data-data"); await btAm.click(); await pn.locator('.pa-sec [data-pc="anotar"]').click(); await p.waitForTimeout(1000);
    const t = T.andamento_tarefas.filter(t => t.caso_id === C.k.id);
    conf(`${nome} · no caso sem data, o + Tarefa grava a data e a pessoa, e a anotação as exibe`, t.some(x => x.lembrar_em === dAm && x.colaborador_id === AMANDA) && new RegExp(`Concluir em ${dAm.slice(8,10)}/${dAm.slice(5,7)}`).test(await pn.locator(".anots").innerText()));
    // a tarefa do To Do
    const cartao = pn.locator(".an-tq"), kB = () => T.casos.find(x => x.id === B.k.id), quemB = () => T.atribuicoes.filter(x => x.caso_id === B.k.id).map(x => x.colaborador_id).sort().join();
    const toca = async (l, ms = 900) => { await l.click(); await p.waitForTimeout(ms); };
    const nada = T.andamento_tarefas.length;
    await painel(B); let tx = await cartao.first().innerText();
    conf(`${nome} · a data do To Do é uma tarefa na última anotação da equipe, com a resposta dentro`, await cartao.count() === 1 && /Tarefa aberta · To Do/.test(tx) && tx.includes("Veio do To Do. Leia todas as anotações.") && tx.includes("Aguardar a carta") && tx.includes("Ok") && tx.includes(`Concluir em ${dm(3)}`) && await cartao.locator('.an-m .an-avm[title^="Amanda"]').count() === 1);
    await toca(cartao.locator('[data-a="quem"]'), 100); if(FOTOS) await pn.screenshot({ path: path.join(FOTOS, `${nome}-atribuir.png`) });
    await toca(cartao.locator(`[data-a="para"][data-p="${PAULO}"]`)); const duas = quemB();
    await toca(cartao.locator(`[data-a="para"][data-p="${AMANDA}"]`));
    conf(`${nome} · Alterar troca a pessoa sem fechar as opções`, duas.split(",").length === 2 && quemB() === PAULO && await cartao.locator(".an-quem").isVisible());
    await toca(cartao.locator(`[data-a="para"][data-p="${PAULO}"]`)); conf(`${nome} · a última pessoa não sai`, quemB() === PAULO);
    await toca(cartao.locator(`[data-a="para"][data-p="${AMANDA}"]`)); await toca(p.locator("#aviso button, .aviso button", { hasText: "Desfazer" }).first());
    conf(`${nome} · Desfazer devolve a atribuição`, quemB() === PAULO);
    // F1399 · abrir o Reagendar não grava nada (o campo de data do iPhone gravava hoje); o dia se escolhe no calendário do CRM
    const de0 = kB().prazo, longe = await p.evaluate(() => { const d = new Date(hoje() + "T12:00:00"); d.setMonth(d.getMonth() + 1, 10); return d.toLocaleDateString("sv"); }); await toca(cartao.locator('[data-a="reagendar"]')); if(FOTOS) await cartao.first().screenshot({ path: path.join(FOTOS, `${nome}-reagendar.png`) });
    const cal = cartao.locator(".an-reag .mcal"), cabe = await cal.evaluate(m => { const c = m.closest(".an-tq").getBoundingClientRect(); return [...m.querySelectorAll("button")].every(b => { const r = b.getBoundingClientRect(); return r.right <= c.right && r.height >= 28; }); });
    conf(`${nome} · Reagendar abre o calendário sem gravar e sem campo de data do aparelho`, kB().prazo === de0 && cabe && await cartao.locator('.an-reag input:not(.mcal-tx)').count() === 0);
    await p.evaluate(id => anRefazer(D.casoPorId.get(id)), B.k.id); conf(`${nome} · a tela redesenhada mantém o calendário aberto`, await cal.isVisible());
    if(de0.slice(0, 7) !== longe.slice(0, 7)) await toca(cal.locator('[data-nav="1"]'), 100); await toca(cal.locator(`[data-d="${longe}"]`));
    conf(`${nome} · o dia tocado no calendário é o gravado, e o calendário fecha`, kB().prazo === longe && await cal.count() === 0);
    await toca(cartao.locator('[data-a="reagendar"]'), 100); await toca(cartao.locator('[data-a="data"]', { hasText: "+7 dias" })); const d7 = kB().prazo;
    conf(`${nome} · Reagendar muda a data do caso, que a ponte leva ao To Do`, d7 > iso(5) && (await cartao.first().innerText()).includes(`Concluir em ${d7.split("-").reverse().join("/").slice(0, d7.slice(0, 4) === iso(0).slice(0, 4) ? 5 : 10)}`));
    await toca(cartao.locator('[data-a="responder"]'), 100); await cartao.locator(".an-campo input").fill("Carta recebida"); await toca(cartao.locator('[data-a="enviar"]'));
    const rp = T.andamentos.find(x => x.texto === "Carta recebida"), ori = T.andamentos.find(x => x.caso_id === B.k.id && x.texto === "Aguardar a carta");
    conf(`${nome} · Responder grava ligado à anotação e aparece na tarefa`, rp && rp.responde_a === ori.id && (await cartao.first().innerText()).includes("Carta recebida"));
    await toca(cartao.locator('[data-a="concluir"]'), 300); await p.locator("#modal .td-px", { hasText: "+30" }).click(); await toca(p.locator("#modal button", { hasText: "Concluir" }).last());
    conf(`${nome} · Concluir com próximo passo leva a mesma tarefa à data nova`, kB().prazo > iso(25) && await cartao.count() === 1 && T.andamentos.some(x => x.caso_id === B.k.id && x.texto === "✔ Concluído"));
    await toca(cartao.locator('[data-a="concluir"]'), 300); await p.locator("#modal [data-pcm=resultado]").fill("Carta conferida"); await toca(p.locator("#modal button", { hasText: "Concluir" }).last());
    conf(`${nome} · Concluir sem próximo passo tira a data, e a tarefa sai antes da ponte`, kB().prazo === null && kB().ronda.despacho.concluido === true && kB().todo_prazo === iso(3) && await cartao.count() === 0 && T.andamentos.some(x => x.texto === "✔ Carta conferida" && x.responde_a === ori.id));
    await toca(p.locator("#aviso button, .aviso button", { hasText: "Desfazer" }).first());
    conf(`${nome} · Desfazer a conclusão devolve a data e o cartão`, !!kB().prazo && await cartao.count() === 1);
    conf(`${nome} · nada foi gravado como tarefa no banco`, T.andamento_tarefas.length === nada);
    await painel(F, "fatal"); const ct = await cartao.allInnerTexts(), todoF = cartao.filter({ hasText: "To Do" });
    conf(`${nome} · com prazo fatal no caso, a data do To Do não oferece Reagendar nem Concluir`, ct.length === 2 && await todoF.locator('[data-a="concluir"],[data-a="reagendar"]').count() === 0);
    // F1393 · atribuído no To Do e sem data: alterável, sem contar como tarefa aberta
    const kS = T.casos.find(x => x.id === S.k.id), quemS = () => T.atribuicoes.filter(x => x.caso_id === S.k.id).map(x => x.colaborador_id).sort().join();
    await painel(S); tx = await cartao.first().innerText();
    conf(`${nome} · atribuição sem data: cartão sob a anotação, sem aviso, Concluir nem conta de tarefa aberta`, await cartao.count() === 1 && /Tarefa encerrada no To Do\.\s+Atribuído a/.test(tx) && !/Veio do To Do|Concluir|Responder/.test(tx) && !/tarefa aberta/i.test(await pn.locator(".pa-sec").innerText()) && await pn.locator('.an-lks [data-a="responder"]').count() === 1);
    await toca(cartao.locator('[data-a="quem"]'), 100); await toca(cartao.locator(`[data-a="para"][data-p="${PAULO}"]`)); await toca(cartao.locator(`[data-a="para"][data-p="${AMANDA}"]`));
    conf(`${nome} · Alterar troca a pessoa no caso sem data`, quemS() === PAULO);
    await toca(cartao.locator('[data-a="reagendar"]'), 100); await toca(cartao.locator('[data-a="data"]', { hasText: "+7 dias" }));
    conf(`${nome} · Definir prazo grava a data do caso e abre a tarefa do To Do`, kS.prazo > iso(5) && /Tarefa aberta · To Do/.test(await cartao.first().innerText()) && T.andamento_tarefas.length === nada);
    await toca(p.locator("#aviso button, .aviso button", { hasText: "Desfazer" }).first()); conf(`${nome} · Desfazer retira a data, no banco e no cartão`, !kS.prazo && (await cartao.allInnerTexts()).join().includes("Tarefa encerrada no To Do"));
    // tarefa do CRM: o mesmo Alterar
    await painel(A); conf(`${nome} · o aviso do To Do não aparece na tarefa do CRM`, !/Veio do To Do/.test(await pn.innerText())); await toca(cartao.locator('[data-a="quem"]'), 100); await toca(cartao.locator(`[data-a="para"][data-p="${PAULO}"]`));
    conf(`${nome} · Alterar vale também para a tarefa do CRM`, T.andamento_tarefas.filter(x => x.caso_id === A.k.id).map(x => x.colaborador_id).sort().join() === [PAULO, AMANDA].sort().join());
    Object.assign(kB(), { prazo: iso(3), ronda: {} }); T.andamentos.splice(0, T.andamentos.length, ...T.andamentos.filter(x => !(x.caso_id === B.k.id && /^✔ |Carta recebida/.test(x.texto))));
    T.atribuicoes.splice(0, T.atribuicoes.length, ...T.atribuicoes.filter(x => ![B.k.id, S.k.id].includes(x.caso_id)), { caso_id: S.k.id, colaborador_id: AMANDA }, { caso_id: B.k.id, colaborador_id: AMANDA });
    T.andamento_tarefas.splice(0, T.andamento_tarefas.length, ...T.andamento_tarefas.filter(x => !(x.caso_id === A.k.id && x.colaborador_id === PAULO)));
    await p.reload(); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    // a data do To Do continua no CRM sem o cartão do painel
    await p.evaluate(() => { fecharPainelCli(); irPara("planejado"); }); await p.waitForTimeout(900); if(FOTOS) await p.screenshot({ path: path.join(FOTOS, `${nome}-lista.png`) });
    conf(`${nome} · o caso do To Do sem tarefa segue na lista`, await p.locator(`#conteudo-meio .cartao[data-cli="${B.c.id}"]`).count() >= 1);
    await p.evaluate(async ([c, k]) => { await abrirFicha(c); casoSel = k; abaAtiva = 2; repintarFicha(); }, [B.c.id, B.k.id]); await p.waitForTimeout(1000);
    const li = await p.locator(".tq").first().innerText().catch(() => ""); if(FOTOS) await p.screenshot({ path: path.join(FOTOS, `${nome}-caso.png`) });
    conf(`${nome} · dentro do caso, Prazos e tarefas traz a data do To Do`, /To Do/.test(li) && li.includes(br(3).slice(0, 5)));
    T.andamento_tarefas.splice(0, T.andamento_tarefas.length, ...T.andamento_tarefas.filter(x => x.caso_id !== C.k.id));
    await p.context().close();
  }
  conf("nenhum erro na página", !erros.length); if(erros.length) console.log(erros);
  await nav.close(); s.close();
  console.log(`${ok.filter(Boolean).length} de ${ok.length}`); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
