// ══════════════════════════════════════════════════════════════════════════
// F1177 · A UNIDADE VISUAL DAS ETAPAS (pedido do Paulo, 10.12.2026; artefato aprovado
// https://claude.ai/artifact/XEJkgPXpqE9513YEiWqcuL). O cliente sem caso em andamento abre na aba da etapa,
// com a mesma moldura do caso em formação (F1171): Pergunte à IA no alto e três colunas, Prazos e tarefas,
// Anotações do escritório e o cartão da etapa. As etapas decorrem do desfecho do atendimento:
//  · Orientação: o pré-caso encerrado pelo Orientar (precaso.orientacao), sem caso nem pré-caso vivo depois dele;
//  · Aposentadoria futura: o card aposentadoria_futura ativo (lembretes);
//  · Futura com contribuição: o mesmo card com plano de contribuições ativo (qualidade_planos), cujo Avisar liga o
//    WhatsApp no primeiro dia útil do mês de cada pagamento (zap_gerar_avisos_qualidade). O escritório não confere
//    o pagamento: a confirmação vem do CNIS na revisão.
// O Em formação continua no Casos ▾ (F1171), com a mesma moldura.
// ══════════════════════════════════════════════════════════════════════════
const ABA_UNIDADE = 10;
const UN_ROT = {orientacao:"Orientação", futuro:"Aposentadoria futura", contribuicao:"Futura com contribuição"};
function cardFuturoDe(cliId){
  return cardsApos().filter(l=>l.cliente_id===cliId)
    .sort((a, b)=>String(a.proximo_em||"9999").localeCompare(String(b.proximo_em||"9999")))[0] || null;
}
function orientacaoDe(cliId){
  return (D.casosDoCliente.get(cliId)||[]).filter(k=>k.pre_caso && (k.precaso||{}).orientacao)
    .sort((a, b)=>String(b.precaso.orientacao.em||"").localeCompare(String(a.precaso.orientacao.em||"")))[0] || null;
}
// a etapa do cliente fora do Casos: a futura vence a orientação; a orientação vale enquanto nada se abriu depois dela
function etapaUnidade(cliId){
  const l = cardFuturoDe(cliId);
  if(l) return {etapa: qualidadeDe(cliId).length ? "contribuicao" : "futuro", l};
  const k = orientacaoDe(cliId);
  if(k && !(D.casosDoCliente.get(cliId)||[]).some(x=>x.fase!=="encerrado")) return {etapa:"orientacao", k};
  return null;
}
// a ficha abre na unidade quando o cliente não tem caso nem pré-caso vivo
function abreNaUnidade(cliId){
  const c = D.cliPorId.get(cliId);
  return !!(c && etapaUnidade(cliId) && !precasosDe(c).some(p=>p.id!=="legado" && !p.so_lembrete && !p.arquivo));
}
const unCartao = (cls, titulo, corpo, extra="") => `<section class="db un-card ${cls}" aria-label="${esc(titulo)}"><div class="db-cab"><h3>${esc(titulo)}</h3>${extra}</div>${corpo}</section>`;
// coluna 1 · as datas do cliente fora de caso: tarefas do CRM, o Concluir em do To Do, o pedido de documentos (D-60),
// o direito provável, o retomar da orientação e os próximos pagamentos
function unDatas(c, u){
  const hj = hoje(), it = [];
  for(const t of (D.tarefas||[]).filter(t=>t.cliente_id===c.id && !t.caso_id && !t.concluida && t.prazo))
    it.push({data:t.prazo, txt:String(t.titulo||"Tarefa").replace(new RegExp(`^\\S+ ${String(c.nome||"").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: `), ""), tarefa:t.id});
  const l = u.l;
  if(l){
    if(l.todo_prazo) it.push({data:l.todo_prazo, txt:"Concluir em do Microsoft To Do"});
    if(l.proximo_em && l.proximo_em!==l.todo_prazo) it.push({data:l.proximo_em, txt:"Juntar os documentos da aposentadoria"});
    const dd = dataDireitoDoCard(l); if(dd) it.push({data:dd.data, txt:"Direito provável", forte:true});
    for(const q of qualidadeDe(c.id)) for(const d of qualidadeProximos(q, 2)) it.push({data:d, txt:`Pagar a contribuição (${qualGuia(q).replace("GPS código", "GPS")})`});
  }
  const o = u.k && (u.k.precaso||{}).orientacao;
  if(o && o.retomar_em && !it.some(x=>x.data===o.retomar_em && x.tarefa)) it.push({data:o.retomar_em, txt:`Retomar a orientação (${o.assunto||"assunto"})`});
  it.sort((a, b)=>a.data.localeCompare(b.data));
  const linhas = it.slice(0, 8).map(x=>`<li class="un-dt${x.data<hj ? " venc" : x.data===hj ? " hoje" : ""}"><span class="un-data">${x.data===hj ? "hoje" : fmtBarra(x.data)}</span>
    <span class="un-txt${x.forte ? " forte" : ""}">${esc(x.txt)}</span>${x.tarefa ? `<button type="button" class="btn-mini" onclick="concluirTarefaSolta('${x.tarefa}')" title="Dar a tarefa por feita">Feita<span class="sr-only">: dar a tarefa por feita</span></button>` : ""}</li>`).join("");
  return unCartao("un-prazos", "Prazos e tarefas",
    linhas ? `<ul class="un-lista">${linhas}</ul>` : `<p class="meio-sub">Nenhum prazo ou tarefa em aberto.</p>`,
    `<button type="button" class="btn-mini un-mais" onclick="novaTarefaUnidade('${c.id}')" title="Nova tarefa do cliente, com data">Tarefa<span class="sr-only">: nova tarefa do cliente</span></button>`);
}
async function novaTarefaUnidade(cliId){
  const c = D.cliPorId.get(cliId); if(!c) return;
  const v = await pedirPc("Nova tarefa", `<label>Tarefa <input type="text" data-pcm="titulo" maxlength="160" required placeholder="ex.: ligar para conferir o CNIS"></label>
    <label>Data <input type="date" data-pcm="prazo" min="${hoje()}" value="${hoje()}" required></label>`, "Criar");
  if(!v) return;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v.prazo)) return aviso("Informe a data da tarefa");
  try{
    const [tf] = await api(`/rest/v1/tarefas`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({cliente_id:cliId, caso_id:null, titulo:`📌 ${c.nome}: ${v.titulo}`.slice(0, 200), prazo:v.prazo})}) || [];
    if(tf) (D.tarefas = D.tarefas||[]).push(tf);
  }catch(e){ return aviso("Não gravei a tarefa — tente de novo"); }
  aviso("Tarefa criada ✔", false); repintarFicha();
}
// coluna 2 · as anotações do escritório sobre o cliente: as rápidas do CRM e as do Microsoft To Do do card
function notasUnidade(c, u){
  const nt = [...rapidasDoCliente(c).map(n=>({em:String(n.em||"").slice(0, 10), txt:n.texto||"", quem:n.quem||""})),
    ...(((u.l||{}).detalhes||{}).anotacoes||[]).map(a=>({em:String(a.data||"").slice(0, 10), txt:a.texto||"", quem:"To Do"}))]
    .filter(n=>n.txt).sort((a, b)=>b.em.localeCompare(a.em));
  const o = u.k && (u.k.precaso||{}).orientacao;
  if(o) nt.unshift({em:String(o.em||"").slice(0, 10), txt:`Orientação: ${o.texto}`, quem:((D.colPorId.get(o.por)||{}).nome||"").split(" ")[0]});
  return nt.sort((a, b)=>b.em.localeCompare(a.em));
}
const unNotaLi = n => `<li><span class="un-data">${n.em ? fmtBarra(n.em) : ""}</span><span class="un-txt">${esc(n.txt)}${n.quem ? ` <small class="meio-sub">· ${esc(n.quem)}</small>` : ""}</span></li>`;
function verNotasUnidade(cliId){
  const c = D.cliPorId.get(cliId), u = c && etapaUnidade(cliId); if(!u) return;
  caixa(`<div class="adr-modal un-modal" role="dialog" aria-labelledby="un-nt-t"><h3 id="un-nt-t">Anotações do escritório · ${esc(String(c.nome||"").split(" ")[0])}</h3>
    <ul class="un-lista">${notasUnidade(c, u).map(unNotaLi).join("")}</ul>
    <div class="adr-modal-bts"><button type="button" class="adr-bt" onclick="fecharCaixa()">Fechar</button></div></div>`);
}
function unNotas(c, u){
  const nt = notasUnidade(c, u);
  const ver = nt.slice(0, 3).map(n=>`<li><span class="un-data">${n.em ? fmtBarra(n.em) : ""}</span><span class="un-txt">${esc(cortaFrase(n.txt, 220))}${n.quem ? ` <small class="meio-sub">· ${esc(n.quem)}</small>` : ""}</span></li>`).join("");
  return unCartao("un-notas", "Anotações do escritório",
    `${ver ? `<ul class="un-lista">${ver}</ul>` : `<p class="meio-sub">Nenhuma anotação ainda.</p>`}
    ${nt.length > 3 ? `<button type="button" class="tl-bt un-todas" onclick="verNotasUnidade('${c.id}')" title="Ver todas as anotações do escritório">Todas (${nt.length})</button>` : ""}`,
    `<button type="button" class="btn-mini forte un-mais" onclick="anotacaoRapida(null,'${c.id}')" title="Escrever uma anotação do cliente">Escrever<span class="sr-only"> uma anotação do cliente</span></button>`);
}
// coluna 3 · o cartão da etapa
function unOrientacao(c, k){
  const o = (k.precaso||{}).orientacao||{}, quem = [((D.colPorId.get(o.por)||{}).nome||"").split(" ")[0], o.em ? fmtBarra(String(o.em).slice(0, 10)) : ""].filter(Boolean).join(", ");
  return unCartao("un-etapa un-orient", "Orientação prestada",
    `<dl class="un-dl"><dt>Assunto</dt><dd>${esc(o.assunto||"—")}</dd><dt>Orientação</dt><dd>${esc(o.texto||"—")}</dd>
      <dt>Retomar em</dt><dd>${o.retomar_em ? fmtBarra(o.retomar_em) : "sem retorno combinado"}</dd>${quem ? `<dt>Registrada</dt><dd>${esc(quem)}</dd>` : ""}</dl>
    <div class="un-bts">${podeAtender() ? `<button type="button" class="btn-mini forte" onclick="preCasoDaOrientacao('${c.id}')" title="O cliente voltou com providência: abre um pré-caso novo na lista Escritório">Pré-caso<span class="sr-only">: abrir um pré-caso novo</span></button>` : ""}</div>`);
}
async function preCasoDaOrientacao(cliId){
  if(!podeAtender()) return aviso("O pré-caso é aberto pelo advogado: a recepção faz o cadastro");
  abaAtiva = 2;
  return abrirPreCasoDoMenu(cliId);
}
const UN_PASSOS = [["monitorando","Monitorando"],["analisado","Analisado"],["documentacao","Documentação (D-60)"],["pronto","Pronto (D-0)"]];
function unFuturo(c, l){
  // o Em atendimento fica entre o Monitorando e o Analisado: a análise é o próximo passo
  const dd = dataDireitoDoCard(l), e = etapaDoCard(l), i = e==="atendimento" ? 1 : UN_PASSOS.findIndex(([x])=>x===e), al = alarmeDireito(l, c);
  const pcLig = cardCrm(l).precaso_id && precasosDe(c).find(p=>p.id===cardCrm(l).precaso_id && !p.so_lembrete);
  return unCartao("un-etapa un-futuro", "Benefício futuro",
    `${al ? `<p class="un-alarme" role="alert"><b>Direito alcançado ${al.dias ? `há ${plu(al.dias, "dia", "dias")}` : "hoje"}: protocolar já.</b> A aposentadoria começa no dia do pedido (Lei 8.213/91, art. 49).</p>` : ""}
    <dl class="un-dl"><dt>Espécie</dt><dd>${esc(especieDoCard(l) || "Aposentadoria a definir")}</dd>
      <dt>Direito provável</dt><dd>${dd ? `${fmtBarra(dd.data)} <small class="meio-sub">· ${esc(dd.fonte)}</small>` : "sem data: registre a Análise de Direito"}</dd>
      <dt>Etapa</dt><dd>${esc(rotEtapaCard(e))}</dd></dl>
    <ol class="un-passos" aria-label="Etapas da aposentadoria futura">${UN_PASSOS.map(([x, r], j)=>`<li class="${i>=0 && j<i ? "ok" : j===i ? "at" : ""}"${j===i ? ' aria-current="step"' : ""}>${esc(r)}</li>`).join("")}</ol>
    <div class="un-bts"><button type="button" class="btn-mini forte" onclick="abrirAtendimentoDoCard('${c.id}','${l.id}')" title="${pcLig ? "Continuar o atendimento ligado a este card" : "Abrir o atendimento ligado a este card"}">Atender<span class="sr-only"> pelo card</span></button>
      <button type="button" class="btn-mini" onclick="verAposFuturas('${c.id}')" title="Abrir o card inteiro: checklist, data do direito e histórico">Abrir<span class="sr-only"> o card inteiro</span></button>
      <select class="card-arquivar" aria-label="Arquivar o card" onchange="if(this.value){arquivarCard('${l.id}',this.value)}"><option value="">Arquivar…</option>${APOS_MOTIVOS.map(m=>`<option>${m}</option>`).join("")}</select></div>`);
}
function unContribuicoes(c, l){
  const qs = qualidadeDe(c.id);
  const planos = qs.map(q=>`<div class="un-plano"><b>${esc(qualGuia(q))}${q.valor ? ` · ${esc(qualValor(q.valor))}` : ""}</b>
      <small class="meio-sub">${esc(QUAL_MODOS[q.modalidade]||q.modalidade)} · ${esc(qualFim(q))}</small>
      ${(px=>px.length ? `<ul class="un-lista">${px.map(d=>`<li><span class="un-data">${fmtBarra(d)}</span><span class="un-txt">pagar até${q.aviso_zap ? ` <small class="meio-sub">· aviso ${fmtBarra(qualidadeAviso(d)).slice(0, 5)}</small>` : ""}</span></li>`).join("")}</ul>` : `<p class="meio-sub">Sem pagamento por vir.</p>`)(qualidadeProximos(q, 3))}
      <div class="un-bts"><button type="button" class="btn-mini${q.aviso_zap ? " forte" : ""}" aria-pressed="${!!q.aviso_zap}" onclick="alternarZapQualidade('${q.id}',${!q.aviso_zap})"
        title="${q.aviso_zap ? "Aviso ligado: o WhatsApp lembra o cliente no primeiro dia útil do mês de cada pagamento. Clique para desligar" : "Avisar o cliente pelo WhatsApp no primeiro dia útil do mês de cada pagamento"}">Avisar<span class="sr-only">${q.aviso_zap ? ": ligado" : ": desligado"}</span></button>
        <button type="button" class="btn-mini" onclick="verQualidade('${c.id}')" title="Abrir o plano: calendário e avisos enviados">Abrir<span class="sr-only"> o plano</span></button>
        <small class="meio-sub">${q.aviso_zap ? "WhatsApp no 1º dia útil do mês" : "sem aviso pelo WhatsApp"}</small></div></div>`).join("");
  return unCartao("un-etapa un-contrib", "Contribuições",
    `${planos || `<p class="meio-sub">Nenhum plano de contribuições. O plano liga o aviso mensal pelo WhatsApp.</p>`}
    <p class="meio-sub un-nota">O escritório não confere o pagamento: a confirmação vem do CNIS na revisão.</p>`,
    `<button type="button" class="btn-mini un-mais" onclick="formQualidade('${c.id}','','unidade',{lembrete_id:'${l.id}',q:{modalidade:'mensal',finalidade:'aposentadoria',aviso_zap:true}})" title="${qs.length ? "Outro plano de contribuições" : "Planejar as contribuições até a aposentadoria"}">${qs.length ? "Incluir" : "Planejar"}<span class="sr-only"> as contribuições</span></button>`);
}
function painelUnidade(c){
  const u = etapaUnidade(c.id);
  if(!u) return `<p class="meio-sub">Este cliente não está em Orientação nem em Aposentadorias futuras.</p>`;
  // a futura sem plano também mostra Contribuições: o Planejar é o que a torna "com contribuição"
  const etapa = u.etapa==="orientacao" ? unOrientacao(c, u.k) : `<div class="un-pilha">${unFuturo(c, u.l)}${unContribuicoes(c, u.l)}</div>`;
  return `<div class="un" data-etapa="${u.etapa}">
    <div class="un-cab"><span class="un-selo un-selo-${u.etapa}">${esc(UN_ROT[u.etapa])}</span></div>
    ${barraPergunteIA(null, u.etapa==="orientacao" ? "orientacao" : "futura", c.id)}
    <div class="un-grade">${unDatas(c, u)}${unNotas(c, u)}${etapa}</div></div>`;
}
// F1177 · o desfecho Futura do atendimento: com a data do direito na análise, o card nasce no CRM (desfechoLembrete);
// sem ela, o pré-caso vai a Futuro com a data informada e o To Do leva a tarefa a 🙏 Aposentadorias Futuras
async function futuraDoPc(cliId, casoId){
  const c = D.cliPorId.get(cliId), pc = c && preCasoAberto(c);
  if(pc && pc.caso_id===casoId){
    const b = baseDesfecho(c, analisesDaVez(c)[0] || null);
    if(b.data && b.data > hoje()) return desfechoLembrete(cliId);
  }
  return moverPreCaso(cliId, casoId, "futuro");
}
