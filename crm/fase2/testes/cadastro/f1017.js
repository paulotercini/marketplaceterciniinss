// F1017 · ANOTAR PELO WHATSAPP: o botão Anotar do painel marca as mensagens, a IA resume, e o Anotar grava a
// anotação (ao To Do), a tarefa com retorno e atribuição, e marca as mensagens como anotadas. Dados fictícios.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const CONV = "d3000000-0000-0000-0000-000000000002";
const agora = new Date().toISOString();
const MAE = "c9000000-0000-0000-0000-000000000001", FILHO = "c9000000-0000-0000-0000-000000000002",
      AVO = "c9000000-0000-0000-0000-000000000003", OUTRO = "c9000000-0000-0000-0000-000000000004";
const T = {
  clientes: [...FIX.clientes,
    { id: MAE, nome: "Rosa Fictícia Lima", cpf: "11122233396", telefone: "16999990002",
      campos: { docs_pedidos: [{ caso_id: "k9000000-0000-0000-0000-000000000001", em: "2026-10-30", itens: [{ nome: "Laudo do ortopedista" }] }] } },
    { id: FILHO, nome: "Pedro Fictício Lima", cpf: "22233344405", campos: { representante: { nome: "Rosa Fictícia Lima", cpf: "111.222.333-96", qualidade: "mãe" } } },
    { id: AVO, nome: "Antônio Fictício Lima", cpf: "33344455514", telefones: [{ numero: "16999990002", obs: "é a nora, cuida do benefício" }] },
    { id: OUTRO, nome: "Carla Fictícia Souza", cpf: "44455566623", campos: { representante: { nome: "Outra Pessoa", cpf: "99988877766" } } }],
  casos: [...(FIX.casos || []), { id: "k9000000-0000-0000-0000-000000000001", cliente_id: MAE, fase: "inss", beneficio: "B31", etapa: "aguardando perícia", exigencia_prazo: "2099-12-10" },
    { id: "k9000000-0000-0000-0000-000000000002", cliente_id: MAE, fase: "escritorio", pre_caso: true, beneficio: "B41", precaso: { etapas: { identificacao: { em: "2026-10-30" } } } }],
  credenciais: [{ id: "cr1", cliente_id: MAE, tipo: "meu_inss", valor: "Senha@Ficticia1" }],
  andamentos: [{ caso_id: "k9000000-0000-0000-0000-000000000001", texto: "Perícia agendada para 10/11", criado_em: "2026-01-01T00:00:00Z", autor_id: null }],
  zap_conversas: [{ id: CONV, telefone: "5516999990002", chave: "99990002", nome_perfil: "Rosa", cliente_id: MAE,
    atendente_id: null, status: "aberta", nao_lidas: 0, ultima_em: agora, ultimo_texto: "oi" }],
  zap_mensagens: [{ id: "a1000000-0000-0000-0000-000000000001", seq: 1, conversa_id: CONV, direcao: "entrada", tipo: "texto", texto: "a perícia foi remarcada?", status: "entregue", criado_em: agora },
    { id: "a1000000-0000-0000-0000-000000000002", seq: 2, conversa_id: CONV, direcao: "saida", tipo: "texto", texto: "Sim, para 18/12.", status: "entregue", criado_em: agora }],
};
const PAINEL = { totais: {}, setores: [], atendentes: [] };

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1100, height: 1000 } });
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
      if (/functions\/v1\/zap_assistente/.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ texto: "Informei à cliente a nova data da perícia, 18/12.", caso_id: "k9000000-0000-0000-0000-000000000001", retorno: "2099-12-17" }) });
      if (/rest\/v1\/(andamentos|andamento_tarefas)$/.test(u.split("?")[0]) && m === "POST") return rota.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify([{ id: "e1000000-0000-0000-0000-00000000000" + escritas.length, ...(JSON.parse(corpo || "{}")) }]) });
      if (/rpc\/zap_painel/.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(PAINEL) });
      return rota.fulfill({ status: 204, body: "" });
    }
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    let corpo = T[t] || FIX[t] || [];
    const cv = u.match(/conversa_id=eq\.([0-9a-f-]+)/);
    if (cv && t !== "mencoes") corpo = corpo.filter(x => x.conversa_id === cv[1]);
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

  await p.evaluate(() => { zapFiltro = "sem"; irPara("whatsapp"); });
  await p.waitForSelector(".zap-conv");
  await p.click(".zap-conv");
  await p.waitForSelector("#zap-painel .zp-card", { state: "attached" });
  // F270 · em 1100 px a ficha é gaveta: fechada até o clique no nome, que abre e o ✕ fecha
  conf("em 1100 px a conversa fica com espaço (ficha fechada)", await p.$eval("#zap-dir", e => e.offsetWidth > 350)
    && await p.$eval("#zap-painel", e => getComputedStyle(e).display === "none"));
  await p.click(".zt-id h2");
  await p.waitForSelector("#zap-painel .zp-anot-bt");
  conf("cada caso tem o botão Resumir", (await p.$$eval("#zap-painel .zp-caso .zp-anot-bt", e => e.length)) === 2);
  conf("o botão Anotar é visível (fundo colorido)", await p.$eval("#zap-painel .zp-anot-bt", e => !/rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(e).backgroundColor)));
  await p.click("#zap-painel .zp-anot-bt");
  await p.waitForSelector(".zap-anot-ck input");
  conf("as duas mensagens vêm pré-marcadas", (await p.$$eval(".zap-anot-ck input:checked", e => e.length)) === 2);
  await p.click("#zap-painel .zp-anot button.forte");
  await p.waitForSelector("#za-txt");
  conf("o resumo vem editável com o retorno sugerido", (await p.$eval("#za-txt", e => e.value)).includes("18/12") && await p.$eval("#za-data", e => e.value) === "2099-12-17");
  conf("com data, a atribuição aparece", await p.$eval("#za-atr-l", e => !e.hidden));
  await p.click("#zap-painel .zp-anot .zp-anot-bt");
  await p.waitForFunction(() => !document.getElementById("za-txt"));
  await p.waitForTimeout(300);
  const ia = escritas.find(e => /zap_assistente/.test(e.u));
  conf("a IA recebe as mensagens marcadas", ia && ia.b.acao === "anotar" && ia.b.mensagens.length === 2);
  const an = escritas.find(e => /rest\/v1\/andamentos$/.test(e.u.split("?")[0]) && e.m === "POST");
  conf("a anotação grava com o selo e vai ao To Do", an && an.b.texto.startsWith("WhatsApp · manual\n") && an.b.ao_todo === true);
  conf("o retorno vira tarefa", escritas.some(e => /andamento_tarefas/.test(e.u) && e.b.lembrar_em === "2099-12-17"));
  conf("as mensagens ficam marcadas como anotadas", escritas.some(e => /zap_mensagens\?id=in/.test(e.u) && e.m === "PATCH" && e.b.anotada_em));
  // F1341 · etapa 2: o + Tarefa do Anotar grava a anotação sem o Retorno e abre a janela do + Tarefa sobre ela
  const nE = escritas.length;
  await p.click("#zap-painel .zp-anot-bt");
  await p.waitForSelector(".zap-anot-ck input");
  await p.$$eval(".zap-anot-ck input:not(:checked)", xs => xs.forEach(x => x.click()));
  await p.click("#zap-painel .zp-anot button.forte");
  await p.waitForSelector("#zap-painel .zp-anot-tf");
  await p.click("#zap-painel .zp-anot-tf");
  await p.waitForSelector(".td-jan [data-pcm=oque]", { timeout: 8000 }).catch(() => {});
  const novas = escritas.slice(nE), an2 = novas.find(e => /rest\/v1\/andamentos$/.test(e.u.split("?")[0]) && e.m === "POST");
  conf("F1341 · + Tarefa grava a anotação sem a tarefa do Retorno", !!an2 && an2.b.texto.startsWith("WhatsApp · manual\n") && !novas.some(e => /andamento_tarefas/.test(e.u) && e.m === "POST"));
  const oque = await p.inputValue(".td-jan [data-pcm=oque]").catch(() => "");
  conf("F1341 · a janela do + Tarefa abre com o que fazer tirado do resumo, sem o selo do WhatsApp", !!oque && !/^WhatsApp/.test(oque));
  await p.fill(".td-jan [data-pcm=oque]", "Ligar para o cliente"); await p.press(".td-jan [data-pcm=oque]", "Enter"); await p.waitForTimeout(800);
  const nv = escritas.slice(nE), filha = nv.find(e => /rest\/v1\/andamentos$/.test(e.u.split("?")[0]) && e.m === "POST" && /^↳ Ligar para o cliente/.test(e.b.texto || ""));
  conf("F1341 · Criar grava a resposta ↳ ligada à anotação do WhatsApp e a tarefa", !!filha && !!filha.b.responde_a && nv.some(e => /andamento_tarefas/.test(e.u) && e.m === "POST"));
  conf("sem erro na página", !erros.length);
  for (const [n, v] of ok) console.log((v ? "PASSOU " : "FALHOU ") + n);
  if (erros.length) console.log(erros.join("\n"));
  await nav.close(); s.close();
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
