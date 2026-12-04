// F1022 · Excluir cadastro e caso (pedido do Paulo, 03.12.2026). Exclusão lógica: o registro ganha
// {em, quem} (clientes.campos.excluido; casos.excluido) e sai de listas e pesquisa no montarD.
// Nada se apaga do banco, nem a tarefa do To Do, as conversas do WhatsApp ou a agenda.
// Volta pelo Desfazer ou pela lista Excluídos (botão na ficha). Apenas administrador e gestor.
const podeExcluir = () => !!eu && (eu.papel==="admin" || !!eu.gestor_zap);
const marcaExclusao = () => ({em:new Date().toISOString(), quem:eu.id});
const cliExcluido = c => !!(c && c.campos && c.campos.excluido);
// separa o que foi excluído antes de montar os índices; caso de cliente excluído sai junto
function separarExcluidos(clientes, casos){
  const fora = new Set(clientes.filter(cliExcluido).map(c=>c.id));
  D.excluidos = {clientes: clientes.filter(c=>fora.has(c.id)), casos: casos.filter(k=>k.excluido && !fora.has(k.cliente_id))};
  return [clientes.filter(c=>!fora.has(c.id)), casos.filter(k=>!k.excluido && !fora.has(k.cliente_id))];
}
async function recarregarExclusao(){ await carregar(); montarSidebar(); render(); }
async function gravarExcluidoCaso(id, valor){
  await api(`/rest/v1/casos?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({excluido:valor})});
}
async function gravarExcluidoCli(c, valor){
  await gravarCamposBalcao(c, x=>{ if(valor) x.excluido = valor; else delete x.excluido; return x; });
}
async function excluirCaso(casoId){
  const k = D.casoPorId.get(casoId); if(!k || !podeExcluir()) return;
  if(!await confirmar(`Excluir o caso "${tituloCaso(k)}"?\n\nEle sai das listas e da pesquisa e fica em Excluídos, com seu nome e a data. A tarefa no To Do, o WhatsApp e a agenda não mudam.`)) return;
  try{ await gravarExcluidoCaso(k.id, marcaExclusao()); }
  catch(e){ return aviso("Não foi possível excluir o caso. Tente de novo."); }
  casoSel = null; await recarregarExclusao();
  avisoDesfazer("Caso excluído.", async()=>{ await gravarExcluidoCaso(k.id, null); await recarregarExclusao(); });
}
async function excluirCliente(cliId){
  const c = D.cliPorId.get(cliId); if(!c || !podeExcluir()) return;
  const n = (D.casosDoCliente.get(cliId)||[]).length;
  if(!await confirmar(`Excluir o cadastro de ${c.nome||"cliente"}${n?` e os ${n} caso(s) dele`:""}?\n\nEle sai das listas e da pesquisa e fica em Excluídos, com seu nome e a data. A tarefa no To Do, o WhatsApp e a agenda não mudam.`)) return;
  try{ await gravarExcluidoCli(c, marcaExclusao()); }
  catch(e){ return aviso("Não foi possível excluir o cadastro. Tente de novo."); }
  fecharCaixa(); casoSel = null; await recarregarExclusao();
  avisoDesfazer("Cadastro excluído.", async()=>{ await gravarExcluidoCli(c, null); await recarregarExclusao(); });
}
async function restaurarExcluido(tipo, id){
  const ex = D.excluidos||{clientes:[],casos:[]};
  try{
    if(tipo==="cli"){ const c = ex.clientes.find(x=>x.id===id); if(c) await gravarExcluidoCli(c, null); }
    else await gravarExcluidoCaso(id, null);
  }catch(e){ return aviso("Não foi possível restaurar. Tente de novo."); }
  fecharCaixa(); await recarregarExclusao(); aviso("Restaurado.");
}
function botaoExcluirFicha(cliId){
  if(!podeExcluir()) return "";
  return `<button class="btn-mini" onclick="excluirCliente('${cliId}')" title="Excluir este cadastro e os casos dele (volta pelo Desfazer ou por Excluídos)">Excluir<span class="sr-only"> cadastro</span></button>`
    + `<button class="btn-mini" onclick="verExcluidos()" title="Cadastros e casos excluídos, com quem excluiu e quando">Excluídos</button>`;
}
function verExcluidos(){
  const ex = D.excluidos||{clientes:[],casos:[]};
  const quem = x => { const co = D.colPorId.get(x.quem); return `${co?esc(co.nome.split(" ")[0]):"—"} · ${fmtTS(x.em)}`; };
  const linha = (tipo, id, nome, x) => `<li>${esc(nome)} <span class="meio-sub">${quem(x||{})}</span>
    <button class="btn-mini" onclick="restaurarExcluido('${tipo}','${id}')" title="Restaurar: volta às listas e à pesquisa">Restaurar</button></li>`;
  const cl = ex.clientes.map(c=>linha("cli", c.id, c.nome||"Cliente", c.campos.excluido)).join("");
  const ks = ex.casos.map(k=>linha("caso", k.id, `${(D.cliPorId.get(k.cliente_id)||{}).nome||""} · ${tituloCaso(k)}`, k.excluido)).join("");
  caixa(`<h3 style="margin:0 0 6px">Excluídos</h3>
    <h4 style="margin:8px 0 4px">Cadastros</h4>${cl?`<ul>${cl}</ul>`:`<p class="meio-sub">Nenhum.</p>`}
    <h4 style="margin:8px 0 4px">Casos</h4>${ks?`<ul>${ks}</ul>`:`<p class="meio-sub">Nenhum.</p>`}`);
}
// F1032 · Excluir nas demais telas (pedido do Paulo, 03.12.2026): apaga a linha e guarda a cópia para o Desfazer.
// lista: o array local que a tela pinta; repintar: a função que redesenha a tela.
async function excluirLinha(tabela, id, nome, lista, repintar){
  if(!await confirmar(`Excluir ${nome}?`)) return;
  let row;
  try{ [row] = await api(`/rest/v1/${tabela}?id=eq.${id}`,{method:"DELETE",headers:{Prefer:"return=representation"}}) || []; }
  catch(e){ return aviso("Não foi possível excluir. Tente de novo."); }
  const i = (lista||[]).findIndex(x=>x.id===id); if(i>=0) lista.splice(i,1);
  repintar && repintar();
  if(row) avisoDesfazer("Excluído.", async()=>{
    await api(`/rest/v1/${tabela}`,{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify(row)});
    if(lista) lista.push(row); repintar && repintar(); });
}
// Alterar um texto em caixa própria; salvar(valores) grava e repinta.
function caixaAlterar(titulo, campos, salvar){
  window._altSalvar = async()=>{
    const v = {}; campos.forEach((c,i)=>v[c.k]=document.getElementById("alt-"+i).value.trim());
    if(campos.some((c,i)=>!c.opc && !v[c.k])) return aviso("Preencha todos os campos.");
    try{ await salvar(v); }catch(e){ return aviso("Não foi possível alterar. Tente de novo."); }
    fecharCaixa(); aviso("Alterado.");
  };
  caixa(`<h3 style="margin:0 0 6px">${esc(titulo)}</h3>${campos.map((c,i)=>`<label class="meio-sub">${esc(c.rot)}</label>
    ${c.area?`<textarea id="alt-${i}" style="width:100%;min-height:120px">${esc(c.v||"")}</textarea>`:`<input id="alt-${i}" value="${esc(c.v||"")}" style="width:100%">`}`).join("")}
    <div class="form-linha"><button class="btn-rap forte" onclick="_altSalvar()" title="Salvar a alteração">Salvar</button></div>`);
}
const _patch = (tabela, id, corpo) => api(`/rest/v1/${tabela}?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(corpo)});
function alterarModeloMsg(id){
  const m = D.modelos.find(x=>x.id===id); if(!m) return;
  caixaAlterar("Alterar modelo de mensagem", [{k:"titulo",rot:"Título",v:m.titulo},{k:"texto",rot:"Texto",v:m.texto,area:true}],
    async v=>{ await _patch("modelos_mensagem", id, v); Object.assign(m, v); repintarFicha(); });
}
function alterarLead(id){
  const l = D.leads.find(x=>x.id===id); if(!l) return;
  caixaAlterar("Alterar prospecto", [{k:"nome",rot:"Nome",v:l.nome},{k:"telefone",rot:"Telefone",v:l.telefone,opc:1},{k:"beneficio_interesse",rot:"Benefício",v:l.beneficio_interesse,opc:1}],
    async v=>{ for(const k of ["telefone","beneficio_interesse"]) v[k] = v[k]||null; await _patch("leads", id, v); Object.assign(l, v); renderVendas(); });
}
// a tarefa do caso (andamento_tarefas) sai; a anotação e a tarefa do To Do não mudam
function tqExcluir(casoId, id){
  const k = D.casoPorId.get(casoId), t = D.tarefasPorCaso.get(casoId);
  excluirLinha("andamento_tarefas", id, "esta tarefa", t, ()=>k && tqCarregar(k));
}
