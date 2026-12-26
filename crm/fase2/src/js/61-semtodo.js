// F1486 · CASOS SEM TAREFA NO TO DO (Paulo, 26.12.2026, card "Aprovar tela e correções"): o caso aberto sem tarefa no
// Microsoft To Do de cliente com outro caso aberto, ou cujo To Do já foi concluído. Cada linha traz a ação sugerida e os
// três botões; nada muda sem o clique, e cada um tem conferência e Desfazer. Encerrar nunca é sugerido a caso com prazo,
// tarefa aberta, perícia ou audiência marcada, honorário em aberto ou processo judicial sem resultado.
const ST_LISTA_ESC = "🙋 Escritório";
const stNums = k => new Set([...(k.protocolos||[]), k.processo, ...((k.processos||[]).map(p=>p && p.numero)), k.nb, ...(k.crps_nups||[])]
  .map(soDig).filter(x=>x.length>=8));
const stMesmo = (a, b) => { const A = stNums(a); return [...stNums(b)].some(x=>A.has(x)) || mesmoBeneficio(a.beneficio, b.beneficio); };
const stAberto = k => k.fase!=="encerrado" && !k.encerrado_em && !k.excluido;
// o que impede sugerir Encerrar (a lista sai na linha, para a decisão ter o motivo à vista)
function stBloqueios(k){
  const hj = hoje(), b = [];
  if((k.prazo && k.prazo>=hj) || (k.todo_prazo && k.todo_prazo>=hj) || (k.exigencia_prazo && k.exigencia_prazo>=hj)) b.push("prazo");
  if((D.tarefasPorCaso.get(k.id)||[]).some(t=>!t.concluida_em)) b.push("tarefa aberta");
  if((D.eventos||[]).some(e=>e.caso_id===k.id && String(e.data||"").slice(0,10)>=hj && e.status==="agendada")) b.push("perícia ou audiência");
  if((D.pagamentos||[]).some(p=>p.caso_id===k.id && p.status==="aberto")) b.push("honorário em aberto");
  if(k.fase==="judicial" && soDig(k.processo) && !k.resultado) b.push("processo ativo");
  return b;
}
const stEncerravel = k => k.pre_caso ? false : !!k.resultado || /conclu|cancel|indefer/i.test(String(k.situacao_inss||""));
function casosSemTodo(){
  const porCli = new Map();
  for(const k of D.casos) if(!k.excluido){ if(!porCli.has(k.cliente_id)) porCli.set(k.cliente_id, []); porCli.get(k.cliente_id).push(k); }
  const grupos = [];
  for(const [cliId, ks] of porCli){
    const abertos = ks.filter(stAberto), sem = abertos.filter(k=>!k.todo_task_id);
    if(!sem.length) continue;
    // o To Do do cliente foi concluído e restou caso aberto sem tarefa
    const todoFechado = !abertos.some(k=>k.todo_task_id) && ks.some(k=>k.todo_task_id && !stAberto(k) && !((k.arquivados||{}).fundido));
    if(abertos.length<2 && !todoFechado) continue;
    const linhas = sem.map(k=>{
      const irmaos = abertos.filter(x=>x.id!==k.id), bl = stBloqueios(k);
      const par = irmaos.filter(x=>x.pre_caso===k.pre_caso && stMesmo(k, x))
        .sort((a,b)=>(b.todo_task_id?1:0)-(a.todo_task_id?1:0) || String(a.criado_em).localeCompare(String(b.criado_em)))[0];
      let acao = "criar", motivo = todoFechado ? "a tarefa do To Do foi concluída e o caso continua aberto" : "sem tarefa no To Do";
      if(k.pre_caso && irmaos.some(x=>!x.pre_caso && String(x.criado_em)>=String(k.criado_em))){ acao = "encerrar"; motivo = "o pré-caso já virou caso"; }
      else if(par){ acao = "fundir"; motivo = `repete "${tituloCaso(par)}"`; }
      else if(stEncerravel(k) && !bl.length){ acao = "encerrar"; motivo = k.resultado ? `resultado: ${k.resultado}` : `no INSS: ${k.situacao_inss}`; }
      return {k, par, acao, motivo, bl};
    });
    grupos.push({c:D.cliPorId.get(cliId)||{id:cliId, nome:"Cliente"}, linhas, todoFechado});
  }
  return grupos.sort((a,b)=>String(a.c.nome||"").localeCompare(String(b.c.nome||""), "pt"));
}
const contaSemTodo = () => casosSemTodo().reduce((n,g)=>n+g.linhas.length, 0);
const ST_ROT = {fundir:"Fundir", encerrar:"Encerrar", criar:"Criar no To Do"};
function renderSemTodo(){
  tituloLista("Casos sem tarefa no To Do");
  const gs = casosSemTodo(), n = gs.reduce((s,g)=>s+g.linhas.length, 0);
  const conta = a => gs.reduce((s,g)=>s+g.linhas.filter(l=>l.acao===a).length, 0);
  document.getElementById("sub-lista").textContent = n
    ? `${n} caso(s) de ${gs.length} cliente(s). Sugestão: fundir ${conta("fundir")}, encerrar ${conta("encerrar")}, criar no To Do ${conta("criar")}.`
    : "Nenhum caso aberto sem tarefa no To Do.";
  const bt = (l, a) => {
    const k = l.k, rot = ST_ROT[a], sug = l.acao===a;
    if(a==="fundir" && !l.par) return "";
    if(a==="encerrar" && l.bl.length) return `<button class="btn-mini" disabled title="não encerrar: ${esc(l.bl.join(", "))}">Encerrar</button>`;
    if(a==="criar" && (k.criar_todo||{}).lista) return `<button class="btn-mini" onclick="semTodoCancelarCriar('${k.id}')" title="a tarefa nasce na próxima sincronização; clique para cancelar">Aguardando o To Do</button>`;
    return `<button class="${sug?"btn-rap":"btn-mini"}" onclick="semTodo${a[0].toUpperCase()+a.slice(1)}('${k.id}'${a==="fundir"?`,'${l.par.id}'`:""})">${rot}</button>`;
  };
  document.getElementById("conteudo-meio").innerHTML = gs.map(g=>`<div class="caso st-cli">
      <button class="btn-mini" onclick="abrirFicha('${g.c.id}')"><b>${esc(g.c.nome||"Cliente")}</b></button>
      ${g.linhas.map(l=>`<div class="aud-linha st-lin">
        <span><b>${esc(tituloCaso(l.k))}</b> <span class="meio-sub">${esc(l.k.pre_caso?"pré-caso":(NOME_FASE[l.k.fase]||l.k.fase))} · ${esc(l.motivo)}${l.bl.length?` · ${esc(l.bl.join(", "))}`:""}</span></span>
        <span class="form-linha">${bt(l,"fundir")}${bt(l,"encerrar")}${bt(l,"criar")}</span>
      </div>`).join("")}
    </div>`).join("") || `<div class="caso"><p class="meio-sub">Todos os casos abertos têm tarefa no To Do.</p></div>`;
}
// Fundir: o fundirCasos confere e abre a ficha do destino; o Desfazer devolve o caso com o histórico que a fusão levou
async function semTodoFundir(aId, dId){
  if(!podeEstrutural()) return aviso("Fundir casos é do administrador e do gestor");
  const reg = await fundirCasos(aId, dId);
  if(reg) avisoDesfazer("Caso fundido", async ()=>{ await desfazerFusao(reg); await carregar(); montarSidebar(); render(); return true; });
}
// Encerrar: o pré-caso arquiva com o motivo "Virou caso"; o caso abre a janela do resultado (o Reabrir é a volta)
async function semTodoEncerrar(id){
  const k = D.casoPorId.get(id); if(!k) return;
  if(k.pre_caso) return moverPreCaso(k.cliente_id, id, "arquivo", {motivo:"Virou caso"});
  janelaEncerrar(id);
}
// Criar no To Do: grava o pedido (casos.criar_todo); o escrever_todo.py cria a tarefa na lista da fase na rodada seguinte
async function semTodoCriar(id){
  const k = D.casoPorId.get(id); if(!k) return;
  const lista = k.pre_caso ? ST_LISTA_ESC : (LISTA_DA_FASE[k.fase] || "🗓 Tarefas com Prazo");
  if(!await confirmar(`Criar a tarefa de "${tituloCaso(k)}" no Microsoft To Do, na lista ${lista}?\n\nA tarefa nasce na próxima sincronização.`)) return;
  const v = {lista, por:eu.id, em:new Date().toISOString()};
  try{ await patchCaso(id, {criar_todo:v}); }catch(e){ return aviso("Não foi possível gravar — tente de novo"); }
  k.criar_todo = v; render();
  avisoDesfazer(`Tarefa pedida ao To Do (${lista})`, async ()=>{ await patchCaso(id, {criar_todo:null}); k.criar_todo = null; render(); return true; });
}
async function semTodoCancelarCriar(id){
  const k = D.casoPorId.get(id); if(!k || !await confirmar("Cancelar o pedido de tarefa no To Do?")) return;
  await patchCaso(id, {criar_todo:null}).catch(()=>{}); k.criar_todo = null; render();
}
