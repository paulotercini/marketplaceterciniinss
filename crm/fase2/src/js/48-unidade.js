// ══════════════════════════════════════════════════════════════════════════
// F1178 · A UNIDADE VISUAL DAS ETAPAS (pedido do Paulo, 10.12.2026; artefato aprovado
// https://claude.ai/artifact/XEJkgPXpqE9513YEiWqcuL). O cliente sem caso em andamento abre na aba da etapa,
// com a mesma moldura do caso em formação (F1171): Pergunte à IA no alto e três colunas, Prazos e tarefas
// (o mesmo cartão .tq do caso), Anotações do escritório e o cartão da etapa. As etapas decorrem do desfecho:
//  · Orientação: o pré-caso encerrado pelo Orientar (precaso.orientacao), não encerrada e sem caso aberto depois dela;
//  · Aposentadoria futura: o card aposentadoria_futura ativo (lembretes) ou, até a ponte do To Do criá-lo (até 30 min),
//    o pré-caso movido a Futuro;
//  · Futura com contribuição: a futura com plano de contribuições ativo (qualidade_planos), cujo Avisar liga o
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
// o pré-caso movido a Futuro cuja tarefa a ponte ainda não levou ao To Do (o card nasce lá, com o id da tarefa)
function futuroPendenteDe(cliId){
  return (D.casosDoCliente.get(cliId)||[]).find(k=>{ const p = k.precaso||{};
    return k.pre_caso && k.fase==="encerrado" && k.mover_para===PC_MOVER_PARA.futuro && p.so_lembrete && !p.lembrete_id && !p.arquivo; }) || null;
}
function orientacaoDe(cliId){
  return (D.casosDoCliente.get(cliId)||[]).filter(k=>k.pre_caso && (k.precaso||{}).orientacao)
    .sort((a, b)=>String(b.precaso.orientacao.em||"").localeCompare(String(a.precaso.orientacao.em||"")))[0] || null;
}
// a etapa do cliente fora do Casos: a futura vence a orientação; a orientação vale enquanto não foi encerrada e nenhum
// caso (nem pré-caso) segue aberto ou nasceu depois dela
function etapaUnidade(cliId){
  const l = cardFuturoDe(cliId), kf = !l && futuroPendenteDe(cliId);
  if(l || kf) return {etapa: qualidadeDe(cliId).length ? "contribuicao" : "futuro", l, kf};
  const k = orientacaoDe(cliId), o = k && k.precaso.orientacao, desde = String((o||{}).em||"");
  if(o && !o.encerrada_em && k.fase==="encerrado"
    && !(D.casosDoCliente.get(cliId)||[]).some(x=>x!==k && (x.fase!=="encerrado" || String(x.criado_em||"") > desde))) return {etapa:"orientacao", k};
  return null;
}
// a ficha abre na unidade quando o cliente não tem caso nem pré-caso vivo
function abreNaUnidade(cliId){
  const c = D.cliPorId.get(cliId);
  return !!(c && etapaUnidade(cliId) && !precasosDe(c).some(p=>p.id!=="legado" && !p.so_lembrete && !p.arquivo));
}
const unCartao = (cls, titulo, corpo, extra="") => `<section class="db un-card ${cls}" aria-label="${esc(titulo)}"><div class="db-cab"><h3>${esc(titulo)}</h3>${extra}</div>${corpo}</section>`;
// coluna 1 · as datas do cliente fora de caso: tarefas do CRM, o prazo do To Do, o pedido de documentos (D-60),
// o direito provável, os próximos pagamentos e o retomar da orientação sem tarefa
function unItens(c, u){
  const nome = String(c.nome||"").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), it = [];
  for(const t of (D.tarefas||[]).filter(t=>t.cliente_id===c.id && !t.caso_id && !t.concluida && t.prazo))
    it.push({data:t.prazo, selo:/^↩/.test(t.titulo||"") ? "Retorno" : "Tarefa", tarefa:t.id,
      txt:String(t.titulo||"Tarefa").replace(new RegExp(`^\\S+ ${nome}: `), "")});
  const l = u.l, kf = u.kf;
  if(l && l.todo_prazo) it.push({data:l.todo_prazo, selo:"To Do", txt:"Prazo no To Do"});
  if(l && l.proximo_em && l.proximo_em!==l.todo_prazo) it.push({data:l.proximo_em, selo:"Documentos", txt:"Juntar os documentos da aposentadoria"});
  const dd = l ? dataDireitoDoCard(l) : kf && (kf.precaso||{}).data_direito ? {data:kf.precaso.data_direito} : null;
  if(dd) it.push({data:dd.data, selo:"Direito", txt:"Direito provável", forte:true});
  if(l || kf) for(const q of qualidadeDe(c.id)) for(const d of qualidadeProximos(q, 2))
    it.push({data:d, selo:"Pagamento", txt:`Pagar a contribuição (${qualGuia(q).replace("GPS código", "GPS")})`});
  const o = u.k && (u.k.precaso||{}).orientacao;
  if(o && o.retomar_em && !o.tarefa_id) it.push({data:o.retomar_em, selo:"Retorno", txt:`Retomar a orientação (${o.assunto||"assunto"})`});
  return it.sort((a, b)=>a.data.localeCompare(b.data));
}
// a contagem só para o que está perto (30 dias) ou vencido: "em 400 dias" no direito provável não ajuda
const unConta = iso => diasAte(iso) <= 30 ? tqConta(iso) : "";
const unLinha = x => `<div class="tq-it un-it${x.forte ? " forte" : ""}"><span class="tq-selo">${esc(x.selo)}</span>
  <div class="tq-txt"><span class="tq-data">${tqDataLinha(x.data)}</span>${unConta(x.data)}<div class="tq-desc">${esc(x.txt)}</div></div>
  ${x.tarefa ? `<button type="button" class="btn-mini" onclick="concluirTarefaSolta('${x.tarefa}')" title="Dar a tarefa por feita">Feita<span class="sr-only">: dar a tarefa por feita</span></button>` : "<span></span>"}</div>`;
const UN_MAX = 6;
function unDatas(c, u){
  const it = unItens(c, u);
  return `<section class="tq un-tq" aria-label="Prazos e tarefas"><div class="tq-cab">Prazos e tarefas <span class="tq-n">${it.length}</span>
      <button type="button" class="btn-mini un-mais" onclick="novaTarefaUnidade('${c.id}')" title="Nova tarefa do cliente, com data">Tarefa<span class="sr-only">: nova tarefa do cliente</span></button></div>
    ${it.slice(0, UN_MAX).map(unLinha).join("") || `<p class="meio-sub un-vazio">Nenhum prazo ou tarefa em aberto.</p>`}
    ${it.length > UN_MAX ? `<div class="tq-rod"><button type="button" class="tq-link" onclick="verDatasUnidade('${c.id}')">ver todos (${it.length})</button></div>` : ""}</section>`;
}
function verDatasUnidade(cliId){
  const c = D.cliPorId.get(cliId), u = c && etapaUnidade(cliId); if(!u) return;
  caixa(`<div class="adr-modal un-modal" role="dialog" aria-labelledby="un-dt-t"><h3 id="un-dt-t">Prazos e tarefas · ${esc(String(c.nome||"").split(" ")[0])}</h3>
    <div class="tq un-tq">${unItens(c, u).map(unLinha).join("")}</div>
    <div class="adr-modal-bts"><button type="button" class="adr-bt" onclick="fecharCaixa()">Fechar</button></div></div>`);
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
// (a orientação fica só no cartão da etapa)
function notasUnidade(c, u){
  return [...rapidasDoCliente(c).map(n=>({em:String(n.em||"").slice(0, 10), txt:n.texto||"", quem:n.quem||""})),
    ...(((u.l||{}).detalhes||{}).anotacoes||[]).map(a=>({em:String(a.data||"").slice(0, 10), txt:a.texto||"", quem:"To Do"}))]
    .filter(n=>n.txt).sort((a, b)=>b.em.localeCompare(a.em));
}
const unNotaLi = (n, corte) => `<li><span class="un-data">${n.em ? fmtBarra(n.em) : ""}</span><span class="un-txt">${esc(corte ? cortaFrase(n.txt, corte) : n.txt)}${n.quem ? ` <small class="meio-sub">· ${esc(n.quem)}</small>` : ""}</span></li>`;
function verNotasUnidade(cliId){
  const c = D.cliPorId.get(cliId), u = c && etapaUnidade(cliId); if(!u) return;
  caixa(`<div class="adr-modal un-modal" role="dialog" aria-labelledby="un-nt-t"><h3 id="un-nt-t">Anotações do escritório · ${esc(String(c.nome||"").split(" ")[0])}</h3>
    <ul class="un-lista">${notasUnidade(c, u).map(n=>unNotaLi(n)).join("")}</ul>
    <div class="adr-modal-bts"><button type="button" class="adr-bt" onclick="fecharCaixa()">Fechar</button></div></div>`);
}
function unNotas(c, u){
  const nt = notasUnidade(c, u), ver = nt.slice(0, 3).map(n=>unNotaLi(n, 220)).join("");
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
    ${podeAtender() ? `<div class="un-bts"><button type="button" class="btn-mini forte" onclick="preCasoDaOrientacao('${c.id}')" title="O cliente voltou com providência: abre um pré-caso novo na lista Escritório">Pré-caso<span class="sr-only">: abrir um pré-caso novo</span></button>
      <button type="button" class="btn-mini" onclick="encerrarOrientacao('${c.id}','${k.id}')" title="Nada mais a fazer: o cliente sai da Orientação e fica inativo">Encerrar<span class="sr-only"> a orientação</span></button></div>` : ""}`);
}
async function preCasoDaOrientacao(cliId){
  if(!podeAtender()) return aviso("O pré-caso é aberto pelo advogado: a recepção faz o cadastro");
  abaAtiva = 2;
  return abrirPreCasoDoMenu(cliId);
}
// o Encerrar da orientação: grava quem e quando, conclui a tarefa do retorno e desfaz em 30 segundos
async function encerrarOrientacao(cliId, casoId){
  const k = D.casoPorId.get(casoId); if(!k || !podeAtender()) return;
  if(!await confirmar("Encerrar a orientação? O cliente sai da Orientação e fica inativo.")) return;
  const antes = k.precaso||{}, o = antes.orientacao||{};
  const novo = {...antes, orientacao:{...o, encerrada_em:new Date().toISOString(), encerrada_por:(eu||{}).id||null}};
  try{ await patchCaso(casoId, {precaso:novo}); }catch(e){ return aviso("Não gravei — tente de novo"); }
  k.precaso = novo;
  const tf = o.tarefa_id && (D.tarefas||[]).find(t=>t.id===o.tarefa_id && !t.concluida);
  const marca = async feita => { if(!tf) return;
    await api(`/rest/v1/tarefas?id=eq.${tf.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({concluida:feita, concluida_em:feita ? new Date().toISOString() : null})}).catch(()=>{});
    tf.concluida = feita; };
  await marca(true);
  avisoDesfazer("Orientação encerrada", async ()=>{ await patchCaso(casoId, {precaso:antes}); k.precaso = antes; await marca(false); abaAtiva = ABA_UNIDADE; montarSidebar(); render(); abrirFicha(cliId); }, 30000);
  abaAtiva = 0; montarSidebar(); render(); abrirFicha(cliId);
}
const UN_PASSOS = [["monitorando","Monitorando"],["analisado","Analisado"],["documentacao","Documentação (D-60)"],["pronto","Pronto (D-0)"]];
const unPlanejar = (c, l) => qualidadeDe(c.id).length ? "" : `<button type="button" class="btn-mini" onclick="planejarUnidade('${c.id}','${l ? l.id : ""}')" title="Contribuições a fazer até a aposentadoria: o plano liga o aviso mensal pelo WhatsApp">Planejar<span class="sr-only"> as contribuições</span></button>`;
function planejarUnidade(cliId, lid){
  return formQualidade(cliId, "", "unidade", {lembrete_id:lid||null, q:{modalidade:"mensal", finalidade:"aposentadoria", aviso_zap:true}});
}
function unFuturo(c, l, kf){
  if(!l){   // o pré-caso já está em Futuro; o card nasce quando a ponte leva a tarefa ao To Do
    const p = (kf||{}).precaso||{};
    return unCartao("un-etapa un-futuro", "Benefício futuro",
      `<dl class="un-dl"><dt>Espécie</dt><dd>${esc(kf.beneficio || "Aposentadoria a definir")}</dd>
        <dt>Direito provável</dt><dd>${p.data_direito ? fmtBarra(p.data_direito) : "sem data"}</dd>
        <dt>Etapa</dt><dd>${p.ponte_falha ? "a tarefa não chegou ao Microsoft To Do: avise o Paulo" : "a caminho da lista Aposentadorias Futuras do Microsoft To Do (até 30 minutos)"}</dd></dl>
      ${unPlanejar(c, null) ? `<div class="un-bts">${unPlanejar(c, null)}</div>` : ""}`);
  }
  // o Em atendimento fica entre o Monitorando e o Analisado: a análise é o próximo passo
  const dd = dataDireitoDoCard(l), e = etapaDoCard(l), i = e==="atendimento" ? 1 : UN_PASSOS.findIndex(([x])=>x===e), al = alarmeDireito(l, c);
  const pcLig = cardCrm(l).precaso_id && precasosDe(c).find(p=>p.id===cardCrm(l).precaso_id && !p.so_lembrete);
  const crm = cardCrm(l), an = (crm.analise_id && (D.analises||[]).find(x=>x.id===crm.analise_id)) || analisesDe(c.id)[0], m = an && cenMelhor(an);
  return unCartao("un-etapa un-futuro", "Benefício futuro",
    `${al ? `<p class="un-alarme" role="alert"><b>Direito alcançado ${al.dias ? `há ${plu(al.dias, "dia", "dias")}` : "hoje"}: protocolar já.</b> A aposentadoria começa no dia do pedido (Lei 8.213/91, art. 49).</p>` : ""}
    <dl class="un-dl"><dt>Espécie</dt><dd>${esc(especieDoCard(l) || "Aposentadoria a definir")}</dd>
      <dt>Regra</dt><dd>${m && m.regra ? esc(m.regra) : "registre a Análise de Direito"}</dd>
      <dt>Direito provável</dt><dd>${dd ? `${fmtBarra(dd.data)} <small class="meio-sub">· ${esc(dd.fonte)}</small>` : "sem data: registre a Análise de Direito"}</dd>
      <dt>Etapa</dt><dd>${esc(rotEtapaCard(e))}</dd></dl>
    <ol class="un-passos" aria-label="Etapas da aposentadoria futura">${UN_PASSOS.map(([x, r], j)=>`<li class="${i>=0 && j<i ? "ok" : j===i ? "at" : ""}"${j===i ? ' aria-current="step"' : ""}>${esc(r)}</li>`).join("")}</ol>
    <div class="un-bts"><button type="button" class="btn-mini forte" onclick="abrirAtendimentoDoCard('${c.id}','${l.id}')" title="${pcLig ? "Continuar o atendimento ligado a este card" : "Abrir o atendimento ligado a este card"}">Atender<span class="sr-only"> pelo card</span></button>
      <button type="button" class="btn-mini" onclick="verAposFuturas('${c.id}')" title="Abrir o card inteiro: checklist, data do direito e histórico">Abrir<span class="sr-only"> o card inteiro</span></button>
      ${unPlanejar(c, l)}
      <select class="card-arquivar" aria-label="Arquivar o card" onchange="if(this.value){arquivarCard('${l.id}',this.value)}"><option value="">Arquivar…</option>${APOS_MOTIVOS.map(m=>`<option>${m}</option>`).join("")}</select></div>`);
}
// a Futura com contribuição: os planos, os próximos pagamentos e o Avisar (o aviso já passado não aparece)
function unContribuicoes(c, l){
  const qs = qualidadeDe(c.id), hj = hoje();
  const planos = qs.map(q=>`<div class="un-plano"><b>${esc(qualGuia(q))}${q.valor ? ` · ${esc(qualValor(q.valor))}` : ""}</b>
      <small class="meio-sub">${esc(QUAL_MODOS[q.modalidade]||q.modalidade)} · ${esc(qualFim(q))}</small>
      ${(px=>px.length ? `<ul class="un-lista">${px.map(d=>{ const av = q.aviso_zap && qualidadeAviso(d);
        return `<li><span class="un-data">${fmtBarra(d)}</span><span class="un-txt">pagar até${av && av >= hj ? ` <small class="meio-sub">· aviso ${fmtBarra(av).slice(0, 5)}</small>` : ""}</span></li>`; }).join("")}</ul>` : `<p class="meio-sub">Sem pagamento por vir.</p>`)(qualidadeProximos(q, 3))}
      <div class="un-bts"><button type="button" class="btn-mini${q.aviso_zap ? " forte" : ""}" aria-pressed="${!!q.aviso_zap}" onclick="alternarZapQualidade('${q.id}',${!q.aviso_zap})"
        title="${q.aviso_zap ? "Aviso ligado: o WhatsApp lembra o cliente no primeiro dia útil do mês de cada pagamento. Clique para desligar" : "Avisar o cliente pelo WhatsApp no primeiro dia útil do mês de cada pagamento"}">Avisar<span class="sr-only">${q.aviso_zap ? ": ligado" : ": desligado"}</span></button>
        <button type="button" class="btn-mini" onclick="verQualidade('${c.id}')" title="Abrir o plano: calendário e avisos enviados">Abrir<span class="sr-only"> o plano</span></button>
        <small class="meio-sub">${q.aviso_zap ? "WhatsApp no 1º dia útil do mês" : "sem aviso pelo WhatsApp"}</small></div></div>`).join("");
  return unCartao("un-etapa un-contrib", "Contribuições",
    `${planos}<p class="meio-sub un-nota">O escritório não confere o pagamento: a confirmação vem do CNIS na revisão.</p>`,
    `<button type="button" class="btn-mini un-mais" onclick="planejarUnidade('${c.id}','${l ? l.id : ""}')" title="Outro plano de contribuições">Incluir<span class="sr-only"> outro plano de contribuições</span></button>`);
}
function painelUnidade(c){
  const u = etapaUnidade(c.id); if(!u) return "";
  const etapa = u.etapa==="orientacao" ? unOrientacao(c, u.k)
    : `<div class="un-pilha">${unFuturo(c, u.l, u.kf)}${u.etapa==="contribuicao" ? unContribuicoes(c, u.l) : ""}</div>`;
  return `<div class="un" data-etapa="${u.etapa}">
    <div class="un-cab"><span class="un-selo un-selo-${u.etapa}">${esc(UN_ROT[u.etapa])}</span></div>
    ${barraPergunteIA(null, u.etapa==="orientacao" ? "orientacao" : "futura", c.id)}
    <div class="un-grade">${unDatas(c, u)}${unNotas(c, u)}${etapa}</div></div>`;
}
// F1178 · o desfecho Futura do caso em formação: o pré-caso vai a Futuro com a data do direito (a da análise já vem
// preenchida) e, marcada a contribuição, o plano abre em seguida. A ponte do To Do leva a tarefa a Aposentadorias
// Futuras e cria o card; o pré-caso que já veio de um card atualiza o card com a análise.
async function futuraDoPc(cliId, casoId){
  const c = D.cliPorId.get(cliId), k = D.casoPorId.get(casoId); if(!c || !k) return;
  const a = analisesDaVez(c)[0] || null, b = baseDesfecho(c, a);
  const v = await moverPreCaso(cliId, casoId, "futuro", {data: b.data && b.data > hoje() ? b.data : "", analise_id: a ? a.id : null});
  if(!v) return;
  const lid = (k.precaso||{}).lembrete_id;
  if(lid && a) await cardDaAnalise(cliId, lid, a, {...b, data:v.data, fonte: v.data===b.data ? b.fonte : "informada no CRM"});
  repintarFicha();
  if(v.contrib==="sim") planejarUnidade(cliId, lid);
}
