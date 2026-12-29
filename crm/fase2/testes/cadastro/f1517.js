// F1517 · A SENHA DO MEU INSS À VISTA NO PAINEL LATERAL (pedido do Paulo, 28.12.2026: "Quero que a senha do MEUINSS já apareça e que só de
// clicar em cima possa copiar"). A consulta fica registrada; a senha longa quebra na coluna; sem senha, o painel diz isso; a senha trocada
// aparece na hora. As outras telas estão em f1395.js (WhatsApp) e f1405.js (Identificação). Dados fictícios. Uso: node f1517.js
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
  T.credenciais.push({ id: id("9"), cliente_id: c1.id, tipo: "meu_inss", valor: LONGA, criado_em: ts(-9) });
  return { banco, T, c1, k1, c2, k2, k3 };
};

(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url.split("?")[0]); if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [];
  for(const [nome, vp, cel] of [["pc", { width: 1440, height: 1000 }, false], ["cel", { width: 390, height: 844 }, true]].filter(x => !process.env.VP || x[0] === process.env.VP)){
    const { banco, T, c1, k1, c2, k3 } = montar(), C = (n, v) => conf(`${nome}: ${n}`, v);
    const ctx = await nav.newContext({ viewport: vp, isMobile: cel, hasTouch: cel, deviceScaleFactor: FOTOS ? 2 : 1 });
    await ctx.addInitScript(([u, ss]) => { window._copias = []; Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { _copias.push(t); } } }); localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_painel_cli", "1"); }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco }); await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    ctx.setDefaultTimeout(8000); const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await p.waitForSelector("#app.logado", { timeout: 20000 }); await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    const foto = async n => { if(FOTOS) await p.screenshot({ path: path.join(FOTOS, `${nome}-${n}.png`) }); };
    const painel = async c => { await p.evaluate(id => { fecharPainelCli(); const e = document.createElement("div"); e.className = "cartao"; e.dataset.cli = id; document.body.append(e); abrirPainelCli(e); }, c.id); await p.waitForFunction(() => !document.querySelector("#pcli .pa-lista .sk")); await p.waitForTimeout(400); };
    const P = p.locator("#pcli"), txt = () => P.innerText();
    const copias = () => p.evaluate(() => _copias.splice(0).join("|")), S = P.locator(".pcl-senha");
    await painel(c1); await foto("1-painel");
    C("a senha aparece sem clique e a consulta fica registrada", (await S.innerText()) === LONGA && T.credencial_vis.length === 1);
    C("sem o botão Copiar", !await P.locator(".pcl-dados button", { hasText: "Copiar" }).count());
    cel ? await S.tap() : await S.click(); await p.waitForTimeout(300);
    C("um clique na senha copia", (await copias()) === LONGA);
    await S.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(300); C("pelo teclado também copia", (await copias()) === LONGA);
    C("a senha longa cabe na coluna", await P.evaluate(e => { const q = e.querySelector(".pcl-senha"), d = q.closest(".pcl-d").getBoundingClientRect(), r = q.getBoundingClientRect(); return r.right <= d.right + 1 && e.scrollWidth <= e.clientWidth + 1; }));
    if(cel) C("alvo do toque com 40 px ou mais", (await S.boundingBox()).height >= 40);
    await painel(c2); C("cliente sem senha: o painel diz sem senha", /sem senha/.test(await txt()) && !await S.count());
    await p.evaluate(([i, cr]) => { trocarSenha(i, "meu_inss", cr); }, [c1.id, T.credenciais[0].id]);
    await p.fill('#modal [data-pcm="senha"]', "Nova@Ficticia2"); await p.click('#modal button:has-text("Gravar")'); await p.waitForTimeout(600);
    await painel(c1); C("a senha trocada aparece na hora", (await S.innerText()) === "Nova@Ficticia2");
    await ctx.close();
  }
  conf("sem erro de página" + (erros[0] ? ": " + erros[0] : ""), !erros.length);
  await nav.close(); s.close(); const f = ok.filter(x => !x).length; console.log(f ? `${f} FALHA(S)` : `TUDO CERTO (${ok.length})`); process.exit(f ? 1 : 0);
})().catch(e => { console.error("ERRO", e); process.exit(1); });
