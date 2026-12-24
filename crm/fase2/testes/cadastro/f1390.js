// F1390 · uniformidade: o campo de escrever, o botão, o título e a lista de anotações são os MESMOS em todas as telas do CRM.
// Mede cada tela no computador e no celular e compara com o painel lateral, que é o modelo. Depois confere a gravação e o teclado.
// Dados fictícios. Uso: node f1390.js   (FOTOS=pasta grava as imagens; VP=pc ou VP=cel roda só um dos tamanhos)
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

const c1b = cli("Cliente Teste"), k1b = caso(c1b, { prazo: iso(6) });
T.atribuicoes.push({ caso_id: k1b.id, colaborador_id: PAULO });
// hoje: informação da Amanda pelo To Do, com o Ok do Paulo no mesmo texto
and(k1b, 0, "Benefício solicitado, em análise. (000000 - protocolo). (P): Ok.", { autor_id: AMANDA, origem: "todo", criado_em: ts(0, "09:00") });
const perg = and(k1b, 0, "A cliente pode comparecer em Matão?", { h: "10:00" });
and(k1b, 0, "Ela prefere Taquaritinga.", { h: "11:00", autor_id: AMANDA, responde_a: perg.id });
T.zap_conversas.push({ id: "d0000000-0000-4000-8000-000000000001", telefone: "5500000000011", chave: "00000011", nome_perfil: "Cliente Teste", cliente_id: c1b.id, atendente_id: null, status: "aberta", nao_lidas: 0, ultima_em: ts(0), ultimo_texto: "oi" });
const nTq = and(k1b, -2, "Pedir o CNIS atualizado", { h: "15:00" }), tA = tarefa(nTq, AMANDA, iso(5));
for(const [n, h, x, q] of [[-2, "16:00", "Pedi pelo Meu INSS", AMANDA], [-1, "09:00", "Certo", PAULO], [-1, "10:00", "Saiu com pendência em 2019", AMANDA], [-1, "11:00", "Vamos corrigir o vínculo", PAULO]]) and(k1b, n, x, { h, autor_id: q, responde_a: nTq.id });
const nV = and(k1b, -8, "Ligar para a empresa e pedir o PPP", { autor_id: AMANDA }); const tV = tarefa(nV, PAULO, iso(-3), { atribuido_por: AMANDA });
const nF = and(k1b, -20, "Conferir a procuração", {}); tarefa(nF, RECEP, iso(-18), { concluida_em: ts(-19, "14:00") });
and(k1b, -9, "Exigência cumprida pelo Meu INSS.", { autor_id: AMANDA });
and(k1b, -10, "Conferido o portal: sem novidade", { autor_id: ROBO }); and(k1b, -11, "Conferida a pasta do Drive", { autor_id: ROBO });
and(k1b, -12, "Imprimir a carta. (ME): Ok, pronto. (P): Avisado. (x): isto fica", { origem: "todo" });
and(k1b, -30, Array.from({ length: 14 }, (_, i) => `Linha ${i + 1} do atendimento, com o número 0000000-00.2026.4.03.0000`).join("\n"), {});
and(k1b, -40, "Documentos recebidos.", {}); and(k1b, -41, "Primeiro contato.", {});
// pré-caso, cliente sem caso, futura
const c2b = cli("Cliente Teste Pre"), k2b = caso(c2b, { pre_caso: true, fase: "escritorio", origem_lista: "🙋 Escritório", precaso: { id: "pc_2", especie: "Aposentadoria por idade" } });
tarefa(and(k2b, -1, "Pedir as carteiras de trabalho", {}), PAULO, iso(1));
const c3b = cli("Cliente Teste Sem Caso", { campos: { atendimento: [{ em: ts(-1), quem: "Amanda", autor_id: AMANDA, texto: "Perguntou sobre pensão" }] } });
const c4b = cli("Cliente Teste Futura");
T.lembretes.push({ id: "l0000000-0000-4000-8000-000000000001", cliente_id: c4b.id, tipo: "aposentadoria_futura", titulo: "Aposentadoria por idade", ativo: true, proximo_em: iso(340), todo_prazo: iso(30),
  detalhes: { anotacoes: [{ data: iso(-3), texto: "Segue trabalhando registrado. (P): Ok" }] }, crm: { etapa: "analisado", data_direito: iso(400) } });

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
    const p = await abrir(vp, cel);
    const medidas = {};
    // o que cada tela tem de ter igual ao modelo: campo, caixa do campo, botão e letra da lista
    const pega = async (tela, sel) => { const l = p.locator(sel).filter({ visible: true }).first(); await l.waitFor(); await l.scrollIntoViewIfNeeded(); await l.evaluate(r => { document.activeElement?.blur(); [...r.querySelectorAll("textarea")].find(e => /^Escrever/.test(e.placeholder) && e.offsetParent)?.scrollIntoView({ block: "center" }); }); await p.waitForTimeout(350);
      if(FOTOS) await l.screenshot({ path: path.join(FOTOS, nome + "-" + tela + ".png") });
      medidas[tela] = await l.evaluate(r => { const vis = e => e.offsetParent, S = getComputedStyle, H = e => Math.round(e.getBoundingClientRect().height);
        const tas = [...r.querySelectorAll("textarea")].filter(e => vis(e) && !e.closest(".anots")), ta = tas.find(e => /^Escrever/.test(e.placeholder));
        if(!ta) return { faltou: "campo Escrever", lista: "" };
        const bt = [...r.querySelectorAll("button")].filter(e => vis(e) && !e.closest(".anots") && e.innerText.trim() === "Anotar");
        let cx = ta; while(cx && cx !== r && !(parseFloat(S(cx).borderTopWidth) && parseFloat(S(cx).borderLeftWidth))) cx = cx.parentElement;
        const t = S(ta), b = bt[0] && S(bt[0]), c = S(cx), li = r.querySelector(".anots .an-tx, .anots .an-fl"), R = ta.getBoundingClientRect(), B = bt[0]?.getBoundingClientRect();
        return { convite: ta.placeholder, rotulo: ta.getAttribute("aria-label") || "", botoes: bt.length, aoLado: !!B && B.left >= R.right - 1 && Math.abs((B.top + B.bottom) / 2 - (R.top + R.bottom) / 2) <= 6, dentro: !!B && B.right <= innerWidth,
          titulos: [...r.querySelectorAll("h1,h2,h3,h4,summary,.db-tit,.pa-tit,.ppz-tit")].filter(vis).map(e => e.innerText.trim()),
          toque: document.elementFromPoint((R.left + R.right) / 2, (R.top + R.bottom) / 2) === ta, campo: [H(ta), t.fontSize, t.color, t.backgroundColor].join(" "), caixa: [c.borderTopColor, c.borderTopWidth, c.borderTopLeftRadius, c.backgroundColor].join(" "),
          botao: bt[0] ? [H(bt[0]), b.fontSize, b.fontWeight, b.backgroundColor, b.color, b.borderTopLeftRadius].join(" ") : "", lista: li ? [S(li).fontSize, S(li).lineHeight, S(li).color].join(" ") : "" }; }); };
    const vai = async (n, f) => { try{ await f(); }catch(e){ conf(`${nome}, ${n}: a tela abriu (${String(e).slice(0, 160)})`, false); } };
    await vai("caso", async () => { await p.evaluate(async ([c, k]) => { await abrirFicha(c); casoSel = k; abaAtiva = 2; repintarFicha(); }, [c1b.id, k1b.id]); await p.waitForTimeout(900); await pega("caso", ".db-desp"); });
    if(cel){ await p.tap("#and-texto"); await p.waitForTimeout(300); conf("cel: o toque abre o campo do caso e não aciona o botão que surge sob o dedo", await p.evaluate(() => !!document.querySelector(".esc-v12.esc-aberto") && document.activeElement.id === "and-texto" && !document.querySelector("#pc-itens"))); }
    await vai("precaso", async () => { await p.evaluate(([c, k]) => abrirPreCasoDe(c, k), [c2b.id, "pc_2"]); await p.waitForTimeout(900); await pega("precaso", ".db-desp"); });
    await vai("painel", async () => { await p.evaluate(cid => { fecharFicha(false); const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = cid; document.body.appendChild(el); abrirPainelCli(el); }, c1b.id); await p.waitForTimeout(900); await pega("painel", "#pcli .pa-sec"); await p.evaluate(() => fecharPainelCli && fecharPainelCli()).catch(()=>{}); });
    await vai("janela", async () => { await p.evaluate(cid => { const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = cid; document.body.appendChild(el); abrirPainelCli(el); }, c1b.id); await p.locator("#pcli .anots [data-a=concluir]").first().click(); const b = p.locator("#pcm-ok"); await b.waitFor(); await p.waitForTimeout(250);
      conf(`${nome}: a janela de concluir a tarefa abre acima do painel lateral`, await b.evaluate(e => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === e; }));
      await p.locator("#modal button", { hasText: /^Cancelar$/ }).first().click(); await p.waitForTimeout(200); await p.evaluate(() => fecharPainelCli()); });
    await vai("atend", async () => { await p.evaluate(i => { abaAtiva = 0; return abrirFicha(i); }, c1.id); await p.waitForTimeout(700);
      await p.evaluate(i => { const d = document.createElement("div"); d.id = "zz"; d.style.cssText = "position:fixed;inset:0;z-index:40;background:#fff;overflow:auto;padding:16px"; d.innerHTML = conversaAtendimento(D.cliPorId.get(i)); document.body.appendChild(d); }, c1.id); await pega("atend", "#zz"); await p.evaluate(() => document.getElementById("zz").remove()); });
    await vai("direito", async () => { await p.evaluate(m => { if(m) celCadIr("mais"); subCad = "direito"; repintarFicha(); }, cel); await p.waitForTimeout(500); await pega("direito", ".ad-q-anot"); });
    await vai("cadastro", async () => { await p.evaluate(() => irSubCad("anotacoes")); await p.waitForTimeout(500); await pega("cadastro", ".mesa-bloco:has(#at-nota)"); });
    await vai("consid", async () => { await p.evaluate(i => { const d = document.createElement("div"); d.id = "zz"; d.style.cssText = "position:fixed;inset:0;z-index:40;background:#fff;overflow:auto;padding:16px"; d.innerHTML = caixaConsideracoes(D.cliPorId.get(i)); document.body.appendChild(d); }, c1.id); await pega("consid", "#zz"); await p.evaluate(() => document.getElementById("zz").remove()); });
    await vai("rapidas", async () => { await p.evaluate(async i => { await abrirFicha(i); verRapidas(i); }, c2.id); await p.waitForTimeout(500); await pega("rapidas", "#modal .modal-cx"); await p.evaluate(i => anotacaoRapida(null, i), c2.id); await p.waitForTimeout(400); await pega("rapidanova", "#modal .modal-cx"); await p.evaluate(() => fecharCaixa()); });
    await vai("futuras", async () => { await p.evaluate(async i => { await abrirFicha(i); D.cliPorId.get(i).campos.precasos = [{ id: "pc_z", especie: "B41", so_lembrete: true }]; caixa(conteudoAposFuturas(D.cliPorId.get(i))); }, c3.id); await p.waitForTimeout(400); await pega("futuras", "#modal .modal-cx"); await p.evaluate(() => fecharCaixa()); });
    await vai("unidade", async () => { await p.evaluate(i => abrirFicha(i), c4b.id); await p.waitForTimeout(900); await pega("unidade", ".un-notas"); });
    await vai("prazo", async () => { await p.evaluate(async ([c, a]) => { await abrirFicha(c); casoSel = null; abaAtiva = 5; repintarFicha(); }, [c1b.id, nTq.id]); await p.waitForTimeout(500); await p.locator(".pzc-lin[data-data] .pzc-abrir").first().click(); await p.waitForSelector("#painel-prazo.aberto"); await p.waitForTimeout(900); await pega("prazo", "#painel-prazo.aberto, #painel-prazo-esq"); });
    // F1395 · o painel do cliente no WhatsApp: Fazer anotação abre o campo dentro do cartão do caso
    await vai("whatsapp", async () => { await p.evaluate(() => { document.getElementById("painel-prazo")?.classList.contains("aberto") && document.querySelector("#painel-prazo .pp-fechar, #painel-prazo [aria-label=Fechar]")?.click(); fecharFicha(false); zapFiltro = "sem"; irPara("whatsapp"); }); await p.waitForSelector(".zap-conv"); await p.evaluate(() => abrirConversa(zapConvs[0].id)); await p.waitForTimeout(700);
      if(cel) await p.evaluate(() => { if(!document.getElementById("zap-painel").getClientRects().length) document.querySelector(".zt-info").click(); }); await p.evaluate(k => zpNotasVer(k, true), k1b.id); await p.waitForTimeout(900); await pega("whatsapp", `.zp-caso[data-caso="${k1b.id}"]`); await p.evaluate(() => irPara("meudia")); });
    if(process.env.VER) console.log(JSON.stringify(medidas, null, 1));
    const { rapidas, ...telas } = medidas, M = medidas.painel, nomes = Object.keys(telas);
    conf(`${nome}: as doze telas com campo foram medidas (${nomes.length})`, nomes.length === 12 && nomes.every(n => !telas[n].faltou));
    const fora = f => nomes.filter(n => !f(telas[n]));
    for(const [q, f] of [["mesma altura, letra e cor no campo", m => m.campo === M.campo], ["mesmo botão Anotar", m => m.botao === M.botao && m.botoes === 1], ["botão ao lado do campo, dentro da tela, e nada cobre o campo ao toque", m => m.aoLado && m.dentro && m.toque],
      ["mesma caixa em volta (traço, canto e fundo)", m => m.caixa.replace(/^rgb\([^)]*\) /, "") === M.caixa.replace(/^rgb\([^)]*\) /, "")], ["convite \"Escrever…\" com o mesmo nome para o leitor de tela", m => m.convite === m.rotulo + "…"],
      ["mesma letra na lista", m => !m.lista || m.lista === M.lista], ["título Anotações", m => m.titulos.some(t => /^Anota(ções|ção rápida)/.test(t)) || m.convite === "Escrever no atendimento…" || m.titulos[0] === "Caso 1"]])
      { const x = fora(f); conf(`${nome}: ${q}${x.length ? " · fora: " + x.map(n => n + " " + JSON.stringify(telas[n])).join(" | ").slice(0, 400) : ""}`, !x.length); }
    conf(`${nome}: o campo tem ${cel ? "44 px e letra de 16 px (o iPhone não amplia a tela)" : "32 px"}`, M.campo.startsWith(cel ? "44 16px" : "32 14px"));
    // F1391 · o campo ABERTO do caso é o do painel lateral (Paulo, 21.12.2026): mesmos controles, medidas e ordem, com e sem + Tarefa; a mais, o microfone e o Mais
    const toca = async l => { await l.scrollIntoViewIfNeeded(); cel ? await l.tap() : await l.click(); await p.waitForTimeout(250); };
    const aberto = sel => p.locator(sel).evaluate(r => [...r.querySelectorAll(":scope > .an-esc textarea, button, .pcl-rot, .pa-res, input")].filter(e => e.offsetParent && !e.closest(".pa-lista") && !e.matches(".esc-mais-bt,.esc-grav") && (e.tagName !== "SPAN" || e.innerText.trim()))
      .map(e => { const S = getComputedStyle(e), R = e.getBoundingClientRect(); return [e.tagName, e.placeholder || e.innerText.trim(), e.matches(".pa-res") ? "" : Math.round(R.height), S.fontSize, S.fontWeight, S.color, S.backgroundColor, S.borderTopLeftRadius, S.borderTopWidth, S.paddingLeft].join(" "); }));
    const PN = "#pcli .pa-sec", CS = ".escrever.esc-v12", ver = async (qual, sel) => { const r = {};
      await toca(p.locator(sel + " .an-esc textarea")); r.escrevendo = await aberto(sel); if(FOTOS) await p.locator(sel).screenshot({ path: path.join(FOTOS, `${nome}-aberto-${qual}.png`) });
      await p.locator(sel + " .an-esc textarea").evaluate(t => { t.value = "x"; }); await toca(p.locator(sel + " .pcl-seg button").nth(1)); await toca(p.locator(sel + " [data-pc=pa-dia]").nth(1)); r.tarefa = await aberto(sel); if(FOTOS) await p.locator(sel).screenshot({ path: path.join(FOTOS, `${nome}-tarefa-${qual}.png`) });
      await p.locator(sel + " .an-esc textarea").evaluate(t => { t.value = ""; }); return r; };   // F1427 · o card nasce com a primeira letra (sem disparar as sugestões do caso)
    await p.evaluate(() => typeof fecharPrazo === "function" && fecharPrazo()); await p.evaluate(cid => { fecharFicha(false); const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = cid; document.body.appendChild(el); abrirPainelCli(el); }, c1b.id); await p.waitForTimeout(900);
    const noPainel = await ver("painel", PN); await p.evaluate(() => fecharPainelCli());
    await p.evaluate(async ([c, k]) => { await abrirFicha(c); casoSel = k; abaAtiva = 2; if(celular()) celGradeIr?.("esc"); repintarFicha(); }, [c1b.id, k1b.id]); await p.waitForTimeout(900);
    const noCaso = await ver("caso", CS);
    for(const m of ["escrevendo", "tarefa"]){ const x = noCaso[m].filter((l, i) => l !== noPainel[m][i]), y = noPainel[m].filter((l, i) => l !== noCaso[m][i]);
      conf(`${nome}: caso com o campo aberto (${m === "tarefa" ? "+ Tarefa" : "escrevendo"}) igual ao painel lateral, ${noPainel[m].length} controles${x.length || y.length ? " · caso: " + x.join(" | ").slice(0, 300) + " · painel: " + y.join(" | ").slice(0, 300) : ""}`, noPainel[m].length > 2 && !x.length && !y.length); }
    // o + Tarefa grava a tarefa de quem foi marcado, na data marcada, uma vez, e o campo volta à anotação
    const nT = T.andamento_tarefas.length, nA = T.andamentos.length; await p.locator("#and-texto").fill("Juntar o laudo do caso");
    if(cel) await toca(p.locator(CS + " .esc-reg")); else { await p.locator("#and-texto").press("Enter"); } await p.waitForTimeout(900);
    const tn = T.andamento_tarefas.slice(nT);
    conf(`${nome}: no caso, + Tarefa grava uma anotação e as tarefas de quem foi marcado, com a data (${tn.length})`, T.andamentos.length === nA + 1 && T.andamentos.at(-1).texto === "Juntar o laudo do caso" && tn.length > 0 && tn.every(t => t.andamento_id === T.andamentos.at(-1).id && t.lembrar_em > iso(0) && t.caminho === "escrever"));
    conf(`${nome}: depois de gravar, o campo volta à anotação e vazio`, await p.evaluate(() => { const c = document.querySelector(".escrever.esc-v12"), t = document.getElementById("and-texto"); return !c.classList.contains("modo-tf") && !t.value && /^Escrever/.test(t.placeholder) && !lerRascunho(casoSel); }));
    // o que só o caso tem abre no Mais, e o que foi marcado continua dito ao lado dos botões mesmo com o Mais fechado
    await toca(p.locator("#and-texto")); conf(`${nome}: aberto o campo, as opções do caso ficam no Mais`, !await p.locator("#tf-box").isVisible() && !(await p.locator("#esc-frase").innerText()).trim());
    await toca(p.locator(CS + " .esc-mais-bt")); conf(`${nome}: Mais abre Tipo, + Providência e + Prazo fatal`, await p.locator("#tf-box .tipo-mais > summary").isVisible() && await p.locator("#tf-box .esc-tg-pz").isVisible() && await p.locator("#tf-box .tipo-sr").isVisible());
    if(FOTOS) await p.locator(CS).screenshot({ path: path.join(FOTOS, `${nome}-mais-caso.png`) });
    await toca(p.locator("#tf-box .tipo-mais > summary")); if(FOTOS) await p.screenshot({ path: path.join(FOTOS, `${nome}-tipo-caso.png`) });
    conf(`${nome}: o menu Tipo abre inteiro, sem corte`, await p.evaluate(() => { const its = [...document.querySelectorAll("#tf-box .tipo-mais .tl-mais-menu button")].filter(b => b.offsetParent); return its.length > 2 && its.every(b => { b.scrollIntoView({ block: "nearest" }); const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return t === b || b.contains(t); }); }));
    await toca(p.locator("#tf-box .tipo-mais > summary"));
    await toca(p.locator("#tf-box .esc-tg-pz")); if(FOTOS) await p.screenshot({ path: path.join(FOTOS, `${nome}-fatal-caso.png`) }); await toca(p.locator(CS + " .esc-mais-bt")); conf(`${nome}: prazo fatal marcado aparece na frase com o Mais fechado`, !await p.locator("#tf-box").isVisible() && /prazo fatal/.test(await p.locator("#esc-frase").innerText()));
    await toca(p.locator(CS + " .esc-mais-bt")); await toca(p.locator("#tf-box .esc-tg-pz")); await toca(p.locator(CS + " .esc-mais-bt"));
    if(!cel){
      // teclado: Shift+Enter quebra a linha e o campo cresce, Enter grava; vazio avisa; o texto entra na lista da própria tela
      const campo = r => p.locator(`${r} .an-esc textarea`).filter({ visible: true }).first(), lista = r => p.locator(`${r} .anots`).filter({ visible: true }).first();
      const grava = async (tela, r, texto, noBanco, linhas) => { const c = campo(r), h0 = (await c.boundingBox()).height; await c.click(); await c.pressSequentially("Primeira linha"); await p.keyboard.press("Shift+Enter"); await c.pressSequentially(texto);
        const h1 = (await c.boundingBox()).height; conf(`${tela}: Shift+Enter quebra a linha, nada grava e o campo cresce (${Math.round(h0)} para ${Math.round(h1)} px)`, h1 > h0 + 10 && !JSON.stringify(noBanco()).includes(texto));
        await p.keyboard.press("Enter"); await p.waitForTimeout(700);
        const n = JSON.stringify(noBanco()).split(texto).length - 1; conf(`${tela}: Enter grava uma vez (${n})`, n === 1);
        conf(`${tela}: a anotação aparece na lista da própria tela e o campo se esvazia`, (await lista(r).innerText()).includes(texto) && !(await campo(r).inputValue())); };
      const C = i => T.clientes.find(c => c.id === i).campos;
      await p.keyboard.press("Escape"); await p.evaluate(() => typeof fecharPrazo === "function" && fecharPrazo()); 
      await p.evaluate(i => abrirFicha(i), c4b.id); await p.waitForSelector(".un-notas"); await p.waitForTimeout(500);
      await campo(".un-notas").focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(200);
      conf("unidade: Anotar sem texto avisa e não grava", /Escreva a anotação/.test(await p.locator("body").innerText()) && !(C(c4b.id).atendimento || []).length);
      await grava("unidade", ".un-notas", "Texto da unidade", () => C(c4b.id));
      await p.evaluate(async i => { await abrirFicha(i); D.cliPorId.get(i).campos.precasos = [{ id: "pc_z", especie: "B41", so_lembrete: true }]; caixa(conteudoAposFuturas(D.cliPorId.get(i))); }, c3.id); await p.waitForTimeout(300);
      await grava("aposentadorias futuras", "#modal", "Texto da futura", () => C(c3.id)); await p.evaluate(() => fecharCaixa());
      await p.evaluate(async i => { await abrirFicha(i); casoSel = null; abaAtiva = 5; repintarFicha(); }, c1b.id); await p.waitForTimeout(400);
      await p.locator(".pzc-lin[data-data] .pzc-abrir").first().click(); await p.waitForSelector("#painel-prazo.aberto"); await p.waitForTimeout(600);
      await grava("janela do prazo", "#painel-prazo", "Texto do prazo", () => T.andamentos);
    }
    await p.context().close();
  }
  conf(`nenhum erro de página (${erros.join(" | ").slice(0, 200)})`, !erros.length);
  await nav.close(); s.close(); console.log(`\n${ok.filter(Boolean).length} de ${ok.length}`); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(String(e).slice(0, 1500)); process.exit(1); });
