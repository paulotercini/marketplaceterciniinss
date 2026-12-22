// F25 — o pré-caso: a mesa do primeiro atendimento.
//
// "Gerado o caso" é quando saem as procurações e o cliente assina o contrato.
// Antes disso: pré-casos (mais de um, pelo +), com espécie, natureza,
// marcadores que abrem tópicos, honorários combinados e anotações com
// atribuição, lembrete, importante/urgente e checklist — tudo com autor.
// O cliente fica AMARELO ("em formação"), só com Cadastro e Lembretes no
// menu, até o caso nascer. Gerar o caso transfere as anotações como
// andamentos com a data e o autor originais (decisão do Paulo).
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CLI_VAZIO, EU } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";

// F29: o pré-caso mora nas Anotações, que só se abrem com a triagem
// encerrada — a fixtura entrega o cliente já triado
FIX.clientes[1] = { ...FIX.clientes[1], triagem: { atendimento:
  { em: "2026-08-01", quem: EU, passos: 8, conferidos: 8 } } };
// espécies para os selects do pré-caso
FIX.documentos_beneficio.push(
  { id: "db2", beneficio: "Apos. Tempo de Contribuição", itens: "Procuração assinada\nCNIS emitido", extras: "" },
  { id: "db3", beneficio: "BPC/LOAS", itens: "CadÚnico atualizado", extras: "" });
// uma colaboradora para atribuir
const COL2 = "a0000000-0000-0000-0000-00000000cc22";
FIX.colaboradores.push({ id: COL2, nome: "Amanda Ficticia", inicial: "A", cor: "#B4530A",
  cargo: "advogada", email: "am@ex.com", ativo: true });

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1500, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_subcad", "anotacoes");
    localStorage.setItem("crm_subanot", "atendimento");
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
      const rep = /return=representation/.test(JSON.stringify(rota.request().headers()));
      return rota.fulfill({ status: rep ? 201 : 204, contentType: "application/json",
        body: rep ? JSON.stringify([{ id: "novo-" + escritos.length, ...corpo }]) : "" });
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

  // ── 1. o menu dinâmico do cliente sem caso ──────────────────────────────
  await p.evaluate(cli => abrirFicha(cli), CLI_VAZIO);
  await p.waitForSelector('button.mt[data-vv="0"]');
  const abas = await p.evaluate(() =>
    [...document.querySelectorAll(".mt")].map(b => b.innerText.trim().split("\n")[0]));
  // F277 · as Aposentadorias futuras saíram do menu: viraram o quadro Aposentadoria do Cadastro
  conf(`sem caso, o menu tem só o Cadastro (${abas.join(" · ")})`,
    abas.some(x => /Identificação/.test(x)) && !abas.some(x => /Aposentadorias futuras|Perícias|Honorários/.test(x)));   // F1168 · o Casos traz o Novo pré-caso
  conf("e a ficha abriu no Cadastro (a aba 2 não existe para ele)",
    (await p.evaluate(() => abaAtiva)) === 0);

  // ── 2. o trilho do fluxo (F30): triagem encerrada some, Documentos só
  //       nasce com o caso, Consulta e Mensagens têm casa própria ──────────
  const lerTrilho = () => p.evaluate(() =>
    [...document.querySelectorAll('.painel[data-p="0"].ativo .sub-menu')[0].querySelectorAll("button")]
      .map(b => b.innerText.trim()));
  // F165 · sem atendimento em curso, mesmo triado, o trilho é só a
  // Identificação e o + atendimento; o resto nasce do clique nele
  const antes = await lerTrilho();
  conf(`F165 · triado sem atendimento: só Identificação e + atendimento (${antes.join(" · ")})`,
    antes.length === 2 && /^Identificação/.test(antes[0]) && /\+ atendimento/.test(antes[1]));
  escritos.length = 0;
  await p.click(".sub-menu .atend-novo");
  await p.waitForTimeout(500);
  const escritosMais = [...escritos];   // o pré-caso nasce aqui (seção 3)
  // F220 · o + atendimento abre a tela cheia no Primeiro atendimento; fora
  // dela, a ficha mostra a mesa com o trilho completo
  conf("o + atendimento abre a tela do atendimento no Primeiro atendimento",
    await p.evaluate(() => document.getElementById("detalhe").classList.contains("atend-tela") && subCad === "pa"));
  await p.click(".atend-acoes .atend-concluir");   // F277 · Salvar pré-caso: sem salvar, sair o descarta
  await p.waitForTimeout(400);
  await p.click('button:has-text("Sair do modo atendimento")');
  await p.evaluate(() => irSubCad("anotacoes"));   // F277 · o Cadastro mostra só a Identificação; a mesa abre pelo atalho
  await p.waitForTimeout(300);
  const divisoes = await lerTrilho();
  conf(`o trilho do cliente triado sem caso, com atendimento (${divisoes.join(" · ")})`,
    /Identificação/.test(divisoes[0]) && divisoes.some(x => /Anotações/.test(x))
    && !divisoes.some(x => /Abrir atendimento/.test(x))   // F1169 · o Atender mora no caso em formação, não na Identificação
    && !divisoes.some(x => /Triagem/.test(x))       // encerrada, sumiu
    && !divisoes.some(x => /Consulta/.test(x)));    // mora dentro de Documentos
  await p.evaluate(() => irSubAnot("consulta"));
  await p.waitForTimeout(400);
  conf("a Consulta continua inteira, agora dentro de Anotações",
    /CPF DESTE CLIENTE/i.test(await p.evaluate(() =>
      (document.querySelector('.painel[data-p="0"].ativo') || {}).textContent || "")));
  await p.evaluate(() => irSubAnot("atendimento"));
  await p.waitForTimeout(400);

  // ── 3. o pré-caso ───────────────────────────────────────────────────────
  conf("o bloco do pré-caso está na mesa", await p.$(".pc-bloco"));
  // o + atendimento da seção 2 já criou o pré-caso (F165)
  conf("acrescentar cria o pré-caso com autor e data",
    // F226 · o pré-caso é linha de casos (pre_caso), com o objeto em casos.precaso
    escritosMais.some(x => x.m === "POST" && x.t === "casos" && x.corpo.pre_caso === true
      && x.corpo.fase === "escritorio" && x.corpo.precaso && x.corpo.precaso.quem === EU && x.corpo.precaso.em));
  conf("o cartão amarelo do pré-caso aparece", await p.$(".pc-cartao"));

  // espécie + natureza + marcador
  const pcId = await p.evaluate(cli => precasosDe(D.cliPorId.get(cli))[0].id, CLI_VAZIO);
  await p.evaluate(([cli, id]) => mudarPreCaso(cli, id, "especie", "Apos. Tempo de Contribuição"), [CLI_VAZIO, pcId]);
  await p.waitForTimeout(400);
  await p.evaluate(([cli, id]) => mudarPreCaso(cli, id, "natureza", "concessao"), [CLI_VAZIO, pcId]);
  await p.waitForTimeout(400);
  conf("aposentadoria abre os marcadores rural/especial/deficiência",
    (await p.evaluate(() => document.querySelectorAll(".pc-marcas input").length)) === 3);
  await p.evaluate(([cli, id]) => mudarPreCaso(cli, id, "marc", "rural"), [CLI_VAZIO, pcId]);
  await p.waitForTimeout(400);
  const topicos = await p.evaluate(() =>
    [...document.querySelectorAll(".pc-topicos li")].map(x => x.innerText));
  conf(`marcar RURAL abre os tópicos da família rural (${topicos.length})`,
    topicos.length >= 3 && topicos.some(t => /prova material/i.test(t)));
  await p.evaluate(([cli, id]) => mudarPreCaso(cli, id, "honorarios", "30% dos atrasados"), [CLI_VAZIO, pcId]);
  await p.waitForTimeout(400);

  // status amarelo
  conf(`o topo da ficha diz "Em formação" (${await p.evaluate(() => (document.querySelector(".cli-st") || {}).innerText || "")})`,
    /^Em formação · /.test(await p.evaluate(() => (document.querySelector(".cli-st") || {}).innerText || "")));

  // ── 4. a anotação com corpo ─────────────────────────────────────────────
  escritos.length = 0;
  await p.fill("#at-nota", "Cliente vai buscar o CNIS na agência e traz semana que vem.");
  // F41: o select de uma pessoa virou os chips do composer (multi)
  await p.click('.at-eq[data-atq="' + COL2 + '"]');
  await p.fill("#at-lembrar", "2026-09-01");
  await p.evaluate(() => { anImpPoe(document.getElementById("at-nota"), true); });
  await p.evaluate(cli => salvarNotaAtendimento2(cli), CLI_VAZIO);
  await p.waitForTimeout(700);
  const lemb = escritos.find(x => x.m === "POST" && x.t === "lembretes");
  conf(`lembrar cria o LEMBRETE com o responsável (${lemb && lemb.corpo.responsavel_id === COL2 ? "Amanda" : "?"})`,
    lemb && lemb.corpo.responsavel_id === COL2 && lemb.corpo.proximo_em === "2026-09-01"
    && /Cliente vai buscar o CNIS/.test(lemb.corpo.titulo));
  const patN = escritos.filter(x => x.m === "PATCH" && x.t === "clientes").pop();
  const nota = patN && (patN.corpo.campos.atendimento || [])[0];
  conf("a anotação guarda atribuição, lembrete e importância",
    nota && nota.atribuido === COL2 && nota.lembrar_em === "2026-09-01"
    && nota.importante === true && nota.quem);
  await p.waitForTimeout(300);
  // checklist
  await p.evaluate(() => { const i = document.querySelector('[id^="nck-"]');
    i.value = "conferir os vínculos rurais"; });
  await p.evaluate(cli => notaChecklistItem(cli, 0), CLI_VAZIO);
  await p.waitForTimeout(500);
  conf("o item de checklist entra na anotação",
    (await p.evaluate(() => document.querySelectorAll(".nck-lista input").length)) === 1);
  await p.evaluate(cli => notaChecklistToggle(cli, 0, 0), CLI_VAZIO);
  await p.waitForTimeout(400);
  conf("marcar o item risca, com quem e quando",
    (await p.evaluate(cli => {
      const ck = ((D.cliPorId.get(cli).campos || {}).atendimento || [])[0].checklist[0];
      return ck.feito === true && !!ck.quem && !!ck.em;
    }, CLI_VAZIO)));

  // ── 5. gerar o caso ─────────────────────────────────────────────────────
  escritos.length = 0;
  await p.evaluate(([cli, id]) => gerarCasoDoPre(cli, id), [CLI_VAZIO, pcId]);
  await p.waitForTimeout(1000);
  // F226 · gerar o caso muda a MESMA linha do pré-caso
  const post = escritos.find(x => x.m === "PATCH" && x.t === "casos" && x.corpo.pre_caso === false);
  conf(`gerar cria o caso com a espécie (${post && post.corpo.beneficio})`,
    post && post.corpo.beneficio === "Apos. Tempo de Contribuição");
  const dec = escritos.find(x => x.m === "POST" && x.t === "andamentos" && /\[DECISÃO\]/.test(x.corpo.texto));
  conf("o primeiro andamento registra natureza, marcador e honorários",
    dec && /concessão/.test(dec.corpo.texto) && /rural/.test(dec.corpo.texto)
    && /30% dos atrasados/.test(dec.corpo.texto));
  const trans = escritos.find(x => x.m === "POST" && x.t === "andamentos" && /buscar o CNIS/.test(x.corpo.texto));
  conf("a anotação vira andamento com a DATA original",
    trans && trans.corpo.criado_em && /^\d{4}-\d{2}-\d{2}T/.test(trans.corpo.criado_em));
  conf("o pré-caso se encerra ao gerar",
    post && post.corpo.fase !== "escritorio" && post.corpo.precaso && post.corpo.precaso.desfecho.tipo === "caso"
    && await p.evaluate(cli => !precasosDe(D.cliPorId.get(cli)).length, CLI_VAZIO));

  console.log("=== pré-caso (F25) ===");
  ok.forEach(([n, v]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n));
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length;
  console.log(`${ok.length - ruins}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
