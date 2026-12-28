// F1246 · + Honorários (plano aprovado pelo Paulo, 13.12.2026): a recepção lança o pagamento feito no balcão com cliente,
// caso, valor, quem recebeu e a forma. O caso ganha a estrela Importante e quem recebeu ganha a tarefa "receber"; o
// Concluir (Receber) passa ao conferente cruzado e a conferência passa ao Paulo (proximoElo, 34-prazos.js).
const CONF_CRUZADO = [[/marcos/, /amanda/], [/amanda/, /marcos/], [/paulo/, /amanda/]];
function conferenteDe(id){
  const n = dsa((D.colPorId.get(id)||{}).nome||""), r = CONF_CRUZADO.find(([q])=>q.test(n));
  return r ? colPorNome(r[1]) : null;
}
const FORMAS_PG = ["Pix","Dinheiro","Cartão","Transferência"];
let _mhSel = null;   // {id} do cliente escolhido ou {novo:"nome"} de quem não é cliente
function abrirMaisHonorarios(){
  const recs = [/marcos/, /amanda/, /paulo/].map(colPorNome).filter(Boolean);
  _mhSel = null;
  const seg = (nome, ops) => `<div role="radiogroup" aria-labelledby="${nome}-rot">${ops.map(([v,r],i)=>
    `<label class="adr-bt"><input type="radio" name="${nome}" value="${esc(v)}"${i===0&&nome==="mh-forma"?" checked":""}${nome==="mh-forma"?' onchange="mhForma()"':""}> ${esc(r)}</label>`).join("")}</div>`;
  caixa(`<h3 style="margin:0 0 4px">Lançar honorários</h3>
    <p class="adr-nota" style="margin:0 0 20px">Quem recebeu ganha a tarefa de conferir o dinheiro; depois confere o outro advogado e, por último, o Dr. Paulo.</p>
    <label class="adr-campo" style="margin-bottom:0">Cliente ou quem paga<input id="mh-cli" autocomplete="off" style="width:100%" placeholder="Nome ou CPF" oninput="mhBuscar()"></label>
    <div id="mh-sug" class="mh-sug" role="listbox"></div>
    <label class="adr-campo" style="margin-top:16px">Caso<select id="mh-caso" style="width:100%" onchange="mhValor()"><option value="">Escolha o cliente</option></select></label>
    <div style="display:flex;gap:16px;flex-wrap:wrap">
      <label class="adr-campo">Valor pago<input type="number" inputmode="decimal" step="0.01" min="0" id="mh-valor" placeholder="0,00" style="width:200px"></label>
      <label class="adr-campo">Data do pagamento<input type="date" id="mh-data" max="${hoje()}" value="${hoje()}" style="width:200px"></label>
    </div>
    <div class="adr-campo"><span id="mh-forma-rot">Forma</span>${seg("mh-forma", FORMAS_PG.map(f=>[f,f]))}</div>
    <div class="adr-campo" id="mh-rec-campo" hidden><span id="mh-rec-rot">Repassar o dinheiro a</span>${seg("mh-rec", recs.map(c=>[c.id, c.nome.split(" ")[0]]))}</div>
    <p class="adr-nota" id="mh-direto" style="margin:0">Pix, cartão e transferência vão direto ao Dr. Paulo conferir na conta.</p>
    <div class="form-linha"><button class="adr-bt" onclick="fecharCaixa()">Cancelar</button><button class="adr-bt adr-primario" onclick="lancarMaisHonorarios()">Lançar</button></div>`);
}
function mhForma(){   // F1349
  const din = ((document.querySelector('input[name="mh-forma"]:checked')||{}).value) === "Dinheiro";
  document.getElementById("mh-rec-campo").hidden = !din; document.getElementById("mh-direto").hidden = din;
}
// F1246 · busca sem acento por nome ou CPF, até 8 nomes; a última linha lança quem não é cliente
function mhBuscar(){
  const q = ((document.getElementById("mh-cli")||{}).value||"").trim(), box = document.getElementById("mh-sug"); if(!box) return;
  _mhSel = null; mhCasos();
  if(q.length<2){ box.innerHTML = ""; return; }
  const t = dsa(q), dg = soDig(q);
  const ach = (D.clientes||[]).filter(c=>dsa(c.nome).includes(t) || (dg.length>=3 && soDig(c.cpf).includes(dg))).slice(0, 8);
  box.innerHTML = ach.map(c=>`<button type="button" class="adr-bt mh-op" onclick="mhEscolher('${c.id}')">${esc(c.nome)}${c.cpf?` <small>CPF ${esc(String(soDig(c.cpf)).slice(-4))}</small>`:""}</button>`).join("")
    + `<button type="button" class="adr-bt mh-op mh-novo" onclick="mhEscolher(null)">Não é cliente: lançar em nome de ${esc(q)}</button>`;
}
function mhEscolher(id){
  const inp = document.getElementById("mh-cli"), box = document.getElementById("mh-sug");
  _mhSel = id ? {id} : {novo:inp.value.replace(/\s+/g," ").trim()};
  if(id) inp.value = D.cliPorId.get(id).nome;
  box.innerHTML = ""; mhCasos();
}
function mhCasos(){
  const id = _mhSel && _mhSel.id, sel = document.getElementById("mh-caso"); if(!sel) return;
  if(_mhSel && _mhSel.novo){ sel.innerHTML = `<option value="avulso">Pagamento avulso, sem caso</option>`; return; }
  if(!id){ sel.innerHTML = `<option value="">Escolha o cliente</option>`; return; }
  const ks = (D.casosDoCliente.get(id)||[]).filter(k=>!ehPreCaso(k));
  const abertas = (D.pagamentos||[]).filter(p=>(p.cliente_id===id || ks.some(k=>k.id===p.caso_id)) && p.status==="aberto" && cobravel(p))
    .sort((x,y)=>String(x.vencimento||"").localeCompare(String(y.vencimento||"")));
  sel.innerHTML = abertas.map(p=>`<option value="p:${p.id}">${esc(origemPgto(p))}${(k=>k?` · ${esc(tituloCaso(k))}`:"")(D.casoPorId.get(casoDoPgto(p)))} · ${moeda(p.valor)}${p.vencimento?` · vence ${fmt(p.vencimento)}`:""}</option>`).join("")
    + ks.map(k=>`<option value="c:${k.id}">Outro valor · ${esc(tituloCaso(k))}</option>`).join("")
    || `<option value="avulso">Pagamento avulso, sem caso</option>`;
  mhValor();
}
function mhValor(){
  const v = (document.getElementById("mh-caso")||{}).value||"", p = v.startsWith("p:") && (D.pagamentos||[]).find(x=>x.id===v.slice(2));
  if(p) document.getElementById("mh-valor").value = +p.valor;
}
async function lancarMaisHonorarios(){
  let cliId = _mhSel && _mhSel.id; const v = (document.getElementById("mh-caso")||{}).value||"";
  const valor = +((document.getElementById("mh-valor")||{}).value||0);
  const forma = (document.querySelector('input[name="mh-forma"]:checked')||{}).value||"";
  const data = (document.getElementById("mh-data")||{}).value || hoje();   // F1534 · o dia em que o cliente pagou
  // F1349 · só o dinheiro em espécie passa por repasse e conferência cruzada; Pix, cartão e transferência vão direto ao Paulo
  const rec = forma==="Dinheiro" ? (document.querySelector('input[name="mh-rec"]:checked')||{}).value : (colPorNome(/paulo/)||{}).id;
  if(!_mhSel) return aviso("Escolha o nome na lista");
  if(_mhSel.novo && _mhSel.novo.length<3) return aviso("Escreva o nome de quem paga");
  if(!v) return aviso("Escolha o caso");
  if(!(valor>0)) return aviso("Informe o valor pago");
  if(data>hoje()) return aviso("A data do pagamento não pode ser futura");
  if(!rec) return aviso(forma==="Dinheiro" ? "Marque a quem o dinheiro será repassado" : "Dr. Paulo não está na equipe");
  const alvo = v.startsWith("p:") && (D.pagamentos||[]).find(x=>x.id===v.slice(2));
  if(alvo && Math.abs(valor - +alvo.valor) > +alvo.valor*0.2 && !await confirmar(`O valor difere da parcela (${moeda(alvo.valor)}). Lançar ${moeda(valor)} mesmo assim?`)) return;
  const casoId = alvo ? casoDoPgto(alvo) : v.startsWith("c:") ? v.slice(2) : null, k = casoId && D.casoPorId.get(casoId);
  let p, antes = null, novoCli = null;
  if(_mhSel.novo){
    // quem não é cliente ganha cadastro mínimo (só o nome), para o pagamento ter ficha e aba Honorários
    try{ [novoCli] = await api(`/rest/v1/clientes`,{method:"POST",headers:{Prefer:"return=representation"}, body:JSON.stringify({nome:_mhSel.novo, campos:{pagante_avulso:true}})})||[]; }
    catch(e){ return aviso("Não gravei o nome: tente de novo"); }
    D.clientes.push(novoCli); D.cliPorId.set(novoCli.id, novoCli); reindexarCliente(novoCli); cliId = novoCli.id;
  }
  try{
    if(alvo){
      antes = {valor:alvo.valor, recebido_por:alvo.recebido_por||null, forma:alvo.forma||null, caso_id:alvo.caso_id, recebido_em:alvo.recebido_em||null};
      const muda = {valor, recebido_por:rec, forma, caso_id:casoId, recebido_em:data};
      await api(`/rest/v1/pagamentos?id=eq.${alvo.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"}, body:JSON.stringify(muda)});
      p = Object.assign(alvo, muda);
    }else{
      [p] = await api(`/rest/v1/pagamentos`,{method:"POST",headers:{Prefer:"return=representation"}, body:JSON.stringify({caso_id:casoId||null, cliente_id:cliId,
        descricao:"Pagamento no escritório", valor, natureza:"contrato", status:"aberto", vencimento:data, pago_em:null, conferencias:[], recebido_por:rec, forma, recebido_em:data})})||[];
      if(!p) throw new Error("sem retorno");
      (D.pagamentos=D.pagamentos||[]).push(p);
    }
  }catch(e){ return aviso("Não gravei o lançamento: tente de novo"); }
  const estrela = !!k && !k.importante;
  if(estrela){ k.importante = true; patchCaso(k.id, {importante:true}).catch(()=>{}); }
  const nomeRec = ((D.colPorId.get(rec)||{}).nome||"").split(" ")[0];
  const quando = data===hoje() ? "" : ` em ${fmt(data)}`;
  let tf = null;
  if(!k){ tf = await tarefaSemCaso(p, `Honorários de ${moeda(valor)} pagos no escritório${quando}${forma?` (${forma})`:""}: conferir o valor recebido e clicar em Concluir`, rec); }
  else try{
    const [and] = await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"}, body:JSON.stringify({caso_id:k.id, autor_id:eu.id, origem:"app", publico:false,
      texto:`💰 Honorários de ${moeda(valor)} pagos no escritório${quando}${forma?` (${forma})`:""}: ${nomeRec} confere o valor recebido e clica em Concluir (lançado por ${((D.colPorId.get(eu.id)||{}).nome||"?").split(" ")[0]}).`})})||[];
    if(and){ (D.and30=D.and30||[]).push(and); if(txtAnd.size) txtAnd.set(and.id, and.texto);   // o Concluir acha a tarefa 💰 sem reabrir a ficha
      tf = await criarTarefa({andamento_id:and.id, caso_id:k.id, colaborador_id:rec, atribuido_por:eu.id, lembrar_em:hoje()}); if(tf) tarefaNaMemoria(tf); }
  }catch(e){ aviso("Pagamento lançado, mas a tarefa não foi criada: avise quem recebeu"); }
  histRegistrar("pagamento", p.id, alvo ? "receber_balcao" : "lancar_balcao", antes, {valor, recebido_por:rec, forma, recebido_em:data});
  fecharCaixa(); montarSidebar && montarSidebar();
  avisoDesfazer(`Honorários de ${moeda(valor)} lançados: tarefa para ${nomeRec}`, async()=>{
    if(alvo){ await api(`/rest/v1/pagamentos?id=eq.${p.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"}, body:JSON.stringify(antes)}).catch(()=>{}); Object.assign(p, antes); }
    else { await api(`/rest/v1/pagamentos?id=eq.${p.id}`,{method:"DELETE"}).catch(()=>{}); D.pagamentos = D.pagamentos.filter(x=>x!==p); }
    if(tf) await api(`/rest/v1/${k?"andamento_tarefas":"tarefas"}?id=eq.${tf.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"}, body:JSON.stringify(k ? {concluida_em:new Date().toISOString()} : {concluida:true, concluida_em:new Date().toISOString()})}).catch(()=>{});
    if(estrela){ k.importante = false; patchCaso(k.id, {importante:false}).catch(()=>{}); }
    aviso("Lançamento desfeito", false);
  });
}
// F1246 · o conferente recusa: o recebido volta a aberto e quem recebeu ganha a tarefa com o motivo (não chega ao Paulo)
function recusarPgto(pgId){
  if(!podeAtender()) return aviso("Recusar a conferência é dos advogados");
  caixa(`<h3 style="margin:0 0 6px">Recusar a conferência</h3>
    <label class="adr-campo" style="display:block">Motivo<textarea id="rp-motivo" rows="2" style="width:100%"></textarea></label>
    <div class="form-linha" style="margin-top:8px"><button class="adr-bt adr-primario" onclick="confirmarRecusaPgto('${pgId}')">Recusar</button></div>`);
}
async function confirmarRecusaPgto(pgId){
  const p = (D.pagamentos||[]).find(x=>x.id===pgId); if(!p) return;
  const motivo = ((document.getElementById("rp-motivo")||{}).value||"").trim();
  if(!motivo) return aviso("Escreva o motivo");
  if(!await gravarPgto(p, {status:"aberto", pago_em:null, conferencias:[]}, "Não gravei a recusa: tente de novo")) return;
  const casoId = casoDaParcela(p);
  if(!casoId && p.recebido_por){ await baixarTarefasSemCaso(p); await tarefaSemCaso(p, `conferência recusada (${moeda(p.valor)}): ${motivo}. Refazer o recebimento`, p.recebido_por); }
  if(casoId){
    await baixarTarefasDinheiro(casoId);
    try{
      const [and] = await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"}, body:JSON.stringify({caso_id:casoId, autor_id:eu.id, origem:"app", publico:false,
        texto:`💰 Conferência recusada (${moeda(p.valor)}): ${motivo}. Refazer o recebimento e clicar em Concluir.`})})||[];
      if(and && p.recebido_por){ const tf = await criarTarefa({andamento_id:and.id, caso_id:casoId, colaborador_id:p.recebido_por, atribuido_por:eu.id, lembrar_em:hoje()}); if(tf) tarefaNaMemoria(tf); }
    }catch(e){}
  }
  histRegistrar("pagamento", p.id, "recusar_conferencia", null, {motivo});
  fecharCaixa(); aviso("Recusa registrada: voltou a quem recebeu", false); abrirFicha(clienteAberto);
}
// F1246 · pagamento sem caso (quem não é cliente, ou cliente sem caso): a corrente vai em tarefas particulares de cada um
async function tarefaSemCaso(p, texto, quem){
  const c = D.cliPorId.get(p.cliente_id);
  try{
    const [tf] = await api(`/rest/v1/tarefas`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({cliente_id:p.cliente_id, caso_id:null, particular_de:quem, prazo:hoje(), titulo:`💰 ${(c||{}).nome||"Pagamento"}: ${texto}`.slice(0, 200)})})||[];
    if(tf) (D.tarefas = D.tarefas||[]).push(tf);
    return tf;
  }catch(e){ aviso("Pagamento lançado, mas a tarefa não foi criada: avise quem recebeu"); return null; }
}
async function baixarTarefasSemCaso(p){
  for(const t of (D.tarefas||[]).filter(t=>t.cliente_id===p.cliente_id && !t.caso_id && !t.concluida && /^💰 /.test(t.titulo||""))){
    try{ await api(`/rest/v1/tarefas?id=eq.${t.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"}, body:JSON.stringify({concluida:true, concluida_em:new Date().toISOString()})}); t.concluida = true; }catch(e){}
  }
}
