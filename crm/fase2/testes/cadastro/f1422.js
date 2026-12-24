// F1422 · A APOSENTADORIA SAI DA IDENTIFICAÇÃO (pedido do Paulo, 24.12.2026): o quadro abre na janela Aposentadorias futuras,
// pela Futura (Casos) e pela aba Lembretes, sem perder a data por idade, as datas escritas à mão, o + e o apagar
// Dados fictícios. Uso: node f1422.js   (FOTOS=pasta grava as imagens; VP=pc ou VP=cel roda só um dos tamanhos)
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
      campos: { representante: { nome: "Curadora Teste", cpf: "00000000000", qualidade: "curadora" }, parentes: [{ nome: "Parente Teste", relacao: "filho", telefone: "00000000033" }] } }), cli(OUTRO, "Cliente Teste Dois", { dn: "01091972", sexo: "F" })],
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
    await p.evaluate(() => { D.lembretes.push({ id: "50000000-0000-4000-8000-000000000001", cliente_id: "c0000000-0000-4000-8000-000000000002", tipo: "aposentadoria_futura", titulo: "Aposentadoria especial", ativo: true, proximo_em: "2029-01-10", detalhes: {}, lembrete_avisos: [], crm: { data_direito: "2029-04-10" } }); });
    const ficha = async (id, aba) => { await p.evaluate(async ([i, a]) => { await abrirFicha(i); abaAtiva = a; repintarFicha(); }, [id, aba]); await p.waitForTimeout(500); };
    const q = '.painel[data-p="0"].ativo ';
    for(const [n, id] of [["com caso", CLI], ["com card de futura", OUTRO]]){ await ficha(id, 0);
      const r = await p.evaluate(s => { const x = document.querySelector(s); x.querySelectorAll("details.idf-outros").forEach(d => { d.open = true; }); return { q: !!x.querySelector(".idf-apos"), tx: /aposentadoria/i.test(x.textContent.replace(/Aposentadorias? por idade/g, "")), notas: [...x.querySelectorAll("details.idf-outros > summary")].map(e => e.textContent).join("|"), qual: !!x.querySelector(".idf-qual") }; }, q);
      C(`${n}: a Identificação não fala em aposentadoria ${JSON.stringify(r)}`, !r.q && !r.tx && r.qual && r.notas === "Atendimentos presenciais e transcrições|Mais: contribuições, notas e dossiê"); }
    // cliente com caso e sem card: a data por idade está em Lembretes > Aposentadorias, e o + grava ali
    await ficha(CLI, 5); await foto("lembretes"); await p.click(".pz-apos"); const jan = () => p.evaluate(() => { const m = document.querySelector("#modal .apos-modal"), c = document.querySelector("#modal .modal-cx"); return m && { n: m.querySelectorAll(".idf-apos").length, tx: m.querySelector(".idf-apos").innerText.replace(/\s+/g, " "), sobra: c.scrollWidth - c.clientWidth, abrir: !!m.querySelector(".ac-abrir") }; });
    let j = await jan(); C(`a janela traz a aposentadoria por idade ${JSON.stringify(j)}`, j && j.n === 1 && /Aposentadoria por idade/.test(j.tx) && /mulher aos 62/.test(j.tx) && j.sobra <= 0 && !j.abrir); await foto("janela");
    await p.click(".idf-apos .ac-mais"); await p.fill("#ac-nome", "Aposentadoria especial"); await p.fill("#ac-data", "2030-05-10"); await p.dispatchEvent("#ac-data", "change"); await p.click('.ac-bts button:has-text("Guardar")'); await p.waitForTimeout(900);
    j = await jan(); C("o + grava a data e a janela segue aberta, já com ela", j && /Aposentadoria especial/.test(j.tx) && banco.t.aposentadorias.length === 1 && banco.t.aposentadorias[0].data === "2030-05-10");
    await p.click('.idf-apos .cad-lap[title="apagar"]'); await p.waitForTimeout(900); j = await jan(); C("o apagar retira a data", j && !/Aposentadoria especial/.test(j.tx) && banco.t.aposentadorias.length === 0);
    await p.evaluate(() => fecharCaixa());
    // cliente com card: a Futura abre a mesma janela, com o quadro e o card
    await ficha(OUTRO, 10); await p.click(".un-futuro button:has-text('Abrir')"); j = await jan(); C(`na Futura, Abrir traz o quadro e o card ${JSON.stringify(j)}`, j && j.n === 1 && /por idade/.test(j.tx) && /Aposentadoria especial/.test(j.tx) && j.sobra <= 0); await foto("futura"); await p.evaluate(() => fecharCaixa());
    await ficha(CLI, 9); j = await jan(); C("o alarme do direito alcançado abre a janela", !!j && j.n === 1); await p.evaluate(() => fecharCaixa());
    await ctx.close();
  }
  await nav.close(); s.close(); if(erros.length) console.log("ERROS", [...new Set(erros)].join(" | "));
  console.log(`${ok.filter(Boolean).length} de ${ok.length}`); process.exit(ok.every(Boolean) && !erros.length ? 0 : 1);
})().catch(e => { console.log("FALHOU  " + e.stack); process.exit(1); });
