// F1439 · a criança é a cliente; o representante legal entra na etapa 1 do Novo Cliente (pedido do Paulo, 24.12.2026)
const { chromium } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const SUPA = "https://ficticio.supabase.co";

// os três advogados do escritório: quem cadastra (Paulo) não se avisa,
// Amanda e Marcos recebem a menção da triagem
const AMANDA = "22222222-2222-2222-2222-222222222222";
const MARCOS = "33333333-3333-3333-3333-333333333333";
FIX.colaboradores = [...FIX.colaboradores,
  { id: AMANDA, auth_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", nome: "Amanda Fictícia",
    inicial: "A", cor: "#b10e1e", papel: "colaborador", ativo: true, atende_zap: true,
    cargo: "advogado", setor: null },
  { id: MARCOS, auth_id: "cccccccc-cccc-cccc-cccc-cccccccccccc", nome: "Marcos Fictício",
    inicial: "M", cor: "#00666b", papel: "colaborador", ativo: true, atende_zap: false,
    cargo: "advogado", setor: null }];

(async () => {
  const s = http.createServer((q, r) => {
    const a = path.join(__dirname, q.url === "/" ? "app.html" : q.url.split("?")[0]);
    if (!fs.existsSync(a)) { r.writeHead(404); return r.end("no"); }
    r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a));
  }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(([u, ss]) => {
    localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) }));
    localStorage.setItem("crm_sessao", JSON.stringify(ss));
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
      // criarCliente consome o cliente criado — o eco 201 é obrigatório
      if (m === "POST" && t === "clientes")
        return rota.fulfill({ status: 201, contentType: "application/json",
          body: JSON.stringify([{ id: "c0000000-0000-0000-0000-00000000novo", ...corpo }]) });
      if (m === "POST" && t === "lembretes")
        return rota.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify([{ id: "l" + escritos.length, ...corpo }]) });
      return rota.fulfill({ status: 204, body: "" });
    }
    let corpo = FIX[t] || [];
    const f = u.match(/cpf=eq\.(\d+)/);
    if (f) corpo = corpo.filter(x => x.cpf === f[1]);
    const fi = u.match(/[?&]id=eq\.([0-9a-z-]+)/);
    if (fi) corpo = corpo.filter(x => x.id === fi[1]);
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

  const abrirTela = async () => {
    await p.evaluate(() => { _ncl = {etapa:1, id:null}; visao = "novocliente"; render(); });
    await p.waitForSelector("#ncl-cpf");
    await p.evaluate(() => { window.open = () => null; });
  };
  let nCpf = 200000000;
  const cpfNovo = () => { const b = String(++nCpf).padStart(9, "0").split("").map(Number);
    for (const n of [9, 10]) { let s = 0; for (let i = 0; i < n; i++) s += b[i] * (n + 1 - i); b.push((s * 10) % 11 % 10); } return b.join(""); };
  // a irmã já cadastrada, com a mãe como representante
  const repCpf = cpfNovo();
  await p.evaluate(rc => { const c = {id:"c0000000-0000-0000-0000-0000000irma1", nome:"Irmã Ficticia", cpf:"00000000191",
    campos:{representante:{nome:"Mãe Ficticia", cpf:rc, qualidade:"mãe"}}}; D.clientes.push(c); D.cliPorId.set(c.id, c); }, repCpf);

  await abrirTela();
  conf("F1439 · a etapa 1 tem a data de nascimento e o botão do representante, com o bloco fechado",
    await p.evaluate(() => !!document.getElementById("ncl-dn1") && document.getElementById("ncl-rep").hidden
      && !document.getElementById("ncl-rep-bt").hidden));
  await p.fill("#ncl-dn1", "2020-05-13");
  conf("F1439 · menor de 16 anos abre o representante sozinho e diz que é representado",
    await p.evaluate(() => !document.getElementById("ncl-rep").hidden && /representado/.test(document.getElementById("ncl-idade1").textContent)
      && /menor de 16/.test(document.getElementById("ncl-rep-tipo").textContent)));
  await p.fill("#ncl-rep-cpf", repCpf);
  conf("F1439 · o CPF da mãe que já representa a irmã traz nome e qualidade",
    await p.evaluate(() => document.getElementById("ncl-rep-nome").value === "Mãe Ficticia" && document.getElementById("ncl-rep-qual").value === "mãe"
      && /Irmã Ficticia/.test(document.getElementById("ncl-rep-recado").textContent)));
  await p.fill("#ncl-rep-nome", "");
  escritos.length = 0;
  await p.fill("#ncl-cpf", cpfNovo());
  await p.evaluate(() => nclEtapa1()); await p.waitForTimeout(300);
  conf("F1439 · representante sem nome não deixa gravar a ficha", !escritos.some(x => x.m === "POST"));
  await p.fill("#ncl-rep-nome", "Mãe Ficticia");
  await p.fill("#ncl-tel", "(16) 99999-0000");
  await p.evaluate(() => nclEtapa1()); await p.waitForSelector("#ncl-caso");
  const pat = escritos.find(x => x.m === "PATCH" && x.t === "clientes" && x.corpo.campos && x.corpo.campos.representante);
  conf("F1439 · a ficha grava o representante, a data de nascimento e o telefone como da mãe",
    pat && pat.corpo.campos.representante.nome === "Mãe Ficticia" && pat.corpo.campos.representante.cpf === repCpf
      && pat.corpo.dn === "13052020" && pat.corpo.telefones[0].de === "mãe");
  const lbs = escritos.filter(x => x.m === "POST" && x.t === "lembretes");
  conf(`F1446 · grava os lembretes dos 16, 18 e 21 anos na data do aniversário (${lbs.map(x => x.corpo.proximo_em).join(", ")})`,
    lbs.length === 3 && lbs.map(x => x.corpo.proximo_em).join() === "2036-05-13,2038-05-13,2041-05-13"
      && lbs.every(x => x.corpo.detalhes.origem === "representante") && /assistido/.test(lbs[0].corpo.titulo) && /curatela/.test(lbs[1].corpo.titulo));
  escritos.length = 0;
  const cor = await p.evaluate(async () => { const c = D.cliPorId.get(_ncl.id), dn = c.dn;
    c.dn = "14052020"; await lembretesDaIdade(c); const r = D.lembretes.filter(l => l.cliente_id === c.id).map(l => l.proximo_em).join();
    c.dn = dn; await lembretesDaIdade(c);
    await lembretesDaIdade({id:"cur", nome:"Cliente Teste", dn, campos:{representante:{nome:"Curador Ficticio", cpf:"", qualidade:"curador"}}});
    return r; });
  conf("F1446 · nascimento corrigido leva os lembretes à data nova, sem repetir; curador não gera", cor === "2036-05-14,2038-05-14,2041-05-14"
    && escritos.length === 6 && escritos.every(x => x.m === "PATCH" && x.t === "lembretes"));
  conf("F1439 · a etapa 2 já traz a data de nascimento da etapa 1",
    await p.evaluate(() => { const c = D.cliPorId.get(_ncl.id); return c && c.dn === "13052020"; }));
  // 16 a 18 anos: assistido, na qualificação e na ficha
  const fr = await p.evaluate(() => { const y = new Date().getFullYear() - 17;
    const c = {id:"x", dn:"0101"+y, sexo:"F", campos:{representante:{nome:"Mãe Ficticia", cpf:"", qualidade:"mãe"}}};
    const d = {id:"y", dn:"0101"+(y+10), sexo:"M", campos:c.campos};
    return [fraseRepresentante(c), fraseRepresentante(d)].join("|"); });
  conf(`F1439 · dos 16 aos 18 a peça diz assistida, antes dos 16 representado (${fr})`,
    /neste ato assistida por Mãe Ficticia/.test(fr) && /neste ato representado por Mãe Ficticia/.test(fr));
  // F1447 · quem assina: o representante pelo menor de 16 e pelo curatelado; os dois, dos 16 aos 18; sem representante, nada muda
  const as = await p.evaluate(() => {
    const y = new Date().getFullYear(), rep = (nome, qualidade) => ({representante:{nome, cpf:"", qualidade}});
    const quem = { crianca:{id:"a", nome:"Cliente Teste", dn:"0101"+(y-7), sexo:"M", campos:rep("Mãe Ficticia","mãe")},
      assistido:{id:"b", nome:"Cliente Teste", dn:"0101"+(y-17), sexo:"M", campos:rep("Mãe Ficticia","mãe")},
      curatelado:{id:"c", nome:"Cliente Teste", dn:"01011980", sexo:"F", campos:rep("Curador Ficticio","curador")},
      semDn:{id:"d", nome:"Cliente Teste", sexo:"M", campos:rep("Mãe Ficticia","mãe")},
      adulto:{id:"e", nome:"Cliente Teste", dn:"01011980", sexo:"M", campos:{}} };
    const docs = Object.keys(DOCS_ESCRITORIO), r = {}, folhas = c => docs.map(d => folhaDoc(corpoDoDoc(d, c, ""), c)).join("");
    for(const [k, c] of Object.entries(quem)) r[k] = Object.fromEntries(docs.map(d => [d, corpoDoDoc(d, c, "").corpo]));
    r.imp = htmlImpressao("Prova", folhas(quem.assistido) + folhas(quem.crianca) + folhas(quem.adulto));
    return r; });
  if (process.env.FOLHAS) require("fs").writeFileSync(process.env.FOLHAS, as.imp);
  const doCliente = ["proc_judicial","proc_adm","pobreza","beneficiario","termo","contrato","b31_proc","b31_contrato"], linhas = t => (t.match(/^_{10,}$/gm) || []).length;
  const todos = (k, f) => doCliente.filter(d => !f(as[k][d], as.adulto[d]));
  const falta = { crianca: todos("crianca", (t, a) => /CLIENTE TESTE(\nContratante)?\nrepresentado por MÃE FICTICIA, mãe/.test(t) && linhas(t) === linhas(a)),
    assistido: todos("assistido", (t, a) => /CLIENTE TESTE(\nContratante)?\n\n_{10,}\nMÃE FICTICIA\nAssistente, mãe/.test(t) && linhas(t) === linhas(a) + 1),
    curatelado: todos("curatelado", t => /representada por CURADOR FICTICIO, curador/.test(t)), semDn: todos("semDn", t => /representado por MÃE FICTICIA/.test(t)),
    adulto: todos("adulto", t => !/representado por MÃE|Assistente|FICTICI/.test(t)) };
  conf(`F1447 · os oito documentos do cliente saem com a assinatura certa (${JSON.stringify(falta)})`, Object.values(falta).every(x => !x.length));
  conf("F1447 · a declaração de não recebimento traz o representante no texto; endereço e ata seguem com as assinaturas de antes",
    /neste ato representado por Mãe Ficticia, na qualidade de mãe, declaro/.test(as.crianca.beneficiario) && /CPF nº [^,]*, declaro, sob/.test(as.adulto.beneficiario)
    && ["endereco","ata"].every(d => linhas(as.assistido[d]) === linhas(as.adulto[d]) && !/Assistente/.test(as.assistido[d])));
  await abrirTela();
  await p.fill("#ncl-dn1", "1980-01-01");
  conf("F1439 · adulto não abre o bloco sozinho; o botão abre para o curador",
    await p.evaluate(() => { const fechado = document.getElementById("ncl-rep").hidden; nclRepAbrir(false);
      return fechado && !document.getElementById("ncl-rep").hidden && !document.getElementById("ncl-rep-bt") && /curador/.test(document.getElementById("ncl-rep-tipo").textContent); }));
  // F1450 · prova da representação e clientes com o mesmo representante, na Identificação
  const F = await p.evaluate(async rc => {
    const mk = (id, nome, r) => { const c = {id, nome, cpf:"", dn:"0101"+(new Date().getFullYear()-10), campos:{outro:1, representante:r}}; D.clientes.push(c); D.cliPorId.set(id, c); return c; };
    const mae = {nome:"Mãe Ficticia", cpf:rc, qualidade:"mãe"};
    const a = mk("f1450-a", "Cliente Teste", {...mae}); mk("f1450-b", "Outro Homonimo", {...mae, cpf:""});
    mk("f1450-c", "Terceiro Procurado", {...mae, qualidade:"procuradora"});
    const cx = document.createElement("div"); document.body.append(cx);
    const antes = (cx.innerHTML = cadLinhaRepresentante(a), cx.innerText);
    const abrir0 = abrirFicha; const abertas = []; abrirFicha = id => abertas.push(id);
    [...cx.querySelectorAll("#campo-irmaos button")].find(b => /Irmã/.test(b.textContent)).click();
    cx.querySelector("#campo-representante .cad-mini").click();
    const foco = document.activeElement.id; document.getElementById("rep-prova").value = "certidão de nascimento";
    await guardarRepresentante(a.id);
    cx.innerHTML = cadLinhaRepresentante(a); const depois = cx.innerText, campos = a.campos;
    editarRepresentante(a.id); const volta = document.getElementById("rep-prova").value;
    const proc = mesmoRepresentante(D.cliPorId.get("f1450-c")).length, semCpf = mesmoRepresentante(D.cliPorId.get("f1450-b")).length;
    cx.remove(); abrirFicha = abrir0;
    return {antes, depois, foco, abertas, campos, volta, proc, semCpf};
  }, repCpf);
  conf("F1450 · a ficha lista quem tem o mesmo representante pelo CPF e abre a ficha dele; o nome igual e o procurador não bastam (" + F.antes.replace(/\s+/g, " ") + ")",
    /Mesmo representante:[\s\S]*Irmã Ficticia/.test(F.antes) && !/Homonimo|Procurado/.test(F.antes) && F.abertas[0] === "c0000000-0000-0000-0000-0000000irma1" && !F.proc && !F.semCpf);
  conf("F1450 · a prova da representação se informa pelo botão, grava sem perder os outros campos e aparece na linha",
    /prova/.test(F.antes) && F.foco === "rep-prova" && F.campos.representante.prova === "certidão de nascimento" && F.campos.outro === 1
    && F.campos.representante.qualidade === "mãe" && /prova: certidão de nascimento/.test(F.depois) && F.volta === "certidão de nascimento");
  const tela = await p.$(".caso"); if (tela) await tela.screenshot({ path: path.join(__dirname, "f1439.png") });

  console.log("=== F1439 · representante legal na etapa 1 do Novo Cliente ===");
  ok.forEach(([n, v]) => console.log((v ? "PASSOU  " : "FALHOU  ") + n));
  console.log("erros de console:", erros.length ? erros : "nenhum");
  const ruins = ok.filter(x => !x[1]).length + erros.length;
  console.log(`${ok.length - ok.filter(x => !x[1]).length}/${ok.length} passaram`);
  await nav.close(); s.close();
  process.exit(ruins ? 1 : 0);
})().catch(e => { console.error("FALHOU:", e.message); process.exit(1); });
