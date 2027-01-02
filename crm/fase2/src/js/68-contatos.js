// F1606 · LISTA DE CONTATO (Paulo, 30.12.2026): uma ficha por caso ou lembrete com pendência na data da lista, com a
// mensagem pronta. O administrador confere, corrige e aprova; o envio sai um a um, só do aprovado e só com a chave ligada.
let ctLista = null, ctErro = "";
const CT_GRUPOS = [["respondida","Respondidas"],["ligar","Sem resposta: ligar"],["preparada","A aprovar"],["aprovada","Aprovadas"],["enviada","Enviadas"],["escritorio","Providência do escritório"],["resolvida","Resolvidas"],["retirada","Retiradas"]];
const ctVai = p => /^contatar/.test(p.tratamento);
const ctGrupo = p => ["resolvida","retirada","respondida"].includes(p.estado) ? p.estado
  : p.estado==="enviada" && p.ligar_em ? "ligar" : p.estado==="preparada" && !ctVai(p) ? "escritorio" : p.estado;
const ctFoneOk = p => soDig(p.para_fone).length>=10;
const ctAprovavel = p => ctGrupo(p)==="preparada" && !p.junto_de && ctFoneOk(p) && String(p.mensagem||"").trim();
// casos com prazo na data da lista que ainda não têm ficha: o cliente novo aparece aqui
function ctSemFicha(){
  const dias = new Set((ctLista||[]).map(p=>p.dia)), com = new Set((ctLista||[]).map(p=>p.caso_id));
  return D.casos.filter(k=>dias.has(String(k.prazo||"").slice(0,10)) && !k.excluido && !k.encerrado_em && k.fase!=="encerrado" && !com.has(k.id));
}
async function ctCarregar(){
  try{ ctLista = await todas("contato_pendencias", "order=dia,criado_em,id"); ctErro = ""; }
  catch(e){ ctLista = ctLista || []; ctErro = "Não foi possível carregar a lista."; }
  if(visao==="contatar") renderContatar();
}
const ctNome = p => (D.cliPorId.get(p.cliente_id)||{}).nome || "Cliente";
function ctLinha(p){
  const f = p.ficha||{}, par = p.junto_de && (ctLista||[]).find(x=>x.id===p.junto_de), g = ctGrupo(p), edita = ["preparada","aprovada"].includes(p.estado) && ctVai(p) && !par;
  const lis = a => (a||[]).length ? `<ul>${a.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>` : "";
  const bt = (estado, rot) => `<button class="btn-mini btn-sec" data-ct-id="${p.id}" data-ct-para="${estado}">${rot}</button>`;
  const alerta = !ctVai(p) || par || ctFoneOk(p) ? "" : ` · <b class="ct-falta">sem telefone</b>`;
  return `<details class="caso ct-lin" data-ct="${p.id}"><summary><b>${esc(ctNome(p))}</b> <span class="meio-sub">${esc(f.beneficio||"")}${p.para_relacao && p.para_relacao!=="proprio" ? ` · a ${esc(p.para_nome||"")} (${esc(p.para_relacao)})` : ""}${alerta}${f.duvida_paulo?` · <b class="ct-falta">decidir</b>`:""}</span></summary>
    ${p.retorno ? `<p><b>${p.estado==="preparada"?"Aviso":"Resposta"}:</b> ${esc(p.retorno).replace(/\n/g,"<br>")}</p>` : ""}
    ${f.duvida_paulo ? `<p><b>Decidir:</b> ${esc(f.duvida_paulo)}</p>` : ""}
    ${par ? `<p>Incluída na mensagem de ${esc(ctNome(par))}, enviada à mesma pessoa.</p>` : edita
      ? `<label class="ct-cp">Telefone<input data-ct-fone="${p.id}" inputmode="tel" value="${esc(foneZap(p.para_fone))}"></label>
         <label class="ct-cp">Mensagem<textarea data-ct-msg="${p.id}" rows="9">${esc(p.mensagem||"")}</textarea></label>`
      : p.mensagem ? `<p class="ct-msg">${esc(p.mensagem).replace(/\n/g,"<br>")}</p>` : ""}
    ${f.situacao ? `<p><b>Situação:</b> ${esc(f.situacao)}</p>` : ""}
    ${(f.pendencias||[]).length ? `<b>Pendências</b>${lis(f.pendencias.map(d=>d.item + (d.estado==="recebido"?" (recebido)":"") + (d.substituto?`. Alternativa: ${d.substituto}`:"")))}` : ""}
    ${f.providencia_escritorio ? `<p><b>Escritório:</b> ${esc(f.providencia_escritorio)}</p>` : ""}
    ${f.prazo ? `<p><b>Prazo:</b> ${esc(f.prazo)}</p>` : ""}
    <span class="form-linha">${edita?`<button class="btn-mini btn-sec" data-ct-salvar="${p.id}">Salvar</button>`:""}${ctAprovavel(p)&&souAdmin()?bt("aprovada","Aprovar"):""}${p.estado==="aprovada"||p.estado==="retirada"?bt("preparada","Voltar"):""}${["preparada","aprovada"].includes(p.estado)?bt("retirada","Retirar"):""}${["respondida","ligar","enviada","escritorio"].includes(g)?bt("resolvida","Resolvida"):""}<button class="btn-mini btn-sec" onclick="abrirFicha('${p.cliente_id}')">Ficha</button></span>
  </details>`;
}
function renderContatar(){
  tituloLista("Lista de contato");
  const el = document.getElementById("conteudo-meio"), sub = document.getElementById("sub-lista");
  if(!ctLista){ sub.textContent = ""; el.innerHTML = esqueletoLista(8); ctCarregar(); return; }
  const abertas = new Set([...el.querySelectorAll(".ct-lin[open]")].map(x=>x.dataset.ct));
  const ligado = cfgApp("contato_lista_ligada")==="sim", prontas = ctLista.filter(ctAprovavel), novos = ctSemFicha();
  sub.textContent = ctErro || `${ctLista.length} ficha(s) · envio ${ligado?"ligado":"desligado"}`;
  el.innerHTML = `<div class="form-linha ct-topo">${souAdmin()&&prontas.length?`<button class="btn-rap" id="ct-aprovar">Aprovar ${prontas.length}</button>`:""}${souAdmin()?`<button class="btn-mini btn-sec" id="ct-envio">${ligado?"Desligar envio":"Ligar envio"}</button>`:""}</div>`
    + (novos.length ? `<h3 class="mtf-h venc">Sem ficha<em>${novos.length}</em></h3><div class="caso">${novos.map(k=>`<button class="btn-mini" onclick="abrirFicha('${k.cliente_id}')">${esc((D.cliPorId.get(k.cliente_id)||{}).nome||"Cliente")}</button>`).join(" ")}</div>` : "")
    + (CT_GRUPOS.map(([g,rot])=>{ const ps = ctLista.filter(p=>ctGrupo(p)===g).sort((a,b)=>ctNome(a).localeCompare(ctNome(b),"pt"));
        return ps.length ? `<h3 class="mtf-h">${rot}<em>${ps.length}</em></h3>${ps.map(ctLinha).join("")}` : ""; }).join("")
    || `<div class="caso"><p class="meio-sub">Nenhuma ficha.</p></div>`);
  el.querySelectorAll(".ct-lin").forEach(x=>{ if(abertas.has(x.dataset.ct)) x.open = true; });
  el.querySelectorAll("[data-ct-para]").forEach(b=>b.onclick=()=>ctDecidir([b.dataset.ctId], b.dataset.ctPara));
  el.querySelectorAll("[data-ct-salvar]").forEach(b=>b.onclick=()=>ctSalvar(b.dataset.ctSalvar, true));
  const ap = document.getElementById("ct-aprovar"), en = document.getElementById("ct-envio");
  if(ap) ap.onclick = async ()=>{ if(await confirmar(`Aprovar ${prontas.length} mensagem(ns)?\n\nCada uma sai na data da lista, com o envio ligado.`)) ctDecidir(prontas.map(p=>p.id), "aprovada"); };
  if(en) en.onclick = async ()=>{
    const n = ctLista.filter(p=>p.estado==="aprovada").length;
    if(!ligado && !await confirmar(`Ligar o envio?\n\n${n} mensagem(ns) aprovada(s) sairão pelo WhatsApp na data da lista, uma a cada 5 minutos, em dia útil, das 8h30 às 16h30.`)) return;
    try{ await api("/rest/v1/rpc/contato_envio", {method:"POST", body:JSON.stringify({p_ligar:!ligado})}); }catch(e){ return aviso("Não foi possível gravar — tente de novo"); }
    (D.config = D.config||new Map()).set("contato_lista_ligada", ligado?"nao":"sim");
    renderContatar(); aviso(ligado?"Envio desligado":"Envio ligado");
  };
}
// o texto digitado e ainda não salvo entra antes da aprovação: o que se aprova é o que está à vista
async function ctSalvar(id, avisar){
  const p = ctLista.find(x=>x.id===id), t = document.querySelector(`[data-ct-msg="${id}"]`), f = document.querySelector(`[data-ct-fone="${id}"]`);
  if(!p || !t) return true;
  const v = {mensagem:t.value.trim(), para_fone:soDig(f.value)||null};
  if(v.mensagem===(p.mensagem||"").trim() && v.para_fone===(soDig(p.para_fone)||null)) return true;
  try{ await api("/rest/v1/contato_pendencias?id=eq."+id, {method:"PATCH", body:JSON.stringify(v)}); }catch(e){ aviso("Não foi possível gravar — tente de novo"); return false; }
  Object.assign(p, v); if(p.estado==="aprovada" && !souAdmin()) p.estado = "preparada";
  if(avisar){ aviso("Salvo"); renderContatar(); }
  return true;
}
async function ctDecidir(ids, estado){
  for(const id of ids) if(!await ctSalvar(id)) return;
  let n = 0;
  try{ n = await api("/rest/v1/rpc/contato_decidir", {method:"POST", body:JSON.stringify({p_ids:ids, p_estado:estado})}); }catch(e){ return aviso("Não foi possível gravar — tente de novo"); }
  await ctCarregar();
  aviso(`${n||0} ficha(s): ${({aprovada:"aprovada", preparada:"a aprovar", retirada:"retirada", resolvida:"resolvida"})[estado]}`);
}
