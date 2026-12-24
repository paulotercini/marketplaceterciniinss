// F1424 · a tela Importante mostra apenas o que alguém marcou com a estrela; o contador do menu é a conta das linhas.
// Dados fictícios. Uso: node f1424.js   (FOTOS=pasta grava as imagens)
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co", PAULO = FIX.colaboradores[0].id, ROBO = "55555555-5555-5555-5555-555555555555";
const ts = n => new Date(Date.now() + n * 864e5).toISOString();
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "meudia_horario",
  "historico_edicoes", "qualidade_planos", "clientes", "casos", "atribuicoes"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores, { id: ROBO, auth_id: null, nome: "Claude", inicial: "C", cor: "#d97757", papel: "assistente_ia", ativo: true, cargo: null }],
  documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app || [] });
const banco = new Banco(dados), T = banco.t; let seq = 0;
const id = p => `${p}0000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const cli = (nome, o = {}) => { const c = { id: id("c"), nome, cpf: null, telefone: null, campos: {}, telefones: [], criado_em: ts(-400), ...o }; T.clientes.push(c); return c; };
const caso = (c, o = {}) => { const k = { id: id("b"), cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [], ronda: {},
  prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS", beneficio: "Aposentadoria por idade", especie: "B41",
  fase: "inss", criado_em: ts(-300), ...o }; T.casos.push(k); return k; };
const and = (k, n, texto, o = {}) => { const a = { id: id("e"), caso_id: k.id, autor_id: PAULO, texto, origem: "app", origem_id: null, criado_em: ts(n),
  publico: false, excluir: false, importante: false, urgente: false, responde_a: null, ...o }; T.andamentos.push(a); return a; };
const cA = cli("Cliente Teste A"), kA = caso(cA, { importante: true });                       // estrela do caso (To Do)
const cB = cli("Cliente Teste B"), kB = caso(cB);                                             // tarefa do CRM marcada
const aB = and(kB, -2, "Tarefa da equipe");
T.andamento_tarefas.push({ id: id("f"), andamento_id: aB.id, caso_id: kB.id, colaborador_id: PAULO, atribuido_por: PAULO, lembrar_em: null, natureza: "compromisso", papel: "faz", concluida_em: null, titulo: null, importante: true, criado_em: aB.criado_em });
const cC = cli("Cliente Teste C", { campos: { importante: true } });                         // cliente sem caso marcado
const cD = cli("Cliente Teste D"), kD = caso(cD, { importante: true, importante_por: "anotacao" });
and(kD, -1, "Anotação marcada pela equipe", { importante: true, importante_por: PAULO });      // anotação marcada por alguém
const cE = cli("Cliente Teste E"), kE = caso(cE);                                             // nada marcado por ninguém
and(kE, -9, "Marca antiga do assistente", { autor_id: ROBO, importante: true });              // automática, sem quem marcou
and(kE, -8, "Somente urgente", { urgente: true, importante_por: PAULO });

const ok = [], conf = (n, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + n); };
(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: process.env.FOTOS ? 2 : 1 });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
  ctx.setDefaultTimeout(8000); const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message)); p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await p.waitForSelector("#app.logado", { timeout: 20000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const esp = (n = 700) => p.waitForTimeout(n);
  const ver = () => p.evaluate(() => { visao = "importante"; render(); montarSidebar(); const m = document.getElementById("conteudo-meio");
    const linhas = m.querySelectorAll("[data-cli].cartao, .lu-linha[data-cli], .lista-unica [data-cli], .nov").length;
    const ct = document.querySelector('.lista-item[data-v="importante"] .cont');
    return { tx: m.textContent, linhas, cont: ct ? +ct.textContent : 0, conta: importanteContagem(), ant: !!m.querySelector(".im-ant") }; });
  await esp(); let v = await ver();
  for(const n of ["Cliente Teste A", "Cliente Teste B", "Cliente Teste C", "Cliente Teste D", "Anotação marcada pela equipe"]) conf(`mostra o marcado: ${n}`, v.tx.includes(n));
  conf("não mostra o cliente sem nada marcado", !v.tx.includes("Cliente Teste E"));
  conf("não mostra a marca antiga e automática nem o grupo recolhido", !v.tx.includes("Marca antiga") && !v.ant);
  conf("não mostra o ⚡ sem estrela", !v.tx.includes("Somente urgente"));
  conf(`o contador do menu coincide com a conta da lista (${v.cont} = ${v.conta} = 4 linhas + 1 anotação)`, v.cont === v.conta && v.conta === 5);
  await p.evaluate(i => { const k = D.casoPorId.get(i); k.importante = false; }, kA.id); v = await ver();
  conf("retirada a estrela, o caso sai da lista e do contador", !v.tx.includes("Cliente Teste A") && v.cont === 4 && v.conta === 4);
  if(process.env.FOTOS) await p.screenshot({ path: path.join(process.env.FOTOS, "importante.png") });
  conf(`sem erro de página ${erros.join(" | ")}`, !erros.length);
  await nav.close(); s.close();
  console.log(`${ok.filter(Boolean).length}/${ok.length}`); process.exit(ok.every(Boolean) ? 0 : 1);
})();
