// F187 · GESTOR E EQUIPE NO WHATSAPP: o gestor vê tudo e tem o Painel da
// equipe; a atendente (aqui, o próprio Paulo "vendo como colaborador") vê só
// as suas e as pendentes, lê a conversa de outra pessoa sem poder responder,
// chama quem atende com @ na nota interna, e a transferência vai pela função
// do banco com motivo. Dados fictícios.
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, EU } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";
const AMANDA = "a2000000-0000-0000-0000-000000000001";
const S1 = "e1000000-0000-0000-0000-000000000001";
const DA_AMANDA = "d2000000-0000-0000-0000-000000000001", PENDENTE = "d2000000-0000-0000-0000-000000000002",
      MINHA = "d2000000-0000-0000-0000-000000000003", COM_IA = "d2000000-0000-0000-0000-000000000005";
const agora = new Date().toISOString();
const conv = (id, nome, atendente, extra = {}) => ({ id, telefone: "551699999" + id.slice(-4), chave: "9999" + id.slice(-4),
  nome_perfil: nome, cliente_id: null, atendente_id: atendente, status: "aberta", nao_lidas: 0,
  ultima_em: agora, ultimo_texto: "oi", bot_ativo: false, ...extra });
const T = {
  colaboradores: [...FIX.colaboradores,
    { id: AMANDA, nome: "Amanda", inicial: "A", cor: "#0a7d43", papel: "colaborador", ativo: true, atende_zap: true, cargo: "advogado" }],
  zap_conversas: [conv(DA_AMANDA, "Cliente da Amanda", AMANDA, { nao_lidas: 2 }),
                  conv(PENDENTE, "Cliente na fila", null, { setor_id: S1 }),
                  conv(MINHA, "Cliente do Paulo", EU),
                  conv("d2000000-0000-0000-0000-000000000004", "Cliente que escreveu", null, { setor_id: S1, nao_lidas: 1 }),
                  // F594 · a IA conduz esta; a outra já agendou e volta às Pendentes
                  conv(COM_IA, "Cliente com a IA", null, { setor_id: S1, nao_lidas: 2, plantao: { modo: "conversa", n: 2 } }),
                  conv("d2000000-0000-0000-0000-000000000006", "Cliente que agendou", null, { setor_id: S1, nao_lidas: 1, plantao: { modo: "conversa", n: 3, agendado_em: agora } })],
  zap_mensagens: [{ id: "m1", seq: 1, conversa_id: DA_AMANDA, direcao: "entrada", tipo: "texto", texto: "Oi, doutora", status: "entregue", criado_em: agora }],
  zap_setores: [{ id: S1, nome: "Atendimento", cor: "#5b7fd6", ordem: 1, ativo: true }],
  colaborador_setores: [{ colaborador_id: EU, setor_id: S1 }],
  zap_transferencias: [{ conversa_id: DA_AMANDA, de_id: EU, para_id: AMANDA, motivo: "caso judicial", tipo: "pessoa", por: EU, em: agora }],
  mencoes: [{ id: "mc1", de_id: AMANDA, para_id: EU, conversa_id: DA_AMANDA, texto: "💬 Amanda transferiu para você", criado_em: agora }],
};
const PAINEL = { totais: { online: 2, novas: 1, ativos: 3, pendentes: 1, retornos: 0, encerrados_hoje: 4 },
  setores: [{ id: S1, nome: "Atendimento", cor: "#5b7fd6", ordem: 1, novas: 1, ativos: 3, pendentes: 1, retornos: 0 }],
  atendentes: [{ id: AMANDA, nome: "Amanda", online: true, novas: 1, ativos: 1, retornos: 0, encerrados_hoje: 3, resposta_min: 4.5 }] };

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1600, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
    localStorage.setItem("crm_tema", "v10");
  }, [SUPA, SESSAO]);
  const escritas = [];
  await ctx.route(SUPA + "/**", rota => {
    const u = decodeURIComponent(rota.request().url()), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    if (m !== "GET") {
      const corpo = rota.request().postData();
      escritas.push({ u, m, b: corpo ? JSON.parse(corpo) : null });
      if (/rpc\/zap_painel/.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(PAINEL) });
      return rota.fulfill({ status: 204, body: "" });
    }
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    let corpo = T[t] || FIX[t] || [];
    const cv = u.match(/conversa_id=eq\.([0-9a-f-]+)/);
    if (cv && t !== "mencoes") corpo = corpo.filter(x => x.conversa_id === cv[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);

  // ── como GESTOR ───────────────────────────────────────────────────────
  await p.evaluate(() => { zapFiltro = "todas"; irPara("whatsapp"); });
  await p.waitForSelector(".zap-conv");
  conf("gestor: a lista tem a fila Equipe e o Painel da equipe (F1256)", (await p.textContent('.zl-filas [data-zf="todas"]')).includes("Equipe") && (await p.textContent(".zl-cab")).includes("Painel da equipe"));
  conf("gestor: Equipe mostra apenas a conversa aberta da Amanda (F1256)", (await p.$$eval(".zap-conv", cs => cs.length)) === 1 && !!(await p.$(`.zap-conv[data-zc="${DA_AMANDA}"]`)));
  conf("F594: gestor tem a fila Com a IA", (await p.textContent(".zl-cab")).includes("Com a IA"));
  await p.evaluate(() => abrirPainelZap());
  await p.waitForSelector(".zg");
  const painel = await p.textContent(".zg");
  conf("gestor: o painel mostra totais, setor e atendente com 1ª resposta", painel.includes("Encerrados hoje") && painel.includes("Atendimento") && painel.includes("4,5 min"));
  await p.click('.zg-tab [data-zga]');
  conf("gestor: clicar no número do atendente filtra a lista por ele", (await p.$$eval(".zap-conv", cs => cs.length)) === 1);
  await p.evaluate(id => { zapChips.atendente = ""; zapChips.naoLidas = false; abrirConversa(id); }, DA_AMANDA);
  await p.waitForSelector(".zap-topo");
  conf("gestor: na conversa da Amanda aparece Assumir (tirar de Amanda)", (await p.textContent(".zap-topo")).includes("tirar de Amanda"));
  await p.evaluate(() => transferirConversa());
  await p.fill("#zt-motivo", "é financeiro");
  conf("F493: quem já atende aparece desligado no Transferir", await p.$eval(`[data-zt="${AMANDA}"]`, b => b.disabled && b.textContent.includes("já atende")));
  await p.click(`[data-zts="${S1}"]`);
  await p.waitForTimeout(300);
  const tr = escritas.find(e => /rpc\/zap_transferir/.test(e.u));
  conf("transferir chama zap_transferir com setor e motivo", tr && tr.b.p_setor === S1 && tr.b.p_motivo === "é financeiro" && tr.b.p_para === null);

  // ── como ATENDENTE (ver como colaborador) ────────────────────────────
  await p.evaluate(() => { localStorage.setItem("crm_ver_como", "colab"); zapFiltro = "todas"; zapAberta = null; irPara("whatsapp"); });
  await p.waitForSelector(".zl-filas");
  const cab = await p.textContent(".zl-cab");
  conf("atendente: Novas, Minhas e Pendentes, sem Todas e Painel (F346, F362)", cab.includes("Novas") && cab.includes("Pendentes") && !(await p.$('.zl-filas [data-zf="todas"]')) && !cab.includes("Painel da equipe"));
  // F365 · nas Pendentes do colaborador, todas as sem atendente, lidas ou não
  await p.evaluate(() => { zapFiltro = "sem"; irPara("whatsapp"); });
  await p.waitForSelector(".zl-filas");
  const pend = await p.textContent("#app");
  conf("atendente: Pendentes mostra também a conversa já lida (F365)", pend.includes("Cliente que escreveu") && pend.includes("Cliente na fila"));
  // F594 · a conversa com a IA fica fora das Pendentes e na fila Com a IA; a que agendou volta
  conf("F594: Pendentes sem a conversa com a IA e com a que já agendou", !pend.includes("Cliente com a IA") && pend.includes("Cliente que agendou"));
  await p.evaluate(() => { zapFiltro = "ia"; irPara("whatsapp"); });
  await p.waitForSelector(".zl-filas");
  const fia = await p.textContent(".zl-lista");
  conf("F594: a fila Com a IA mostra só a conversa que a IA conduz", fia.includes("Cliente com a IA") && !fia.includes("Cliente que agendou") && !fia.includes("Cliente na fila"));
  conf("F594: lead conta como IA, agendado não", await p.evaluate(() => comIaZap({ status: "aberta", atendente_id: null, plantao: { modo: "lead" } })
    && !comIaZap({ status: "aberta", atendente_id: null, plantao: { modo: "conversa", agendado_em: "x" } })));
  await p.evaluate(id => abrirConversa(id), COM_IA);
  await p.waitForSelector(".zap-topo");
  let txtConf = "";
  p.once("dialog", d => { txtConf = d.message(); d.dismiss(); });
  const nAntes = escritas.filter(e => /rpc\/zap_assumir/.test(e.u)).length;
  await p.evaluate(() => assumirConversa());
  await p.waitForTimeout(400);
  conf("F594: Assumir a conversa com a IA pede confirmação", txtConf.includes("A IA continua a responder até você escrever ao cliente"));
  conf("F594: recusado, não assume", escritas.filter(e => /rpc\/zap_assumir/.test(e.u)).length === nAntes);
  // a conversa da Amanda só aparece porque ele foi mencionado nela
  await p.evaluate(id => abrirConversa(id), DA_AMANDA);
  await p.waitForSelector(".zap-topo");
  const topo = await p.textContent(".zap-topo");
  conf("atendente: na conversa de outra pessoa não há Transferir nem Encerrar", !topo.includes("Transferir") && !topo.includes("Encerrar"));
  // F265 · atendimento compartilhado: quem não atende também responde, e a nota interna continua à mão
  // F1016 (03.12.2026): na conversa de outra pessoa o colaborador responde sem pedir a transferência
  conf("atendente: na conversa de outra pessoa o campo fica livre, sem aviso de transferência", !(await p.textContent(".zap-escrever")).includes("peça a transferência") && await p.isVisible("#zap-txt"));
  await p.evaluate(() => { document.getElementById("zap-txt").value = "oi"; enviarZap(); });
  await p.waitForTimeout(300);
  conf("e a resposta sai ao cliente", escritas.some(e => /zap_mensagens/.test(e.u) && e.b && e.b.direcao === "saida"));
  await p.evaluate(id => abrirConversa(id), PENDENTE);
  await p.waitForSelector(".ze-assumir-aviso");
  conf("na conversa sem atendente, o Assumir fica no lugar do campo", (await p.textContent(".ze-assumir-aviso")).includes("assuma a conversa") && !(await p.isVisible("#zap-txt")));
  await p.evaluate(() => alternarNota());
  conf("e a nota interna continua livre", await p.isVisible("#zap-txt"));
  await p.evaluate(() => alternarNota());
  await p.evaluate(id => abrirConversa(id), DA_AMANDA);
  await p.waitForSelector(".zap-topo");
  await p.evaluate(() => { if(!zapNota) alternarNota(); });
  await p.fill("#zap-txt", "@Amanda o cliente pediu retorno");
  await p.click("#zap-enviar");
  await p.waitForTimeout(400);
  const nota = escritas.find(e => /zap_mensagens/.test(e.u) && e.b && e.b.direcao === "interna");
  const menc = escritas.find(e => /\/mencoes/.test(e.u) && e.m === "POST");
  conf("a @menção na nota grava a nota e avisa a Amanda com o link da conversa", nota && menc && menc.b.para_id === AMANDA && menc.b.conversa_id === DA_AMANDA);
  // F357 · a nota sem @ também é menção: vai a quem atende a conversa
  await p.evaluate(() => abrirConversa(zapAberta));
  await p.waitForSelector("#zap-txt");
  await p.evaluate(() => { if(!zapNota) alternarNota(); });
  const antes = escritas.filter(e => /\/mencoes/.test(e.u) && e.m === "POST").length;
  await p.fill("#zap-txt", "cliente pediu retorno amanhã");
  await p.click("#zap-enviar");
  await p.waitForTimeout(400);
  const ms = escritas.filter(e => /\/mencoes/.test(e.u) && e.m === "POST");
  conf("a nota sem @ avisa quem atende a conversa (F357)", ms.length > antes && ms.slice(antes).some(e => e.b.para_id === AMANDA && e.b.conversa_id === DA_AMANDA));
  // F369 · quem não atende pede a transferência: menção a quem atende (e aos gestores) e nota interna
  await p.evaluate(id => abrirConversa(id), DA_AMANDA);
  await p.waitForSelector(".zap-topo");
  await p.click('.zt-acoes>.zt-btn.zt-trans[onclick*="pedirTransferencia"]');   // F471 · o Pedir fica à vista no computador
  await p.fill("#zpp-motivo", "cliente meu");
  await p.click("#zpp-ok");
  await p.waitForTimeout(400);
  const ped = escritas.filter(e => /\/mencoes/.test(e.u) && e.m === "POST" && Array.isArray(e.b)).pop();
  const notaPed = escritas.filter(e => /zap_mensagens/.test(e.u) && e.b && e.b.direcao === "interna").pop();
  conf("Pedir transferência avisa a Amanda com o link da conversa e deixa a nota (F369)", ped && ped.b.some(x => x.para_id === AMANDA && x.conversa_id === DA_AMANDA && x.texto.includes("cliente meu"))
    && notaPed && notaPed.b.texto.includes("pediu a transferência"));
  // F368 · o atendente marcado como gestor do WhatsApp vê todas e transfere a conversa de outra pessoa, sem ser administrador
  await p.evaluate(() => { eu.gestor_zap = true; zapFiltro = "todas"; zapAberta = null; irPara("whatsapp"); });
  await p.waitForSelector(".zl-filas");
  conf("gestor do WhatsApp: tem Equipe com a conversa da Amanda (F368, F1256)", !!(await p.$('.zl-filas [data-zf="todas"]')) && !!(await p.$(`.zap-conv[data-zc="${DA_AMANDA}"]`)));
  await p.evaluate(id => abrirConversa(id), DA_AMANDA);
  await p.waitForSelector(".zap-topo");
  conf("gestor do WhatsApp: na conversa da Amanda há Transferir (F368)", (await p.textContent(".zap-topo")).includes("Transferir"));
  await p.evaluate(() => { eu.gestor_zap = false; });
  // F370 · novo contato: número de cliente abre a ficha; número novo oferece Conversar e Cliente
  await p.evaluate(() => { irPara("whatsapp"); });
  await p.waitForSelector(".zl-cab");
  await p.click('.zl-cab button[aria-label="Novo contato"]');
  await p.fill("#znc-tel", "(16) 99999-0001");
  await p.click("#znc-ok");
  await p.waitForTimeout(500);
  conf("novo contato: número de cliente chama zap_abrir e abre a ficha (F370)", escritas.some(e => /rpc\/zap_abrir/.test(e.u) && e.b.p_telefone === "5516999990001")
    && await p.evaluate(() => !!clienteAberto));
  await p.evaluate(() => { fecharFicha(false); irPara("whatsapp"); });
  await p.waitForSelector(".zl-cab");
  await p.click('.zl-cab button[aria-label="Novo contato"]');
  await p.fill("#znc-tel", "(17) 98888-7777");
  await p.click("#znc-ok");
  await p.waitForSelector("#znc-cli");
  conf("novo contato: número desconhecido oferece Conversar e Cliente (F370)", (await p.textContent("#znc-res")).includes("não está em nenhuma ficha"));
  await p.click("#znc-cli");
  await p.waitForSelector("#ncl-tel");
  conf("novo contato: Cliente abre o Novo Cliente com o telefone (F370)", (await p.inputValue("#ncl-tel")) === "(17) 98888-7777");
  await p.evaluate(() => { localStorage.removeItem("crm_ver_como"); irPara("mencoes"); });
  await p.waitForTimeout(300);
  conf("Menções: o aviso de conversa tem o botão abrir conversa", (await p.textContent("#conteudo-meio")).includes("abrir conversa"));
  // F493 · com quem está e se quem atende já abriu depois da última mensagem do cliente
  const vz = await p.evaluate(() => { const o = [...D.colPorId.values()].find(c => c.id !== eu.id);
    const c = { atendente_id: o.id, ultima_entrada_em: "2026-11-09T21:00:00Z", ultima_resposta_em: "2026-11-09T20:00:00Z" };
    const r1 = vistoZap(c), r2 = vistoZap({ ...c, atendente_viu_em: "2026-11-09T21:05:00Z" }),
          r3 = vistoZap({ ...c, ultima_resposta_em: "2026-11-09T21:10:00Z" });
    return [r1.viu === false, r2.viu === true, r3.resp === true, /não viu/.test(cartaoConversa({ ...c, id: "x", status: "aberta" }))]; });
  conf("F493: não viu, viu, respondida e o cartão diz com quem está", vz.every(Boolean));

  for (const [n, v] of ok) console.log(`${v ? "PASSOU" : "FALHOU"}  ${n}`);
  console.log(`erros de console: ${erros.length ? erros.join(" | ") : "nenhum"}`);
  const falhas = ok.filter(([, v]) => !v).length + erros.length;
  console.log(`${ok.length - ok.filter(([, v]) => !v).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error("FALHA", e); process.exit(1); });
