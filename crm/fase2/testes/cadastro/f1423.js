// F1423 · IDADE NA COLUNA DO NOME, À DIREITA DA FOTO, E LISTA DE CASOS SÓ PELA ABA CASOS ▾ (pedido do Paulo, 23.12.2026)
// Dados fictícios. Uso: node f1423.js   (FOTOS=pasta grava as imagens; VP=pc ou VP=cel roda só um dos tamanhos)
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co", FOTOS = process.env.FOTOS, ok = [], conf = (n, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + n); };
const CLI = "c0000000-0000-4000-8000-000000000001", OUTRO = "c0000000-0000-4000-8000-000000000002", CASO = "a0000000-0000-4000-8000-000000000001", PRE = "a0000000-0000-4000-8000-000000000002", CRED = "90000000-0000-4000-8000-000000000001";
const montar = () => { const d = {};
  for(const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas", "lembrar_motivos", "rotinas", "rotinas_execucoes", "aposentadorias", "lista_pref",
    "zap_conversas", "zap_mensagens", "inss_calendario", "andamento_tarefas", "lembretes", "anexos", "conversas", "coletas", "modelos_mensagem", "analises_direito", "apagados", "credencial_vis", "meudia_horario",
    "historico_edicoes", "qualidade_planos", "atribuicoes"]) d[t] = [];
  const cli = (id, nome, o) => ({ id, nome, cpf: "00000000000", telefone: "00000000011", campos: {}, criado_em: "2026-01-05T09:00:00-03:00", ...o });
  Object.assign(d, { colaboradores: FIX.colaboradores, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app || [],
    clientes: [cli(CLI, "Cliente Teste D'Ávila", { dn: "01091972", sexo: "F", estado_civil: "casado", pis_nit: "000.00000.00-0", profissao: "costureira", nome_mae: "Mãe Teste", logradouro: "Rua Teste", numero: "10", bairro: "Centro",
      cidade: "Monte Alto", uf: "SP", cep: "00000000", telefones: [{ numero: "00000000011", zap: true }, { numero: "00000000022", obs: "filha" }],
      campos: { representante: { nome: "Curadora Teste", cpf: "00000000000", qualidade: "curadora" }, parentes: [{ nome: "Parente Teste", relacao: "filho", telefone: "00000000033" }] } }), cli(OUTRO, "Cliente Teste Dois")],
    casos: [CASO, PRE].map((id, i) => ({ id, cliente_id: CLI, fase: i ? "escritorio" : "inss", pre_caso: !!i, especie: "B41", beneficio: "Aposentadoria por idade", titulo: "Aposentadoria por idade", criado_em: "2026-06-01T09:00:00-03:00", atualizado_em: "2026-12-01T09:00:00-03:00", campos: {} })),
    vinculos: [{ id: "70000000-0000-4000-8000-000000000001", cliente_id: CLI, ligado_a: OUTRO, relacao: "irmã" }],
    credenciais: [{ id: CRED, cliente_id: CLI, tipo: "meu_inss", valor: "Senha@Ficticia1" }] });
  return new Banco(d); };

(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url.split("?")[0]); if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [];
  for(const [nome, vp, cel] of [["pc", { width: 1440, height: 1000 }, false], ["cel", { width: 390, height: 844 }, true]].filter(x => !process.env.VP || x[0] === process.env.VP)){
    const banco = montar(), C = (n, v) => conf(`${nome}: ${n}`, v), ctx = await nav.newContext({ viewport: vp, isMobile: cel, hasTouch: cel, deviceScaleFactor: FOTOS ? 2 : 1 });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_subcad", "identificacao");
      window._copias = []; Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { _copias.push(t); } } }); }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    ctx.setDefaultTimeout(8000); const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await p.waitForSelector("#app.logado", { timeout: 20000 }); await p.waitForFunction(id => typeof D !== "undefined" && D.cliPorId && D.cliPorId.get(id), CLI);
    const foto = async n => { if(FOTOS) await p.screenshot({ path: path.join(FOTOS, `${nome}-${n}.png`) }); };
    await p.evaluate(([id, n]) => { zapFotos.set("foto-teste", "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#9aa5b1"/></svg>')); D.cliPorId.get(id).foto_url = "foto-teste";
      const k = D.casosDoCliente.get(id).find(x => !x.pre_caso); for(const [i, fase] of [["a0000000-0000-4000-8000-000000000003", "judicial"], ["a0000000-0000-4000-8000-000000000004", "encerrado"]]){ const c = { ...k, id: i, fase, titulo: fase, campos: {} }; D.casosDoCliente.get(id).push(c); D.casoPorId.set(i, c); } }, [CLI]);
    // F1427 · a foto pelo caminho real: endereço gravado no banco, link assinado em lote e imagem carregada
    const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#4a90d9"/></svg>', AC = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    await ctx.route(/storage\/v1\/object\/sign\/anexos$/, r => r.fulfill({ status: 200, headers: AC, contentType: "application/json", body: JSON.stringify((JSON.parse(r.request().postData() || "{}").paths || []).map(x => ({ path: x, signedURL: `/object/sign/anexos/${x}?token=x` }))) }));
    await ctx.route(/sign\/anexos\/.*token=x/, r => r.fulfill({ status: 200, contentType: "image/svg+xml", body: SVG }));
    banco.rpc = { ...banco.rpc, fotos_de_outro: () => [OUTRO] };   // F1461
    const zap = o => { banco.tabela("zap_conversas").splice(0); banco.tabela("zap_conversas").push({ id: "b0000000-0000-4000-8000-000000000001", cliente_id: OUTRO, telefone: "00000000011", contato_nome: null, foto_url: null, ultima_em: "2026-12-01T10:00:00Z", ...o }); };
    for(const [n, cad, conv, img] of [["foto do cadastro", "zap/perfil/a.jpg", {}, true], ["foto só da conversa", null, { foto_url: "zap/perfil/b.jpg" }, true], ["sem foto", null, {}, false], ["telefone de outra pessoa", "zap/perfil/c.jpg", { foto_url: "zap/perfil/d.jpg", contato_nome: "Pai Teste" }, false],
      ["telefone dividido com outro cliente", `zap/perfil/cli-${OUTRO}.jpg`, { cliente_id: CLI, foto_url: "zap/perfil/e.jpg" }, false]]){
      zap(conv); await p.evaluate(async ([i, u]) => { D.cliPorId.get(i).foto_url = u; await abrirFicha(i); if(typeof celInicio !== "undefined") celInicio = false; repintarFicha(); }, [OUTRO, cad]); await p.waitForTimeout(700);
      const r = await p.evaluate(() => { const f = document.querySelector(".det-topo .cli-casos .avatar"), b = f.getBoundingClientRect(); return { tag: f.tagName, w: b.width, carregou: f.naturalWidth || 0, tx: f.textContent, dica: f.title }; });
      C(`${n}: ${cel ? "no celular o alto segue sem foto (F320)" : img ? "a foto aparece" : "a inicial ocupa o lugar da foto"} ${JSON.stringify(r)}`, (cel ? r.w === 0 : r.w === 40) && (img ? r.tag === "IMG" && r.carregou > 0 : r.tag === "SPAN" && r.tx === "C") && (n !== "telefone de outra pessoa" || /outra pessoa/.test(r.dica))); await foto("foto-" + n.replace(/ /g, "-")); }
    const ficha = async (id, aba, k) => { await p.evaluate(async ([i, a, c]) => { await abrirFicha(i); fecharCaixa(); if(typeof celInicio !== "undefined") celInicio = false; abaAtiva = a; casoSel = c; repintarFicha(); }, [id, aba, k]); await p.waitForTimeout(600); };
    // F1428 · o CPF em cima e a senha do Meu INSS embaixo, sem aumentar o alto da ficha
    const nomeAntes = await p.evaluate(i => D.cliPorId.get(i).nome, CLI);
    for(const [n, id, nm] of [["nome curto e senha", CLI, nomeAntes], ["nome longo e senha", CLI, "Cliente Teste de Nome Muito Comprido da Silva Sobrinho"], ["sem senha", OUTRO, null]]){
      if(nm) await p.evaluate(([i, x]) => { D.cliPorId.get(i).nome = x; }, [id, nm]);
      await ficha(id, 0, null);
      if(cel){ await p.evaluate(() => { celInicio = true; repintarFicha(); }); await p.waitForTimeout(300); }
      for(const w of cel ? [390] : [1100, 1280, 1440, 1920]){ await p.setViewportSize({ width: w, height: vp.height }); await p.waitForTimeout(150);
        const r = await p.evaluate(cel => { const [a, b] = cel ? [...document.querySelectorAll(".cel-dado")].filter(x => /CPF|Meu INSS/.test(x.firstElementChild.textContent)) : document.querySelectorAll(".det-topo .resumo-lado .id-min"), q = x => x.getBoundingClientRect(),
            v = x => q(x.querySelector(".cop, .meio-sub, .cel-val")).left, alto = () => Math.round(q(document.querySelector(".det-topo")).height), novo = alto(), abaixo = q(b).top >= q(a).bottom - 1, dx = v(a) - v(b), st = document.head.appendChild(document.createElement("style"));
          st.textContent = '.det-topo .linha2{display:flex!important;gap:6px 18px!important}.det-topo .linha2 .resumo-lado{display:inline-flex!important;gap:6px 18px!important}.det-topo .linha2 .id-min{min-height:0!important}.det-topo .linha2 .id-min b{min-width:0!important}'; const o = { abaixo, dx, novo };
          o.antes = alto(); st.remove(); return o; }, cel);
        C(`${n}, ${w} px: CPF em cima, Meu INSS embaixo, valores alinhados e o alto não cresce ${JSON.stringify(r)}`, r.abaixo && Math.abs(r.dx) < 1 && (cel || r.novo <= r.antes)); if(w === 1440 || cel) await foto("cpf-" + n.replace(/ /g, "-")); }
      await p.setViewportSize(vp); }
    await p.evaluate(([i, x]) => { D.cliPorId.get(i).nome = x; celInicio = false; }, [CLI, nomeAntes]); await ficha(CLI, 0, CASO);
    if(!cel){ await p.locator(".det-topo .id-min .cop").nth(1).click(); await p.waitForTimeout(300); C("a senha copia com um clique e o acesso fica registrado", await p.evaluate(() => _copias.at(-1)) === "Senha@Ficticia1" && banco.tabela("credencial_vis").some(v => v.credencial_id === CRED));
      await p.locator(".det-topo .id-min .cop").first().click(); await p.waitForTimeout(300); C("o CPF copia com um clique", await p.evaluate(() => _copias.at(-1)) === "00000000000"); }
    for(const [n, aba, k] of [["identificação", 0, CASO], ["caso", 2, CASO], ["pré-caso", 2, PRE]]){ await ficha(CLI, aba, k); await foto(n === "caso" ? "caso" : aba ? "precaso" : "identificacao");
      const r = await p.evaluate(() => { const q = x => document.querySelector(".det-topo " + x), h = q("h2").getBoundingClientRect(), i = q(".cli-idade").getBoundingClientRect(), f = q("img.foto-zap").getBoundingClientRect();
        return { dx: i.left - h.left, dy: i.top - h.bottom, foto: f.width ? i.left - f.right : null, sobra: document.documentElement.scrollWidth - innerWidth, seta: /[▾▼]/.test(q(".cli-casos").textContent) }; });
      C(`${n}: a idade começa onde começa o nome, logo abaixo dele e à direita da foto; sem a seta ${JSON.stringify(r)}`, Math.abs(r.dx) < 1 && r.dy >= -2 && r.dy < 6 && (cel ? r.foto === null : r.foto > 0) && r.sobra <= 0 && !r.seta); }
    const itens = () => p.evaluate(() => [...document.querySelectorAll("#menu-processos .mp-it")].map(e => e.querySelector("b")?.textContent.trim() || e.textContent.trim()));
    const tem = l => ["Todos os processos", "⇄ Organizar os casos", "＋ Novo pré-caso", "＋ Novo processo"].every(x => l.includes(x)) && l.length >= 7;
    const aba = cel ? '.cel-abas [data-ca="casos"]' : "#btn-processos", dentro = () => p.evaluate(() => { const r = document.getElementById("menu-processos").getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top > 60 && r.bottom <= innerHeight; });
    await ficha(CLI, 0, CASO); await p.locator(aba).click(); await p.waitForTimeout(300); let l = await itens(); await foto("lista");
    C(`de outra aba, Casos ▾ abre a lista inteira (atual, todos, encerrados, pré-caso e novos) ${JSON.stringify(l)}`, tem(l) && await dentro());
    await p.mouse.click(5, vp.height - 5); await p.waitForTimeout(200); C("o toque fora fecha a lista", !(await itens()).length);
    await ficha(CLI, 2, CASO); await p.locator(aba).click(); await p.waitForTimeout(300); C("já em Casos, o mesmo toque abre a lista", tem(await itens()));
    for(let i = 0; i < 2; i++){ await p.locator(aba).click(); await p.waitForTimeout(250); } C("toques seguidos em Casos ▾ não deixam a lista fechada", tem(await itens()));
    await p.locator('#menu-processos [data-mp="a0000000-0000-4000-8000-000000000004"]').click(); await p.waitForTimeout(400); C("o encerrado abre pela lista", await p.evaluate(() => casoSel === "a0000000-0000-4000-8000-000000000004"));
    await ficha(OUTRO, 0, null); await p.locator(aba).click(); await p.waitForTimeout(300); l = await itens(); C(`sem caso, Casos ▾ oferece o novo ${JSON.stringify(l)}`, l.includes("＋ Novo pré-caso") && await p.evaluate(() => abaAtiva === 0)); await foto("semcaso");
    await p.evaluate(() => { fecharMenuProcessos(); eu = { ...eu, cargo: "recepcao", papel: "colaborador" }; }); await ficha(OUTRO, 0, null);
    C("a colaboradora simulada não é advogada e vê os casos", await p.evaluate(() => !soIdentificacao() && !podeAtender())); await p.locator(aba).click(); await p.waitForTimeout(300); C("a colaboradora também alcança Novo processo", (await itens()).join() === "＋ Novo processo");
    await ctx.close();
  }
  conf("nenhum erro de JavaScript" + (erros.length ? ": " + erros[0] : ""), !erros.length);
  await nav.close(); s.close(); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.log("FALHOU: " + e.message); process.exit(1); });
