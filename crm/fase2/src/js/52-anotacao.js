// F1243 · Anotação e tarefa no Histórico com Reverter (plano de autonomia, lote 3, 13.12.2026).
// Apagar e Levar a anotação, e mudar a data da tarefa, entram no Histórico do caso; a lista Apagadas ganha Restaurar.
const trechoAnot = t => cortaFrase(String(t||"").replace(/^[⏰🔥\s]*\[PRAZO [^\]]*\]\s*/u, ""), 60);
const podeRestaurar = x => !!eu && (x.autor_id===eu.id || x.apagado_por===eu.id || podeEstrutural());
async function voltarAnotacao(and, tarefas, marcada){
  if(marcada){ await api(`/rest/v1/andamentos?id=eq.${and.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({excluir:false})});
    for(const l of [D._andsFicha, D.and30]) for(const b of (l||[])) if(b.id===and.id) b.excluir = false; return; }
  const {id, caso_id, autor_id, criado_em, texto, publico, origem, responde_a, origem_id, zap_mensagem_id} = and;
  await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=minimal"},
    body:JSON.stringify({id, caso_id, autor_id, criado_em, texto, publico, origem, responde_a, origem_id, zap_mensagem_id})});
  for(const t of (tarefas||[])) await api(`/rest/v1/andamento_tarefas`,{method:"POST",headers:{Prefer:"return=minimal"},
    body:JSON.stringify({andamento_id:id, caso_id, colaborador_id:t.colaborador_id, atribuido_por:t.atribuido_por||null,
      lembrar_em:t.lembrar_em, concluida_em:t.concluida_em||null, ...(t.natureza?{natureza:t.natureza}:{}), ...(t.papel?{papel:t.papel}:{})})}).catch(()=>{});
}
const repintarAnot = () => { montarSidebar(); if(clienteAberto) abrirFicha(clienteAberto); };
HIST_REVERTER["anotacao:excluir"] = async h => { await voltarAnotacao(h.antes.and, h.antes.tarefas, h.antes.marcada); repintarAnot(); };
HIST_REVERTER["anotacao:mover"] = async h => {
  const ids = h.antes.ids.join(","), volta = {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({caso_id:h.antes.caso_id})};
  await api(`/rest/v1/andamentos?id=in.(${ids})`, volta);
  await api(`/rest/v1/anexos?andamento_id=in.(${ids})`, volta).catch(()=>{});
  await api(`/rest/v1/andamento_tarefas?andamento_id=in.(${ids})`, volta).catch(()=>{});
  for(const x of (D._andsFicha||[])) if(h.antes.ids.includes(x.id)) x.caso_id = h.antes.caso_id;
  repintarAnot();
};
HIST_REVERTER["tarefa:editar"] = async h => {
  await api(`/rest/v1/andamento_tarefas?id=in.(${h.antes.ids.join(",")})`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({lembrar_em:h.antes.lembrar_em})});
  for(const x of [...(D.tarefasFicha||[]), ...((D.tarefasPorCaso && D.tarefasPorCaso.get(h.registro_id))||[])]) if(h.antes.ids.includes(x.id)) x.lembrar_em = h.antes.lembrar_em;
  repintarAnot();
};
// Restaurar na lista Apagadas: a marcada para sair do To Do volta a valer; a apagada é regravada com as tarefas
async function restaurarApagada(i){
  const x = (D._apagadasLista||[])[i]; if(!x || !podeRestaurar(x)) return;
  const marcada = !x.andamento_id, and = {...x, id: x.andamento_id || x.id};
  try{ await voltarAnotacao(and, x.tarefas, marcada); }
  catch(e){ return aviso("Não foi possível restaurar: tente de novo"); }
  await histRegistrar("anotacao", x.caso_id, "restaurar", null, {id:and.id}, trechoAnot(x.texto));
  fecharCaixa(); aviso("Anotação restaurada", false); repintarAnot();
}
// Reenviar ao To Do: a anotação que não chegou (ou saiu) da tarefa do To Do volta à fila da sincronização
function itemReenviarTodo(a){
  const k = a && D.casoPorId.get(a.caso_id);
  if(!a || !a.todo_sync || !emTransicaoTodo() || a.excluir || !k || !k.todo_task_id || !["app","whatsapp","zap_resumo"].includes(a.origem)) return "";
  return `<button class="tl-mais-it" role="menuitem" onclick="reenviarTodo('${a.id}')" title="Grava de novo este texto no topo da tarefa do To Do">Reenviar<span class="sr-only"> ao To Do</span></button>`;
}
async function reenviarTodo(id){
  const a = (D._andsFicha||[]).find(x=>x.id===id); if(!a) return;
  if(!await confirmar("Reenviar esta anotação ao To Do? O texto entra de novo no topo da tarefa na próxima sincronização.")) return;
  try{ await api(`/rest/v1/andamentos?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({ao_todo:true, todo_sync:false})}); }
  catch(e){ return aviso("Não foi possível reenviar: tente de novo"); }
  a.ao_todo = true; a.todo_sync = false;
  aviso("Vai ao To Do na próxima sincronização", false);
}
