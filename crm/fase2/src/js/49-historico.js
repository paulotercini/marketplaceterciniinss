// F1241 · Histórico de edições com Reverter (plano de autonomia, lote 1, 13.12.2026).
// histRegistrar grava cada correção feita na tela; verHistorico lista as do registro com Reverter.
// O Reverter chama a função de volta registrada para a ação (HIST_REVERTER[entidade+acao]).
const podeEstrutural = () => !!eu && (eu.papel==="admin" || !!eu.gestor_zap);   // fundir, mover, dividir, excluir
const HIST_REVERTER = {};
// editar campo: quem edita reverte; ações estruturais (excluir, mover, fundir...): administrador e gestor
const podeReverter = h => (h.acao==="editar" || h.acao==="ocultar" || h.entidade==="fato" || h.entidade==="anotacao" && !!eu && h.autor_id===eu.id) ? !!eu && !(typeof soLeitura==="function" && soLeitura()) : podeEstrutural();
async function histRegistrar(entidade, registroId, acao, antes, depois, campo){
  try{
    await api(`/rest/v1/historico_edicoes`,{method:"POST",headers:{Prefer:"return=minimal"},
      body:JSON.stringify({id:crypto.randomUUID(), entidade, registro_id:String(registroId), acao, campo:campo||null, antes:antes??null, depois:depois??null, autor_id:eu&&eu.id})});
  }catch(e){ /* o histórico não impede a correção */ }
}
async function histLer(entidade, registroId){
  try{ return await api(`/rest/v1/historico_edicoes?entidade=${entidade==="caso" ? "in.(caso,processo,documento,anotacao,tarefa,fato)" : "eq."+entidade}&registro_id=eq.${encodeURIComponent(registroId)}&order=criado_em.desc&limit=50`) || []; }
  catch(e){ return []; }
}
const HIST_ACAO = {editar:"Editou", excluir:"Excluiu", restaurar:"Restaurou", fundir:"Fundiu", mover:"Moveu", reverter:"Reverteu", dividir:"Dividiu"};
async function verHistorico(entidade, registroId, titulo){
  const hs = await histLer(entidade, registroId);
  const quem = h => { const co = D.colPorId.get(h.autor_id); return co ? esc(co.nome.split(" ")[0]) : "—"; };
  const rot = h => h.entidade==="documento" ? `Arquivo "${esc(h.campo||"")}": ${h.acao==="mover" ? "movido a outro caso" : h.acao==="ocultar" ? "ocultado" : "renomeado para \""+esc((h.depois||{}).nome||"")+"\""}` : h.entidade==="processo" && typeof COR_ROT!=="undefined" && COR_ROT[h.acao] ? `Processo: ${COR_ROT[h.acao].toLowerCase()} ${esc(((h.antes||{}).d)||"")}` : h.entidade==="anotacao" ? `Anotação ${({excluir:"apagada", mover:"levada a outro caso", restaurar:"restaurada", reverter:"revertida"})[h.acao]||esc(h.acao)}:`
    : h.entidade==="fato" ? (f => `Fato informado ao cliente pelo Indicar à IA: "${esc(f.texto||"")}"${f.vale_ate?`, vale até ${esc(fmtBarra(String(new Date(Date.parse(f.vale_ate)-3*3600e3-1).toISOString())))}`:", vale até chegar andamento novo do portal"}${h.acao==="reverter"?" (expirado)":""}`)(h.depois||h.antes||{})
    : h.entidade==="tarefa" ? `Tarefa: data de ${esc(fmtBarra((h.antes||{}).lembrar_em)||"—")} para ${esc(fmtBarra((h.depois||{}).lembrar_em)||"—")}` : HIST_ACAO[h.acao]||esc(h.acao);
  const linha = h => `<li>${rot(h)}${h.campo && !["documento","tarefa"].includes(h.entidade)?` ${esc(h.campo)}`:""} <span class="meio-sub">${quem(h)} · ${fmtTS(h.criado_em)}</span>
    ${h.revertido_em ? `<span class="meio-sub">revertido</span>`
      : HIST_REVERTER[h.entidade+":"+h.acao] && podeReverter(h) ? `<button class="btn-mini" onclick="histReverter('${h.id}')" title="Desfaz esta alteração">Reverter</button>` : ""}</li>`;
  D.histAberto = hs;
  caixa(`<h3 style="margin:0 0 6px">Histórico${titulo?` · ${esc(titulo)}`:""}</h3>${hs.length?`<ul>${hs.map(linha).join("")}</ul>`:`<p class="meio-sub">Nenhuma alteração registrada.</p>`}`);
}
async function histReverter(hid){
  const h = (D.histAberto||[]).find(x=>x.id===hid), f = h && HIST_REVERTER[h.entidade+":"+h.acao];
  if(!f || !podeReverter(h)) return;
  if(!await confirmar("Reverter esta alteração?")) return;
  try{ await f(h); await api(`/rest/v1/historico_edicoes?id=eq.${hid}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({revertido_em:new Date().toISOString()})}); }
  catch(e){ return aviso("Não foi possível reverter. Tente de novo."); }
  await histRegistrar(h.entidade, h.registro_id, "reverter", h.depois, h.antes, h.campo);
  fecharCaixa(); aviso("Revertido.");
}
// F1258 · o fato do Indicar não se apaga: o Reverter o faz vencer agora (a IA para de usá-lo e o rastro fica)
HIST_REVERTER["fato:criar"] = async h => {
  if(!(h.depois||{}).id) throw new Error("sem anotação");
  await api(`/rest/v1/andamentos?id=eq.${h.depois.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({vale_ate:new Date().toISOString()})});
};
// F1425 · a fusão de casos se reverte pelo Histórico do caso de destino
HIST_REVERTER["caso:fundir"] = async h => {
  const reg = (h.depois||{}).reg; if(!reg) throw new Error("sem registro");
  await desfazerFusao(reg); await carregar(); montarSidebar(); if(typeof repintarFicha==="function") repintarFicha();
};
HIST_REVERTER["cliente:fundir"] = async h => { const reg = (h.depois||{}).reg; if(!reg) throw new Error("sem registro"); await desfazerJuncao(reg); if(typeof repintarFicha==="function" && clienteAberto) repintarFicha(); };
// exclusões (F1022) entram no histórico e se revertem por ele
HIST_REVERTER["caso:excluir"] = async h => { await gravarExcluidoCaso(h.registro_id, null); await recarregarExclusao(); };
HIST_REVERTER["cliente:excluir"] = async h => { const c = D.cliPorId.get(h.registro_id) || ((D.excluidos||{}).clientes||[]).find(x=>x.id===h.registro_id); if(c) await gravarExcluidoCli(c, null); await recarregarExclusao(); };
// edição de campos do caso: guarda o valor anterior de cada campo do corpo (chamar antes de mudar k)
const HIST_ROT = {beneficio:"benefício", dcb:"DCB", urgente:"urgência", importante:"Importante", fase:"fase", etapa:"etapa", gratuidade:"gratuidade",
  fixo:"comentário fixo", area:"matéria", trilha:"trilha", nb:"NB", nbs:"NB", crps_nups:"recurso", crps_nup:"recurso", der:"DER", dib:"DIB", dii:"DII",
  prazo:"data de lembrar", prazo_inicio:"início do prazo"};
function histCaso(k, corpo){
  if(!k) return;
  const antes = Object.fromEntries(Object.keys(corpo).map(c=>[c, k[c]??null]));
  histRegistrar("caso", k.id, "editar", antes, corpo, [...new Set(Object.keys(corpo).map(c=>HIST_ROT[c]||c.replace(/_/g," ")))].join(", "));
}
HIST_REVERTER["caso:editar"] = async h => { await patchCaso(h.registro_id, h.antes); const k = D.casoPorId.get(h.registro_id); if(k) Object.assign(k, h.antes); if(typeof repintarFicha==="function") repintarFicha(); };
HIST_REVERTER["cliente:editar"] = async h => {
  await api(`/rest/v1/clientes?id=eq.${h.registro_id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(h.antes)});
  const c = D.cliPorId.get(h.registro_id); if(c){ Object.assign(c, h.antes); reindexarCliente(c); }
};
// correções do cartão do processo (F1231): o Reverter do histórico é o mesmo do painel Detalhes
for(const a of ["arquivar","mover","cliente","retirar","juntar","separar","principal","duplicado","advogado","ignorar","corrigir","servico","andamento"])
  HIST_REVERTER["processo:"+a] = async h => { if(!(h.antes||{}).em) throw new Error("sem marca"); await corReverter(h.registro_id, h.antes.em); };
