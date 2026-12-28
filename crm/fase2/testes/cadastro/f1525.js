// F1525 · O SELO DA LISTA TROCA O CASO DE LISTA (pedido do Paulo, 28.12.2026: "Onde está escrito Escritório deve ter a opção para eu
// trocar de lista"). Caso comum: move, com Desfazer. Caso em formação: a lista abre a janela do Criar ou da Futura, e a que não cabe diz o
// motivo. Dados fictícios. Uso: node f1525.js
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co", PAULO = FIX.colaboradores[0].id, AMANDA = "33333333-3333-3333-3333-333333333333";
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10), ts = n => `${iso(n)}T12:00:00-03:00`, dm = n => iso(n).slice(5).split("-").reverse().join("/"), br = n => iso(n).split("-").reverse().join("/");
const LONGA = "SenhaFicticiaBemComprida@2026", FOTOS = process.env.FOTOS, ok = [], conf = (n, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + n); };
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
  const c1 = cli("Cliente Teste Comum", "5500000000011"), k1 = caso(c1, { todo_task_id: "tk-1", etapa: "aguardando perícia" });
  const c2 = cli("Cliente Teste Formacao", "5500000000012"), pre = { fase: "escritorio", pre_caso: true, origem_lista: "🙋 Escritório" };
  const k2 = caso(c2, { ...pre, especie: "B31", todo_task_id: "tk-2", precaso: { id: "pc_a1", especie: "Aposentadoria por idade", via: "adm" } });
  const c3 = cli("Cliente Teste Sem Especie", "5500000000013"), k3 = caso(c3, { ...pre, especie: null, beneficio: null, precaso: { id: "pc_b1" } });
  const c4 = cli("Cliente Teste Encerrado", "5500000000014"), k4 = caso(c4, { fase: "encerrado", encerrado_em: ts(-9) });
  return { banco, T, c1, k1, c2, k2, c3, k3, c4, k4 };
};

(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url.split("?")[0]); if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [];
  for(const [nome, vp, cel] of [["pc", { width: 1440, height: 1000 }, false], ["cel", { width: 390, height: 844 }, true]].filter(x => !process.env.VP || x[0] === process.env.VP)){
    const { banco, T, c1, k1, c2, k2, c3, k3, c4 } = montar(), C = (n, v) => conf(`${nome}: ${n}`, v);
    const ctx = await nav.newContext({ viewport: vp, isMobile: cel, hasTouch: cel, deviceScaleFactor: FOTOS ? 2 : 1 });
    await ctx.addInitScript(([u, ss]) => { window._copias = []; Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { _copias.push(t); } } }); localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_painel_cli", "1"); }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco }); await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    ctx.setDefaultTimeout(8000); const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await p.waitForSelector("#app.logado", { timeout: 20000 }); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    const foto = async n => { if(FOTOS) await p.screenshot({ path: path.join(FOTOS, `${nome}-${n}.png`) }); };
    const painel = async c => { await p.evaluate(id => { fecharPainelCli(); const e = document.createElement("div"); e.className = "cartao"; e.dataset.cli = id; document.body.append(e); abrirPainelCli(e); }, c.id); await p.waitForFunction(() => !document.querySelector("#pcli .pa-lista .sk")); await p.waitForTimeout(400); };
    const S = p.locator("#pcli .pcl-lisbt"), M = p.locator("#menu-mover"), toca = l => cel ? l.tap() : l.click();
    const linha = id => T.casos.find(k => k.id === id), item = l => M.locator(`.mm-it[data-l$="${l}"]`), nota = async l => (await item(l).innerText()).replace(/\s+/g, " ").trim();
    const desfaz = async () => { await toca(p.locator("#aviso .aviso-bt")); await p.waitForTimeout(500); };
    // caso comum
    await painel(c1); await foto("1-painel");
    C("o selo é botão, com o nome da lista e o aviso de menu", /^INSS/.test(await S.innerText()) && await S.getAttribute("aria-haspopup") === "menu");
    if(cel){ const d = await S.evaluate(e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2; return [r.top - 9, r.bottom + 9].every(y => document.elementFromPoint(x, y) === e); }); C("a área do toque passa de 40 px", d); }
    await toca(S); await foto("2-menu");
    C("dez listas, com a atual marcada e nenhuma desativada", await M.locator(".mm-it").count() === 10 && /INSS ✓/.test(await M.locator(".atual").innerText()) && !await M.locator("[aria-disabled]").count());
    C("o menu cabe na tela e está acima do painel", await M.evaluate(m => { const r = m.getBoundingClientRect(), i = m.querySelectorAll(".mm-it")[3].getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && m.contains(document.elementFromPoint(i.left + 20, i.top + i.height / 2)); }));
    await p.keyboard.press("Escape"); C("o Esc fecha apenas o menu", !await M.count() && await S.count() === 1);
    await toca(S); await toca(item("Judicial")); await p.waitForTimeout(500); await foto("3-movido");
    C("a escolha move o caso e o selo acompanha", linha(k1.id).mover_para === "👪 Judicial" && linha(k1.id).fase === "judicial" && /^Judicial/.test(await S.innerText()));
    await desfaz(); C("o Desfazer devolve lista, fase e etapa", linha(k1.id).mover_para === null && linha(k1.id).fase === "inss" && linha(k1.id).etapa === "aguardando perícia" && /^INSS/.test(await S.innerText()));
    await toca(S); await toca(item("Judicial")); await p.waitForTimeout(400); Object.assign(linha(k1.id), { origem_lista: "👪 Judicial", mover_para: null, todo_task_id: "tk-9" });
    await desfaz(); C("tarefa já movida no To Do: o Desfazer pede a lista antiga", linha(k1.id).mover_para === "🌻 INSS" && linha(k1.id).fase === "inss");
    // caso em formação
    await painel(c2); await toca(S); await foto("4-formacao");
    C("em formação: cada lista diz o que faz ou por que não pode", /cria o caso/.test(await nota("INSS")) && /encerra como Futura/.test(await nota("Aposentadorias Futuras")) && /depois de criar o caso/.test(await nota("Pagamentos")) && /Escritório ✓/.test(await nota("Escritório")));
    await item("Pagamentos").click({ force: true }); C("a lista desativada não move nem fecha o menu", await M.count() === 1 && !linha(k2.id).mover_para);
    await toca(item("Conselho de Recursos")); await p.waitForTimeout(400); await foto("5-criar");
    C("a lista abre o Criar o caso com o Início marcado", await p.locator('#modal [data-pcm="inicio"]').inputValue() === "conselho");
    await toca(p.locator("#pcm-nao")); await p.waitForTimeout(300); C("cancelar não muda nada e o painel continua", linha(k2.id).pre_caso === true && !linha(k2.id).mover_para && await S.count() === 1);
    await toca(S); await toca(item("Contribuições")); await p.waitForTimeout(400);
    C("Contribuições abre a Futura com contribuições marcadas", await p.locator('#modal [data-pcm="contrib"]').inputValue() === "sim"); await toca(p.locator("#pcm-nao")); await p.waitForTimeout(300);
    await toca(S); await toca(item("INSS")); await p.waitForTimeout(400); await toca(p.locator("#pcm-ok")); await p.waitForTimeout(1500); await foto("6-criado");
    C("confirmado, o caso nasce na lista escolhida", linha(k2.id).pre_caso === false && linha(k2.id).fase === "inss");
    await painel(c3); await toca(S); C("sem espécie, o menu informa o que falta", /defina a espécie antes/.test(await nota("INSS")) && await item("INSS").getAttribute("aria-disabled") === "true"); await p.keyboard.press("Escape");
    await p.evaluate(() => { podeAtender = () => false; }); await painel(c2); await painel(c3); await toca(S); C("quem não atende lê que cabe ao advogado", /cabe ao advogado/.test(await nota("INSS"))); await p.keyboard.press("Escape");
    // F1528 · o botão direito segue a mesma regra no caso em formação
    await p.evaluate(() => { podeAtender = () => true; fecharPainelCli(); }); linha(k3.id).beneficio = "Aposentadoria por idade";
    const direito = async () => { await p.evaluate(async id => { const k = D.casoPorId.get(id); k.beneficio = "Aposentadoria por idade"; menuMover({ preventDefault() {}, clientX: innerWidth - 60, clientY: innerHeight - 60 }, k.cliente_id, null); }, k3.id);
      await toca(M.locator(".mm-sub")); await p.waitForTimeout(150); }, mv = l => M.locator(`[data-mv$="${l}"]`);
    await direito(); await foto("7-direito"); C("botão direito: o menu guarda a margem da tela", await M.evaluate(e => { const r = e.getBoundingClientRect(); return r.left >= 7 && r.right <= innerWidth - 7 && r.bottom <= innerHeight - 7; }));
    C("botão direito: a mesma nota e o mesmo motivo", /cria o caso/.test(await mv("INSS").innerText()) && /depois de criar o caso/.test(await mv("Pagamentos").innerText()) && /✓/.test(await mv("Escritório").innerText()));
    C("botão direito: o submenu cabe na tela", await M.locator(".mm-subm").evaluate(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1 && [...e.children].every(i => i.scrollWidth <= i.clientWidth + 1 && i.offsetHeight <= 45); }));
    await mv("Pagamentos").click({ force: true }); C("botão direito: a lista desativada não move", await M.count() === 1 && !linha(k3.id).mover_para);
    await toca(mv("Judicial")); await p.waitForTimeout(400);
    C("botão direito: a lista abre o Criar o caso", await p.locator('#modal [data-pcm="inicio"]').inputValue() === "judicial" && linha(k3.id).pre_caso === true); await toca(p.locator("#pcm-nao")); await p.waitForTimeout(300);
    await painel(c4); C("caso encerrado: selo sem botão", !await S.count());
    await ctx.close();
  }
  conf("sem erro de página" + (erros[0] ? ": " + erros[0] : ""), !erros.length);
  await nav.close(); s.close(); const f = ok.filter(x => !x).length; console.log(f ? `${f} FALHA(S)` : `TUDO CERTO (${ok.length})`); process.exit(f ? 1 : 0);
})().catch(e => { console.error("ERRO", e); process.exit(1); });
