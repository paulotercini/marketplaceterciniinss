// ATENDIMENTO PELO CRM (o que o escritório usava no SMBot): abas Pendentes /
// Atendendo / Retornos / Encerradas, setor e etiquetas na conversa, protocolo,
// "/" das mensagens prontas, agendar, responder citando, reagir e encerrar com
// observação. Dados fictícios.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CLI_CHEIO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const Z1 = "d1000000-0000-0000-0000-000000000001", Z2 = "d1000000-0000-0000-0000-000000000002";
const SETOR = "e1000000-0000-0000-0000-000000000001", ETQ = "e2000000-0000-0000-0000-000000000001";
const AT1 = "e3000000-0000-0000-0000-000000000001";
const T = {
  zap_conversas: [
    { id: Z1, telefone: "5516999990001", chave: "99990001", nome_perfil: "Cliente Ficta", cliente_id: CLI_CHEIO, atendente_id: null,
      status: "aberta", nao_lidas: 1, ultima_em: "2026-10-05T13:00:00Z", ultimo_texto: "Chegou carta do INSS", bot_ativo: false,
      setor_id: SETOR, atendimento_id: AT1, fixada: true },
    { id: Z2, telefone: "5511988887777", chave: "88887777", nome_perfil: "Outra pessoa", cliente_id: null, atendente_id: null,
      status: "resolvida", nao_lidas: 0, ultima_em: "2026-10-04T13:00:00Z", ultimo_texto: "obrigada", bot_ativo: false },
  ],
  zap_mensagens: [
    { id: "m1", seq: 1, conversa_id: Z1, direcao: "entrada", tipo: "texto", texto: "Chegou carta do INSS marcando perícia", externo_id: "WA1", status: "entregue", criado_em: "2026-10-05T12:59:00Z" },
    { id: "m2", seq: 2, conversa_id: Z1, direcao: "entrada", tipo: "texto", texto: "pode ser de manhã?", externo_id: "WA2", responde_externo: "WA1", status: "entregue", criado_em: "2026-10-05T13:00:00Z" },
  ],
  zap_setores: [{ id: SETOR, nome: "Jurídico", cor: "#7a3fd1", ordem: 1, ativo: true }],
  zap_etiquetas: [{ id: ETQ, texto: "URGENTE", cor: "#d32f2f", ordem: 1 }],
  zap_conversa_etiquetas: [{ conversa_id: Z1, etiqueta_id: ETQ }],
  zap_retornos: [{ id: "r1", conversa_id: Z1, quando: "2026-10-06T12:00:00Z", colaborador_id: null, nota: "ver perícia", feito_em: null }],
  zap_reacoes: [{ mensagem_id: "m1", de: "cliente", emoji: "🙏" }],
  zap_atendimentos: [{ id: AT1, numero: 4217 }],
};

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
  const escritas = [];
  await ctx.route(SUPA + "/**", rota => {
    const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (m !== "GET") {
      const corpo = rota.request().postData();
      escritas.push({ u, m, b: corpo ? JSON.parse(corpo) : null });
      if (/rpc\/zap_encerrar/.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: "4217" });
      if (/rpc\/zap_buscar/.test(u)) return rota.fulfill({ status: 200, contentType: "application/json",
        body: JSON.stringify([{ mensagem_id: "m1", conversa_id: Z1, direcao: "entrada", tipo: "texto", texto: "Chegou carta do INSS marcando perícia", momento: "2026-10-05T12:59:00Z" }]) });
      return rota.fulfill({ status: 204, body: "" });
    }
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    let corpo = T[t] || FIX[t] || [];
    const conv = u.match(/conversa_id=eq\.([0-9a-f-]+)/);
    if (conv) corpo = corpo.filter(x => x.conversa_id === conv[1]);
    const id = u.match(/[?&]id=eq\.([0-9a-z-]+)/);
    if (id) corpo = corpo.filter(x => x.id === id[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.evaluate(() => { D.modelos = [{ id: "mo1", titulo: "Lembrete de perícia", atalho: "pericia", contexto: "pericia", texto: "Olá, {primeiro_nome}! Lembrete da perícia." }]; });

  await p.evaluate(() => { zapFiltro = "sem"; irPara("whatsapp"); });   // F1256 · sem atendente fica em Pendentes
  await p.waitForSelector(".zap-conv");
  const abas = await p.textContent(".zl-cab");
  conf("filas Novas, Minhas, Pendentes, Equipe e Encerradas, sem Retornos (F1256)", ["Novas", "Minhas", "Pendentes", "Equipe", "Encerradas"].every(x => abas.includes(x)) && !abas.includes("Retornos"));
  const cartao = await p.textContent(`.zap-conv[data-zc="${Z1}"]`);
  conf("o cartão mostra setor, etiqueta e o retorno marcado, no grupo das fixadas", cartao.includes("Jurídico") && cartao.includes("URGENTE") && cartao.includes("Retorno") && (await p.textContent(".zl-lista")).startsWith("Fixadas"));
  await p.click('.zl-filas [data-zf="fim"]');   // F1252 · Encerradas virou aba
  conf("Encerradas traz a resolvida", (await p.textContent(".zap-lado")).includes("Outra pessoa"));
  await p.click('[data-zf="sem"]');

  await p.click(`.zap-conv[data-zc="${Z1}"]`);
  await p.waitForSelector(".zap-topo");
  const topo = await p.textContent(".zap-topo");
  conf("o cabeçalho tem setor, etiquetas, o retorno já marcado e encerrar, sem o protocolo", !topo.includes("Protocolo") && topo.includes("Jurídico") && topo.includes("URGENTE") && topo.includes("Retorno") && topo.includes("Encerrar"));
  conf("no computador o Encerrar fica à vista no topo, fora do ⋯ (F468)", await p.evaluate(() => { const b = document.querySelector(".zt-acoes>.zt-btn.zt-fim"), m = document.querySelector(".zt-menu .zt-cel.zt-fim"); return !!b && b.offsetWidth > 0 && (!m || getComputedStyle(m).display === "none"); }));
  conf("no computador o Transferir fica à vista no topo, fora do ⋯ (F471)", await p.evaluate(() => { const b = document.querySelector(".zt-acoes>.zt-btn.zt-trans"), m = document.querySelector(".zt-menu .zt-cel.zt-trans"); return !!b && b.offsetWidth > 0 && (!m || getComputedStyle(m).display === "none"); }));
  conf("no computador a lupa da busca fica à vista no topo, fora do ⋯ (F471)", await p.evaluate(() => { const b = document.querySelector(".zt-acoes>.zt-btn.zt-lupa"), m = document.querySelector(".zt-menu .zt-cel.zt-lupa"); return !!b && b.offsetWidth > 0 && !b.querySelector(".lbl") && (!m || getComputedStyle(m).display === "none"); }));
  conf("no computador o Desler fica à vista no topo, e o ⋯ não tem Setor, Etiquetas, Agenda nem Abrir no aparelho (F471)", await p.evaluate(() => { const b = document.querySelector(".zt-acoes>.zt-btn.zt-desler"), m = document.querySelector(".zt-menu"); return !!b && b.offsetWidth > 0 && !/Setor|Etiquetas|Agenda de atendimentos|Abrir no aparelho|Quem escreve…/.test(m.textContent); }));
  const painel = await p.textContent("#zap-painel");
  conf("o painel ao lado mostra o cliente vinculado e o caso", painel.includes("Ficha do cliente") && painel.includes("Caso"));
  conf("a resposta do cliente mostra a mensagem citada", (await p.textContent("#zb-m2 .zap-cit")).includes("Chegou carta do INSS"));
  conf("a reação do cliente aparece embaixo da mensagem", (await p.textContent("#zap-msgs")).includes("🙏"));

  // "/" abre as mensagens prontas pelo atalho
  await p.fill("#zap-txt", "/peri");
  await p.dispatchEvent("#zap-txt", "input");
  conf("digitar / mostra as mensagens prontas pelo atalho", (await p.textContent("#zap-sug")).includes("/pericia"));
  await p.click("#zap-sug button");
  conf("escolher preenche o campo com o nome", (await p.inputValue("#zap-txt")).startsWith("Olá,") && !(await p.inputValue("#zap-txt")).includes("{primeiro_nome}"));

  // responder citando
  await p.evaluate(() => responderMsg("m1"));
  conf("responder mostra a faixa da mensagem citada", (await p.textContent(".zap-resp")).includes("Chegou carta"));
  await p.fill("#zap-txt", "Pode sim, às 9h");
  await p.click("#zap-enviar");
  await p.waitForTimeout(300);
  const env = escritas.find(e => e.m === "POST" && /zap_mensagens/.test(e.u) && e.b && e.b.texto === "Pode sim, às 9h");
  conf("o envio leva a citação (responde_a) e vai para a fila", env && env.b.responde_a === "m1" && env.b.status === "fila");

  // agendar
  await p.fill("#zap-txt", "Lembrete: amanhã é a perícia");
  await p.evaluate(() => agendarZap());
  await p.fill("#za-dia", "2030-01-10");
  await p.fill("#za-hora", "08:30");
  await p.click("#za-ok");
  await p.waitForTimeout(300);
  const ag = escritas.find(e => e.m === "POST" && /zap_mensagens/.test(e.u) && e.b && e.b.status === "agendada");
  conf("agendar grava a mensagem como agendada, com a hora", ag && ag.b.texto.includes("amanhã") && /^2030-01-10T11:30/.test(ag.b.enviar_em));

  // reagir
  await p.evaluate(() => reagirMsg("m2"));
  await p.click('[data-zr="👍"]');
  await p.waitForTimeout(300);
  const rc = escritas.find(e => /zap_reacoes/.test(e.u));
  conf("reagir põe a reação do escritório na fila da ponte", rc && rc.b.emoji === "👍" && rc.b.status === "fila" && rc.b.de === "escritorio");

  // F188 · áudio gravado não sai sozinho: fica a prévia com Enviar áudio
  const antesAudio = escritas.length;
  await p.evaluate(() => { zapAudio = { blob: new Blob(["x"], { type: "audio/webm" }), conversa: zapAberta, url: "blob:teste" }; pintarConversaGuardando(); });
  conf("áudio gravado mostra a prévia com Enviar áudio e não grava nada sozinho",
    (await p.textContent(".zap-audio-prev")).includes("Enviar áudio") && escritas.length === antesAudio);
  await p.evaluate(() => { descartarAudioZap(); pintarConversaGuardando(); });
  conf("descartar some com a prévia", !(await p.$(".zap-audio-prev")));

  // F191 · busca dentro das mensagens: acha a frase e abre a conversa nela
  await p.fill("#zl-busca", "perícia");
  await p.dispatchEvent("#zl-busca", "input");
  await p.waitForSelector(".zl-achado", { timeout: 5000 }).catch(() => {});
  conf("a busca procura dentro das mensagens e marca o trecho", ((await p.textContent(".zl-lista").catch(() => "")) || "").includes("Nas mensagens") && !!(await p.$(".zl-achado mark")));
  await p.fill("#zl-busca", ""); await p.dispatchEvent("#zl-busca", "input");
  // F410 · a busca procura em todas as filas: a encerrada aparece estando em Novas
  await p.evaluate(() => { zapFiltro = "novas"; pintarListaZap(); });
  const semBusca = await p.textContent(".zl-lista");
  await p.fill("#zl-busca", "outra pes"); await p.dispatchEvent("#zl-busca", "input");
  await p.waitForTimeout(200);
  const comBusca = await p.textContent(".zl-lista");
  conf("a busca acha a conversa encerrada fora da fila aberta", !semBusca.includes("Outra pessoa") && comBusca.includes("Outra pessoa") && comBusca.includes("Encerradas"));
  await p.fill("#zl-busca", ""); await p.dispatchEvent("#zl-busca", "input");
  await p.evaluate(() => { zapFiltro = "sem"; pintarListaZap(); });

  // F191 · aviso sonoro: mensagem nova numa conversa minha ou sem dono toca
  await p.evaluate(() => { window._toques = []; tocarAvisoZap = t => _toques.push(t); zapSomVisto = null; });
  await p.evaluate(() => vigiarZapSom());
  conf("a primeira olhada só aprende, sem tocar", (await p.evaluate(() => _toques.length)) === 0);
  T.zap_conversas[0].nao_lidas = 3;
  await p.evaluate(() => vigiarZapSom());
  conf("mensagem nova numa conversa sem dono toca o aviso com o texto dela", /: (pode ser de manhã\?|Chegou carta)/.test(await p.evaluate(() => _toques.join("|"))));
  // F398 · o aviso do navegador traz o texto e a transcrição do áudio, como no celular
  conf("o corpo do aviso traz o texto e o áudio transcrito", await p.evaluate(() =>
    corpoAvisoZap({tipo:"texto", texto:"Bom dia"}) === "Bom dia" &&
    corpoAvisoZap({tipo:"audio", texto:"quero saber do meu processo"}) === "🎤 quero saber do meu processo" &&
    corpoAvisoZap({tipo:"audio", texto:null, momento:new Date().toISOString()}) === null &&
    corpoAvisoZap({tipo:"audio", texto:null, momento:"2020-01-01T00:00:00Z"}) === "🎤 Áudio" &&
    corpoAvisoZap({tipo:"audio", texto:"[áudio não transcrito]", momento:new Date().toISOString()}) === "🎤 Áudio"));

  // F409 · a conversa silenciada não toca o aviso do navegador
  conf("a conversa silenciada não avisa", await p.evaluate(async () => {
    const id = (await todas("zap_conversas","select=id&nao_lidas=gt.0"))[0].id;
    zapSilencio.set(id, new Date(Date.now()+3600e3).toISOString());
    const antes = _toques.length; zapSomVisto = null; await vigiarZapSom();
    zapSomVisto.conv.set(id, 0); await vigiarZapSom();
    const ok = silenciadaZap(id) && _toques.length === antes; zapSilencio.clear(); return ok;
  }));

  // F192 · quem conversa não é o cliente (a mãe fala pelo filho)
  await p.evaluate(id => { zapConvs.find(x => x.id === id).nao_lidas = 2; return abrirConversa(id); }, Z1);   // chega mensagem com a conversa aberta
  await p.waitForSelector(".zap-topo");
  // F483 · a recarga com a conversa aberta não lê; o clique no nome lê; o botão Lida tira sem responder
  conf("F483 · a conversa aberta pela recarga continua nova, e o topo oferece Lida", await p.evaluate(id => {
    const c = zapConvs.find(x => x.id === id); const b = document.querySelector(".zt-acoes>.zt-desler");
    return c.nao_lidas > 0 && !!b && b.textContent.trim() === "Lida"; }, Z1));
  await p.evaluate(() => marcarNaoLida());
  conf("F480 · Lida grava zero e o topo volta a Desler", await p.evaluate(id => zapConvs.find(x => x.id === id).nao_lidas === 0
    && document.querySelector(".zt-acoes>.zt-desler").textContent.trim() === "Desler", Z1));
  conf("F483 · o clique no nome lê a conversa", await p.evaluate(async id => {
    const c = zapConvs.find(x => x.id === id); c.nao_lidas = 2; await abrirConversa(id);
    const antes = c.nao_lidas === 2; await abrirConversa(id, true); return antes && c.nao_lidas === 0; }, Z1));
  conf("nome do WhatsApp diferente do cliente: o cabeçalho pergunta quem conversa", (await p.textContent(".zap-topo")).includes("Informar quem conversa"));
  await p.evaluate(() => quemConversa());
  await p.click('[name=zq][value=outro]');
  await p.fill("#zq-nome", "Maria Ficta");
  await p.selectOption("#zq-rel", "mãe");
  await p.click("#zq-ok");
  await p.waitForTimeout(300);
  const qc = escritas.find(e => /zap_conversas\?id=eq/.test(e.u) && e.b && e.b.contato_nome === "Maria Ficta");
  conf("guardar grava quem conversa e a relação", qc && qc.b.contato_relacao === "mãe");
  const topoQ = await p.textContent(".zap-topo");
  conf("o cabeçalho mostra quem fala e por qual cliente", topoQ.includes("Maria Ficta") && /Cliente: Aurélia[^·]*· escreve o\(a\) mãe/.test(topoQ));

  // F192 · foto grande: sobre a tela inteira, fecha com um clique
  await p.evaluate(() => verFotoGrande("data:image/gif;base64,R0lGODlhAQABAAAAACw="));
  conf("a foto grande abre sobre a tela inteira", !!(await p.$(".foto-grande")));
  await p.mouse.click(10, 10);
  conf("um clique fora fecha a foto", !(await p.$(".foto-grande")));

  // F1442 · Dispensar com a palavra escrita no topo (1440 px) e na linha da lista em Novas, sem abrir a conversa
  await p.evaluate(async id => { const c = zapConvs.find(x => x.id === id); c.atendente_id = eu.id;
    c.ultima_entrada_em = new Date(Date.now() - 36e5).toISOString(); c.ultima_resposta_em = null; c.dispensada_em = null; await abrirConversa(id); }, Z1);
  conf("F1442 · o Dispensar do topo aparece com a palavra escrita no computador de 1440 px", await p.evaluate(() => {
    const b = document.querySelector(".zt-acoes>.zt-btn.zt-disp"), l = b && b.querySelector(".lbl");
    return !!b && getComputedStyle(b).display !== "none" && !!l && getComputedStyle(l).display !== "none" && l.textContent.trim() === "Dispensar"; }));
  await p.evaluate(id => { const c = zapConvs.find(x => x.id === id); c.nao_lidas = 1; zapAberta = null; zapFiltro = "novas"; pintarListaZap(); }, Z1);
  conf("F1442 · a linha da conversa em Novas tem o botão Dispensar", !!(await p.$(`.zap-conv[data-zc="${Z1}"] .zc-disp`)));
  if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
  escritas.length = 0;
  await p.click(`.zap-conv[data-zc="${Z1}"] .zc-disp`);
  await p.waitForTimeout(300);
  const dsp = escritas.find(e => /zap_conversas\?id=eq/.test(e.u) && e.b && e.b.dispensada_em);
  conf("F1442 · Dispensar na lista grava dispensada_em, zera a não lida e não abre a conversa",
    !!dsp && dsp.b.nao_lidas === 0 && await p.evaluate(() => zapAberta === null));
  conf("F1442 · a conversa dispensada sai de Novas", !(await p.$(`.zap-conv[data-zc="${Z1}"]`)) || await p.evaluate(() => zapFiltro !== "novas"));
  await p.evaluate(async id => { const c = zapConvs.find(x => x.id === id); c.atendente_id = null; c.ultima_entrada_em = null; await abrirConversa(id); }, Z1);

  // encerrar com observação
  await p.evaluate(() => encerrarConversa());
  await p.fill("#ze-obs", "Perícia confirmada para dia 10");
  await p.click("#ze-ok");
  await p.waitForTimeout(400);
  const enc = escritas.find(e => /rpc\/zap_encerrar/.test(e.u));
  conf("encerrar chama zap_encerrar com a observação", enc && enc.b.p_obs === "Perícia confirmada para dia 10" && enc.b.p_conversa === Z1);

  // F185 · corrigir a conexão pelo CRM: o pedido vai para zap_comando
  conf("sem sinal da ponte, a lista oferece Corrigir conexão", (await p.textContent(".zap-estado.zl-faixa")).includes("Corrigir conexão"));
  await p.evaluate(() => { D.config.set("zap_status", "ligado"); D.config.set("zap_visto_em", new Date().toISOString()); abrirConexaoZap(); });
  await p.click('#zx-painel button:has-text("Reconectar agora")');
  await p.waitForTimeout(300);
  const cmd = escritas.find(e => /config_app/.test(e.u) && e.b && e.b.chave === "zap_comando");
  conf("Reconectar grava o pedido para a ponte (zap_comando)", cmd && /^reconectar\|/.test(cmd.b.valor));

  for (const [n, v] of ok) console.log(`${v ? "PASSOU" : "FALHOU"}  ${n}`);
  console.log(`erros de console: ${erros.length ? erros.join(" | ") : "nenhum"}`);
  const falhas = ok.filter(([, v]) => !v).length + erros.length;
  console.log(`${ok.length - ok.filter(([, v]) => !v).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error("FALHA", e); process.exit(1); });
