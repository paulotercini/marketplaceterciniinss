// ════════════════════════════════════════════════════════════════════════
// F881 · QUADRO "TAREFAS DO CASO" (plano "modelo Todoist", aprovado pelo Paulo em 29.11.2026; estudo
// https://claude.ai/artifact/A9EGDjB7jo7WamBvM1R4ws). Fica abaixo do Escrever e acima das anotações do
// Escritório. Tarefa com título em andamento_tarefas; pai_id faz a subtarefa (até três níveis).
// Tarefa com data vira tarefa própria no Microsoft To Do (ponte_subtarefas.py, na sincronização), com a
// marca "CRM · caso X · tarefa Y"; conclusão e data voltam do To Do pela mesma ponte.
// Tarefa marcada numa anotação (titulo nulo) também aparece aqui e, com data desde 01/12/2026, vai ao To Do;
// ao ganhar todo_task_id sai de tarefasAnd (o Meu Dia passa a vê-la pelo To Do).
// ════════════════════════════════════════════════════════════════════════
const TQ_NIVEIS = 3;
const _TQ = new Map();   // caso_id -> linhas

function quadroTarefas(k){
  if(!k || !k.id) return "";
  setTimeout(()=>tqCarregar(k.id), 0);
  return `<section class="tq" id="tq-${k.id}" aria-label="Tarefas do caso"><p class="tq-vazio">Carregando tarefas…</p></section>`;
}

async function tqCarregar(casoId){
  try{
    const rows = await api(`/rest/v1/andamento_tarefas?caso_id=eq.${casoId}&or=(titulo.not.is.null,and(lembrar_em.not.is.null,concluida_em.is.null))&select=*,andamentos(texto)&order=criado_em`);
    _TQ.set(casoId, (rows || []).map(r=>r.titulo ? r : {...r, titulo: tqDaAnotacao(r)}));
  }catch(e){ _TQ.set(casoId, []); }
  tqDesenhar(casoId);
}

// tarefa marcada no Escrever/Anotar (titulo nulo): mostra o texto da anotação sem o selo [PRAZO ...]
function tqDaAnotacao(r){
  const t = ((r.andamentos && r.andamentos.texto) || "").split("\n")[0].replace(/^[^\p{L}\p{N}\[]*(\[[^\]]*\]\s*)?/u, "").trim();
  return (t || "Tarefa da anotação").slice(0, 120);
}
function tqFilhas(rows, paiId){ return rows.filter(r=>(r.pai_id||null)===paiId); }
function tqContador(rows, paiId){
  const f = tqFilhas(rows, paiId);
  return f.length ? `<span class="tq-cnt" title="concluídas / total">${f.filter(r=>r.concluida_em).length}/${f.length}</span>` : "";
}
function tqDataCurta(iso){
  if(!iso) return "";
  const d = new Date(iso+"T12:00:00");
  return d.toLocaleDateString("pt-BR",{weekday:"short", day:"2-digit", month:"2-digit"}).replace(".","");
}
function tqAvatar(r){
  const co = (typeof equipeAtiva==="function" ? equipeAtiva() : []).find(c=>c.id===r.colaborador_id);
  return co ? `<span class="tq-av" style="--cor-eq:${co.cor}" title="${esc(co.nome)}">${esc(co.nome[0])}</span>` : "";
}

function tqLinhas(rows, paiId, nivel, casoId){
  return tqFilhas(rows, paiId).map(r=>{
    const feito = !!r.concluida_em;
    return `<div class="tq-row tq-n${nivel}${feito?" tq-feita":""}">
      <input type="checkbox" class="tq-ck" ${feito?"checked":""} aria-label="Concluir ${esc(r.titulo)}" onchange="tqConcluir('${casoId}','${r.id}',this.checked)">
      <span class="tq-tit">${esc(r.titulo)}</span>${tqContador(rows, r.id)}
      ${r.todo_task_id ? `<span class="tq-todo" title="também no Microsoft To Do">To Do</span>` : ""}
      <label class="tq-dt" title="data (vai ao Concluir em do To Do)">${r.lembrar_em ? tqDataCurta(r.lembrar_em) : "sem data"}
        <input type="date" value="${r.lembrar_em||""}" onchange="tqData('${casoId}','${r.id}',this.value)" aria-label="Data de ${esc(r.titulo)}"></label>
      ${tqAvatar(r)}
      ${nivel < TQ_NIVEIS && !feito ? `<button class="tq-mais" title="subtarefa" aria-label="Subtarefa de ${esc(r.titulo)}" onclick="tqNovaAbrir('${casoId}','${r.id}')">+</button>` : ""}
    </div>
    <div class="tq-nova-sub" id="tq-nova-${r.id}" hidden></div>
    ${tqLinhas(rows, r.id, nivel+1, casoId)}`;
  }).join("");
}

function tqDesenhar(casoId){
  const el = document.getElementById(`tq-${casoId}`);
  if(!el) return;
  const rows = _TQ.get(casoId) || [];
  el.innerHTML = `<div class="tq-cab"><h3>Tarefas do caso</h3>${tqContador(rows, null)}</div>
    ${tqLinhas(rows, null, 1, casoId)}
    <div class="tq-nova">${tqCampo(casoId, "")}</div>`;
}

function tqCampo(casoId, paiId){
  return `<input class="tq-in" type="text" placeholder="${paiId ? "+ Subtarefa" : "+ Tarefa"}  (ex.: Protocolar o recurso sexta)"
    aria-label="${paiId ? "Nova subtarefa" : "Nova tarefa"}" onkeydown="if(event.key==='Enter'){tqCriar('${casoId}','${paiId}',this)}"
    oninput="tqPrevia(this)"><span class="tq-previa" aria-live="polite"></span>`;
}
function tqNovaAbrir(casoId, paiId){
  const box = document.getElementById(`tq-nova-${paiId}`);
  if(!box) return;
  box.hidden = !box.hidden;
  if(!box.hidden){ box.innerHTML = tqCampo(casoId, paiId); box.querySelector("input").focus(); }
}

// data em linguagem natural: hoje, amanhã, sexta, 14/12, em 15 dias, dia 18 (no fim do texto)
const TQ_SEMANA = ["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
function tqIso(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
function tqLerData(texto, hoje = new Date()){
  const t = texto.trim(), base = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
  let m;
  if((m = t.match(/\s+(hoje)$/i))) return [t.slice(0,m.index), tqIso(base)];
  if((m = t.match(/\s+(amanh[ãa])$/i))){ base.setDate(base.getDate()+1); return [t.slice(0,m.index), tqIso(base)]; }
  if((m = t.match(/\s+em\s+(\d{1,3})\s+dias?$/i))){ base.setDate(base.getDate()+ +m[1]); return [t.slice(0,m.index), tqIso(base)]; }
  if((m = t.match(/\s+(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/))){
    let a = m[3] ? +m[3] : base.getFullYear(); if(a < 100) a += 2000;
    const d = new Date(a, +m[2]-1, +m[1]);
    if(!m[3] && d < base) d.setFullYear(a+1);
    return [t.slice(0,m.index), tqIso(d)];
  }
  if((m = t.match(/\s+dia\s+(\d{1,2})$/i))){
    const d = new Date(base.getFullYear(), base.getMonth(), +m[1]);
    if(d < base) d.setMonth(d.getMonth()+1);
    return [t.slice(0,m.index), tqIso(d)];
  }
  const ult = norm(t.split(/\s+/).pop()||"").replace(/-feira$/,"");
  const i = TQ_SEMANA.map(norm).indexOf(ult);
  if(i >= 0 && t.split(/\s+/).length > 1){
    const d = new Date(base); let n = (i - d.getDay() + 7) % 7; if(n===0) n = 7; d.setDate(d.getDate()+n);
    return [t.slice(0, t.lastIndexOf(" ")), tqIso(d)];
  }
  return [t, null];
}
function tqPrevia(inp){
  const [, d] = tqLerData(inp.value);
  inp.nextElementSibling.textContent = d ? tqDataCurta(d) : "";
}

async function tqCriar(casoId, paiId, inp){
  const [titulo, data] = tqLerData(inp.value);
  if(!titulo.trim()) return;
  const corpo = {caso_id:casoId, titulo:titulo.trim(), pai_id:paiId||null, lembrar_em:data,
                 colaborador_id:eu.id, atribuido_por:eu.id, natureza:"compromisso"};
  inp.disabled = true;
  try{
    const [r] = await api(`/rest/v1/andamento_tarefas`,{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify(corpo)});
    _TQ.get(casoId)?.push(r);
    tqDesenhar(casoId);
  }catch(e){ aviso("Não foi possível criar a tarefa.", true); inp.disabled = false; }
}

function tqDescendentes(rows, id){
  const f = tqFilhas(rows, id);
  return f.concat(...f.map(x=>tqDescendentes(rows, x.id)));
}
async function tqConcluir(casoId, id, marcar){
  const rows = _TQ.get(casoId) || [];
  const r = rows.find(x=>x.id===id); if(!r) return;
  // concluir a mãe conclui as filhas abertas; concluir todas as filhas não conclui a mãe
  const alvo = marcar ? [r, ...tqDescendentes(rows, id).filter(x=>!x.concluida_em)] : [r];
  const antes = alvo.map(x=>[x, x.concluida_em]);
  const quando = marcar ? new Date().toISOString() : null;
  alvo.forEach(x=>x.concluida_em = quando);
  tqDesenhar(casoId);
  try{
    await api(`/rest/v1/andamento_tarefas?id=in.(${alvo.map(x=>x.id).join(",")})`,{method:"PATCH",headers:{Prefer:"return=minimal"},
      body:JSON.stringify({concluida_em:quando})});
  }catch(e){ antes.forEach(([x,v])=>x.concluida_em = v); tqDesenhar(casoId); return aviso("Não foi possível gravar.", true); }
  if(marcar) avisoDesfazer(alvo.length > 1 ? `Concluída com ${alvo.length-1} subtarefa(s).` : "Tarefa concluída.", async ()=>{
    for(const [x,v] of antes){
      await api(`/rest/v1/andamento_tarefas?id=eq.${x.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({concluida_em:v})}).catch(()=>{});
      x.concluida_em = v;
    }
    tqDesenhar(casoId);
  });
}

async function tqData(casoId, id, iso){
  const r = (_TQ.get(casoId)||[]).find(x=>x.id===id); if(!r) return;
  const antes = r.lembrar_em; r.lembrar_em = iso || null; tqDesenhar(casoId);
  try{
    await api(`/rest/v1/andamento_tarefas?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({lembrar_em:r.lembrar_em})});
  }catch(e){ r.lembrar_em = antes; tqDesenhar(casoId); aviso("Não foi possível gravar a data.", true); }
}
