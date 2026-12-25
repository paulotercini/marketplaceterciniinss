// F1412 · IDADE ABAIXO DO NOME e BOTÃO PERGUNTAR SEM O VERMELHO (pedidos do Paulo, 23.12.2026)
// Dados fictícios. Uso: node f1412.js   (FOTOS=pasta grava as imagens; VP=pc ou VP=cel roda só um dos tamanhos)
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
    // a conta: singular, 29/02, dia 31, aniversário, recém-nascido, sem data e data futura
    for(const [hj, dn, quer] of [["2026-12-23", "01091972", "54 anos, 03 meses e 22 dias"], ["2026-12-23", "22111972", "54 anos, 01 mês e 01 dia"], ["2026-12-23", "23121972", "54 anos, 00 meses e 00 dias"],
      ["2026-02-28", "29021960", "65 anos, 11 meses e 30 dias"], ["2026-03-01", "29021960", "66 anos, 00 meses e 00 dias"], ["2026-03-01", "31011990", "36 anos, 01 mês e 00 dias"],
      ["2026-12-23", "1972-09-01", "54 anos, 03 meses e 22 dias"], ["2026-12-23", "20122025", "1 ano, 00 meses e 03 dias"], ["2026-12-23", "20122026", "0 anos, 00 meses e 03 dias"],
      ["2026-12-23", "", ""], ["2026-12-23", null, ""], ["2026-12-23", "01012030", ""]]){
      await p.clock.setFixedTime(new Date(hj + "T22:43:00-03:00"));
      const tx = await p.evaluate(d => { _hojeMem.em = 0; const e = document.createElement("div"); e.innerHTML = idadeHtml(d); return e.textContent; }, dn); C(`${dn || "sem data"} em ${hj}: ${tx || "nada"}`, tx === quer);
    }
    await p.clock.setFixedTime(new Date("2026-12-23T22:43:00-03:00")); await p.evaluate(() => { _hojeMem.em = 0; });
    // abaixo do nome, em letra menor que a dele, uma vez no cabeçalho
    const sob = (cab, nm) => p.evaluate(([c, n]) => { const x = document.querySelector(c), l = x.querySelectorAll(".cli-idade"), a = x.querySelector(n), i = l[0]; if(!i || !a) return null; const r = i.getBoundingClientRect(), q = a.getBoundingClientRect();
      return { n: l.length, tx: i.textContent, ok: r.height > 0 && r.top >= q.bottom - 2 && r.top - q.bottom < 12 && Math.abs(r.left - q.left) < 3 && parseFloat(getComputedStyle(i).fontSize) < parseFloat(getComputedStyle(a).fontSize), dx: r.left - q.left, dy: r.top - q.bottom, alt: r.height, sobra: document.documentElement.scrollWidth - innerWidth }; }, [cab, nm]);
    const certo = r => r && r.n === 1 && r.tx === "54 anos, 03 meses e 22 dias" && r.ok && r.alt < 20 && r.sobra <= 0;
    const ficha = async (id, aba, k) => { await p.evaluate(async ([i, a, c]) => { await abrirFicha(i); abaAtiva = a; if(c) casoSel = c; repintarFicha(); }, [id, aba, k]); await p.waitForTimeout(600); };
    for(const [n, aba, k] of [["ficha", 0, null], ["caso", 2, CASO], ["pré-caso", 2, PRE]]){ await ficha(CLI, aba, k); await foto(n); const r = await sob(".det-topo", "h2"); C(`${n}: a idade fica logo abaixo do nome ${JSON.stringify(r)}`, certo(r)); }
    await ficha(CLI, 2, CASO); if(cel) await p.evaluate(() => { const b = document.querySelector(".det-principal"); b && b.removeAttribute("data-cel-so"); });
    const bt = await p.evaluate(() => { const b = [...document.querySelectorAll(".ia-barra button[type=submit]")].find(x => x.offsetWidth) || document.querySelector(".ia-barra button[type=submit]"), g = getComputedStyle(b); return { tx: b.textContent, fundo: g.backgroundColor, cor: g.color }; });
    C(`Perguntar continua no cartão, sem o vermelho (no computador, roxo desde a F1464) ${JSON.stringify(bt)}`, bt.tx === "Perguntar" && (cel ? bt.fundo === "rgb(255, 255, 255)" && bt.cor !== "rgb(255, 255, 255)" : bt.fundo === "rgb(107, 63, 160)" && bt.cor === "rgb(255, 255, 255)"));
    // F1413 · Identificação sem repetição: menu sem aviso, sem a linha Cadastro/Identificação; Dossiê e Atualizar no cartão da porcentagem (o + atendimento, só sem pré-caso); Separar no ⋯ do caso
    await p.evaluate(id => { const c = D.cliPorId.get(id); c.profissao = null; c.nome_mae = null; if(typeof celCad !== "undefined") celCad = "mais"; }, CLI); await ficha(CLI, 0, CASO); await foto("identificacao");
    const id = await p.evaluate(() => { const q = '.painel[data-p="0"].ativo ', v = e => !!e && e.offsetHeight > 0, comp = document.querySelector(q + ".idf-comp"), r = [...comp.querySelectorAll("button")].map(b => b.getBoundingClientRect());
      return { menu: document.querySelector('.mt[data-vv="0"]').textContent.trim(), linha: !!document.querySelector(q + ".sub-menu"), ia: v(document.querySelector(q + ".ia-barra")), pct: /Cadastro \d+% completo/.test(comp.textContent),
        bts: [...comp.querySelectorAll(".idf-acoes button")].filter(v).map(b => (b.querySelector("[aria-hidden]") || b.firstChild).textContent.trim()).join("|"), sep: !!document.querySelector(q + ".sep-abrir"),
        fora: r.some(x => x.right > innerWidth), atual: document.querySelectorAll(q + 'button[onclick*="atualizarDossie("]').length }; });
    C(`Identificação enxuta ${JSON.stringify(id)}`, id.menu === "Identificação" && !id.linha && id.ia && id.pct && id.bts === "Dossiê|Atualizar" && !id.sep && !id.fora && id.atual === 1);
    const obs = await p.evaluate(async id => { const c = D.cliPorId.get(id); c.campos = { ...(c.campos || {}), registros: [{ texto: "Prefere ligação à tarde", quem: eu.id, em: "2026-12-01" }] }; repintarFicha();
      const q = '.painel[data-p="0"].ativo ', n = document.querySelector(q + ".idf-nome"), o = document.querySelector(q + ".idf-obs"), x = { segue: n.nextElementSibling === o, larg: Math.abs(o.offsetWidth - n.offsetWidth) < 2, visivel: o.offsetHeight > 0,
        campo: !!o.querySelector("#ra-texto"), gravada: /Prefere ligação/.test(o.textContent), antiga: /pasta do Drive e agendamento|Agendar atendimento/.test(document.querySelector(q).textContent) };
      document.querySelector(q + '[onclick^="editarPasta("]').click(); x.pasta = !!document.querySelector("#modal #pd-url"); fecharCaixa(); return x; }, CLI);
    C(`Observações logo abaixo do nome; a seção antiga saiu; o lápis da Pasta vincula o link ${JSON.stringify(obs)}`, obs.segue && obs.larg && obs.visivel && obs.campo && obs.gravada && !obs.antiga && obs.pasta);
    const dobras = await p.evaluate(cli => { const ev = (id, data, modalidade) => ({ id, data, inicio: "10:00", profissional: "paulo", modalidade });
      const m = { k: "c:" + cli, em: Date.now(), erro: null, fut: [ev("a", "2099-01-05", "presencial"), ev("b", "2099-01-06", "remoto")], ant: [ev("c", "2020-01-05", "presencial"), ev("d", "2020-01-06", "remoto")] };
      _atendCli.set(m.k, m); repintarFicha(); const ds = [...document.querySelectorAll('.painel[data-p="0"].ativo details.idf-outros')]; ds.forEach(d => { d.open = true; });
      return ds.map(d => d.querySelector("summary").textContent + ": " + [...d.querySelectorAll("section h3")].map(h => h.firstChild.textContent.trim()).join("|")); }, CLI); await foto("atendimentos");
    C(`Atendimentos traz apenas os presenciais e as transcrições; a aposentadoria saiu da tela (F1422) ${JSON.stringify(dobras)}`, dobras.length === 2 && /: Atendimentos presenciais \(2\)\|Transcrições de Atendimentos[^|]*$/.test(dobras[0]) && /: Contribuições a pagar/.test(dobras[1]));
    await p.evaluate(() => { subCad = "documentos"; repintarFicha(); }); await p.waitForTimeout(300); await foto("documentos");
    C("com Documentos aberto, a linha volta para trocar de seção", await p.evaluate(() => [...document.querySelectorAll('.painel[data-p="0"].ativo .sub-menu button:not(.atend-novo)')].map(b => b.textContent.trim()).join("|").startsWith("Identificação|Documentos")));
    await p.evaluate(() => { subCad = "identificacao"; }); await ficha(CLI, 2, CASO);
    C("Separar está no ⋯ do caso", await p.evaluate(() => !!document.querySelector(".lc-menu .sep-abrir")));
    await ficha(OUTRO, 0, null); C("sem data de nascimento, a linha não aparece", await p.evaluate(() => !document.querySelector(".det-topo .cli-idade")));
    await p.evaluate(id => { fecharFicha(false); const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = id; document.body.appendChild(el); abrirPainelCli(el); }, CLI); await p.waitForTimeout(500); await foto("painel");
    const r = await sob("#pcli .pcl-cab", ".pcl-nome"); C(`painel lateral: a idade fica logo abaixo do nome ${JSON.stringify(r)}`, certo(r));
    await ctx.close();
  }
  conf("nenhum erro de JavaScript" + (erros.length ? ": " + erros[0] : ""), !erros.length);
  await nav.close(); s.close(); console.log(`${ok.filter(Boolean).length}/${ok.length}`); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
