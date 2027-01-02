// ════════════════════════════════════════════════════════════════════════
// F1386 · ANOTAÇÃO, COMPONENTE ÚNICO (aprovado pelo Paulo em 21.12.2026, https://claude.ai/artifact/Wb8PQDif3oaPqGGZW3vmTJ)
// Toda tela com anotação usa ESTE desenho: Escritório do caso, pré-caso, painel lateral, tarefa pessoal, painel da tarefa, Unidade
// (Orientação, Futura) e, desde a F1389, Primeiro atendimento, Análise de Direito, Anotações do Cadastro, anotações rápidas, janela
// das Aposentadorias futuras e pré-caso encerrado. Mudança aqui vale para todas; não criar variação por tela.
// O dia é um bloco com a data uma vez; cada fala começa pelo avatar de quem escreveu, no lugar do "(A):" do To Do; a resposta do
// mesmo dia fica recuada sob a anotação; a tarefa aberta fica no dia em que foi escrita, com a cor do prazo (F1387: ordem
// decrescente de data; quem reúne as tarefas por prazo é o cartão Prazos e tarefas).
// A tela dá as linhas (andamentos) e o componente devolve a lista; o cabeçalho e o campo de escrever são de cada tela.
// ════════════════════════════════════════════════════════════════════════
const AN_DIAS = 3, AN_RESPS = 3, AN_CINZA = "#6B7070";
const _AN = new Map();      // chave da lista -> {linhas:()=>[andamento], o}
const _anLim = new Map();   // chave -> dias à vista (o "Ver mais" soma 10)
const _anRas = new Map();   // campo Responder aberto -> texto; sobrevive ao redesenho da tela
const _anReag = new Set();  // tarefas com o Reagendar aberto; sobrevive ao redesenho
const _anRq = new Map();   // F1521 · quem passa a fazer a tarefa, escolhido no Responder; sobrevive ao redesenho
const _anQuem = new Set();  // tarefas com a troca de atribuição aberta; sobrevive ao redesenho
const _anRows = new Map();  // id -> andamento à vista, para editar e apagar fora da ficha
const _anAlvo = new Map();  // campo -> {id, caso}: "Responder" do ⋯ aponta o campo do bloco para uma das anotações do dia
let _anFoco = null;

// ── quem ────────────────────────────────────────────────────────────────
// letra escura no avatar de cor clara: o amarelo com letra branca não passa no contraste
function anLum(hex){
  const m = /^#?([0-9a-f]{6})$/i.exec(hex||""); if(!m) return 0;
  const [r, g, b] = [0,2,4].map(i=>{ const v = parseInt(m[1].slice(i, i+2), 16)/255; return v<=.03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); });
  return .2126*r + .7152*g + .0722*b;
}
// o autor é o id do colaborador, "ini:ME" (inicial de quem saiu da equipe) ou "nome:Fulano" (gaveta antiga, To Do)
function anPes(x){
  const s = String(x||""), rot = s.replace(/^(ini|nome):/, "");
  const c = D.colPorId.get(s) || (s.startsWith("ini:") ? dbColPorInicial(rot) : s.startsWith("nome:") ? (D.colaboradores||[]).find(p=>(p.nome||"").split(" ")[0]===rot) : null);
  if(c) return {id:c.id, nome:(c.nome||"").split(" ")[0], ini:c.inicial || (c.nome||"?")[0], cor:c.cor || AN_CINZA};
  return rot!==s && rot ? {nome:rot, ini:s.startsWith("ini:") ? rot : rot[0].toUpperCase(), cor:AN_CINZA} : {nome:"Equipe", ini:"?", cor:AN_CINZA};
}
const anNome = id => id===eu.id ? "você" : anPes(id).nome;
function anAv(x, cls, dica){
  const p = anPes(x), t = p.nome + (dica||"");
  return `<span class="${cls}" style="background:${esc(p.cor)};color:${anLum(p.cor)>.21 ? "#1b1f27" : "#fff"}" role="img" aria-label="${esc(t)}" title="${esc(t)}">${esc(p.ini)}</span>`;
}

// ── datas e cor do prazo ────────────────────────────────────────────────
const anD = ts => dataSP(ts) || String(ts||"").slice(0, 10);
const anDm = d => fmtBarra(d).slice(0, d.slice(0,4)===hoje().slice(0,4) ? 5 : 10);   // o ano aparece quando não é o corrente
const anFalta = d => Math.round((new Date(d+"T12:00:00") - new Date(hoje()+"T12:00:00")) / 864e5);
const anDia = d => { if(!d) return "Sem data"; const n = anFalta(d); return n===0 ? "Hoje" : n===-1 ? "Ontem" : fmtBarra(d); };
// verde: faltam mais de 2 dias; âmbar: de hoje a 2 dias; vermelho: vencida ou prazo fatal; cinza: sem data (Paulo, 21.12.2026)
function anCor(d, fatal){ if(fatal) return "venc"; if(!d) return "sem"; const n = anFalta(d); return n<0 ? "venc" : n<=2 ? "perto" : "ok"; }
function anPrazo(t){
  if(!t.prazo) return t.fatal ? "Sem prazo" : "Sem data";
  const n = anFalta(t.prazo), d = anDm(t.prazo);
  if(!t.fatal) return (n<-1 ? `Venceu em ${d}` : n===-1 ? `Venceu ontem, ${d}` : n===0 ? `Concluir em ${d}, hoje` : n===1 ? `Concluir em ${d}, amanhã` : `Concluir em ${d}`) + (t.r.repetir ? " · repete" : "");
  return (n<-1 ? `Prazo venceu em ${d}` : n===-1 ? `Prazo venceu ontem, ${d}` : n===0 ? `Prazo até hoje, ${d}` : n===1 ? `Prazo até amanhã, ${d}` : `Prazo até ${d}`) + (t.r.repetir ? " · repete" : "");
}

// ── das linhas do banco às anotações ────────────────────────────────────
// Critério do escritório: "03.12 (A): Benefício solicitado. (P): Ok." A inicial conhecida, em MAIÚSCULA, abre a fala
function anFalas(autor, em, texto){
  const t = String(texto||"").replace(/^([A-Z]{1,2}\)\s*[:;])/, "($1"), out = []; let quem = autor, i = 0;
  // a fala embutida no texto não tem hora própria: guarda apenas o dia
  const sai = fim => { const x = t.slice(i, fim).trim(); if(x) out.push({autor:quem, em:out.length ? anD(em) : em, texto:x}); };
  for(const m of t.matchAll(/(?:^|\s)\(\s*([A-Z]{1,2})\s*\)\s*[:;]\s*/g)){
    if(!dbColPorInicial(m[1]) && !DB_INICIAIS_TODO.includes(m[1])) continue;
    sai(m.index); quem = "ini:"+m[1]; i = m.index + m[0].length;
  }
  sai(t.length);
  return out.length ? out : [{autor:quem, em, texto:t.trim()}];
}
// as tarefas do caso: do cartão (_TQ, com as concluídas) ou, antes de ele carregar, da memória
function anTarefas(k){
  const q = _TQ.get(k.id), rs = q ? q.abertas.concat(q.feitas)
    : tqJuntar(D.tarefasPorCaso.get(k.id)||[]).filter(r=>r.lembrar_em || r.titulo);
  // F1393 · atribuído no To Do e sem data: não é tarefa aberta (data retirada = concluída, Paulo, 14.12.2026), mas a atribuição segue alterável
  const atr = q && (k.todo_task_id ? !k.todo_prazo || !emTransicaoTodo() : !emTransicaoTodo()) && !k.prazo && k.fase!=="encerrado" && !rs.some(r=>!r.concluida_em) ? D.atrDoCaso.get(k.id)||[] : [];
  if(atr.length) rs.push({id:`todo-${k.id}`, natureza:"todo", lembrar_em:"", quem:atr});
  // F1392 · a data e a atribuição do To Do são uma tarefa como as outras (Paulo, 21.12.2026): a anotação dela é a última da equipe (anNotas)
  return rs.map(r=>{ const fat = String(r.id).startsWith("fatal-"), todo = r.natureza==="todo";   // o prazo fatal anotado sem tarefa: quem responde é o atribuído do caso
    return {r, id:String(r.id), casoId:k.id, andId:r.andamento_id || (r.andamentos||{}).id || null, prazo:r.lembrar_em||"", fatal:fat || r.natureza==="fatal",
      feita:r.concluida_em||"", para:fat && (D.atrDoCaso.get(k.id)||[]).length ? D.atrDoCaso.get(k.id) : [...new Set(r.quem||[])].filter(Boolean), texto:todo ? "" : r.titulo||"", todo, sem:todo && !r.lembrar_em, resps:[]}; });
}
const anSeta = a => /^↳ /.test(a.texto||"");
const anRobo = (autor, texto) => (D.colPorId.get(autor)||{}).papel==="assistente_ia" || /^(✔ \[PRAZO CUMPRIDO\]|📅 |🗓 Véspera|INSS · |CNIS (do dossiê lido|inserido no CRM)|Declaração de Benefícios (do dossiê )?lida )/.test(texto);   // F1460 · a leitura do CNIS e da Declaração é registro automático
// F1621 · o comentário do Claude aparece como o de qualquer colaborador; apenas a conferência de rotina dele recolhe em linha cinza
const AN_ROTINA = /^(✎|🔎|🧭|⇄|↪|⏰|✔|Conferid[oa] |Nada novo |Resumo automático)/u;
const anComenta = (autor, texto) => (D.colPorId.get(autor)||{}).papel==="assistente_ia" && !AN_ROTINA.test(texto) && !anRobo("", texto);
const anSemPz = t => String(t||"").replace(/^↳\s*/, "").replace(RX_PZ_CARIMBO, "").trim();
function anNotas(linhas, ks){
  const limpas = (linhas||[]).filter(a=>a && !a.excluir && !ehOficial(a) && !ORIGENS_ROBO.includes(a.origem));
  const R = new Map(dbSemVersoes(limpas.filter(a=>!ehReacao(a))).map(a=>[a.id, a])), daSeta = new Map(), notas = new Map();
  const nota = a => { if(!notas.has(a.id)) notas.set(a.id, {id:a.id, casoId:a.caso_id||"", autor:a.autor_id || (a.quem ? /^ini:/.test(a.quem) ? a.quem : "nome:"+a.quem : ""), em:a.criado_em||"",
    texto:String(a.texto||"").replace(/^↳\s*/, ""), row:a, tfs:[], filhos:[], cientes:[]}); return notas.get(a.id); };
  for(const t of (ks||[]).flatMap(anTarefas)){
    let a = R.get(t.andId);
    if(t.todo){
      a = [...R.values()].filter(x=>x.caso_id===t.casoId && !x.fixa && !x.parcial && !anSeta(x) && !/^✔ /.test(x.texto||"") && !anRobo(x.autor_id, x.texto||""))
        .sort((x, y)=>String(y.criado_em).localeCompare(String(x.criado_em)))[0];
      for(let i=0; i<20 && a && R.has(a.responde_a); i++) a = R.get(a.responde_a);   // a resposta fica dentro da tarefa
      if(a) t.andId = a.id; else t.r = {...t.r, desc:t.sem ? noModelo("Atribuição", "Atribuição do Microsoft To Do") : rotTodo()};
      if(t.sem && a){ nota(a).atr = t; continue; }
    }
    if(!a){ if(t.feita) continue;   // a anotação não veio nesta página: a aberta aparece do mesmo jeito
      const x = t.r.andamentos;
      a = x && x.id ? {...x, caso_id:t.casoId, parcial:true} : {id:"tf-"+t.id, caso_id:t.casoId, autor_id:t.r.atribuido_por, criado_em:t.r.criado_em, texto:t.texto || t.r.desc || "Tarefa", fixa:true};
      if(a.fixa) t.texto = "";
      R.set(a.id, a); }
    let raiz = a;
    if(anSeta(a)) for(let i=0; i<20 && anSeta(raiz) && R.has(raiz.responde_a); i++) raiz = R.get(raiz.responde_a);
    if(raiz!==a){ t.texto = t.texto || anSemPz(a.texto); daSeta.set(a.id, [...(daSeta.get(a.id)||[]), t]); }
    nota(raiz).tfs.push(t);
  }
  for(const a of R.values()) if(!daSeta.has(a.id)) nota(a);
  // a resposta vai para a tarefa a que responde; sem tarefa, para a anotação
  const destino = (n, prof) => {
    if(n.visto) return n.naTarefa; n.visto = true;
    const p = n.row.responde_a; if(!p || n.tfs.some(t=>!t.texto) || prof>20) return null;
    const ts = daSeta.get(p), P = notas.get(p);
    if(ts) n.naTarefa = ts.find(t=>!t.feita) || ts[0];
    else if(P){
      const proprias = P.tfs.filter(t=>!t.texto), ab = proprias.find(t=>!t.feita), ft = proprias.find(t=>t.feita && (n.em<=t.feita || /^✔ /.test(n.texto)));
      n.naTarefa = destino(P, prof+1) || (ab && ab.todo && ft) || ab || ft || null;
      if(!n.naTarefa){ n.pai = P; P.filhos.push(n); }
    }
    if(n.naTarefa) n.naTarefa.resps.push(n);
    return n.naTarefa;
  };
  for(const n of notas.values()) destino(n, 0);
  for(const a of limpas) if(a.responde_a && ehReacao(a) && notas.has(a.responde_a)) notas.get(a.responde_a).cientes.push(a.autor_id);
  const menc = new Set((D.mencoes||[]).filter(m=>m.para_id===eu.id).map(m=>m.andamento_id).filter(Boolean));
  for(const n of notas.values()){
    n.menciona = menc.has(n.id);
    n.auto = !n.row.mais && !n.filhos.length && !n.pai && !n.menciona && anRobo(n.autor, n.texto) && !anComenta(n.autor, n.texto);
  }
  for(const a of R.values()) if(a.caso_id && !a.fixa) _anRows.set(a.id, a);
  return [...notas.values()].filter(n=>!n.naTarefa);
}
// as listas guardadas em campo do cliente ou da tarefa pessoal: [{em, texto, autor_id, quem, ref}]; ref = em da anotação respondida
function anDeLista(ls){
  const usados = new Set();
  return (ls||[]).filter(a=>a && a.texto).map(a=>{ let id = "l-"+(a.em||""); while(usados.has(id)) id += "+"; usados.add(id);
    return {id, criado_em:a.em||"", autor_id:a.autor_id, quem:a.quem, texto:a.texto, importante:a.importante, importante_por:a.importante_por, lista:true, mais:a.mais, itens:a.itens, est:a.est, ...(a.ref ? {responde_a:"l-"+a.ref} : {})}; });
}
// F1389 · as anotações guardadas na ficha do cliente (campos.atendimento): os selos, os anexos e o Editar e Apagar do autor são os
// mesmos em toda tela. filtro(n) escolhe quais; mais(n, i) acrescenta os comandos da tela (Distribuir, checklist)
const anIt = (rot, js, cls) => `<button type="button" class="tl-mais-it${cls||""}" role="menuitem" onclick="this.closest('details').open=false;${js}">${rot}</button>`;
function anSelosFicha(c, n){
  const pcs = precasosDe(c), pc = n.precaso_id && pcs.length>1 && pcs.find(p=>p.id===n.precaso_id), chip = (cls, t) => `<span class="chip ${cls}">${t}</span>`;
  return [n.importante && !n.importante_por ? chip("neutro", "Importante") : "", n.urgente ? chip("laranja", "Urgente") : "",
    n.lembrar_em && !n.resolvida ? (n.lembrar_em<hoje() ? chip("venceu-chip", `venceu ${fmt(n.lembrar_em)}`) : chip("volta-chip", `volta ${fmt(n.lembrar_em)}`)) : "",
    n.resolvida ? chip("verde", `resolvida ${fmt(n.resolvida.em)}`) : ehNotaPendente(n) && !n.urgente ? chip("laranja", "Pendente") : "", pc ? chip("ben", esc(pc.especie||"pré-caso")) : "",
    (as=>as.length ? `<span>Atribuído a: ${as.map(id=>anAv(id, "an-avm")).join(" ")}</span>` : "")((n.atribuidos||[n.atribuido]).filter(Boolean)),
    ...(n.anexos||[]).map(a=>`<button type="button" class="an-gb" onclick="abrirAnexo('${a.id}')">📎 ${esc(((D.anexos||[]).find(x=>x.id===a.id)||a).nome||"anexo")}</button>`)].filter(Boolean).join("");
}
function anDaFicha(c, filtro, mais){
  return ((c.campos||{}).atendimento||[]).map((n, i)=>({n, i})).filter(({n})=>n && n.texto && (!filtro || filtro(n))).map(({n, i})=>{
    const s = anSelosFicha(c, n), m = mais ? mais(n, i) : "", meu = n.autor_id ? n.autor_id===eu.id : n.quem===(eu.nome||"").split(" ")[0];
    return {...n, i, mais:(s ? `<div class="an-m">${s}</div>` : "") + (m||""),
      est:anEstJs(c.id, "atendimento", n, i), itens:[...(meu && anPode() ? [anIt("Editar", `editarNotaAtendimento('${c.id}',${i})`), anIt("Apagar", `apagarNotaAtendimento('${c.id}',${i})`, " perigo")] : [])]}; });
}
// andamentos e listas numa lista só, sem repetir o mesmo texto (a anotação da ficha que já virou andamento); a resposta nunca é repetição
function anJuntar(ands, lista){
  const so = t => String(t||"").replace(/\s+/g, " ").trim().toLowerCase(), visto = new Set(ands.filter(a=>!a.excluir).map(a=>so(a.texto)));
  return [...ands, ...anDeLista(lista.filter(n=>n.texto && (n.ref || (!visto.has(so(n.texto)) && visto.add(so(n.texto))))))];
}
// a lista das telas do cliente: responder grava na ficha
const anHtmlFicha = (ch, c, linhas, o) => anHtml(ch, linhas, {casos:[], dias:AN_DIAS, vazio:"Nenhuma anotação ainda.", grava:(txt, ref)=>pclNoAtendimento(c, txt, ref), ...o});

// ── desenho ─────────────────────────────────────────────────────────────
const anBt = (a, r, cls, mais) => `<button type="button" class="${cls||"an-gb"}" data-a="${a}"${mais||""}>${r}</button>`;
const AN_TUDO = `<button type="button" class="an-vt" data-a="tudo" hidden>Ver tudo</button>`;
// F1427 · a hora de Brasília à vista em cada anotação (Paulo, 24.12.2026); sem hora gravada (antiga, do To Do, fala embutida "(A):"), nada aparece
function anFala(f, cls, ref){
  const h = /T\d{2}:\d{2}/.test(String(f.em||"")) ? horaSP(f.em) : "", hv = h && h!=="00:00";
  return `<div class="an-txt an-cl ${cls||""}">${anAv(f.autor, "an-avf", hv ? `, ${h.replace(":", "h")}` : "")}${hv ? `<span class="an-hora">${esc(h)}</span>` : ""}${ref ? `<span class="an-ref">resposta a ${esc(anDm(ref))} · </span>` : ""}${esc(f.texto)}</div>${AN_TUDO}`;
}
const anFalasDe = n => anFalas(n.autor, n.em, n.texto);
// F1387 · "Nova": a última fala é de colega, dos últimos 7 dias, e ainda não a li. Exibida, grava a leitura; o selo dura mais um minuto
const _anVista = new Map();   // id -> quando apareceu na tela
function anNova(n){
  const q = anPes((anFalasDe(n).pop()||{}).autor), v = _anVista.get(n.id);
  if(n.auto || !Array.isArray(n.row.andamentos_lidos) || !q.id || q.id===eu.id || (D.colPorId.get(q.id)||{}).papel==="assistente_ia" || !(anFalta(anD(n.em))>=-7)) return false;
  return v ? Date.now()-v < 6e4 : !euLi(n.row);
}
const anMeu = n => n.autor===eu.id && !n.row.lista && !n.row.fixa && !n.row.parcial && !!n.casoId;   // parcial: veio com a tarefa, sem o que o apagar precisa
const anPode = () => podeGravarCaso() && !semAnotar();
function anItens(n, comAcoes){
  const it = (a, r, cls) => `<button type="button" class="tl-mais-it${cls||""}" role="menuitem" data-a="${a}">${r}</button>`, a = n.row, naFicha = (D._andsFicha||[]).includes(a), g = anPode() && !a.lista && !a.fixa;
  return [comAcoes==="resp" && g ? it("m-resp", "Responder") : "", it("copiar", "Copiar"),
    g && naFicha ? itemLevarAndamento(a) : "", g && naFicha ? itemReenviarTodo(a) : "", g && anMeu(n) ? it("editar", "Editar") : "", g && anMeu(n) ? it("apagar", "Apagar", " perigo") : "", ...(a.itens||[])];
}
const anPontos = (its, de) => menuMais(its).replace('class="tl-mais"', 'class="tl-mais mais-baixo an-mais"').replace('aria-label="Mais ações"', `aria-label="Mais ações da ${de}"`);
const anMenu = (n, comAcoes) => anPontos(anItens(n, comAcoes), "anotação");
const anAt = n => `data-id="${esc(n.id)}" data-caso="${esc(n.casoId)}"`;
// respostas: no mesmo dia, apenas o avatar e o texto; em outro dia, a data aparece uma vez
function anConversa(ns, base, o){
  let dia = anD(base); const ls = ns.slice().sort((a, b)=>String(a.em).localeCompare(String(b.em)));
  const fs = ls.flatMap(n=>anFalasDe(n).map((f, i)=>({f, n:i ? null : n}))); if(!fs.length) return "";
  const corte = Math.max(0, fs.length - AN_RESPS);
  const h = fs.map(({f, n}, i)=>{ const d = anD(f.em) || dia, novo = d!==dia, rep = !novo && corte && i===corte && d!==anD(base); dia = d;
    const some = i<corte ? " hidden" : "";
    return `${novo || rep ? `<div class="an-rd"${rep ? " data-dup" : ""}${some}>${esc(anDm(d))}</div>` : ""}<div class="an-r"${n ? ` ${anAt(n)}` : ""}${some}><div class="an-fx">${anFala(f)}</div>${n ? anEst(n) : ""}${n && anMeu(n) && anPode() ? anMenu(n) : ""}</div>`; }).join("");
  return `<div class="an-conv">${corte ? anBt("resps", `Ver ${corte} ${corte===1 ? "resposta anterior" : "respostas anteriores"}`, "an-lk") : ""}${h}</div>`;
}
// o campo de uma linha; o texto digitado fica guardado enquanto não é enviado
// F1521 · no Responder da tarefa (Paulo, 28.12.2026): Atribuir a; o Enviar grava a resposta e passa a tarefa a quem foi marcado
function anCampo(ch, o, semTf, tq){
  const v = _anRas.get(ch), al = _anAlvo.get(ch), rq = _anRq.get(ch) || [];
  return `<div class="an-campo" data-ras="${esc(ch)}"${al ? ` data-alvo="${esc(al.id)}" data-alvo-caso="${esc(al.caso)}"` : ""}${v===undefined ? " hidden" : ""}><input type="text" aria-label="Responder" placeholder="Responder..." value="${esc(v||"")}"><span class="an-cb">${anBt("enviar", "Enviar", "an-bt")}</span>${tq ? `<div class="an-rq" role="group" aria-label="Atribuído a"><span>Atribuído a:</span>${pessoasQueFazem().map(c=>{ const on = rq.includes(c.id);
    return `<button type="button" data-a="rq" data-p="${c.id}" aria-pressed="${on}" aria-label="${esc(anPes(c.id).nome)}" title="${esc(anPes(c.id).nome)}"${on ? ` style="background:${esc(c.cor)};color:${anLum(c.cor)>.21 ? "#1b1f27" : "#fff"}"` : ""}>${esc(c.inicial||c.nome[0])}</button>`; }).join("")}</div>` : ""}</div>`;
}
function anTarefaAberta(t, n, o, comTexto){
  if(modeloTf() && !t.sem && (!t.todo || tmTodo(t))) return tmCartao(t, n, o, comTexto);   // F1557
  const k = D.casoPorId.get(t.casoId), cor = anCor(t.prazo, t.fatal), g = anPode(), so = soAnotacao();
  const por = t.r.atribuido_por, avs = t.para.slice(0, 3).map(id=>anAv(id, "an-avm", por ? `, solicitada por ${anNome(por)}` : "")).join("") + (t.para.length>3 ? ` +${t.para.length-3}` : "");
  // a tarefa sem texto próprio é a anotação: a primeira fala é a tarefa; as falas seguintes do mesmo texto são respostas do dia
  const fs = t.texto ? [{autor:por || n.autor, em:t.r.criado_em || n.em, texto:t.texto}] : comTexto ? anFalas(n.autor, n.em, anSemPz(n.texto)) : [];
  const resto = fs.slice(1).map(f=>({id:n.id, casoId:"", autor:f.autor, em:f.em, texto:f.texto, row:{lista:true}}));
  const fatalSolta = t.id.startsWith("fatal-"), nd = g && k && !fatalSolta && !t.r.soTodo && reagendavel(tqItem(k, t.r)), ch = "t-"+t.id;
  const conclui = g && !t.r.soTodo && !t.sem && (t.para.includes(eu.id) || (!so && !t.r.repetir));   // a recepção conclui a tarefa dela; a que repete, apenas o atribuído
  // a tarefa que é a própria anotação tem um ⋯ apenas: os comandos da tarefa e, em seguida, os da anotação
  const it = (a, r) => `<button type="button" class="tl-mais-it" role="menuitem" data-a="${a}">${r}</button>`;
  const ea = comTexto && !n.row.fixa, imp = !!t.r.importante || (ea && anMarcada(n));
  const its = (fatalSolta || t.todo ? [] : [it("tq-abrir", "Abrir")]).concat(ea ? anItens(n, true) : []);
  const quem = g && k ? `<div class="an-quem" role="group" aria-label="Atribuído a"${_anQuem.has(t.id) ? "" : " hidden"}>${pessoasQueFazem().map(c=>{ const on = t.para.includes(c.id);
      return `<button type="button" data-a="para" data-p="${c.id}" aria-pressed="${on}" aria-label="${esc(anPes(c.id).nome)}" title="${esc(anPes(c.id).nome)}"${on ? ` style="background:${esc(c.cor)};color:${anLum(c.cor)>.21 ? "#1b1f27" : "#fff"}"` : ""}>${esc(c.inicial||c.nome[0])}</button>`; }).join("")}</div>` : "";
  const reag = nd ? `<div class="an-reag" data-p="${esc(t.prazo||"")}"${_anReag.has(t.id) ? "" : " hidden"}><div class="an-reag-bts">${[["Hoje", hoje()], ["Amanhã", maisDias(1)], ["+7 dias", maisDias(7)]].map(([r, d])=>anBt("data", r, "", ` data-d="${d}" title="${fmtBarra(d)}"`)).join("")}</div>${_anReag.has(t.id) ? miniCal(hoje(), t.prazo) : ""}</div>` : "";
  const alterar = g && k ? anBt("quem", "Alterar", "an-lk", ` aria-expanded="${_anQuem.has(t.id)}" aria-label="Alterar a atribuição"`) : "";
  // F1524 · To Do sem data = tarefa encerrada (Paulo, 14.12.2026): uma linha, sem cartão; o calendário abre apenas no Definir data (Paulo, 28.12.2026: "Está confuso")
  if(t.sem) return `<div class="an-tq an-atr" data-t="${esc(t.id)}" data-caso="${esc(t.casoId)}" data-id="${esc(n.row.fixa ? "" : n.id)}">
    <div class="an-m">${noModelo("Sem tarefa aberta.", "Tarefa encerrada no To Do.")}</div><div class="an-m">Atribuído a: ${avs || "ninguém"}${alterar}${nd ? `<span aria-hidden="true">·</span>${anBt("reagendar", "Definir data", "an-lk", ` aria-expanded="${_anReag.has(t.id)}"`)}` : ""}</div>${quem}${reag}</div>`;
  return `<div class="an-tq ${cor}" data-t="${esc(t.id)}" data-caso="${esc(t.casoId)}" data-id="${esc(n.row.fixa ? "" : n.id)}">
    <div class="an-tqr"><span>${t.fatal ? "Prazo fatal" : t.sem ? "Atribuição" : cor==="venc" ? "Tarefa vencida" : "Tarefa aberta"}${t.r.papel==="revisa" ? " · Revisão" : t.todo && emTransicaoTodo() ? " · To Do" : ""}</span>${ea ? anEst(n, imp) : anEstBt(imp, g && !fatalSolta && !t.todo ? `data-a="tq-imp"` : "")}${its.some(Boolean) ? anPontos(its, "tarefa") : ""}</div>
    ${t.todo && emTransicaoTodo() && !t.sem && !n.row.fixa ? `<div class="an-m">Veio do To Do. Leia todas as anotações.</div>` : ""}${fs[0] ? anFala(fs[0], "an-t") : ""}
    <div class="an-m">Atribuído a: ${avs || "ninguém"}${alterar}<span aria-hidden="true">·</span>${nd ? anBt("reagendar", esc(anPrazo(t)), "an-lk an-pz", ` title="Alterar a data" aria-expanded="${_anReag.has(t.id)}"`) : `<span class="an-pz">${esc(anPrazo(t))}</span>`}</div>
    ${reag}
    ${quem}
    ${anConversa(resto.concat(t.resps), n.em, o)}
    ${g && !t.sem ? anCampo(ch, o, false, !!k) : ""}
    ${g ? `<div class="an-ac">${t.sem ? "" : anBt("responder", "Responder", "", _anRas.has(ch) ? " hidden" : "")}${conclui ? anBt("concluir", t.fatal ? "Cumprido" : "Concluir", "an-bt") : ""}</div>` : ""}
  </div>`;
}
// a tarefa concluída: uma linha cinza; o clique abre o histórico (criação, respostas, mudanças de data e conclusão)
function anTarefaFeita(t, n){
  const quem = t.para.map(id=>anPes(id).nome).join(" e ") || "equipe", feita = anD(t.feita), res = t.resps.find(r=>/^✔ /.test(r.texto));
  const resultado = res && !/^✔ Tarefa concluída/.test(res.texto) ? res.texto.replace(/^✔ /, "") : "";
  const l = [`${anDm(anD(t.r.criado_em || n.em))} · ${esc(t.r.atribuido_por ? anPes(t.r.atribuido_por).nome : anPes(n.autor).nome)} criou, para ${esc(quem)}`]
    .concat(t.resps.filter(r=>r!==res).map(r=>`${anDm(anD(r.em))} · ${esc(anPes(r.autor).nome)}: ${esc(r.texto)}`));
  return `<details class="an-hist" data-t="${esc(t.id)}" data-caso="${esc(t.casoId)}"><summary><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7"/></svg><span>${modeloTf() ? `${esc(tmNome(t))} · ` : ""}Tarefa de ${esc(quem)} concluída em ${anDm(feita)}${resultado ? ` · ${esc(resultado.slice(0, 80))}` : ""}</span></summary>
    <div class="an-hl">${t.texto ? `<div class="an-ht">${esc(t.texto)}</div>` : ""}${l.map(x=>`<div>${x}</div>`).join("")}<div class="an-hd"></div><div>${anDm(feita)} · ${res ? `${esc(anPes(res.autor).nome)} concluiu${resultado ? `: ${esc(resultado)}` : ""}` : "concluída"}</div>${modeloTf() && tmPodeReabrir(t) ? anBt("tm-reabrir", "Reabrir", "an-lk") : ""}</div></details>`;
}
const anAbertas = n => n.tfs.filter(t=>!t.feita).sort((a, b)=>(b.fatal - a.fatal) || (a.prazo||"9").localeCompare(b.prazo||"9"));
const anFeitas = n => n.tfs.filter(t=>t.feita).map(t=>anTarefaFeita(t, n)).join("");
const anCientes = ns => { const c = [...new Set(ns.flatMap(n=>n.cientes))]; return c.length ? `<div class="an-m">Ciente: ${c.map(id=>anAv(id, "an-avm")).join("")}</div>` : ""; };
// as respostas da tarefa aberta contam no selo da anotação
function anSelo(ns){
  const ls = ns.flatMap(n=>[n, ...n.tfs.filter(t=>!t.feita).flatMap(t=>t.resps)]), nv = ls.filter(anNova);
  return (nv.length ? `<span class="an-selo an-nv" data-novas="${esc(nv.map(n=>n.id).join(","))}">Nova</span>` : "") + (ls.some(n=>n.menciona) ? `<span class="an-selo">Menciona você</span>` : "");
}
// registro automático sem tarefa: uma linha cinza, que abre no clique
const anAuto = (n, o) => `<details class="an-auto" ${anAt(n)}><summary><span class="an-cab">${esc(anDia(anD(n.em)))}</span><span class="an-au1">${esc(n.texto.split("\n")[0])}</span></summary>${anFala({autor:n.autor, em:n.em, texto:n.texto})}</details>`;
const anDescende = n => n.filhos.flatMap(f=>[f, ...anDescende(f)]);
// anotação com tarefa aberta: a tarefa sem texto próprio É a anotação (95% do uso real) e o texto aparece uma única vez;
// duas tarefas sem texto (o prazo fatal e a tarefa que o prepara) ficam sob o texto da anotação
function anFixa(n, o){
  const ab = anAbertas(n), propria = ab.filter(t=>!t.texto).length===1 ? ab.findIndex(t=>!t.texto) : -1;
  return `<div class="an-nota an-fixa" ${anAt(n)}>
    ${propria<0 ? `<div class="an-fl"><div class="an-fx">${anFalasDe(n).map((f, i)=>anFala(f, i ? "an-rp" : "")).join("")}</div>${anEst(n)}${n.row.fixa ? "" : anMenu(n, "resp")}</div>` : ""}
    ${ab.map((t, i)=>anTarefaAberta(t, n, o, i===propria)).join("")}${anFeitas(n)}
    ${anConversa(anDescende(n).filter(f=>!anAbertas(f).length), n.em, o)}${anCientes([n])}${propria>=0 || n.row.fixa || !anPode() ? "" : anCampo("n-"+n.id, o)}</div>`;
}
// bloco do dia: a data uma vez; as anotações da mais nova à mais antiga (F1427); a resposta do mesmo dia recuada sob a anotação a que responde
function anBloco(b, o){
  const ls = b.itens.flatMap(n=>anAbertas(n).length ? [{n, tf:true}] : [{n}, ...anDescende(n).filter(f=>f.raiz===n).sort((x, y)=>x.em.localeCompare(y.em)).map(f=>({n:f, rp:true}))]), um = ls.length===1;
  // o rodapé do dia responde à última anotação sem tarefa: o cartão da tarefa tem os próprios botões
  // F1427 · o dia vem da mais nova à mais antiga: a última fala é a de hora maior, não a de baixo
  const nova = xs => xs.slice().sort((a, b)=>String(a.n.em||"").localeCompare(String(b.n.em||""))).pop();
  const soltas = ls.filter(x=>!x.tf), ult = ((!o.grava && nova(soltas.filter(x=>!x.n.row.lista))) || nova(soltas) || {}).n, ch = ult && "d-"+ult.id;
  const corpo = ls.map(({n, rp, tf})=>tf ? anFixa(n, o) : `<div class="an-fl" ${anAt(n)}><div class="an-fx">${anFalasDe(n).map((f, i)=>anFala(f, rp || i ? "an-rp" : "", !rp && !i && n.pai ? anD(n.pai.em) : "")).join("")}${n.row.mais||""}${anFeitas(n)}${n.atr ? anTarefaAberta(n.atr, n, o) : ""}</div>${anEst(n)}${um ? "" : anMenu(n, "resp")}</div>`).join("");
  const alvo = ult && !ult.row.fixa && (ult.row.lista ? !!o.grava : !!ult.casoId) && anPode();
  const minha = alvo && anPes(anFalasDe(ult).pop().autor).id===eu.id;   // a última fala é minha: não há a que dizer Ok
  return `<div class="an-nota an-dia" data-dia="${esc(b.d)}" ${anAt(ult || ls[0].n)}><div class="an-nc"><span class="an-cab">${esc(anDia(b.d))}</span>${anSelo(ls.flatMap(x=>x.tf ? [x.n, ...anDescende(x.n)] : [x.n]))}${um && ult ? anMenu(ult) : ""}</div>
    ${corpo}${anCientes(soltas.map(x=>x.n))}${alvo ? anCampo(ch, o, ult.row.lista) : ""}
    ${alvo ? `<div class="an-lks">${anBt("responder", "Responder", "an-lk", _anRas.has(ch) ? " hidden" : "")}${minha ? "" : anBt("ok", "Ok", "an-lk")}</div>` : ""}</div>`;
}
// F1395 · as anotações da equipe dos casos (ids separados por vírgula), da mais nova à mais antiga; null = não carregou
const anBuscar = (casos, qtd) => api(`/rest/v1/andamentos?select=id,caso_id,responde_a,texto,criado_em,autor_id,origem,origem_id,todo_sync,ao_todo,editado_em,publico,andamentos_lidos(colaborador_id)&caso_id=in.(${casos})&origem=not.in.(${[...new Set([...ORIGENS_ROBO, ...ORIGENS_OFICIAIS])].join(",")})&excluir=not.is.true&order=criado_em.desc&limit=${qtd}`, {signal:AbortSignal.timeout(15000)}).catch(()=>null);
// o: {casos:[id], dias, vazio, grava(texto, ref), buscar(), temMais, extra(), tarefa: id da única tarefa a exibir}
function anCorpo(ch){
  const {linhas, o} = _AN.get(ch), ks = (o.casos||[]).map(id=>D.casoPorId.get(id)).filter(Boolean);
  if(o.tarefa){   // F1395 · uma tarefa apenas, com a anotação em que foi escrita
    const acha = ls => anNotas(ls, ks).find(n=>n.tfs.some(t=>t.id===o.tarefa)), n = acha(linhas()) || acha([]);
    if(!n) return `<p class="an-vazio">Tarefa concluída.</p>`;
    n.tfs = n.tfs.filter(t=>t.id===o.tarefa); return anBloco({d:anD(n.em), itens:[n]}, o);
  }
  const notas = anNotas(linhas(), ks);
  const fixas = notas.filter(n=>anAbertas(n).length);
  const presas = new Set(fixas.flatMap(anDescende)), dias = new Map(), autos = [];
  for(const n of notas){
    const tf = fixas.includes(n); if(presas.has(n) && !tf) continue;
    if(n.auto && !tf){ autos.push(n); continue; }
    let r = n; if(!tf) while(r.pai && anD(r.pai.em)===anD(n.em) && !fixas.includes(r.pai)) r = r.pai;
    n.raiz = r===n ? null : r; if(n.raiz) continue;   // resposta do mesmo dia: entra sob a anotação
    const d = anD(n.em); dias.has(d) ? dias.get(d).push(n) : dias.set(d, [n]);
  }
  const q = n => String(n.em||""), blocos = [...dias].map(([d, itens])=>({d, itens:itens.sort((a, b)=>q(b).localeCompare(q(a))), q:itens.map(q).sort().pop()}))
    .concat(autos.map(n=>({auto:[n], q:q(n)}))).sort((a, b)=>b.q.localeCompare(a.q));
  const juntos = []; for(const b of blocos){ const u = juntos[juntos.length-1]; b.auto && u && u.auto ? u.auto.push(b.auto[0]) : juntos.push(b); }
  const base = o.dias || Infinity, lim = _anLim.get(ch) || base; let vistos = 0, corpo = "", fora = 0, foraDias = 0, foraTf = 0;
  for(const b of juntos){
    if(vistos>=lim){ fora += (b.auto || b.itens.flatMap(n=>[n, ...anDescende(n).filter(f=>f.raiz===n)])).length; if(!b.auto){ foraDias++; foraTf += b.itens.reduce((s, n)=>s + anAbertas(n).length, 0); } continue; }
    if(b.auto) corpo += b.auto.length>1 ? `<details class="an-autos"><summary>${b.auto.length} registros automáticos · ${esc([...new Set([b.auto[b.auto.length-1], b.auto[0]].map(n=>anDia(anD(n.em))))].join(" a "))}</summary>${b.auto.map(n=>anAuto(n, o)).join("")}</details>` : anAuto(b.auto[0], o);
    else { corpo += anBloco(b, o); vistos++; }
  }
  const aberto = lim>base;
  const pe = (fora ? anBt("anteriores", aberto ? `Ver mais ${foraDias ? `${Math.min(10, foraDias)} dias` : ""}` : `Ver mais (${fora})${foraTf ? ` · ${foraTf} ${foraTf===1 ? "tarefa aberta" : "tarefas abertas"}` : ""}<span class="sr-only">: ver anotações anteriores</span>`, "an-gb") : o.temMais ? anBt("buscar", "Ver anotações anteriores")
    : !aberto && o.extra && o.extra() ? anBt("anteriores", `Números<span class="sr-only"> do caso</span>`) : "") + (aberto ? anBt("recolher", "Recolher") : "");
  return (corpo || `<p class="an-vazio">${esc(o.vazio||"Sem anotação da equipe.")}</p>`) + (pe ? `<div class="an-pe">${pe}</div>` : "") + (aberto && o.extra ? o.extra() : "");
}
function anHtml(ch, linhas, o){
  _AN.set(ch, {linhas, o}); clearTimeout(anHtml.t); anHtml.t = setTimeout(anDepois, 0);
  return `<div class="anots" data-an="${esc(ch)}">${anCorpo(ch)}</div>`;
}
function anPintar(ch){ document.querySelectorAll(".anots").forEach(e=>{ if(e.dataset.an===ch && _AN.has(ch)) e.innerHTML = anCorpo(ch); }); anDepois(); }
// o cartão recarregou as tarefas do caso: as listas que mostram o caso acompanham, sem repintar a tela
function anRefazer(k){ for(const e of document.querySelectorAll(".anots")){ const x = _AN.get(e.dataset.an); if(x && (x.o.casos||[]).includes(k.id)) anPintar(e.dataset.an); } }
// "tarefa aberta" no título do painel
function anConta(ks){
  const ts = ks.flatMap(anTarefas).filter(t=>!t.feita && !t.sem), v = ts.filter(t=>t.prazo && t.prazo<hoje()).length, f = modeloTf() ? ts.filter(tmFt).length : 0;
  return {n:ts.length, v, cor:v ? "venc" : ts.some(t=>anCor(t.prazo, t.fatal)==="perto") ? "perto" : "ok", txt:`${ts.length} ${ts.length===1 ? "tarefa aberta" : "tarefas abertas"}${v ? ` · ${v} ${v===1 ? "vencida" : "vencidas"}` : ""}${f ? ` · ${f} ${f===1 ? "prazo fatal" : "prazos fatais"}` : ""}`};
}

// ── o campo de escrever ─────────────────────────────────────────────────
// F1390 · o mesmo em toda tela com anotação: uma linha que cresce com o texto e o botão ao lado; Enter grava e Shift+Enter quebra a
// linha. ta e bt são os atributos da tela (id, oninput; onclick, data-…); as opções da tela ficam abaixo do campo
const anEscrever = (ph, ta, bt, rot, meio) => `<div class="an-esc"><textarea rows="1" placeholder="${ph}…" aria-label="${ph}" ${ta}></textarea>${meio||""}${anEstBotao(ta, bt)}${AN_MIC}<button type="button" class="btn-mini forte${meio==null ? "" : " esc-reg"}" ${bt}>${rot||"Anotar"}</button></div>`;
document.addEventListener("keydown", e=>{
  if(e.key!=="Enter" || e.shiftKey || e.isComposing || !e.target.matches || !e.target.matches(".an-esc textarea")) return;
  e.preventDefault(); const b = e.target.closest(".an-esc").querySelector(".btn-mini"); if(!e.repeat && !b.disabled) b.click();
});
// navegador sem field-sizing (iPhone antigo): a altura acompanha o texto por aqui
if(!CSS.supports("field-sizing", "content")) document.addEventListener("input", e=>{ if(e.target.matches && e.target.matches(".an-esc textarea")) autoAltura(e.target); });
// F1426: a frase começa com letra maiúscula ao digitar ("procurar o CNIS" → "Procurar o CNIS"); apenas a 1ª letra da palavra recém-digitada, nunca colar nem texto antigo; na dúvida (abreviatura, data, número, link), não altera
const _anAbrev = new Set("dr dra drs dras sr sra srs sras srta art arts n nº no nos fl fls inc incs par al ex obs etc pag pág p pp prof profa min máx max tel cel av r aprox adv proc ref doc docs cf vs id ib ibid ltda cia sec séc vol cap esq dir".split(" "));
function anMaiuscula(v, p){
  let i = p; while(i>0 && /\p{L}/u.test(v[i-1])) i--;
  if(i===p || !/\p{Ll}/u.test(v[i])) return -1;
  const a = v.slice(0, i), s = a.replace(/[ \t]+$/, "");
  if(!s.trim() || /\n$/.test(s)) return i;
  if(s===a) return -1;                                   // sem espaço depois do sinal (link, e-mail, sigla)
  if(/\(\p{Lu}\):$/u.test(s)) return i;                  // convenção da equipe: "(A): ok" → "(A): Ok"
  if(/[!?]$/.test(s)) return i;
  if(!/[^.]\.$/.test(s)) return -1;                     // reticências ou sem ponto final
  const t = s.slice(0, -1).split(/\s/).pop().toLowerCase();
  if(!t || /[\d@/.:]/.test(t) || t.length===1 || _anAbrev.has(t)) return -1;
  return i;
}
const _anMaiSel = ".an-esc textarea, .an-campo input, input[data-pcm='oque'], input[data-pcm='resultado'], input[data-pcm^='prov']";
function anMaiAplica(e){
  const t = e.target; if(!t.matches || !t.matches(_anMaiSel) || t.selectionStart!==t.selectionEnd) return;
  const p = t.selectionStart, u = _anMaiUlt;
  // a palavra seguiu com maiúscula (eSocial, iPhone): a primeira letra volta a ser a digitada
  if(u && u.t===t && p===u.i+2 && /\p{Lu}/u.test(t.value[u.i+1] || "")){ _anMaiUlt = null; t.setRangeText(u.c, u.i, u.i+1); return t.setSelectionRange(p, p); }
  const i = anMaiuscula(t.value, p); if(i<0 || i < p - ((e.data || "").length || 1)) return;   // apenas a letra que acabou de entrar
  _anMaiUlt = {t, i, c:t.value[i]}; t.setRangeText(t.value[i].toLocaleUpperCase("pt-BR"), i, i+1); t.setSelectionRange(p, p);
}
let _anMaiUlt = null;
// insertText de um caractere é a tecla; mais de um é preenchimento automático ou programático, que fica como veio
document.addEventListener("input", e=>{ if(!e.isComposing && (e.inputType==="insertText" ? (e.data || "").length===1 : /^insert(ReplacementText|CompositionText)$/.test(e.inputType||""))) anMaiAplica(e); });
document.addEventListener("compositionend", anMaiAplica);
// o Anotar das telas sem gravação própria: no caso, quando há; senão, na ficha do cliente (extra marca a anotação da unidade)
async function anGravar(b, cliId, casoId, extra){
  const ta = b.closest(".an-esc").querySelector("textarea"), txt = ta.value.trim(), imp = anImp(b), k = casoId && D.casoPorId.get(casoId); if(!txt){ aviso("Escreva a anotação"); return ta.focus(); }
  const repinta = () => { anRepintar(k); document.querySelectorAll("#modal .anots").forEach(e=>anPintar(e.dataset.an)); };
  b.disabled = true; ta.value = "";
  try{
    if(!k) await pclNoAtendimento(D.cliPorId.get(cliId), txt, null, {...extra, ...impDe(imp)});
    else { const undo = await notaNoCaso(k, txt, null, imp); repinta(); avisoDesfazer("Anotado", async ()=>{ await undo(); repinta(); aviso("Anotação desfeita", false); }, 30000); }
    anImpPoe(b, false);
  }catch(e){ ta.value = txt; aviso("Não gravou: tente de novo"); }
  b.disabled = false;
}

// ── depois de pintar ────────────────────────────────────────────────────
// "Ver tudo" aparece apenas onde o texto foi de fato cortado; medido também quando a aba escondida passa a aparecer
function anMedir(raiz){ raiz.querySelectorAll(".an-cl").forEach(e=>{ const b = e.nextElementSibling; if(b && b.classList.contains("an-vt") && e.clientHeight) b.hidden = !(e.scrollHeight > e.clientHeight + 1); }); }
// a leitura grava quando o selo está de fato à vista (a aba escondida não conta); a menção continua na caixa até ser resolvida
function anLer(raiz){
  const ids = [...raiz.querySelectorAll("[data-novas]")].filter(e=>e.getClientRects().length).flatMap(e=>e.dataset.novas.split(",")).filter(id=>!_anVista.has(id)); if(!ids.length) return;
  ids.forEach(id=>_anVista.set(id, Date.now())); rspSair(ids);
  api(`/rest/v1/andamentos_lidos`, {method:"POST", headers:{Prefer:"return=minimal,resolution=ignore-duplicates"}, body:JSON.stringify(ids.map(id=>({andamento_id:id, colaborador_id:eu.id})))})
    .catch(()=>ids.forEach(id=>_anVista.delete(id)));
}
const anAVista = e => { anMedir(e); anLer(e); };
const _anRO = typeof ResizeObserver==="function" ? new ResizeObserver(es=>es.forEach(e=>anAVista(e.target))) : null;
function anDepois(){
  ltProcurar();   // F1558
  document.querySelectorAll(".anots").forEach(e=>{ anAVista(e); if(_anRO) _anRO.observe(e); });
  tmDepois();
  // a tela repintou com o cursor no campo: o foco volta ao mesmo campo
  if(!_anFoco || (document.activeElement && document.activeElement!==document.body)) return;
  const i = [...document.querySelectorAll(".an-campo")].find(x=>x.dataset.ras===_anFoco.ch && !x.hidden)?.querySelector("input");
  if(i){ i.focus({preventScroll:true}); try{ i.setSelectionRange(_anFoco.p, _anFoco.p); }catch(e){} }
}
document.addEventListener("input", e=>{ const c = e.target.closest && e.target.closest(".an-campo"); if(c){ _anRas.set(c.dataset.ras, e.target.value); _anFoco = {ch:c.dataset.ras, p:e.target.selectionStart}; } });
document.addEventListener("focusin", e=>{ const c = e.target.closest && e.target.closest(".an-campo"); if(c && e.target.matches("input")) _anFoco = {ch:c.dataset.ras, p:e.target.selectionStart}; });
document.addEventListener("focusout", e=>{ const t = e.target; if(t.closest && t.closest(".an-campo")) setTimeout(()=>{ if(t.isConnected && document.activeElement!==t) _anFoco = null; }, 0); });
document.addEventListener("keydown", e=>{
  const c = e.target.closest && e.target.matches("input") && e.target.closest(".an-campo"); if(!c) return;
  if(e.key==="Enter"){ e.preventDefault(); if(!e.repeat) c.querySelector("[data-a=enviar]").click(); }
  if(e.key==="Escape" && !e.target.value){ e.preventDefault(); e.stopImmediatePropagation(); anFecharCampo(c); }
}, true);
// F1399 · o calendário do próprio CRM no Reagendar: o campo de data do iPhone grava hoje ao abrir, antes da escolha
document.addEventListener("click", e=>{ const m = e.target.closest && e.target.closest(".an-reag .mcal"), t = m && !m.onclick && m.closest(".an-tq"); if(t) ligarMiniCal(m, d=>anReagendar(t.dataset.caso, t.dataset.t, d)); }, true);
// o histórico aberto traz do banco as mudanças de data da tarefa
document.addEventListener("toggle", async e=>{
  const h = e.target; if(!h.matches || !h.matches("details.an-hist[open]") || h.dataset.lido) return; h.dataset.lido = "1";
  const t = anTarefas({id:h.dataset.caso}).find(x=>x.id===h.dataset.t); if(!t) return;
  const ls = (await histLer("tarefa", h.dataset.caso)).filter(x=>x.acao==="editar" && ((x.antes||{}).ids||[]).some(i=>(t.r.ids||[]).includes(i)) && (x.depois||{}).lembrar_em).reverse();
  h.querySelector(".an-hd").innerHTML = ls.map(x=>`<div>${anDm(anD(x.criado_em))} · ${esc(anPes(x.autor_id).nome)} reagendou${x.antes.lembrar_em ? ` de ${anDm(x.antes.lembrar_em)}` : ""} para ${anDm(x.depois.lembrar_em)}</div>`).join("");
}, true);

// ── ações ───────────────────────────────────────────────────────────────
const anBotaoDe = c => c.nextElementSibling && c.nextElementSibling.querySelector("[data-a=responder]");   // o Responder do próprio campo
const anLimpar = ch => { _anRas.delete(ch); _anAlvo.delete(ch); _anRq.delete(ch); };
function anAbrirCampo(c){ c.hidden = false; _anRas.has(c.dataset.ras) || _anRas.set(c.dataset.ras, ""); c.querySelector("input").focus(); const b = anBotaoDe(c); if(b) b.hidden = true; }
function anFecharCampo(c){ anLimpar(c.dataset.ras); _anFoco = null; c.hidden = true; c.querySelector("input").value = ""; const b = anBotaoDe(c); if(b){ b.hidden = false; b.focus(); } }
const anRepintar = k => { repintaExt(k); pcliMontar(); };
async function anReagendar(casoId, id, d){
  const k = D.casoPorId.get(casoId); if(!k) return;
  if(!_TQ.has(casoId)) await tqCarregar(k);
  const r = ((_TQ.get(casoId)||{}).abertas||[]).find(x=>String(x.id)===String(id) || (x.ids||[]).includes(id)) || (anTarefas(k).find(t=>t.sem && t.id===id)||{}).r; if(!r) return;
  const antes = r.lembrar_em; let av = null;
  if(antes===d) return aviso(`A tarefa já está para ${fmtBarra(d)}: escolha outra data`);
  _anReag.delete(id);
  await extReagendar({_it: tqItem(k, r)}, d, ()=>tqApagarAviso(av));
  if(antes!==r.lembrar_em) av = tqAvisarAutor(k, r, `🗓 ${(eu.nome||"").split(" ")[0]} mudou a tarefa de ${(D.cliPorId.get(k.cliente_id)||{}).nome||"cliente"} de ${fmtBarra(antes)} para ${fmtBarra(d)}: ${String(r.desc||"").slice(0,120)}`);
  await tqCarregar(k); pcliMontar();
}
// F1392 · sem linha própria no banco (a do To Do e o prazo fatal anotado), quem faz é o atribuído do caso
async function anAtribuir(k, t, id){
  if(!_TQ.has(k.id)) await tqCarregar(k);
  if((t.r.ids||[]).length){ if(!await tqAtribuir(t.r, id, async ()=>{ await tqCarregar(k); anRepintar(k); })) return; }
  else {
    const antes = D.atrDoCaso.get(k.id)||[], sai = antes.includes(id), nome = anPes(id).nome;
    if(sai && antes.length===1) return aviso("A tarefa precisa de ao menos uma pessoa: marque antes quem entra");
    const u = await passarComDesfazer(k, sai ? antes.find(x=>x!==id) : id, sai ? id : null).catch(()=>null); if(!u) return aviso("Não gravou: tente de novo");
    const av = !sai && id!==eu.id ? tqAvisarAutor(k, {atribuido_por:id, andamento_id:t.andId}, `👤 ${(eu.nome||"").split(" ")[0]} atribuiu a você uma tarefa de ${(D.cliPorId.get(k.cliente_id)||{}).nome||"cliente"}${t.prazo ? ` para ${fmtBarra(t.prazo)}` : ""}`) : null;
    const pinta = async () => { await tqCarregar(k); anRepintar(k); };
    avisoDesfazer(sai ? `${nome} saiu da tarefa` : `Tarefa atribuída também a ${nome}`, async ()=>{ await u(); tqApagarAviso(av); await pinta(); }, 30000);
  }
  await tqCarregar(k); anRepintar(k);
}
// F1392 · Concluir a tarefa do To Do: o próximo passo é a data nova da mesma tarefa; sem ele, a data sai do caso e do To Do
async function anConcluirTodo(k, t, andId){
  const v = await tqPedirPasso({...t.r, desc:rotTodo(), quem:t.para}); if(!v) return;
  const it = tqItem(k, t.r);
  if(v.data){
    let undo; try{ undo = await notaNoCaso(k, "✔ "+(v.resultado || "Concluído"), andId); }catch(e){ return aviso("Não gravou: tente de novo"); }
    await extReagendar({_it:it}, v.data, undo);
  } else await extConcluir({_it:it, querySelector:()=>({value:v.resultado||""})}, andId);
  await tqCarregar(k); pcliMontar();
}
// a resposta grava ligada à anotação (responde_a); a ponte a leva ao To Do como "(P): texto"
let _anGravando = false;
async function anResponder(o, casoId, andId, txt, t){
  if(_anGravando) return false; _anGravando = true;
  try{
    if(!casoId){ const l = String(andId).replace(/^l-/, "").replace(/\++$/, ""); await o.grava(txt, l); return true; }   // lista guardada em campo: a própria tela grava e desfaz
    const k = D.casoPorId.get(casoId); if(!k) return false;
    const undo = await notaNoCaso(k, txt, andId || undefined), av = t ? tqAvisarResposta(k, t.r, txt) : null;
    anRepintar(k);
    avisoDesfazer("Resposta anotada", async ()=>{ await undo(); tqApagarAviso(av); anRepintar(k); aviso("Resposta desfeita", false); });
    return true;
  }catch(e){ aviso("Não gravou: tente de novo"); return false; }
  finally{ _anGravando = false; }
}
async function anClique(b, raiz){
  const a = b.dataset.a, ch = raiz.dataset.an, o = (_AN.get(ch)||{o:{}}).o, tq = b.closest(".an-tq"), casa = b.closest("[data-id]"), nota = b.closest(".an-nota");
  const mn = b.closest("details.tl-mais"); if(mn) mn.open = false;
  if(a.startsWith("tm-")) return tmClique(b, a, raiz);   // F1557 · o cartão da tarefa
  if(a==="tudo"){ b.textContent = b.previousElementSibling.classList.toggle("an-cl") ? "Ver tudo" : "Ver menos"; return; }
  if(a==="resps"){ const c = b.parentElement; c.querySelectorAll(":scope>[hidden]").forEach(r=>r.hidden = false); c.querySelectorAll("[data-dup]").forEach(r=>r.remove()); b.remove(); return anMedir(raiz); }
  if(a==="anteriores" || a==="recolher"){ a==="recolher" ? _anLim.delete(ch) : _anLim.set(ch, (_anLim.get(ch) || o.dias) + 10); anPintar(ch); return raiz.querySelector(".an-pe button")?.focus({preventScroll:true}); }
  if(a==="buscar"){ b.disabled = true; b.textContent = "Carregando..."; return o.buscar(); }
  if(a==="reagendar"){ const id = tq.dataset.t, r = tq.querySelector(".an-reag"); r.hidden = !r.hidden; r.hidden ? _anReag.delete(id) : _anReag.add(id);
    if(!r.hidden && !r.querySelector(".mcal")) r.insertAdjacentHTML("beforeend", miniCal(hoje(), r.dataset.p)); return b.setAttribute("aria-expanded", String(!r.hidden)); }
  if(a==="data") return anReagendar(tq.dataset.caso, tq.dataset.t, b.dataset.d);
  if(a==="responder") return anAbrirCampo((tq || nota).querySelector(":scope>.an-campo"));
  if(a==="rq"){ const ras = b.closest(".an-campo").dataset.ras, l = _anRq.get(ras) || [], id = b.dataset.p, on = !l.includes(id);
    _anRq.set(ras, on ? [...l, id] : l.filter(x=>x!==id)); const c = D.colPorId.get(id) || {};
    b.setAttribute("aria-pressed", String(on)); b.style.background = on ? c.cor : ""; b.style.color = on ? (anLum(c.cor)>.21 ? "#1b1f27" : "#fff") : ""; return; }
  // as ações sobre uma anotação ou tarefa
  const casoId = casa.dataset.caso, id = casa.dataset.id, k = D.casoPorId.get(casoId), row = _anRows.get(id);
  if(a==="copiar"){ const n = row || (_AN.get(ch).linhas()||[]).find(x=>x.id===id); return copiar(String((n||{}).texto||""), "Anotação copiada"); }
  if(a==="editar") return editarAndamento(id);
  if(a==="apagar") return apagarAndamento(id, row && row.todo_sync ? 1 : 0);
  if(a==="m-resp"){   // responder a uma das anotações do dia: o campo do bloco passa a apontar para ela
    const c = nota.querySelector(":scope>.an-campo"); if(!c) return; c.dataset.alvo = id; c.dataset.alvoCaso = casoId; _anAlvo.set(c.dataset.ras, {id, caso:casoId}); return anAbrirCampo(c); }
  if(a==="quem"){ const id = tq.dataset.t, q = tq.querySelector(".an-quem"); q.hidden = !q.hidden; q.hidden ? _anQuem.delete(id) : _anQuem.add(id); return b.setAttribute("aria-expanded", String(!q.hidden)); }
  const t = tq && k ? anTarefas(k).find(x=>x.id===tq.dataset.t) : null;
  if(a==="tq-imp"){ if(!_TQ.has(casoId)) await tqCarregar(k); await tqImportante(casoId, tq.dataset.t); return pcliMontar(); }
  if(a==="imp"){   // F1397 · na anotação que é a tarefa, a mesma estrela marca as duas
    const v = b.getAttribute("aria-pressed")!=="true"; b.disabled = true;
    if(t && !t.todo && !t.id.startsWith("fatal-") && !!t.r.importante!==v){ if(!_TQ.has(casoId)) await tqCarregar(k); await tqImportante(casoId, t.id); }
    return anMarcarPintar(k.cliente_id, {id}, v); }
  if(a==="tq-abrir") return tqAbrirTarefa(casoId, tq.dataset.t);
  if(a==="para") return t && anAtribuir(k, {...t, andId:t.andId || id || null}, b.dataset.p);
  if(a==="concluir" && t && t.todo) return anConcluirTodo(k, t, id || undefined);
  if(a==="concluir"){ if(!_TQ.has(casoId)) await tqCarregar(k); await tqConcluir(casoId, tq.dataset.t, true); return pcliMontar(); }
  if(a==="ok"){ b.disabled = true; if(!await anResponder(o, casoId, id, "Ok")) b.disabled = false; return; }
  const c = b.closest(".an-campo"), inp = c && c.querySelector("input"), txt = inp ? inp.value.trim() : "";
  const alvo = c && c.dataset.alvo || id, alvoCaso = c && c.dataset.alvoCaso || casoId;
  if(a==="tarefa" || a==="mais-tarefa"){
    if(await tarefaDaAnotacao(alvoCaso, alvo || null, _anRows.get(alvo) || null, txt ? {oque:txt} : null)===true){ if(c) anLimpar(c.dataset.ras); anRefazer(D.casoPorId.get(alvoCaso)); pcliMontar(); }
    return; }
  if(a==="enviar"){
    if(!txt) return inp.focus();
    const ras = c.dataset.ras, al = _anAlvo.get(ras), rq = _anRq.get(ras) || []; b.disabled = true; anLimpar(ras); _anFoco = null;
    if(!await anResponder(o, alvoCaso, t && !t.todo ? t.andId : alvo, txt, t)){ b.disabled = false; _anRas.set(ras, txt); if(al) _anAlvo.set(ras, al); if(rq.length) _anRq.set(ras, rq); return; }
    // quem entra primeiro, depois quem sai: a tarefa nunca fica sem ninguém
    if(t && k && rq.length){ const tt = {...t, andId:t.andId || id || null}; for(const p of rq.filter(x=>!t.para.includes(x)).concat(t.para.filter(x=>!rq.includes(x)))) await anAtribuir(k, tt, p); }
  }
}
document.addEventListener("click", e=>{
  const b = e.target.closest && e.target.closest(".anots [data-a]"), raiz = b && b.closest(".anots"); if(raiz) anClique(b, raiz);
});
