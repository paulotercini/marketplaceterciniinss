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
    + `<button class="btn-mini" onclick="renomearArq('${a.id}')" title="Trocar o nome do arquivo">Renomear</button>`;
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
