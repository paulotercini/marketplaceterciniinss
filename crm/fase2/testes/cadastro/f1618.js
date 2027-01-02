// F1618 · o Gravar fica livre enquanto a gravação anterior é transcrita, e cada resumo vai à ficha de quem foi gravado.
// Microfone e banco simulados. Uso: node f1618.js (CEL=1 para o celular)
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1618";
fs.mkdirSync(OUT, { recursive: true });

const A = "c0000000-0000-0000-0000-000000000a34";
const K1 = "b0000000-0000-0000-0000-000000000a34", K2 = "b0000000-0000-0000-0000-000000000b34";
const CNIS = { em: "2026-10-08", nome: "Rosalina Ficta Moura", paginas: 3, qtVinculos: 1, nits: [], contribSemPerda: 150, indicadores: [],
  vinculos: [{ seq: 1, tipo: "Empregado", origem: "LOJAS FICTICIAS LTDA", codigo: "11.444.777/0001-61", inicio: "01/03/2012", fim: "31/05/2019", ultRemun: "05/2019", aberto: false, indicadores: [] },
    { seq: 2, tipo: "Benefício", especie: "31", origem: "AUXILIO DOENCA PREVIDENCIARIO", nb: "6123456780", inicio: "10/03/2018", fim: "20/05/2018", situacao: "CESSADO", aberto: false }],
  analise: { abertos: [], errosEmp: [], abaixo: [{ comp: "03/2018" }, { comp: "04/2018" }, { comp: "05/2018" }, { comp: "09/2018" }], mesAnt: "09/2026", agora: { tipo: "empregado" }, benefAtivos: [], qtComps: 174,
    contagem: { periodos: [["2012-03", "2019-05"]], carencia: 174, anos: 14, meses: 6, foraMinimo: 0 } } };
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "lembretes", "analises_direito", "anexos",
  "aposentadorias", "lista_pref", "andamento_tarefas", "modelos_mensagem", "credencial_vis", "apagados", "credenciais", "atribuicoes"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const pre = (id, pc, esp, ad) => ({ id, cliente_id: A, titulo: "", fase: "escritorio", pre_caso: true, beneficio: esp, protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [],
  arquivados: {}, marcadores: [], origem_lista: "🙋 Escritório", precaso: { id: pc, natureza: "", marc: {}, honorarios: "", quem: null, em: "2026-10-12" }, ad, criado_em: "2026-10-12T12:00:00Z" });
dados.clientes.push({ id: A, nome: "Rosalina Ficta Moura", cpf: "70010020133", dn: "1962-04-20", sexo: "F", criado_em: "2026-10-01T12:00:00Z",
  dossie: { meuinss: { em: "2026-10-08T10:00:00Z" } }, triagem: { pdf: { cnis: CNIS } }, campos: {} });
dados.casos.push(pre(K1, "pc_r1", "", { fora: [], beneficios: { tempo: ["idade"], incapacidade: ["b31"] }, valores: {}, tempos: [] }),
  pre(K2, "pc_r2", "BPC/LOAS", { fora: [], beneficios: { bpc: ["idoso"] }, valores: {}, tempos: [] }));
dados.anexos.push({ id: "ax_res", cliente_id: A, origem: "dossie", nome: "CNIS · CNIS resumido (vinculos).pdf", caminho: "dossie/70010020133/CNIS/CNIS resumido (vinculos).pdf", tipo: "application/pdf", criado_em: "2026-10-08T10:00:00Z" },
  { id: "ax_dec", cliente_id: A, origem: "dossie", nome: "Declaracao · Declaracao de beneficiario.pdf", caminho: "dossie/70010020133/Declaracao/Declaracao de beneficiario.pdf", tipo: "application/pdf", criado_em: "2026-10-08T10:00:00Z" });
const B = "c0000000-0000-0000-0000-000000000b18";
dados.clientes.push({ id: B, nome: "Cliente Teste", cpf: "", dn: "1970-01-01", sexo: "M", criado_em: "2026-10-01T12:00:00Z", campos: {} });
const banco = new Banco(dados);
const T = banco.t;

const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: process.env.CEL ? { width: 390, height: 844 } : { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { const t = window._trilha = { stop() {} }; return { getTracks: () => [t] }; };
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request: async () => { window._acesa = (window._acesa || 0) + 1; return { release() { window._acesa--; } }; } } });
    window.MediaRecorder = class { constructor() { this.mimeType = "audio/webm;codecs=opus"; this.state = "inactive"; }
      static isTypeSupported() { return true; }
      start() { this.state = "recording"; }
      requestData() {}
      stop() { this.state = "inactive"; this.ondataavailable({ data: new Blob([new Uint8Array(5000)]) }); this.onstop(); } };
  });
  let presos = [], preso = true, falhar = false; const texto = () => JSON.stringify({ texto: "[00:00] Falante 1: Bom dia.", falantes: 1, minutos: 1, segundos: 60 });
  let audios = 0;
  await ctx.route(/functions\/v1\/atendimento_transcricao/, async r => {
    const json = /json/.test(r.request().headers()["content-type"]);
    if (json) return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ resumo: "Resumo do atendimento." }) });
    audios++;
    if (preso) await new Promise(ok => presos.push(ok));
    if (falhar) return r.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ erro: "fora do ar" }) });
    r.fulfill({ status: 200, contentType: "application/json", body: texto() });
  });
  const soltar = () => { presos.forEach(f => f()); presos = []; };
  const p = await ctx.newPage(), erros = [];
  p.on("pageerror", e => erros.push(e.message));
  const abrirApp = async q => { await q.goto(`http://127.0.0.1:${s.address().port}/app.html`.replace("app.html", "")); await q.waitForSelector("#app.logado", { timeout: 15000 });
    await q.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await q.evaluate(() => { confirmar = async () => true; }); };
  await abrirApp(p);
  const notas = id => ((T.clientes.find(x => x.id === id).campos || {}).atendimento || []);
  const transc = id => T.anexos.filter(a => a.origem === "transcricao" && a.cliente_id === id);
  const ficha = async id => { await p.evaluate(a => abrirFicha(a), id); await p.waitForTimeout(500); };
  // o clique é o do botão de verdade: desativado, não responde
  const gravar = async () => { await p.evaluate(() => document.getElementById("ficha-gravar").click()); await p.waitForTimeout(250);
    await p.evaluate(() => { const b = document.querySelector('dialog.confirmar[open] button[value="sem"]'); if (b) b.click(); }); await p.waitForTimeout(250); };
  const est = () => p.evaluate(() => { const b = document.getElementById("ficha-gravar"); return { dis: b.disabled, rot: b.title.split(":")[0], rec: !!atendRec, env: atendEnviando, fila: atendFila.length }; });

  // 1 · o relato: atendimento longo de A em transcrição, e o cliente B logo em seguida
  await ficha(A); await gravar(); await gravar();
  let e = await est(); conf(`1 · A em transcrição e o Gravar livre (${JSON.stringify(e)})`, e.env && !e.dis && e.rot === "Gravar");
  await ficha(B); await gravar();
  e = await est(); conf("2 · B grava durante a transcrição de A", e.rec && e.env);
  preso = false; soltar(); await p.waitForTimeout(700);
  e = await est(); conf("3 · A termina e a gravação de B continua", e.rec && !e.env && e.rot === "Parar");
  conf("4 · o resumo de A está na ficha de A, e nada em B", notas(A).length === 1 && transc(A).length === 1 && !notas(B).length && !transc(B).length);
  conf("5 · os trechos de B seguem guardados no aparelho", await p.evaluate(async () => !!(await gravOp("meta", "readonly", s => s.get("atual")))));
  await gravar(); await p.waitForTimeout(600);
  conf("6 · o resumo de B está na ficha de B", notas(B).length === 1 && transc(B).length === 1 && notas(A).length === 1);

  // 7 · F1010: a gravação interrompida de A não se emenda com a de B
  await ficha(A); await gravar(); await p.evaluate(() => window._trilha.onended()); await p.waitForTimeout(300);
  await ficha(B); await gravar(); await p.waitForTimeout(500);
  conf("7 · a interrompida de A vai à fila e B começa separado", (await p.evaluate(b => !!atendRec && atendVivo.cli === b && !atendVivo.antes.length, B)) && notas(A).length === 2 && notas(B).length === 1);
  await gravar(); await p.waitForTimeout(500);
  conf("8 · B recebe apenas a própria gravação", notas(B).length === 2 && notas(A).length === 2);

  // 9 · falha de A durante a gravação de B: nada se perde
  await ficha(A); preso = true; falhar = true; await gravar(); await gravar();
  await ficha(B); await gravar(); preso = false; soltar(); await p.waitForTimeout(500);
  conf("9 · A falha e B continua gravando, com A na fila", await p.evaluate(() => !!atendRec && atendFila.length === 1 && atendFila[0].falhou));
  falhar = false; await gravar(); await p.waitForTimeout(600);
  await ficha(A); e = await est();
  conf(`10 · terminada a de B, a ficha de A mostra Repetir (${e.rot})`, e.rot === "Repetir" && notas(B).length === 3);
  await gravar(); await p.waitForTimeout(600);
  conf("11 · o Repetir grava em A", notas(A).length === 3 && (await est()).rot === "Gravar");

  // 12 · o banco recusa o resumo de A com B na tela: o texto não vai ao campo de B
  await p.route(/rest\/v1\/clientes\?id=eq/, r => r.request().method() === "PATCH" ? r.fulfill({ status: 500, body: "{}" }) : r.fallback());
  preso = true; await gravar(); await gravar(); await ficha(B); preso = false; soltar(); await p.waitForTimeout(700);
  conf("12 · resumo recusado: sem anotação rápida aberta em B, áudio guardado", await p.evaluate(a => !document.getElementById("ar-texto") && atendGravado && atendGravado.cli === a, A));
  await p.unroute(/rest\/v1\/clientes\?id=eq/); const na = audios; await ficha(A); await gravar(); await p.waitForTimeout(500);
  conf("13 · o Repetir grava sem transcrever de novo", notas(A).length === 4 && audios === na);

  // 14 · no atendimento, o cliente é o aberto, e não o da última gravação pela ficha
  await ficha(B); await gravar(); await gravar(); await p.waitForTimeout(500);
  await p.evaluate(([a, x]) => abrirAtendimentoDe(a, x), [A, "pc_r1"]); await p.waitForTimeout(600);
  await p.evaluate(() => gravarNoAtendimento()); await p.waitForTimeout(300);
  conf("14 · gravação do atendimento de A com o cliente A", await p.evaluate(a => atendVivo && atendVivo.cli === a, A));
  preso = true; await p.evaluate(() => gravarNoAtendimento()); await p.waitForTimeout(400);
  conf("15 · o atendimento informa Transcrevendo a anterior", await p.evaluate(() => !!atendEnviando && /Transcrevendo a anterior/.test(botaoGravarAtend())));

  // 16 · segunda aba durante a transcrição: não repete o que a primeira já transcreveu
  const nA = notas(A).length, nAud = audios, q = await ctx.newPage(); await abrirApp(q); await q.waitForTimeout(2200);
  await q.evaluate(() => { if (atendGravado) transcreverAtendimento(); }); await q.waitForTimeout(300);
  preso = false; soltar(); await p.waitForTimeout(900);
  conf(`16 · uma só transcrição nas duas abas (${notas(A).length - nA}, ${audios - nAud})`, notas(A).length === nA + 1 && audios === nAud && await q.evaluate(() => !atendEnviando && !atendGravado && !atendFila.length));
  conf("17 · a anotação fica presa ao pré-caso do atendimento", notas(A).slice(-1)[0].precaso_id === "pc_r1");
  await q.close();

  // 18 · a tela fechada durante a transcrição: o áudio volta do aparelho
  await p.evaluate(a => sairModoAtendimento(a, true), A).catch(() => {}); await p.waitForTimeout(300);
  await ficha(B); preso = true; await gravar(); await gravar(); await p.reload(); await p.waitForSelector("#app.logado", { timeout: 15000 }); await p.waitForTimeout(2300);
  preso = false; soltar(); await ficha(B);
  conf("18 · depois de recarregar, Repetir na ficha de quem foi gravado", (await est()).rot === "Repetir");
  conf("19 · sem erro de página", !erros.length);
  await p.screenshot({ path: OUT + "/fim.png" });
  await nav.close(); s.close();
  const n = ok.filter(x => x[1]).length; console.log(`\nF1618: ${n}/${ok.length}`, erros.join("|"));
  process.exit(n === ok.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
