// F138/F139 · Planejado e ficha em harmonia (tema v10): a lista vira um grupo só,
// a data abre a linha, o nome da lista usa letra de texto, o período cabe
// numa linha, e na linha do tempo os dias perdem a zebra e os botões ganham
// uma coluna própria. Datas RELATIVAS, nunca fixas.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CLI_CHEIO, CASO1 } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }); };
FIX.casos[0].prazo = dia(-3);
for (let i = 0; i < 3; i++) {
  const cid = `c2000000-0000-0000-0000-00000000000${i}`;
  FIX.clientes.push({ id: cid, nome: `Cliente Fictício Número ${i} da Silva`, cpf: String(20000000000 + i), dn: "01011960", campos: {} });
  FIX.casos.push({ id: `b2000000-0000-0000-0000-00000000000${i}`, cliente_id: cid, titulo: "Pensão", beneficio: "Pensão por morte",
    especie: "B21", fase: "judicial", origem_lista: "👪 Judicial", prazo: dia(-5 - i), criado_em: "2026-01-01T00:00:00Z" });
}
FIX.tarefas = [{ id: "t-f140", titulo: "Tarefa fictícia de conferência", concluida: false,
  particular_de: FIX.colaboradores[0].id, prazo: null, criado_em: "2026-09-01T00:00:00Z" }];
FIX.casos[0].datajud = { sistema: "Pje", instancias: [
  { rotulo: "1º grau", sistema: "Pje", historico: [{ data: dia(-4), nome: "Conclusão", decisao: false }] },
  { rotulo: "2º grau", sistema: "Eproc", historico: [{ data: dia(-5), nome: "Distribuição", decisao: false }] }] };
FIX.andamentos = [1, 2, 3].map(i => ({ id: `a3000000-0000-0000-0000-00000000000${i}`, caso_id: CASO1,
  autor_id: FIX.colaboradores[0].id, origem: "escritorio", texto: `Registro fictício ${i}`, criado_em: dia(-i) + "T15:00:00Z" }));
FIX.andamentos.push({ id: "a3000000-0000-0000-0000-000000000009", caso_id: CASO1, autor_id: null, origem: "pje",
  texto: "e-SAJ TJSP (1º grau): Certidão de Publicação Expedida — processo fictício", criado_em: dia(-2) + "T12:00:00Z" });

FIX.casos.forEach(k => { if (k.prazo && k.todo_prazo === undefined) k.todo_prazo = k.prazo; });   // F872 · o prazo da fixtura é o "Concluir em" do To Do
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  const erros = [];
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url();
    if (/\/auth\/v1\//.test(u))
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (rota.request().method() !== "GET") return rota.fulfill({ status: 204, body: "" });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    let corpo = FIX[t] || [];
    const f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
    if (f) corpo = corpo.filter(x => x.cliente_id === f[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
  });
  const p = await ctx.newPage();
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  await p.locator('[data-v="planejado"]').first().click(); await p.waitForTimeout(400);

  const plan = await p.evaluate(() => {
    const cs = [...document.querySelectorAll("#conteudo-meio .cartao")];
    const seg = document.querySelector(".seg-colab");
    const l0 = cs[0];
    return { n: cs.length, colados: cs.every(c => c.closest(".pl-grupo") && getComputedStyle(c).borderRadius === "12px"),
      dataPrimeiro: !!(l0 && l0.querySelector(".pzc-dia") && l0.querySelector(".pzc-dia").getBoundingClientRect().left < l0.querySelector(".pzc-o").getBoundingClientRect().left && l0.querySelector(".md-est")),
      espMono: !!(document.querySelector(".md-lin .pzc-sub") && /^"?Inter/i.test(getComputedStyle(document.querySelector(".md-lin .pzc-sub")).fontFamily)),
      segLinha: !!(seg && new Set([...seg.children].map(b => Math.round(b.getBoundingClientRect().top))).size === 1),
      sub: document.getElementById("sub-lista").textContent };
  });
  conf(`cada linha da seção é um cartão solto, de cantos redondos (F1614) (${plan.n})`, plan.n >= 4 && plan.colados);
  conf("F1088 · a data abre a linha, o nome vem depois e a ⭐ fecha a linha", plan.dataPrimeiro);
  conf("F144 · a espécie com a lista vai em selo (F304: na letra da interface, a mono é só do número que se copia)", plan.espMono);
  conf("F144 · o filtro por pessoa cabe numa linha só", plan.segLinha);
  conf("F144 · a frase do topo diz o dia e o que vence", /\d+ (vencidas?|para hoje)/.test(plan.sub) && /de \p{L}+\./u.test(plan.sub));

  const lat = await p.evaluate(() => {
    document.getElementById("btn-conta").click();
    const menu = document.getElementById("menu-conta").textContent;
    document.getElementById("btn-conta").click();
    const hoje = [...document.querySelectorAll("#grupo-dinamicas .grupo-sub:first-child .lista-item")].map(e => e.dataset.v);
    // F602: 💰 Contribuições fica sob Aposentadorias futuras e não conta entre as seis
    const listas = [...document.querySelectorAll("#grupo-listas-esc .lista-item")].map(e => e.dataset.v).filter(v => v !== "contribuicoes");
    return { marca: getComputedStyle(document.querySelector(".v10-marca")).textTransform === "uppercase"
        && /Advocacia previdenciária/i.test(document.querySelector(".v10-marca").textContent),
      menu, hoje: hoje.join(","), nListas: listas.length, prazoFora: !listas.includes("fase:prazo"),
      mais: /^Mais \d+ visões$/.test(document.getElementById("btn-mais-visoes").textContent.trim()) };
  });
  conf("F144 · a marca diz ADVOCACIA PREVIDENCIÁRIA", lat.marca);
  conf("F144 · o menu da conta tem Sincronizar e Configurações", /Sincronizar/.test(lat.menu) && /Configurações/.test(lat.menu) && /Sair/.test(lat.menu));
  // F236 · as Novidades saem do "Mais" e entram na faixa do dia do administrador (é por elas que os prazos e as perícias chegam)
  conf("F1480 · Meu trabalho tem Meu Dia, Importante, Atribuídas, Minhas Tarefas, Insumos e Novidades (F1483, F1532)", lat.hoje === "meudia,importante,minhas,particulares,insumos,novidades");
  conf("F1480 · nove listas do escritório no grupo próprio, com Tarefas com Prazo, Pagamentos e Marcos; a gestão segue em Mais visões", lat.nListas === 9 && !lat.prazoFora && lat.mais);

  const sis = await p.evaluate(() => [
    sistemaDoAndamentoPje({texto:"PJe (1º grau): Certidão de Publicação Expedida — Cumprimento de Sentença 0000019-61.2026.8.26.0368"}),
    sistemaDoAndamentoPje({texto:"e-SAJ TJSP (1º grau): Certidão — 0000019-61.2026.8.26.0368"}),
    sistemaDoAndamentoPje({texto:"eproc TJSP (1º grau): Juntada — 1000087-72.2018.8.26.0368"}),
    sistemaDoAndamentoPje({texto:"PJe (1º grau): Sentença — MSCiv 5000469-84.2025.4.03.6136"}),
    sistemaDoAndamentoPje({texto:"e-SAJ TJSP (1º grau): erro de rótulo — 5000469-84.2025.4.03.6136"}),
    nomeDaColeta([{texto:"PJe (1º grau): x 0000019-61.2026.8.26.0368"}])]);
  conf(`F146 · 8.26 é e-SAJ ou eproc; 4.03 é sempre PJe (${sis.join(" | ")})`,
    sis.join("|") === "e-SAJ TJSP|e-SAJ TJSP|eproc TJSP|PJe|PJe|e-SAJ");

  const lista = await p.evaluate(async () => {
    visao = "fase:inss"; render(); await new Promise(r => setTimeout(r, 200));
    const l = document.querySelector("#conteudo-meio .cartao[data-cli]");
    const r = { agenda: !!(l && l.classList.contains("md-lin") && l.querySelector(".pzc-dia") && l.querySelector(".md-est")),
      semCpf: !/#\d{3}\.\d{3}/.test(document.getElementById("conteudo-meio").textContent) };
    abrirFicha(l.dataset.cli); await new Promise(r => setTimeout(r, 900));
    const ls = [...document.querySelectorAll("#conteudo-meio .md-lin")];
    r.umaLinha = ls.length > 0 && ls.every(x => x.getBoundingClientRect().height <= 96);   // título em até três linhas na coluna estreita
    fecharFicha(false); visao = "planejado"; render();
    return r;
  });
  conf("F1088 · as listas usam a linha do Meu Dia e não mostram o #CPF", lista.agenda && lista.semCpf);
  conf("F1088 · com a ficha aberta, cada item mantém a altura da linha única", lista.umaLinha);

  // F1484 · em Minhas Tarefas a linha não tem círculo de concluir (Paulo, 17.12 e 26.12); conclui-se no painel
  await p.evaluate(() => { visao = "particulares"; render(); }); await p.waitForTimeout(300);
  const mt = await p.evaluate(() => ({ linhas: document.querySelectorAll('.cartao.mtf-l[data-tarefa]').length, circulos: document.querySelectorAll('.cartao.mtf-l .check').length }));
  conf("Minhas Tarefas lista a tarefa sem círculo de concluir", mt.linhas > 0 && mt.circulos === 0);
  await p.evaluate(c => abrirFicha(c), CLI_CHEIO); await p.waitForTimeout(1000);
  // F166 · o caso abre nos andamentos do Escritório; o que se mede aqui é o
  // Caso completo
  await p.evaluate(() => irSubAba("tudo")); await p.waitForTimeout(300);
  const tl = await p.evaluate(() => {
    const bl = [...document.querySelectorAll('.painel[data-p="2"] .timeline li.dia-bloco')];
    const lis = [...document.querySelectorAll('.painel[data-p="2"] .timeline li.tl-of')];
    return { blocos: bl.length, semZebra: bl.every(b => getComputedStyle(b).backgroundColor === "rgba(0, 0, 0, 0)"),
      coluna: lis.length > 0 && lis.every(li => !li.querySelector(".tl-sinal") || li.querySelector(".tl-barra .tl-sinal")) };
  });
  conf(`os dias do Caso completo não alternam fundo (${tl.blocos} dias)`, tl.blocos >= 2 && tl.semZebra);
  conf("os botões de cada registro ficam na barra de baixo do cartão, como na anotação", tl.coluna);

  // F139 · uma fonte só na ficha: a regra * {font-family:"Segoe UI"} do começo
  // do arquivo fixava a fonte em todo elemento e o tema não chegava neles
  const f = await p.evaluate(() => {
    const vis = e => e.getBoundingClientRect().width > 0;
    const tx = [...document.querySelectorAll(".detalhe *")].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
    const fam = tx.map(e => getComputedStyle(e).fontFamily.split(",")[0].replace(/"/g, ""));
    const abas = [...document.querySelectorAll(".jn-l .jn-b")].sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    const verif = document.querySelector(".lc-verif");
    const peq = [...document.querySelectorAll(".timeline .tl-sinal, .timeline .tl-li, .pz .pz-mais")].filter(vis)
      .filter(e => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) < 24; });
    return { segoe: fam.filter(x => /Segoe/.test(x)).length, plex: fam.filter(x => /^"?Inter/.test(x)).length,
      primeira: abas[0] && abas[0].textContent.trim(), ultima: abas.at(-1) && abas.at(-1).textContent.trim(),
      esq: (e => e && !!e.querySelector(".lc-placa") && !!document.querySelector(".caso-pz .faixa-prazos") && document.querySelector(".caso-pz").getBoundingClientRect().right <= document.querySelector(".caso-dir").getBoundingClientRect().left + 1)(document.querySelector(".caso-esq")),   // F320 · duas colunas: placa e prazos à esquerda   // F278 · os prazos na coluna da direita
      dir: (e => !!(e && e.firstElementChild.classList.contains("caso-esq-alca") && !e.querySelector(".menu-andamentos") && e.querySelector(".caso-acoes ~ .fatos")))(document.querySelector(".caso-dir")),   // F405 · sem as abas: a seta de recolher, o campo de escrever e os andamentos
      placa2: (e => e && getComputedStyle(e).display === "grid" && [...e.querySelectorAll(":scope > .lc-f:has(.lc-k)")].every(f => getComputedStyle(f).flexDirection === "column"))(document.querySelector(".cx-topo .lc-placa")),   // F1099 · a placa mora no cartão do caso; F504 · grade de duas colunas, rótulo em cima do valor, como no Lovable
      pzDesc: (d => d.every((x, i) => !i || d[i-1] <= x))([...document.querySelectorAll(".caso-esq .pz:not(.fp2-fatal)")].map(b => b.dataset.data)),
      pzFina: [...document.querySelectorAll(".caso-esq .pz:not(.fp2-fatal)")].every(e => e.getBoundingClientRect().height <= 64),
      verifNeutra: !document.querySelector(".cx-topo .lc-placa .lc-verif"),   // F504 · a Verificação saiu do quadro de detalhes
      peq: peq.length };
  });
  conf(`a ficha usa só a fonte do tema (${f.plex} em Inter, ${f.segoe} em Segoe UI)`, f.segoe === 0 && f.plex > 20);
  conf(`F1497 · as fases começam no Escritório e não há botão Tudo (${f.primeira} … ${f.ultima})`, /^Escritório/.test(f.primeira || "") && !/^Tudo/.test(f.ultima || ""));
  /* F666 · o quadro de Prazos saiu do Caso */ false && conf("F145 · à esquerda, parada, a placa e os prazos", f.esq);
  conf("F405 · à direita, sem as abas: a seta, o campo de escrever e os andamentos", f.dir);
  conf("F504 · a placa em grade: rótulo em cima, valor embaixo", f.placa2);
  conf("F254 · os prazos em linhas, em ordem crescente depois do prazo fatal", f.pzDesc && f.pzFina);
  conf("F504 · a Verificação fica em Números do caso e gestão, fora do quadro", f.verifNeutra);
  conf(`os botões da linha do tempo e dos prazos têm ao menos 24px (${f.peq} menores)`, f.peq === 0);

  // F140 · peso até 500 fora do nome e do título, texto de leitura em 14px,
  // inicial com o tom do nome e o selo "copiado" no próprio número
  const g = await p.evaluate(() => {
    const vis = e => e.getBoundingClientRect().width > 0;
    const tx = [...document.querySelectorAll(".detalhe *")].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
    const pesados = tx.filter(e => +getComputedStyle(e).fontWeight >= 600 && !e.closest(".det-topo h2,.lc-ben,.avatar,.fp-cab,.lc5-cab,.fp5-dia"));
    const t = document.querySelector('.painel[data-p="2"] .timeline .texto');
    const av = document.querySelector(".det-topo .cli-casos .avatar");
    return { pesados: pesados.length, ex: pesados.slice(0, 3).map(e => (e.className || e.tagName) + ":" + e.textContent.trim().slice(0,30) + "<" + (e.parentElement.className||"")),
      corpo: t && getComputedStyle(t).fontSize, av: av && getComputedStyle(av).getPropertyValue("--av").trim(), fundo: av && getComputedStyle(av).backgroundColor };
  });
  conf(`fora do nome e do título, nada passa do peso 500 (${g.pesados} ${g.ex.join(",")})`, g.pesados === 0);
  conf(`o texto dos registros tem 14px (${g.corpo})`, g.corpo === "14px");
  conf(`a inicial do cliente tem o tom do nome (${g.av} → ${g.fundo})`, /^#[0-9A-F]{6}$/i.test(g.av || "") && g.fundo === `rgb(${parseInt(g.av.slice(1,3),16)}, ${parseInt(g.av.slice(3,5),16)}, ${parseInt(g.av.slice(5,7),16)})`);
  await p.evaluate(() => { const c = document.querySelector(".id-min .cop"); c && c.click(); });
  await p.waitForTimeout(150);
  conf("copiar o CPF mostra o selo copiado em cima do número", await p.evaluate(() =>
    !!document.querySelector(".id-min .cop.copiado") && getComputedStyle(document.querySelector(".id-min .cop.copiado"), "::after").content.includes("copiado")));

  // F141 · a bolinha da fonte mostra o sistema de origem, e nunca a ⭐
  const fo = await p.evaluate(() => [...document.querySelectorAll('.painel[data-p="2"] .timeline li.tl-of')]
    .filter(li => !li.querySelector(".avatar:not(.av-fonte)"))
    .map(li => ({ rot: li.querySelector(".autor-nome").textContent, ic: !!li.querySelector(".av-fonte .fonte-ic,.av-fonte .fonte-mono"),
      estrela: /⭐/.test(li.querySelector(".av-fonte").textContent) })));
  conf(`os registros do CNJ trazem o símbolo do sistema (${fo.map(x => x.rot).join(", ")})`,
    fo.length >= 2 && fo.every(x => x.ic) && fo.some(x => /^PJe · CNJ/.test(x.rot)) && fo.some(x => /^eproc · CNJ/.test(x.rot)));
  conf("nenhuma bolinha de fonte usa a ⭐", fo.every(x => !x.estrela));
  // F142 · e-SAJ que chega pela coleta do PJe mostra o e-SAJ, do tamanho da inicial do autor
  const sj = await p.evaluate(() => {
    const li = [...document.querySelectorAll('.painel[data-p="2"] .timeline li.tl-of')].find(l => /Certidão de Publicação/.test(l.textContent));
    const ic = li && li.querySelector(".av-fonte"), el = ic && ic.querySelector(".fonte-ic,.fonte-mono");
    const autor = document.querySelector('.painel[data-p="2"] .timeline .tl-cab .tl-av:not(.av-fonte)');
    return { rot: li && li.querySelector(".autor-nome").textContent, alt: el && (el.alt || el.title),
      w: ic && Math.round(ic.getBoundingClientRect().width), wa: autor && Math.round(autor.getBoundingClientRect().width),
      wi: el && el.classList.contains("fonte-ic") ? Math.round(el.getBoundingClientRect().width) : null };
  });
  conf(`o e-SAJ da coleta do PJe aparece como e-SAJ (${sj.rot}, ${sj.alt})`, sj.rot === "e-SAJ" && sj.alt === "e-SAJ");
  conf(`o símbolo tem o tamanho da inicial do autor (${sj.w} e ${sj.wa}px, ícone ${sj.wi})`, sj.w === sj.wa && (sj.wi === null || sj.wi === sj.w));

  console.log("=== F138 · Planejado e ficha em harmonia ===");
  ok.forEach(([n, v]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n));
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length;
  console.log(`${ok.length - ruins}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
