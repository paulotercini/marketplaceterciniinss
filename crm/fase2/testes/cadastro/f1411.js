// F1411 · Encerrar no canto inferior esquerdo, sob o cartão Documentos, no pré-caso e no caso (pedido do Paulo, 23.12.2026). Uso: node f1411.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1411";
fs.mkdirSync(OUT, { recursive: true });

const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: FIX.atribuicoes, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados);
const T = banco.t;
const B = "c0000000-0000-0000-0000-000000000b61", KB = "b0000000-0000-0000-0000-000000000b61";
// B: pré-caso de aposentadoria por invalidez, cadastro sem profissão nem endereço
T.clientes.push({ id: B, nome: "Cliente Teste Dois", cpf: "70010060022", dn: "01011960", telefone: "(16) 5500000002", estado_civil: "casado", criado_em: "2025-01-01T12:00:00Z", campos: {} });
T.casos.push({ id: KB, cliente_id: B, titulo: "Cliente Teste Dois", fase: "escritorio", pre_caso: true, precaso: { id: "pc_b1", especie: "Aposentadoria por invalidez" },
  beneficio: "Aposentadoria por invalidez", origem_lista: "🙋 Escritório", criado_em: "2026-11-01T12:00:00Z", protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {}, marcadores: [] });
const ok = [];
const conf = (nome, v) => { ok.push([nome, !!v]); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const erros = [];
  const pagina = async opc => {
    const ctx = await nav.newContext(opc);
    await ctx.addInitScript(([u, ss]) => {
      localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss));
      localStorage.setItem("crm_passos_tudo", "1"); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_dash_caso", "1");
    }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    const p = await ctx.newPage();
    p.on("pageerror", e => erros.push(e.message));
    p.on("dialog", d => d.accept());
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
    await p.waitForSelector("#app.logado", { timeout: 15000 });
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await p.evaluate(i => { abaAtiva = 0; casoSel = null; abrirFicha(i).then(() => abrirPreCasoDoMenu(i)); }, B); await p.waitForTimeout(900);
    return { p, ctx };
  };
  let { p, ctx } = await pagina({ viewport: { width: 1440, height: 900 } });
  const bt = p.locator(".pcf-docs-imp .esq-encerrar button");
  conf("1 · pré-caso: o Encerrar está no rodapé do cartão Documentos, à esquerda", await bt.count() === 1 && /^Encerrar/.test(await bt.innerText())
    && await bt.evaluate(b => { const c = b.closest(".pcf-docs-imp").getBoundingClientRect(), r = b.getBoundingClientRect();
      return r.left - c.left < 40 && c.bottom - r.bottom < 40; }));
  await p.screenshot({ path: path.join(OUT, "1-precaso.png") });
  await bt.click(); await p.waitForTimeout(400);
  conf("2 · o clique abre o encerramento do pré-caso com o motivo", await p.locator("[data-pcm=motivo]").count() === 1);
  await ctx.close();
  // caso comum (o primeiro caso não encerrado da fixtura): o Encerrar fecha a coluna da esquerda e abre a janela do resultado
  ({ p, ctx } = await pagina({ viewport: { width: 1440, height: 900 } }));
  const k = T.casos.find(x => !x.pre_caso && x.fase !== "encerrado" && x.fase !== "pagamento");
  await p.evaluate(([c, id]) => abrirFicha(c).then(() => { casoSel = id; repintarFicha(); }), [k.cliente_id, k.id]); await p.waitForTimeout(900);
  const b2 = p.locator('.caso-esq > .esq-encerrar button:has-text("Encerrar")');
  conf("3 · caso: o Encerrar fica no fim da coluna da esquerda", await b2.count() === 1);
  if(await b2.count()){ await b2.click(); await p.waitForTimeout(300); }
  conf("4 · o clique abre a janela do resultado do caso", await p.locator("#janela").count() === 1);
  await p.screenshot({ path: path.join(OUT, "2-caso.png") });
  await ctx.close(); await nav.close(); s.close();
  conf("5 · sem erro de página" + (erros.length ? ": " + erros.join(" | ") : ""), !erros.length);
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
