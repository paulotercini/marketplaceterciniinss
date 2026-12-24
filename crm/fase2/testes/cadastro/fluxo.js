// F30 — o Atendimento virou FLUXO, e o trilho do Cadastro acompanha:
//
//   1. a Triagem encerrada SOME do trilho; o resumo vira a primeira
//      informação das Anotações, com o botão de reabrir
//   2. o fluxo na ordem: espécie (com "outros") → documentos → anotações →
//      honorários (padrão do escritório + ajuste que entra no contrato) →
//      decisão (Gerar o caso · Somente gerar lembrete · Não gerar)
//   3. incapacidade exige a via (administrativo ou judicial) antes de gerar
//   4. Somente gerar lembrete: Anotações some e as anotações aparecem na
//      aba Lembretes
//   5. cliente com caso: sem Anotações à toa, com "+ atendimento"; F165:
//      Triagem e Documentos só aparecem com o atendimento em curso
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CLI_CHEIO, CLI_VAZIO, EU } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";

// o cliente vazio chega TRIADO (pré-condição do fluxo) e há espécies extras
FIX.clientes[1] = { ...FIX.clientes[1], triagem: { atendimento:
  { em: "2026-08-01", quem: EU, passos: 8, conferidos: 7 },
  cnis: { estado: "atencao", nota: "faltam 2 vínculos" } } };
FIX.documentos_beneficio.push(
  { id: "db-b31", beneficio: "Aux. Incapacidade Temporária (B31)",
    itens: "Documentos médicos\nCNIS", extras: "" });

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
    localStorage.setItem("crm_subcad", "anotacoes");
  }, [SUPA, SESSAO]);
  const escritos = [];
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url(), m = rota.request().method();
    if (/\/auth\/v1\//.test(u))
      return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    if (m !== "GET") {
      const corpo = JSON.parse(rota.request().postData() || "{}");
      escritos.push({ m, t, corpo });
      if (m === "POST" && (t === "casos" || t === "lembretes"))
        return rota.fulfill({ status: 201, contentType: "application/json",
          body: JSON.stringify([{ id: t.slice(0, 2) + "999999-9999-9999-9999-999999999999", ...corpo }]) });
      return rota.fulfill({ status: 204, body: "" });
    }
    let corpo = FIX[t] || [];
    const f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
    if (f) corpo = corpo.filter(x => x.cliente_id === f[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
  });
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error") erros.push("console: " + m.text()); });
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);

  const trilho = () => p.evaluate(() =>
    [...document.querySelectorAll('.painel[data-p="0"].ativo :is(.sub-menu button,.atend-novo)')].map(b => b.innerText.trim()));
  await p.evaluate(cli => abrirFicha(cli), CLI_VAZIO);
  await p.waitForSelector(".atend-novo");
  await p.waitForTimeout(300);
  // F165 · sem atendimento em curso, mesmo triado, o trilho é só a
  // Identificação e o + atendimento; a mesa nasce do clique
  const t0 = await trilho();
  conf(`F165 · triado sem atendimento: só o + atendimento, sem a linha repetida (F1413) (${t0.join(" · ")})`,
    t0.length === 1 && /\+ atendimento/.test(t0[0]));
  await p.click(".atend-novo");
  // F220 · o + atendimento abre a tela cheia no Primeiro atendimento; a mesa
  // fica na ficha, ao sair do modo atendimento
  await p.click('button:has-text("Sair do modo atendimento")');
  await p.evaluate(() => irSubCad("anotacoes"));   // F277 · o Cadastro mostra só a Identificação; a mesa abre pelo atalho
  await p.waitForSelector(".caixa-atend");
  await p.waitForTimeout(300);

  // ── 1. a triagem encerrada: fora do trilho, dentro das Anotações ────────
  conf("a Triagem encerrada sumiu do trilho",
    !(await trilho()).some(x => /Triagem/.test(x)));
  const resumo = await p.evaluate(() => (document.querySelector(".tri-resumo-anot") || {}).innerText || "");
  conf("o resumo da triagem é a primeira informação das Anotações",
    /Triagem encerrada/.test(resumo) && /7 de 8/.test(resumo));
  conf("com as atenções da triagem à vista", /faltam 2 vínculos/.test(resumo));
  conf("e o botão de reabrir existe", /reabrir triagem/.test(resumo));
  escritos.length = 0;
  await p.evaluate(cli => reabrirTriagem(cli), CLI_VAZIO);
  await p.waitForTimeout(500);
  conf("reabrir traz a Triagem de volta ao trilho",
    (await trilho()).some(x => /Triagem/.test(x)));
  // F165 · com o atendimento em curso (o pré-caso do +), as Anotações ficam
  // no trilho ao lado da Triagem reaberta
  // F277 · fora da tela de atendimento o Cadastro não mostra a mesa (as Anotações): só a Identificação e o aberto agora
  conf("F277 · as Anotações ficam fora do trilho do Cadastro",
    !(await trilho()).some(x => /Anotações/.test(x)));
  conf("o rastro da reabertura fica gravado",
    escritos.some(x => x.m === "PATCH" && x.t === "clientes"
      && /reaberta/.test(JSON.stringify(x.corpo)) && !/"atendimento"/.test(JSON.stringify((x.corpo.campos?.triagem || {}).atendimento || null))));
  // encerra de novo (direto na memória) para seguir o fluxo
  await p.evaluate(cli => { D.cliPorId.get(cli).triagem.atendimento =
    { em: "2026-08-16", quem: "11111111-1111-1111-1111-111111111111", passos: 8, conferidos: 8 };
    irSubCad("anotacoes"); }, CLI_VAZIO);
  await p.waitForTimeout(400);

  // ── 2. o fluxo na ordem ─────────────────────────────────────────────────
  // o pré-caso já nasceu no + atendimento da seção 1 (F165)
  // F55: honorários vive recolhido (o resumo mora no summary) — a ordem dos
  // blocos se confere pela ESTRUTURA (textContent), não pela visibilidade
  const rotulos = await p.evaluate(() =>
    [...document.querySelectorAll(".caixa-atend .rotulo-caso")].map(x => x.textContent.trim()));
  // F49: o passo 4 · Análise de Direito entrou no trilho, depois das anotações
  conf(`os blocos seguem a ordem do atendimento (${rotulos.length})`,
    /1 · de que se trata/i.test(rotulos[1] || "") && /parentes ou amigos/i.test(rotulos[2] || "") && /2 · documentos/i.test(rotulos[3] || "")
    && /3 · anotações/i.test(rotulos[4] || "") && /4 · análise de direito/i.test(rotulos[5] || "")
    && /honorários/i.test(rotulos[6] || "") && /e agora\?/i.test(rotulos[7] || ""));
  conf("as Anotações têm o Abrir CNIS e não o inserir",
    await p.evaluate(() => { const t = document.querySelector(".caixa-atend").textContent; return /Abrir CNIS/.test(t) && !/Inserir o CNIS/.test(t); }));
  // F128 · a espécie do pré-caso sai do MESMO catálogo do caso (famílias e
  // subespécies), pela janela de escolher; o "outros" é o campo livre dela
  const pcId = await p.evaluate(cli => precasosDe(D.cliPorId.get(cli))[0].id, CLI_VAZIO);
  conf("o pré-caso abre o catálogo de espécies do caso",
    await p.evaluate(() => /escolherEspeciePre/.test((document.querySelector(".pc-cartao .esp-escolhida button") || {}).getAttribute("onclick") || "")));
  await p.evaluate(([cli, id]) => escolherEspeciePre(cli, id), [CLI_VAZIO, pcId]);
  await p.waitForTimeout(200);
  conf("a janela traz famílias, subespécies e o campo livre (outros)",
    await p.evaluate(() => { const m = document.getElementById("modal");
      return m.querySelectorAll(".esp-it").length > 40 && /Aposentadoria por idade rural/.test(m.textContent) && !!m.querySelector("#esp-livre"); }));
  await p.evaluate(() => espCtx.escolher("B41", "B41.RURAL"));
  await p.waitForTimeout(400);
  conf("escolher grava nome, código e subespécie no pré-caso",
    await p.evaluate(cli => { const pc = precasosDe(D.cliPorId.get(cli))[0];
      return pc.cod === "B41" && pc.sub === "B41.RURAL" && /idade rural/.test(pc.especie); }, CLI_VAZIO));
  conf("e a mesa mostra o código e o nome escolhidos",
    /B41/.test(await p.evaluate(() => document.querySelector(".pc-cartao .esp-escolhida").textContent)));
  // F610 · o botão Usar do campo livre grava (chamava espCtx.escolherCampos, inexistente)
  await p.evaluate(([cli, id]) => escolherEspeciePre(cli, id), [CLI_VAZIO, pcId]);
  await p.waitForTimeout(200);
  await p.fill("#esp-livre", "Repetição de Indébito");
  await p.click("#esp-livre + button");
  await p.waitForTimeout(400);
  conf("o Usar do campo livre grava a espécie escrita",
    (await p.evaluate(cli => precasosDe(D.cliPorId.get(cli))[0].especie, CLI_VAZIO)) === "Repetição de Indébito");
  conf("os blocos da mesa têm fundo próprio (1, 2 e 4; as anotações usam o componente único, F1390)",
    await p.evaluate(() => ["mesa-b1", "mesa-b2", "mesa-b4"].every(k => document.querySelector(".caixa-atend ." + k))));
  await p.evaluate(([cli, id]) => mudarPreCaso(cli, id, "especie", "Guia de pagamento avulsa GPS"), [CLI_VAZIO, pcId]);
  await p.waitForTimeout(400);
  conf("espécie fora da lista (outros) grava como escrita",
    (await p.evaluate(cli => precasosDe(D.cliPorId.get(cli))[0].especie, CLI_VAZIO)) === "Guia de pagamento avulsa GPS");
  conf("a decisão avisa que o caso nasce com a procuração assinada",
    /será gerado somente quando o cliente assinar a procuração/.test(
      await p.evaluate(() => document.querySelector(".caixa-atend").innerText)));
  conf("os três caminhos estão lado a lado",
    await p.evaluate(() => { const t = document.querySelector(".pc-acao").textContent;
      return /Gerar o caso/.test(t) && /Somente gerar lembrete/.test(t) && /Não gerar/.test(t); }));

  // ── 3. incapacidade exige a via ─────────────────────────────────────────
  await p.evaluate(([cli, id]) => mudarPreCaso(cli, id, "especie", "Aux. Incapacidade Temporária (B31)"), [CLI_VAZIO, pcId]);
  await p.waitForTimeout(400);
  conf("benefício por incapacidade pergunta a via",
    /qual a via\?/.test(await p.evaluate(() => document.querySelector(".caixa-atend").innerText)));
  conf("sem a via, o Gerar o caso fica travado",
    await p.evaluate(() => { const b = [...document.querySelectorAll(".pc-acao button")]
      .find(x => /Gerar o caso/.test(x.textContent)); return b && b.disabled; }));
  await p.evaluate(([cli, id]) => mudarPreCaso(cli, id, "via", "adm"), [CLI_VAZIO, pcId]);
  await p.waitForTimeout(400);
  conf("via administrativa: 20% sobre as parcelas aparece nos honorários",
    /via administrativa: 20% sobre as parcelas recebidas/.test(
      await p.evaluate(() => document.querySelector(".caixa-atend").innerText)));
  conf("e destrava o Gerar o caso, com a fase INSS pré-escolhida",
    await p.evaluate(id => { const b = [...document.querySelectorAll(".pc-acao button")]
      .find(x => /Gerar o caso/.test(x.textContent));
      return b && !b.disabled && document.getElementById("pcf-" + id).value === "inss"; }, pcId));

  // ── 4. honorários: o padrão do escritório e o ajuste que entra no contrato
  conf("o padrão do escritório aparece pelo tipo de benefício",
    /Padrão do escritório/.test(await p.evaluate(() => document.querySelector(".caixa-atend").innerText))
    && /20% sobre os 6 primeiros/.test(await p.evaluate(() => document.querySelector(".caixa-atend").innerText)));
  conf("a cláusula completa do contrato está a um clique",
    await p.evaluate(() => [...document.querySelectorAll(".caixa-atend details summary")]
      .some(x => /ver a cláusula completa/.test(x.textContent))));
  // F33 · a lista nasce FECHADA — F54: EXCETO incapacidade, que nasce aberta
  // (a espécie aqui é "Aux. Incapacidade Temporária (B31)", então: aberta)
  conf("o bloco 2 nasce ABERTO quando a espécie é incapacidade (F54)",
    await p.evaluate(() => {
      const d = [...document.querySelectorAll(".caixa-atend details")]
        .find(x => /2 · documentos/i.test((x.querySelector("summary") || {}).innerText || ""));
      return d && d.open;
    }));
  conf("e o título resume a lista sem expor os itens",
    await p.evaluate(() => {
      const s = [...document.querySelectorAll(".caixa-atend details summary")]
        .find(x => /2 · documentos/i.test(x.innerText));
      return s && /lista de \d+ itens/.test(s.innerText)
        && !/Documentos médicos/.test(s.parentElement.innerText.split("\n")[0]);
    }));
  conf("o clique abre a lista inteira",
    await p.evaluate(() => {
      const d = [...document.querySelectorAll(".caixa-atend details")]
        .find(x => /2 · documentos/i.test((x.querySelector("summary") || {}).innerText || ""));
      d.open = true;
      const tem = d.querySelectorAll(".at-doc").length > 0;
      d.open = false;
      return tem;
    }));
  escritos.length = 0;
  await p.evaluate(([cli, id]) => mudarPreCaso(cli, id, "honorarios", "15% sobre as parcelas, ajuste de balcão"), [CLI_VAZIO, pcId]);
  await p.waitForTimeout(500);
  conf("o ajuste grava por variante no cadastro do cliente",
    escritos.some(x => x.m === "PATCH" && x.t === "clientes"
      && (((x.corpo.campos || {}).honor_ajuste) || {}).incapacidade === "15% sobre as parcelas, ajuste de balcão"));
  conf("e o CONTRATO impresso sai com a disposição expressa em contrário",
    await p.evaluate(cli => {
      const d = corpoDoDoc("contrato", D.cliPorId.get(cli), "Aux. Incapacidade Temporária (B31)");
      return /DISPOSIÇÃO EXPRESSA EM CONTRÁRIO/.test(d.corpo)
        && /15% sobre as parcelas, ajuste de balcão/.test(d.corpo);
    }, CLI_VAZIO));

  // ── F31: os documentos do escritório logo abaixo do criar caso ──────────
  const caixaTxt = await p.evaluate(() =>
    (document.querySelector(".caixa-atend .caixa-docs") || {}).innerText || "");
  conf("a procuração e a declaração de pobreza estão logo abaixo do Gerar o caso",
    /Documentos para o cliente assinar/i.test(caixaTxt) && /Procuração/i.test(caixaTxt)
    && /pobreza/i.test(caixaTxt));
  conf("e o contrato anunciado segue a espécie do PRÉ-CASO (incapacidade)",
    /Benefícios por incapacidade/i.test(caixaTxt));

  // ── 5. Somente gerar lembrete: Anotações some, notas vão a Lembretes ────
  await p.evaluate(cli => salvarNotaAtendimento2 && (document.getElementById("at-nota").value =
    "Vai juntar os exames e volta em setembro."), CLI_VAZIO);
  await p.evaluate(cli => salvarNotaAtendimento2(cli), CLI_VAZIO);
  await p.waitForTimeout(500);
  await p.evaluate(id => { document.getElementById("pcl-data-" + id).value = "2027-03-01"; }, pcId);
  escritos.length = 0;
  await p.evaluate(([cli, id]) => preCasoParaLembrete(cli, id), [CLI_VAZIO, pcId]);
  await p.waitForTimeout(700);
  conf("o lembrete nasce com o título do benefício",
    escritos.some(x => x.m === "POST" && x.t === "lembretes"
      && /Aux\. Incapacidade.*virou lembrete/.test(x.corpo.titulo)));
  // o lembrete leva à aba Lembretes; volta ao Cadastro para conferir o trilho
  await p.click('button.mt[data-vv="0"]');
  await p.waitForTimeout(400);
  const t5 = await trilho();
  conf(`as Anotações somem do trilho — o atendimento se resolveu (${t5.join(" · ")})`,
    t5.length > 0 && !t5.some(x => /^Anotações/.test(x)));
  conf("e no lugar fica o + atendimento para a próxima vinda",
    t5.some(x => /\+ atendimento/.test(x)));
  // F277 · a aba virou o quadro Aposentadoria do Cadastro; os cards (com as anotações) abrem numa janela
  await p.evaluate(() => verAposFuturas(clienteAberto));
  await p.waitForTimeout(400);
  conf("os cards de Aposentadorias futuras mostram as anotações do atendimento que virou lembrete",
    /Vai juntar os exames/.test(await p.evaluate(() => (document.querySelector("#modal") || {}).innerText || "")));
  await p.evaluate(() => fecharCaixa());

  // ── 6. cliente com caso: Documentos existe, Anotações só com atendimento ─
  await p.evaluate(cli => abrirFicha(cli), CLI_CHEIO);
  await p.waitForSelector('button.mt[data-vv="0"]');
  await p.click('button.mt[data-vv="0"]');
  await p.waitForTimeout(400);
  const tCheio = await trilho();
  // F165 · com caso e sem atendimento em curso, o trilho também é só a
  // Identificação e o + atendimento
  // (F171: com caso, a Análise de Direito também fica no trilho)
  // (F220: e Documentos, onde estão a procuração e o que falta ao caso)
  // F277 · o Cadastro é só a Identificação, com o + atendimento no canto (pedido do Paulo, 25.10.2026)
  conf(`F277 · com caso e sem atendimento: só o + atendimento, sem a linha repetida (F1413) (${tCheio.join(" · ")})`,
    tCheio.length === 1 && /\+ atendimento/.test(tCheio[0]));
  await p.evaluate(() => { const b = [...document.querySelectorAll('.painel[data-p="0"].ativo .atend-novo')]
    .find(x => /\+ atendimento/.test(x.innerText)); if (b) b.click(); });
  await p.waitForTimeout(600);
  const tAt = await trilho();
  // F220 · o + atendimento abre a tela do atendimento, no Primeiro atendimento
  conf(`o + atendimento abre a tela do atendimento também para quem já tem caso (${tAt.join(" · ")})`,
    // F1172 · uma etapa só: a Análise de Direito, com o Primeiro atendimento dentro, sem barra de passos
    await p.evaluate(() => document.getElementById("detalhe").classList.contains("atend-tela") && subCad === "pa"
      && /Análise de Direito/.test(document.querySelector(".atend-etapa")?.textContent || "") && !document.querySelector(".atend-passos")));
  await p.click(".atend-acoes .atend-concluir");   // F277 · Salvar pré-caso: sem salvar, sair o descarta
  await p.waitForTimeout(400);
  await p.click('button:has-text("Sair do modo atendimento")');
  await p.waitForTimeout(300);
  const tSai = await trilho();
  conf(`F277 · F1169 · F1413 · e, fora da tela, o Cadastro é só a Identificação, sem a linha repetida (o Atender mora no caso em formação) (${tSai.join(" · ")})`,
    tSai.length === 0 && await p.evaluate(() => subCad === "identificacao" && !!document.querySelector('.painel[data-p="0"].ativo .idf-comp')));

  // ── 7. F31: o menu Documentos incorporou a Consulta ─────────────────────
  conf("o botão Consulta saiu do trilho",
    !(await trilho()).some(x => /^Consulta/.test(x)));
  await p.evaluate(() => irSubCad("documentos"));
  await p.waitForTimeout(500);
  const docPainel = await p.evaluate(() =>
    (document.querySelector('.painel[data-p="0"].ativo') || {}).innerText || "");
  conf("o painel Documentos traz os documentos para assinar E a consulta",
    /Documentos para o cliente assinar/i.test(docPainel)
    && /Consultas com o CPF/i.test(docPainel) && /IN 128/i.test(docPainel));
  conf("e o caminho antigo irSubCad('consulta') cai no lugar certo",
    await p.evaluate(() => { irSubCad("consulta"); return subCad === "documentos"; }));

  console.log("=== o fluxo do atendimento (F30) ===");
  ok.forEach(([n, v]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n));
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length;
  console.log(`${ok.length - ruins}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
