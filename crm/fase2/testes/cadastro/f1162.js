// F1162 · o Conferir agora: no meio do atendimento gravado, manda o que foi falado até aqui à função
// atendimento_transcricao (texto e dados do CRM, conferir: true) e mostra as pendências num quadro, sem parar
// a gravação e sem gravar nada. Microfone e MediaRecorder simulados, banco simulado. Uso: node f1162.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";

const A = "c0000000-0000-0000-0000-000000001162";
const K1 = "b0000000-0000-0000-0000-000000001162";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "lembretes", "analises_direito", "anexos",
  "aposentadorias", "lista_pref", "andamento_tarefas", "modelos_mensagem", "credencial_vis", "apagados", "credenciais", "atribuicoes"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
dados.clientes.push({ id: A, nome: "Cliente Teste", cpf: "70010020133", dn: "1962-04-20", sexo: "F", criado_em: "2026-10-01T12:00:00Z", campos: {} });
dados.casos.push({ id: K1, cliente_id: A, titulo: "", fase: "escritorio", pre_caso: true, beneficio: "", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [],
  arquivados: {}, marcadores: [], origem_lista: "🙋 Escritório", precaso: { id: "pc_1162", natureza: "", marc: {}, honorarios: "", quem: null, em: "2026-10-12" },
  ad: { fora: [], beneficios: { incapacidade: ["b31"] }, valores: {}, tempos: [] }, criado_em: "2026-10-12T12:00:00Z" });
dados.anexos.push({ id: "ax_cnis", cliente_id: A, origem: "dossie", nome: "CNIS · CNIS resumido (vinculos).pdf", caminho: "dossie/x/CNIS.pdf", tipo: "application/pdf", criado_em: "2026-10-08T10:00:00Z" });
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
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  await instalarBanco(ctx, { SUPA, SESSAO, banco });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { const t = window._trilha = { stop() {} }; return { getTracks: () => [t] }; };
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request: async () => ({ release() {} }) } });
    window.MediaRecorder = class { constructor() { this.mimeType = "audio/webm;codecs=opus"; this.state = "inactive"; }
      static isTypeSupported() { return true; }
      start() { this.state = "recording"; }
      requestData() { this.ondataavailable({ data: new Blob([new Uint8Array(3000)]) }); }
      stop() { this.state = "inactive"; this.ondataavailable({ data: new Blob([new Uint8Array(2000)]) }); this.onstop(); } };
  });
  let falharConf = false, pedidos = [];
  await ctx.route(/functions\/v1\/atendimento_transcricao/, async r => {
    const tipo = r.request().headers()["content-type"] || "", corpo = /json/.test(tipo) ? JSON.parse(r.request().postData() || "{}") : null;
    pedidos.push({ tipo, tam: (r.request().postDataBuffer() || []).length, url: r.request().url(), corpo });
    if (corpo && corpo.conferir) {
      if (falharConf) return r.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ erro: "a conferência falhou, tente de novo" }) });
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ pendencias: ["Perguntar: desde quando não consegue trabalhar.", "Pedir: relatório do ortopedista atualizado."] }) });
    }
    if (corpo) return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ resumo: "Informou que trabalhou na roça.\nDefinir retorno." }) });
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ texto: "[00:00] Falante 1: Bom dia.\n[00:04] Falante 2: Não consigo trabalhar.", falantes: 2, minutos: 1, segundos: 120 }) });
  });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push(e.message));
  p.on("dialog", d => d.accept());
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado", { timeout: 15000 });
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(([a, x]) => abrirAtendimentoDe(a, x), [A, "pc_1162"]); await p.waitForTimeout(500);
  await p.click(".atend-notas-bt"); await p.waitForTimeout(200);
  const confBt = () => p.evaluate(() => [...document.querySelectorAll(".conf-bt")].map(b => b.textContent.trim()));
  conf("antes de gravar não há Conferir agora", (await confBt()).length === 0);
  await p.click("#atend-gravar"); await p.waitForTimeout(200);
  conf("gravando, o Conferir agora aparece ao lado do Parar", await p.evaluate(() => { const b = document.querySelector("#atend-gravar + .conf-bt") || document.querySelector("#atend-gravar ~ .conf-bt");
    return !!b && /Conferir agora/.test(b.textContent) && /Parar/.test(document.getElementById("atend-gravar").textContent); }));
  const nAnexos = T.anexos.length, nAnd = T.andamentos.length;
  await p.click(".adr-bt.conf-bt"); await p.waitForTimeout(1500);
  const conf1 = pedidos.filter(x => x.corpo && x.corpo.conferir), aud = pedidos.filter(x => !x.corpo);
  conf(`o que foi gravado até aqui vai como áudio, sem parar (${JSON.stringify(aud.map(x => x.tam))})`, aud.length === 1 && aud[0].tam === 3000 && /resumo=nao&desde=0$/.test(aud[0].url));
  const cx = (conf1[0] || {}).corpo || {};
  conf("a conferência leva o texto e os dados do CRM (idade, caso, documentos já guardados)", conf1.length === 1 && /Não consigo trabalhar/.test(cx.texto)
    && cx.contexto && cx.contexto.idade >= 64 && cx.contexto.sexo === "F" && Array.isArray(cx.contexto.casos) && cx.contexto.casos.length >= 1
    && (cx.contexto.documentos || []).includes("CNIS · CNIS resumido (vinculos).pdf"));
  const itens = () => p.evaluate(() => [...document.querySelectorAll("#conferir-painel li")].map(l => l.textContent.replace(/\s+/g, " ").trim()));
  const it = await itens();
  conf(`o quadro mostra as pendências com o rótulo (${JSON.stringify(it)})`, it.length === 2 && /^Perguntar ?desde quando/.test(it[0]) && /^Pedir ?relatório do ortopedista/.test(it[1]));
  conf("a gravação continua: o botão segue em Parar", await p.evaluate(() => !!atendRec && /Parar/.test(document.getElementById("atend-gravar").textContent)));
  conf("nada foi gravado no CRM", T.anexos.length === nAnexos && T.andamentos.length === nAnd && !((T.clientes.find(x => x.id === A).campos || {}).atendimento || []).length);
  falharConf = true;
  await p.click(".adr-bt.conf-bt"); await p.waitForTimeout(1500);
  conf("a falha aparece no quadro e a gravação continua", await p.evaluate(() => /A conferência falhou/.test(document.getElementById("conferir-painel").textContent) && !!atendRec));
  falharConf = false;
  const n0 = pedidos.length;
  await p.click("#atend-gravar"); await p.waitForTimeout(800);
  const fim = pedidos.slice(n0);
  conf("o Parar segue transcrevendo e resumindo como antes, sem conferência", fim.length === 2 && !fim[0].corpo && fim[1].corpo && !fim[1].corpo.conferir);
  conf("parado, o Conferir agora some", (await confBt()).length === 0);
  await p.click(".conf-fechar"); await p.waitForTimeout(100);
  conf("o × fecha o quadro", await p.$("#conferir-painel") === null);
  // no topo da ficha, ao lado do microfone
  await p.evaluate(a => { window.confirm = () => true; return sairModoAtendimento(a, true); }, A).catch(() => {}); await p.waitForTimeout(500);
  await p.evaluate(a => abrirFicha(a), A); await p.waitForTimeout(600);
  await p.click("#ficha-gravar"); await p.waitForTimeout(200);
  await p.evaluate(() => { const b = document.querySelector('dialog.confirmar[open] button[value="sem"]'); if (b) b.click(); }); await p.waitForTimeout(300);
  conf("no topo da ficha, gravando, o Conferir fica junto do microfone", await p.evaluate(() => { const b = document.querySelector(".det-mais-col .conf-ficha"); return !!b && !!atendRec && b.offsetParent !== null; }));
  await p.click("#ficha-gravar"); await p.waitForTimeout(800);
  conf("sem erro de página", !erros.length);
  await nav.close(); s.close();
  const n = ok.filter(x => x[1]).length; console.log(`\nF1162: ${n}/${ok.length}`);
  process.exit(n === ok.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
