// F1242 · Plano de autonomia, lote 2 (aprovado pelo Paulo em 13.12.2026): cliente, caso e documento.
// Levar o caso a outro cliente, juntar dois cadastros, mover e renomear arquivo. Tudo grava no Histórico (F1241);
// mover e renomear revertem por ele. Levar e juntar são estruturais: administrador e gestor (podeEstrutural).

// ── busca de cliente comum às três janelas ─────────────────────────────
function gsBusca(titulo, texto, acao, excluirId){
  caixa(`<h3 style="margin:0 0 6px">${esc(titulo)}</h3><p class="meio-sub">${texto}</p>
    <input id="gs-busca" placeholder="Nome ou CPF" style="width:100%" oninput="gsBuscar(this.value)" autofocus>
    <div id="gs-res" class="esp-lista"></div>`);
  D.gsAcao = {acao, excluirId};
}
function gsBuscar(txt){
  const el = document.getElementById("gs-res"), g = D.gsAcao; if(!el || !g) return;
  const t = String(txt||"").trim();
  const cs = t.length < 3 ? [] : pesquisar(t).filter(c=>c.id!==g.excluirId && !fichaJuntada(c)).slice(0, 8);
  el.innerHTML = cs.map(c=>`<button class="esp-it" onclick="${g.acao}('${c.id}')">${esc(c.nome||"Cliente")}${c.cpf?` <span class="meio-sub">${esc(fmtCpf(c.cpf))}</span>`:""}</button>`).join("")
    || (t.length >= 3 ? `<p class="meio-sub">Nenhum cliente localizado.</p>` : "");
}

// ── caso: levar a outro cliente ────────────────────────────────────────
async function gsGravarClienteDoCaso(casoId, cliId){
  await api(`/rest/v1/casos?id=eq.${casoId}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({cliente_id:cliId})});
  await api(`/rest/v1/anexos?caso_id=eq.${casoId}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({cliente_id:cliId})}).catch(()=>{});
}
function levarCaso(casoId){
  const k = D.casoPorId.get(casoId); if(!k || !podeEstrutural()) return;
  D.gsCaso = casoId;
  gsBusca("Levar o caso a outro cliente", `O caso "${esc(tituloCaso(k))}" passa ao cliente escolhido, com andamentos, documentos e tarefas. O Histórico reverte.`, "levarCasoOk", k.cliente_id);
}
async function levarCasoOk(cliId){
  const k = D.casoPorId.get(D.gsCaso), c = D.cliPorId.get(cliId); if(!k || !c) return;
  if(!await confirmar(`Levar o caso "${tituloCaso(k)}" para ${c.nome}?`)) return;
  const de = k.cliente_id;
  try{ await gsGravarClienteDoCaso(k.id, cliId); }catch(e){ return aviso("Não foi possível levar o caso. Tente de novo."); }
  await histRegistrar("caso", k.id, "mover", {cliente_id:de}, {cliente_id:cliId}, "cliente");
  fecharCaixa(); await carregar(); montarSidebar(); abrirFicha(cliId);
  avisoDesfazer(`Caso levado a ${c.nome}.`, async()=>{ await gsGravarClienteDoCaso(k.id, de); await carregar(); montarSidebar(); abrirFicha(de); });
}
HIST_REVERTER["caso:mover"] = async h => { await gsGravarClienteDoCaso(h.registro_id, h.antes.cliente_id); await carregar(); montarSidebar(); };

// ── cadastro: juntar a outro (usa juntarFichas, F542) ──────────────────
function juntarCadastro(cliId){
  const c = D.cliPorId.get(cliId); if(!c || !podeEstrutural()) return;
  D.gsCli = cliId;
  gsBusca("Juntar a outro cadastro", `Escolha o cadastro que fica. Os casos, as anotações, os telefones e o WhatsApp de ${esc(c.nome||"")} passam para ele; nada é apagado.`, "juntarCadastroOk", cliId);
}
async function juntarCadastroOk(destId){
  const c = D.cliPorId.get(D.gsCli), d = D.cliPorId.get(destId); if(!c || !d) return;
  const n = (D.casosDoCliente.get(c.id)||[]).length;
  if(!await confirmar(`Juntar ${c.nome} em ${d.nome}?\n\nPassam ${n} caso(s), as anotações, os telefones e as conversas. O cadastro de ${c.nome} sai da pesquisa.`)) return;
  fecharCaixa();
  if(!await juntarFichas(c.id, d.id)) return;
  await histRegistrar("cliente", d.id, "fundir", {cliente_id:c.id, nome:c.nome}, {cliente_id:d.id}, "cadastro");
  await histRegistrar("cliente", c.id, "fundir", {cliente_id:c.id}, {cliente_id:d.id, nome:d.nome}, "cadastro");
  montarSidebar(); abrirFicha(d.id);
}

// ── arquivo anexado: mover a outro caso e renomear ─────────────────────
const podeArq = a => !!a && !!eu && (a.autor_id===eu.id || podeEstrutural());
function botoesArq(a){
  if(!podeArq(a)) return "";
  return `<button class="btn-mini" onclick="moverArq('${a.id}')" title="Mover este arquivo para outro caso">Mover</button>`
    + `<button class="btn-mini" onclick="renomearArq('${a.id}')" title="Trocar o nome do arquivo">Renomear</button>`
    + `<button class="btn-mini" onclick="ocultarArq('${a.id}')" title="Tira o arquivo das listas; volta pelo Ocultos ou pelo Histórico">Ocultar</button>`;
}
async function gsGravarArq(a, mudar){
  await api(`/rest/v1/anexos?id=eq.${a.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(mudar)});
  Object.assign(a, mudar);
}
function moverArq(id){
  const a = (D.anexos||[]).find(x=>x.id===id); if(!podeArq(a)) return;
  const k = D.casoPorId.get(a.caso_id), cli = (k||{}).cliente_id || a.cliente_id;
  const ks = (D.casosDoCliente.get(cli)||[]).filter(x=>x.id!==a.caso_id);
  if(!ks.length) return aviso("O cliente não tem outro caso.");
  caixa(`<h3 style="margin:0 0 6px">Mover "${esc(a.nome)}"</h3><p class="meio-sub">Escolha o caso de destino.</p>
    <div class="esp-lista">${ks.map(x=>`<button class="esp-it" onclick="moverArqOk('${a.id}','${x.id}')">${esc(rotCurtoCaso(x))}</button>`).join("")}</div>`);
}
async function moverArqOk(id, casoId){
  const a = (D.anexos||[]).find(x=>x.id===id); if(!a) return;
  const antes = {caso_id:a.caso_id};
  try{ await gsGravarArq(a, {caso_id:casoId}); }catch(e){ return aviso("Não foi possível mover. Tente de novo."); }
  await histRegistrar("documento", antes.caso_id, "mover", {id:a.id, ...antes}, {caso_id:casoId}, a.nome);
  fecharCaixa(); repintarFicha();
  avisoDesfazer("Arquivo movido.", async()=>{ await gsGravarArq(a, antes); repintarFicha(); });
}
async function renomearArq(id){
  const a = (D.anexos||[]).find(x=>x.id===id); if(!podeArq(a)) return;
  caixa(`<h3 style="margin:0 0 6px">Renomear arquivo</h3>
    <div class="form-linha"><input id="gs-nome" value="${esc(a.nome)}" style="flex:1" onkeydown="if(event.key==='Enter')renomearArqOk('${a.id}')">
    <button class="btn-mini forte" onclick="renomearArqOk('${a.id}')">guardar</button></div>`);
}
async function renomearArqOk(id){
  const a = (D.anexos||[]).find(x=>x.id===id), el = document.getElementById("gs-nome"); if(!a || !el) return;
  const nome = el.value.trim(); if(!nome || nome===a.nome) return fecharCaixa();
  const antes = {nome:a.nome};
  try{ await gsGravarArq(a, {nome}); }catch(e){ return aviso("Não foi possível renomear. Tente de novo."); }
  await histRegistrar("documento", a.caso_id, "editar", {id:a.id, ...antes}, {nome}, a.nome);
  fecharCaixa(); repintarFicha(); avisoDesfazer("Arquivo renomeado.", async()=>{ await gsGravarArq(a, antes); repintarFicha(); });
}
// o histórico do arquivo fica no caso de origem; antes = {id do arquivo, campos anteriores}
const histArq = async h => { const {id, ...antes} = h.antes||{}, a = (D.anexos||[]).find(x=>x.id===id);
  if(a) await gsGravarArq(a, antes); else await api(`/rest/v1/anexos?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(antes)});
  if(typeof repintarFicha==="function") repintarFicha(); };
HIST_REVERTER["documento:mover"] = histArq;
HIST_REVERTER["documento:editar"] = histArq;
// F1244 · Ocultar o arquivo: sai das listas da ficha (exclusão lógica) e volta pelo Ocultos ou pelo Histórico
async function ocultarArq(id){
  const a = (D.anexos||[]).find(x=>x.id===id); if(!podeArq(a)) return;
  try{ await gsGravarArq(a, {oculto:true}); }catch(e){ return aviso("Não foi possível ocultar. Tente de novo."); }
  D.anexos = D.anexos.filter(x=>x!==a); (D.anexosOcultos = D.anexosOcultos||[]).push(a);
  await histRegistrar("documento", a.caso_id, "ocultar", {id:a.id, oculto:false}, {oculto:true}, a.nome);
  fecharCaixa(); repintarFicha(); avisoDesfazer("Arquivo ocultado.", ()=>mostrarArq(a.id));
}
async function mostrarArq(id){
  await api(`/rest/v1/anexos?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({oculto:false})});
  const a = (D.anexosOcultos||[]).find(x=>x.id===id);
  if(a){ a.oculto = false; D.anexosOcultos = D.anexosOcultos.filter(x=>x!==a); (D.anexos = D.anexos||[]).unshift(a); }
  fecharCaixa(); if(typeof repintarFicha==="function") repintarFicha();
}
HIST_REVERTER["documento:ocultar"] = h => mostrarArq(h.antes.id);
function botaoOcultos(casoId){
  const n = (D.anexosOcultos||[]).filter(a=>!casoId || a.caso_id===casoId).length;
  return n ? `<button class="btn-mini" onclick="verOcultos('${casoId||""}')" title="Arquivos ocultados neste caso">Ocultos (${n})</button>` : "";
}
function verOcultos(casoId){
  const as = (D.anexosOcultos||[]).filter(a=>!casoId || a.caso_id===casoId);
  caixa(`<h3 style="margin:0 0 6px">Arquivos ocultos</h3>${as.length ? `<ul>${as.map(a=>`<li>${esc(a.nome)} <span class="meio-sub">${fmtTS(a.criado_em)}</span>
    ${podeArq(a)?`<button class="btn-mini" onclick="mostrarArq('${a.id}')">Mostrar</button>`:""}</li>`).join("")}</ul>` : `<p class="meio-sub">Nenhum arquivo oculto.</p>`}`);
}

// F1244 · Dividir o caso: caso novo do mesmo cliente, que recebe as anotações marcadas com respostas, documentos e tarefas
function dividirCaso(id){
  const k = D.casoPorId.get(id); if(!k || !podeEstrutural()) return;
  const ands = (D._andsFicha||[]).filter(a=>a.caso_id===id && !a.excluir && !a.responde_a);
  caixa(`<h3 style="margin:0 0 6px">Dividir o caso</h3>
    <p class="meio-sub">Cria um caso do mesmo cliente e leva a ele as anotações marcadas, com respostas, documentos e tarefas.</p>
    <label class="aq-campo">Título do caso novo<input id="gs-titulo" class="aq-inp" value="${esc(tituloCaso(k))}"></label>
    <div class="gs-ands" style="max-height:300px;overflow:auto">${ands.map(a=>`<label class="aq-ck" style="display:block"><input type="checkbox" data-gsand="${a.id}"> ${esc(fmtTS(a.criado_em))} · ${esc(trechoAnot(a.texto))}</label>`).join("")}</div>
    <div class="form-linha" style="margin-top:8px"><button class="btn-mini forte" style="margin-left:auto" onclick="dividirCasoOk('${id}')">Dividir</button></div>`);
}
async function gsLevarAnds(ids, casoId){
  if(!ids.length) return;
  const mudar = {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({caso_id:casoId})}, l = ids.join(",");
  await api(`/rest/v1/andamentos?id=in.(${l})`, mudar);
  await api(`/rest/v1/anexos?andamento_id=in.(${l})`, mudar).catch(()=>{});
  await api(`/rest/v1/andamento_tarefas?andamento_id=in.(${l})`, mudar).catch(()=>{});
}
async function dividirCasoOk(id){
  const k = D.casoPorId.get(id); if(!k || !podeEstrutural()) return;
  const sel = [...document.querySelectorAll("[data-gsand]:checked")].map(i=>i.dataset.gsand);
  const titulo = ((document.getElementById("gs-titulo")||{}).value||"").trim() || tituloCaso(k);
  const ids = [...sel, ...(D._andsFicha||[]).filter(a=>sel.includes(a.responde_a)).map(a=>a.id)];
  let novo;
  try{ [novo] = await api(`/rest/v1/casos`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({cliente_id:k.cliente_id, titulo, fase:k.fase, beneficio:k.beneficio||null, especie:k.especie||null, area:k.area||null})}) || [];
    if(!novo) throw new Error("sem caso");
    for(const cid of (D.atrDoCaso.get(k.id)||[])) await api(`/rest/v1/atribuicoes`,{method:"POST",headers:{Prefer:"return=minimal"},
      body:JSON.stringify({caso_id:novo.id, colaborador_id:cid})}).catch(()=>{});
    await gsLevarAnds(ids, novo.id); }
  catch(e){ return aviso("Não foi possível dividir. Tente de novo."); }
  const antes = {novo:novo.id, ids};
  await histRegistrar("caso", k.id, "dividir", antes, {caso_id:novo.id}, titulo);
  fecharCaixa(); await carregar(); montarSidebar(); casoSel = novo.id; await abrirFicha(k.cliente_id);
  avisoDesfazer("Caso dividido.", ()=>HIST_REVERTER["caso:dividir"]({registro_id:k.id, antes}));
}
HIST_REVERTER["caso:dividir"] = async h => {
  await gsLevarAnds(h.antes.ids||[], h.registro_id);
  await gravarExcluidoCaso(h.antes.novo, marcaExclusao());
  await recarregarExclusao();
};
