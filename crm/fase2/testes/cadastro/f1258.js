// F1258 · Indicar à IA com travas: faixa da pergunta pronta e selo na lista, campos por tipo, "Ver antes" por cargo,
// avisos do servidor forçam a sugestão e o fato aprendido só sai com a chave ligada, quando a mensagem entra na fila,
// com o dia do envio no texto e o instante da redação em criado_em
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CASO1 } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";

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
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url(), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    if (m !== "GET") return rota.fulfill({ status: 200, contentType: "application/json", body: m === "POST" ? "[]" : "[]" });
    let corpo = FIX[t] || [];
    const f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
    if (f) corpo = corpo.filter(x => x.cliente_id === f[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED/.test(m.text())) erros.push("console: " + m.text()); });
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);

  const r = await p.evaluate(async (caso) => {
    const out = {}, k = D.casoPorId.get(caso), c = D.cliPorId.get(k.cliente_id);
    const conv = {id:"00000000-0000-0000-0000-0000000012c1", cliente_id:c.id, status:"aberta", telefone:"5500000000057", nome_perfil:"Cliente Teste",
      aguarda_indicar:{tipo:"data_ato", pergunta:"Qual a data, a hora e o local da perícia?", caso_id:k.id, msg_id:"m0", em:new Date().toISOString()}};
    zapConvs = [conv]; zapAberta = conv.id;
    window.barraAssumir = () => false; window.pintarConversaGuardando = () => {}; window.destinoComAgendada = async () => ({status:"fila"});
    const euOrig = {...eu}, cfgOrig = D.config;
    D.config = new Map(cfgOrig || []);
    // faixa e selo
    const fx = faixaAguardaIndicar(conv);
    out.faixa = /Pergunta pronta/.test(fx) && fx.includes("Qual a data, a hora e o local da perícia?") && /Responder pela IA/.test(fx) && /indicarIaZap\(\)/.test(fx);
    out.semFaixa = faixaAguardaIndicar({...conv, aguarda_indicar:null}) === "";
    out.selo = /Aguarda Indicar/.test(cartaoConversa(conv)) && !/Aguarda Indicar/.test(cartaoConversa({...conv, aguarda_indicar:null}));
    // campos por tipo
    indicarIaZap();
    out.tipoInicial = document.getElementById("ia-indica-tipo").value;
    out.camposData = ["ia-c-data","ia-c-hora","ia-c-local"].every(id => !!document.getElementById(id)) && document.getElementById("ia-c-ato").value === "perícia";
    out.perguntaNaCaixa = /Pergunta pronta/.test(document.querySelector(".caixa, #caixa, body").innerText || "");
    document.getElementById("ia-indica-tipo").value = "documento"; trocarTipoIndicar();
    out.camposDoc = !!document.getElementById("ia-c-doc") && !document.getElementById("ia-c-data");
    document.getElementById("ia-indica-tipo").value = "situacao"; trocarTipoIndicar();
    out.camposSit = !!document.getElementById("ia-c-sit");
    document.getElementById("ia-indica-tipo").value = "outro"; trocarTipoIndicar();
    out.camposOutro = document.getElementById("ia-indica-campos").innerHTML.trim() === "";
    fecharCaixa();
    // Ver antes por cargo
    const verMarcado = () => { indicarIaZap(); const v = document.getElementById("ia-indica-ver").checked; fecharCaixa(); return v; };
    Object.assign(eu, {papel:"colaborador", cargo:"recepcao"}); out.verRecepcao = verMarcado();
    Object.assign(eu, {papel:"colaborador", cargo:"estagiario"}); out.verEstagiario = verMarcado();
    Object.assign(eu, {papel:"colaborador", cargo:"advogado"}); out.verAdvogado = verMarcado();
    Object.assign(eu, {papel:"admin", cargo:"advogado"}); out.verAdmin = verMarcado();
    localStorage.setItem("crm_ver_como", "colab"); sessionStorage.setItem("crm_ver_cargo", "recepcao");
    out.verAdminComoRecepcao = verMarcado();
    localStorage.removeItem("crm_ver_como"); sessionStorage.removeItem("crm_ver_cargo");
    // montagem do texto e campos; faltando a data, nada vai ao servidor
    const chamadas = []; const apiOrig = window.api;
    let resposta = {texto:"Mensagem redigida pela assistente.", avisos:[], fato:{caso_id:k.id, texto:"Informado ao cliente em 14/12/2026 (Indicar à IA): perícia em 12/01/2027", validade:"data", vale_ate:"2027-01-13T03:00:00.000Z", em:"2026-12-13T12:00:00.000Z"}};
    window.api = async (u, o = {}) => {
      chamadas.push((o.method || "GET") + " " + u.split("?")[0] + (o.body ? " " + o.body : ""));
      if(/zap_assistente/.test(u)) return resposta;
      if(/zap_mensagens/.test(u) && o.method === "POST") return [{id:"m1", status:"fila"}];
      if(/zap_mensagens\?id=eq\.m1/.test(u)) return [{status:"enviada"}];
      if(/andamentos/.test(u) && o.method === "POST") return [{id:"and-f1258"}];
      return [];
    };
    indicarIaZap();
    await enviarIndicacaoZap();
    out.semData = !chamadas.some(x => /zap_assistente/.test(x)) && /Informe a data/.test(document.getElementById("aviso").textContent) && /Informe a data/.test(document.getElementById("ia-indica-and").textContent)
      && !document.getElementById("ia-indica-env").disabled && document.activeElement.id === "ia-c-data";
    document.getElementById("ia-c-data").value = "2027-01-12";
    document.getElementById("ia-c-hora").value = "09:30";
    document.getElementById("ia-c-local").value = "agência do INSS";
    await enviarIndicacaoZap();
    const pedido = JSON.parse((chamadas.find(x => /zap_assistente/.test(x)) || "x {}").replace(/^[^{]*/, ""));
    out.texto = pedido.texto;
    out.campos = pedido.campos && pedido.campos.tipo === "data_ato" && pedido.campos.data === "2027-01-12" && pedido.campos.caso_id === k.id;
    out.direto = chamadas.some(x => /POST \/rest\/v1\/zap_mensagens .*"por_bot":true/.test(x));
    out.semFatoComChaveDesligada = !chamadas.some(x => /POST \/rest\/v1\/andamentos/.test(x));
    out.advogado = pedido.advogado === profDoColab(advogadoDoCliente(c.id)[0]);
    // F1523 · documento no texto, no campo ou nos dois: um pedido só, sem repetir; nada preenchido, o impedimento fica na caixa
    const docs = async (doc, livre) => { chamadas.length = 0; indicarIaZap(); document.getElementById("ia-indica-tipo").value = "documento"; trocarTipoIndicar();
      document.getElementById("ia-c-doc").value = doc; document.getElementById("ia-indica").value = livre; await enviarIndicacaoZap();
      return JSON.parse((chamadas.find(x => /zap_assistente/.test(x)) || "x {}").replace(/^[^{]*/, "")).texto || document.getElementById("ia-indica-and").textContent; };
    out.docs = [await docs("", "Pedir ao cliente o documento: RG. Levar no escritório"), await docs("RG", "Pedir ao cliente o documento: RG. Levar no escritório"),
      await docs("RG", "Levar no escritório"), await docs("RG", ""), await docs("", "")]; fecharCaixa();
    // a recusa do servidor aparece em português, sem o JSON
    const antes = window.api; window.api = async () => { throw new Error('422: {"erro":"a IA acrescentou 663, que a indicação não traz; nada foi enviado","sobram":["663"]}'); };
    indicarIaZap(); document.getElementById("ia-indica-tipo").value = "outro"; trocarTipoIndicar(); document.getElementById("ia-indica").value = "texto de teste"; await enviarIndicacaoZap();
    out.recusa = document.getElementById("ia-indica-and").textContent; limparRascunho("ia:" + conv.id); fecharCaixa(); window.api = antes;
    // chave ligada: o fato vai ao caso, com origem indicar e validade, e entra no Histórico
    D.config.set("zap_fato_aprendido", "sim"); chamadas.length = 0;
    indicarIaZap(); document.getElementById("ia-c-data").value = "2027-01-12";
    await enviarIndicacaoZap();
    out.fato = chamadas.some(x => /POST \/rest\/v1\/andamentos .*"origem":"indicar".*"validade":"data".*"vale_ate":"2027-01-13T03:00:00.000Z"/.test(x));
    out.hist = chamadas.some(x => /POST \/rest\/v1\/historico_edicoes .*"entidade":"fato".*"acao":"criar"/.test(x));
    const hojeBR = fmtBarra(new Date(Date.now() - 3*3600e3).toISOString());
    out.fatoDia = chamadas.some(x => x.includes(`"texto":"Informado ao cliente em ${hojeBR} (Indicar à IA)`) && x.includes(`"criado_em":"2026-12-13T12:00:00.000Z"`));
    out.reverter = typeof HIST_REVERTER["fato:criar"] === "function";
    // avisos do servidor: a caixa "Ver antes" desmarcada não vale; o texto vai como sugestão, com os avisos, e nada é enviado
    chamadas.length = 0;
    resposta = {texto:"Mensagem redigida pela assistente.", avisos:[{fato:"Perícia agendada para 15/01/2027", em:"2026-12-10T10:00:00Z", origem:"pat", motivo:"o caso registra outra data para perícia"}], fato:resposta.fato};
    indicarIaZap(); document.getElementById("ia-c-data").value = "2027-01-12";
    document.getElementById("ia-indica-ver").checked = false;
    await enviarIndicacaoZap();
    out.avisoSugestao = chamadas.some(x => /PATCH \/rest\/v1\/zap_conversas .*"modo":"indicar".*"avisos"/.test(x)) && !chamadas.some(x => /POST \/rest\/v1\/zap_mensagens/.test(x));
    out.avisoFatoGuardado = !!(conv.sugestao_ia && conv.sugestao_ia.fato) && !chamadas.some(x => /POST \/rest\/v1\/andamentos/.test(x));
    out.avisoTexto = /diverge/.test(document.getElementById("aviso").textContent);
    // a linha do Reverter no Histórico mostra o fato (o registro do reverter tem depois nulo)
    window.api = async (u, o = {}) => /historico_edicoes/.test(u) && !o.method ? [{id:"h1", entidade:"fato", acao:"reverter", registro_id:k.id,
      antes:{texto:"Fato de teste", vale_ate:"2027-01-13T03:00:00.000Z"}, depois:null, criado_em:"2026-12-14T15:00:00Z", autor_id:null}] : [];
    await verHistorico("caso", k.id);
    out.histReverter = /"Fato de teste", vale até 12\/01\/2027 \(expirado\)/.test(document.body.textContent);
    fecharCaixa();
    window.api = apiOrig;
    Object.assign(eu, euOrig); D.config = cfgOrig;
    return out;
  }, CASO1);
  const html = fs.readFileSync(path.join(__dirname, "app.html"), "utf8");
  conf("faixa com a pergunta pronta e o botão Responder pela IA", r.faixa && r.semFaixa);
  conf("selo Aguarda Indicar na lista", r.selo);
  conf("a caixa abre no tipo da pergunta, com a pergunta", r.tipoInicial === "data_ato" && r.perguntaNaCaixa);
  conf("data_ato: data, hora, local e o ato tirado da pergunta", r.camposData);
  conf("documento, situação e outro trocam os campos", r.camposDoc && r.camposSit && r.camposOutro);
  conf("Ver antes marcado para recepção e estagiário", r.verRecepcao && r.verEstagiario);
  conf("Ver antes desmarcado para advogado e administrador", !r.verAdvogado && !r.verAdmin);
  conf("administrador vendo como recepção: Ver antes marcado", r.verAdminComoRecepcao);
  conf("sem a data, nada vai à IA", r.semData);
  const pd = "Pedir ao cliente o documento: RG.";
  conf("documento no campo, no texto ou nos dois vira um pedido só", JSON.stringify(r.docs) === JSON.stringify([pd + " Levar no escritório", pd + " Levar no escritório", pd + " Levar no escritório", pd, "Informe o documento. Nada foi enviado."]));
  conf("recusa do servidor em português, sem JSON", r.recusa === "A IA não redigiu: a IA acrescentou 663, que a indicação não traz; nada foi enviado. O texto continua na caixa.");
  conf("o advogado responsável vai ao servidor", r.advogado);
  conf("os campos montam o texto indicado", /^Informar a data da perícia: 12\/01\/2027, às 09:30, local: agência do INSS\.$/.test(r.texto || ""));
  conf("os campos vão ao servidor com o caso", r.campos);
  conf("envio direto sem fato com a chave desligada", r.direto && r.semFatoComChaveDesligada);
  conf("chave ligada: fato com origem indicar e validade, no Histórico, com Reverter", r.fato && r.hist && r.reverter);
  conf("fato com o dia do envio no texto e o instante da redação em criado_em", r.fatoDia);
  conf("a linha do Reverter no Histórico mostra o fato", r.histReverter);
  conf("aviso do servidor força a sugestão, sem envio e sem fato", r.avisoSugestao && r.avisoFatoGuardado && r.avisoTexto);
  conf("três interruptores nas Configurações do WhatsApp", ["cf-ia-pergunta","cf-indicar-conf","cf-fato-aprendido"].every(id => html.includes(`id="${id}"`))
    && ["zap_ia_pergunta_pronta","zap_indicar_conferencia","zap_fato_aprendido"].every(k => html.includes(`"${k}", el=>el.checked?"sim":"nao"`)));
  conf("sem erro de página", !erros.length);
  for (const [n, v] of ok) console.log(`${v ? "ok  " : "FALHOU"}  ${n}`);
  if (erros.length) console.log(erros.join("\n"));
  const falhas = ok.filter(([, v]) => !v).length + erros.length;
  console.log(`${ok.length - ok.filter(([, v]) => !v).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(falhas ? 1 : 0);
})();
