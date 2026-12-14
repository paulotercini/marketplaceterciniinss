// F1275 · Enviar pela IA na tarefa (Paulo, 14.12.2026): o rascunho do WhatsApp deixado pelo Claude aparece na janela
// da tarefa com a prévia; o clique o solta para a fila sem trocar o autor (a IA, sem assinatura), fora do horário não
// sai, e o caso recebe a anotação de quem clicou. Banco simulado, dados fictícios.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";

const PAULO = FIX.colaboradores[0].id, IA = "99999999-9999-4999-8999-999999999999";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "zap_mensagens", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: [...FIX.colaboradores], clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [],
  modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const ts = n => new Date(Date.now() + n * 864e5).toISOString();
const c = { id: "c0000000-0000-4000-8000-000000000001", nome: "Cliente Teste", cpf: null, telefone: "5500000000001", campos: {}, telefones: [], criado_em: ts(-300) };
T.clientes.push(c);
const k = { id: "b0000000-0000-4000-8000-000000000001", cliente_id: c.id, titulo: c.nome, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {},
  marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false, origem_lista: "🌻 INSS",
  beneficio: "Apos. por Idade", especie: "B41", fase: "inss", criado_em: ts(-200) };
T.casos.push(k); T.atribuicoes.push({ caso_id: k.id, colaborador_id: PAULO });
const a = { id: "e0000000-0000-4000-8000-000000000001", caso_id: k.id, autor_id: PAULO, texto: "Avisar a cliente da aposentadoria futura.", origem: "app", origem_id: null,
  criado_em: ts(-1), publico: false, excluir: false, importante: false, urgente: false, responde_a: null };
T.andamentos.push(a); T.andamentos_lidos.push({ andamento_id: a.id, colaborador_id: PAULO });
T.andamento_tarefas.push({ id: "f0000000-0000-4000-8000-000000000001", andamento_id: a.id, caso_id: k.id, colaborador_id: PAULO, atribuido_por: PAULO,
  lembrar_em: ts(0).slice(0, 10), natureza: "lembrete", papel: "executa", concluida_em: null, iniciada_em: null, etapas: [], criado_em: a.criado_em });
T.zap_conversas.push({ id: "d0000000-0000-4000-8000-000000000001", chave: "00000001", telefone: c.telefone, cliente_id: c.id, status: "aberta", ultima_em: ts(-1) });
const RASC = { id: "a0000000-0000-4000-8000-000000000001", conversa_id: "d0000000-0000-4000-8000-000000000001", direcao: "saida", autor_id: IA, por_bot: true,
  tipo: "texto", texto: "Boa tarde, aqui é do escritório. A senhora pode ter direito à aposentadoria por idade.", status: "rascunho", criado_em: ts(0) };
T.zap_mensagens.push(RASC);

const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

(async () => {
  const s = http.createServer((q, r) => {
    const f = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(f)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(f));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push(e.message));
  p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);

  // o horário: dia útil das 8h às 18h, nunca no recesso
  const bl = await p.evaluate(() => [bloqueioEnvioIA("2027-01-13T13:00:00Z"), bloqueioEnvioIA("2027-01-13T22:30:00Z"), bloqueioEnvioIA("2027-01-16T13:00:00Z"),
    bloqueioEnvioIA("2027-01-13T10:30:00Z")]);
  conf("quarta às 10h sai; às 19h30, no sábado e às 7h30 não", bl[0] === "" && /18h/.test(bl[1]) && /dia útil/.test(bl[2]) && /8h/.test(bl[3]));

  await p.evaluate(async ([cid, kid, aid]) => { await abrirFicha(cid); const m = document.getElementById("modal"); if (m) m.style.display = "none";
    abrirPainelTarefa(kid, aid); }, [c.id, k.id, a.id]);
  await p.waitForSelector("#ppz-zap button", { timeout: 5000 });
  conf("a janela da tarefa mostra a prévia da mensagem preparada", /aposentadoria por idade/.test(await p.textContent("#ppz-zap")));

  // fora do horário: nada sai
  await p.evaluate(() => { window._bloq = bloqueioEnvioIA; bloqueioEnvioIA = () => "Envio apenas das 8h às 18h"; });
  await p.click("#ppz-zap button"); await p.waitForTimeout(300);
  conf("fora do horário o rascunho fica", T.zap_mensagens[0].status === "rascunho");

  await p.evaluate(() => { bloqueioEnvioIA = () => ""; });
  await p.click("#ppz-zap button"); await p.waitForTimeout(500);
  const m = T.zap_mensagens[0];
  conf("o clique solta para a fila e mantém a IA como autora, sem assinatura", m.status === "fila" && m.autor_id === IA && m.por_bot === true);
  const an = banco.escritas.find(e => e.m === "POST" && e.t === "andamentos");
  conf("o caso registra quem clicou e o texto enviado", an && an.corpo.caso_id === k.id && /enviada pela IA/.test(an.corpo.texto) && /aposentadoria por idade/.test(an.corpo.texto));
  conf("a prévia some depois do envio", !(await p.textContent("#ppz-zap")).trim());
  conf("sem erro de página", !erros.length);
  if (erros.length) console.log(erros);
  const ruins = ok.filter(x => !x[1]).length;
  console.log(`${ok.length - ruins}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
