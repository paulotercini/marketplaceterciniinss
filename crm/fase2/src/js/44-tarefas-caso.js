// ════════════════════════════════════════════════════════════════════════
// F985 · CARTÃO "PRAZOS E TAREFAS" (artefato https://claude.ai/artifact/YGpnNchYPesyMxFyZVZ91C, aprovado pelo
// Paulo em 01.12.2026; substitui o quadro da F881). Fica abaixo do Escrever e acima dos Andamentos do Escritório.
// Apenas mostra: tarefa e prazo nascem no Escrever. Cada linha tem selo (Prazo fatal / Tarefa), data com contagem,
// responsável e "Ver", que abre a anotação de origem com a data marcada e "Ir à anotação".
// O prazo fatal é o casos.prazo com carimbo [PRAZO dd.mm.aaaa] numa anotação (F530) ou a tarefa de natureza fatal.
// Sem pendências, o cartão some; as concluídas ficam no rodapé.
// ════════════════════════════════════════════════════════════════════════
const _TQ = new Map();   // caso_id -> {abertas, feitas}

function quadroTarefas(k){
  if(!k || !k.id) return "";
  setTimeout(()=>tqCarregar(k), 0);
  // F1551 · o cartão já nasce no lugar: com o que estava à vista, se o caso já foi aberto, ou com a linha vazia. Antes ele nascia
  // oculto a cada redesenho da ficha, e o que vinha abaixo subia e descia a cada clique, até o banco responder
  const html = _TQ.has(k.id) ? tqHtml(k.id) : ehPreCaso(k) || podeGravarCaso()
    ? `<div class="tq-cab">Prazos e tarefas</div><p class="meio-sub tq-vazio" aria-busy="true">&nbsp;</p>` : "";
  return `<section class="tq" id="tq-${k.id}" aria-label="Prazos e tarefas"${html ? "" : " hidden"}>${html}</section>`;
}

async function tqCarregar(k){
  const sel = "select=*,andamentos(id,texto,criado_em,autor_id,responde_a)";
  let rows = [], fatal = null, falhou = false;
  try{
    rows = await api(`/rest/v1/andamento_tarefas?caso_id=eq.${k.id}&or=(titulo.not.is.null,lembrar_em.not.is.null)&${sel}&order=lembrar_em`) || [];
    if(k.prazo){
      const [a] = await api(`/rest/v1/andamentos?caso_id=eq.${k.id}&excluir=not.is.true&texto=like.*${encodeURIComponent(`[PRAZO ${fmt(k.prazo)}]`)}*&select=id,texto,criado_em,autor_id&order=criado_em.desc&limit=1`) || [];
      if(a && !rows.some(r=>r.natureza==="fatal" && !r.concluida_em && r.lembrar_em===k.prazo))
        fatal = {id:`fatal-${k.id}`, natureza:"fatal", lembrar_em:k.prazo, colaborador_id:a.autor_id, andamentos:a};
    }
  }catch(e){ if(modeloTf() && _TQ.has(k.id)) return; rows = []; falhou = true; }   // F1557 · sem conexão, a lista que está na tela continua
  const lin = r=>({...r, desc: r.oque || r.titulo || tqDaAnotacao(r), ids: r.ids || [], quem: r.quem || [r.colaborador_id].filter(Boolean)});
  rows = tqJuntar(rows);
  // F1009 · o "Concluir em" do Microsoft To Do (casos.todo_prazo) entra como linha própria quando nenhuma tarefa do CRM tem a mesma data
  // F1230 · a data reagendada no CRM (casos.prazo de hoje em diante, a caminho do To Do pela ponte) vale na hora; com prazo fatal
  // do CRM em casos.prazo, a data do To Do é outra e muda apenas no To Do (soTodo)
  const pzFatal = fatal || rows.some(r=>r.natureza==="fatal" && !r.concluida_em && r.lembrar_em===k.prazo);
  const dTodo = !pzFatal && k.prazo && (k.prazo>=hoje() || !emTransicaoTodo() || (modeloTf() && ((k.ronda||{}).despacho||{}).prazo===k.prazo)) ? k.prazo : emTransicaoTodo() ? k.todo_prazo : null;   // F1560 · depois da chave, a data do To Do não conta
  // F1392 · concluída no CRM: a data já saiu do caso e a do To Do sai na próxima rodada da ponte
  const baixou = !k.prazo && !!((k.ronda||{}).despacho||{}).concluido;
  const todo = (k.todo_task_id || !emTransicaoTodo()) && dTodo && !baixou && k.fase!=="encerrado" && !cobreData(k, rows, dTodo).length && !(fatal && fatal.lembrar_em===dTodo)
    ? {id:`todo-${k.id}`, natureza:"todo", lembrar_em:dTodo, soTodo:!!pzFatal, quem:[...(D.atrDoCaso && D.atrDoCaso.get(k.id)||[])], titulo:noModelo("Retorno ao caso", "Concluir em do Microsoft To Do")} : null;
  const abertas = rows.filter(r=>!r.concluida_em && r.lembrar_em).concat(fatal ? [fatal] : [], todo ? [todo] : []).map(lin)
    .sort((x,y)=>x.lembrar_em.localeCompare(y.lembrar_em) || (y.natureza==="fatal") - (x.natureza==="fatal"));
  const feitas = rows.filter(r=>r.concluida_em).map(lin).sort((x,y)=>y.concluida_em.localeCompare(x.concluida_em)).slice(0, 10);
  if(modeloTf()) ((_TQ.get(k.id)||{}).abertas||[]).forEach(a=>{   // F1557 · o colega passou a tarefa a outra pessoa: a linha é outra, e a resposta em rascunho segue com ela
    if(!a.andamento_id || abertas.concat(feitas).some(n=>n.id===a.id)) return;
    const n = abertas.find(n=>n.andamento_id===a.andamento_id && n.natureza===a.natureza && (n.papel||"executa")===(a.papel||"executa")); if(!n) return;
    tmIdTroca(a.id, n.id); const q = _pcli && _pcli.tq; if(q && q.it.tc && q.it.tc.id===a.id){ q.it.tc = q.r = n; q.it.data = n.lembrar_em; } });
  _TQ.set(k.id, {abertas, feitas, verFeitas:false, falhou});
  tqDesenhar(k.id);
  anRefazer(k);   // F1386 · as listas de anotações que mostram o caso acompanham as tarefas
  zpPrazosPintar(k.cliente_id);   // F1395 · e o cartão Prazos e tarefas do painel do WhatsApp
}

// o item que o painel e o Reagendar usam: a tarefa do CRM, o prazo fatal ou a data do caso (a linha do To Do)
function tqItem(k, r){
  const base = {k, cli:D.cliPorId.get(k.cliente_id), data:r.lembrar_em, quem:[]};
  return String(r.id).startsWith("fatal-") ? {...base, fatal:true, andId:r.andamentos && r.andamentos.id}
    : r.natureza==="todo" ? {...base, selo:k.prazo && (k.ronda||{}).despacho?.prazo===k.prazo ? "Volta à fila" : rotTodo()}
    : {...base, tc:r, fatal:r.natureza==="fatal", selo:"Tarefa"};
}
// F1107 · uma tarefa, vários atribuídos (pedido do Paulo, 06.12.2026): cada pessoa tem a sua linha em andamento_tarefas
// (é ela que leva a tarefa às listas de quem faz); o cartão junta as linhas da mesma anotação, data e natureza numa tarefa só
function tqJuntar(rows){
  const m = new Map();
  for(const r of rows){
    const ch = r.andamento_id || r.titulo ? [r.andamento_id, r.titulo, r.lembrar_em, r.natureza, r.papel, !!r.concluida_em].join("|") : r.id;
    const g = m.get(ch);
    if(g){ g.ids.push(r.id); g.quem.push(r.colaborador_id); g.importante = g.importante || !!r.importante; }
    else m.set(ch, {...r, ids:[r.id], quem:[r.colaborador_id], importante:!!r.importante});
  }
  return [...m.values()];
}
const tqFiltro = r => r.ids && r.ids.length > 1 ? `in.(${r.ids.join(",")})` : `eq.${r.id}`;
// F1107 · a estrela de cada tarefa vale para toda a equipe, como o Importante do Microsoft To Do
async function tqImportante(casoId, id){
  const q = _TQ.get(casoId), r = q && q.abertas.find(x=>x.id===id || x.ids.includes(id));
  if(!r || !r.ids.length) return;
  const v = !r.importante;
  try{ await api(`/rest/v1/andamento_tarefas?id=${tqFiltro(r)}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({importante:v})}); }
  catch(e){ return aviso("Não gravou: tente de novo"); }
  r.importante = v;
  (D.tarefasPorCaso.get(casoId)||[]).forEach(t=>{ if(r.ids.includes(t.id)) t.importante = v; });
  const k = D.casoPorId.get(casoId); if(k) await tqCarregar(k); else tqDesenhar(casoId);
  if(typeof visao!=="undefined" && visao==="importante") render();
}
function tarefaImportante(k){ return ((D.tarefasPorCaso && D.tarefasPorCaso.get(k.id))||[]).some(t=>t.importante && !t.concluida_em); }

// a anotação de origem sem o ícone e o selo [PRAZO ...] do início
function tqDaAnotacao(r){
  const t = ((r.andamentos && r.andamentos.texto) || "").replace(/^WhatsApp · [^\n]*\n/, "").split("\n")[0].replace(/^[^\p{L}\p{N}\[]*(\[[^\]]*\]\s*)?/u, "").trim();
  return (t.split(/(?<=[.;!?])\s/)[0].replace(/[.;]$/, "") || "Tarefa da anotação").slice(0, 120);   // a primeira frase
}
function tqDataLinha(iso){
  const d = new Date(iso+"T12:00:00");
  return `${iso.slice(8,10)}/${iso.slice(5,7)} · ${d.toLocaleDateString("pt-BR",{weekday:"short"}).replace(".","")}`;
}
function tqConta(iso){
  const n = Math.round((new Date(iso+"T12:00:00") - new Date(hoje()+"T12:00:00")) / 864e5);
  if(n < 0) return `<span class="tq-conta venc">Vencido há ${-n} dia${n<-1?"s":""}</span>`;
  if(n === 0) return `<span class="tq-conta venc">Hoje</span>`;
  return `<span class="tq-conta${n<=3?" urg":""}">em ${n} dia${n>1?"s":""}</span>`;
}
function tqAvatar(id){
  const co = equipeAtiva().find(c=>c.id===id);
  return co ? `<span class="tq-av" style="--cor-eq:${co.cor}" title="${esc(co.nome)}">${esc(co.inicial)}</span>` : `<span></span>`;
}

// F1342 · a linha no desenho do protótipo aprovado (pedido do Paulo, 17.12.2026): círculo de concluir, caixa do dia, o que fazer em
// negrito com "pedido por X em dd/mm" embaixo e quem faz à direita; o clique na linha abre a tarefa (Concluir, Data e Responder)
// F1395 · pw: a linha no painel do WhatsApp {abre, caso, aberto}; r.tipo e r.conta vêm prontos nas datas que não são tarefa
function tqLinha(casoId, r, feita, pw){
  const fat = r.natureza==="fatal", todo = r.natureza==="todo", k = D.casoPorId.get(casoId);
  const iso = r.lembrar_em, n = iso ? Math.round((new Date(iso+"T12:00:00") - new Date(hoje()+"T12:00:00")) / 864e5) : null;
  const venc = !feita && n!==null && n<0;
  const nome = id => ((D.colPorId.get(id)||{}).nome||"").split(" ")[0];
  // as notas do sistema (✔ resultado, ↳) e o próximo passo, que é anotação de outra tarefa, não contam como resposta
  const tfsK = D.tarefasPorCaso.get(casoId) || [];
  const resp = r.andamento_id ? (D._andsFicha||[]).filter(x=>x.responde_a===r.andamento_id && !/^(↳|✔) /.test(x.texto||"") && !tfsK.some(t=>t.andamento_id===x.id)).length : 0;
  const tipo = r.tipo || (fat ? "Prazo fatal" : todo ? noModelo("Retorno ao caso", "Microsoft To Do") : "Tarefa");
  const conta = r.conta || (feita ? "concluída" : n===null ? "sem data" : n<0 ? `vencida há ${-n} dia${n<-1?"s":""}` : n===0 ? "hoje" : `em ${n} dia${n>1?"s":""}`);
  const dica = `${tipo} · ${iso ? tqDataLinha(iso)+" · " : ""}${conta}`;
  const sub = [pw && pw.caso, venc ? `<b class="tq-venc">${conta}</b>` : !feita && n===0 ? `<b class="tq-hj">hoje</b>` : "", (fat || todo || r.tipo) && !String(r.desc||"").includes(tipo) ? `<b class="tq-tipo">${tipo}</b>` : "",
    r.atribuido_por && r.criado_em ? `pedido por ${r.atribuido_por===eu.id ? "você" : esc(nome(r.atribuido_por))} em ${fmtBarra(dataSP(r.criado_em)).slice(0,5)}` : "",
    resp ? `↳ ${resp} resposta${resp>1?"s":""}` : "", r.repetir ? "repete" : ""].filter(Boolean).join(" · ");
  const so = soAnotacao();
  // o prazo fatal concluído não reabre pelo ✓: a baixa do prazo do caso só volta pelo Desfazer do aviso (concluirDeVez)
  const circ = feita ? (podeGravarCaso() && !todo && (!so || r.quem.includes(eu.id)) && !fat ? `<button type="button" class="tq-ok feito${r.quem.includes(eu.id) ? " tf-minha" : ""}" onclick="event.stopPropagation();tqConcluir('${casoId}','${r.id}',false)" title="Desfazer a conclusão" aria-label="Desfazer a conclusão">✓</button>` : `<span class="tq-ok feito" aria-hidden="true">✓</span>`)
    : "";   // F1355 · sem o círculo de concluir na linha aberta (Paulo, 17.12.2026): conclui-se pelo painel da tarefa
  // F1351 · medidor (Meter da BoardUI): parte do tempo já consumida entre o pedido e a data; sem início conhecido, janela de 30 dias
  const ini = !feita && iso && (r.criado_em || (r.andamentos||{}).criado_em) ? dataSP(r.criado_em || r.andamentos.criado_em) : null;
  const tot = ini ? Math.max(1, Math.round((new Date(iso+"T12:00:00") - new Date(ini+"T12:00:00")) / 864e5)) : 30;
  // F1599 · régua com marcador (Paulo, 30.12.2026, variante C do protótipo): linha do pedido à data, marcador no dia de hoje; vencida fica no fim
  const fr = n===null ? 0 : Math.round(Math.min(1, Math.max(0, 1 - n/tot)) * 100);
  const med = feita || n===null ? "" : `<i class="tq-med ${{venc:"tq-med-v", perto:"tq-med-p"}[anCor(iso, fat)] || "tq-med-ok"}" style="--m:${fr}%" title="${ini ? `pedido em ${fmtBarra(ini).slice(0,5)} · ` : ""}prazo ${fmtBarra(iso).slice(0,5)} · ${n<0 ? `vencida há ${-n} dia${n<-1?"s":""}` : n===0 ? "vence hoje" : `faltam ${n} de ${tot} dias`}" aria-hidden="true"><span class="tq-med-r"></span><span class="tq-med-d"><span>${ini ? fmtBarra(ini).slice(0,5) : ""}</span><span>${fmtBarra(iso).slice(0,5)}</span></span></i>`;
  const abre = feita ? "" : pw ? pw.abre : r.soTodo ? `window.open('${escJs(linkTodo(k))}','_blank','noopener')` : `tqAbrir('${casoId}','${r.id}',this)`;
  return `<div class="tq-it tq-l3${feita?" tq-feita":""}${fat?" pzc-c-fatal":""}${venc?" tq-vencida":""}${!feita && n===0?" tq-hoje":""}${!feita && n!==null && n>0 && n<=3?" tq-urg":""}" data-tq="${r.id}"${abre ? ` onclick="${abre}" title="${pw ? "Ver do que se trata e a atribuição" : r.soTodo ? "Abrir a tarefa no Microsoft To Do" : "Abrir a tarefa"}"` : ""}>
    ${circ}
    <span class="tq-dia${iso?"":" tq-sem"}" title="${esc(dica)}">${iso ? `<b>${iso.slice(8,10)}</b><small>${mesCurtoAno(iso)}</small>` : "<small>sem data</small>"}<span class="sr-only">${esc(dica)}</span></span>
    ${/* a descrição é o botão da linha (teclado e leitor de tela); o clique em qualquer ponto da linha chega a ela pelo onclick da linha */""}<${abre ? `button type="button"${pw ? ` aria-expanded="${!!pw.aberto}"` : ""}` : "span"} class="tq-dsc"><b title="${esc(r.desc)}">${esc(r.desc)}</b>${sub ? `<small>${sub}</small>` : ""}${med}</${abre ? "button" : "span"}>
    <span class="tq-avs">${r.quem.map(tqAvatar).join("")}${!feita && r.ids.length ? `<button type="button" class="tq-imp${r.importante?" on":""}" onclick="event.stopPropagation();tqImportante('${casoId}','${r.id}')" title="${r.importante ? "Importante: clique para tirar" : "Marcar como importante"}" aria-label="Importante" aria-pressed="${!!r.importante}">${IC_ESTRELA}</button>` : ""}</span>
  </div>`;
}

// F1520 · o lembrete automático da DCB no cartão (Paulo, 28.12.2026): calculado de casos.dcb, acompanha a data se ela mudar e some
// com a prorrogação pedida. Com os 15 dias em curso vira prazo fatal, com fim na véspera da DCB. O clique leva à aba Lembretes
function tqLembreteDcb(k){
  const pr = k && k.dcb && k.dcb>hoje() && prorrogarEm(k); if(!pr) return null;
  const aberta = pr<hoje() || (pr===hoje() && prorrogCoberta(k));   // F1553 · com tarefa que já cobra, a véspera   // F1548 · no dia em que a janela abre, o lembrete é de hoje, como no Meu Dia e nos Lembretes
  return {id:`dcb-${k.id}`, natureza:aberta ? "fatal" : "lembrete", tipo:aberta ? "Prazo fatal" : "Lembrete", lembrar_em:aberta ? somaDias(k.dcb, -1) : pr, ids:[],
    desc:`Pedir a prorrogação (DCB ${fmtBarra(k.dcb)})`, quem:[...((D.atrDoCaso && D.atrDoCaso.get(k.id))||[])]};
}
function tqDesenhar(casoId){
  const el = document.getElementById(`tq-${casoId}`);
  if(!el || !_TQ.has(casoId)) return;
  const html = tqHtml(casoId);
  el.hidden = !html;
  if(html) el.innerHTML = html;
}
function tqHtml(casoId){
  const q = _TQ.get(casoId);
  const lembDcb = tqLembreteDcb(D.casoPorId.get(casoId));
  const abertas = lembDcb ? [...q.abertas, lembDcb].sort((x,y)=>x.lembrar_em.localeCompare(y.lembrar_em)) : q.abertas;
  const pc = ehPreCaso(D.casoPorId.get(casoId));   // F1171 · no caso em formação o cartão fica à vista, mesmo vazio
  if(!abertas.length && !pc && !podeGravarCaso()) return "";   // F1254 · com o + Tarefa, o cartão fica à vista em todo caso para quem grava
  return `<div class="tq-cab">Prazos e tarefas <span class="tq-n">${abertas.length}</span></div>
    ${abertas.map(r=>tqLinha(casoId, r, false, r===lembDcb ? {abre:"abaAtiva=5;repintarFicha()"} : null)).join("") || `<p class="meio-sub tq-vazio">Nenhum prazo ou tarefa em aberto.</p>`}
    ${q.verFeitas ? q.feitas.map(r=>tqLinha(casoId, r, true)).join("") : ""}
    ${q.feitas.length ? `<div class="tq-rod"><button type="button" class="tq-link" onclick="tqFeitas('${casoId}')">${q.verFeitas ? "ocultar concluídas" : `ver concluídas (${q.feitas.length})`}</button></div>` : ""}`;
}
// F1180 · o caso em formação ganha o Tarefa do cartão; F1254 · + Tarefa em todo caso; F1285 · prazo fatal, repetir e providências.
// F1342 · a mesma janela da tarefa da anotação, no desenho do protótipo: sem anotação, a tarefa vira a anotação do caso
function novaTarefaPreCaso(casoId){ return tarefaDaAnotacao(casoId, null); }
// F1228 · o caso de incapacidade encerrado que segue em acompanhamento (documento médico, nova providência): o caso fica
// encerrado e nasce um pré-caso ligado a ele (de_caso), com a tarefa na data; o cliente volta a ativo. A tarefa não vai
// ao To Do (ao_todo falso): a tarefa do caso anterior segue a única do cliente lá
async function acompanharCaso(casoId){
  const k = D.casoPorId.get(casoId), c = k && D.cliPorId.get(k.cliente_id); if(!c || !podeGravarCaso()) return;
  const v = await pedirPc("Acompanhar após o encerramento", `<p class="meio-sub">O caso fica encerrado; nasce um pré-caso ligado a ele, com a providência na data.</p>
    <label>Providência <input type="text" data-pcm="prov" maxlength="160" required placeholder="ex.: conferir se o médico forneceu o relatório"></label>
    <label>Data <input type="date" data-pcm="data" min="${hoje()}" required></label>`, "Acompanhar");
  if(!v) return;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v.data||"")) return aviso("Informe a data");
  const id = "pc_"+Date.now().toString(36);
  if(!await gravarPrecasos(c.id, [...precasosDe(c), {id, especie:k.beneficio||"", natureza:"", marc:{}, honorarios:"", quem:eu.id, em:hoje(),
    de_caso:k.id, acomp:{data:v.data, providencia:v.prov}}])) return;
  const pc = precasosDe(c).find(p=>p.id===id), cid = pc && pc.caso_id;
  if(!cid) return aviso("Pré-caso criado, mas sem a tarefa: crie-a no pré-caso");
  let and;
  try{
    [and] = await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({caso_id:cid, autor_id:eu.id, texto:`${v.prov} (acompanhamento do caso ${String(k.id).slice(0,8)}, encerrado)`, ao_todo:false})}) || [];
    const [tf] = await api(`/rest/v1/andamento_tarefas`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({andamento_id:and.id, caso_id:cid, colaborador_id:eu.id, atribuido_por:eu.id, lembrar_em:v.data, natureza:"compromisso"})}) || [];
    tarefaNaMemoria(tf);
  }catch(e){
    if(and) await api(`/rest/v1/andamentos?id=eq.${and.id}`,{method:"DELETE"}).catch(()=>{});
    return aviso("Pré-caso criado, mas a tarefa não gravou: crie-a no pré-caso");
  }
  try{ const enc={...(k.encerramento||{}), acompanha:true, acompanha_pc:id}; await patchCaso(k.id, {encerramento:enc}); k.encerramento=enc; }catch(e){}   // F1229
  aviso(`Acompanhamento aberto: ${fmtBarra(v.data)}`, false);
  montarSidebar(); if(clienteAberto===c.id) repintarFicha();
}
// F990 · Concluir na linha, com desfazer; o prazo fatal do caso segue a janela do Cumprido, e a tarefa que repete, a regra dela
const _tqConcluindo = new Set();   // o clique duplo no círculo não conclui duas vezes
async function tqConcluir(casoId, id, feita, jaAnotou, pronto){
  if(String(id).startsWith("fatal-")) return janelaPrazoCumprido(casoId);
  const k = D.casoPorId.get(casoId), q = _TQ.get(casoId), r = q && q.abertas.concat(q.feitas).find(x=>x.id===id || (x.ids||[]).includes(id));
  // F1259 · a conclusão pede o resultado (opcional, vira anotação) e o próximo passo (Paulo, 14.12.2026)
  let passo = null;
  if(feita && r && !r.repetir && k && r.natureza!=="todo" && r.natureza!=="fatal"){
    passo = pronto || await tqPedirPasso(r, jaAnotou);
    if(!passo) return;
  }
  const volta = !feita && k && r && r.natureza!=="fatal";   // F1564 · a tarefa nova ou reaberta não apaga a data que está apenas no To Do
  if(modeloTf() && k && (volta || (passo && passo.data)) && !await tmGuardaTodo(k, volta && !r.titulo ? r.lembrar_em : null)) return;
  const grava = async v => {
    // F1107 · a tarefa é uma só: quem concluir conclui para todos os atribuídos, como no Microsoft To Do
    await api(`/rest/v1/andamento_tarefas?id=${r ? tqFiltro(r) : "eq."+id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({concluida_em:v})});
    // a cópia da ficha (D.tarefasFicha) acompanha: o concluirDeVez lê a de lá e não concluiria de novo a tarefa reaberta
    [...(D.tarefasPorCaso.get(casoId)||[]), ...(D.tarefasFicha||[])].forEach(t=>{ if(t.id===id || (r && r.ids.includes(t.id))) t.concluida_em = v; });
    if(k) await tqCarregar(k);
    // F1338 · concluída pelo círculo: a linha sai do Meu Dia e o selo sob a anotação passa a ✔
    if(clienteAberto) repintarFicha(); else if(document.querySelector(".md-lista")) render();
  };
  try{
    // F1338 · na que repete, quem clica conclui a própria linha da rodada; F1342 · o prazo fatal conclui pelo mesmo núcleo do Meu Dia
    // (concluirDeVez), que baixa o prazo do caso e devolve o caso à lista de onde veio, com Desfazer
    if(feita && r && (r.repetir || r.natureza==="fatal")){ if(_tqConcluindo.has(r.id)) return; _tqConcluindo.add(r.id);
      try{ const alvo = r.ids[r.quem.indexOf(eu.id)] || r.ids[0] || id;
        // o concluirDeVez procura a linha na memória; a do cartão vem do banco (criada em outra sessão, ainda fora da memória): traz antes
        const naMem = i => (D.tarefasFicha||[]).some(x=>x.id===i) || [...(D.tarefasPorCaso||new Map()).values()].flat().some(x=>x.id===i);
        const faltam = r.ids.filter(i=>!naMem(i));
        if(faltam.length) try{ (await api(`/rest/v1/andamento_tarefas?id=in.(${faltam.join(",")})&select=*`) || []).forEach(tarefaNaMemoria); }catch(e){}
        if(!naMem(alvo)) return aviso("Não encontrei a tarefa: abra o caso de novo");
        await concluirDeVez(alvo, pronto && pronto.dito || ""); if(k) await tqCarregar(k); }finally{ _tqConcluindo.delete(r.id); }   // a trava fica até a linha ser redesenhada
      if(clienteAberto) repintarFicha(); else if(document.querySelector(".md-lista")) render(); return; }
    await grava(feita ? new Date().toISOString() : null);
    // a data que não é de tarefa nenhuma (o Adiar) permanece, ainda que uma já tivesse sido concluída nesse dia; a com título não vai ao To Do
    const adia = (k && (k.ronda||{}).despacho) || {}, dona = x => !x.todo && !x.r.titulo && x.prazo===k.prazo && (!x.feita || adia.prazo!==k.prazo || new Date(x.feita)>new Date(adia.em));
    if(volta && (!k.prazo || anTarefas(k).some(dona))) await tmSegueTodo(k, k.prazo ? [k.prazo] : null).catch(()=>null);
    const extra = passo ? await tqGravarPasso(k, r, passo) : {desfaz:[], msg:""};
    if(passo && passo.desfaz) extra.desfaz.push(...passo.desfaz);   // F1557 · a resposta gravada antes de concluir sai no mesmo Desfazer
    // F1347 · o núcleo que o círculo do Meu Dia tinha (concluirDeVez): sem resultado escrito, o ✔ do que foi feito vai ao To Do;
    // a tarefa do [PRAZO] baixa o prazo do caso (F64); o "📞 Avisar" concluído marca a perícia como avisada; as menções da própria tarefa baixam
    const orig = r && (r.andamento_id || (r.andamentos && r.andamentos.id)) || null;
    if(feita && k && r){
      if(!jaAnotou && !(passo && passo.resultado)) try{
        const tx = !orig ? null : (r.andamentos && r.andamentos.texto) ?? ((D._andsFicha||[]).find(a=>a.id===orig)||{}).texto ?? textoDoAndamento(orig)
          ?? (((await api(`/rest/v1/andamentos?id=eq.${orig}&select=texto`).catch(()=>null))||[])[0]||{}).texto;
        const feito = r.natureza==="lembrete" || r.papel==="revisa" ? null : feitoDaTarefa(tx);
        extra.desfaz.push(await notaNoCaso(k, "✔ "+(feito || "Tarefa concluída"), orig));
      }catch(e){ extra.msg += " · ⚠ o ✔ não foi anotado"; }
      if(orig){
        const pa = await baixarPrazoDaTarefa({id:r.id, andamento_id:orig, caso_id:k.id, papel:r.papel}, k).catch(()=>null);
        if(pa){ extra.desfaz.push(async ()=>{ await patchCaso(k.id, pa).catch(()=>{}); Object.assign(k, pa); });
          extra.msg += ` · ⏰ prazo fatal de ${fmt(pa.prazo)} baixado junto`; montarSidebar(); }
        const avP = await avisoPelaTarefa({andamento_id:orig, caso_id:k.id}).catch(()=>null);
        if(avP){ extra.desfaz.push(()=>desfazerAvisoDoEvento(avP)); extra.msg += ` · ${(avP.e.tipo||"perícia").toLowerCase()} de ${fmt(dataSP(avP.e.data_hora)).slice(0,5)} avisada`; montarSidebar(); }
        if((r.quem||[]).includes(eu.id)){ await baixarMencoes([orig]).catch(()=>{}); montarSidebar(); }
      }
      const seg = await tmSegueTodo(k, [r.lembrar_em, r.todo_lembrar]).catch(()=>null); if(seg) extra.desfaz.push(seg);   // F1564
      if(clienteAberto) repintarFicha();
    }
    const av = feita && r && k ? tqAvisarAutor(k, r, `✔ ${(eu.nome||"").split(" ")[0]} concluiu a tarefa de ${(D.cliPorId.get(k.cliente_id)||{}).nome||"cliente"}: ${String(r.desc||"").slice(0,120)}${passo && (passo.resultado || passo.dito) ? ` · ${(passo.resultado || passo.dito).slice(0,120)}` : ""}${passo && passo.data ? ` · próximo passo em ${fmtBarra(passo.data)}` : ""}`) : null;
    if(feita) avisoDesfazer((modeloTf() && r ? `${tmNome({r})}: tarefa concluída.${tmNaoMudam(k, r.id)}` : "Tarefa concluída")+extra.msg, async ()=>{
      for(const f of extra.desfaz) await f().catch(()=>{});
      tqApagarAviso(av);
      await grava(null).catch(()=>aviso("Não foi possível desfazer")); if(extra.desfaz.length) montarSidebar(); });
  }catch(e){ aviso("Não foi possível "+(feita?"concluir":"reabrir")+": "+String(e.message||e).slice(0,80)); }
}
// F1105 · Abrir: o painel do cliente à direita, sem fechar a ficha, com a anotação que traz o prazo em destaque e o Responder
function tqAbrir(casoId, id, el){
  const k = D.casoPorId.get(casoId), r = (_TQ.get(casoId)?.abertas || []).find(x=>x.id===id);
  if(!k || !r || r.soTodo) return;
  const it = tqItem(k, r);
  fecharExt(); _ext = null;
  _pcli = {el:el||document.createElement("div"), cliId:k.cliente_id, casos:casoId, sel:"", abriu:true, volta:document.activeElement, tq:{it, r, casoId, a:r.andamentos||null}};
  pcliMontar(); setTimeout(armarVoltar, 0);
}
function tqFeitas(casoId){ const q = _TQ.get(casoId); if(q){ q.verFeitas = !q.verFeitas; tqDesenhar(casoId); } }
// marca no texto a data da tarefa ou do prazo (14/12, 14/12/2026 ou o carimbo [PRAZO 14.12.2026])
function tqMarcar(texto, iso){
  const t = esc(texto);
  if(!iso) return t;
  const d = iso.slice(8,10), m = iso.slice(5,7), a = iso.slice(0,4);
  const rx = new RegExp(`\\[PRAZO ${d}\\.${m}\\.${a}\\]|\\b0?${+d}/0?${+m}(/(${a}|${a.slice(2)}))?\\b`, "g");
  return t.replace(rx, s=>`<mark>${s}</mark>`);
}

// F1259 · a janela da conclusão: resultado em uma linha (opcional) e o próximo passo, com a mesma pessoa
// F1342 · no desenho do protótipo: "o que fazer · vale para você e Marcos", Resultado e as pílulas Nenhum, Amanhã, +7 e +30
function tqPedirPasso(r, jaAnotou){
  const nome = id => id===eu.id ? "você" : ((D.colPorId.get(id)||{}).nome||"").split(" ")[0];
  const vale = r.repetir ? "vale para a sua rodada" : (r.quem||[]).length ? `vale para ${[...new Set(r.quem)].map(nome).join(" e ")}` : "";
  const ops = [["Nenhum", ""], ["Amanhã", maisDias(1)], ["+7", maisDias(7)], ["+30", maisDias(30)]];
  return pedirPc("Concluir tarefa", `<p class="tj-org">${esc(r.desc||"Tarefa")}${vale ? ` · ${esc(vale)}` : ""}</p>
    ${jaAnotou ? "" : `<label class="tj-campo"><span class="tj-rot">Resultado (opcional)</span><input type="text" data-pcm="resultado" maxlength="300" placeholder="ex.: CNIS pedido no Meu INSS" autofocus data-enter-ok></label>`}
    <div><span class="tj-rot">Próximo passo</span><div class="tj-lin" role="group" aria-label="Próximo passo">${ops.map(([rot, d], i)=>
      `<button type="button" class="tj-pl td-px${i ? "" : " on"}" data-d="${d}" aria-pressed="${!i}" onclick="tdPasso(this)">${rot}${d ? ` · ${fmtBarra(d).slice(0,5)}` : ""}</button>`).join("")}</div>
      <input type="hidden" data-pcm="data" value=""></div>`, "Concluir", "td-jan");
}
function tdPasso(b){
  const i = document.querySelector("#modal [data-pcm=data]"); if(!i) return;
  i.value = b.dataset.d;
  document.querySelectorAll("#modal .td-px").forEach(x=>{ x.classList.toggle("on", x===b); x.setAttribute("aria-pressed", String(x===b)); });
}
// F1342 · as linhas da tarefa com o caminho de origem (contagem do uso); banco ainda sem a coluna (a migração sobe junto), grava sem ele
async function postTarefas(linhas){
  const post = ls => api(`/rest/v1/andamento_tarefas`,{method:"POST",headers:{Prefer:"return=representation"}, body:JSON.stringify(ls)});
  try{ return await post(linhas) || []; }
  catch(e){
    if(!/PGRST204|42703|does not exist|schema cache/i.test(String((e&&e.message)||e))) throw e;
    return await post(linhas.map(({caminho, oque, ...l})=>l)) || [];
  }
}
async function tqGravarPasso(k, r, v){
  const desfaz = [], partes = [];
  const origem = r.andamento_id || (r.andamentos && r.andamentos.id) || null;
  try{
    if(v.resultado){ desfaz.push(await notaNoCaso(k, "✔ "+v.resultado, origem)); partes.push("resultado anotado"); }
    if(/^\d{4}-\d{2}-\d{2}$/.test(v.data||"")){
      const [and] = await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"},
        body:JSON.stringify({caso_id:k.id, autor_id:eu.id, texto:v.oque || r.desc || "Próximo passo", ao_todo:true, ...(origem?{responde_a:origem}:{})})}) || [];
      const quem = (r.quem && r.quem.length ? r.quem : [eu.id]);
      const tfs = await postTarefas(quem.map(id=>({andamento_id:and.id, caso_id:k.id, colaborador_id:id, atribuido_por:eu.id, lembrar_em:v.data, natureza:"compromisso", caminho:"passo"})));
      tfs.forEach(tarefaNaMemoria);
      desfaz.push(async ()=>{ await api(`/rest/v1/andamentos?id=eq.${and.id}`,{method:"DELETE"});   // as tarefas saem junto (cascata)
        D.tarefasPorCaso.set(k.id, (D.tarefasPorCaso.get(k.id)||[]).filter(t=>t.andamento_id!==and.id)); });
      partes.push(`próximo passo em ${fmtBarra(v.data)}`);
    }
  }catch(e){ aviso("⚠ o próximo passo não gravou: "+String(e.message||e).slice(0,80)); }
  await tqCarregar(k);
  return {desfaz, msg: partes.length ? " · "+partes.join(" · ") : ""};
}


// ════════════════════════════════════════════════════════════════════════
// F1338 · + TAREFA EM CADA ANOTAÇÃO (pedido do Paulo, 16 e 17.12.2026; protótipo https://claude.ai/artifact/PGGfPvWGR3QuvBN2CZqd6F)
// Toda anotação do cartão Andamentos do Escritório, de qualquer autor, tem "+ Tarefa": a tarefa nasce como resposta "↳"
// da anotação (responde_a), com o texto, quem faz e a data. A ponte leva "Tarefa dd/mm → iniciais: texto" ao histórico
// da tarefa do caso no Microsoft To Do (todo_sync verdadeiro: o escrever_todo.py não a repete).
// ════════════════════════════════════════════════════════════════════════
// quem faz uma tarefa: a equipe ativa que grava no caso, sem o Claude, sem quem só lê e sem o nível 2
function pessoasQueFazem(){
  return equipeAtiva().filter(c=>c.nome!=="Todos" && c.papel!=="assistente_ia" && !(c.papel==="colaborador" && c.so_leitura===true) && (typeof nivelDe!=="function" || nivelDe(c.id)>=3));
}
const TD_MODELOS = ["Ligar para o cliente", "Pedir documento", "Protocolar", "Conferir o CNIS"];
let _tdGravando = false;
// F1342 · o dia na pílula, como no protótipo: "qui 17"
const tdSem = d => new Date(d+"T12:00:00").toLocaleDateString("pt-BR",{weekday:"short"}).replace(".","");
// F1342 · a janela da tarefa no desenho do protótipo aprovado (pedido do Paulo, 17.12.2026): pílulas claras com o dia, quem faz
// em pílulas, Mais recolhido (Importante, Prazo fatal, Repetir) e a frase em faixa verde. Serve à anotação (andId) e ao + Tarefa
// do cartão (sem anotação: a tarefa vira a anotação do caso, com as providências). a0: a anotação recém-gravada fora da ficha.
// p0: data e quem já escolhidos em outra porta (Anotar do WhatsApp), para a janela abrir com eles; devolve true quando gravou
async function tarefaDaAnotacao(casoId, andId, a0, p0){
  const k = D.casoPorId.get(casoId); if(!k || !podeGravarCaso() || (typeof semAnotar==="function" && semAnotar()) || _tdGravando) return;
  let a = andId ? (D._andsFicha||[]).find(x=>x.id===andId) || (D.and30||[]).find(x=>x.id===andId) || (a0 && a0.id===andId ? a0 : null) : null;
  // a anotação fora da memória (a ficha recarregou entre o desenho e o clique) vem do banco, para a janela não dizer "sem anotação"
  if(andId && !a) a = ((await api(`/rest/v1/andamentos?id=eq.${andId}&select=id,texto,autor_id,criado_em,caso_id`).catch(()=>null))||[])[0] || null;
  if(andId && !a) return aviso("Não encontrei a anotação: abra o caso de novo");
  const au = a && D.colPorId.get(a.autor_id), gente = pessoasQueFazem(), pre = ehPreCaso(k);
  const atr = (D.atrDoCaso && D.atrDoCaso.get(casoId)) || [];
  const pad = p0 && gente.some(c=>c.id===p0.quem) ? p0.quem : gente.some(c=>c.id===atr[0]) ? atr[0] : eu.id;
  const rec = typeof soAnotacao==="function" && soAnotacao();   // F1386 · a recepção escolhe a data (Paulo, 21.12.2026); prazo fatal, repetição e providências seguem fora
  // na sexta e na véspera de feriado o Amanhã e o +3 caem no mesmo dia útil: fica uma pílula por data
  const ops = [["Hoje", hoje()], ["Amanhã", maisDias(1)], ["+3", maisDias(3)], ["+7", maisDias(7)]].filter((o, i, l)=>l.findIndex(x=>x[1]===o[1])===i);
  const p0d = p0 && /^\d{4}-\d{2}-\d{2}$/.test(p0.data||"") && p0.data>=hoje() ? p0.data : "";
  const dia0 = p0d || (new Date().getHours() < 20 ? hoje() : maisDias(1)), fora = !ops.some(([,d])=>d===dia0);   // fora: a data vem no Escolher
  const pl = (rot, d) => `<button type="button" class="tj-pl td-dia${d===dia0 ? " on" : ""}" data-d="${d}" aria-pressed="${d===dia0}" onclick="tdDia(this)">${rot} · ${tdSem(d)} ${+d.slice(8,10)}</button>`;
  const pv = pedirPc("Nova tarefa", `<p class="tj-org td-de">${a ? `Da anotação de ${esc(((au||{}).nome||"Equipe").split(" ")[0])}, ${fmtBarra(dataSP(a.criado_em)).slice(0,5)}` : "Sem anotação: a tarefa vira a anotação do caso"}</p>
    <label class="tj-campo"><span class="tj-rot">O que fazer</span><input type="text" data-pcm="oque" maxlength="160" required autofocus data-enter-ok value="${esc(p0 && p0.oque || (a ? tqDaAnotacao({andamentos:a}) : ""))}" placeholder="ex.: pedir CNIS atualizado" oninput="tdFrase()"></label>
    <div class="tj-lin td-mods">${TD_MODELOS.map(m=>`<button type="button" class="tj-pl" onclick="const i=document.querySelector('[data-pcm=oque]');i.value=this.textContent;i.focus();tdFrase()">${m}</button>`).join("")}</div>
    <div><span class="tj-rot">Atribuído a</span><div class="tj-lin tq-quem" role="group" aria-label="Atribuído a">${gente.map(co=>`<label class="tj-pl"><input type="checkbox" class="sr-only" data-pcm="quem" value="${co.id}"${co.id===pad?" checked data-pad":""} onchange="tdQuem(this)">${esc(co.nome.split(" ")[0])}</label>`).join("")}</div></div>
    <div><span class="tj-rot">Concluir em</span><div class="tj-lin" role="group" aria-label="Concluir em">${ops.map(([r,d])=>pl(r,d)).join("")}<button type="button" class="tj-pl tj-outra${fora ? " on" : ""}" aria-pressed="${fora}" onclick="tdOutra(this)">Escolher</button>
      <input type="date" class="tj-data" data-pcm="data" min="${hoje()}" value="${dia0}" required${fora ? "" : " hidden"} aria-label="Data da tarefa" onchange="tdDiaEscolhido(this)"></div></div>
    <details class="tj-mais"><summary>Mais</summary><div class="tj-lin">
      <label class="tj-ck"><input type="checkbox" data-pcm="imp" value="1"> Importante</label>
      ${rec ? "" : `${pre || a ? "" : `<label class="tj-ck"><input type="checkbox" data-pcm="fatal" value="1" onchange="document.getElementById('tq-rep').disabled=this.checked"> Prazo fatal</label>`}
      <label class="tj-ck">Repetir <select id="tq-rep" data-pcm="rep">${REPETIR_OPC.map(([c,t])=>`<option value="${c}">${esc(t)}</option>`).join("")}</select></label>`}</div>
      ${a || rec ? "" : `<div class="tq-provs"><span class="tj-rot">Providências</span>${[1,2,3].map(i=>`<div class="tq-prov"><input type="text" data-pcm="prov${i}" maxlength="160" aria-label="Providência ${i}" placeholder="providência ${i}"><input type="date" data-pcm="prov${i}d" min="${hoje()}" aria-label="Data da providência ${i}"></div>`).join("")}</div>`}</details>
    <p class="tj-viva td-frase" aria-live="polite"></p>`, "Criar", "td-jan");
  tdFrase();
  const v = await pv;
  if(!v) return;
  const data = v.data, quem = (v.quem||"").split(",").filter(Boolean), oque = (v.oque||"").trim();
  const recusa = m => (aviso(m), {recusa:m});   // o WhatsApp repete o motivo no aviso dele, que vem por cima deste
  if(!quem.length) return recusa("Escolha a pessoa em Atribuído a");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(data||"") || data < hoje()) return recusa("Escolha uma data de hoje em diante");
  const provs = [1,2,3].map(i=>({txt:v["prov"+i]||"", d:v["prov"+i+"d"]||""})).filter(p=>p.txt);
  if(provs.some(p=>!/^\d{4}-\d{2}-\d{2}$/.test(p.d))) return recusa("Informe a data de cada providência");
  // o prazo fatal nasce só na tarefa sem anotação, porque o carimbo [PRAZO] precisa abrir o texto da anotação (RX_PRAZO_AND)
  const fatal = !pre && !andId && v.fatal==="1", repetir = fatal ? null : regraRepetir(v.rep||"");
  const carimbo = fatal ? `⏰ [PRAZO ${fmt(data)}] ` : "";
  _tdGravando = true;
  let f;
  try{
    // com anotação: a tarefa é a resposta "↳" (todo_sync: a ponte leva a linha ao To Do); sem ela, a tarefa é a anotação (F1022, ao To Do)
    [f] = await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify(andId ? {caso_id:casoId, autor_id:eu.id, texto:`↳ ${carimbo}${oque}`, responde_a:andId, todo_sync:true}
        : {caso_id:casoId, autor_id:eu.id, texto:carimbo+oque, ao_todo:true})}) || [];
    const tfs = await postTarefas(quem.map(id=>({andamento_id:f.id, caso_id:casoId, colaborador_id:id, atribuido_por:eu.id, lembrar_em:data,
      natureza:fatal ? "fatal" : "compromisso", importante:v.imp==="1", caminho:"tarefa", ...(repetir ? {repetir} : {})})));
    tfs.forEach(tarefaNaMemoria);
  }catch(e){
    if(f) await api(`/rest/v1/andamentos?id=eq.${f.id}`,{method:"DELETE"}).catch(()=>{});   // sem a tarefa, a anotação que nasceu para ela sai também
    _tdGravando = false;
    return recusa("Não gravei a tarefa: tente de novo");
  }
  _tdGravando = false;
  const antes = fatal ? {prazo:k.prazo||null, fase:k.fase, mover_para:k.mover_para||null, ronda:k.ronda||null} : null;   // para o Desfazer
  if(fatal) await marcarTarefaComPrazo(casoId, data);
  // F990 · cada providência é resposta da tarefa, com tarefa própria para quem faz
  const gIds = [];
  for(const p of provs) try{
    const [g] = await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({caso_id:casoId, autor_id:eu.id, texto:`↳ ${p.txt}`, responde_a:f.id, todo_sync:true})});
    gIds.push(g.id);
    for(const id of quem) tarefaNaMemoria(await criarTarefa({andamento_id:g.id, caso_id:casoId, colaborador_id:id, atribuido_por:eu.id,
      lembrar_em:p.d, natureza:"compromisso", todo_lembrar:p.d, caminho:"tarefa"}));
  }catch(e){ aviso("⚠ uma providência não gravou: "+String(e.message||e).slice(0,80)); }
  if(Array.isArray(D._andsFicha) && clienteAberto===k.cliente_id) D._andsFicha.unshift(f);
  const nomes = quem.map(id=>((D.colPorId.get(id)||{}).nome||"").split(" ")[0]).join(" e ");
  // p0.depois: o que a porta de origem faz com a tarefa criada (o WhatsApp conclui o retorno anterior); devolve o próprio desfazer.
  // Roda antes do redesenho, para o cartão já mostrar o retorno anterior concluído
  const desfExtra = p0 && typeof p0.depois==="function" ? await p0.depois(quem).catch(()=>null) : null;
  await tqCarregar(k); repintarFicha();
  avisoDesfazer(`Tarefa para ${nomes}, ${tdSem(data)} ${fmtBarra(data).slice(0,5)}${(desfExtra && desfExtra.msg) || ""}`, async ()=>{
    const ids = [f.id, ...gIds];   // a anotação e as providências; as tarefas saem junto (cascata)
    // sem apagar a anotação, nada mais volta: o caso não sai da fila do prazo com a tarefa ainda aberta
    try{ await api(`/rest/v1/andamentos?id=in.(${ids.join(",")})`,{method:"DELETE"}); }catch(e){ return aviso("Não foi possível desfazer"); }
    if(desfExtra) await desfExtra().catch(()=>{});
    D.tarefasPorCaso.set(casoId, (D.tarefasPorCaso.get(casoId)||[]).filter(t=>!ids.includes(t.andamento_id)));
    if(Array.isArray(D._andsFicha)) D._andsFicha = D._andsFicha.filter(x=>!ids.includes(x.id));
    if(antes){ Object.assign(k, antes); await patchCaso(k.id, antes).catch(()=>aviso("O caso ficou em 🗓 Tarefas com Prazo: mova-o pela lista")); montarSidebar(); }   // o prazo fatal sai com a tarefa
    await tqCarregar(k); repintarFicha(); pcliMontar();
  });
  return true;
}
// a pílula do dia: liga uma, guarda a data e esconde o Escolher
function tdDia(b){
  const i = document.querySelector("#modal [data-pcm=data]"); if(!i) return;
  i.value = b.dataset.d; i.hidden = true; tdDiaMarcar(b); tdFrase();
}
function tdDiaMarcar(b){
  document.querySelectorAll("#modal .td-dia,#modal .tj-outra").forEach(x=>{ x.classList.toggle("on", x===b); x.setAttribute("aria-pressed", String(x===b)); });
}
function tdOutra(b){
  const i = document.querySelector("#modal [data-pcm=data]"); if(!i) return;
  tdDiaMarcar(b); i.hidden = false; i.focus(); if(i.showPicker) try{ i.showPicker(); }catch(e){}
}
function tdDiaEscolhido(i){
  const b = [...document.querySelectorAll("#modal .td-dia")].find(x=>x.dataset.d===i.value);
  tdDiaMarcar(b || document.querySelector("#modal .tj-outra")); tdFrase();
}
// F1402 · o primeiro toque em outra pessoa troca a pré-marcada (como atribuir no To Do); depois disso, cada toque soma ou tira
function tdQuem(i){
  const g = i.closest(".tq-quem");
  if(g && !g.dataset.mexeu){ g.dataset.mexeu = "1"; if(i.checked && !i.hasAttribute("data-pad")) g.querySelectorAll("[data-pcm=quem][data-pad]").forEach(x=>{ x.checked = false; }); }
  tdFrase();
}
// a frase que diz o que vai acontecer: "Amanda faz amanhã, sex 18/12, e recebe o aviso agora."
function tdFrase(){
  const el = document.querySelector(".td-frase"); if(!el) return;
  const quem = [...document.querySelectorAll("[data-pcm=quem]:checked")].map(i=>D.colPorId.get(i.value)).filter(Boolean);
  const d = (document.querySelector("[data-pcm=data]")||{}).value;
  if(!quem.length) return el.textContent = "Marque a pessoa em Atribuído a.";
  const nomes = quem.map((c, i)=>c.id===eu.id ? (i ? "você" : "Você") : c.nome.split(" ")[0]), fora = quem.filter(c=>c.id!==eu.id), outros = fora.length;
  const n = d ? Math.round((new Date(d+"T12:00:00") - new Date(hoje()+"T12:00:00")) / 864e5) : null;
  const quando = n===null ? "" : n===0 ? " hoje" : ` ${n===1 ? "amanhã, " : ""}${tdSem(d)} ${fmtBarra(d).slice(0,5)}`;
  el.textContent = `${nomes.join(" e ")} ${nomes.length>1 ? "fazem" : "faz"}${quando}${!outros ? "" : outros===quem.length ? ` e recebe${outros>1 ? "m" : ""} aviso agora` : `; ${fora.map(c=>c.nome.split(" ")[0]).join(" e ")} recebe${outros>1 ? "m" : ""} aviso agora`}.`;
}
// o painel da tarefa a partir da linha do cartão ou do selo da anotação
async function tqAbrirTarefa(casoId, tid){
  const k = D.casoPorId.get(casoId); if(!k) return;
  if(!_TQ.has(casoId)) await tqCarregar(k);
  const r = (_TQ.get(casoId)?.abertas || []).find(x=>x.id===tid || (x.ids||[]).includes(tid));
  if(r) tqAbrir(casoId, r.id);
}
// quem pediu a tarefa fica sabendo da resposta, da conclusão e da data nova (pela caixa de menções)
function tqAvisarAutor(k, r, texto){
  const de = r && r.atribuido_por;
  if(!de || de===eu.id || !k) return null;
  return api(`/rest/v1/mencoes`,{method:"POST",headers:{Prefer:"return=representation"}, body:JSON.stringify({de_id:eu.id, para_id:de, caso_id:k.id,
    ...(r.andamento_id ? {andamento_id:r.andamento_id} : {}), texto:String(texto).slice(0,400)})}).then(x=>(x&&x[0]||{}).id||null).catch(()=>null);
}
// o Desfazer da conclusão ou da data retira o aviso que ficou sem valor
// F1338 · a resposta na tarefa avisa quem pediu; quem já mencionou o autor (@Nome) não gera o segundo aviso
function tqAvisarResposta(k, r, txt){
  const au = ((D.colPorId.get(r.atribuido_por)||{}).nome||"").split(" ")[0];
  if(au && new RegExp("@"+au.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(?![\\p{L}\\d])","iu").test(txt)) return null;
  return tqAvisarAutor(k, r, `↩ ${(eu.nome||"").split(" ")[0]} respondeu na tarefa de ${(D.cliPorId.get(k.cliente_id)||{}).nome||"cliente"}: ${txt.slice(0,200)}`);
}
async function tqApagarAviso(p){
  const id = await p; if(id) api(`/rest/v1/mencoes?id=eq.${id}`,{method:"DELETE",headers:{Prefer:"return=minimal"}}).catch(()=>{});
}

// F1342 · etapa 2 (protótipo aprovado): o Atribuir a e o Próximo passo saem do Escrever depois de 04/01/2027 se a contagem
// confirmar que a equipe passou ao + Tarefa. Cada porta grava o caminho na linha da tarefa (andamento_tarefas.caminho, desde a
// versão 15.97); as tarefas antigas e as das rotinas ficam sem caminho e não contam.
const USO_ROT = {tarefa:"+ Tarefa", escrever:"Escrever (Atribuído a e Concluir em)", rapida:"Anotação rápida com data",
  whatsapp:"Retorno do Anotar no WhatsApp", passo:"Próximo passo do Concluir", conector:"Conector do Claude"};
function cfgUsoTarefas(){
  return `<div class="cfg-linha"><b>Uso das tarefas</b>
      <span class="meio-sub" id="cfg-uso-tf">Tarefas criadas por caminho nos últimos 30 dias (contadas desde a versão 15.97, de 17/12/2026), para decidir após o fim da transição a retirada do Atribuído a e do Concluir em do Escrever.</span>
      <button class="btn-rap" onclick="contarUsoTarefas()">Contar</button></div>`;
}
async function contarUsoTarefas(){
  const el = document.getElementById("cfg-uso-tf"); if(!el) return;
  el.textContent = "Contando…";
  let ts;
  // F1342 · paginado: o Supabase devolve no máximo 1000 linhas por vez
  try{ ts = await todas("andamento_tarefas", `select=andamento_id,atribuido_por,caminho,criado_em&caminho=not.is.null&criado_em=gte.${somaDias(hoje(),-30)}&natureza=neq.fatal&order=criado_em,id`) || []; }
  catch(e){ el.textContent = "Não foi possível contar agora."; return; }
  const n = {}, porPessoa = new Map(), vistos = new Set();
  // um gesto conta uma vez: os dois atribuídos da tarefa e as providências gravadas no mesmo minuto, pela mesma pessoa e porta
  for(const t of ts){
    const c = USO_ROT[t.caminho] ? t.caminho : null, g = `${c}|${t.atribuido_por}|${String(t.criado_em||"").slice(0,16)}`;
    if(!c || vistos.has(t.andamento_id) || vistos.has(g)) continue;
    vistos.add(t.andamento_id); vistos.add(g); n[c] = (n[c]||0) + 1;
    const p = porPessoa.get(t.atribuido_por) || {}; p[c] = (p[c]||0) + 1; porPessoa.set(t.atribuido_por, p);
  }
  const linha = o => Object.keys(USO_ROT).filter(c=>o[c]).map(c=>`${USO_ROT[c]} ${o[c]}`).join(" · ") || "nenhuma";
  el.innerHTML = `${esc(linha(n))}${[...porPessoa].map(([id, o])=>`<br>${esc(((D.colPorId.get(id)||{}).nome||"Sem autor").split(" ")[0])}: ${esc(linha(o))}`).join("")}`;
}
