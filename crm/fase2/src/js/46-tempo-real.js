// F993 · tela que se atualiza sozinha: o Supabase Realtime avisa quando andamentos, anexos, casos e eventos mudam
// (a extensão, as rotinas do servidor, a transcrição do áudio) e a tela busca de novo só o que é dela. Sem polling novo.
let _rtWs = null, _rtRef = 0, _rtBeat = null, _rtT = null, _rtPend = {ficha:false, lista:false, novid:false}, _rtEspera = 1000;
const RT_TABELAS = ["andamentos", "anexos", "casos", "eventos"];
// F1085 · instantâneo só no expediente (seg-sex, 7h-17h30): fora dele o canal fecha e vale a vigia de 3 min.
// O Realtime consulta o banco o tempo todo enquanto há alguém inscrito: era o maior consumo do banco.
function rtNoExpediente(){
  const a = agoraSP(), m = a.getHours()*60 + a.getMinutes(), d = a.getDay();
  return d >= 1 && d <= 5 && m >= 420 && m < 1050;
}
setInterval(()=>{ if(rtNoExpediente()) ligarTempoReal(); else if(_rtWs) _rtWs.close(); }, 60000);
function ligarTempoReal(){
  if(!rtNoExpediente()) return;
  if(_rtWs || !sessao || !window.WebSocket || navigator.webdriver) return;
  const url = CONFIG.SUPABASE_URL.replace(/^http/, "ws").replace(/\/$/, "") + `/realtime/v1/websocket?apikey=${CONFIG.ANON_KEY}&vsn=1.0.0`;
  const ws = _rtWs = new WebSocket(url);
  const mandar = (topic, event, payload) => ws.readyState===1 && ws.send(JSON.stringify({topic, event, payload, ref: String(++_rtRef)}));
  ws.onopen = () => {
    _rtEspera = 1000;
    mandar("realtime:crm", "phx_join", {config:{postgres_changes: RT_TABELAS.map(table=>({event:"*", schema:"public", table}))},
      access_token: sessao && sessao.access_token});
    _rtBeat = setInterval(()=>{ mandar("phoenix", "heartbeat", {});
      // o token renovado vale também para o canal (sem ele, o RLS deixa de entregar depois de 1 h)
      if(sessao) mandar("realtime:crm", "access_token", {access_token: sessao.access_token}); }, 25000);
  };
  ws.onmessage = ev => { let m; try{ m = JSON.parse(ev.data); }catch(e){ return; }
    if(m.event === "postgres_changes" && m.payload && m.payload.data) mudouNoBanco(m.payload.data); };
  ws.onclose = () => { clearInterval(_rtBeat); _rtWs = null;
    setTimeout(ligarTempoReal, _rtEspera); _rtEspera = Math.min(_rtEspera * 2, 60000); };
}
function mudouNoBanco(d){
  const r = d.record || d.old_record || {};
  // a própria anotação feita nesta tela já está nela
  if(d.table==="andamentos" && r.origem==="app" && eu && r.autor_id===eu.id && d.type==="INSERT") return;
  const k = r.caso_id && D && D.casoPorId && D.casoPorId.get(r.caso_id);
  const cli = r.cliente_id || (k && k.cliente_id) || (d.table==="casos" && r.cliente_id);
  if(clienteAberto && cli===clienteAberto) _rtPend.ficha = true;
  else _rtPend.lista = true;
  if(d.table==="andamentos" && r.origem==="app" && r.responde_a) _rtPend.resp = true;   // F1558
  if(d.table==="andamentos" && ["pat","crps","dou","pje"].includes(r.origem)) _rtPend.novid = true;
  clearTimeout(_rtT); _rtT = setTimeout(aplicarTempoReal, 2500);   // uma rajada da extensão vira uma busca só
}
function fichaOcupada(){
  const foco = document.activeElement;
  if(foco && foco.matches && foco.matches("input,textarea,select,[contenteditable]")) return true;
  if(document.querySelector("#ad-novo[data-mexido], #detalhe details.tl-mais[open]")) return true;
  const m = document.getElementById("modal"); return !!(m && m.style.display!=="none" && m.innerHTML);
}
async function aplicarTempoReal(){
  if(document.hidden){ _rtT = setTimeout(aplicarTempoReal, 5000); return; }
  const p = _rtPend; _rtPend = {ficha:false, lista:false, novid:false};
  try{
    if(p.novid && D && CARGA_2.novid){
      const nv = await CARGA_2.novid();
      if(Array.isArray(nv)){ D.novid = nv; if(D._bruto2) D._bruto2.novid = nv; if(D.casoPorId) retraduzirCrps(D.novid);
        montarSidebar(); if(visao==="novidades" && !clienteAberto && !telaOcupada()) render(); } }
    if(p.ficha && clienteAberto){
      if(fichaOcupada()){ _rtPend.ficha = true; _rtT = setTimeout(aplicarTempoReal, 10000); }   // espera o texto ser gravado
      else await reBuscarFicha(clienteAberto); }
    if(p.lista) await vigiarMudancas();
    if(p.resp) await rspCarregar();
  }catch(e){ console.warn("[tempo real]", e); }
}
// busca de novo os dados da ficha aberta e repinta mantendo aba, rolagem e o que estava aberto
async function reBuscarFicha(cliId){
  const ks = D.casosDoCliente.get(cliId)||[];
  // F1230 · as datas do caso vêm junto: com a ficha aberta a vigia não roda, e o cartão mostrava a data antiga do To Do
  const [[ands, creds, vincs, anexos, convs, tarefasF, zapsF, cliRow], datas] = await Promise.all([buscarFicha(cliId, ks.map(k=>k.id).join(",")),
    ks.length ? todas("casos", `select=id,prazo,todo_prazo&id=in.(${ks.map(k=>k.id).join(",")})`).catch(()=>[]) : []]);
  if(clienteAberto!==cliId || fichaOcupada()){ _rtPend.ficha = true; return; }
  for(const r of datas){ const k = D.casoPorId.get(r.id); if(k){ k.prazo = r.prazo; k.todo_prazo = r.todo_prazo; } }
  D.anexos = anexos; fundirClienteDoBanco(cliId, (cliRow||[])[0]);
  D.convFicha = convs; D.zapFicha = zapsF; D.tarefasFicha = tarefasF; D._andsFicha = ands; D._ficha = {cliId, creds, vincs};
  retraduzirCrps(ands); _ultAnot.clear();
  repintarFicha();
}
// F1230 · a ficha aberta busca de novo ao voltar à frente, no máximo uma vez por minuto: a baixa dada fora desta tela (conector,
// colega, To Do) não chegava, porque a vigia não roda com ficha aberta e o tempo real fecha fora do expediente e não ouve as tarefas
let _fichaVistaEm = 0;
document.addEventListener("visibilitychange", ()=>{
  if(document.hidden || !clienteAberto || !sessao || Date.now() - _fichaVistaEm < 60000 || fichaOcupada()) return;
  _fichaVistaEm = Date.now(); reBuscarFicha(clienteAberto).catch(()=>{});
});
