// F1389 · as telas que ainda tinham desenho próprio de anotação passam ao componente único: Primeiro atendimento, quadro do pré-caso,
// Análise de Direito, Anotações do Cadastro, anotações rápidas, Aposentadorias futuras e o painel do cliente sem caso
// Dados fictícios. Uso: node f1389.js   (FOTOS=pasta grava as imagens)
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

const atend = (...ns) => ({ atendimento: ns }), nota = (n, h, texto, o = {}) => ({ em: ts(n, h), quem: "Paulo", autor_id: PAULO, texto, ...o }), DELA = { quem: "Amanda", autor_id: AMANDA };
// pré-caso com andamento do To Do, anotação da ficha que já virou andamento, pergunta da colega e um Ok
const n1 = nota(-1, "09:00", "Trouxe a carteira de trabalho antiga", DELA);
const c1 = cli("Cliente Teste", { campos: atend(n1, nota(-1, "09:30", "Ok", { ref: n1.em }), nota(0, "09:00", "Pedir o PPP da usina", { urgente: true }), nota(0, "10:00", "Repetida no andamento"), nota(-9, "10:00", "Primeiro contato", DELA)) });
const k1 = caso(c1, { pre_caso: true, fase: "escritorio", origem_lista: "🙋 Escritório", precaso: { id: "pc_1", especie: "Aposentadoria por idade" } });
and(k1, 0, "Repetida no andamento", { h: "10:01" }); and(k1, -2, "Quer se aposentar por idade. (P): Ok", { origem: "todo", autor_id: AMANDA });
// sem caso: anotações rápidas
const c2 = cli("Cliente Teste Rapidas", { campos: atend(nota(-1, "10:00", "Laudo novo entregue", { origem: "rapida" }), nota(-2, "10:00", "Pediu retorno", { ...DELA, origem: "rapida" })) }); caso(c2, { beneficio: "Aposentadoria por tempo de contribuição da pessoa com deficiência" });
const c3 = cli("Cliente Teste Sem Caso", { campos: atend(nota(-1, "10:00", "Perguntou sobre pensão", DELA)) });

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
  const tx = async l => (await l.innerText()).replace(/\s+/g, " ").trim(), foto = async (l, n) => { if(FOTOS) await l.screenshot({ path: path.join(FOTOS, n + ".png") }); };
  const campos = c => T.clientes.find(x => x.id === c.id).campos.atendimento;
  // o que toda tela tem de ter: o componente, o avatar, o recuo do Ok, a ordem decrescente e nenhum desenho antigo ao lado
  const vale = async (tela, l) => { const t = await tx(l), d = await l.locator(".an-dia").evaluateAll(x => x.map(e => e.dataset.dia));
    conf(tela + " · componente único: avatar, dias em ordem decrescente e o Ok recuado sob a anotação", await l.locator(".an-avf").count() >= 3 && d.join() === [...d].sort().reverse().join() && /antiga ?P ?(\d\d:\d\d ?)?Ok/.test(t)
      && await l.locator(".an-fl", { hasText: "carteira de trabalho antiga" }).count() === 1 && await l.locator(".an-rp").count() >= 1);
    conf(tela + " · a anotação que já é andamento aparece uma vez", t.split("Repetida no andamento").length === 2); return t; };
  const responder = async (l, texto) => { await l.locator("[data-a=responder]").first().click(); await l.locator(".an-campo input").first().fill(texto); await l.locator(".an-campo input").first().press("Enter"); await l.page().waitForTimeout(900); };
  for(const [nome, vp, cel] of [["computador", { width: 1440, height: 1100 }, false], ["celular", { width: 390, height: 844 }, true]]){
    const p = await abrir(vp, cel), larg = async (tela, l) => { const fora = await l.evaluate(r => { const m = Math.min(innerWidth, r.getBoundingClientRect().right + 8);   // a área de toque do ⋯ passa 6 px da borda do texto
      return [...r.querySelectorAll("*")].filter(e => e.offsetParent && !e.closest(".tl-mais-menu,.sr-only") && e.getBoundingClientRect().right > m).map(e => e.outerHTML.slice(0, 120)); }); conf(`${nome} · ${tela} · nada sai da largura ${fora[0] || ""}`, !fora.length); };
    const an = pre => p.locator(`.anots[data-an^="${pre}-"]:visible`).first();
    // Primeiro atendimento: gaveta e quadro do pré-caso
    await p.evaluate(i => { abaAtiva = 0; return abrirFicha(i); }, c1.id); await p.waitForTimeout(700);
    await p.evaluate(i => { const d = document.createElement("div"); d.id = "zz-atend"; d.className = "caixa-atend"; d.style.cssText = "position:fixed;inset:0;z-index:40;background:#fff;overflow:auto;padding:16px"; d.innerHTML = conversaAtendimento(D.cliPorId.get(i)); document.body.appendChild(d); d.querySelectorAll("details:not(.tl-mais)").forEach(x => x.open = true); }, c1.id);
    let l = an("atend"); const t1 = await vale(nome + " · Primeiro atendimento", l); await foto(p.locator("#zz-atend"), nome + "-atendimento"); await larg("Primeiro atendimento", l);
    conf(nome + " · Primeiro atendimento · as do To Do na mesma lista, sem bloco separado", /aposentar por idade\. ?P ?Ok/.test(t1) && !/Do Microsoft To Do/.test(await tx(p.locator("#zz-atend"))));
    if(!cel){
      await responder(l.locator(".an-dia", { hasText: "carteira de trabalho antiga" }), "Agendado para sexta"); const u = campos(c1).slice(-1)[0];
      conf("Primeiro atendimento · a resposta grava na ficha e indica a anotação respondida", u.texto === "Agendado para sexta" && !!u.ref && u.autor_id === PAULO);
      const n = campos(c1).length; await p.evaluate(i => { const c = D.cliPorId.get(i); c.campos.atendimento.push({ em: new Date().toISOString(), quem: "Amanda", autor_id: "33333333-3333-3333-3333-333333333333", texto: "Escrita no intervalo" }); }, c1.id);
      await p.locator("#aviso button", { hasText: "Desfazer" }).click(); await p.waitForTimeout(700);
      conf("Desfazer tira apenas a resposta e preserva a anotação escrita no intervalo", campos(c1).length === n && !campos(c1).some(x => x.texto === "Agendado para sexta") && campos(c1).some(x => x.texto === "Escrita no intervalo"));
      await p.evaluate(async i => { const c = D.cliPorId.get(i); c.campos.atendimento = c.campos.atendimento.filter(x => x.texto !== "Escrita no intervalo"); await api(`/rest/v1/clientes?id=eq.${i}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ campos: c.campos }) }); }, c1.id);
      const mi = await p.evaluate(() => [...document.querySelectorAll('#zz-atend .an-fl, #zz-atend .an-dia')].map(e => ({ t: e.textContent, m: [...e.querySelectorAll(".tl-mais-it")].map(b => b.textContent.trim()).join() })));
      conf("⋯ · Editar e Apagar na minha anotação da ficha; na da colega, não", mi.some(x => /PPP da usina/.test(x.t) && /Editar,Apagar/.test(x.m)) && !mi.some(x => /^.{0,6}Quer se aposentar/.test(x.t) && /Apagar/.test(x.m)));
    }
    await p.evaluate(() => document.getElementById("zz-atend").remove());
    // Análise de Direito e Anotações do Cadastro
    await p.evaluate(m => { if(m) celCadIr("mais"); subCad = "direito"; repintarFicha(); }, cel); await p.waitForTimeout(500);
    l = an("dir"); await l.scrollIntoViewIfNeeded(); await vale(nome + " · Análise de Direito", l); await larg("Análise de Direito", l); await foto(p.locator(".ad-q-anot"), nome + "-direito");
    await p.evaluate(() => irSubCad("anotacoes")); await p.waitForTimeout(500);
    l = an("cad"); await l.scrollIntoViewIfNeeded(); const t2 = await tx(l); await larg("Anotações do Cadastro", l); await foto(l, nome + "-cadastro");
    conf(nome + " · Anotações do Cadastro · selo Urgente; o campo do checklist abre pelo ⋯ e permanece na anotação que já tem itens", /Urgente/.test(t2) && await l.locator('input[id^="nck-"]:visible').count() === (cel ? 1 : 0));
    if(!cel){ const m = l.locator(".an-fl", { hasText: "PPP da usina" }); await m.locator(".an-mais summary").click(); await m.locator(".tl-mais-it", { hasText: "Checklist" }).click(); await l.locator("#nck-2").fill("ligar na usina"); await l.locator("#nck-2").press("Enter"); await p.waitForTimeout(700);
      conf("Anotações do Cadastro · o item do checklist grava na anotação certa", campos(c1)[2].checklist[0].t === "ligar na usina" && /ligar na usina/.test(await tx(an("cad")))); }
    // anotações rápidas
    await p.evaluate(async i => { await abrirFicha(i); verRapidas(i); }, c2.id); await p.waitForTimeout(500);
    l = an("rpp"); conf(nome + " · Anotações rápidas · componente único, com Distribuir sob cada anotação", await l.locator(".an-dia").count() === (cel ? 1 : 2) && await l.locator("button", { hasText: "Distribuir" }).count() === (cel ? 1 : 2)); await larg("Anotações rápidas", l); await foto(p.locator("#modal .modal-cx"), nome + "-rapidas");
    if(!cel){ await l.locator("button", { hasText: "Distribuir" }).first().click(); await p.waitForTimeout(1000); conf("Anotações rápidas · Distribuir leva a anotação da linha ao caso", T.andamentos.some(a => /Laudo novo entregue/.test(a.texto)) && !!campos(c2)[0].distribuida && !campos(c2)[1].distribuida); }
    await p.evaluate(() => fecharCaixa());
    // aposentadorias futuras
    await p.evaluate(async i => { await abrirFicha(i); D.cliPorId.get(i).campos.precasos = [{ id: "pc_z", especie: "B41", so_lembrete: true }]; caixa(conteudoAposFuturas(D.cliPorId.get(i))); }, c3.id); await p.waitForTimeout(400);
    l = an("afp"); conf(nome + " · Aposentadorias futuras · componente único", /Perguntou sobre pensão/.test(await tx(l))); await foto(p.locator("#modal .modal-cx"), nome + "-futuras");
    if(!cel){ await responder(l, "Orientada"); conf("Aposentadorias futuras · a resposta aparece na janela aberta", /Orientada/.test(await tx(an("afp")))); }
    await p.context().close();
  }
  conf("a resposta Ok do mesmo dia não é tratada como repetição", await (async () => { const p = await abrir({ width: 1200, height: 900 }), v = await p.evaluate(() => notasSemRepeticao([{ em: "2026-12-01T10:00:00Z", quem: "Paulo", texto: "Ok, pedir o laudo" }, { em: "2026-12-01T11:00:00Z", quem: "Paulo", texto: "Ok", ref: "x" }]).length); await p.context().close(); return v === 2; })());
  conf("nenhum erro na página", !erros.length); if(erros.length) console.log(erros);
  console.log(`${ok.filter(Boolean).length}/${ok.length} passaram`); await nav.close(); s.close(); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(String(e).slice(0, 1500)); process.exit(1); });
