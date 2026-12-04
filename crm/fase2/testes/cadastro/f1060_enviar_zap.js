// F1060 · Enviar pelo WhatsApp do CRM: a mensagem ao cliente (lembrete, cobrança, mensagem pronta) grava em zap_mensagens
// na conversa do cliente, depois de confirmar texto e número; sem conversa, abre uma pelo zap_abrir. Dados fictícios.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CLI_CHEIO, CASO1 } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const CONV = "d1060000-0000-0000-0000-000000000001", NOVA = "d1060000-0000-0000-0000-000000000002";

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
  }, [SUPA, SESSAO]);
  let temConversa = true;
  const escritas = [];
  await ctx.route(SUPA + "/**", rota => {
    const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    if (m !== "GET") {
      const corpo = rota.request().postData();
      escritas.push({ u, m, b: corpo ? JSON.parse(corpo) : null });
      if (/rpc\/zap_abrir/.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(NOVA) });
      return rota.fulfill({ status: 201, body: "" });
    }
    if (t === "zap_conversas" && /cliente_id=eq\./.test(u))
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(temConversa ? [{ id: CONV, telefone: "5500000000011" }] : []) });
    let corpo = FIX[t] || [];
    const f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
    if (f) corpo = corpo.filter(x => x.cliente_id === f[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = [], dialogos = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  p.on("dialog", d => { dialogos.push(d.message()); d.accept(); });
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);

  const TXT = "Olá, Cliente Teste! Sua perícia é amanhã às 9h.";
  await p.evaluate(([caso, t]) => msgCliente(caso, "", "", "", t), [CASO1, TXT]);
  const bt = '#modal button[title="Enviar pelo WhatsApp do CRM"]';
  conf("a caixa Mensagem ao cliente tem Enviar ao lado do Copiar", await p.$(bt));
  await p.click(bt);
  await p.waitForFunction(() => /fila do WhatsApp do CRM/.test(document.getElementById("aviso").textContent));
  const post = escritas.find(e => /rest\/v1\/zap_mensagens$/.test(e.u.split("?")[0]) && e.m === "POST");
  conf("Enviar grava POST em zap_mensagens com o texto, na conversa do cliente", post && post.b.texto === TXT && post.b.conversa_id === CONV
    && post.b.direcao === "saida" && post.b.status === "fila" && post.b.autor_id);
  conf("a confirmação mostra o número e o texto", dialogos[0] && dialogos[0].includes("(00) 00000-0011") && dialogos[0].includes(TXT));

  // sem conversa: abre pelo telefone principal (zap_abrir), como o Novo contato
  temConversa = false; escritas.length = 0;
  const r = await p.evaluate(c => enviarZapCliente(c, "Mensagem de teste"), CLI_CHEIO);
  const abrir = escritas.find(e => /rpc\/zap_abrir/.test(e.u));
  const post2 = escritas.find(e => /rest\/v1\/zap_mensagens$/.test(e.u.split("?")[0]) && e.m === "POST");
  conf("sem conversa, abre uma pelo telefone principal", r === true && abrir && /^55\d{10,11}$/.test(abrir.b.p_telefone));
  conf("e grava a mensagem na conversa aberta", post2 && post2.b.conversa_id === NOVA && post2.b.texto === "Mensagem de teste");

  // campo sem preencher não sai
  escritas.length = 0;
  const r3 = await p.evaluate(c => enviarZapCliente(c, "Pague por [FORMA DE PAGAMENTO]."), CLI_CHEIO);
  conf("mensagem com campo sem preencher não sai", r3 === false && !escritas.length);

  // sugestão do Claude enviada sai da lista (aceita), para não sair duas vezes
  escritas.length = 0;
  await p.evaluate(c => { D.sugestoes = [{ id: "s1060", tipo: "mensagem", titulo: "Aviso", texto: "t", criado_em: new Date().toISOString(),
    dados: { mensagem: "Olá, Cliente Teste! Recebemos o seu documento." } }]; return enviarSugestao(c, "s1060"); }, CLI_CHEIO);
  await p.waitForTimeout(200);
  const pat = escritas.find(e => /sugestoes\?id=eq\.s1060/.test(e.u) && e.m === "PATCH");
  conf("a sugestão enviada é gravada como aceita e sai da lista", pat && pat.b.status === "aceita"
    && escritas.some(e => /zap_mensagens/.test(e.u)) && await p.evaluate(() => !D.sugestoes.length));

  // recusa: confirmar Voltar não grava
  p.removeAllListeners("dialog"); p.on("dialog", d => d.dismiss()); escritas.length = 0;
  const r4 = await p.evaluate(c => enviarZapCliente(c, "Outra mensagem"), CLI_CHEIO);
  conf("Voltar na confirmação não grava", r4 === false && !escritas.some(e => /zap_mensagens/.test(e.u)));

  // quem não tem o WhatsApp do CRM não vê o botão
  const sem = await p.evaluate(c => {
    eu.papel = "colaborador"; window.lerTransicao = () => ({ ligada: true, niveis: { [eu.id]: 0 } });
    return { pode: podeEnviarZap(), html: btEnviarZap(c, "'x'") };
  }, CLI_CHEIO);
  conf("sem acesso ao WhatsApp do CRM, sem Enviar", sem.pode === false && sem.html === "");

  conf("sem erro de página", !erros.length);
  for (const [n, v] of ok) console.log(`${v ? "ok  " : "FALHOU"}  ${n}`);
  if (erros.length) console.log(erros.join("\n"));
  const falhas = ok.filter(([, v]) => !v).length + erros.length;
  console.log(`${ok.length - ok.filter(([, v]) => !v).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error("FALHA", e); process.exit(1); });
