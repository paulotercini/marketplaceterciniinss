// F1241 · Histórico de edições com Reverter (plano de autonomia, lote 1, 13.12.2026).
// histRegistrar grava cada correção feita na tela; verHistorico lista as do registro com Reverter.
// O Reverter chama a função de volta registrada para a ação (HIST_REVERTER[entidade+acao]).
const podeEstrutural = () => !!eu && (eu.papel==="admin" || !!eu.gestor_zap);   // fundir, mover, dividir, excluir
const HIST_REVERTER = {};
async function histRegistrar(entidade, registroId, acao, antes, depois, campo){
  try{
    await api(`/rest/v1/historico_edicoes`,{method:"POST",headers:{Prefer:"return=minimal"},
      body:JSON.stringify({id:crypto.randomUUID(), entidade, registro_id:String(registroId), acao, campo:campo||null, antes:antes??null, depois:depois??null, autor_id:eu&&eu.id})});
  }catch(e){ /* o histórico não impede a correção */ }
}
async function histLer(entidade, registroId){
  try{ return await api(`/rest/v1/historico_edicoes?entidade=eq.${entidade}&registro_id=eq.${encodeURIComponent(registroId)}&order=criado_em.desc&limit=50`) || []; }
  catch(e){ return []; }
}
const HIST_ACAO = {editar:"Editou", excluir:"Excluiu", restaurar:"Restaurou", fundir:"Fundiu", mover:"Moveu", reverter:"Reverteu"};
async function verHistorico(entidade, registroId, titulo){
  const hs = await histLer(entidade, registroId);
  const quem = h => { const co = D.colPorId.get(h.autor_id); return co ? esc(co.nome.split(" ")[0]) : "—"; };
  const linha = h => `<li>${HIST_ACAO[h.acao]||esc(h.acao)}${h.campo?` ${esc(h.campo)}`:""} <span class="meio-sub">${quem(h)} · ${fmtTS(h.criado_em)}</span>
    ${h.revertido_em ? `<span class="meio-sub">revertido</span>`
      : HIST_REVERTER[entidade+":"+h.acao] && podeEstrutural() ? `<button class="btn-mini" onclick="histReverter('${h.id}')" title="Desfaz esta alteração">Reverter</button>` : ""}</li>`;
  D.histAberto = hs;
  caixa(`<h3 style="margin:0 0 6px">Histórico${titulo?` · ${esc(titulo)}`:""}</h3>${hs.length?`<ul>${hs.map(linha).join("")}</ul>`:`<p class="meio-sub">Nenhuma alteração registrada.</p>`}`);
}
async function histReverter(hid){
  const h = (D.histAberto||[]).find(x=>x.id===hid), f = h && HIST_REVERTER[h.entidade+":"+h.acao];
  if(!f || !podeEstrutural()) return;
  if(!await confirmar("Reverter esta alteração?")) return;
  try{ await f(h); await api(`/rest/v1/historico_edicoes?id=eq.${hid}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({revertido_em:new Date().toISOString()})}); }
  catch(e){ return aviso("Não foi possível reverter. Tente de novo."); }
  await histRegistrar(h.entidade, h.registro_id, "reverter", h.depois, h.antes, h.campo);
  fecharCaixa(); aviso("Revertido.");
}
// exclusões (F1022) entram no histórico e se revertem por ele
HIST_REVERTER["caso:excluir"] = async h => { await gravarExcluidoCaso(h.registro_id, null); await recarregarExclusao(); };
HIST_REVERTER["cliente:excluir"] = async h => { const c = D.cliPorId.get(h.registro_id) || ((D.excluidos||{}).clientes||[]).find(x=>x.id===h.registro_id); if(c) await gravarExcluidoCli(c, null); await recarregarExclusao(); };
