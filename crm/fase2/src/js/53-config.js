// F1245 · plano de autonomia, lote 4 (13.12.2026): modelos de mensagem e expediente editáveis em Configurações,
// com Histórico e Reverter. Exclusão do modelo é lógica (modelos_mensagem.excluido), sem apagar a linha.
const hmCfg = m => String(m/60|0).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
const mhCfg = t => { const [h, m] = String(t||"").split(":").map(Number); return h*60 + (m||0); };
const CTX_MSG = [["geral","geral"],["pericia","perícia"],["audiencia","audiência"],["exigencia","exigência"]];

function cfgModelosMsg(){
  const ms = D.modelos||[];
  return `<h3 class="secao">Modelos de mensagem</h3><p class="meio-sub">As mensagens prontas da ficha e do atalho / no WhatsApp. Use {primeiro_nome}, {data}, {hora}, {local}, {prazo}.
      <button class="btn-mini" onclick="verHistorico('config','modelos','Modelos de mensagem')" title="Alterações dos modelos, com Reverter">Histórico</button></p>
    <div class="cfg-cx">${ms.map(m=>`<div class="cfg-linha cfg-msg" data-mid="${esc(m.id)}" style="flex-wrap:wrap;gap:6px;align-items:flex-start">
        <input data-c="titulo" aria-label="título" value="${esc(m.titulo||"")}" style="width:180px" onchange="gravarModeloMsg('${m.id}')">
        <input data-c="atalho" aria-label="atalho" value="${esc(m.atalho||"")}" placeholder="atalho" style="width:90px" onchange="gravarModeloMsg('${m.id}')">
        <select data-c="contexto" aria-label="contexto" onchange="gravarModeloMsg('${m.id}')">${CTX_MSG.map(([v,r])=>`<option value="${v}"${m.contexto===v?" selected":""}>${r}</option>`).join("")}</select>
        <textarea data-c="texto" aria-label="texto" rows="3" style="flex:1;min-width:240px" onchange="gravarModeloMsg('${m.id}')">${esc(m.texto||"")}</textarea>
        <button class="btn-mini" onclick="excluirModeloMsg('${m.id}')" title="Excluir o modelo (volta pelo Desfazer ou pelo Histórico)">Excluir</button></div>`).join("")}
      <button class="btn-mini" onclick="novoModeloMsg()">Modelo<span class="sr-only"> de mensagem novo</span></button></div>`;
}
async function gravarModeloMsg(id){
  const m = (D.modelos||[]).find(x=>x.id===id), l = document.querySelector(`.cfg-msg[data-mid="${id}"]`); if(!m || !l) return;
  const v = c => (l.querySelector(`[data-c="${c}"]`)||{}).value ?? "";
  const novo = {titulo:v("titulo").trim(), atalho:v("atalho").trim()||null, contexto:v("contexto"), texto:v("texto").trim()};
  if(!novo.titulo || !novo.texto) return aviso("Título e texto não podem ficar vazios");
  const antes = {id, titulo:m.titulo, atalho:m.atalho??null, contexto:m.contexto, texto:m.texto};
  try{ await api(`/rest/v1/modelos_mensagem?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(novo)}); }
  catch(e){ return aviso("Não foi possível guardar o modelo"); }
  Object.assign(m, novo);
  await histRegistrar("config", "modelos", "editar", antes, {id, ...novo}, novo.titulo);
  aviso("Modelo guardado", false);
}
async function excluirModeloMsg(id){
  const m = (D.modelos||[]).find(x=>x.id===id); if(!m) return;
  if(!await confirmar(`Excluir o modelo "${m.titulo}"?`)) return;
  try{ await api(`/rest/v1/modelos_mensagem?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({excluido:true})}); }
  catch(e){ return aviso("Não foi possível excluir. Tente de novo."); }
  D.modelos = D.modelos.filter(x=>x!==m);
  await histRegistrar("config", "modelos", "excluir", {id, excluido:false}, {id, excluido:true}, m.titulo);
  if(visao==="config") renderConfig();
  avisoDesfazer("Modelo excluído.", ()=>voltarModeloMsg(id));
}
async function voltarModeloMsg(id){
  const [m] = await api(`/rest/v1/modelos_mensagem?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({excluido:false})});
  if(m && !(D.modelos||[]).some(x=>x.id===id)) (D.modelos = D.modelos||[]).push(m);
  if(visao==="config") renderConfig();
}
async function novoModeloMsg(){
  const [m] = await api(`/rest/v1/modelos_mensagem`,{method:"POST",headers:{Prefer:"return=representation"},
    body:JSON.stringify({titulo:"Novo modelo", texto:"Olá, {primeiro_nome}.", contexto:"geral"})});
  (D.modelos = D.modelos||[]).push(m); renderConfig();
}

// expediente de cada advogado: o Meu Dia (horários) e a IA do WhatsApp (pedido de falar com o advogado) leem daqui
function cfgExpedientes(){
  const advs = equipeAtiva().filter(c=>c.cargo==="advogado");
  return `<h3 class="secao">Expediente dos advogados</h3><p class="meio-sub">Vale para os horários do Meu Dia e para a resposta da IA quando o cliente pede para falar com o advogado.
      <button class="btn-mini" onclick="verHistorico('config','expedientes','Expediente dos advogados')" title="Alterações do expediente, com Reverter">Histórico</button></p>
    <div class="cfg-cx">${advs.map(c=>{ const [a, b] = expDe(c.nome), k = esc(semAcento(c.nome.split(" ")[0]).toLowerCase());
      return `<div class="cfg-linha"><b style="min-width:110px">${esc(c.nome.split(" ")[0])}</b>
        <label class="cfg-ck">das <input type="time" data-exp-ini="${k}" value="${hmCfg(a)}" onchange="gravarExpediente('${k}')"></label>
        <label class="cfg-ck">às <input type="time" data-exp-fim="${k}" value="${hmCfg(b)}" onchange="gravarExpediente('${k}')"></label></div>`; }).join("")
      || `<p class="meio-sub">Nenhum colaborador com cargo de advogado.</p>`}</div>`;
}
async function gravarExpediente(k){
  const ini = mhCfg((document.querySelector(`[data-exp-ini="${k}"]`)||{}).value), fim = mhCfg((document.querySelector(`[data-exp-fim="${k}"]`)||{}).value);
  if(!(ini < fim)) return aviso("O fim do expediente deve ser depois do início");
  const antes = cfgApp("expedientes") || "{}";
  let o = {}; try{ o = JSON.parse(antes)||{}; }catch(e){}
  o[k] = [ini, fim];
  try{ await guardarCfgApp("expedientes", JSON.stringify(o)); }catch(e){ return aviso("Não foi possível guardar"); }
  await histRegistrar("config", "expedientes", "editar", {valor:antes}, {valor:JSON.stringify(o)}, k);
  aviso("Expediente guardado", false);
}
HIST_REVERTER["config:editar"] = async h => {
  if(h.registro_id==="expedientes"){ await guardarCfgApp("expedientes", (h.antes||{}).valor||"{}"); }
  else if(h.registro_id==="modelos"){ const {id, ...c} = h.antes||{};
    await api(`/rest/v1/modelos_mensagem?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(c)});
    const m = (D.modelos||[]).find(x=>x.id===id); if(m) Object.assign(m, c); }
  else throw new Error("sem volta");
  if(visao==="config") renderConfig();
};
HIST_REVERTER["config:excluir"] = h => voltarModeloMsg((h.antes||{}).id);
