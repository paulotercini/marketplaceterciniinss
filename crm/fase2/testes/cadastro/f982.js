// F982 · propostas 6 a 12 da análise dos vídeos de 01.12.2026: novidades pelo nome do documento, contagem pela regra do
// To Do, organização com uma anotação por caso, busca com letra trocada, peças sem duplicata, espécie e nascimento pelo
// que o CRM sabe, e a conversa do WhatsApp presa à última mensagem enquanto as fotos carregam
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO, CLI_CHEIO, CASO1 } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";

const escritas = [];
(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
  }, [SUPA, SESSAO]);
  await ctx.route(SUPA + "/**", rota => {
    const u = rota.request().url(), m = rota.request().method();
    if (/\/auth\/v1\//.test(u)) return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SESSAO) });
    const t = (u.match(/\/rest\/v1\/([a-z_]+)/) || [])[1];
    if (m !== "GET") { escritas.push(m + " " + t); return rota.fulfill({ status: 200, contentType: "application/json", body: m === "POST" ? JSON.stringify([{ id: "and-f982", texto: "x" }]) : "[]" }); }
    let corpo = FIX[t] || [];
    const f = u.match(/cliente_id=eq\.([0-9a-f-]+)/);
    if (f) corpo = corpo.filter(x => x.cliente_id === f[1]);
    return rota.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(corpo) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p = await ctx.newPage();
  const erros = [];
  p.on("pageerror", e => erros.push("pageerror: " + e.message));
  p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED/.test(m.text())) erros.push("console: " + m.text()); });
  const ok = []; const conf = (n, v) => ok.push([n, !!v]);
  await p.goto(`http://127.0.0.1:${s.address().port}/app.html`);
  await p.waitForSelector("#app.logado");
  await p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0);


  const r = await p.evaluate(async (caso) => {
    const out = {}, k = D.casoPorId.get(caso), c = D.cliPorId.get(k.cliente_id);
    // 9 · busca tolerante
    out.perto = [termoPerto("silvq","silva"), termoPerto("sivla","silva"), termoPerto("aparecdia","aparecida"), termoPerto("jose","joao"), termoPerto("ana","anb")];
    const nome = c.nome.split(" ")[0], t = nome.slice(0,1) + nome.slice(2,3) + nome.slice(1,2) + nome.slice(3);   // duas letras trocadas de lugar
    out.achouTrocado = pesquisar(t).some(x=>x.id===c.id);
    out.exataPrimeiro = pesquisar(nome).some(x=>x.id===c.id);
    // 6 · nome do documento e cabeçalho
    out.docs = docsNoTexto([{nome:"Laudo de esclarecimentos"}, {nome:"AcÃ³rdÃ£o"}]);
    _docsNovos = [{id:"d1", nome:"Laudo", caso_id:caso, cliente_id:c.id, origem:"pje", andamento_id:"a-x", criado_em:new Date().toISOString()}];
    out.daNov = docsDaNovidade({id:"a-x", texto:"PJe: Expedição de Outros documentos."});
    out.jaTem = docsDaNovidade({id:"a-x", texto:"PJe: x · 📎 Laudo"});
    D.novid = []; visao = "novidades"; render();
    out.cab = document.getElementById("conteudo-meio").textContent;
    // 10 · peças sem duplicata
    const pec = pecasSemDuplicata([
      {nome:"AcÃ³rdÃ£o", origem:"crps", data:"2026-11-26", texto:null},
      {nome:"Acórdão", origem:"crps", data:"2026-11-26", texto:null},
      {nome:"Petição", origem:"pje", data:"2026-11-20", texto:"x".repeat(300)},
      {nome:"Petição (cópia)", origem:"pje", data:"2026-11-21", texto:"x".repeat(300)},
      {nome:"Documentos Diversos", origem:"pje", data:"2026-11-20", texto:null},
      {nome:"Documentos Diversos", origem:"pje", data:"2026-11-20", texto:null}]);
    out.pecas = pec.map(d=>d.nome);
    // 11 · espécie pelas novidades e pelo código do INSS
    const antes = D._andsFicha;
    D._andsFicha = [{caso_id:caso, origem:"pat", texto:"Requerimento de benefício espécie 94"}, {caso_id:caso, origem:"app", texto:"negou o B36"}];
    out.esp1 = especieDasNovidades(k);
    D._andsFicha.push({caso_id:caso, origem:"pje", texto:"B31 cessado"});
    out.esp2 = especieDasNovidades(k);
    D._andsFicha = antes;
    out.cod = [especiePorCodigo("AUXILIO_ACIDENTE_ACIDENTARIO"), especiePorCodigo("PENSAO_POR_MORTE_PREVIDENCIARIA"), especiePorCodigo("AUXILIO_ACIDENTE_PREVIDENCIARIO"), especiePorCodigo("X")];
    // 11 · nascimento do CNIS
    const dn0 = c.dn, dos0 = c.dossie;
    c.dn = "01021980"; c.dossie = {meuinss:{cadastro:{dn:"1981-02-01"}}};
    out.dnDiverge = avisoDnCnis(c);
    c.dossie = {meuinss:{cadastro:{dn:"1980-02-01"}}};
    out.dnIgual = avisoDnCnis(c);
    c.dn = dn0; c.dossie = dos0;
    // 7 · contagem pela regra do To Do
    const ks = D.casos.filter(x=>x.fase==="inss" && x.fase!=="encerrado");
    const sal = ks.map(x=>[x, x.todo_task_id, x.origem_lista, x.mover_para]);
    ks.forEach((x,i)=>{ x.todo_task_id = i ? null : "t1"; x.origem_lista = "🌻 INSS"; x.mover_para = null; });
    out.cont = contagemDaLista("inss"); out.nInss = ks.length;
    sal.forEach(([x,a,b,m])=>{ x.todo_task_id = a; x.origem_lista = b; x.mover_para = m; });
    // 8 · uma anotação por caso de destino
    const notas = [];
    const api0 = api; window.api = async (u, o) => { if(/andamentos/.test(u) && o && o.method==="POST") notas.push(...JSON.parse(o.body)); return []; };
    const outro = {...k, id:"caso-tmp-f982", fase:"inss", titulo:"Outro caso"}; D.casoPorId.set(outro.id, outro);
    await notaDaOrganizacao([{acao:"mover", tipo:"prot", d:"123456789", de:outro.id, para:caso}, {acao:"mover", tipo:"nb", d:"1234567890", de:outro.id, para:caso}, {acao:"nb", para:caso}]);
    window.api = api0; D.casoPorId.delete(outro.id);
    out.notas = notas.map(n=>n.caso_id===caso ? "destino" : "origem"); out.notaTxt = (notas[0]||{}).texto || "";
    return out;
  }, CASO1);
  conf("9 · termo com uma letra trocada casa; palavra diferente não", JSON.stringify(r.perto) === JSON.stringify([true,true,true,false,false]));
  conf("9 · nome com letras trocadas acha o cliente", r.achouTrocado && r.exataPrimeiro);
  conf("6 · o documento entra no texto, com o acento consertado", r.docs === " · 📎 Laudo de esclarecimentos · Acórdão");
  conf("6 · novidade antiga acha o nome pelo documento ligado; a que já tem não repete", r.daNov === " · 📎 Laudo" && r.jaTem === "");
  conf("6 · com documentos novos o cabeçalho não diz caixa vazia", /Nenhum andamento novo/.test(r.cab) && !/Caixa vazia/.test(r.cab));
  conf("10 · cópia de nome quebrado e de mesmo texto some; nomes iguais sem texto ficam", JSON.stringify(r.pecas) === JSON.stringify(["Acórdão","Petição","Documentos Diversos","Documentos Diversos"]));
  conf("11 · espécie pelas novidades oficiais, e nada quando elas divergem", r.esp1 === "B94" && r.esp2 === "");
  conf("11 · código do INSS: acidentário B94 e pensão B21", JSON.stringify(r.cod) === JSON.stringify(["B94","B21","B36",null]));
  conf("11 · nascimento do CNIS diferente aparece com Usar; igual não", /CNIS: 01\.02\.1981/.test(r.dnDiverge) && /usarDnCnis/.test(r.dnDiverge) && r.dnIgual === "");
  conf("7 · contador da fase conta o que está no To Do e explica o resto", r.cont.n === 1 && (r.nInss < 2 || /sem tarefa no To Do/.test(r.cont.tit)));
  conf("8 · organização: uma anotação no destino e uma na origem aberta", JSON.stringify(r.notas.sort()) === JSON.stringify(["destino","origem"]) && /Protocolo INSS .* NB/.test(r.notaTxt));

  // 12 · a conversa fica na última mensagem enquanto o conteúdo cresce, até a pessoa rolar
  const r12 = await p.evaluate(async () => {
    const cx = document.createElement("div"); cx.style.cssText = "height:100px;overflow:auto"; document.body.appendChild(cx);
    cx.innerHTML = "<div style='height:300px'></div>"; cx.scrollTop = cx.scrollHeight; colarNoFimZap(cx);
    cx.insertAdjacentHTML("afterbegin", "<div style='height:500px'></div>"); await new Promise(r=>setTimeout(r, 50));
    const preso = cx.scrollHeight - cx.scrollTop - cx.clientHeight < 2;
    cx.dispatchEvent(new WheelEvent("wheel")); cx.scrollTop = 0;
    cx.insertAdjacentHTML("afterbegin", "<div style='height:500px'></div>"); await new Promise(r=>setTimeout(r, 50));
    const solto = cx.scrollTop === 0; cx.remove(); return {preso, solto};
  });
  conf("12 · foto que carrega depois não tira a conversa da última mensagem", r12.preso);
  conf("12 · quem rolou para cima não é puxado para o fim", r12.solto);

  conf("sem erro de página", !erros.length);
  for (const [n, v] of ok) console.log(`${v ? "ok  " : "FALHOU"}  ${n}`);
  if (erros.length) console.log(erros.join("\n"));
  const falhas = ok.filter(([, v]) => !v).length + erros.length;
  console.log(`${ok.length - ok.filter(([, v]) => !v).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error("FALHA", e); process.exit(1); });
