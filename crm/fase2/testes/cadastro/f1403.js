// F1403 · motivo da falha do Conferir e Resumir a transcrição guardada (23.12.2026). Uso: node f1403.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1403";
fs.mkdirSync(OUT, { recursive: true });

const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const A = "c0000000-0000-0000-0000-000000001403", AN = "a0000000-0000-0000-0000-000000001403";
dados.clientes.push({ id: A, nome: "Cliente Teste", cpf: "70010061403", dn: "1966-03-10", sexo: "M", telefone: "5500000000015", criado_em: "2026-12-01T12:00:00Z",
  campos: { atendimento: [{ em: "2026-12-23T12:42:00Z", quem: "Paulo", texto: "Transcrição do atendimento (23/12/2026, 20 min, 2 falantes).", gravacao: true, anexos: [{ id: AN, nome: "Transcrição do atendimento 23/12/2026" }] }] } });
dados.anexos.push({ id: AN, cliente_id: A, caso_id: null, nome: "Transcrição do atendimento 23/12/2026", origem: "transcricao", tipo: "text/plain",
  texto: "Transcrição do atendimento (23/12/2026, 20 min, 2 falantes)\n\n[00:00] Falante 1: Bom dia.", criado_em: "2026-12-23T12:42:00Z" });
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
  await p.evaluate(() => { window._avisos = []; const a0 = aviso; aviso = (m, ...r) => { window._avisos.push(m); return a0(m, ...r); }; });
  // 1 · o painel diz o motivo, sem repetir "falhou"
  await p.evaluate(() => { atendConf.erro = "saldo da API da Anthropic esgotado; avise o Paulo"; painelConferir(); });
  const msg = await p.locator("#conferir-painel .conf-erro").innerText();
  conf(`1 · a conferência mostra o motivo (${msg.slice(0, 60)})`, /não saiu: saldo da API da Anthropic esgotado/.test(msg) && !/falhou \(/.test(msg));
  // 2 · a transcrição guardada ganha o Resumir
  await p.evaluate(() => { document.getElementById("conferir-painel").remove(); atendConf.erro = ""; });
  await p.evaluate(a => abrirFicha(a), A); await p.waitForTimeout(1200);
  await p.evaluate(a => verTranscricao(a), AN); await p.waitForTimeout(300);
  conf("2 · a transcrição sem resumo traz o botão Resumir", await p.locator("#modal button", { hasText: "Resumir" }).count() === 1);
  // 3 · falha da IA: avisa o motivo e não grava
  await p.evaluate(() => { postAtend = async () => ({ resumo: "", falha_resumo: "saldo da API da Anthropic esgotado; avise o Paulo" }); });
  await p.evaluate(a => resumirTranscricao(a), AN); await p.waitForTimeout(400);
  conf("3 · sem resumo, o aviso diz o motivo e a anotação fica como estava",
    (await p.evaluate(() => window._avisos.join("|"))).includes("O resumo não saiu (saldo da API") && /^Transcrição do atendimento/.test(T.clientes.find(x => x.id === A).campos.atendimento[0].texto));
  // 4 · com a IA de volta, o resumo vai à anotação do atendimento, com o anexo preservado
  await p.evaluate(() => { window._enviado = null; postAtend = async (q, b) => { window._enviado = JSON.parse(b); return { resumo: "Tem 60 anos.\nSolicitei: CTPS." }; }; });
  await p.evaluate(a => resumirTranscricao(a), AN); await p.waitForTimeout(600);
  const n = T.clientes.find(x => x.id === A).campos.atendimento[0];
  conf("4 · o resumo grava na anotação, que mantém o anexo da transcrição", n.texto === "Tem 60 anos.\nSolicitei: CTPS." && n.anexos[0].id === AN);
  conf("5 · a IA recebe só a conversa, sem o cabeçalho", await p.evaluate(() => window._enviado && window._enviado.texto === "[00:00] Falante 1: Bom dia."));
  conf("6 · sem erro de página", !erros.length);
  await nav.close(); s.close();
  const f = ok.filter(x => !x[1]).length;
  console.log(`${ok.length - f}/${ok.length} passaram`);
  process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
