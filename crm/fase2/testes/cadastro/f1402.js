// F1402 · verificação de UX e UI (Paulo, 23.12.2026): o contador e a saudação do Meu Dia contam o que a lista mostra; o aviso do Anotar diz
// "Anotado no caso"; em Quem faz, o primeiro toque em outra pessoa troca a pré-marcada (janela + Tarefa e painel lateral). Banco simulado e dados fictícios.
// Uso: node f1402.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1402";
fs.mkdirSync(OUT, { recursive: true });

const PAULO = FIX.colaboradores[0].id, MARCOS = "22222222-2222-2222-2222-222222222222", MEISSA = "33333333-3333-3333-3333-333333333333";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: MARCOS, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Marcos Fictício", inicial: "M",
    cor: "#8a4b00", papel: "colaborador", ativo: true, cargo: "advogado" },
    { id: MEISSA, auth_id: "cccccccc-cccc-cccc-cccc-cccccccccccc", nome: "Meissa Fictícia", inicial: "ME", cor: "#2b7a4b", papel: "colaborador", ativo: true, cargo: "recepcao" }],
  clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const iso = n => new Date(Date.now() - 3 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const ts = (n, h = "12:00") => `${iso(n)}T${h}:00-03:00`;
let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const cli = (nome, campos = {}) => { const c = { id: id("c"), nome, cpf: null, telefone: null, campos, telefones: [], criado_em: ts(-400) }; T.clientes.push(c); return c; };
const caso = (c, o) => { const k = { id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {},
  marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS",
  criado_em: ts(-300), ...o }; T.casos.push(k); T.atribuicoes.push({ caso_id: k.id, colaborador_id: PAULO }); return k; };
const and = (k, n, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o }; T.andamentos.push(a); return a; };




// o último dia útil antes de hoje, como o CRM conta
const dUtil = (() => { let n = -1; for (;;) { const d = new Date(iso(n) + "T12:00:00"); if (d.getDay() % 6) return n; n--; } })();
const cA = cli("Luciana Aparecida Fictícia Mendes de Oliveira"); cA.telefone="16900000001"; cA.cpf = "52998224725";
cA.campos = { notas_todo: [{ tipo: "cnpj", texto: "12.345.678/0001-90" }, { tipo: "aposentadoria", texto: "Possível aposentadoria especial em 22/10/2027" }] };
const kA = caso(cA, { beneficio: "Aux. Incapacidade Temporária", especie: "B31", fase: "inss", importante: true, urgente: true, prazo: iso(10),
  ronda: { despacho: { em: ts(dUtil, "15:00"), por: PAULO, prazo: iso(10) } } });
and(kA, dUtil, "Cliente avisado. Verificar em 10 dias.");
const cB = cli("Bruna Fictícia Urgente");
const kB = caso(cB, { beneficio: "Apos. por Idade", especie: "B41", fase: "inss", urgente: true });
and(kB, dUtil, "Pedido de documento enviado.");
const cC = cli("Carla Fictícia Estrela");
caso(cC, { beneficio: "Pensão por Morte", especie: "B21", fase: "inss", importante: true });
caso(cli("Roseli Maria Fictícia Carvalho Sampaio"), { beneficio: "Aux. Incapacidade", especie: "B46", fase: "inss", prazo: iso(-90) });


cA.campos.atendimento = [{ em: ts(-6), quem: "Paulo", texto: `Benefício negado; ciência pelo AR em ${iso(-6).split("-").reverse().join("/")}. Quer recorrer.` }];

// mais dados fictícios para as listas terem linhas
for (let i = 0; i < 8; i++) { const c = cli("Cliente Teste " + (i + 1)); c.telefone = "55000000000" + (10 + i); const k = caso(c, { beneficio: "Apos. por Idade", especie: "B41", fase: ["inss","crps","judicial"][i%3], prazo: iso(i - 3) }); and(k, -i, "Anotação de teste " + i); }
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
(async () => {
  const s = http.createServer((q, r) => { try { const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]); const b = fs.readFileSync(a);
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(b); } catch (e) { r.writeHead(404); r.end(); } }).listen(0);
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage(); p.on("dialog", d => d.accept()); p.on("pageerror", e => erros.push(e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.waitForTimeout(600);

  // 1 · o caso com prazo hoje fora do To Do não aparece no Meu Dia da transição; o número do menu e a saudação também não o contam
  await p.evaluate(() => irPara("meudia")); await p.waitForTimeout(400);
  const md = await p.evaluate(() => { const hj = hoje(); localStorage.removeItem("crm_aviso8");
    return { hoje: itensAgenda(eu.id).filter(i => i.data === hj).length, lista: itensAgenda(eu.id).filter(i => i.data === hj && contaNoDia(i, hj) && !cienteHoje(i)).length,
      menu: quantosNoMeuDia(), sub: (document.querySelector("#sub-lista .ag-n,#sub-lista .ag-venc") || {}).textContent || "", sauda: avisoDas8(new Date(hj + "T09:00:00")) }; });
  conf("1 · o número do Meu Dia conta apenas o que a lista mostra", md.hoje >= 1 && md.lista === 0 && md.menu === 0 && /^0 itens/.test(md.sub));
  conf("2 · a saudação diz nada vence hoje, sem o caso escondido (dia não útil: sem saudação)", md.sauda === null || /^nada vence hoje/.test(md.sauda));

  // 3 · o Anotar do caso diz Anotado no caso
  await p.evaluate(([c, k]) => abrirFicha(c).then(() => { casoSel = k; repintarFicha(); }), [cA.id, kA.id]); await p.waitForTimeout(700);
  const campo = p.getByPlaceholder(/Escrever no caso/).first(); await campo.click(); await p.keyboard.type("Cliente ligou pedindo andamento."); await p.keyboard.press("Enter");
  await p.waitForFunction(() => /Anotado no caso/.test((document.querySelector("#aviso") || {}).textContent || ""), null, { timeout: 5000 }).catch(() => {});
  conf("3 · o aviso do Anotar usa o verbo do botão (Anotado no caso) e a anotação grava", /^Anotado no caso/.test(await p.evaluate(() => document.querySelector("#aviso").textContent)) && T.andamentos.some(a => a.texto === "Cliente ligou pedindo andamento."));
  await p.waitForTimeout(500);

  // 4 · janela + Tarefa: o primeiro toque em outra pessoa troca a pré-marcada; depois, soma
  const marcadas = () => p.locator("#modal [data-pcm=quem]:checked").evaluateAll(x => x.map(i => i.value).sort().join());
  const pil = v => p.locator("#modal label.tj-pl", { has: p.locator(`[data-pcm=quem][value="${v}"]`) });
  await p.getByRole("button", { name: /\+ Tarefa/ }).first().click(); await p.waitForSelector("#modal [data-pcm=quem]");
  const m0 = await marcadas();
  await pil(MARCOS).click(); const m1 = await marcadas(), f1 = await p.locator(".td-frase").innerText();
  await pil(MEISSA).click(); const m2 = await marcadas();
  conf("4 · Quem faz começa em Paulo; tocar em Marcos troca (só Marcos); tocar em Meissa soma", m0 === PAULO && m1 === MARCOS && m2 === [MARCOS, MEISSA].sort().join() && /^Marcos faz /.test(f1));
  await pil(PAULO).click(); await pil(MEISSA).click();
  const f2 = await p.locator(".td-frase").innerText();
  conf("5 · a frase com você e outra pessoa diz quem recebe o aviso", (await marcadas()) === [MARCOS, PAULO].sort().join() && /^Marcos e você fazem .*; Marcos recebe aviso agora\.$/.test(f2));
  await p.locator("#modal [data-pcm=oque]").fill("Pedir CNIS atualizado"); await pil(PAULO).click();
  await p.locator("#modal button", { hasText: /^Criar$/ }).click(); await p.waitForTimeout(900);
  const and = T.andamentos.find(a => a.texto === "Pedir CNIS atualizado"), tf = T.andamento_tarefas.filter(t => and && t.andamento_id === and.id);
  conf("6 · a tarefa grava apenas para Marcos", tf.length === 1 && tf[0].colaborador_id === MARCOS);
  await p.screenshot({ path: path.join(OUT, "1-tarefa.png") });

  // 7 · painel lateral: a mesma regra no + Tarefa
  await p.evaluate(() => fecharFicha && fecharFicha(false)).catch(() => {});
  await p.evaluate(cid => { const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = cid; document.body.appendChild(el); abrirPainelCli(el); }, cB.id);
  await p.waitForSelector("#pcli .pa-sec .ae-nota", { timeout: 5000 });
  await p.locator("#pcli .pa-sec .ae-nota").click(); await p.locator("#pcli [data-pc=pa-modo]").click();
  const pq = () => p.locator("#pcli [data-pc=pa-quem][aria-pressed=true]").evaluateAll(x => x.map(b => b.dataset.id).sort().join());
  const q0 = await pq(); await p.locator(`#pcli [data-pc=pa-quem][data-id="${MARCOS}"]`).click(); const q1 = await pq();
  await p.locator(`#pcli [data-pc=pa-quem][data-id="${MEISSA}"]`).click(); const q2 = await pq();
  conf("7 · no painel lateral, o primeiro toque troca a pré-marcada e o segundo soma", q0 === PAULO && q1 === MARCOS && q2 === [MARCOS, MEISSA].sort().join());

  conf("8 · nenhum erro de tela", erros.length === 0);
  if (erros.length) console.log(erros.join("\n"));
  await nav.close(); s.close();
  const f = ok.filter(([, v]) => !v).length;
  console.log(`\n${ok.length - f}/${ok.length} passaram`); process.exit(f ? 1 : 0);
})();
