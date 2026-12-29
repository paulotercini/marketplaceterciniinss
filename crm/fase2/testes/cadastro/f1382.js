// F1382 · Anotações do painel lateral (Anotação | + Tarefa, tarefas abertas, Responder e + Tarefa em cada anotação) e correções da grade do celular
// Dados fictícios. Uso: node f1381.js
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co";
const dados = {};
for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
  "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "inss_calendario", "andamento_tarefas", "lembretes",
  "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "meudia_horario"]) dados[t] = [];
Object.assign(dados, { colaboradores: FIX.colaboradores, clientes: [], casos: [], atribuicoes: [], documentos_beneficio: FIX.documentos_beneficio || [],
  modelos_documento: FIX.modelos_documento, config_app: FIX.config_app });
const banco = new Banco(dados), T = banco.t;
const c = { id: "c0000000-0000-4000-8000-000000000001", nome: "Cliente Teste", cpf: null, telefone: "5500000000011", campos: {}, telefones: [], criado_em: "2026-01-01T12:00:00-03:00" };
const k = { id: "b0000000-0000-4000-8000-000000000002", cliente_id: c.id, titulo: c.nome, protocolos: ["000000000"], processos: ["0000000-00.2026.4.03.6314"], crps_nups: [], crps: [], nbs: [],
  arquivados: {}, marcadores: [], ronda: {}, prazos_tribunal: [], pje_links: {}, importante: false, urgente: false, dcb_prorrogacao_pedida: false,
  criado_em: "2026-01-02T12:00:00-03:00", origem_lista: "🌻 INSS", beneficio: "Aposentadoria por idade", especie: "B41", fase: "inss", prazo: "2099-12-23", todo_task_id: "tt1" };
T.clientes.push(c); T.casos.push(k); T.config_app.push({ chave: "zap_ia_agendar_botao", valor: "sim" });
T.andamentos.push({ id: "a0000000-0000-4000-8000-000000000003", caso_id: k.id, texto: "Cliente traz os holerites na segunda", autor_id: FIX.colaboradores[0].id,
  criado_em: "2026-12-19T10:00:00-03:00", origem: "manual" });
const ok = [];
const conf = (nome, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
const NOTA = "a0000000-0000-4000-8000-000000000003";

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [];
  const abrir = async (vp, cel) => {
    const ctx = await nav.newContext({ viewport: vp, isMobile: cel });
    await ctx.addInitScript(([u, ss]) => {
      localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
      localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_tema", "v10"); localStorage.setItem("crm_painel_cli", "1");
    }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    const p = await ctx.newPage();
    p.on("pageerror", e => erros.push(e.message));
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`);
    await p.waitForSelector("#app.logado", { timeout: 15000 });
    await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);
    await p.evaluate(cid => { const el = document.createElement("div"); el.className = "cartao"; el.dataset.cli = cid; document.body.appendChild(el); abrirPainelCli(el); }, c.id);
    await p.waitForSelector("#pcli"); await p.waitForTimeout(400);
    return p;
  };

  // ── painel lateral no computador ──
  const p = await abrir({ width: 1440, height: 900 }, false);
  await p.waitForSelector("#pcli .pa-sec .an-tq", { timeout: 5000 }).catch(()=>{});
  conf("1 · antes de escrever, a seção Anotações não mostra o card nem o + Tarefa (F1427)", await p.locator("#pcli .pa-modo .esp-it").count() === 0 && !(await p.locator("#pcli .pa-tf-op").isVisible())
    && await p.locator("#pcli .pcl-todo").count() === 0 && await p.locator("#pcli .pcl-concluir").count() === 0 && !(await p.locator("#pcli .mcal").isVisible()));
  await p.locator("#pcli .pa-sec .ae-nota").click();
  conf("1 · clicar no campo, sem escrever, ainda não abre o card (F1427)", !(await p.locator("#pcli .pa-tf-op").isVisible()));
  conf("2 · com a data do To Do, Responder fica no cartão da tarefa, sem + Tarefa e sem repetir abaixo (F1392, F1427)", await p.locator("#pcli .pa-sec .an-tq [data-a=responder]").count() === 1 && await p.locator("#pcli .pa-sec .an-tq [data-a=mais-tarefa]").count() === 0 && await p.locator("#pcli .pa-sec .an-lks").count() === 0);
  await p.locator("#pcli .pa-sec .ae-nota").pressSequentially("p");
  conf("4 · a primeira letra abre o card com Atribuir a, Prazo (Hoje, Amanhã, Outra) e Prazo fatal, nada marcado, e o botão segue Anotar", await p.locator("#pcli .pa-tf-op").isVisible()
    && (await p.locator("#pcli .pa-tf-op .pcl-rot").allInnerTexts()).join("|") === "Atribuído a:|Concluir em:" && (await p.locator("#pcli .pa-tf-op .pcl-dias .esp-it").allInnerTexts()).join("|") === "Hoje|Amanhã|Outra|Prazo fatal"
    && await p.locator("#pcli .pa-tf-op .on").count() === 0 && (await p.locator("#pcli .pa-sec [data-pc=anotar]").innerText()) === "Anotar");
  await p.locator("#pcli .pa-sec .ae-nota").fill("");
  conf("3 · campo vazio, o card some", !(await p.locator("#pcli .pa-tf-op").isVisible()));
  await p.locator("#pcli .pa-sec .ae-nota").fill("Pedir o CNIS atualizado");
  await p.locator("#pcli [data-pc=pa-dia]").nth(1).click();
  const amanha = await p.evaluate(() => maisDias(1));
  await p.locator("#pcli .pa-sec [data-pc=anotar]").click(); await p.waitForTimeout(800);
  const and = T.andamentos.find(a => a.texto === "Pedir o CNIS atualizado"), tf = T.andamento_tarefas.filter(t => and && t.andamento_id === and.id);
  conf("5 · com apenas o Prazo, o Anotar grava a anotação e a tarefa de quem escreve (data, caminho painel)", !!and && and.ao_todo === true && tf.length === 1 && tf[0].lembrar_em === amanha && tf[0].caminho === "painel" && tf[0].colaborador_id);
  await p.waitForSelector("#pcli .an-tq", { timeout: 5000 }).catch(()=>{});
  conf("6 · a tarefa aparece na seção Anotações, com Concluir, e o título conta 1 tarefa aberta",
    /Pedir o CNIS/.test(await p.locator("#pcli .an-tq").first().innerText()) && await p.locator("#pcli .an-tq [data-a=concluir]").count() === 1 && /1 tarefa aberta/.test(await p.locator("#pcli .an-cnt").innerText()));
  conf("6b · a tarefa fica dentro da anotação que a criou (F1383)", await p.locator("#pcli .an-fixa .an-tq", { hasText: "Pedir o CNIS" }).count() === 1 && (await p.locator("#pcli .pa-lista").innerText()).split("Pedir o CNIS").length === 2);   // F1386 · uma única vez
  await p.locator("#pcli .an-tq [data-a=reagendar]").click();
  await p.locator("#pcli .an-tq [data-a=data]", { hasText: "+7" }).click(); await p.waitForTimeout(900);
  const sete = await p.evaluate(() => maisDias(7));
  conf("6c · Reagendar muda a data dentro do painel, sem abrir a tarefa (F1383)", T.andamento_tarefas.filter(t => and && t.andamento_id === and.id).every(t => t.lembrar_em === sete) && await p.locator("#pcli .pcl-tf").count() === 0);
  conf("6d · o painel tem Adicionar arquivo e o prazo em Para… (F1383)", await p.locator("#pcli .pcl-arq-add").count() === 1);
  conf("7 · depois de criar, o campo volta ao modo Anotação", !(await p.locator("#pcli .pa-tf-op").isVisible()));
  const nota = p.locator("#pcli .pa-sec .an-nota", { hasText: "holerites" });
  conf("7b · sem tarefa, a anotação tem Responder e não tem + Tarefa (F1427)", await nota.locator(".an-lks [data-a=responder]").count() === 1 && await nota.locator(".an-lks [data-a=tarefa]").count() === 0);
  await nota.locator(".an-lks [data-a=responder]").click();
  await nota.locator(".an-campo input").fill("Holerites recebidos");
  await nota.locator("[data-a=enviar]").click(); await p.waitForTimeout(800);
  const r = T.andamentos.find(a => a.texto === "Holerites recebidos");
  conf("8 · Responder grava a resposta ligada à anotação", !!r && r.responde_a === NOTA);
  conf("9 · a resposta aparece na lista, ligada à anotação", /resposta a|^P/.test(await p.locator("#pcli .pa-sec .an-txt", { hasText: "Holerites recebidos" }).innerText().catch(()=>"")));

  // ── grade do celular ──
  const m = await abrir({ width: 390, height: 844 }, true);
  await m.locator("#pcli [data-pc=ficha]").first().click();
  await m.waitForSelector(".cel-grade", { timeout: 5000 }).catch(()=>{});
  conf("10 · na grade, o ⋯ dos atalhos não cobre os cartões", !(await m.locator("#fab-juntos").isVisible()));
  const w = await m.locator(".pedir-ia > summary").evaluate(e => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().width > 60).catch(() => false);
  conf("11 · o texto Pedir à IA cabe no botão", w);
  await m.locator(".cg-caso").first().click(); await m.waitForTimeout(400);   // F1477 · INSS e Judicial moram na grade do caso
  await m.locator(".cg-inss").click(); await m.waitForTimeout(400);
  conf("12 · o cartão INSS abre só o INSS (sem topo do caso, IA e Prazos e tarefas)", await m.evaluate(() => document.querySelector(".det-principal").dataset.celSo === "inss")
    && !(await m.locator(".painel.ativo .ia-barra").isVisible()) && !(await m.locator(".painel.ativo .caso-esq").isVisible()) && !(await m.locator(".painel.ativo .cx-topo").isVisible()));
  conf("12 · no cartão aberto, o ⋯ dos atalhos não cobre o conteúdo", !(await m.locator("#fab-juntos").isVisible()));
  await m.evaluate(() => celCasoIr(casoSel)); await m.waitForTimeout(400);
  await m.locator(".cel-grade [onclick=\"celGradeIr('casos','cnj')\"]").click(); await m.waitForTimeout(400);
  conf("12 · o cartão Judicial não mostra o aviso da fila do INSS", await m.evaluate(() => document.querySelector(".det-principal").dataset.celSo === "cnj")
    && !/fila do INSS/.test(await m.locator(".painel.ativo").innerText()));
  await m.locator(".cel-abas button", { hasText: "Casos" }).click(); await m.waitForTimeout(400);
  conf("13 · a aba Casos volta a mostrar tudo", await m.evaluate(() => !document.querySelector(".det-principal").dataset.celSo) && await m.locator(".painel.ativo .caso-esq").isVisible());
  conf("14 · nenhum erro na página", !erros.length);
  if(erros.length) console.log(erros);
  await nav.close(); s.close();
  process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
