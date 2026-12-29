// ══════════════════════════════════════════════════════════════════════════
// F1180 · A UNIDADE VISUAL DAS ETAPAS (pedido do Paulo, 10.12.2026; artefato aprovado
// https://claude.ai/artifact/XEJkgPXpqE9513YEiWqcuL). O cliente sem caso em andamento abre na aba da etapa,
// com a mesma moldura do caso em formação (F1171): Pergunte à IA no alto e três colunas, Prazos e tarefas
// (o mesmo cartão .tq do caso), Anotações do escritório e o cartão da etapa. As etapas decorrem do desfecho:
//  · Orientação: o pré-caso encerrado pelo Orientar (precaso.orientacao), não encerrada e sem caso aberto depois dela;
//  · Aposentadoria futura: o card aposentadoria_futura ativo (lembretes) ou, até o card nascer, o pré-caso movido a
//    Futuro. Até 31/12/2026 (F602b) quem move a tarefa para 🙏 Aposentadorias Futuras é o colaborador, no To Do; o
//    migrar.py liga o card novo ao pré-caso, e a data e a análise do desfecho valem no card (pcDoCard);
//  · Futura com contribuição: a futura com plano de contribuições ativo (qualidade_planos), cujo Avisar liga o
//    WhatsApp no primeiro dia útil do mês de cada pagamento (zap_gerar_avisos_qualidade). O escritório não confere
//    o pagamento: a confirmação vem do CNIS na revisão.
// O Em formação continua no Casos ▾ (F1171), com a mesma moldura.
// ══════════════════════════════════════════════════════════════════════════
const ABA_UNIDADE = 10;
const UN_ROT = {orientacao:"Orientação", futuro:"Aposentadoria futura", contribuicao:"Futura com contribuição"};
const UN_ABA = {orientacao:"Orientação", futuro:"Futura", contribuicao:"Contribuição"};
const UN_TIT = {orientacao:"orientação prestada, sem providência; o retorno combinado está em Prazos e tarefas",
  futuro:"sem processo: o escritório acompanha a aposentadoria futura até o direito",
  contribuicao:"sem processo: aposentadoria futura com contribuições a pagar; o WhatsApp avisa no mês de cada pagamento"};
// a tarefa do CRM dada por feita (ou reaberta, no Desfazer); devolve false se o banco não gravou, e a tarefa fica como estava
async function unMarcaTarefa(tf, feita){
  if(!tf) return true;
  try{ await api(`/rest/v1/tarefas?id=eq.${tf.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({concluida:feita, concluida_em:feita ? new Date().toISOString() : null})}); }
  catch(e){ return false; }
  tf.concluida = feita;
  return true;
}
const unRetorno = o => (o && o.tarefa_id && (D.tarefas||[]).find(t=>t.id===o.tarefa_id)) || null;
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
// F1180 · o Pergunte à IA da unidade leva os dados da etapa, que o conector não lê: a orientação prestada; ou o card
// (espécie, regra, data provável, etapa) e os planos de contribuição com as próximas guias
function unidadeParaIA(cliId){
  const u = etapaUnidade(cliId); if(!u) return null;
  if(u.etapa==="orientacao"){ const o = u.k.precaso.orientacao||{};
    return {etapa:"Orientação", assunto:o.assunto, orientado:o.texto, orientado_em:String(o.em||"").slice(0, 10), retomar_em:o.retomar_em}; }
  const l = u.l, p = l ? pcDoCard(l) : ((u.kf||{}).precaso||{}), dd = l ? dataDireitoDoCard(l) : null;
  const aid = l ? (cardCrm(l).analise_id || p.analise_id) : p.analise_id, an = aid && (D.analises||[]).find(x=>x.id===aid), m = an && cenMelhor(an);
  return {etapa:UN_ROT[u.etapa], especie: l ? especieDoCard(l) : (u.kf||{}).beneficio, regra: m ? m.regra : null,
    direito_provavel: dd ? dd.data : p.data_direito, etapa_do_card: l ? rotEtapaCard(etapaDoCard(l)) : (p.analise_id ? "Analisado" : "Monitorando"),
    contribuicoes: qualidadeDe(cliId).map(q=>({guia:qualGuia(q), codigo:q.codigo, valor:q.valor, modalidade:q.modalidade, fim:q.fim,
      aviso_whatsapp:!!q.aviso_zap, proximas_guias:qualidadeProximos(q, 3).map(d=>({competencia:unCompetencia(q, d), pagar_ate:d}))}))};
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
  // as tarefas criadas no caso em formação (andamento_tarefas dos pré-casos) seguem abertas depois do desfecho; uma
  // linha por anotação e data, como no cartão do caso (F1107: vários atribuídos, uma tarefa)
  const andTxt = id => ((D._andsFicha||[]).find(a=>a.id===id)||{}).texto || "", uma = new Set();
  for(const k of (D.casosDoCliente.get(c.id)||[]).filter(k=>k.pre_caso))
    for(const t of ((D.tarefasPorCaso && D.tarefasPorCaso.get(k.id))||[]).filter(t=>!t.concluida_em && t.lembrar_em)){
      const ch = `${t.andamento_id||t.id}|${t.lembrar_em}`; if(uma.has(ch)) continue; uma.add(ch);
      it.push({data:String(t.lembrar_em).slice(0, 10), selo:"Tarefa", tq:[k.id, t.id], txt:t.titulo || tqDaAnotacao({andamentos:{texto:andTxt(t.andamento_id)}})});
    }
  const l = u.l, kf = u.kf;
  if(l && l.todo_prazo) it.push({data:l.todo_prazo, selo:noModelo("Retorno", "To Do"), txt:noModelo("Acompanhar a aposentadoria futura", "Prazo no To Do"), quem:quemDoCard(l)});
  if(l && l.proximo_em && l.proximo_em!==l.todo_prazo) it.push({data:l.proximo_em, selo:"Documentos", txt:"Juntar os documentos da aposentadoria"});
  const dd = l ? dataDireitoDoCard(l) : kf && (kf.precaso||{}).data_direito ? {data:kf.precaso.data_direito} : null;
  if(dd) it.push({data:dd.data, selo:"Direito", txt:"Direito provável", forte:true});
  if(l || kf) for(const q of qualidadeDe(c.id)) for(const d of qualidadeProximos(q, 2))
    it.push({data:d, selo:"Pagamento", txt:`Pagar a competência ${unCompetencia(q, d)} (${qualGuia(q).replace("GPS código", "GPS")})`});
  const o = u.k && (u.k.precaso||{}).orientacao;
  if(o && o.retomar_em && !o.tarefa_id) it.push({data:o.retomar_em, selo:"Retorno", txt:`Retomar a orientação (${o.assunto||"assunto"})`});
  return it.sort((a, b)=>a.data.localeCompare(b.data));
}
// a contagem só para o que está perto (30 dias) ou vencido: "em 400 dias" no direito provável não ajuda
const unConta = iso => diasAte(iso) <= 30 ? tqConta(iso) : "";
// o ano aparece quando não é o corrente: o direito provável de 2028 não pode ler como deste ano
const unData = iso => iso.slice(0, 4)!==hoje().slice(0, 4) ? fmtBarra(iso) : tqDataLinha(iso);
const unLinha = x => `<div class="tq-it un-it${x.forte ? " forte" : ""}"><span class="tq-selo">${esc(x.selo)}</span>
  <div class="tq-txt"><span class="tq-data">${unData(x.data)}</span>${unConta(x.data)}<div class="tq-desc">${esc(x.txt)}</div>${(x.quem||[]).length ? `<div class="an-m">Atribuído a: ${x.quem.map(id=>anAv(id, "an-avm")).join(" ")}</div>` : ""}</div>
  ${x.tarefa || x.tq ? `<button type="button" class="btn-mini" onclick="${x.tq ? `unConcluirTq('${x.tq[0]}','${x.tq[1]}')` : `concluirTarefaSolta('${x.tarefa}')`}" title="Dar a tarefa por feita">Feita<span class="sr-only">: dar a tarefa por feita</span></button>` : "<span></span>"}</div>`;
// a tarefa do caso em formação se conclui como no cartão do caso (todos os atribuídos); a unidade repinta depois
async function unConcluirTq(casoId, id){
  const k = D.casoPorId.get(casoId); if(!k) return;
  if(!_TQ.has(casoId)) await tqCarregar(k);
  const antes = _desfazer;
  await tqConcluir(casoId, id, true); repintarFicha(); pcliMontar();
  // o Desfazer do tqConcluir reabre a tarefa; a unidade repinta junto
  const v = _desfazer; if(typeof v==="function" && v!==antes) _desfazer = async () => { const r = await v(); repintarFicha(); return r; };
}
const UN_MAX = 6;
function unDatas(c, u){
  const it = unItens(c, u);
  return `<section class="tq un-tq" aria-label="Prazos e tarefas"><div class="tq-cab">Prazos e tarefas <span class="tq-n">${it.length}</span></div>
    ${it.slice(0, UN_MAX).map(unLinha).join("") || `<p class="meio-sub un-vazio">Nenhum prazo ou tarefa em aberto.</p>`}
    ${it.length > UN_MAX ? `<div class="tq-rod"><button type="button" class="tq-link" onclick="verDatasUnidade('${c.id}')">ver todos (${it.length})</button></div>` : ""}</section>`;
}
function verDatasUnidade(cliId){
  const c = D.cliPorId.get(cliId), u = c && etapaUnidade(cliId); if(!u) return;
  caixa(`<div class="adr-modal un-modal gaveta" role="dialog" aria-labelledby="un-dt-t"><h3 id="un-dt-t">Prazos e tarefas · ${esc(String(c.nome||"").split(" ")[0])}</h3>
    <div class="tq un-tq">${unItens(c, u).map(unLinha).join("")}</div>
    <div class="adr-modal-bts"><button type="button" class="adr-bt" onclick="fecharCaixa()">Fechar</button></div></div>`);
}
// F1430 · cliente sem caso: o Anotar com o card cria a tarefa da unidade (tarefas.particular_de, uma por pessoa), com a regra do
// Anotar único (F1427): só a pessoa, prazo hoje (amanhã depois das 20h); só o prazo, atribuída a quem escreve. Sem prazo fatal (não há caso)
const _unPa = {};
const unPa = id => _unPa[id] || (_unPa[id] = {quem:[], data:"", fatal:false, modo:"nota"});
document.addEventListener("click", e=>{
  const b = e.target.closest && e.target.closest(".un-pa [data-pc]"); if(!b || b.dataset.pc==="anotar") return;
  const el = b.closest(".un-pa"); el.pa = unPa(el.dataset.unPa); pclPaAcao(el, b, b.dataset.pc);
});
async function unAnotar(b, cliId){
  const pa = unPa(cliId), c = D.cliPorId.get(cliId);
  if(!pclPaTf(pa) || !c) return anGravar(b, cliId, null, {distribuida:{em:new Date().toISOString(), por:eu.id, unidade:true}});
  const ta = b.closest(".an-esc").querySelector("textarea"), txt = ta.value.trim(), imp = anImp(b);
  if(!txt){ aviso("Escreva a anotação"); return ta.focus(); }
  const gente = pessoasQueFazem(), quem = (pa.quem.length ? pa.quem : [eu.id]).filter(id=>gente.some(x=>x.id===id)), data = pa.data || pclPaDataPadrao();
  if(!quem.length) return aviso("Escolha a pessoa em Atribuído a");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(data) || data < hoje()) return aviso("Escolha uma data de hoje em diante");
  b.disabled = true; let tfs;
  try{
    tfs = await api(`/rest/v1/tarefas`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify(quem.map(id=>({cliente_id:cliId, caso_id:null, titulo:`📌 ${c.nome}: ${txt}`.slice(0, 200), prazo:data, particular_de:id, ...(imp ? {importante:true} : {})})))}) || [];
  }catch(e){ b.disabled = false; return aviso("Não gravei a tarefa: tente de novo"); }
  b.disabled = false; (D.tarefas = D.tarefas||[]).push(...tfs);
  ta.value = ""; anImpPoe(b, false); Object.assign(pa, {modo:"nota", quem:[], data:"", fatal:false}); repintarFicha(); pcliMontar();
  const nomes = quem.map(id=>((D.colPorId.get(id)||{}).nome||"").split(" ")[0]).join(" e "), ids = tfs.map(t=>t.id);
  avisoDesfazer(`Tarefa para ${nomes}, ${fmtBarra(data).slice(0,5)}`, async ()=>{
    try{ await api(`/rest/v1/tarefas?id=in.(${ids.join(",")})`,{method:"DELETE"}); }catch(e){ return aviso("Não foi possível desfazer"); }
    D.tarefas = D.tarefas.filter(t=>!ids.includes(t.id)); repintarFicha(); pcliMontar();
  }, 30000);
}
// coluna 2 · as anotações do escritório sobre o cliente: as do atendimento (andamentos dos pré-casos e as da gaveta
// Anotações, campos.atendimento, com os filtros do cartão do caso em formação), as rápidas do CRM e as do Microsoft
// To Do do card, sem repetir o mesmo texto (a orientação fica só no cartão da etapa)
// F1460 · e as escritas no CRM no caso encerrado da mesma tarefa, de antes de ela ir para 🙏 Aposentadorias Futuras; as do To Do desse
// caso já estão no card, que segue a tarefa. linhas: os andamentos já lidos pelo painel lateral
function notasUnidade(c, u, linhas){
  const tk = ((u.l||{}).detalhes||{}).todo_task_id, meus = D.casosDoCliente.get(c.id)||[], irmao = new Set(meus.filter(k=>tk && k.todo_task_id===tk).map(k=>k.id));
  const ks = meus.filter(k=>k.pre_caso), pcs = new Set([...ks.map(k=>k.id), ...irmao]);
  const pcIds = new Set([...ks.flatMap(k=>[k.id, (k.precaso||{}).id]), ...(((c.campos||{}).pc_arquivados)||[]).map(p=>p.id)].filter(Boolean));
  // F1386 · as linhas vão ao componente único; o que vem da gaveta, das rápidas e do card do To Do é lista (sem ações de andamento)
  const ands = (linhas || (D._andsFicha||[]).filter(a=>pcs.has(a.caso_id))).filter(a=>!(a.origem==="todo" && irmao.has(a.caso_id)));
  // F1409 · a gaveta e as rápidas da ficha passam por anDaFicha: o autor edita e apaga (o resumo da gravação inclusive)
  const daFicha = anDaFicha(c, n=>n.origem==="rapida" || (!n.and_id && (!n.precaso_id || pcIds.has(n.precaso_id))));
  return anJuntar(ands, [...daFicha, ...(((c.campos||{}).rapidas)||[]),
    ...(((u.l||{}).detalhes||{}).anotacoes||[]).map(a=>({em:a.data, texto:a.texto, quem:a.inicial ? "ini:"+a.inicial : "To Do"}))]);
}
// o Escrever da unidade: a anotação fica no cliente, já distribuída (ele não tem caso a que levá-la)
function unEscrever(cliId){ anotacaoRapida(null, cliId); arUnidade = cliId; }
function unNotas(c, u){
  return unCartao("un-notas", "Anotações do escritório",
    `<div class="pa-sec un-pa${pclPaTf(unPa(c.id)) ? " modo-tf" : ""}" data-un-pa="${c.id}">` + anEscrever("Escrever sobre o cliente", "", `onclick="unAnotar(this,'${c.id}')"`) + (pclGrava() ? pclPaOp(unPa(c.id), "", true) : "") + `</div>` + anHtml("un-"+c.id, ()=>notasUnidade(c, u), {casos:(D.casosDoCliente.get(c.id)||[]).filter(k=>k.pre_caso).map(k=>k.id), dias:AN_DIAS, vazio:"Nenhuma anotação ainda."}));
}
// coluna 3 · o cartão da etapa
function unOrientacao(c, k){
  const o = (k.precaso||{}).orientacao||{}, quem = [((D.colPorId.get(o.por)||{}).nome||"").split(" ")[0], o.em ? fmtBarra(String(o.em).slice(0, 10)) : ""].filter(Boolean).join(", ");
  // o retorno segue a tarefa: remarcada no Prazos e tarefas, a data é a dela; feita, o retorno aconteceu
  const tf = unRetorno(o), ret = tf ? (tf.concluida ? "retorno feito" : tf.prazo ? fmtBarra(tf.prazo) : "sem data") : o.retomar_em ? fmtBarra(o.retomar_em) : "sem retorno combinado";
  // F602b · até a ponte voltar, a tarefa do Escritório se conclui à mão no To Do; o mover_para sai quando ela se conclui
  const todo = pcNaMao() && k.mover_para===PC_MOVER_PARA.arquivo;
  return unCartao("un-etapa un-orient", "Orientação prestada",
    `<dl class="un-dl"><dt>Assunto</dt><dd>${esc(o.assunto||"—")}</dd><dt>Orientação</dt><dd>${esc(o.texto||"—")}</dd>
      <dt>Retomar em</dt><dd>${esc(ret)}</dd>${quem ? `<dt>Registrada</dt><dd>${esc(quem)}</dd>` : ""}</dl>
    ${todo ? `<p class="meio-sub un-nota" data-un-todo>Falta concluir a tarefa da lista 🙋 Escritório no Microsoft To Do.</p>` : ""}
    ${podeAtender() ? `<div class="un-bts"><button type="button" class="btn-mini forte" onclick="preCasoDaOrientacao('${c.id}','${k.id}')" title="O cliente voltou com providência: abre um pré-caso novo na lista Escritório e dá o retorno por feito">Virar pré-caso<span class="sr-only">: abrir um pré-caso novo</span></button>
      <button type="button" class="btn-mini" onclick="encerrarOrientacao('${c.id}','${k.id}')" title="Nada mais a fazer: o cliente sai da Orientação e fica inativo">Encerrar<span class="sr-only"> a orientação</span></button></div>` : ""}`);
}
async function preCasoDaOrientacao(cliId, casoId){
  if(!podeAtender()) return aviso("O pré-caso é aberto pelo advogado: a recepção faz o cadastro");
  esconderDesfazer();   // o Desfazer do Orientar ainda na tela não pode reabrir o pré-caso antigo ao lado do novo
  const tf = unRetorno(((D.casoPorId.get(casoId)||{}).precaso||{}).orientacao);
  abaAtiva = 2;
  await abrirPreCasoDoMenu(cliId);
  // o pré-caso nasceu: o retorno combinado na orientação cumpriu o papel
  const c = D.cliPorId.get(cliId);
  if(tf && !tf.concluida && c && pcDaFicha(c).lista.some(x=>!x.so_lembrete && x.caso_id) && !await unMarcaTarefa(tf, true))
    aviso("Pré-caso aberto, mas a tarefa do retorno segue aberta: conclua em Prazos e tarefas");
}
// o Encerrar da orientação: grava quem e quando, conclui a tarefa do retorno e desfaz em 30 segundos
async function encerrarOrientacao(cliId, casoId){
  const k = D.casoPorId.get(casoId); if(!k || !podeAtender()) return;
  if(!await confirmar("Encerrar a orientação? O cliente sai da Orientação e fica inativo.")) return;
  const antes = k.precaso||{}, o = antes.orientacao||{};
  const novo = {...antes, orientacao:{...o, encerrada_em:new Date().toISOString(), encerrada_por:(eu||{}).id||null}};
  try{ await patchCaso(casoId, {precaso:novo}); }catch(e){ return aviso("Não gravei — tente de novo"); }
  k.precaso = novo;
  const tf0 = unRetorno(o), tf = tf0 && !tf0.concluida ? tf0 : null;
  const feita = await unMarcaTarefa(tf, true);
  avisoDesfazer(feita ? "Orientação encerrada" : "Orientação encerrada; a tarefa do retorno segue aberta: conclua em Prazos e tarefas", async ()=>{
    try{ await patchCaso(casoId, {precaso:antes}); }catch(e){ return aviso("Não desfiz — tente de novo"); }
    k.precaso = antes;
    if(feita && !await unMarcaTarefa(tf, false)) aviso("A orientação voltou, mas a tarefa do retorno segue concluída: reabra em Prazos e tarefas");
    abaAtiva = ABA_UNIDADE; montarSidebar(); render(); abrirFicha(cliId); }, 30000);
  abaAtiva = 0; montarSidebar(); render(); abrirFicha(cliId);
}
const UN_PASSOS = [["monitorando","Monitorando"],["analisado","Analisado"],["documentacao","Documentação (D-60)"],["pronto","Pronto (D-0)"]];
const unPlanejar = (c, l) => qualidadeDe(c.id).length ? "" : `<button type="button" class="btn-mini" onclick="planejarUnidade('${c.id}','${l ? l.id : ""}')" title="Contribuições a fazer até a aposentadoria: o plano liga o aviso mensal pelo WhatsApp">Planejar<span class="sr-only"> as contribuições</span></button>`;
function planejarUnidade(cliId, lid, depois){
  return formQualidade(cliId, "", "unidade", {lembrete_id:lid||null, q:{modalidade:"mensal", finalidade:"aposentadoria", aviso_zap:true}, ...(depois ? {depois} : {})});
}
// o que falta para o card nascer: até 31/12/2026 (F602b) o colaborador move a tarefa no To Do; com a ponte, ela move
function unPendente(p, k){
  if(!emTransicaoTodo()) return "O card não foi criado: use o Atender e registre a Futura de novo.";   // F1560 · o card nasce no moverPreCaso
  if(!PC_MOVER_LIGADO) return `${(k||{}).todo_task_id ? "Falta mover a tarefa do Microsoft To Do para a lista 🙏 Aposentadorias Futuras"
    : "Falta criar a tarefa do cliente na lista 🙏 Aposentadorias Futuras do Microsoft To Do"}: o card aparece na sincronização seguinte (de 30 em 30 minutos, das 10h às 23h).`;
  return p.ponte_falha ? "A tarefa não chegou ao Microsoft To Do: avise o Paulo." : "A tarefa está a caminho da lista 🙏 Aposentadorias Futuras do Microsoft To Do (até 30 minutos).";
}
// a Futura no card que o cliente já tinha: até a ponte voltar (F602b), a tarefa da 🙋 Escritório se conclui à mão;
// a nota sai quando o migrar.py vê a tarefa concluída e limpa a marca
const unConcluirTf = (c, l) => pcNaMao() && (D.casosDoCliente.get(c.id)||[]).some(k=>k.todo_task_id && k.mover_para===PC_MOVER_PARA.arquivo
  && (k.precaso||{}).so_lembrete && (k.precaso||{}).lembrete_id===l.id)
  ? `<p class="meio-sub un-nota" data-un-todo>Falta concluir a tarefa da lista 🙋 Escritório do Microsoft To Do: o card já é a tarefa do cliente</p>` : "";
function unFuturo(c, l, kf){
  if(!l){   // o pré-caso já está em Futuro e o card ainda não nasceu
    const p = (kf||{}).precaso||{}, an = p.analise_id && (D.analises||[]).find(x=>x.id===p.analise_id), m = an && cenMelhor(an);
    return unCartao("un-etapa un-futuro", "Benefício futuro",
      `<dl class="un-dl"><dt>Espécie</dt><dd>${esc(kf.beneficio || "Aposentadoria a definir")}</dd>
        <dt>Regra</dt><dd>${m && m.regra ? esc(m.regra) : "registre a Análise de Direito"}</dd>
        <dt>Direito provável</dt><dd>${p.data_direito ? fmtBarra(p.data_direito) : "sem data"}</dd>
        <dt>Etapa</dt><dd>${p.analise_id ? "Analisado" : "Monitorando: registre a Análise de Direito"}</dd></dl>
      <p class="meio-sub un-nota" data-un-todo>${esc(unPendente(p, kf))}</p>
      ${podeAtender() ? `<div class="un-bts"><button type="button" class="btn-mini forte" data-un-atender onclick="moverPreCaso('${c.id}','${kf.id}','ativo')" title="O cliente voltou antes da hora: o pré-caso volta ao atendimento na lista Escritório">Atender<span class="sr-only"> o cliente</span></button>
        ${unPlanejar(c, null)}
        <select class="card-arquivar" data-un-arquivar aria-label="Arquivar a aposentadoria futura" onchange="if(this.value){arquivarFuturaPendente('${c.id}','${kf.id}',this.value)}"><option value="">Arquivar…</option>${APOS_MOTIVOS.map(m=>`<option>${m}</option>`).join("")}</select></div>` : ""}`);
  }
  // o Em atendimento fica entre o Monitorando e o Analisado: nenhum passo é o atual até a análise
  const dd = dataDireitoDoCard(l), e = etapaDoCard(l), i = e==="atendimento" ? 0.5 : UN_PASSOS.findIndex(([x])=>x===e), al = alarmeDireito(l, c);
  const pcLig = cardCrm(l).precaso_id && precasosDe(c).find(p=>p.id===cardCrm(l).precaso_id && !p.so_lembrete);
  const crm = cardCrm(l), aid = crm.analise_id || pcDoCard(l).analise_id;
  const an = (aid && (D.analises||[]).find(x=>x.id===aid)) || analisesDe(c.id)[0], m = an && cenMelhor(an);
  return unCartao("un-etapa un-futuro", "Benefício futuro",
    `${al ? `<p class="un-alarme" role="alert"><b>Direito alcançado ${al.dias ? `há ${plu(al.dias, "dia", "dias")}` : "hoje"}: protocolar já.</b> A aposentadoria começa no dia do pedido (Lei 8.213/91, art. 49).</p>` : ""}
    <dl class="un-dl"><dt>Espécie</dt><dd>${esc(especieDoCard(l) || "Aposentadoria a definir")}</dd>
      <dt>Regra</dt><dd>${m && m.regra ? esc(m.regra) : "registre a Análise de Direito"}</dd>
      <dt>Direito provável</dt><dd>${dd ? `${fmtBarra(dd.data)} <small class="meio-sub">· ${esc(dd.fonte)}</small>` : "sem data: registre a Análise de Direito"}</dd>
      <dt>Etapa</dt><dd>${esc(rotEtapaCard(e))}</dd></dl>
    ${unConcluirTf(c, l)}
    <ol class="un-passos" aria-label="Etapas da aposentadoria futura">${UN_PASSOS.map(([x, r], j)=>`<li class="${i>=0 && j<i ? "ok" : j===i ? "at" : ""}"${j===i ? ' aria-current="step"' : ""}>${esc(r)}</li>`).join("")}</ol>
    <div class="un-bts"><button type="button" class="btn-mini forte" onclick="abrirAtendimentoDoCard('${c.id}','${l.id}')" title="${pcLig ? "Continuar o atendimento ligado a este card" : "Abrir o atendimento ligado a este card"}">Atender<span class="sr-only"> pelo card</span></button>
      <button type="button" class="btn-mini" onclick="verAposFuturas('${c.id}')" title="Abrir o card inteiro: checklist, data do direito e histórico">Abrir<span class="sr-only"> o card inteiro</span></button>
      ${unPlanejar(c, l)}
      <select class="card-arquivar" aria-label="Arquivar o card" onchange="if(this.value){arquivarUnidade('${c.id}','${l.id}',this.value)}"><option value="">Arquivar…</option>${APOS_MOTIVOS.map(m=>`<option>${m}</option>`).join("")}</select></div>`);
}
// a competência que o pagamento quita: a primeira do plano (inicio) mais os meses desde o primeiro vencimento; sem o
// início, a do mês anterior ao vencimento (GPS e DAS vencem no mês seguinte ao da competência)
function unCompetencia(q, d){
  const mes = x => +x.slice(0, 4)*12 + +x.slice(5, 7) - 1, base = String(q.pagar_ate || q.inicio || ""), ini = String(q.inicio || "");
  const n = /^\d{4}-\d{2}/.test(base) && /^\d{4}-\d{2}/.test(ini) ? mes(ini) + mes(d) - mes(base) : mes(d) - 1;
  return `${String(n % 12 + 1).padStart(2, "0")}/${Math.floor(n / 12)}`;
}
// o andamento do plano pelo calendário (o escritório não confere o pagamento): quantas guias já venceram, de quantas
function unAndamento(q){
  const base = String(q.pagar_ate || q.inicio || "").slice(0, 10); if(!/^\d{4}-\d{2}-\d{2}$/.test(base)) return "";
  const ds = qualidadeProximos(q, 400, base), venc = ds.filter(d=>d < hoje()).length;
  return q.fim && ds.length ? `${venc} de ${plu(ds.length, "guia", "guias")} do plano vencida${venc===1 ? "" : "s"}, a última em ${fmtBarra(ds[ds.length - 1])}`
    : venc ? `${plu(venc, "guia vencida", "guias vencidas")} desde ${fmtBarra(base)}` : `primeira guia em ${fmtBarra(base)}`;
}
// a Futura com contribuição: a guia, a competência em aberto e as seguintes, com o aviso de cada uma (o já passado não
// aparece), e o andamento do plano. O Avisar fica no alto do cartão (com mais de um plano, em cada plano)
// nome acessível fixo com aria-pressed; o texto visível diz o estado
const unAvisar = q => `<button type="button" class="btn-mini${q.aviso_zap ? " forte" : ""} un-mais" data-un-avisar="${q.aviso_zap ? "ligado" : "desligado"}" aria-label="Aviso pelo WhatsApp" aria-pressed="${!!q.aviso_zap}" data-q="${q.id}" onclick="unAvisarClique('${q.id}',${!q.aviso_zap})"
  title="${q.aviso_zap ? "Aviso ligado: o WhatsApp lembra o cliente no primeiro dia útil do mês de cada pagamento. Clique para desligar" : "Avisar o cliente pelo WhatsApp no primeiro dia útil do mês de cada pagamento"}">${q.aviso_zap ? "Aviso ligado" : "Avisar"}</button>`;
// a ficha repinta ao mudar o aviso: o foco do teclado volta ao mesmo Avisar
async function unAvisarClique(id, ligado){
  await alternarZapQualidade(id, ligado);
  const b = document.querySelector(`.painel.ativo [data-un-avisar][data-q="${id}"]`); if(b) b.focus();
}
// o Gerar guia abre o gerador oficial: o SAL da Receita para a GPS, o serviço do gov.br para o DAS do MEI
const unGuia = q => `<a class="btn-mini" href="${q.codigo==="MEI" ? "https://www.gov.br/pt-br/servicos/emitir-das-para-pagamento-de-tributos-do-mei" : "https://sal.rfb.gov.br/"}" target="_blank" rel="noopener" title="${q.codigo==="MEI" ? "Emitir o DAS do MEI no gov.br" : "Gerar a GPS no SAL da Receita Federal"} (abre em nova aba)">Gerar guia</a>`;
function unContribuicoes(c, l){
  const qs = qualidadeDe(c.id), hj = hoje(), um = qs.length===1;
  const venc = (q, d) => { const av = q.aviso_zap && qualidadeAviso(d);
    return `competência <b>${unCompetencia(q, d)}</b> · pagar até <b>${fmtBarra(d)}</b>${av && av >= hj ? ` <small class="meio-sub">· aviso no WhatsApp em ${fmtBarra(av).slice(0, 5)}</small>` : ""}`; };
  const planos = qs.map(q=>{ const px = qualidadeProximos(q, 3), and = unAndamento(q);
    return `<div class="un-plano"><b>${esc(qualGuia(q))}${q.valor ? ` · ${esc(qualValor(q.valor))}` : ""}</b>
      <small class="meio-sub">${esc(QUAL_MODOS[q.modalidade]||q.modalidade)} · ${esc(qualFim(q))}</small>
      ${px.length ? `<dl class="un-dl"><dt>Em aberto</dt><dd class="un-pag">${venc(q, px[0])}</dd>
        ${px.length > 1 ? `<dt>Seguintes</dt><dd><ul class="un-lista">${px.slice(1).map(d=>`<li class="un-pag"><span class="un-txt">${venc(q, d)}</span></li>`).join("")}</ul></dd>` : ""}
        ${and ? `<dt>Andamento</dt><dd>${esc(and)}</dd>` : ""}</dl>` : `<p class="meio-sub">Sem pagamento por vir.</p>`}
      <div class="un-bts">${um ? "" : unAvisar(q)}<button type="button" class="btn-mini" onclick="verQualidade('${c.id}')" title="Abrir o plano: calendário e avisos enviados">Abrir<span class="sr-only"> o plano</span></button>
        ${unGuia(q)}
        ${um ? `<button type="button" class="btn-mini" onclick="planejarUnidade('${c.id}','${l ? l.id : ""}')" title="Outro plano de contribuições">Incluir<span class="sr-only"> outro plano de contribuições</span></button>` : ""}
        <small class="meio-sub">${q.aviso_zap ? "WhatsApp no 1º dia útil do mês" : "sem aviso pelo WhatsApp"}</small></div></div>`; }).join("");
  return unCartao("un-etapa un-contrib", "Contribuições",
    `${planos}${um ? "" : `<div class="un-bts"><button type="button" class="btn-mini" onclick="planejarUnidade('${c.id}','${l ? l.id : ""}')" title="Outro plano de contribuições">Incluir<span class="sr-only"> outro plano de contribuições</span></button></div>`}
    <p class="meio-sub un-nota">O escritório não confere o pagamento: a confirmação vem do CNIS na revisão.</p>`,
    um ? unAvisar(qs[0]) : "");
}
function painelUnidade(c){
  const u = etapaUnidade(c.id); if(!u) return "";
  const etapa = u.etapa==="orientacao" ? unOrientacao(c, u.k)
    : `<div class="un-pilha">${unFuturo(c, u.l, u.kf)}${u.etapa==="contribuicao" ? unContribuicoes(c, u.l) : ""}</div>`;
  return `<div class="un" data-etapa="${u.etapa}">
    ${barraPergunteIA(null, u.etapa==="orientacao" ? "orientacao" : "futura", c.id)}
    <div class="un-grade">${unDatas(c, u)}${unNotas(c, u)}${etapa}</div></div>`;
}
// o Arquivar da unidade: o card arquiva com o motivo e, havendo plano de contribuições, o plano e o aviso pelo WhatsApp
// se encerram junto (já marcado para quem faleceu, aposentou, desistiu ou ficou sem direito)
const UN_FIM_PLANO = ["Faleceu", "Já aposentado", "Desistiu", "Sem direito"];
// o Arquivar com plano de contribuições pergunta o destino do plano (já marcado para encerrar quando o motivo o pede):
// devolve null (cancelou), true (encerrar o plano e o aviso) ou false (manter)
async function unFimDoPlano(qs, motivo){
  if(!qs.length) return false;
  const enc = UN_FIM_PLANO.includes(motivo);
  const v = await pedirPc("Arquivar a aposentadoria futura", `<p class="meio-sub">Motivo: ${esc(motivo)}. O cliente tem ${qs.length > 1 ? `${qs.length} planos` : "um plano"} de contribuições${qs.some(q=>q.aviso_zap) ? ", com aviso pelo WhatsApp" : ""}.</p>
    <label>Plano de contribuições <select data-pcm="plano"><option value="fim"${enc ? " selected" : ""}>encerrar o plano e o aviso</option><option value="manter"${enc ? "" : " selected"}>manter o plano</option></select></label>`, "Arquivar");
  return v ? v.plano==="fim" : null;
}
// encerra os planos (o aviso pelo WhatsApp para junto); devolve quantos o banco recusou
async function unEncerrarPlanos(qs){
  let falhou = 0;
  for(const q of qs){
    try{ await api(`/rest/v1/qualidade_planos?id=eq.${q.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({ativo:false})}); q.ativo = false; }
    catch(e){ falhou++; }
  }
  return falhou;
}
// o Arquivar da etapa é o do card, que já pergunta pelo plano
const arquivarUnidade = (cliId, lid, motivo) => arquivarCard(lid, motivo);
// a Futura ainda sem card: o pré-caso se encerra com o motivo (Arquivo) e o plano segue a mesma pergunta
async function arquivarFuturaPendente(cliId, casoId, motivo){
  if(!motivo) return;
  const qs = qualidadeDe(cliId), fim = await unFimDoPlano(qs, motivo);
  if(fim===null) return repintarFicha();
  if(!await moverPreCaso(cliId, casoId, "arquivo", {motivo})) return repintarFicha();
  if(!fim) return;
  const falhou = await unEncerrarPlanos(qs);
  aviso(falhou ? "Pré-caso arquivado, mas o plano de contribuições não se encerrou: encerre no Abrir do plano"
    : `Pré-caso arquivado: ${motivo}; plano de contribuições encerrado${motivo==="Faleceu" ? " — avalie a pensão por morte aos dependentes" : ""}`, !!falhou || motivo==="Faleceu");
  repintarFicha();
}
// F1180 · o desfecho Futura do caso em formação: o pré-caso vai a Futuro com a data do direito (a da análise já vem
// preenchida) e, marcada a contribuição, o plano abre em seguida. O card nasce quando a tarefa chega a 🙏 Aposentadorias
// Futuras (até 31/12/2026, movida à mão no To Do; F602b) e mostra a data e a análise do pré-caso (pcDoCard); o
// pré-caso que já veio de um card atualiza o card com a análise.
async function futuraDoPc(cliId, casoId, contrib){
  const c = D.cliPorId.get(cliId), k = D.casoPorId.get(casoId); if(!c || !k) return;
  const a = analisesDaVez(c)[0] || null, b = baseDesfecho(c, a);
  // a análise vai ao card dentro do moverPreCaso, antes do aviso com o Desfazer (que ela não pode apagar)
  const v = await moverPreCaso(cliId, casoId, "futuro", {data: b.data && b.data > hoje() ? b.data : "", contrib, analise_id: a ? a.id : null,
    analise: a ? {id:a.id, especie:b.especie, data:b.data, fonte:b.fonte} : null});
  if(!v) return;
  const lid = (k.precaso||{}).lembrete_id;
  // o "Plano guardado" tiraria o Desfazer da Futura: ele volta com o texto da Futura e, desfeito, encerra o plano novo
  if(v.contrib==="sim") planejarUnidade(cliId, lid, q => avisoDesfazer(`${v.msg}; plano de contribuições guardado${q && q.aviso_zap ? ", com aviso pelo WhatsApp" : ""}`, async () => {
    if(!await v.voltar()) return false;
    if(q){ try{ await api(`/rest/v1/qualidade_planos?id=eq.${q.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({ativo:false})});
        q.ativo = false; D.qualidade = (D.qualidade||[]).filter(x=>x.id!==q.id); }
      catch(e){ aviso("O pré-caso voltou, mas o plano de contribuições segue ativo: encerre no Abrir do plano"); } }
    repintarFicha(); return true; }));
}
