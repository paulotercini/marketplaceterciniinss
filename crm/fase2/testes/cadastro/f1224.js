// F1224 · anotação simples: no nível 3 a recepção anota, atribui e marca importante, sem data, prazo nem providência;
// o advogado no nível 3 tem o compositor completo. Banco simulado e dados fictícios. Uso: node f1224.js
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const PAULO = FIX.colaboradores[0].id, COL = "22222222-2222-2222-2222-222222222222", AUTH = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ok = [];
const conf = (nome, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

async function perfil(navegador, porta, cargo) {
  const d = {};
  for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
    "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
    "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) d[t] = [];
  const CLI = "c0000000-0000-4000-8000-000000000001", CASO = "b0000000-0000-4000-8000-000000000001";
  Object.assign(d, { colaboradores: [...FIX.colaboradores, { id: COL, auth_id: AUTH, nome: "Colaborador Teste", inicial: "C", cor: "#8a4b00", papel: "colaborador", ativo: true, cargo }],
    clientes: [{ id: CLI, nome: "Cliente Teste", cpf: "52998224725", telefone: null, campos: {}, telefones: [], criado_em: `${iso(-400)}T12:00:00-03:00` }],
    casos: [{ id: CASO, cliente_id: CLI, titulo: "Cliente Teste", protocolos: ["1700000501"], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {},
      prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS", beneficio: "Apos. por Idade", especie: "B41",
      fase: "inss", der: iso(-30), criado_em: `${iso(-300)}T12:00:00-03:00` }],
    atribuicoes: [{ caso_id: CASO, colaborador_id: COL }], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento,
    config_app: [...(FIX.config_app || []), { chave: "crm_transicao", valor: JSON.stringify({ ligada: true, onda: 6, v: 2, niveis: { [PAULO]: 4, [COL]: 3 } }) }] });
  const banco = new Banco(d);
  const ctx = await navegador.newContext({ viewport: { width: 1440, height: 900 } });
  const SS = { ...SESSAO, user: { id: AUTH, email: "colaborador@exemplo.invalido" } };
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SS]);
  await instalarBanco(ctx, { SUPA, SESSAO: SS, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const pg = await ctx.newPage();
  const erros = []; pg.on("pageerror", e => erros.push(String(e)));
  pg.on("dialog", x => x.accept());
  await pg.goto(`http://127.0.0.1:${porta}/app.html?tema=v10`);
  await pg.waitForSelector("#app.logado", { timeout: 20000 });
  await pg.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await pg.evaluate(async ([cid, kid]) => { await abrirFicha(cid); casoSel = kid; abaAtiva = 2; subAba = "escritorio"; repintarFicha(); fecharCaixa(); }, [CLI, CASO]);
  await pg.waitForSelector("#and-texto", { timeout: 15000 });
  await pg.click("#and-texto"); await pg.waitForTimeout(300);
  const vis = sel => pg.evaluate(s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length), sel);
  return { pg, banco, vis, erros, ctx, CASO };
}

(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, "..", "..", "app.html"); r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); });
  await new Promise(r => s.listen(0, r));
  const porta = s.address().port, nav = await chromium.launch();

  const r = await perfil(nav, porta, "recepcao");
  conf("recepção: marca de anotação simples no html", await r.pg.evaluate(() => document.documentElement.hasAttribute("data-so-anotacao")));
  conf("recepção: Anotar à vista", await r.vis(".esc-reg"));
  await r.pg.evaluate(() => escMais(true));   // F1391 · as opções do caso abrem no Mais
  conf("recepção: Atribuir a à vista", await r.vis("#esc-pnl-tf .tf-eq"));
  conf("recepção: sem escolha de data", !(await r.vis("#esc-pnl-tf .tf-dt")));
  conf("recepção: sem + Providência e sem Prazo fatal", !(await r.vis(".esc-tgs .esc-tg")));
  await r.pg.fill("#and-texto", "Cliente trouxe o documento. Retornar em 20/01/2027.");
  await r.pg.click(".esc-reg"); await r.pg.waitForTimeout(1500);
  conf("recepção: anotação gravada", r.banco.t.andamentos.some(a => /trouxe o documento/.test(a.texto)));
  conf("recepção: sem atribuição não nasce tarefa nem data lida do texto", r.banco.t.andamento_tarefas.length === 0);
  await r.pg.waitForSelector("#and-texto");
  await r.pg.fill("#and-texto", "Ligar para o cliente.");
  await r.pg.evaluate(() => escMais(true));
  await r.pg.click(`#esc-pnl-tf .tf-eq[data-tfp="${PAULO}"]`);
  await r.pg.click(".esc-reg"); await r.pg.waitForTimeout(1500);
  const tf = r.banco.t.andamento_tarefas.find(x => x.colaborador_id === PAULO);
  conf("recepção: atribuição cria a tarefa de quem faz, para hoje", tf && tf.colaborador_id === PAULO && String(tf.lembrar_em).slice(0, 10) === iso(0));
  conf("recepção: sem erro de página", !r.erros.length); if (r.erros.length) console.log(r.erros.slice(0, 3));
  await r.ctx.close();

  const a = await perfil(nav, porta, "advogado");
  conf("advogado: sem a marca de anotação simples", !(await a.pg.evaluate(() => document.documentElement.hasAttribute("data-so-anotacao"))));
  await a.pg.evaluate(() => escMais(true));
  conf("advogado: + Providência à vista", await a.vis(".esc-tgs .esc-tg"));
  // F1282 · Liberar leva o nível 2 ao 3 e desliga o so_leitura do banco; Desfazer volta os dois
  const colB = () => a.banco.t.colaboradores.find(c => c.id === COL);
  colB().so_leitura = true;
  const lib = async ligar => a.pg.evaluate(async ([col, lg]) => { eu.papel = "admin";
    if(lg) await guardarCfgApp(TRANS_CHAVE, JSON.stringify({ ...lerTransicao(), niveis: { ...lerTransicao().niveis, [col]: 2 } }));
    await liberarAnotacoes(lg); return lerTransicao().niveis[col]; }, [COL, ligar]);
  conf("liberar: nível 3 e so_leitura desligado no banco", (await lib(true)) === 3 && colB().so_leitura === false);
  conf("desfazer: nível 2 e so_leitura religado no banco", (await lib(false)) === 2 && colB().so_leitura === true);
  await a.ctx.close();

  await nav.close(); s.close();
  const f = ok.filter(x => !x).length;
  console.log(f ? `\n${f} FALHA(S)` : `\nTUDO CERTO (${ok.length})`);
  process.exit(f ? 1 : 0);
})();
