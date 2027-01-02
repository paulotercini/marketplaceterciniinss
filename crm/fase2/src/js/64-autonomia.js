// F1549 · EDITAR, EXCLUIR E DESFAZER NO QUE NÃO TINHA (auditoria de 29.12.2026): rotina, frase pronta, modelo de documento,
// parente e vínculo, observação do cliente, lembrete, aposentadoria provável, análise de direito, listas de espera e de
// 2027, prospecto, etiqueta do WhatsApp e pedido do PPP. Toda alteração abre a mesma janela e deixa o Desfazer.
const edCampo = (rot, nome, valor, attrs="") => `<label class="adr-campo"><span>${rot}</span><input data-pcm="${nome}" value="${esc(valor==null?"":String(valor))}" ${attrs}></label>`;
const edEscolha = (rot, nome, ops, atual) => `<label class="adr-campo"><span>${rot}</span><select data-pcm="${nome}">${ops.map(([v, r])=>`<option value="${esc(String(v))}"${String(v)===String(atual==null?"":atual) ? " selected" : ""}>${esc(r)}</option>`).join("")}</select></label>`;
const edQuem = (atual, vazio) => [...(vazio ? [["", vazio]] : []), ...equipeAtiva().map(c=>[c.id, c.nome])];
// grava só o que mudou e deixa o Desfazer; devolve se gravou
async function edGravar(tab, l, novo, msg, depois){
  const muda = Object.fromEntries(Object.entries(novo).filter(([k, v])=>JSON.stringify(v ?? null)!==JSON.stringify(l[k] ?? null)));
  if(!Object.keys(muda).length) return false;
  const antes = Object.fromEntries(Object.keys(muda).map(k=>[k, l[k] ?? null]));
  const grava = async v => { await api(`/rest/v1/${tab}?id=eq.${l.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(v)}); Object.assign(l, v); await depois(); };
  try{ await grava(muda); }catch(e){ aviso("Não gravou: tente de novo"); return false; }
  avisoDesfazer(msg, ()=>grava(antes));
  return true;
}
// o mesmo no caso: patchCaso confere se outra pessoa mexeu, o Histórico registra a ida e a volta
async function casoGravar(k, muda, msg){
  const antes = Object.fromEntries(Object.keys(muda).map(c=>[c, k[c] ?? null]));
  const grava = async v => { await patchCaso(k.id, v); histCaso(k, v); Object.assign(k, v); reindexarSusp(k); montarSidebar(); if(clienteAberto) repintarFicha(); else render(); };
  try{ await grava(muda); }catch(e){ aviso("Não gravou. Tente de novo; se repetir, avise o administrador."); return false; }
  avisoDesfazer(msg, ()=>grava(antes));
  return true;
}
async function passarCasoA(casoId, para){
  const k = D.casoPorId.get(casoId), de = (D.atrDoCaso.get(casoId)||[])[0]||null; if(!k || para===de) return;
  const volta = await passarComDesfazer(k, para, de).catch(()=>null); if(!volta) return aviso("Não gravou: tente de novo");
  edRepinta(); avisoDesfazer(`Atribuído a ${D.colPorId.get(para).nome.split(" ")[0]}`, async()=>{ await volta(); edRepinta(); });
}
// muda o caso com a anotação que registra o ato; devolve a volta, que repõe os campos e retira a anotação
async function casoComRegistro(k, muda, texto){
  const antes = Object.fromEntries(Object.keys(muda).map(c=>[c, k[c] ?? null]));
  const grava = async v => { await patchCaso(k.id, v); histCaso(k, v); Object.assign(k, v); };
  await grava(muda);
  const [reg] = await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({caso_id:k.id, autor_id:eu.id, texto})}).catch(()=>[]) || [];
  return async()=>{ await grava(antes);
    if(reg) await api(`/rest/v1/andamentos?id=eq.${reg.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({excluir:true})});
    fecharJanela(); montarSidebar(); if(clienteAberto) abrirFicha(clienteAberto); else render(); };
}
// apaga a linha e a devolve inteira, com o mesmo id, no Desfazer
async function edApagar(tab, l, msg, tira, poe, depois){
  try{ await api(`/rest/v1/${tab}?id=eq.${l.id}`,{method:"DELETE",headers:{Prefer:"return=minimal"}}); }catch(e){ return aviso("Não foi possível excluir: tente de novo"); }
  tira(); await depois();
  avisoDesfazer(msg, async ()=>{
    await api(`/rest/v1/${tab}`,{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify(Object.fromEntries(Object.entries(l).filter(([k])=>!k.startsWith("_"))))});
    poe(); await depois(); });
}
const edRepinta = () => { montarSidebar(); if(clienteAberto) repintarFicha(); else render(); };

// ── rotina do escritório
const ROT_QUANDO = [["dia","todo dia"],["uteis","todo dia útil"],["1","toda segunda-feira"],["2","toda terça-feira"],["3","toda quarta-feira"],["4","toda quinta-feira"],["5","toda sexta-feira"],["mes","uma vez por mês"]];
const rotinaQuando = (q, dia) => ({dias_semana: q==="dia"||q==="mes" ? [] : q==="uteis" ? [1,2,3,4,5] : [+q], dia_mes: q==="mes" ? Math.min(31, Math.max(1, +dia||1)) : null});
async function editarRotina(id){
  const r = (D.rotinas||[]).find(x=>x.id===id); if(!r) return;
  const ds = r.dias_semana||[], atual = r.dia_mes ? "mes" : !ds.length ? "dia" : ds.length===1 ? String(ds[0]) : "uteis";
  const v = await pedirPc("Editar a rotina", edCampo("O que precisa ser feito","titulo",r.titulo,"required") + edCampo("Observação","detalhe",r.detalhe)
    + edEscolha("Atribuído a","resp",edQuem(r.responsavel_id,"todos"),r.responsavel_id) + edEscolha("Quando","quando",ROT_QUANDO,atual)
    + edCampo("Dia do mês, se for mensal","dia",r.dia_mes||5,'type="number" min="1" max="31"'), "Gravar");
  if(!v) return;
  // a combinação de dias que a lista não representa (segunda e quarta, por exemplo) só muda quando a pessoa troca o Quando
  await edGravar("rotinas", r, {titulo:v.titulo, detalhe:v.detalhe||null, responsavel_id:v.resp||null, ...(v.quando===atual && atual!=="mes" ? {} : rotinaQuando(v.quando, v.dia))}, "Rotina alterada", edRepinta);
}
async function apagarRotina(id){
  const r = (D.rotinas||[]).find(x=>x.id===id); if(!r) return;
  const muda = async ativo => { await api(`/rest/v1/rotinas?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({ativo})});
    r.ativo = ativo; D.rotinas = D.rotinas.filter(x=>x.id!==id); if(ativo) D.rotinas.push(r); edRepinta(); };
  try{ await muda(false); }catch(e){ return aviso("Não foi possível excluir: tente de novo"); }
  avisoDesfazer("Rotina excluída", ()=>muda(true));
}

// ── frase pronta e modelo de documento
async function editarFrase(id, casoId){
  const f = (D.frases||[]).find(x=>x.id===id); if(!f) return;
  const v = await pedirPc("Editar a frase pronta", `<label class="adr-campo"><span>Frase</span><textarea data-pcm="texto" rows="3" required>${esc(f.texto)}</textarea></label>`, "Gravar");
  if(!v) return;
  await edGravar("frases_prontas", f, {texto:v.texto}, "Frase alterada", ()=>{ D.frases.sort((a,b)=>a.texto<b.texto?-1:1); if(document.getElementById("lbm-texto")) lbRender(casoId); });
}
async function excluirModeloDoc(id){
  const m = (D.docModelos||[]).find(x=>x.id===id); if(!m) return;
  await edApagar("modelos_documento", m, `Modelo "${m.titulo}" excluído`, ()=>{ D.docModelos = D.docModelos.filter(x=>x!==m); }, ()=>{ D.docModelos.push(m); }, ()=>{ montarSidebar(); if(visao==="docmodelos") renderModelosDoc(); });
}

// ── parente anotado, vínculo com outro cliente e observação: moram em clientes.campos (os dois anotados) e em vinculos
async function gravarListaCampos(c, chave, lista){
  const antes = c.campos, campos = {...(c.campos||{}), [chave]:lista};
  c.campos = campos;
  try{ await api(`/rest/v1/clientes?id=eq.${c.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({campos})}); }
  catch(e){ c.campos = antes; throw e; }
  repintarFicha();
}
async function mudarListaCampos(cliId, chave, i, novo, msg){   // novo nulo exclui
  const c = D.cliPorId.get(cliId), ls = ((c&&c.campos)||{})[chave]||[], era = ls[i]; if(!era) return false;
  const troca = ls.slice(); novo ? troca.splice(i, 1, novo) : troca.splice(i, 1);
  try{ await gravarListaCampos(c, chave, troca); }catch(e){ aviso("Não gravou: tente de novo"); return false; }
  avisoDesfazer(msg, async ()=>{ const at = (((c.campos||{})[chave])||[]).slice(), n = novo ? at.indexOf(novo) : -1;
    novo ? at.splice(n<0 ? i : n, 1, era) : at.splice(Math.min(i, at.length), 0, era);
    await gravarListaCampos(c, chave, at); if(era.importante_por){ await estrelaSincronizar(cliId); montarSidebar(); } });
  if(era.importante_por){ await estrelaSincronizar(cliId); montarSidebar(); }
  return true;
}
async function editarParente(cliId, i){
  const p = parentesDe(D.cliPorId.get(cliId)||{})[i]; if(!p) return;
  const v = await pedirPc("Editar parente ou amigo", edCampo("Nome","nome",p.nome,"required") + edCampo("Relação","relacao",p.relacao) + edCampo("Telefone","telefone",foneZap(p.telefone),'type="tel"'), "Gravar");
  if(v) await mudarListaCampos(cliId, "parentes", i, {...p, nome:v.nome, relacao:v.relacao||null, telefone:v.telefone||null}, "Parente alterado");
}
const tirarParente = (cliId, i) => mudarListaCampos(cliId, "parentes", i, null, "Parente excluído");
async function editarRegistroAvulso(cliId, i){
  const r = ((((D.cliPorId.get(cliId)||{}).campos)||{}).registros||[])[i]; if(!r) return;
  if(r.quem!==eu.id) return aviso("Só quem registrou edita");
  const v = await pedirPc("Editar a observação", `<label class="adr-campo"><span>Observação</span><textarea data-pcm="texto" rows="5" required>${esc(r.texto||"")}</textarea></label>`, "Gravar");
  if(v && v.texto!==r.texto) await mudarListaCampos(cliId, "registros", i, {...r, texto:v.texto, editado_em:new Date().toISOString()}, "Observação alterada");
}
async function apagarRegistroAvulso(cliId, i){
  const r = ((((D.cliPorId.get(cliId)||{}).campos)||{}).registros||[])[i]; if(!r) return;
  if(r.quem!==eu.id) return aviso("Só quem registrou apaga");
  await mudarListaCampos(cliId, "registros", i, null, "Observação excluída");
}
const vincDaFicha = id => ((D._ficha||{}).vincs||[]).find(v=>v.id===id);
async function editarVinculo(id){
  const v0 = vincDaFicha(id); if(!v0) return;
  const v = await pedirPc("Editar a relação", edCampo("Relação","relacao",v0.relacao,'placeholder="esposa, filho, indicou"'), "Gravar");
  if(v) await edGravar("vinculos", v0, {relacao:v.relacao||null}, "Relação alterada", repintarFicha);
}
async function removerVinculo(id){
  const v = vincDaFicha(id); if(!v) return;
  await edApagar("vinculos", v, "Vínculo excluído", ()=>{ D._ficha.vincs = D._ficha.vincs.filter(x=>x.id!==id); }, ()=>{ D._ficha.vincs.push(v); }, repintarFicha);
}

// ── lembrete da ficha
// a janela Aposentadorias futuras reabre depois do formulário, que ocupa o lugar dela (F1549)
const voltaApos = () => { const a = document.querySelector("#modal .apos-modal"), i = a && a.dataset.cli; return () => i && verAposFuturas(i); };
async function editarLembrete(id){
  const l = (D.lembretes||[]).find(x=>x.id===id); if(!l) return;
  const d = l.detalhes||{}, gps = l.tipo==="contribuicao", volta = voltaApos();
  const v = await pedirPc("Editar o lembrete", edCampo("Título","titulo",l.titulo,"required")
    + edEscolha("Repetição","int",[["","aviso único"],["1","todo mês"],["2","a cada 2 meses"],["3","a cada 3 meses"],["6","a cada 6 meses"],["12","uma vez por ano"]],l.intervalo_meses)
    + edEscolha("Responsável","resp",edQuem(l.responsavel_id,"sem responsável"),l.responsavel_id)
    + (gps ? edEscolha("Categoria da GPS","codigo",[["","sem categoria"],...GPS_CATEGORIAS],d.codigo) + edCampo("Valor em R$","valor",d.valor,'type="number" step="0.01" min="0"') + edCampo("Dia do vencimento","dia",d.dia||15,'type="number" min="1" max="28"') : ""), "Gravar");
  volta(); if(!v) return;
  await edGravar("lembretes", l, {titulo:v.titulo, intervalo_meses:v.int ? +v.int : null, responsavel_id:v.resp||null,
    ...(gps ? {detalhes:{...d, codigo:v.codigo||null, valor:v.valor||null, dia:v.dia||null}} : {})}, "Lembrete alterado", edRepinta);
}
async function desligarLembrete(id){
  const l = (D.lembretes||[]).find(x=>x.id===id); if(!l) return;
  await edGravar("lembretes", l, {ativo:false}, `Lembrete "${l.titulo}" desligado. O histórico de avisos fica guardado.`, edRepinta);
}

// ── aposentadoria provável e análise de direito
async function editarApos(id){
  const a = (D.apos||[]).find(x=>x.id===id), volta = voltaApos(); if(!a) return;
  const v = await pedirPc("Editar a aposentadoria", edCampo("Data do direito","data",a.data,'type="date" required') + edCampo("Espécie","especie",a.especie,"required"), "Gravar");
  volta(); if(v) await edGravar("aposentadorias", a, {data:v.data, especie:v.especie}, "Aposentadoria alterada", edRepinta);
}
async function apagarApos(id){
  const a = (D.apos||[]).find(x=>x.id===id); if(!a) return;
  await edApagar("aposentadorias", a, "Data da aposentadoria excluída", ()=>{ D.apos = D.apos.filter(x=>x!==a); }, ()=>{ D.apos.push(a); }, edRepinta);
}
async function editarAnalise(id){
  const a = (D.analises||[]).find(x=>x.id===id); if(!a) return;
  const v = await pedirPc("Editar a análise", edCampo("Data da análise","data",a.data_analise,'type="date" required') + `<label class="adr-campo"><span>Texto</span><textarea data-pcm="contexto" rows="6">${esc(a.contexto||"")}</textarea></label>`, "Gravar");
  if(v) await edGravar("analises_direito", a, {data_analise:v.data, contexto:v.contexto||null}, "Análise alterada", edRepinta);
}
async function apagarAnalise(id){
  const a = (D.analises||[]).find(x=>x.id===id); if(!a) return;
  const refaz = lista => { D.analises = lista; const as = lista.filter(x=>x.cliente_id===a.cliente_id); as.length ? D.analisesPorCliente.set(a.cliente_id, as) : D.analisesPorCliente.delete(a.cliente_id); };
  await edApagar("analises_direito", a, "Análise excluída. Os comentários já gravados nos casos ficam.", ()=>{ refaz(D.analises.filter(x=>x.id!==id)); _analisesGravadas.delete(id); }, ()=>refaz([a, ...D.analises]), edRepinta);
}

// ── lista de espera e Atendimento 2027
const repintaListas = async t => { await (t==="agenda_espera" ? carregarEspera(true) : carregar2027()); if(visao==="agendaq") pintarAgenda(); };
async function editarNaLista(tab, id){
  const esp = tab==="agenda_espera", e = ((esp ? agq.espera : agq.l2027)||[]).find(x=>x.id===id); if(!e) return;
  const tem = (l, x) => !(l||[]).length || l.includes(x);   // sem preferência gravada, todas vêm marcadas
  const pares = [["manha","manhã"],["tarde","tarde"]], marca = (nome, v, on, rot) => `<label class="aq-ck"><input type="checkbox" data-pcm="${nome}" value="${v}"${on?" checked":""}> ${rot}</label>`;
  const v = await pedirPc(`Editar ${e.nome}`, edCampo("Nome","nome",e.nome,"required") + edCampo("Telefone com DDD","tel",fmtTelBR(e.telefone||""),'inputmode="tel" oninput="mascararTel(this)"')
    + (esp ? `<div class="aq-semana">${PROFS_AGENDA.map(p=>marca("profs", p, tem(e.profs, p), esc(nomeProf(p)))).join("")}</div>
      <div class="aq-semana">${[1,2,3,4,5].map(n=>marca("dias", n, tem(e.dias, n), DIA_EXTENSO[n].replace("-feira",""))).join("")}</div>
      <div class="aq-semana">${pares.map(([p, r])=>marca("periodos", p, tem(e.periodos, p), r)).join("")}</div>` + edCampo("Até","ate",e.ate,'type="date"') : "")
    + edCampo("Observação","obs",e.obs), "Gravar");
  if(!v) return;
  const tel = v.tel.replace(/\D/g,""); if(tel.length<10 && (tel || e.telefone)) return aviso("Informe o telefone com o DDD.");
  if(esp && !nomeCompleto(v.nome)) return aviso("Informe o nome completo.");
  if(esp && !(v.profs && v.dias && v.periodos)) return aviso("Escolha ao menos um profissional, um dia e um período.");
  await edGravar(tab, e, {nome:v.nome, telefone:tel||null, obs:v.obs||null, ...(esp ? {profs:v.profs.split(","), dias:v.dias.split(",").map(Number), periodos:v.periodos.split(","), ate:v.ate||null} : {})}, `${v.nome}: dados alterados`, ()=>repintaListas(tab));
}
async function retirarEspera(id){
  const e = (agq.espera||[]).find(x=>x.id===id);
  if(e) await edGravar("agenda_espera", e, {estado:"retirado"}, `${e.nome} saiu da lista de espera`, ()=>repintaListas("agenda_espera"));
}
async function mudar2027(id, estado){
  const e = (agq.l2027||[]).find(x=>x.id===id);
  if(e) await edGravar("agenda_2027", e, {estado}, estado==="retirado" ? `${e.nome} saiu da lista Atendimento 2027` : `${e.nome}: ${EST2027[estado]}`, ()=>repintaListas("agenda_2027"));
}

// ── prospecto, etiqueta do WhatsApp, regras das Configurações e sugestões recebidas
async function excluirLead(id){
  const l = D.leads.find(x=>x.id===id); if(!l) return;
  await edApagar("leads", l, "Prospecto excluído", ()=>{ D.leads = D.leads.filter(x=>x!==l); }, ()=>{ D.leads.unshift(l); }, ()=>{ if(visao==="vendas") renderVendas(); });
}
async function editarEtiqueta(id){   // sem id cria
  const e = id ? zapAux.etiquetas.find(x=>x.id===id) : null;
  const v = await pedirPc(e ? "Editar a etiqueta" : "Nova etiqueta", edCampo("Texto","texto",e&&e.texto,'required maxlength="24"') + edCampo("Cor","cor",(e&&e.cor)||"#cfe3d6",'type="color"')
    + (e ? `<label class="adr-campo ins-ex"><input type="checkbox" data-pcm="excluir" value="1"> <span>Excluir a etiqueta de todas as conversas</span></label>` : ""), "Gravar");
  if(v){
    const pinta = ()=>{ pintarConversaGuardando(); pintarListaZap(); };
    if(e && v.excluir){
      const convs = [...zapAux.convEtq].filter(([, ls])=>ls.includes(id)).map(([c])=>c);
      try{ await api(`/rest/v1/zap_conversa_etiquetas?etiqueta_id=eq.${id}`,{method:"DELETE",headers:{Prefer:"return=minimal"}}); }catch(x){ return aviso("Não foi possível excluir: tente de novo"); }
      await edApagar("zap_etiquetas", e, "Etiqueta excluída", ()=>{ zapAux.etiquetas = zapAux.etiquetas.filter(x=>x!==e); convs.forEach(c=>zapAux.convEtq.set(c, zapAux.convEtq.get(c).filter(x=>x!==id))); },
        ()=>{ zapAux.etiquetas.push(e); convs.forEach(c=>zapAux.convEtq.set(c, [...(zapAux.convEtq.get(c)||[]), id]));
          if(convs.length) api(`/rest/v1/zap_conversa_etiquetas`,{method:"POST",headers:{Prefer:"return=minimal,resolution=ignore-duplicates"},body:JSON.stringify(convs.map(c=>({conversa_id:c, etiqueta_id:id})))}).catch(()=>{}); }, pinta);
    } else if(e){ let lista = true;   // a lista reabre antes do aviso, que assim mostra o Desfazer por cima dela
      if(await edGravar("zap_etiquetas", e, {texto:v.texto, cor:v.cor}, "Etiqueta alterada", ()=>{ pinta(); if(lista){ lista = false; editarEtiquetas(); } })) return; }
    else try{ const [n] = await api(`/rest/v1/zap_etiquetas`,{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify({texto:v.texto, cor:v.cor, ordem:zapAux.etiquetas.length})}); zapAux.etiquetas.push(n); }
      catch(x){ return aviso("Não gravou: tente de novo"); }
  }
  if(!(v && v.excluir)) editarEtiquetas();
}
const cfgApagarRegra = bt => { bt.closest(".cfg-regra").remove(); return mudouRegra(false, "Regra excluída"); };
const cfgApagarModelo = bt => { bt.closest(".cfg-modelo").remove(); return mudouModelo("Modelo excluído"); };
async function excluirSugestao(id){
  if(!await confirmar("Excluir esta sugestão recebida? Ela não volta.")) return;
  try{ await api(`/rest/v1/sugestoes_equipe?id=eq.${id}`,{method:"DELETE",headers:{Prefer:"return=minimal"}}); }catch(e){ return aviso("Não foi possível excluir: tente de novo"); }
  aviso("Sugestão excluída", false); carregarSugestoes();
}

// ── pedido de retificação do PPP registrado por engano
async function excluirPedidoPpp(id, casoId){
  const x = ((_pppEmp||{}).ped||[]).find(r=>r.id===id), k = D.casoPorId.get(casoId); if(!x) return;
  await edApagar("ppp_pedidos", x, "Pedido do PPP excluído. A anotação e as cobranças ficam no caso.", ()=>{ _pppEmp.ped = _pppEmp.ped.filter(r=>r!==x); }, ()=>{ _pppEmp.ped.push(x); }, ()=>{ if(k) repintaExt(k); });
}

// ── perícia: cancelar, compareceu, faltou e remarcar deixam o Desfazer, que devolve o evento, a etapa e a anotação criada
async function desfazerEvento(e, antes, k, etapa, criados, novoEv){
  await api(`/rest/v1/eventos?id=eq.${e.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(antes)}); Object.assign(e, antes);
  for(const a of criados) if(a){ await api(`/rest/v1/andamentos?id=eq.${a.id}`,{method:"DELETE",headers:{Prefer:"return=minimal"}});
    if(D.tarefasPorCaso && k.id) D.tarefasPorCaso.set(k.id, (D.tarefasPorCaso.get(k.id)||[]).filter(t=>t.andamento_id!==a.id)); }
  if(novoEv){ await api(`/rest/v1/eventos?id=eq.${novoEv.id}`,{method:"DELETE",headers:{Prefer:"return=minimal"}}); D.eventos = D.eventos.filter(x=>x!==novoEv); }
  if(etapa && k.etapa!==etapa.etapa){ await patchCaso(k.id, etapa); Object.assign(k, etapa); }
  repintarEventos();
}

// ── configurações e números: toda gravação automática oferece Desfazer (F1549) ──
async function cfgGrava(grava, novo, antes, msg, fica){   // fica: na falha, o texto escrito continua na tela
  const tela = () => { if(visao==="config") renderConfig(); };
  if(JSON.stringify(novo)===JSON.stringify(antes)) return false;
  try{ await grava(novo); }catch(e){ aviso("Não gravou: "+msgErro(e)); if(!fica) tela(); return false; }
  avisoDesfazer(msg, async ()=>{ await grava(antes); tela(); });
  return true;
}
const cfgPatch = (tab, filtro) => v => api(`/rest/v1/${tab}?${filtro}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(v)});
// o número que muda também a etapa do caso: um só Desfazer volta os dois
async function numComDesfazer(k, campos, faz, msg){
  await casoInteiro(k);
  const antes = Object.fromEntries(campos.map(c=>[c, k[c] ?? (["processos","crps_nups"].includes(c) ? [] : null)])), era = _desfazer;
  if(await faz()===false) return false;
  const etapa = _desfazer!==era ? _desfazer : null;
  avisoDesfazer(msg, async ()=>{ if(etapa) await etapa(); await patchCaso(k.id, antes); histCaso(k, antes); Object.assign(k, antes); montarSidebar(); if(clienteAberto) repintarFicha(); });
  return true;
}
const CAMPOS_PROC = ["processos","processo","classe_judicial","orgao_judicial","ajuizado_em","datajud"];
