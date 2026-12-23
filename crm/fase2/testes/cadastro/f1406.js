// F1406 · transcrição que não termina: prazo e uma repetição no envio (23.12.2026). Uso: node f1406.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1406";
fs.mkdirSync(OUT, { recursive: true });

const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const A = "c0000000-0000-0000-0000-000000001406";
dados.clientes.push({ id: A, nome: "Cliente Teste", cpf: "70010061406", dn: "1966-03-10", sexo: "M", telefone: "5500000000016", criado_em: "2026-12-01T12:00:00Z", campos: {} });
const banco = new Banco(dados);
const T = banco.t;
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
let p;

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_passos_tudo", "1");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push(e.message));
  p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(a => abrirFicha(a), A); await p.waitForTimeout(1200);
  await p.evaluate(() => { window._avisos = []; const a0 = aviso; aviso = (m, ...r) => { window._avisos.push(m); return a0(m, ...r); };
    ATEND_PRAZO_MS = 300; window._f0 = fetch; window._n = 0;
    // o áudio fica sem resposta, como em 23/12; o JSON (resumo) responde
    window.fetch = (u, o) => { if (!/atendimento_transcricao/.test(u)) return window._f0(u, o);
      if (/resumo=nao/.test(u)) { window._n++; if (window._modo === "trava" || window._n === 1) return new Promise((_, rej) => o.signal.addEventListener("abort", () => rej(new DOMException("x", "AbortError"))));
        return Promise.resolve(new Response(JSON.stringify({ texto: "[00:00] Falante 1: Bom dia.", segundos: 60, falantes: 1 }), { status: 200 })); }
      return Promise.resolve(new Response(JSON.stringify({ resumo: "Tem 60 anos." }), { status: 200 })); };
    const novaG = () => ({ segs: [new Blob([new Uint8Array(5000)], { type: "audio/webm" })], inicio: Date.now(), cli: "c0000000-0000-0000-0000-000000001406", caso: null, nseg: 1, interrompida: false });
    window._novaG = novaG; });
  // 1 · sem resposta duas vezes: a tela sai de Transcrevendo, diz o motivo e guarda o áudio para Repetir
  await p.evaluate(async () => { window._modo = "trava"; atendGravado = _novaG(); atendCli = "c0000000-0000-0000-0000-000000001406"; await transcreverAtendimento(); });
  const r1 = await p.evaluate(() => ({ env: atendEnviando, g: !!atendGravado, n: window._n, av: window._avisos.join("|") }));
  conf(`1 · sem resposta, repete uma vez e solta o botão (${r1.n} envios)`, !r1.env && r1.n === 2);
  conf("2 · o aviso diz que a resposta não chegou e manda Repetir", /A transcrição falhou \(a resposta não chegou.*Repetir/.test(r1.av));
  conf("3 · o áudio continua guardado para Repetir", r1.g);
  // 4 · a primeira fica sem resposta e a repetição responde: a transcrição grava sozinha
  await p.evaluate(async () => { window._modo = ""; window._n = 0; atendGravado = _novaG(); await transcreverAtendimento(); });
  const r2 = await p.evaluate(() => ({ env: atendEnviando, g: !!atendGravado, n: window._n }));
  conf(`4 · a repetição automática conclui (${r2.n} envios) e grava a transcrição`, !r2.env && !r2.g && r2.n === 2 && T.anexos.some(x => x.cliente_id === A && x.origem === "transcricao"));
  conf("5 · sem erro de página", !erros.length);
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length;
  console.log(`${ok.length - f}/${ok.length} passaram`);
  process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
