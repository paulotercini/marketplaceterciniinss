// F1442/F1448 · BOTÃO DO WHATSAPP NA FICHA (pedido do Paulo, 24.12.2026): um clique abre a conversa ao lado (após 400 ms); dois cliques abrem a tela
// do WhatsApp do CRM na conversa do cliente, sem o painel lateral reaparecer. Dados fictícios. Uso: node f1442.js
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
  const c = { id: "c0000000-0000-4000-8000-000000000001", nome: "Cliente Teste", cpf: "00000000000", telefone: "00000000011", campos: {}, telefones: [], criado_em: ts("08:00") }; T.clientes.push(c);
  T.casos.push({ id: "b0000000-0000-4000-8000-000000000002", cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {},
    importante: false, urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS", beneficio: "Aposentadoria por idade", especie: "B41", fase: "inss", criado_em: ts("08:00") });
  const v = { id: "d0000000-0000-4000-8000-000000000003", telefone: "5500000000011", chave: "00000011", nome_perfil: c.nome, cliente_id: c.id, atendente_id: null, status: "aberta", nao_lidas: 0, ultima_em: ts("09:00"), ultimo_texto: "oi" };
  T.zap_conversas.push(v); T.zap_mensagens.push({ id: "a0000000-0000-4000-8000-000000000004", seq: 1, conversa_id: v.id, direcao: "entrada", tipo: "texto", texto: "Bom dia", status: "entregue", criado_em: ts("09:00") });
  return { banco, c, v };
};
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url.split("?")[0]); if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [], { banco, c, v } = montar();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
  ctx.setDefaultTimeout(8000); const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await p.waitForSelector("#app.logado", { timeout: 20000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(id => abrirFicha(id), c.id); await p.waitForFunction(() => (D.zapFicha || []).length > 0, null, { timeout: 8000 });
  const bt = p.locator(`button[onclick="zapCliClique(this,'${c.id}')"]`).first(); await bt.waitFor();
  const box = await bt.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
  await bt.click(); await p.waitForTimeout(800);
  conf("um clique abre a conversa ao lado da ficha", await p.evaluate(id => painelZapCli === id && visao !== "whatsapp" && !!document.getElementById("painel-prazo"), c.id));
  await p.evaluate(() => fecharPainelPrazo()); await p.waitForTimeout(200);
  // F1448 · dois cliques no mesmo ponto com 300 ms entre eles, como os de uma pessoa: o 2º acha o botão no lugar
  await p.mouse.click(x, y); await p.waitForTimeout(150);
  conf("o 1º clique dá sinal imediato e não abre o painel antes do 2º", await bt.evaluate(b => b.classList.contains("zap-espera")) && await p.evaluate(() => !painelZapCli));
  await p.waitForTimeout(150); await p.mouse.click(x, y); await p.waitForTimeout(1500);
  conf("dois cliques abrem a tela do WhatsApp na conversa do cliente", await p.evaluate(id => visao === "whatsapp" && zapAberta === id, v.id));
  conf("o painel lateral não reaparece depois do duplo clique", await p.evaluate(() => !painelZapCli && !document.body.classList.contains("zap-aberto")));
  conf("sem erro na página", !erros.length || (console.log(erros), false));
  await nav.close(); s.close(); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
