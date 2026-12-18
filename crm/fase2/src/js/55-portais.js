// F1299 · LOTE G3 DA AUDITORIA (15.12.2026): DJEN, desfecho da decisão e consentimento da gravação.

// ── INT-13, AUT-02 · DJEN: o banco pede as intimações por OAB nos dias úteis (07:30 e 13:30) e grava sozinho.
// O botão Buscar repete a rodada na hora. Comunicação sem caso fica guardada (INT-05) e aparece nas Novidades.
let _djenSem = null, _djenSemEm = 0;
async function carregarDjenSem(){
  _djenSemEm = Date.now();
  _djenSem = await todas("djen_comunicacoes", "select=id,processo,processo_fmt,tribunal,tipo,orgao,disponibilizada,texto"
    + "&caso_id=is.null&ignorada=is.false&order=disponibilizada.desc&limit=200").catch(()=>null);
}
// F1332 · conferência DJEN × portais: só aparece a intimação do DJEN sem movimento do portal no caso (falha de captura)
let _djenFalhas = [];
async function carregarDjenFalhas(){
  _djenFalhas = await todas("djen_comunicacoes", "select=id,caso_id,processo_fmt,processo,tribunal,tipo,disponibilizada,texto"
    + "&conferencia=eq.falha&order=disponibilizada").catch(()=>[]) || [];
}
function secaoDjenFalhas(){
  if(!_djenFalhas.length) return "";
  return `<h3 class="secao">Conferir prazo: DJEN sem movimento do portal (${_djenFalhas.length})</h3>` + _djenFalhas.map(x=>{
    const k = D.casoPorId.get(x.caso_id) || {}, c = D.cliPorId.get(k.cliente_id) || {};
    return `<div class="nov-linha"><strong>📜 ${esc(c.nome||"cliente")}</strong> · ${esc(x.tribunal||"")} · ${esc(x.tipo||"")} · processo ${esc(x.processo_fmt||x.processo||"")}
    <span class="meio-sub">disponibilizada em ${esc(fmt(x.disponibilizada||""))}: o portal não trouxe movimento. ${esc(String(x.texto||"").slice(0,140))}</span>
    <button class="btn-mini" onclick="marcarDjen('${esc(x.id)}','conferida')" title="prazo visto e controlado">Conferida</button>
    <button class="btn-mini" onclick="marcarDjen('${esc(x.id)}','sem_recurso')" title="decisão de não recorrer: anota na ficha e encerra o aviso">Sem recurso</button></div>`; }).join("");
}
async function marcarDjen(id, marca){
  await api("/rest/v1/rpc/djen_marcar",{method:"POST", body:JSON.stringify({p_id:id, p_marca:marca})});
  _djenFalhas = _djenFalhas.filter(y=>y.id!==id); render();
}
function secaoDjenSem(){
  if(Date.now() - _djenSemEm > 3e5){ Promise.all([carregarDjenSem(), carregarDjenFalhas()]).then(()=>{ if(visao==="novidades") render(); }); }
  const l = _djenSem || [];
  if(!l.length) return secaoDjenFalhas();
  return secaoDjenFalhas() + `<h3 class="secao">DJEN sem caso no CRM (${l.length})</h3>` + l.map(x=>`<div class="nov-linha">
    <strong>📜 DJEN · ${esc(x.tribunal||"")}</strong> · ${esc(x.tipo||"")} · processo ${esc(x.processo_fmt||x.processo||"sem número")}
    <span class="meio-sub">${esc(fmt(x.disponibilizada||""))} · ${esc(x.orgao||"")} · ${esc(String(x.texto||"").slice(0,140))}</span>
    ${x.processo?`<button class="btn-mini" onclick="vincularDjen('${esc(x.id)}')" title="vincular o processo a um caso; a intimação entra na ficha">Vincular</button>`:""}
    <button class="btn-mini" onclick="ignorarDjen('${esc(x.id)}')" title="parar de mostrar esta intimação (fica guardada)">Ignorar</button></div>`).join("");
}
function vincularDjen(id){
  const x = (_djenSem||[]).find(y=>y.id===id); if(!x) return;
  const numero = x.processo_fmt || fmtProc(x.processo);
  planoPjeAtual = {coleta_id:null, semCaso:[{numero, partes:String(x.texto||"").slice(0,200), sistema:"pje"}]};
  escolherCasoPje(numero);
}
async function ignorarDjen(id){
  await api("/rest/v1/rpc/djen_ignorar",{method:"POST", body:JSON.stringify({p_id:id})});
  _djenSem = (_djenSem||[]).filter(y=>y.id!==id); render();
}
async function buscarDjenAgora(){
  aviso("Buscando no DJEN. Leva cerca de 20 segundos", false);
  try{
    await api("/rest/v1/rpc/djen_pedir",{method:"POST", body:JSON.stringify({p_dias:5})});
    await new Promise(r=>setTimeout(r, 20000));
    const r = await api("/rest/v1/rpc/djen_gravar",{method:"POST", body:"{}"}) || {};
    await carregar(); await carregarDjenSem(); render();
    aviso(r.ok ? `DJEN: ${r.novos||0} intimação(ões) nova(s), ${r.ligados||0} na ficha` : `DJEN com falha: ${r.detalhe||"sem resposta"}`, !r.ok);
  }catch(e){ aviso("Não foi possível buscar no DJEN: " + (e.message||e)); }
}
async function editarOabsDjen(){
  const v = prompt("OABs monitoradas no DJEN (número/UF, separadas por vírgula)", cfgApp("djen_oabs")||"331110/SP");
  if(v==null) return;
  await guardarCfgApp("djen_oabs", v.trim()); aviso("OABs do DJEN gravadas", false);
}

// ── NAV-02, AUT-04 · DESFECHO NA LINHA DA NOVIDADE: resultado, data da ciência e o próximo passo com prazo.
// Decisão contrária do INSS leva o caso à lista CRPS e arma o recurso ordinário (30 dias, Decreto 3.048/99,
// art. 305, § 1º); a do CRPS arma o recurso especial no mesmo prazo; a judicial pede a conferência do prazo.
const RX_DECISAO = /\b(indeferid|deferid|concedid|provid|improvid|desprovid|negad[oa] provimento|procedente|improcedente|senten[çc]a|ac[óo]rd[ãa]o)/i;
function desfechoBtnHtml(a){
  const k = D.casoPorId.get(a.caso_id);
  if(!k || k.resultado || !RX_DECISAO.test(a.texto||"")) return "";
  return `<button class="btn-mini" onclick="registrarDesfecho('${a.id}','favoravel')" title="decisão favorável: grava o resultado e a ciência de hoje">Favorável</button>
    <button class="btn-mini" onclick="registrarDesfecho('${a.id}','contraria')" title="decisão contrária: grava a ciência de hoje e cria a tarefa do recurso com o prazo">Contrária</button>
    <button class="btn-mini" onclick="registrarDesfecho('${a.id}','semrecurso')" title="decisão contrária sem recurso: grava o resultado e a anotação, sem tarefa nem prazo">Sem recurso</button>`;
}
function desfechoPlano(origem, res, ciencia){
  if(res==="favoravel") return {resultado:"deferido", passo:"Conferir o cumprimento e avisar o cliente", prazo:null};
  if(res==="semrecurso") return {resultado:"indeferido", passo:"Sem recurso, por decisão do escritório. Avisar o cliente", prazo:null, semTarefa:true};
  if(origem==="pat") return {resultado:"indeferido", fase:"conselho", prazo:somaDias(ciencia, 30),
    passo:"Recurso ordinário ao CRPS (30 dias da ciência, Decreto 3.048/99, art. 305, § 1º) e avisar o cliente"};
  if(origem==="crps") return {resultado:"indeferido", prazo:somaDias(ciencia, 30),
    passo:"Avaliar recurso especial ou ação judicial (30 dias da ciência) e avisar o cliente"};
  return {resultado:"indeferido", prazo:null, passo:"Avaliar recurso e conferir o prazo no portal; avisar o cliente"};
}
async function registrarDesfecho(andId, res){
  const a = (D.novid||[]).find(x=>x.id===andId); if(!a) return;
  const k = D.casoPorId.get(a.caso_id); if(!k) return;
  const ciencia = hoje(), p = desfechoPlano(a.origem, res, ciencia);
  if(!await confirmar(`Registrar decisão ${res==="favoravel"?"favorável":"contrária"} com ciência em ${fmt(ciencia)}? ${p.passo}${p.prazo?`, até ${fmt(p.prazo)}`:""}.`)) return;
  try{
    await api(`/rest/v1/casos?id=eq.${k.id}`,{method:"PATCH", headers:{Prefer:"return=minimal"},
      body:JSON.stringify({resultado:p.resultado, ...(p.fase && k.fase==="inss" ? {fase:p.fase} : {})})});
    const texto = `Desfecho: decisão ${res==="favoravel"?"favorável":"contrária"}. Ciência em ${fmt(ciencia)}. ${p.passo}${p.prazo?`, até ${fmt(p.prazo)}`:""}.`
      + (p.fase && k.fase==="inss" ? " Caso passou da lista INSS à lista CRPS." : "");
    const [nd] = await api(`/rest/v1/andamentos`,{method:"POST", headers:{Prefer:"return=representation"},
      body:JSON.stringify({caso_id:k.id, autor_id:eu.id, origem:"app", publico:false, texto, responde_a:a.id})});
    // a tarefa vai a quem trabalha o caso; sem ninguém, a quem registrou. Lembrete 5 dias antes do fim do prazo
    const quem = (D.atrDoCaso.get(k.id)||[]).length ? D.atrDoCaso.get(k.id) : [eu.id];
    const dia = p.prazo ? (somaDias(p.prazo, -5) < ciencia ? ciencia : somaDias(p.prazo, -5)) : somaDias(ciencia, 1);
    if(nd && !p.semTarefa) await criarTarefasDe(nd.id, k.id, quem, null, dia);
    await marcarLidas([a.id]);
    await carregar(); render();
    aviso("Desfecho registrado e tarefa criada", false);
  }catch(e){ aviso("Não foi possível registrar o desfecho: " + (e.message||e)); }
}

// ── INT-06 · CONSENTIMENTO DA GRAVAÇÃO: o áudio e a transcrição vão a serviço externo; antes de gravar,
// quem atende confirma a autorização do cliente, e a resposta fica registrada (aceite ou recusa).
async function consentirGravacao(cliId){
  // F1363 · a frase lida em voz alta ao cliente, antes de gravar
  const ok = await confirmar("Gravar o atendimento? Leia ao cliente: \u201cEste atendimento será gravado, e o áudio irá a um serviço de transcrição, apenas para o registro do escritório. O senhor (a senhora) autoriza?\u201d Toque em Gravar somente se o cliente autorizar.");
  api(`/rest/v1/consentimentos`,{method:"POST", headers:{Prefer:"return=minimal"},
    body:JSON.stringify({cliente_id:cliId||null, tipo:"gravacao_atendimento", aceito:ok, colaborador_id:eu.id})})
    .catch(e=>aviso("O consentimento não foi registrado: " + (e.message||e)));
  return ok;
}
