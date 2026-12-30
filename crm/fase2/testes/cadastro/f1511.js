// F1511 · etapa 3 da retificação do PPP: conferência automática, e-mail para copiar, envio com prova, cobranças e desfecho. Uso: node f1511.js [fotos]
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const OUT = process.argv[2] || "/tmp/f1511";
fs.mkdirSync(OUT, { recursive: true });

const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais"]) dados[t] = [];
const EU = FIX.colaboradores[0].id, EMP = "e0000000-0000-0000-0000-000000000b62";
const B = "c0000000-0000-0000-0000-000000000b62", KB = "b0000000-0000-0000-0000-000000000b62";
// o PPP do dossiê: ruído sem NEN depois de 2004 e a seção 16 vazia (sem responsável pelos registros ambientais)
const risco = (l, ini, fim) => [l, "12345", `${ini} a`, fim, "SIM SIM SIM SIM"];
const PPP = ["Perfil Profissiográfico Previdenciário - PPP", "DADOS ADMINISTRATIVOS", "1 - CNPJ do Domicílio Tributário/CEI/CAEPF/CNO 2 - Nome Empresarial 3 - CNAE",
  "11.222.333 EMPRESA TESTE LTDA 2451-2/00", "15 - EXPOSIÇÃO A FATORES DE RISCOS:",
  ...risco("F 02.01.001 - Ruído 92.4 decibel (A) NR-15 - NA SIM", "01/02/2005", "31/12/2010"), "16 - RESPONSÁVEL PELOS REGISTROS AMBIENTAIS:"].join("\n");
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)),
  atribuicoes: [...FIX.atribuicoes, { caso_id: KB, colaborador_id: EU }], documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app,
  anexos: [{ id: "a0000000-0000-0000-0000-000000000b62", cliente_id: B, origem: "dossie", nome: "Meu INSS · PPP", texto: PPP, criado_em: "2026-12-01T12:00:00Z" }],
  ppp_empresas: [{ id: EMP, cnpj: "11222333000181", razao: "EMPRESA TESTE LTDA", endereco: "Av. Teste, 1, Centro, Matão/SP", situacao: "ativa" }],
  ppp_canais: [{ id: "e1000000-0000-0000-0000-000000000b62", empresa_id: EMP, tipo: "email", endereco: "rh@empresa-teste.invalid", situacao: "a_confirmar", confirmado_em: "2026-12-22", criado_em: "2026-12-01T12:00:00Z" }],
  ppp_pedidos: [] });
const banco = new Banco(dados);
const T = banco.t;
T.clientes.push({ id: B, nome: "Cliente Teste", cpf: "70010060022", dn: "01011960", telefone: "(16) 5500000003", estado_civil: "casado", criado_em: "2025-01-01T12:00:00Z",
  campos: { ppp: { vinculo_seq: 1, razao: "EMPRESA TESTE LTDA", cnpj: "11222333000181", endereco: "Av. Teste, 1, Centro, Matão/SP", admissao: "01/02/2005", saida: "31/12/2010", funcao: "forneiro", ppp_data: "10/10/2026" },
    triagem: { pdf: { cnis: { vinculos: [{ seq: 1, tipo: "Empregado", origem: "EMPRESA TESTE LTDA", codigo: "11.222.333/0001-81", inicio: "01/02/2005", fim: "31/12/2010", indicadores: ["IEAN"] }] } } } } });
T.casos.push({ id: KB, cliente_id: B, titulo: "Cliente Teste", fase: "escritorio", beneficio: "Aposentadoria especial", origem_lista: "🙋 Escritório", criado_em: "2026-11-01T12:00:00Z",
  protocolos: [], processos: [], crps_nups: [], crps: [], nbs: [], arquivados: {} });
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
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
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
  await p.evaluate(([cid, kid]) => { abrirFicha(cid).then(() => { casoSel = kid; abaAtiva = 2; repintarFicha(); }); }, [B, KB]);
  await p.waitForSelector(".pcf-ppp"); await p.waitForTimeout(1200); await p.locator(".pcf-ppp > summary").click(); await p.waitForTimeout(200);
  const card = () => p.locator(".pcf-ppp").innerText();
  conf("1 · caso de tempo especial com PPP com vício e sem pedido: o cartão Retificação do PPP avisa antes da ação", /PPP com vício e sem pedido de retificação registrado/.test(await card()));
  await p.locator(".pcf-ppp button", { hasText: "Pedir" }).click(); await p.waitForSelector("#gd-if"); await p.waitForTimeout(900);
  const campos = () => p.locator(".gd-campos").innerText();
  conf("2 · o botão abre a carta do PPP no gerador", await p.locator(".gd-aba[aria-selected=true]").innerText() === "Retificação do PPP");
  { const t = await campos();
    conf("3 · a conferência automática acha o ruído sem NEN depois de 2004", /Ruído de 92,4 dB\(A\) de 01\/02\/2005 a 31\/12\/2010, sem NEN/.test(t));
    conf("4 · a conferência acha a falta do responsável pelos registros ambientais", t.includes("Sem responsável pelos registros ambientais no período")); }
  await p.locator(".ppp-conf button", { hasText: "Marcar" }).first().click(); await p.waitForTimeout(700);
  { const v = T.clientes.find(c => c.id === B).campos.ppp.vicios || {};
    conf("5 · Marcar grava o ponto com o como está da conferência e o pedido conforme o laudo", (v.ruido_nen||{}).esta.startsWith("Ruído de 92,4") && v.ruido_nen.deve.startsWith("Nível de Exposição Normalizado")
      && await p.isChecked("[data-gd=ppp_v_ruido_nen]")); }
  await p.locator(".gd-campos button", { hasText: "Copiar texto" }).click(); await p.waitForTimeout(300);
  { const t = await p.evaluate(() => navigator.clipboard.readText());
    conf("6 · Copiar texto leva o e-mail redigido, com o segurado, o vínculo e os 30 dias", t.startsWith("Prezados,") && t.includes("Represento CLIENTE TESTE, que trabalhou nessa empresa de 01/02/2005 a 31/12/2010, na função de forneiro")
      && t.includes("resposta por escrito em 30 dias") && t.endsWith("OAB/SP 331.110")); }
  await p.locator(".gd-campos button", { hasText: "Copiar assunto" }).click(); await p.waitForTimeout(300);
  conf("7 · Copiar assunto", await p.evaluate(() => navigator.clipboard.readText()) === "Solicitação de retificação de PPP e cópia do LTCAT: CLIENTE TESTE");
  await p.locator(".gd-campos button", { hasText: "Copiar destinatário" }).click(); await p.waitForTimeout(300);
  conf("8 · Copiar destinatário traz o e-mail válido do cadastro, sem link de e-mail na tela", await p.evaluate(() => navigator.clipboard.readText()) === "rh@empresa-teste.invalid"
    && await p.locator(".gd-campos a[href^='mailto:']").count() === 0);
  conf("9 · a tela diz que a lei não fixa prazo e que os 30 dias são o pedido do escritório", /A lei não fixa prazo: o escritório pede resposta em 30 dias/.test(await campos()));
  await p.locator("#ppp-f-prova").scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "1-envio.png") });
  await p.locator(".gd-campos button", { hasText: "Registrar envio" }).click(); await p.waitForTimeout(500);
  conf("10 · sem a prova, o envio não se registra", T.ppp_pedidos.length === 0 && /Informe a prova do envio/.test(await p.locator("body").innerText()));
  await p.fill("#ppp-f-data", "2026-12-28"); await p.fill("#ppp-f-prova", "E-mail enviado em 28/12/2026, 10h05");
  await p.locator(".gd-campos button", { hasText: "Registrar envio" }).click(); await p.waitForTimeout(1200);
  { const x = T.ppp_pedidos[0] || {};
    conf("11 · o envio grava o pedido com a forma, a prova, os pontos e a resposta em 30 dias", x.situacao === "enviado" && x.forma === "email" && x.prova.startsWith("E-mail enviado")
      && x.cobrar_em === "2027-01-27" && x.empresa_id === EMP && x.caso_id === KB && !!(x.vicios||{}).ruido_nen); }
  { const ts = T.andamento_tarefas.filter(t => t.caso_id === KB).map(t => t.lembrar_em).sort();
    conf("12 · as cobranças de 10 e 30 dias nascem para o responsável pelo caso, numa anotação do caso", ts.join() === "2027-01-07,2027-01-27"
      && T.andamento_tarefas.every(t => t.colaborador_id === EU) && T.andamentos.some(a => a.caso_id === KB && /Pedido de retificação do PPP.*Prova: E-mail enviado/.test(a.texto))); }
  conf("13 · o canal usado passa a confirmado na data do envio", T.ppp_canais[0].situacao === "valido" && T.ppp_canais[0].confirmado_em === "2026-12-28");
  await p.keyboard.press("Escape"); await p.waitForTimeout(400);
  await p.evaluate(() => { const m = document.getElementById("modal"); if (m && typeof fecharModal === "function") fecharModal(); }); await p.waitForTimeout(800);
  { const t = await card();
    conf("14 · o cartão Retificação do PPP mostra a situação do pedido e a data da resposta, sem o aviso", /EMPRESA TESTE LTDA: Enviado em 28\/12\/2026 \(E-mail\) · resposta até 27\/01\/2027/.test(t) && !/sem pedido de retificação/.test(t)); }
  await p.locator(".pcf-ppp button", { hasText: "Respondido" }).click(); await p.waitForTimeout(700);
  conf("15 · Respondido grava a situação", T.ppp_pedidos[0].situacao === "respondido");
  await p.locator(".pcf-ppp select[aria-label='Desfecho do pedido']").selectOption("corrigido"); await p.waitForTimeout(700);
  { const t = await card();
    conf("16 · PPP corrigido: o cartão manda conferir e avisa do Tema 1124/STJ", T.ppp_pedidos[0].desfecho === "corrigido" && /Tema 1124\/STJ/.test(t)); }
  await p.locator(".pcf-ppp").scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, "2-caso.png") });
  conf("17 · sem erro de página", !erros.length);
  if (erros.length) console.log(erros);
  await nav.close(); s.close();
  process.exit(ok.every(x => x[1]) ? 0 : 1);
})();
