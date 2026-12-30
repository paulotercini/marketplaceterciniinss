// F1582 · OUTRO NÚMERO (pedido do Paulo, 30.12.2026): a mensagem que falhou, sem entrega ou agendada vai a outro número do cliente, que substitui o antigo
// na ficha, com Desfazer. A troca no banco é conferida em testes/zap_f1582_outro_numero.sql. Dados fictícios. Uso: node f1582.js  (FOTOS=pasta grava as imagens)
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co", ok = [], conf = (n, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + n); };
const ts = h => `${new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)}T${h}:00-03:00`;
const montar = () => {
  const d = {}; for(const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas", "lembrar_motivos", "rotinas", "rotinas_feitas",
    "aposentadorias", "lista_pref", "zap_conversas", "zap_mensagens", "inss_calendario", "andamento_tarefas", "lembretes", "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis",
    "analises_direito", "apagados", "credenciais", "meudia_horario", "historico_edicoes", "qualidade_planos", "clientes", "casos", "atribuicoes"]) d[t] = [];
  Object.assign(d, { colaboradores: FIX.colaboradores, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app || [] });
  const banco = new Banco(d), T = banco.t; banco.rpc = { zap_painel: () => ({ totais: {}, setores: [], atendentes: [] }) };
  const c = { id: "c0000000-0000-4000-8000-000000000001", nome: "Cliente Teste", cpf: "00000000000", telefone: "5500000011", campos: {}, telefones: [{ numero: "5500000011", obs: "principal", zap: true }, { numero: "5500000012", obs: "filha" }, { numero: "5500000013", obs: "" }], criado_em: ts("08:00") }; T.clientes.push(c);
  T.casos.push({ id: "b0000000-0000-4000-8000-000000000002", cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {},
    importante: false, urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS", beneficio: "Aposentadoria por idade", especie: "B41", fase: "inss", criado_em: ts("08:00") });
  const v = { id: "d0000000-0000-4000-8000-000000000003", telefone: "555500000011", chave: "00000011", nome_perfil: c.nome, cliente_id: c.id, atendente_id: null, status: "aberta", nao_lidas: 0, ultima_em: ts("09:00"), ultimo_texto: "oi" };
  const v2 = { ...v, id: "d0000000-0000-4000-8000-000000000009", telefone: "555500000012", chave: "00000012" };
  T.zap_conversas.push(v, v2);
  const msg = (n, status, o = {}) => T.zap_mensagens.push({ id: `a0000000-0000-4000-8000-00000000000${n}`, seq: n, conversa_id: v.id, direcao: "saida", por_bot: true, tipo: "texto", texto: "Mensagem " + n, status, criado_em: ts("09:00"), ...o });
  msg(1, "erro", { erro: "número não tem WhatsApp" }); msg(2, "agendada", { enviar_em: new Date(Date.now() + 864e5).toISOString() }); msg(3, "lida");
  msg(4, "enviada", { enviada_em: new Date(Date.now() - 2 * 864e5).toISOString() }); msg(5, "enviada", { enviada_em: new Date().toISOString() });
  const chamadas = [];
  banco.rpc.zap_outro_numero = q => { chamadas.push(q);
    if(!q.p_mesmo_de_outro) return { outro: "Cliente Teste Dois" };
    const antes = { telefone: c.telefone, telefones: c.telefones }, tels = [{ numero: "5500000012", obs: "filha", zap: true }, { numero: "5500000013", obs: "" }], cl = T.clientes[0], g = T.zap_mensagens.find(m => m.seq === 2);
    Object.assign(cl, { telefone: "5500000012", telefones: tels }); g.conversa_id = v2.id; T.zap_conversas.find(x => x.id === v.id).status = "resolvida"; msg(6, "agendada", { conversa_id: v2.id, enviar_em: new Date(Date.now() + 3e4).toISOString() });
    return { conversa: v2.id, antiga: v.id, antiga_status: "aberta", copia: T.zap_mensagens.at(-1).id, movidas: [g.id], cliente: c.id, telefone: "5500000012", telefones: tels, antes }; };
  return { banco, c, v, v2, chamadas };
};
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url.split("?")[0]); if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [], { banco, c, v, v2, chamadas } = montar(), T = banco.t;
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
  ctx.setDefaultTimeout(8000); const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message)); const perguntas = []; p.on("dialog", d => { perguntas.push(d.message()); d.accept(); });
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await p.waitForSelector("#app.logado", { timeout: 20000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const foto = n => process.env.FOTOS && p.screenshot({ path: path.join(process.env.FOTOS, n + ".png") });
  await p.evaluate(async id => { irPara("whatsapp"); await recarregarZap(true); await abrirConversa(id, true); }, v.id); await p.waitForTimeout(800);
  const bt = n => p.locator(`#zap-corpo button[onclick="outroNumeroZap('a0000000-0000-4000-8000-00000000000${n}')"], button[onclick="outroNumeroZap('a0000000-0000-4000-8000-00000000000${n}')"]`);
  conf("a opção aparece na que falhou, na agendada e na que está sem entrega há dois dias", await bt(1).count() && await bt(2).count() && await bt(4).count());
  conf("e não aparece na lida nem na enviada agora", !await bt(3).count() && !await bt(5).count()); await foto("1-conversa");
  await bt(1).first().click(); await p.locator("[data-pcm=tel]").waitFor(); await foto("2-janela");
  await p.getByRole("button", { name: /0000-0012/ }).last().click();
  conf("o número da ficha preenche o campo", /0000-?0012/.test(await p.locator("[data-pcm=tel]").inputValue()));
  await p.getByRole("button", { name: "Enviar", exact: true }).last().click(); await p.waitForTimeout(1500); await foto("3-trocado");
  conf("número de outro cliente: pergunta antes de gravar", chamadas.length === 2 && !chamadas[0].p_mesmo_de_outro && chamadas[1].p_mesmo_de_outro && chamadas[1].p_telefone === "555500000012" && /já é o telefone de Cliente Teste Dois/.test(perguntas.join()));
  conf("a conversa do número novo abre e a ficha recebe o número", await p.evaluate(([n, id]) => zapAberta === n && D.cliPorId.get(id).telefone === "5500000012", [v2.id, c.id]));
  await p.evaluate(id => abrirConversa(id, true), v.id); await p.waitForTimeout(500);
  conf("trocado o número, a opção sai da conversa antiga", !await bt(1).count());
  await p.getByText("Desfazer", { exact: true }).last().click(); await p.waitForTimeout(1500);
  conf("Desfazer devolve a ficha e as agendadas, retira a cópia e reabre a conversa", T.clientes[0].telefone === "5500000011" && T.clientes[0].telefones.length === 3 && T.zap_mensagens.find(m => m.seq === 2).conversa_id === v.id
    && !T.zap_mensagens.some(m => m.seq === 6) && T.zap_conversas.find(x => x.id === v.id).status === "aberta" && await bt(1).count());
  conf("sem erro na página", !erros.length || (console.log(erros), false));
  await nav.close(); s.close(); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
