// F1231 · CORRIGIR O CARTÃO DO PROCESSO (plano aprovado pelo Paulo em 13.12.2026). O painel Detalhes dos cartões INSS,
// CRPS e Judicial reúne as correções: Arquivar, Mover, Cliente, Retirar, Juntar, Separar, Principal, Duplicado,
// Advogado, Ignorar e Corrigir. Toda correção sai com Desfazer e fica no histórico do caso (ronda.correcoes), com
// Reverter em cada linha. O número que sai do caso ganha a marca "mov:<tipo>:<dígitos>" em casos.arquivados (F220),
// para a sincronização do To Do não o devolver; Arquivar e Advogado são marcas "arq:" e "adv:" no mesmo mapa.
const COR_TIPO = {inss:"prot", crps:"nup", cnj:"proc"};
const COR_ROT = {arquivar:"Arquivado", mover:"Movido a outro caso", cliente:"Levado a outro cliente", retirar:"Retirado do caso",
  juntar:"Juntado ao principal", separar:"Separado em cartão próprio", principal:"Tornado principal", duplicado:"Duplicado retirado",
  advogado:"Marcado como de outro advogado", ignorar:"Ignorado", corrigir:"Número corrigido",
  servico:"Serviço corrigido", andamento:"Andamento levado a outro protocolo"};
const corMarca = (k, pref, tipo, d) => ((k && k.arquivados)||{})[`${pref}:${tipo}:${d}`] || null;
// o andamento do protocolo ou do recurso marcado como de outro advogado não move etapa nem gera aviso (01-prazos)
function corAlheio(k, a){
  const o = String((a && a.origem_id)||"");
  if(a.origem==="pat"){ const d = protDoAnd(k, a); return !!(d && corMarca(k, "adv", "prot", d)); }
  if(a.origem==="crps") return !!corMarca(k, "adv", "nup", o.split("|")[0]);
  if(a.origem==="pje") return !!k.especie && RX_CRIMINAL.test(String(a.texto||"").split(" — ").pop());   // F1503 · a ação penal do instituidor da reclusão não é a do benefício
  return false;
}
function corArquivado(k, aba, d){ return !!(d && COR_TIPO[aba] && corMarca(k, "arq", COR_TIPO[aba], d)); }
function corChips(k, aba, d){
  const t = COR_TIPO[aba]; if(!t || !d) return "";
  const adv = corMarca(k, "adv", t, d) || (t==="proc" && processosDoCaso(k).some(p=>soDig(p.numero)===d && !p.nosso) ? {nome:""} : null);
  return (corArquivado(k, aba, d) ? `<span class="chip neutro" title="arquivado no CRM; reative no painel Detalhes">Arquivado</span>` : "")
    + (adv ? `<span class="chip neutro" title="processo de outro advogado: apenas acompanhamento">Outro advogado${adv.nome ? ": "+esc(adv.nome) : ""}</span>` : "");
}
const corHist = k => ((k && k.ronda)||{}).correcoes || [];
async function corGravar(k, mudar){ await patchCaso(k.id, mudar); Object.assign(k, mudar); }
async function corRegistrar(k, item){
  const em = new Date().toISOString();
  const ronda = {...(k.ronda||{}), correcoes:[{...item, por:eu.id, em}, ...corHist(k)].slice(0, 40)};
  await corGravar(k, {ronda});
  // o Histórico geral do CRM (tabela historico_edicoes, outra frente), quando estiver publicado
  if(typeof histRegistrar==="function") try{ histRegistrar("processo", k.id, item.acao, {tipo:item.tipo, d:item.d, em}, {para:item.para||null, novo:item.novo||null}); }catch(e){}
}
async function corMarcar(k, chave, valor){
  const m = {...(k.arquivados||{})}; if(valor) m[chave] = valor; else delete m[chave];
  await corGravar(k, {arquivados:m});
}
// a conclusão comum: grava o histórico, repinta e oferece Desfazer, que é o mesmo Reverter do histórico
async function corFeito(k, item, msg){
  await corRegistrar(k, item); repintarFicha();
  avisoDesfazer(msg, ()=>corReverter(k.id, corHist(k)[0] && corHist(k)[0].em));
}

// ── retirar um número do caso, com os andamentos dele ───────────────────────
async function corTirar(k, tipo, d, excluir, opts={}){
  const agora = new Date().toISOString(), item = {tipo, d, antes:soDig(k.processo)};
  let ids = [];
  if(tipo==="proc"){
    const p = processosDoCaso(k).find(x=>soDig(x.numero)===d); if(!p) return null;
    item.num = p.numero; item.proc = p; item.pos = processosDoCaso(k).findIndex(x=>soDig(x.numero)===d); item.prin = item.antes===d;
    await salvarProcessos(k.id, processosDoCaso(k).filter(x=>soDig(x.numero)!==d));
    if(excluir) ids = await marcarAndamentosDoProcesso(k.id, d, true);
  } else {
    const ands = (D._andsFicha||[]).filter(a=>a.caso_id===k.id && !a.excluir && (tipo==="prot"
      ? a.origem==="pat" && String(a.origem_id||"").includes(":"+d) : a.origem==="crps" && String(a.origem_id||"").startsWith(d+"|")));
    if(tipo==="prot"){ item.pos = (k.protocolos||[]).findIndex(p=>soDig(p)===d); item.num = (k.protocolos||[]).find(p=>soDig(p)===d) || d; await corGravar(k, {protocolos:(k.protocolos||[]).filter(p=>soDig(p)!==d)}); }
    else {
      item.num = d; const bl = crpsBlocos(k).find(b=>soDig(b.nup)===d); if(bl) item.bloco = bl;
      let resto = crpsBlocos(k).filter(b=>soDig(b.nup)!==d);
      // Duplicado: os eventos do recurso repetido passam ao que fica (sem repetir data e texto)
      if(!excluir && bl && opts.para){ item.para_nup = opts.para; resto = resto.map(b=>{ if(soDig(b.nup)!==opts.para) return b;
        const ja = new Set((b.eventos||[]).map(e=>`${e.data}|${e.bruto||e.resumo}`));
        return {...b, eventos:[...(b.eventos||[]), ...(bl.eventos||[]).filter(e=>!ja.has(`${e.data}|${e.bruto||e.resumo}`))]}; }); }
      await corGravar(k, {crps_nups:crpsNups(k).filter(n=>n!==d), crps_nup:null, crps:resto});
    }
    if(excluir && ands.length){
      ids = ands.map(a=>a.id);
      await api(`/rest/v1/andamentos?id=in.(${ids.join(",")})`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({excluir:true})}).catch(()=>{});
      ands.forEach(a=>a.excluir = true);
    }
  }
  const m = {...(k.arquivados||{}), [`mov:${tipo}:${d}`]:{para:null, por:eu.id, em:agora}};
  if(tipo==="prot") delete m[`add:prot:${d}`];
  await corGravar(k, {arquivados:m});
  return {...item, ids};
}
async function corDevolver(k, it){
  const m = {...(k.arquivados||{})}; delete m[`mov:${it.tipo}:${it.d}`];
  if(it.tipo==="proc"){ if(!processosDoCaso(k).some(x=>soDig(x.numero)===it.d)){   // F1551 · na mesma posição, e principal de novo se era o principal
    const ps = processosDoCaso(k).slice(); ps.splice(it.pos>=0 ? it.pos : ps.length, 0, {...(it.proc||{numero:it.num}), principal:false});
    await salvarProcessos(k.id, ps, it.prin ? it.num : undefined); } }
  else if(it.tipo==="prot"){ m[`add:prot:${it.d}`] = {por:eu.id, em:new Date().toISOString()}; 
    // F1551 · volta ao lugar em que estava: o primeiro protocolo é o do caso
    const ps = (k.protocolos||[]).filter(p=>soDig(p)!==it.d); ps.splice(it.pos>=0 ? it.pos : ps.length, 0, it.d);
    await corGravar(k, {protocolos:ps}); }
  else { const bs = crpsBlocos(k).filter(b=>soDig(b.nup)!==it.d);
    await corGravar(k, {crps_nups:[...new Set([...crpsNups(k), it.d])], crps_nup:null, ...(it.bloco ? {crps:[...bs, it.bloco]} : {})}); }
  await corGravar(k, {arquivados:m});
  if((it.ids||[]).length){
    await api(`/rest/v1/andamentos?id=in.(${it.ids.join(",")})`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({excluir:false})}).catch(()=>{});
    const s = new Set(it.ids); for(const l of [D._andsFicha, D.and30]) for(const a of (l||[])) if(s.has(a.id)) a.excluir = false;
  }
}

// ── as ações ────────────────────────────────────────────────────────────────
const corCaso = id => D.casoPorId.get(id);
async function corArquivar(id, aba, d){
  const k = corCaso(id), t = COR_TIPO[aba]; if(!k || !t) return;
  const ja = corMarca(k, "arq", t, d);
  await corMarcar(k, `arq:${t}:${d}`, ja ? null : {por:eu.id, em:new Date().toISOString()});
  if(ja){ repintarFicha(); return aviso("Processo reativado", false); }
  await corFeito(k, {acao:"arquivar", tipo:t, d}, `${fmtNum(t, d)} arquivado. O cartão fica recolhido e a coleta continua.`);
}
async function corRetirar(id, aba, d, acao="retirar"){
  const k = corCaso(id), t = COR_TIPO[aba]; if(!k || !t) return;
  const frase = {retirar:"Retirar", ignorar:"Ignorar", duplicado:"Retirar o duplicado"}[acao];
  if(!await confirmar(`${frase} ${fmtNum(t, d)} deste caso?\n\n${acao==="duplicado" ? "Os andamentos permanecem no caso." : "Os andamentos dele saem junto."} A sincronização do To Do não devolve o número, e o Desfazer reverte.`)) return;
  const para = acao==="duplicado" ? (processosDaFase(k, aba).find(y=>y.d!==d)||{}).d : "";
  const it = await corTirar(k, t, d, acao!=="duplicado", {para}); if(!it) return aviso("Número não localizado no caso");
  if(acao==="ignorar") await corMarcar(k, `ign:${t}:${d}`, {por:eu.id, em:new Date().toISOString()});
  await corFeito(k, {acao, ...it}, `${fmtNum(t, d)} ${acao==="ignorar" ? "ignorado" : "retirado do caso"}`);
}
// Mover (outro caso do cliente) e Cliente (caso de outro cliente) usam o moverNumero da organização dos casos (F220)
// F1495 · os outros casos do cliente a que o número pode ir: os abertos e os encerrados, sem o fundido nem o excluído
// (o processo do e-SAJ estava num caso de isenção do imposto de renda, e o caso dele era outro; pedido do Paulo, 26.12.2026)
const corDestinos = k => (D.casosDoCliente.get(k.cliente_id)||[]).filter(x=>x.id!==k.id && !x.excluido && !(x.arquivados||{}).fundido)
  .sort((a,b)=>(a.fase==="encerrado")-(b.fase==="encerrado"));
// o botão Caso de cada cartão do processo, ao lado de Detalhes: para quem pode mover e com outro caso do cliente
const corPodeLevar = k => typeof podeExcluir==="function" && podeExcluir() && corDestinos(k).length>0;
function corMover(id, aba, d){
  const k = corCaso(id), t = COR_TIPO[aba]; if(!k || !t) return;
  const ks = corDestinos(k);
  if(!ks.length) return aviso("O cliente não tem outro caso. Use Cliente ou Retirar no Detalhes.");
  caixa(`<h3 style="margin:0 0 6px">Mover ${esc(fmtNum(t, d))}</h3><p class="meio-sub">Escolha o caso de destino. Os andamentos, os documentos e as tarefas vão junto.</p>
    <div class="esp-lista">${ks.map(x=>`<button class="esp-it" onclick="corLevar('${k.id}','${aba}','${d}','${x.id}','mover')">${esc(rotCurtoCaso(x))}</button>`).join("")}</div>`);
}
function corCliente(id, aba, d){
  const k = corCaso(id), t = COR_TIPO[aba]; if(!k || !t) return;
  caixa(`<h3 style="margin:0 0 6px">Levar ${esc(fmtNum(t, d))} a outro cliente</h3><p class="meio-sub">Pesquise pelo nome ou pelo CPF e escolha o caso de destino.</p>
    <input id="cor-busca" placeholder="Nome ou CPF" style="width:100%" oninput="corBuscar('${k.id}','${aba}','${d}',this.value)" autofocus>
    <div id="cor-res" class="esp-lista"></div>
    <p class="meio-sub">Cliente não localizado ou sem caso aberto? <button class="btn-mini" onclick="fecharCaixa();corRetirar('${k.id}','${aba}','${d}')" title="Retirar o número deste caso; ele vai à lista Processos soltos">Retirar</button></p>`);
}
function corBuscar(id, aba, d, txt){
  const el = document.getElementById("cor-res"), k = corCaso(id); if(!el || !k) return;
  const cs = String(txt||"").trim().length < 3 ? [] : pesquisar(txt).filter(c=>c.id!==k.cliente_id).slice(0, 8);
  el.innerHTML = cs.map(c=>{ const ks = (D.casosDoCliente.get(c.id)||[]).filter(x=>x.fase!=="encerrado");
    return `<div class="cor-cli"><b>${esc(c.nome||"Cliente")}</b>${ks.map(x=>`<button class="esp-it" onclick="corLevar('${id}','${aba}','${d}','${x.id}','cliente')">${esc(rotCurtoCaso(x))}</button>`).join("")
      || `<span class="meio-sub"> sem caso aberto</span>`}</div>`; }).join("")
    || (String(txt||"").trim().length >= 3 ? `<p class="meio-sub">Nenhum cliente localizado.</p>` : "");
}
async function corLevar(id, aba, d, paraId, acao){
  fecharCaixa();
  const k = corCaso(id), t = COR_TIPO[aba]; if(!k || !t) return;
  const antes = soDig(k.processo), pos = t==="prot" ? (k.protocolos||[]).findIndex(p=>soDig(p)===d) : t==="proc" ? processosDoCaso(k).findIndex(p=>soDig(p.numero)===d) : -1;
  if(!await moverNumero(t, d, id, paraId, {eventos:false})) return aviso("Não foi possível levar o número");
  await corFeito(k, {acao, tipo:t, d, para:paraId, antes, pos}, `${fmtNum(t, d)} levado a ${rotCurtoCaso(corCaso(paraId)||{})}`);
}
async function corJuntar(id, chave){
  const k = corCaso(id); if(!k) return;
  await dbSubDesfazer(id, chave);
  await corFeito(k, {acao:"juntar", tipo:"proc", d:chave.split("|")[0], chave}, "Cartão juntado ao do processo principal");
}
async function corSeparar(id, chave){
  const k = corCaso(id); if(!k) return;
  const ronda = {...(k.ronda||{}), subs_desfeitos:(((k.ronda||{}).subs_desfeitos)||[]).filter(c=>c!==chave)};
  await corGravar(k, {ronda});
  await corFeito(k, {acao:"separar", tipo:"proc", d:chave.split("|")[0], chave}, "Subprocesso separado em cartão próprio");
}
async function corPrincipal(id, d){
  const k = corCaso(id); if(!k) return;
  const antes = soDig(k.processo), p = processosDoCaso(k).find(x=>soDig(x.numero)===d); if(!p) return;
  if(!await salvarProcessos(id, processosDoCaso(k), p.numero)) return;
  await corFeito(k, {acao:"principal", tipo:"proc", d, antes}, `${fmtProc(p.numero)} passou a ser o processo principal`);
}
function corAdvogado(id, aba, d){
  const k = corCaso(id), t = COR_TIPO[aba]; if(!k || !t) return;
  caixa(`<h3 style="margin:0 0 6px">Processo de outro advogado</h3><p class="meio-sub">O cartão fica apenas para acompanhamento, sem prazo, tarefa nem aviso da IA.</p>
    <input id="cor-adv" placeholder="Nome do advogado (opcional)" style="width:100%" autofocus>
    <div class="adr-modal-bts"><button class="btn-rap forte" onclick="corAdvogadoOk('${id}','${aba}','${d}')">Gravar</button></div>`);
}
async function corAdvogadoOk(id, aba, d){
  const nome = ((document.getElementById("cor-adv")||{}).value||"").trim(); fecharCaixa();
  const k = corCaso(id), t = COR_TIPO[aba]; if(!k || !t) return;
  const antes = soDig(k.processo);   // o principal muda quando o processo deixa de ser nosso; Reverter o devolve
  if(t==="proc") await salvarProcessos(id, processosDoCaso(k).map(p=>soDig(p.numero)===d ? {...p, nosso:false} : p));
  // os prazos do tribunal desse processo saem do escritório (o Reverter os devolve)
  const prazos = t==="proc" ? (k.prazos_tribunal||[]).filter(p=>soDig(p.numero)===d) : [];
  if(prazos.length) await corGravar(k, {prazos_tribunal:(k.prazos_tribunal||[]).filter(p=>soDig(p.numero)!==d)});
  await corMarcar(k, `adv:${t}:${d}`, {nome, por:eu.id, em:new Date().toISOString()});
  await corFeito(k, {acao:"advogado", tipo:t, d, antes, prazos}, `${fmtNum(t, d)} marcado como de outro advogado`);
}
function corCorrigir(id, aba, d){
  const k = corCaso(id), t = COR_TIPO[aba]; if(!k || !t) return;
  caixa(`<h3 style="margin:0 0 6px">Corrigir ${esc(fmtNum(t, d))}</h3><p class="meio-sub">Digite o número correto. O número errado sai do caso, e a coleta passa a buscar o novo.</p>
    <input id="cor-num" value="${esc(fmtNum(t, d))}" style="width:100%" autofocus>
    <div class="adr-modal-bts"><button class="btn-rap forte" onclick="corCorrigirOk('${id}','${aba}','${d}')">Gravar</button></div>`);
}
async function corCorrigirOk(id, aba, d){
  const novo = soDig((document.getElementById("cor-num")||{}).value||""), k = corCaso(id), t = COR_TIPO[aba]; if(!k || !t) return;
  const tam = {proc:20, nup:17, prot:9}[t];
  if(!novo || novo===d || (t==="proc" && novo.length!==20) || (t!=="proc" && novo.length<tam)) return aviso(`Número inválido: ${t==="proc" ? "o processo tem 20 dígitos" : "confira os dígitos"}`);
  fecharCaixa();
  const it = await corTirar(k, t, d, false); if(!it) return aviso("Número não localizado no caso");
  await corDevolver(k, {tipo:t, d:novo, pos:it.pos, prin:it.prin, num:t==="proc" ? fmtProc(novo) : novo, proc:it.proc ? {...it.proc, numero:fmtProc(novo)} : null});
  await corFeito(k, {acao:"corrigir", ...it, novo}, `Número corrigido para ${fmtNum(t, novo)}`);
}

// ── Reverter: desfaz a correção do histórico (o Desfazer do aviso chama o mesmo) ──
async function corReverter(id, em){
  const k = corCaso(id); if(!k) return;
  const it = corHist(k).find(x=>x.em===em); if(!it) return;
  const {acao, tipo, d} = it;
  if(acao==="arquivar") await corMarcar(k, `arq:${tipo}:${d}`, null);
  else if(acao==="advogado"){
    if(tipo==="proc"){ const ps = processosDoCaso(k).map(p=>soDig(p.numero)===d ? {...p, nosso:true} : p);
      await salvarProcessos(id, ps, (ps.find(p=>soDig(p.numero)===it.antes)||{}).numero); }
    await corMarcar(k, `adv:${tipo}:${d}`, null);
    if((it.prazos||[]).length) await corGravar(k, {prazos_tribunal:[...(k.prazos_tribunal||[]), ...it.prazos]});
  } else if(acao==="retirar" || acao==="ignorar" || acao==="duplicado"){
    await corDevolver(k, it); if(acao==="ignorar") await corMarcar(k, `ign:${tipo}:${d}`, null);
  } else if(acao==="mover" || acao==="cliente"){
    if(!await moverNumero(tipo, d, it.para, id, {eventos:false, pos:it.pos})) return aviso("O número não está mais no caso de destino");
  } else if(acao==="juntar") await corGravar(k, {ronda:{...(k.ronda||{}), subs_desfeitos:(((k.ronda||{}).subs_desfeitos)||[]).filter(c=>c!==it.chave)}});
  else if(acao==="separar") await corGravar(k, {ronda:{...(k.ronda||{}), subs_desfeitos:[...new Set([...(((k.ronda||{}).subs_desfeitos)||[]), it.chave])]}});
  else if(acao==="principal" && it.antes){ const p = processosDoCaso(k).find(x=>soDig(x.numero)===it.antes); if(p) await salvarProcessos(id, processosDoCaso(k), p.numero); }
  else if(acao==="corrigir"){ await corTirar(k, tipo, it.novo, false); await corDevolver(k, it); }
  else if(acao==="servico") await corTrilhaMapa(k, "serv_prot", d, it.mao0);
  else if(acao==="andamento") await corTrilhaMapa(k, "ands_prot", it.aid, it.mao0);
  // o número devolvido volta a ser o principal, se era antes da correção
  if(acao!=="principal" && it.antes && soDig(k.processo)!==it.antes){ const p = processosDoCaso(k).find(x=>soDig(x.numero)===it.antes); if(p) await salvarProcessos(id, processosDoCaso(k), p.numero); }
  await corGravar(k, {ronda:{...(k.ronda||{}), correcoes:corHist(k).filter(x=>x.em!==em)}});
  repintarFicha(); aviso(`${COR_ROT[acao]||"Correção"}: revertido`, false);
}

// ── o painel ────────────────────────────────────────────────────────────────
// os dados do requerimento (INSS) e do recurso (CRPS), que não têm cabeçalho lido do PJe
function corDetalhesAdm(k, aba, x){
  const l = (r, v) => v ? `<dt>${esc(r)}</dt><dd>${esc(v)}</dd>` : "";
  return `<div class="db-pn" role="region" aria-label="Detalhes de ${esc(x.id)}"><h4>Detalhes do ${aba==="inss" ? "requerimento" : "recurso"}</h4>
    <dl class="db-det">${l(aba==="inss" ? "Protocolo" : "Recurso", x.id.replace(/^(Protocolo|Recurso) /, ""))}${l(aba==="inss" ? "Serviço" : "Órgão", x.tit)}${l("Situação", x.sit)}</dl>
    <button type="button" class="db-bt" onclick="irSubAba('${aba}')" title="Abrir a aba ${esc(ROT_FASE[aba]||"do processo")}"><span aria-hidden="true">Aba</span><span class="sr-only">Abrir a aba ${esc(ROT_FASE[aba]||"do processo")}</span></button></div>`;
}
function corPainel(k, aba, x, sub){
  const t = COR_TIPO[aba], d = x.d; if(!t || !d) return "";
  const adm = typeof podeExcluir==="function" && podeExcluir(), id = k.id;
  const b = (f, rot, frase) => `<button type="button" class="db-bt" onclick="${f}" title="${esc(frase)}"><span aria-hidden="true">${rot}</span><span class="sr-only">${esc(frase)}</span></button>`;
  const outros = corDestinos(k).length>0;
  const mesmos = processosDaFase(k, aba).filter(y=>y.d!==d).length;
  const desf = ((k.ronda||{}).subs_desfeitos||[]).filter(c=>c.startsWith(d+"|"));
  const adv = !!corMarca(k, "adv", t, d) || (t==="proc" && processosDoCaso(k).some(p=>soDig(p.numero)===d && !p.nosso));
  const bts = [
    b(`corArquivar('${id}','${aba}','${d}')`, corArquivado(k, aba, d) ? "Reativar" : "Arquivar", corArquivado(k, aba, d) ? "Voltar a tratar o processo como em andamento" : "Arquivar o processo no CRM, mesmo em andamento; o cartão fica recolhido"),
    adm && outros ? b(`corMover('${id}','${aba}','${d}')`, "Mover", "Levar a outro caso deste cliente") : "",
    adm ? b(`corCliente('${id}','${aba}','${d}')`, "Cliente", "Levar a um caso de outro cliente") : "",
    adm ? b(`corRetirar('${id}','${aba}','${d}')`, "Retirar", "Não é deste caso: retirar o número e os andamentos dele") : "",
    sub ? b(`corJuntar('${id}','${escJs(sub)}')`, "Juntar", "Juntar este cartão ao do processo principal") : "",
    ...desf.map(c=>b(`corSeparar('${id}','${escJs(c)}')`, "Separar", `Separar ${c.split("|")[1]} em cartão próprio`)),
    t==="proc" && soDig(k.processo)!==d ? b(`corPrincipal('${id}','${d}')`, "Principal", "Tornar este o processo principal do caso") : "",
    mesmos ? b(`corRetirar('${id}','${aba}','${d}','duplicado')`, "Duplicado", "Cartão repetido: retirar este número e manter os andamentos no caso") : "",
    adv ? "" : b(`corAdvogado('${id}','${aba}','${d}')`, "Advogado", "Processo de outro advogado: apenas acompanhar"),
    b(`corRetirar('${id}','${aba}','${d}','ignorar')`, "Ignorar", "Não previdenciário ou sem interesse: parar de acompanhar"),
    adm ? b(`corCorrigir('${id}','${aba}','${d}')`, "Corrigir", "Corrigir o número cadastrado") : "",
    t==="prot" ? b(`corServico('${id}','${d}')`, "Serviço", "Corrigir o serviço (espécie) que o cartão mostra") : "",
    t==="prot" && telasPat(k).length>1 ? b(`corAndamentos('${id}','${d}')`, "Andamentos", "Levar um andamento ao cartão do protocolo certo") : ""].filter(Boolean).join("");
  const hist = corHist(k).filter(h=>h.d===d || h.novo===d || h.de===d).slice(0, 5);
  return `<div class="db-pn cor-pn" role="region" aria-label="Corrigir ${esc(x.id)}"><h4>Corrigir</h4><div class="db-bts">${bts}</div>
    ${hist.length ? `<ul class="cor-hist">${hist.map(h=>{ const co = D.colPorId && D.colPorId.get(h.por);
      return `<li>${esc(COR_ROT[h.acao]||h.acao)} · ${co ? esc(co.nome)+" · " : ""}${fmtTS(h.em)} <button type="button" class="btn-mini" onclick="corReverter('${id}','${escJs(h.em)}')" title="Reverter esta correção">Reverter</button></li>`; }).join("")}</ul>` : ""}</div>`;
}

// F1451 · o Paulo corrige no CRM o serviço do cartão e o protocolo de cada andamento do PAT (pedido de 24.12.2026).
// As correções ficam em casos.trilha (serv_prot e ands_prot), que a coleta da extensão não grava; nada é apagado.
async function corTrilhaMapa(k, campo, chave, valor){
  const t = trilhaDe(k), m = {...(t[campo]||{})};
  if(valor) m[chave] = valor; else delete m[chave];
  await corGravar(k, {trilha:{...t, [campo]:m}});
}
function corServico(id, d){
  const k = corCaso(id); if(!k) return;
  const mao = ((trilhaDe(k).serv_prot)||{})[d], pat = (Object.values(k.pat||{}).find(b=>b && soDig(b.protocolo)===d)||{}).nomeServico || "";
  caixa(`<h3 style="margin:0 0 6px">Serviço do protocolo ${esc(d)}</h3>
    <p class="meio-sub">O PAT informa: ${esc(pat || "sem serviço")}. O texto abaixo passa a ser o título do cartão.</p>
    <input id="cor-serv" value="${esc(mao || pat)}" style="width:100%" aria-label="Serviço do protocolo" autofocus>
    <div class="adr-modal-bts">${mao ? `<button type="button" class="btn-rap" onclick="corServicoOk('${id}','${d}',true)" title="Voltar ao serviço informado pelo PAT">Automático</button>` : ""}<button type="button" class="btn-rap forte" onclick="corServicoOk('${id}','${d}')">Gravar</button></div>`);
}
async function corServicoOk(id, d, auto){
  const k = corCaso(id); if(!k) return;
  const mao0 = ((trilhaDe(k).serv_prot)||{})[d] || null, novo = auto ? null : (document.getElementById("cor-serv").value||"").trim() || null;
  fecharCaixa(); if(novo===mao0) return;
  await corTrilhaMapa(k, "serv_prot", d, novo);
  await corFeito(k, {acao:"servico", tipo:"prot", d, mao0, novo}, novo ? `Serviço do cartão: ${novo}` : "Serviço do cartão: o do PAT");
}
// os andamentos do PAT do caso, cada um com o protocolo a que pertence; trocar leva o andamento ao outro cartão
function corAndamentos(id, d){
  const k = corCaso(id); if(!k) return;
  const ps = telasPat(k).map(b=>soDig(b.protocolo)), mao = (trilhaDe(k).ands_prot)||{};
  const ands = andsDoCaso(k).filter(a=>a.origem==="pat" && !a.excluir)
    .sort((a,b)=>dataDoDb(a)<dataDoDb(b)?1:-1);
  const lin = a=>{ const p = protDoAnd(k, a);
    return `<li class="jc-lin"><span class="jc-nome"><b>${esc(dataSP(dataDoDb(a)))}</b> ${esc(String(a.texto||"").slice(0,160))}</span>
      <select aria-label="Protocolo do andamento" onchange="corAndamentoOk('${id}','${escJs(a.id)}',this.value)">
      ${ps.map(x=>`<option value="${x}"${x===p ? " selected" : ""}>${esc(servicoPat(k, x) || "Protocolo")} · ${x}</option>`).join("")}
      ${mao[a.id] ? `<option value="">Automático</option>` : ""}</select></li>`; };
  caixa(`<h3 style="margin:0 0 6px">Andamentos do INSS</h3><p class="meio-sub">Escolha o protocolo de cada andamento. O andamento passa ao cartão do protocolo escolhido; a coleta seguinte respeita a escolha.</p>
    <ul class="jc-lista">${ands.map(lin).join("") || `<li class="meio-sub">Sem andamentos do PAT.</li>`}</ul>
    <div class="adr-modal-bts"><button type="button" class="btn-rap" onclick="fecharCaixa()">Fechar</button></div>`);
}
async function corAndamentoOk(id, aid, p){
  const k = corCaso(id); if(!k) return;
  const a = andsDoCaso(k).find(x=>x.id===aid), mao0 = ((trilhaDe(k).ands_prot)||{})[aid] || null, de = protDoAnd(k, a);
  await corTrilhaMapa(k, "ands_prot", aid, p || null);
  fecharCaixa();
  await corFeito(k, {acao:"andamento", tipo:"prot", d:p || protDoAnd(k, a), de, aid, mao0}, p ? `Andamento levado ao protocolo ${p}` : "Andamento: protocolo automático");
}

// as listas Processos soltos e Ignorados: os números retirados de algum caso, de todo o escritório, com Reverter
function corSoltos(soArq){
  const it = (D.casos||[]).flatMap(k=>corHist(k).filter(h=>["retirar","duplicado","ignorar"].includes(h.acao)).map(h=>({k, h})))
    .sort((a,b)=>a.h.em<b.h.em?1:-1);
  const lin = ({k, h}) => { const c = D.cliPorId && D.cliPorId.get(k.cliente_id);
    return `<li><b>${esc(fmtNum(h.tipo, h.d))}</b> · ${esc((c||{}).nome||"Cliente")} · ${esc(rotCurtoCaso(k))} · ${fmtTS(h.em)}
      <button type="button" class="btn-mini" onclick="fecharCaixa();corReverter('${k.id}','${escJs(h.em)}')" title="Devolver o número ao caso">Reverter</button></li>`; };
  const sol = it.filter(x=>x.h.acao!=="ignorar"), ign = it.filter(x=>x.h.acao==="ignorar");
  const arq = corArquivadosTodos();
  const linArq = ({k, t, d, em}) => { const c = D.cliPorId && D.cliPorId.get(k.cliente_id);
    return `<li><b>${esc(fmtNum(t, d))}</b> · ${esc((c||{}).nome||"Cliente")} · ${esc(rotCurtoCaso(k))}${em ? " · "+fmtTS(em) : ""}
      <button type="button" class="btn-mini" onclick="corAbrirCaso('${k.id}')" title="Abrir o caso do cartão arquivado">Abrir</button>
      <button type="button" class="btn-mini" onclick="corArquivar('${k.id}','${COR_ABA[t]}','${d}').then(()=>corSoltos(${soArq===true}))" title="Reativar o cartão">Reativar</button></li>`; };
  const adm = soArq!==true && (typeof podeExcluir!=="function" || podeExcluir());   // colaborador vê apenas os arquivados
  caixa(`${adm ? `<h3 style="margin:0 0 6px">Processos soltos (${sol.length})</h3><p class="meio-sub">Números retirados de um caso sem destino. Para levá-los a outro caso, reverta e use Mover ou Cliente.</p>
    <ul class="cor-hist">${sol.map(lin).join("") || "<li>Nenhum.</li>"}</ul>
    <h3 style="margin:12px 0 6px">Ignorados (${ign.length})</h3><ul class="cor-hist">${ign.map(lin).join("") || "<li>Nenhum.</li>"}</ul>` : ""}
    <h3 style="margin:${adm?12:0}px 0 6px">Arquivados (${arq.length})</h3><p class="meio-sub">Cartões arquivados: ficam recolhidos no caso e a coleta continua.</p>
    <ul class="cor-hist">${arq.map(linArq).join("") || "<li>Nenhum.</li>"}</ul>`);
}
// F1247: cartões arquivados de todos os casos, com Abrir (vai ao caso) e Reativar
const COR_ABA = {prot:"inss", nup:"crps", proc:"cnj"};
function corArquivadosTodos(){
  return (D.casos||[]).flatMap(k=>Object.entries(k.arquivados||{}).filter(([c])=>/^arq:(prot|nup|proc):\d+$/.test(c))
    .map(([c, v])=>{ const [, t, d] = c.split(":"); return {k, t, d, em:(v&&v.em)||""}; })).sort((a,b)=>a.em<b.em?1:-1);
}
function corAbrirCaso(kid){
  const k = corCaso(kid); if(!k) return; fecharCaixa();
  abrirFicha(k.cliente_id).then(()=>{ casoSel = kid; abaAtiva = 2; repintarFicha(); });
}
// F1247 · dentro do caso: botão Arquivados (N) abaixo dos cartões, com a lista do caso (Ver abre a aba, Reativar volta o cartão)
function corArqDoCaso(k){ return corArquivadosTodos().filter(x=>x.k===k); }
function corBotaoArq(k){
  const n = corArqDoCaso(k).length; if(!n) return "";
  return `<p class="cor-arq-lin"><button type="button" class="btn-mini" onclick="corArquivadosCaso('${k.id}')" title="Cartões arquivados deste caso"><span aria-hidden="true">Arquivados (${n})</span><span class="sr-only">${n} cartões arquivados neste caso</span></button></p>`;
}
function corArquivadosCaso(kid){
  const k = corCaso(kid); if(!k) return;
  const its = corArqDoCaso(k);
  caixa(`<h3 style="margin:0 0 6px">Cartões arquivados (${its.length})</h3><p class="meio-sub">O cartão arquivado fica recolhido no caso e a coleta continua. Ver abre a aba do processo; Reativar devolve o cartão.</p>
    <ul class="cor-hist">${its.map(({t, d, em})=>`<li><b>${esc(fmtNum(t, d))}</b> · ${esc(ROT_FASE[COR_ABA[t]]||COR_ABA[t])}${em ? " · arquivado em "+fmtTS(em) : ""}
      <button type="button" class="btn-mini" onclick="fecharCaixa();irSubAba('${COR_ABA[t]}')" title="Abrir a aba do processo">Ver</button>
      <button type="button" class="btn-mini" onclick="corArquivar('${k.id}','${COR_ABA[t]}','${d}').then(()=>corArquivadosCaso('${k.id}'))" title="Reativar o cartão">Reativar</button></li>`).join("") || "<li>Nenhum.</li>"}</ul>`);
}
