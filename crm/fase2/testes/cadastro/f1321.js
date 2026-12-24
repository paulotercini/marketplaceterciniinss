// F1321 · checagem de todos os tipos de anotação por perfil (recepção e advogado no nível 3; colaborador no nível 2 bloqueado):
// compositor do caso, estrela, atribuição, anotação rápida com e sem caso, @ na anotação rápida, resposta a menção, editar e
// apagar a própria anotação, + Tarefa, WhatsApp para o caso. Nota = itens certos / itens × 100; passa acima de 95. Uso: node f1321.js
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const PAULO = FIX.colaboradores[0].id, COL = "22222222-2222-2222-2222-222222222222", AUTH = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ok = [];
const conf = (nome, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

async function perfil(navegador, porta, cargo, nivel = 3) {
  const d = {};
  for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
    "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
    "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) d[t] = [];
  const CLI = "c0000000-0000-4000-8000-000000000001", CLI2 = "c0000000-0000-4000-8000-000000000002", CASO = "b0000000-0000-4000-8000-000000000001";
  Object.assign(d, { colaboradores: [...FIX.colaboradores, { id: COL, auth_id: AUTH, nome: "Colaborador Teste", inicial: "C", cor: "#8a4b00", papel: "colaborador", ativo: true, cargo }],
    clientes: [{ id: CLI2, nome: "Cliente Teste Dois", cpf: "11144477735", telefone: null, campos: {}, telefones: [], criado_em: `${iso(-200)}T12:00:00-03:00` }, { id: CLI, nome: "Cliente Teste", cpf: "52998224725", telefone: null, campos: {}, telefones: [], criado_em: `${iso(-400)}T12:00:00-03:00` }],
    casos: [{ id: CASO, cliente_id: CLI, titulo: "Cliente Teste", protocolos: ["1700000501"], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {},
      prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS", beneficio: "Apos. por Idade", especie: "B41",
      fase: "inss", der: iso(-30), criado_em: `${iso(-300)}T12:00:00-03:00` }],
    atribuicoes: [{ caso_id: CASO, colaborador_id: COL }], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento,
    config_app: [...(FIX.config_app || []), { chave: "crm_transicao", valor: JSON.stringify({ ligada: true, onda: 6, v: 2, niveis: { [PAULO]: 4, [COL]: nivel } }) }] });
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
  if (nivel >= 3) { await pg.waitForSelector("#and-texto", { timeout: 15000 }); await pg.click("#and-texto"); await pg.waitForTimeout(300); }
  else await pg.waitForTimeout(1500);
  const vis = sel => pg.evaluate(s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length), sel);
  return { pg, banco, vis, erros, ctx, CASO, CLI, CLI2 };
}


async function anotarCompositor(p, texto, atribuir) {
  await p.pg.waitForSelector("#and-texto"); await p.pg.fill("#and-texto", texto);
  if (atribuir) await p.pg.evaluate(() => escMais(true));   // F1391 · as opções do caso abrem no Mais
  if (atribuir) await p.pg.click(`#esc-pnl-tf .tf-eq[data-tfp="${atribuir}"]`);
  await p.pg.click(".esc-reg"); await p.pg.waitForTimeout(1500);
  return p.banco.t.andamentos.find(a => a.texto && a.texto.includes(texto.replace(/\s*\*\s*$/, "").trim()));
}
async function rapida(p, cliId, texto, casoId) {
  await p.pg.evaluate(([c, k]) => { k ? anotacaoRapida(null, c) : unEscrever(c); }, [cliId, casoId]);
  await p.pg.waitForSelector("#ar-texto");
  if (casoId) await p.pg.selectOption("#ar-caso", casoId);
  await p.pg.fill("#ar-texto", texto);
  await p.pg.evaluate(() => salvarAnotacaoRapida()); await p.pg.waitForTimeout(1500);
}

async function rodar(nav, porta, cargo) {
  const p = await perfil(nav, porta, cargo), R = cargo === "recepcao" ? "recepção" : "advogado", t = p.banco.t;
  const a1 = await anotarCompositor(p, `Anotação simples da ${R}.`);
  conf(`${R}: compositor grava a anotação com o autor`, a1 && a1.autor_id === COL && a1.caso_id === p.CASO);
  const a2 = await anotarCompositor(p, `Caso importante da ${R} *`);
  conf(`${R}: * marca o caso como importante`, a2 && t.casos.find(k => k.id === p.CASO).importante === true);
  const a3 = await anotarCompositor(p, `Ligar ao cliente, pedido da ${R}.`, PAULO);
  conf(`${R}: atribuição cria a tarefa de quem faz`, a3 && t.andamento_tarefas.some(x => x.andamento_id === a3.id && x.colaborador_id === PAULO));
  await rapida(p, p.CLI, `Rápida no caso pela ${R}.`, p.CASO);
  const r1 = t.andamentos.find(a => /Rápida no caso pela/.test(a.texto || ""));
  conf(`${R}: anotação rápida com caso vai ao caso e ao To Do`, r1 && r1.autor_id === COL && r1.ao_todo === true);
  conf(`${R}: anotação rápida deixa a cópia curta no cliente`, ((t.clientes.find(c => c.id === p.CLI).campos || {}).rapidas || []).some(x => /Rápida no caso/.test(x.texto)));
  await rapida(p, p.CLI, `@Paulo conferir o CNIS em 20/01/2027, pedido da ${R}`, p.CASO);
  const r2 = t.andamentos.find(a => /conferir o CNIS/.test(a.texto || "")), tf2 = r2 && t.andamento_tarefas.find(x => x.andamento_id === r2.id);
  conf(`${R}: @ na anotação rápida atribui a tarefa a quem foi citado`, tf2 && tf2.colaborador_id === PAULO
    && String(tf2.lembrar_em).slice(0, 10) === (cargo === "recepcao" ? iso(0) : "2027-01-20"));
  conf(`${R}: @ na anotação rápida avisa a pessoa`, t.mencoes.some(m => m.para_id === PAULO && m.de_id === COL));
  await rapida(p, p.CLI2, `Sem caso, anotada pela ${R}.`);
  const nt = ((t.clientes.find(c => c.id === p.CLI2).campos || {}).atendimento || []).find(n => /Sem caso/.test(n.texto));
  conf(`${R}: anotação na unidade (cliente sem caso) fica na ficha com o autor`, nt && nt.autor_id === COL && nt.distribuida && nt.distribuida.unidade);
  // resposta a uma menção de Paulo
  const MID = "e1000000-0000-4000-8000-000000000001";
  t.mencoes.push({ id: MID, de_id: PAULO, para_id: COL, caso_id: p.CASO, texto: "@Colaborador veja o CNIS", lida: false, criado_em: new Date().toISOString() });
  await p.pg.evaluate(m => { D.mencoes = [...(D.mencoes || []), m]; return responderMencao(m.id, "Visto"); }, t.mencoes.at(-1)); await p.pg.waitForTimeout(800);
  conf(`${R}: resposta à menção vira anotação no caso`, t.andamentos.some(a => a.autor_id === COL && /Visto/.test(a.texto || "")));
  // editar e apagar a própria anotação
  await p.pg.evaluate(async c => { await abrirFicha(c); }, p.CLI); await p.pg.waitForTimeout(800);
  await p.pg.evaluate(id => editarAndamento(id), a1.id); await p.pg.waitForSelector("#ed-and");
  await p.pg.fill("#ed-and", `Anotação simples da ${R}, corrigida.`); await p.pg.click("#ed-and-ok"); await p.pg.waitForTimeout(800);
  conf(`${R}: edita a própria anotação`, /corrigida/.test((t.andamentos.find(a => a.id === a1.id) || {}).texto || ""));
  await p.pg.evaluate(id => apagarAndamento(id), a2.id); await p.pg.waitForTimeout(800);
  conf(`${R}: apaga a própria anotação`, !t.andamentos.some(a => a.id === a2.id));
  // WhatsApp para o caso
  p.banco.rpc = { zap_virar_andamento: () => "x" };
  await p.pg.evaluate(([cli]) => { zapConvs = [{ id: "z1", cliente_id: cli }]; zapAberta = "z1"; return virarAndamento("m1"); }, [p.CLI]); await p.pg.waitForTimeout(600);
  conf(`${R}: mensagem do WhatsApp vai ao caso`, p.banco.escritas.some(e => e.t === "rpc:zap_virar_andamento"));
  // + Tarefa: apenas advogado
  await p.pg.evaluate(async ([c, k]) => { await abrirFicha(c); casoSel = k; abaAtiva = 2; subAba = "escritorio"; repintarFicha(); }, [p.CLI, p.CASO]); await p.pg.waitForTimeout(800);
  const nFatal = await p.pg.locator(".escrever .pa-fatal").count();   // F1427 · a tarefa nasce no Anotar; o Prazo fatal do card é apenas de quem não é recepção
  if (cargo === "recepcao") conf("recepção: card do Anotar sem Prazo fatal", nFatal === 0);
  else {
    conf("advogado: card do Anotar com Prazo fatal", nFatal === 1);
    const fim = p.pg.evaluate(k => novaTarefaPreCaso(k), p.CASO);
    await p.pg.waitForSelector('[data-pcm="oque"]'); await p.pg.fill('[data-pcm="oque"]', "Tarefa do advogado");
    await p.pg.click("#pcm-ok"); await fim; await p.pg.waitForTimeout(500);
    const at = t.andamentos.find(a => a.texto === "Tarefa do advogado");
    conf("advogado: + Tarefa cria anotação e tarefa", at && t.andamento_tarefas.some(x => x.andamento_id === at.id && x.colaborador_id === COL));
    const fim2 = p.pg.evaluate(c => novaTarefaUnidade(c), p.CLI2);
    await p.pg.waitForSelector('[data-pcm="titulo"]'); await p.pg.fill('[data-pcm="titulo"]', "Tarefa sem caso");
    await p.pg.click("#pcm-ok"); await fim2; await p.pg.waitForTimeout(500);
    conf("advogado: + Tarefa na unidade (cliente sem caso)", t.tarefas.some(x => x.cliente_id === p.CLI2 && /Tarefa sem caso/.test(x.titulo)));
  }
  // F1322 · o nível 3 mantém o que o nível 2 tinha no menu
  conf(`${R}: menu com Clientes, Importante e as listas dos processos`, await p.pg.evaluate(() => ["clientes","importante","mencoes","agendaq","whatsapp",...LISTAS_FIXAS.filter(x => x !== "fase:marcos")].every(x => listasDoColab().includes(x))
    && !!document.querySelector('.lista-item[data-v="clientes"]')));
  conf(`${R}: sem erro de página`, !p.erros.length); if (p.erros.length) console.log(p.erros.slice(0, 3));
  await p.ctx.close();
}

(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, "..", "..", "app.html"); r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); });
  await new Promise(r => s.listen(0, r));
  const porta = s.address().port, nav = await chromium.launch();
  try {
    await rodar(nav, porta, "recepcao");
    await rodar(nav, porta, "advogado");
    const n2 = await perfil(nav, porta, "recepcao", 2);
    conf("nível 2: sem o campo de escrever no caso", !(await n2.vis("#and-texto")));
    const antes = n2.banco.t.andamentos.length;
    await n2.pg.evaluate(k => api("/rest/v1/andamentos", { method: "POST", body: JSON.stringify({ caso_id: k, texto: "x" }) }).catch(() => {}), n2.CASO);
    await n2.pg.waitForTimeout(500);
    conf("nível 2: a gravação de anotação é recusada", n2.banco.t.andamentos.length === antes);
    await n2.ctx.close();
  } catch (e) { console.log("ERRO", e); ok.push(false); }
  await nav.close(); s.close();
  const nota = Math.round(ok.filter(Boolean).length / ok.length * 1000) / 10;
  console.log(`NOTA ${nota} (${ok.filter(Boolean).length}/${ok.length})`);
  console.log(nota > 95 && ok.every(Boolean) ? "TUDO CERTO" : "HÁ FALHAS");
  process.exit(ok.every(Boolean) ? 0 : 1);
})();
