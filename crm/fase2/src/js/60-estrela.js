// ══════════════════════════════════════════════════════════════════════════
// F1397 · A ESTRELA AO LADO DO ANOTAR (pedido do Paulo, 22.12.2026, 10h42)
// ══════════════════════════════════════════════════════════════════════════
// "A estrela clicada em cima é genérica" (casos.importante, vai ao To Do) e cada anotação tem a sua: a marcada por uma pessoa
// (importante_por) acende a de cima, que diz na dica a qual anotação se refere e, no clique, lista as marcadas para retirar.
// casos.importante_por = 'anotacao' quando acendeu por anotação: só essa se apaga sozinha quando a última marca sai; a acesa à mão
// só a mão apaga. As marcas antigas e as do Claude não têm importante_por e não acendem nada.
const EST_18 = IC_ESTRELA.replace(/width="13" height="13"/, 'width="18" height="18"');
// F1398 · a estrela no canto direito de toda anotação: vazia ou cheia, um clique marca ou retira; sem ação (at), apenas o sinal da marcada
const anEstBt = (on, at) => at ? `<button type="button" class="an-imp" aria-pressed="${on}" aria-label="Importante" title="${on ? "Tirar a estrela" : "Marcar como importante"}" ${at}>${EST_18}</button>`
  : on ? `<span class="an-imp" role="img" aria-label="Importante" title="Importante">${EST_18}</span>` : "";
const anEst = (n, on = anMarcada(n)) => anEstBt(on, !anPode() ? "" : n.row.est ? `onclick="event.stopPropagation();${n.row.est}"`
  : n.casoId && !n.row.lista && !n.row.fixa && (on || (D.casoPorId.get(n.casoId)||{}).fase!=="encerrado") ? `data-a="imp"` : "");

// ── a estrela do campo ──────────────────────────────────────────────────
const _anEst = new Set();   // campos com a estrela acesa: a tela se redesenha e o campo volta como estava
function anEstBotao(ta, bt){
  const ch = String([...(ta+"|"+bt)].reduce((h, c)=>(h*31 + c.charCodeAt(0))|0, 7));
  // acesa de antes e sem texto no campo, a anotação que ela marcaria foi abandonada
  if(_anEst.has(ch) && !document.querySelector(`.an-est[data-k="${ch}"]`)) setTimeout(()=>document.querySelectorAll(`.an-est[data-k="${ch}"]`).forEach(b=>{ const t = b.closest(".an-esc").querySelector("textarea"); if(!t.value.trim()) anImpPoe(t, false); }), 60);
  return `<button type="button" class="an-est" data-k="${ch}" aria-pressed="${_anEst.has(ch)}" aria-label="Marcar esta anotação como importante" title="Importante: marcar esta anotação" onclick="event.stopPropagation();anImpPoe(this,!anImp(this))">${EST_18}</button>`;
}
const anEstDe = el => { const e = el && el.closest && el.closest(".an-esc"); return e && e.querySelector(".an-est"); };
const anImp = el => { const b = anEstDe(el); return !!b && b.getAttribute("aria-pressed")==="true"; };
function anImpPoe(el, v){
  const b = anEstDe(el); if(!b) return;
  v ? _anEst.add(b.dataset.k) : _anEst.delete(b.dataset.k);
  for(const x of new Set([b, ...document.querySelectorAll(`.an-est[data-k="${b.dataset.k}"]`)])) x.setAttribute("aria-pressed", String(v));
}
const impDe = v => v ? {importante:true, importante_por:eu.id} : {};

// F1427 · o microfone ao lado da estrela, em todo campo de anotação (Paulo, 24.12.2026): o ditado do navegador (Web Speech), o mesmo do
// WhatsApp (F479); o texto falado entra no campo e nada grava sem o Anotar. Sem o recurso no navegador, o aviso indica o microfone do teclado.
const AN_MIC = `<button type="button" class="an-mic" aria-pressed="false" aria-label="Ditar a anotação" title="Ditar: fale e toque de novo para parar; nada grava sem o Anotar" onclick="event.stopPropagation();anDitar(this)"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>`;
let _anDit = null;
function anDitar(b){
  if(_anDit){ const era = _anDit.b; try{ _anDit.r.stop(); }catch(e){} if(era===b) return; }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR) return aviso("Este navegador não faz ditado. Use o microfone do teclado do celular.");
  const t = b.closest(".an-esc").querySelector("textarea"), antes = t.value.replace(/\s+$/, ""), r = new SR();
  r.lang = "pt-BR"; r.continuous = true; r.interimResults = true;
  r.onresult = e => { let dito = ""; for(const x of e.results) dito += x[0].transcript;
    dito = dito.trim(); if(!dito) return;
    if(!antes || /[.!?]$/.test(antes)) dito = dito[0].toLocaleUpperCase("pt-BR") + dito.slice(1);   // F1426 · a frase começa com maiúscula também no ditado
    t.value = [antes, dito].filter(Boolean).join(" "); t.dispatchEvent(new Event("input", {bubbles:true})); };
  r.onerror = e => { if(e.error==="not-allowed") aviso("O navegador não liberou o microfone para o ditado"); };
  r.onend = () => { if(_anDit && _anDit.r===r) _anDit = null; b.classList.remove("gravando"); b.setAttribute("aria-pressed", "false"); };
  _anDit = {r, b}; b.classList.add("gravando"); b.setAttribute("aria-pressed", "true");
  try{ r.start(); t.focus({preventScroll:true}); }
  catch(e){ _anDit = null; b.classList.remove("gravando"); b.setAttribute("aria-pressed", "false"); aviso("Não foi possível iniciar o ditado"); }
}

// ── as marcadas de um cliente ───────────────────────────────────────────
// a anotação do caso aberto (D.sinalizados) e a guardada na ficha; a de caso encerrado continua marcada, sem acender a de cima
const IMP_CAMPOS = ["atendimento", "registros", "consideracoes"];
function marcadasDoCliente(cliId){
  const c = D.cliPorId.get(cliId)||{}, ab = new Set(ativos().filter(k=>k.cliente_id===cliId).map(k=>k.id));
  return (D.sinalizados||[]).filter(a=>a.importante && a.importante_por && !a.excluir && ab.has(a.caso_id))
    .map(a=>({id:a.id, caso:a.caso_id, autor:a.autor_id, em:a.criado_em, texto:a.texto}))
    .concat(IMP_CAMPOS.flatMap(campo=>((c.campos||{})[campo]||[]).map((n, i)=>({n, i})).filter(({n})=>n && n.importante && n.importante_por && !(n.distribuida||{}).caso_id)
      .map(({n, i})=>({campo, i, autor:n.autor_id || (D.colPorId.has(n.quem) ? n.quem : "nome:"+(n.quem||"")), em:n.em, texto:n.texto}))))
    .sort((a, b)=>String(b.em).localeCompare(String(a.em)));
}
const anMarcada = n => n.row.lista ? !!(n.row.importante && n.row.importante_por) : (D.sinalizados||[]).some(a=>a.id===n.id && a.importante && a.importante_por);
// outra pessoa pode ter marcado depois que esta tela carregou: antes de apagar ou listar, relê as do cliente
async function marcadasReler(cliId){
  const ids = ativos().filter(k=>k.cliente_id===cliId).map(k=>k.id); if(!ids.length) return;
  const ls = (await api(`/rest/v1/andamentos?select=id,caso_id,texto,origem,criado_em,autor_id,importante,importante_por,urgente&caso_id=in.(${ids.join(",")})&importante=is.true&importante_por=not.is.null&excluir=not.is.true`)||[]).filter(a=>a.importante && a.importante_por);
  D.sinalizados = [...ls, ...(D.sinalizados||[]).filter(a=>!ls.some(x=>x.id===a.id) && !(a.importante_por && ids.includes(a.caso_id)))];
}
function impNaLista(a){ D.sinalizados = (D.sinalizados||[]).filter(x=>x.id!==a.id); if(a.importante || a.urgente) D.sinalizados.unshift({...a}); }

// ── a de cima acompanha ─────────────────────────────────────────────────
async function estrelaSincronizar(cliId){
  const c = D.cliPorId.get(cliId); if(!c) return;
  const ks = ativos().filter(k=>k.cliente_id===cliId), sobra = () => { const ms = marcadasDoCliente(cliId); return x => ms.some(m=>!x || !m.caso || m.caso===x.id); };
  try{
    let tem = sobra();
    if(ks.some(k=>k.importante && k.importante_por==="anotacao" && !tem(k))){ await marcadasReler(cliId); tem = sobra(); }
    if(!ks.length){
      const x = c.campos||{};
      if(tem() && !x.importante) await gravarCamposCli(c, {importante:true, importante_por:"anotacao"});
      else if(!tem() && x.importante && x.importante_por==="anotacao") await gravarCamposCli(c, {importante:false, importante_por:null});
    }
    for(const k of ks){
      const v = tem(k); if(v ? k.importante : !(k.importante && k.importante_por==="anotacao")) continue;
      const m = {importante:v, importante_por:v ? "anotacao" : null}; await patchCaso(k.id, m); Object.assign(k, m);
    }
  }catch(e){ aviso("A anotação está gravada, mas a estrela do cliente não acompanhou: marque pela estrela do alto da ficha"); }
}
async function impGravou(cliId, and){ if(and && and.importante_por){ impNaLista(and); await estrelaSincronizar(cliId); } }
async function impSaiu(cliId, id){
  if(!(D.sinalizados||[]).some(a=>a.id===id)) return;
  D.sinalizados = D.sinalizados.filter(a=>a.id!==id); await estrelaSincronizar(cliId);
}
function estrelaPintar(cliId){
  montarSidebar(); pcliMontar();
  if(clienteAberto===cliId) repintarFicha();
  if(visao==="whatsapp") zpAtualizar(); else if(!clienteAberto || visao==="importante") render();
  document.querySelectorAll("#modal .anots").forEach(e=>anPintar(e.dataset.an));
}

// ── marcar e retirar depois de escrita ──────────────────────────────────
// r: {id} do andamento ou {campo, i} da anotação guardada na ficha
async function anMarcar(cliId, r, v){
  const c = D.cliPorId.get(cliId), por = v ? eu.id : null;
  if(r.id){
    try{ await api(`/rest/v1/andamentos?id=eq.${r.id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({importante:v, importante_por:por})}); }
    catch(e){ aviso("Não gravou: tente de novo"); return false; }
    const cs = [(D.sinalizados||[]).find(x=>x.id===r.id), _anRows.get(r.id), (D._andsFicha||[]).find(x=>x.id===r.id), (D.and30||[]).find(x=>x.id===r.id)].filter(Boolean);
    cs.forEach(x=>Object.assign(x, {importante:v, importante_por:por}));
    if(cs[0]) impNaLista(cs[0]); else await marcadasReler(cliId).catch(()=>{});
  } else {
    const antes = c.campos, ls = [...((antes||{})[r.campo]||[])], {importante, importante_por, ...n} = ls[r.i]||{}; if(!n.texto) return false;
    ls[r.i] = {...n, ...impDe(v)};
    if(!await gravarCamposCli(c, {[r.campo]:ls})){ c.campos = antes; return false; }
  }
  await estrelaSincronizar(cliId); return true;
}
async function anMarcarPintar(cliId, r, v){
  if(!await anMarcar(cliId, r, v)) return;
  estrelaPintar(cliId);
  avisoDesfazer(v ? "⭐ Anotação importante" : "Anotação sem a estrela", async ()=>{ if(await anMarcar(cliId, r, !v)) estrelaPintar(cliId); });
}
// o comando da estrela na anotação guardada na ficha
const anEstJs = (cliId, campo, n, i) => `anMarcarPintar('${cliId}',{campo:'${campo}',i:${i}},${!(n.importante && n.importante_por)})`;
// a tarefa pessoal: a estrela é a dela (tarefas.importante)
async function anMarcarTarefa(tid, i){
  const t = (D.tarefas||[]).find(x=>x.id===tid), {importante, importante_por, ...n} = ((t||{}).anotacoes||[])[i]||{}; if(!n.texto) return;
  const v = !importante_por, ls = [...t.anotacoes]; ls[i] = {...n, ...impDe(v)};
  const m = {anotacoes:ls, importante:v || (ls.some(x=>x.importante_por) && t.importante)};
  try{ await api(`/rest/v1/tarefas?id=eq.${tid}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify(m)}); }catch(e){ return aviso("Não gravou: tente de novo"); }
  Object.assign(t, m); if(visao!=="whatsapp" && !clienteAberto) render(); pcliMontar();
}

// ── a dica e a lista da estrela de cima ─────────────────────────────────
const impLinha = m => `${(q=>q.nome || "Equipe")(anPes(m.autor))} · ${anDm(anD(m.em))} · ${String(m.texto||"").replace(/\s+/g, " ").trim()}`;
// caso: na linha de um caso, apenas as dele e as gerais do cliente
function dicaEstrela(base, ms){
  if(!ms.length) return base;
  return "Importante:\n" + ms.slice(0, 3).map(m=>{ const t = impLinha(m); return t.length>110 ? t.slice(0, 109)+"…" : t; }).join("\n") + (ms.length>3 ? `\n+${ms.length-3}` : "");
}
const marcadasDoCaso = k => marcadasDoCliente(k.cliente_id).filter(m=>!m.caso || m.caso===k.id);
async function janelaMarcadas(cliId){
  const c = D.cliPorId.get(cliId), ms = marcadasDoCliente(cliId); if(!c) return;
  const varios = new Set(ms.map(m=>m.caso)).size>1;
  // com uma única marca, o Retirar dela já apaga a estrela, salvo a acesa à mão
  const aMao = ativos().some(k=>k.cliente_id===cliId && k.importante && k.importante_por!=="anotacao");
  _impJan = ms;
  caixa(`<h3 style="margin:0 0 4px">Anotações importantes</h3><p class="meio-sub" style="margin:0 0 8px">${esc(c.nome)}</p>
    <div class="anots im-ls">${ms.map((m, i)=>`<div class="an-nota im-l"><div class="an-nc"><span class="an-cab">${esc(anDia(anD(m.em)))}</span>${varios && m.caso ? `<span class="an-m">${esc(tituloCaso(D.casoPorId.get(m.caso)))}</span>` : ""}
      <button type="button" class="an-gb im-tira" onclick="impRetirar('${cliId}',${i})" aria-label="Retirar a estrela desta anotação">Retirar</button></div>${anFala({autor:m.autor, em:m.em, texto:m.texto})}</div>`).join("")}</div>
    ${ms.length>1 || aMao ? `<div class="anots im-pe"><button type="button" class="an-gb" onclick="impRetirar('${cliId}')">Retirar todas e apagar a estrela</button></div>` : ""}`);
  document.querySelectorAll("#modal .im-ls").forEach(anMedir);
}
let _impJan = [];   // as marcadas listadas na janela, na ordem da tela
async function impRetirar(cliId, i){
  const alvo = i===undefined ? _impJan : [_impJan[i]].filter(Boolean);
  document.querySelectorAll("#modal button").forEach(b=>b.disabled = true);
  for(const m of alvo) if(!await anMarcar(cliId, m, false)) return janelaMarcadas(cliId);
  if(i===undefined && !await estrelaPoe(cliId, false)) aviso("Não gravou: tente de novo");
  const resta = marcadasDoCliente(cliId).length;
  resta ? janelaMarcadas(cliId) : fecharCaixa();
  estrelaPintar(cliId);
  if(!resta) aviso(estrelaCliAcesa(cliId) ? "Anotação sem a estrela. A do cliente foi acesa à mão e continua." : "Importante removido");
}
