// F1405 · IDENTIFICAÇÃO (pedido do Paulo, 23.12.2026): o clique no valor de cada item copia; editar é pelo lápis (ou pelo nome do campo).
// Dados fictícios. Uso: node f1405.js   (FOTOS=pasta grava as imagens; VP=pc ou VP=cel roda só um dos tamanhos)
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co", FOTOS = process.env.FOTOS, ok = [], conf = (n, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + n); };
const CLI = "c0000000-0000-4000-8000-000000000001", OUTRO = "c0000000-0000-4000-8000-000000000002", CRED = "90000000-0000-4000-8000-000000000001";
const montar = () => { const d = {};
  for(const t of ["casos", "tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas", "lembrar_motivos", "rotinas", "rotinas_execucoes", "aposentadorias", "lista_pref",
    "zap_conversas", "zap_mensagens", "inss_calendario", "andamento_tarefas", "lembretes", "anexos", "conversas", "coletas", "modelos_mensagem", "analises_direito", "apagados", "credencial_vis", "meudia_horario",
    "historico_edicoes", "qualidade_planos", "atribuicoes"]) d[t] = [];
  const cli = (id, nome, o) => ({ id, nome, cpf: "00000000000", telefone: "00000000011", campos: {}, criado_em: "2026-01-05T09:00:00-03:00", ...o });
  Object.assign(d, { colaboradores: FIX.colaboradores, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app || [],
    clientes: [cli(CLI, "Cliente Teste D'Ávila", { dn: "01021960", sexo: "F", estado_civil: "casado", pis_nit: "000.00000.00-0", profissao: "costureira", nome_mae: "Mãe Teste", logradouro: "Rua Teste", numero: "10", bairro: "Centro",
      cidade: "Monte Alto", uf: "SP", cep: "00000000", telefones: [{ numero: "00000000011", zap: true }, { numero: "00000000022", obs: "filha" }],
      campos: { representante: { nome: "Curadora Teste", cpf: "00000000000", qualidade: "curadora" }, parentes: [{ nome: "Parente Teste", relacao: "filho", telefone: "00000000033" }] } }), cli(OUTRO, "Cliente Teste Dois")],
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
    const abrir = async () => { await p.evaluate(async id => { abaAtiva = 0; subCad = "identificacao"; await abrirFicha(id); abaAtiva = 0; repintarFicha(); }, CLI); await p.waitForTimeout(500); };
    await abrir();
    const I = p.locator('.painel[data-p="0"].ativo'), toca = async l => { await l.scrollIntoViewIfNeeded(); cel ? await l.tap() : await l.click(); await p.waitForTimeout(120); }, copias = () => p.evaluate(() => _copias.splice(0).join("|"));
    const editor = () => p.evaluate(() => !!document.querySelector("#ed-campo,#cad-ed,#end-cep,#rep-nome,#et-num")), foto = async n => { if(FOTOS) await p.screenshot({ path: path.join(FOTOS, `${nome}-${n}.png`) }); };
    if(cel){
      await foto("0-principal"); const v = n => I.locator(".cel-dado", { hasText: n }).locator(".cad-cop");
      await toca(v("CPF")); C("Principal: o toque no CPF copia", (await copias()) === "00000000000");
      await toca(v("Telefone")); C("Principal: o toque no telefone copia, sem ligar", (await copias()) === "(00) 00000-0011");
      C("F1517 · Principal: a senha está à vista", (await v("Meu INSS").innerText()).trim() === "Senha@Ficticia1"); await toca(v("Meu INSS")); await p.waitForTimeout(300); C("Principal: o toque na senha copia", (await copias()) === "Senha@Ficticia1");
      await p.evaluate(() => celCadIr("mais")); await p.waitForTimeout(400);
    }
    await I.locator("details.idf-mais").first().evaluate(d => { d.open = true; });
    await foto("1-identificacao");
    for(const [n, sel, quer] of [["nome", "#campo-nome", "Cliente Teste D'Ávila"], ["CPF", "#campo-cpf", "00000000000"], ["nascimento", "#campo-dn", "01/02/1960"], ["sexo", "#cad-sexo", null], ["estado civil", "#cad-estado_civil", null],
      ["PIS/NIT", "#cad-pis_nit", "000.00000.00-0"], ["profissão", "#cad-profissao", "costureira"], ["nome da mãe", "#cad-nome_mae", "Mãe Teste"], ["endereço", "#campo-endereco", "Rua Teste, nº 10, Centro, Monte Alto/SP, CEP 00000-000"],
      ["telefone", ".cad-tel >> nth=0", "(00) 00000-0011"], ["segundo telefone", ".cad-tel >> nth=1", "(00) 00000-0022"], ["nome do representante", "#campo-representante", "Curadora Teste"]]){
      const l = I.locator(sel).locator(".cad-cop").first(), txt = (await l.innerText()).trim(); await toca(l); const c = await copias();
      C(`o clique em ${n} copia e não abre o editor (${c})`, c && c === (quer || txt) && !(await editor()));
    }
    await toca(I.locator("#campo-representante .cad-cop").nth(1)); C("o CPF do representante copia", (await copias()) === "00000000000" && !(await editor()));
    const par = I.locator(".parentes-lista .cad-cop"); for(let i = 0; i < 3; i++) await toca(par.nth(i));
    C("parentes: o nome e o telefone copiam", (await copias()) === "Cliente Teste Dois|Parente Teste|00000000033");
    C("F1517 · a senha está à vista, sem ver nem copiar", (await I.locator(".cad-campo [data-cred]").innerText()) === "Senha@Ficticia1" && !await I.locator(".cad-campo", { has: p.locator("[data-cred]") }).locator("button", { hasText: /ver|copiar/ }).count()); await toca(I.locator(".cad-campo [data-cred]")); await p.waitForTimeout(300);
    C("a senha copia com um clique e o acesso fica registrado", (await copias()) === "Senha@Ficticia1" && banco.t.credencial_vis.some(v => v.credencial_id === CRED));
    // editar: o lápis e o nome do campo
    for(const [n, sel, ed] of [["nome", "#campo-nome", "#ed-campo"], ["CPF", "#campo-cpf", "#ed-campo"], ["nascimento", "#campo-dn", "#ed-campo"], ["profissão", "#cad-profissao", "#cad-ed"], ["endereço", "#campo-endereco", "#end-cep"]]){
      const card = I.locator(".cad-campo", { has: p.locator(sel) }).first();
      await toca(card.locator("> label .cad-lap")); C(`o lápis de ${n} abre o editor`, await card.locator(ed).count() === 1);
      if(ed !== "#end-cep"){ await card.locator(ed).fill(n === "nascimento" ? "1960-02-03" : "111"); await toca(card.locator("> label")); C(`${n}: tocar de novo no nome do campo não apaga o que foi digitado`, (await card.locator(ed).inputValue()) === (n === "nascimento" ? "1960-02-03" : "111")); }
      await abrir(); await I.locator("details.idf-mais").first().evaluate(d => { d.open = true; });
      if(!cel || n !== "nome"){ await toca(card.locator("> label")); C(`o nome do campo ${n} abre o editor`, await card.locator(ed).count() === 1); await abrir(); await I.locator("details.idf-mais").first().evaluate(d => { d.open = true; }); }
    }
    await toca(I.locator("#campo-representante .cad-lap")); C("o lápis do representante abre só o editor dele", await I.locator("#rep-nome").count() === 1 && await I.locator("#ed-campo").count() === 0); await abrir();
    await toca(I.locator(".cad-tel .cad-lap").first()); C("o lápis do telefone abre o editor", await p.locator("#et-num").count() === 1);
    C("nada foi gravado pelos cliques", banco.t.clientes.find(c => c.id === CLI).nome === "Cliente Teste D'Ávila");
    await ctx.close();
  }
  conf("sem erro de página" + (erros.length ? ": " + erros.join(" | ").slice(0, 200) : ""), !erros.length);
  await nav.close(); s.close(); console.log(`${ok.filter(Boolean).length}/${ok.length}`); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
