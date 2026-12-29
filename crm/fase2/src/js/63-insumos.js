// F1532 · INSUMOS DO ESCRITÓRIO (pedido do Paulo, 28.12.2026, com o aplicativo de compras como exemplo): a lista do que o
// escritório usa (papel, toner, café, copos, material de limpeza). Escrever um item, ou tocar em Falta, marca o que acabou
// e cria a compra como tarefa em Minhas Tarefas de quem compra, na lista "🛒 Insumos", com data de hoje. Concluir a tarefa,
// aqui no Comprado ou em Minhas Tarefas, devolve o item ao estoque (gatilho insumo_da_tarefa no banco) e fica no Histórico.
const INS_LISTA = "🛒 Insumos";
let insBusca = "", insQuem = ler("crm_ins_quem") || "";
const insAtivos = () => (D.insumos||[]).filter(i=>!i.excluido_em);
// a tarefa concluída em Minhas Tarefas vale na hora, antes de a tela reler o banco
const insFalta = i => i.situacao==="falta" && !(i.tarefa_id && (D.tarefas||[]).some(t=>t.id===i.tarefa_id && t.concluida));
const contaInsumos = () => insAtivos().filter(insFalta).length;
// devolve se algo mudou: sem novidade no banco a tela não se refaz à vista (F1551)
async function insRecarregar(){
  const antes = JSON.stringify([D.insumos||[], D.insumosMov||[]]);
  try{
    const [is, ms] = await Promise.all([todas("insumos","select=*&order=nome"), todas("insumos_mov","select=*&order=em.desc&limit=60")]);
    D.insumos = is||[]; D.insumosMov = ms||[];
  }catch(e){}
  return JSON.stringify([D.insumos||[], D.insumosMov||[]]) !== antes;
}
function insLinha(i){
  const f = insFalta(i), quem = D.colPorId.get(f ? (D.tarefas||[]).find(t=>t.id===i.tarefa_id)?.particular_de || i.responsavel_id : i.responsavel_id);
  const sub = [i.local, i.quantidade, f && i.faltou_em && "desde "+fmtBarra(dataSP(i.faltou_em)).slice(0,5), quem && (f ? "com " : "compra: ")+quem.nome.split(" ")[0]].filter(Boolean).join(" · ");
  return `<li class="cartao mtf-l ins-l" data-ins="${i.id}"><button type="button" class="mtf-o" data-ins-ed="${i.id}"><b>${esc(i.nome)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</button>
    ${f && quem ? avPz(quem.id) : ""}<button type="button" class="${f ? "btn-rap" : "btn-mini"}" data-ins-${f ? "ok" : "falta"}="${i.id}">${f ? "Comprado" : "Falta"}</button></li>`;
}
async function renderInsumos(primeira=true){
  tituloLista(INS_LISTA);
  const eq = equipeAtiva();
  if(!eq.some(c=>c.id===insQuem)) insQuem = eu.id;
  const todos = insAtivos(), b = dsa(insBusca.trim()), vis = todos.filter(i=>!b || dsa(i.nome).includes(b) || dsa(i.local||"").includes(b));
  const faltam = vis.filter(insFalta), resto = vis.filter(i=>!insFalta(i));
  const nF = todos.filter(insFalta).length;
  document.getElementById("sub-lista").textContent = nF ? `${nF} item(ns) em falta. A compra vai como tarefa a quem compra.` : "Nada em falta.";
  const ul = is => `<ul class="mtf-u">${is.map(insLinha).join("")}</ul>`;
  const nome = id => (D.colPorId.get(id)||{nome:"—"}).nome.split(" ")[0];
  const hist = (D.insumosMov||[]).slice(0,60).map(m=>{ const i = (D.insumos||[]).find(x=>x.id===m.insumo_id);
    return `<li class="ins-h"><span>${fmtBarra(dataSP(m.em)).slice(0,5)}</span><b>${esc(i ? i.nome : "item excluído")}</b><em>${m.tipo==="falta" ? "faltou" : "comprado"}${m.por ? " · "+esc(nome(m.por)) : ""}</em></li>`; }).join("");
  document.getElementById("conteudo-meio").innerHTML =
    `<div class="nova ins-nova"><input id="ins-novo" aria-label="Adicionar ou buscar item" placeholder="${celular() ? "O que falta?" : "O que está faltando? Escreva o item e tecle Enter"}" value="${esc(insBusca)}" autocomplete="off">
       <select id="ins-quem" aria-label="Quem compra" title="quem compra o item novo; o item já cadastrado vai a quem compra ele (clique no nome do item para trocar)">${eq.map(c=>`<option value="${c.id}"${c.id===insQuem ? " selected" : ""}>${esc(c.nome.split(" ")[0])}</option>`).join("")}</select>
       <button id="ins-add">Faltando</button></div>`
    + (faltam.length ? `<h3 class="mtf-h venc">Faltam<em>${faltam.length}</em></h3>${ul(faltam)}` : "")
    + (resto.length ? `<h3 class="mtf-h">Em estoque<em>${resto.length}</em></h3>${ul(resto)}` : "")
    + (!vis.length ? `<p class="mtf-mais">${b ? "Nenhum item com esse nome. Tecle Enter para incluir como faltando." : "Nenhum insumo cadastrado. Escreva o primeiro item acima."}</p>` : "")
    + (hist ? `<details class="mtf-f" data-ins-hist><summary>Histórico<em>${(D.insumosMov||[]).length}</em></summary><ul class="mtf-u ins-hu">${hist}</ul></details>` : "");
  const inp = document.getElementById("ins-novo");
  inp.oninput = ()=>{ insBusca = inp.value; const p = inp.selectionStart; renderInsumos(false); const n = document.getElementById("ins-novo"); n.focus(); n.setSelectionRange(p, p); };
  inp.onkeydown = e=>{ if(e.key==="Enter" && !e.isComposing) insIncluir(); if(e.key==="Escape"){ insBusca=""; renderInsumos(false); } };
  document.getElementById("ins-add").onclick = insIncluir;
  document.getElementById("ins-quem").onchange = e=>{ insQuem = e.target.value; guardar("crm_ins_quem", insQuem); };
  document.querySelectorAll("[data-ins-falta]").forEach(x=>x.onclick=()=>insMarcarFalta(x.dataset.insFalta));
  document.querySelectorAll("[data-ins-ok]").forEach(x=>x.onclick=()=>insComprado(x.dataset.insOk));
  document.querySelectorAll("[data-ins-ed]").forEach(x=>x.onclick=()=>insEditar(x.dataset.insEd));
  if(primeira){ const mudou = await insRecarregar(); if(mudou && visao==="insumos" && !document.querySelector("#modal .adr-modal")) renderInsumos(false); }
}
async function insIncluir(){
  const tx = (document.getElementById("ins-novo")||{}).value?.trim(); if(!tx){ document.getElementById("ins-novo")?.focus(); return aviso("Escreva o item que está faltando"); }   // F1546
  const ja = insAtivos().find(i=>dsa(i.nome)===dsa(tx));
  insBusca = "";
  if(ja){ if(!insFalta(ja)) await insMarcarFalta(ja.id, ja.responsavel_id || insQuem); else { aviso(`${ja.nome} já está em falta`); renderInsumos(false); } return; }
  try{
    const [i] = await api(`/rest/v1/insumos`,{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({nome:tx, responsavel_id:insQuem||eu.id})});
    (D.insumos = D.insumos||[]).push(i);
    await insMarcarFalta(i.id, insQuem || eu.id);
  }catch(e){ insBusca = tx; aviso("Não gravou: tente de novo"); renderInsumos(false); }
}
// Falta: a tarefa da compra nasce para quem compra o item (o novo, para o escolhido ao lado do campo) (passada por quem marcou, que continua a vê-la em Passadas a colegas)
async function insMarcarFalta(id, quem){
  const i = insAtivos().find(x=>x.id===id); if(!i) return;
  quem = quem || i.responsavel_id || insQuem || eu.id;
  try{
    const [t] = await api(`/rest/v1/tarefas`,{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({
      titulo:`Comprar ${i.nome}${i.quantidade ? ` (${i.quantidade})` : ""}`, prazo:hoje(), particular_de:quem, lista:INS_LISTA,
      passada_por: quem===eu.id ? [] : [eu.id]})});
    D.tarefas.push(t);
    const c = {situacao:"falta", tarefa_id:t.id, faltou_em:new Date().toISOString(), faltou_por:eu.id};
    await api(`/rest/v1/insumos?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(c)});
    Object.assign(i, c);
    await api(`/rest/v1/insumos_mov`,{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({insumo_id:id, tipo:"falta", por:eu.id, tarefa_id:t.id})});
    (D.insumosMov = D.insumosMov||[]).unshift({insumo_id:id, tipo:"falta", por:eu.id, em:c.faltou_em});
    avisoDesfazer(`${i.nome}: compra com ${(D.colPorId.get(quem)||{nome:"você"}).nome.split(" ")[0]}`, ()=>insDesfazerFalta(i, t));
  }catch(e){ aviso("Não gravou: tente de novo"); }
  montarSidebar(); renderInsumos(false);
}
async function insDesfazerFalta(i, t){
  try{
    await api(`/rest/v1/tarefas?id=eq.${t.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({excluida_em:new Date().toISOString()})});
    D.tarefas = D.tarefas.filter(x=>x.id!==t.id);
    await api(`/rest/v1/insumos?id=eq.${i.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({situacao:"ok", tarefa_id:null})});
    Object.assign(i, {situacao:"ok", tarefa_id:null});
    await api(`/rest/v1/insumos_mov?insumo_id=eq.${i.id}&tarefa_id=eq.${t.id}&tipo=eq.falta`,{method:"DELETE",headers:{Prefer:"return=minimal"}});
    D.insumosMov = (D.insumosMov||[]).filter(m=>!(m.insumo_id===i.id && m.tipo==="falta" && m.em===i.faltou_em));
  }catch(e){ aviso("Não desfez: tente de novo"); }
  montarSidebar(); render();
}
// Comprado: conclui a tarefa; o gatilho do banco devolve o item ao estoque e grava o Histórico
async function insComprado(id){
  const i = insAtivos().find(x=>x.id===id); if(!i) return;
  const t = (D.tarefas||[]).find(x=>x.id===i.tarefa_id);
  try{
    if(t){
      await api(`/rest/v1/tarefas?id=eq.${t.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({concluida:true, concluida_em:new Date().toISOString()})});
      Object.assign(t, {concluida:true, concluida_em:new Date().toISOString()});
    } else {   // tarefa já apagada ou fora da vista: o item volta direto
      await api(`/rest/v1/insumos?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({situacao:"ok", tarefa_id:null})});
      await api(`/rest/v1/insumos_mov`,{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({insumo_id:id, tipo:"comprado", por:eu.id})});
    }
    Object.assign(i, {situacao:"ok", tarefa_id:null});
    (D.insumosMov = D.insumosMov||[]).unshift({insumo_id:id, tipo:"comprado", por:eu.id, em:new Date().toISOString()});
    plim(); aviso(`${i.nome} de volta ao estoque`, false);
  }catch(e){ aviso("Não gravou: tente de novo"); }
  montarSidebar(); renderInsumos(false);
}
async function insEditar(id){
  const i = insAtivos().find(x=>x.id===id); if(!i) return;
  const eq = equipeAtiva();
  const v = await pedirPc(i.nome, `<label class="adr-campo"><span>Nome</span><input data-pcm="nome" required maxlength="60" value="${esc(i.nome)}"></label>
    <label class="adr-campo"><span>Onde fica</span><input data-pcm="local" maxlength="40" placeholder="Copa, limpeza, papelaria" value="${esc(i.local||"")}"></label>
    <label class="adr-campo"><span>Quanto comprar</span><input data-pcm="quantidade" maxlength="40" placeholder="2 pacotes" value="${esc(i.quantidade||"")}"></label>
    <label class="adr-campo"><span>Quem compra</span><select data-pcm="responsavel_id">${eq.map(c=>`<option value="${c.id}"${c.id===i.responsavel_id ? " selected" : ""}>${esc(c.nome)}</option>`).join("")}</select></label>
    <label class="adr-campo ins-ex"><input type="checkbox" data-pcm="excluir" value="1"> <span>Excluir o item da lista</span></label>`, "Salvar");
  if(!v) return;
  const c = v.excluir ? {excluido_em:new Date().toISOString()} : {nome:v.nome, local:v.local||null, quantidade:v.quantidade||null, responsavel_id:v.responsavel_id||null};
  try{
    await api(`/rest/v1/insumos?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(c)});
    const antes = Object.fromEntries(Object.keys(c).map(k=>[k, i[k]??null])); Object.assign(i, c);
    avisoDesfazer(v.excluir ? `${i.nome} excluído` : `${i.nome} alterado`, async ()=>{ await api(`/rest/v1/insumos?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(antes)}); Object.assign(i, antes); montarSidebar(); render(); });
  }catch(e){ aviso("Não gravou: tente de novo"); }
  montarSidebar(); renderInsumos(false);
}
