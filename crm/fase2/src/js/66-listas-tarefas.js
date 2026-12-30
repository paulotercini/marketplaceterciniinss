// ═══ F1558 · AS LISTAS DO MODELO DE VÁRIAS TAREFAS POR CASO (etapa 3, aprovada pelo Paulo em 29.12.2026) ═══
// Respostas novas, Atribuído a mim por data, "+2" na linha do caso, a contagem do painel que abre a lista e o Concluir dos Lembretes
// dentro do Responder. Tudo desligado até o início das telas novas (telasNovas, F1574). O menu chama estas funções na primeira carga:
// por isso funções declaradas e estado em var
var _rsp = [], _rspN = 0, _ltAb = {}, _ltFeitas = null, _ltConta = "", _tmVer = null;
const LT_REG = /^(?:🗓|📅|⏰|↪|👤|📌)/u;   // registro automático não é resposta (a mesma regra do aviso por WhatsApp)

// ── Respostas novas: o que colega respondeu ou concluiu nas minhas tarefas e nas que passei, enquanto não abro ──
async function rspCarregar(){
  if(!telasNovas() || !eu || !D || !D.casoPorId) return;
  const de = [somaDias(hoje(), -60), somaDias(telasNovasDe(), -7)].sort().pop(), lote = async (tab, sel, campo, ids) => { let r = [];
    for(let i = 0; i<ids.length; i += 100) r = r.concat(await api(`/rest/v1/${tab}?select=${sel}&${campo}=in.(${ids.slice(i, i+100).join(",")})`) || []); return r; };
  const vez = ++_rspN;   // a carga mais antiga não desfaz a mais nova
  try{
    const rs = (await todas("andamentos", `select=id,caso_id,autor_id,texto,criado_em,responde_a,andamentos_lidos(colaborador_id)&responde_a=not.is.null&autor_id=neq.${eu.id}&origem=eq.app&excluir=not.is.true&criado_em=gte.${de}&order=criado_em.desc`) || [])
      .filter(a=>!(a.andamentos_lidos||[]).some(l=>l.colaborador_id===eu.id) && !_anVista.has(a.id) && !LT_REG.test(a.texto||"") && D.casoPorId.has(a.caso_id) && (D.colPorId.get(a.autor_id)||{}).papel!=="assistente_ia");
    const unicos = l => [...new Set(l.filter(Boolean))];
    const pais = new Map((rs.length ? await lote("andamentos", "id,autor_id,responde_a,texto", "id", unicos(rs.map(a=>a.responde_a))) : []).map(a=>[a.id, a]));
    const cadeia = a => unicos([a.responde_a, (pais.get(a.responde_a)||{}).responde_a]), ids = unicos(rs.flatMap(cadeia)), falta = ids.filter(id=>!pais.has(id));
    if(falta.length) (await lote("andamentos", "id,autor_id,responde_a,texto", "id", falta)).forEach(a=>pais.set(a.id, a));
    const ts = ids.length ? await lote("andamento_tarefas", "*", "andamento_id", ids) : [];
    if(vez!==_rspN) return;
    // a tarefa pode estar presa à própria resposta (a rodada nova da que se repete, o passo seguinte): vale a mais próxima
    const raizDe = a => { const c = cadeia(a); return c.find(id=>ts.some(t=>t.andamento_id===id)) || c[c.length-1]; };
    _rsp = rs.filter(a=>!_anVista.has(a.id)).map(a=>{ const raiz = raizDe(a), r = pais.get(raiz)||{}, t = ts.filter(x=>x.andamento_id===raiz), pai = pais.get(a.responde_a)||{};
      if(!t.some(x=>x.atribuido_por===eu.id || x.colaborador_id===eu.id) && r.autor_id!==eu.id && pai.autor_id!==eu.id) return null;
      const m = t.find(x=>x.papel!=="revisa") || t[0];
      return {id:a.id, casoId:a.caso_id, autor:a.autor_id, em:a.criado_em, texto:String(a.texto||""), raiz, tid:m ? m.id : "", nome:tmNome({r:{...(m||{}), andamentos:{texto:r.texto||""}}, fatal:!!m && m.natureza==="fatal"})};
    }).filter(Boolean);
    rspRepinta();
  }catch(e){ console.warn("[respostas novas]", e); }   // sem conexão, fica a lista que está na tela
}
// uma linha por tarefa, com a resposta mais recente
function rspLinhas(){ const m = new Map(); for(const r of (_rsp||[])) if(!m.has(r.raiz)) m.set(r.raiz, r); return [...m.values()]; }
function rspRepinta(){
  montarSidebar();
  const g = document.getElementById("rsp-grupo"); if(g) g.innerHTML = rspGrupo();
  const m = document.getElementById("lt-md"); if(m) m.innerHTML = ltMeuDia();
}
function rspSair(ids){ if(!(_rsp||[]).some(r=>ids.includes(r.id))) return; _rsp = _rsp.filter(r=>!ids.includes(r.id)); setTimeout(rspRepinta, 0); }
function rspGrupo(){
  const ls = rspLinhas(); if(!ls.length) return "";
  return `<section class="pl-grupo" data-tom="resp"><h3 class="secao">Respostas novas <span class="pl-n">${ls.length}</span></h3><div class="pzc-lista md-lista">${ls.map(r=>{
    const pz = RX_PZ_RESP.exec(r.texto), feita = /^[✔✓]/u.test(r.texto), quem = ((D.colPorId.get(r.autor)||{}).nome||"Colega").split(" ")[0], tx = r.texto.replace(RX_PZ_RESP, "").replace(/^[✔✓]\s*/u, "").replace(/^Tarefa concluída\.?$/, "").replace(/\s+/g, " ").trim();
    const d = anD(r.em), iso = dataSP(r.em);
    return ltLinha(`data-lt="resp" data-id="${r.id}"`, iso===hoje() ? horaSP(r.em) : anDm(d), r.casoId, `${r.nome} · ${quem} ${pz ? {"CUMPRIDO":"cumpriu o prazo", "NÃO CUMPRIDO":"não cumpriu o prazo"}[pz[2]] || "informou que o prazo não se aplica" : feita ? "concluiu" : "respondeu"}${tx ? `: ${tx}` : ""}`, r.autor); }).join("")}</div></section>`;
}
function ltLinha(at, quando, casoId, sub, quem){
  const k = D.casoPorId.get(casoId), c = k && D.cliPorId.get(k.cliente_id), nome = c ? c.nome : "Cliente";
  return `<div class="pzc-lin md-lin md-tf rsp-lin" role="button" tabindex="0" ${at}><span class="rsp-q">${esc(quando)}</span>
    <span class="pzc-o"><b class="pzc-t">${esc(nome)}</b><span class="pzc-sub" title="${esc(sub)}">${esc(sub)}</span></span><span class="pzc-quem">${avPz(quem)}</span></div>`;
}
function rspAbrir(id){
  const r = _rsp.find(x=>x.id===id); if(!r) return;
  const ids = _rsp.filter(x=>x.raiz===r.raiz).map(x=>x.id);
  ids.forEach(i=>_anVista.set(i, Date.now()));
  api(`/rest/v1/andamentos_lidos`, {method:"POST", headers:{Prefer:"return=minimal,resolution=ignore-duplicates"}, body:JSON.stringify(ids.map(i=>({andamento_id:i, colaborador_id:eu.id})))})
    .catch(()=>ids.forEach(i=>_anVista.delete(i)));
  rspSair(ids); ltVer(r.casoId, r.tid, r.raiz, r.id);
}

// ── o painel do cliente aberto na tarefa ─────────────────────────────────
function ltVer(casoId, tid, raiz, resp){
  const k = D.casoPorId.get(casoId); if(!k) return;
  if(clienteAberto) fecharFicha(false);
  fecharExt(); _ext = null; _tmVer = {tid, raiz, resp, ate:Date.now()+10000};
  _pcli = {el:document.createElement("div"), cliId:k.cliente_id, casos:casoId, sel:"", abriu:true, volta:document.activeElement};
  pcliMontar(); setTimeout(armarVoltar, 0);
}
// chamada a cada desenho das anotações, até a tarefa aparecer
function ltProcurar(){
  const v = _tmVer, p = v && document.getElementById("pcli"); if(!v) return;
  if(!p || Date.now()>v.ate){ _tmVer = null; return; }
  const acha = s => p.querySelector(s), q = x => CSS.escape(x||"-");
  const e = (v.tid && (acha(`.an-tq[data-t="${q(v.tid)}"]`) || acha(`details.an-hist[data-t="${q(v.tid)}"]`))) || [v.resp, v.raiz].map(i=>i && acha(`[data-id="${q(i)}"]`)).find(Boolean)
    || (v.tid && [...p.querySelectorAll(".an-tq[data-t],details.an-hist[data-t]")].find(x=>{ const t = tmDoCaso(x.dataset.caso, x.dataset.t); return t && (t.r.ids||[]).includes(v.tid); }));
  if(e){ _tmVer = null; const d = e.closest("details"); if(d) d.open = true; e.scrollIntoView({block:"center"}); e.classList.add("lt-foco"); setTimeout(()=>e.classList.remove("lt-foco"), 1600); return; }
  const l = p.querySelector(".anots"); if(!l) return;
  if(!v.mais){ v.mais = true; _anLim.set(l.dataset.an, 999); anPintar(l.dataset.an); }   // está em dia recolhido
  else if(!v.busca && _pcli){ v.busca = true; _pcli.qtd = (_pcli.qtd||15) + 50; pclCarregarUlt(p, _pcli.cliId); }   // é mais antiga que as carregadas
}

// ── Atribuído a mim ──────────────────────────────────────────────────────
function ltRotMinhas(){ return telasNovas() ? "👤 Atribuído a mim" : "👤 Atribuídas a mim"; }
function ltMinhas(){ const out = []; for(const k of ativos()) for(const t of (D.tarefasPorCaso.get(k.id)||[])) if(t.colaborador_id===eu.id && !t.concluida_em) out.push({k, t}); return out; }
// F1574 · com o To Do ainda em uso, a data do caso sem tarefa no CRM também é tarefa minha (em 11/01 a virada a converte). doCaso marca, em
// itensAgendaTodos, a única linha dessa data: a perícia, o aviso e a prorrogação do mesmo dia não contam
function ltDoTodo(){ return emTransicaoTodo() ? itensAgenda(eu.id).filter(i=>i.doCaso && (i.donos||[]).includes(eu.id)) : []; }
function ltNumMenu(){ const n = ltMinhas().length + ltDoTodo().length, r = rspLinhas().length;
  return (n ? `<span class="cont" title="${n} ${n===1 ? "tarefa aberta" : "tarefas abertas"}">${n}</span>` : "") + (r ? `<span class="rsp-n" title="${r} ${r===1 ? "resposta nova" : "respostas novas"}">${r}</span>` : ""); }
const ltItem = (k, t) => ({data:t.lembrar_em||"", k, cli:D.cliPorId.get(k.cliente_id), tc:t, andId:t.andamento_id, fatal:t.natureza==="fatal", quem:[D.colPorId.get(t.colaborador_id)].filter(Boolean)});
const ltChave = t => t.andamento_id || t.titulo ? [t.andamento_id, t.titulo, t.lembrar_em, t.natureza, t.papel].join("|") : t.id;   // a mesma tarefa de várias pessoas conta uma vez
const ltUma = (ts, chave = ltChave) => [...new Map(ts.map(t=>[chave(t), t])).values()];
const ltPorData = (a, b) => (a.data||"9").localeCompare(b.data||"9") || !!b.fatal - !!a.fatal || (a.cli.nome||"").localeCompare(b.cli.nome||"", "pt-BR");
function renderAtribuido(){
  tituloLista(ltRotMinhas()); _agIt.clear(); document.querySelector(".ordenar").style.display = "none";
  document.getElementById("sub-lista").textContent = `Todas as tarefas de ${eu.nome.split(" ")[0]}, por data.`;
  const hj = hoje(), d7 = somaDias(hj, 7), doTodo = ltDoTodo(), comTodo = new Set(doTodo.map(i=>i.k.id)), its = ltMinhas().map(({k, t})=>ltItem(k, t)).concat(doTodo).filter(i=>i.cli).sort(ltPorData);
  const grupo = (tit, g, tom) => g.length ? `<section class="pl-grupo" data-tom="${tom}"><h3 class="secao">${tit} <span class="pl-n">${g.length}</span></h3>${ulDia(g.map(linhaDia).join(""))}</section>` : "";
  const pass = ltUma(ativos().flatMap(k=>(D.tarefasPorCaso.get(k.id)||[]).filter(t=>t.atribuido_por===eu.id && t.colaborador_id!==eu.id && !t.concluida_em))).map(t=>ltItem(D.casoPorId.get(t.caso_id), t)).filter(i=>i.cli).sort(ltPorData);
  const sem = ativos().filter(k=>(D.atrDoCaso.get(k.id)||[]).includes(eu.id) && !comTodo.has(k.id) && !(D.tarefasPorCaso.get(k.id)||[]).some(t=>!t.concluida_em) && D.cliPorId.get(k.cliente_id))
    .map(k=>[D.cliPorId.get(k.cliente_id), [k]]).sort((a, b)=>(a[0].nome||"").localeCompare(b[0].nome||"", "pt-BR"));
  const dobra = (id, tit, n, corpo) => `<details class="mtf-f lt-f" data-lt="${id}"${_ltAb[id] ? " open" : ""}><summary>${tit}<em>${n}</em></summary>${_ltAb[id] ? corpo() : ""}</details>`;
  document.getElementById("conteudo-meio").innerHTML = `<div id="rsp-grupo">${rspGrupo()}</div>`
    + grupo("Vencidas", its.filter(i=>i.data && i.data<hj), "venc") + grupo("Hoje", its.filter(i=>i.data===hj), "hoje") + grupo("Próximos sete dias", its.filter(i=>i.data>hj && i.data<=d7), "")
    + grupo("Mais tarde", its.filter(i=>i.data>d7), "") + grupo("Sem data", its.filter(i=>!i.data), "") + (its.length ? "" : `<p class="meio-sub lt-vazio">Nenhuma tarefa aberta.</p>`)
    + dobra("pass", "Passadas a colegas", pass.length, ()=>(pass.length ? ulDia(pass.map(linhaDia).join("")) : `<p class="mtf-mais">Nenhuma tarefa aberta com colega.</p>`) + `<div id="lt-feitas">${ltFeitasHtml()}</div>`)
    + (sem.length ? dobra("sem", "Casos sob minha responsabilidade, sem tarefa aberta", sem.length, ()=>listaUnica(_ltAb.tudo ? sem : sem.slice(0, 100)) + (sem.length>100 && !_ltAb.tudo ? `<button type="button" class="btn-rap" data-lt="tudo">Ver todos (${sem.length})</button>` : "")) : "");
  document.querySelectorAll("details.lt-f").forEach(x=>x.ontoggle=()=>{ const id = x.dataset.lt; if(!!_ltAb[id]===x.open) return; _ltAb[id] = x.open; renderAtribuido(); document.querySelector(`details.lt-f[data-lt="${id}"] summary`)?.focus({preventScroll:true}); });
  if(_ltAb.pass) ltFeitasLer();
  ligarCartoes(); if(typeof ligarTarefas==="function") ligarTarefas();
  buscarTextosAgenda(its.concat(pass).map(i=>i.andId));
}
// as que os colegas concluíram nos últimos 15 dias, buscadas quando "Passadas a colegas" se abre
async function ltFeitasLer(){
  if(_ltFeitas && Date.now()-_ltFeitas.em<60000) return;
  _ltFeitas = {em:Date.now(), ls:(_ltFeitas||{}).ls||[]};
  const r = await api(`/rest/v1/andamento_tarefas?select=*,andamentos(texto)&atribuido_por=eq.${eu.id}&colaborador_id=neq.${eu.id}&concluida_em=gte.${somaDias(hoje(), -15)}&order=concluida_em.desc&limit=100`).catch(()=>null);
  if(!r){ _ltFeitas = null; return; }
  _ltFeitas.ls = ltUma(r.filter(t=>D.casoPorId.has(t.caso_id)), t=>`${ltChave(t)}|${dataSP(t.concluida_em)}`);
  const e = document.getElementById("lt-feitas"); if(e) e.innerHTML = ltFeitasHtml();
}
function ltFeitasHtml(){ const ls = (_ltFeitas||{}).ls||[];
  return ls.length ? `<h4 class="lt-h">Concluídas nos últimos 15 dias</h4><div class="pzc-lista md-lista">${ls.map(t=>ltLinha(`data-lt="feita" data-id="${t.id}"`, anDm(dataSP(t.concluida_em)), t.caso_id, tmNome({r:t, fatal:t.natureza==="fatal"}), t.colaborador_id)).join("")}</div>` : ""; }

// ── "+2" na linha do caso ────────────────────────────────────────────────
// av: o prazo do caso que a linha já escreve (exigência, recurso, casos.prazo); a mesma data não se repete
function ltMais(it, k, av){
  const eh = t => it.tc && ltChave(t)===ltChave(it.tc), o = ltUma((D.tarefasPorCaso.get(k.id)||[]).filter(t=>!t.concluida_em && !eh(t))).sort((a, b)=>(a.lembrar_em||"9").localeCompare(b.lembrar_em||"9"));
  const fats = o.filter(t=>t.natureza==="fatal" && t.papel!=="revisa"), com = o.filter(t=>!fats.includes(t)), fat = fats.filter(t=>![it, av].some(x=>x && x.fatal && x.data===t.lembrar_em));
  if(fat.length) it.extra = [`Prazo fatal ${anDm(fat[0].lembrar_em)}`, it.extra].filter(Boolean).join(" · ");
  if(com.length){ it.mais = com.length; it.maisTx = `Mais ${com.length===1 ? "1 tarefa aberta" : `${com.length} tarefas abertas`} neste caso:\n${com.map(t=>`${tmNome({r:t})}${t.lembrar_em ? `, ${anDm(t.lembrar_em)}` : ""}`).join("\n")}`; }
}
function ltMaisHtml(it){ return it.mais ? `<span class="md-n" title="${esc(it.maisTx)}">+${it.mais}</span> ` : ""; }

// ── Meu Dia: o que ficou fora da lista de hoje ───────────────────────────
function ltMeuDia(){
  if(!telasNovas()) return "";
  const nv = itensAgenda(filtroDia).filter(i=>i.data && i.data<hoje()).length, nr = rspLinhas().length;
  const lk = (js, n, r1, r2) => n ? ` <a href="#" class="ag-link" onclick="event.preventDefault();${js}">${n} ${n===1 ? r1 : r2}</a>` : "";
  return lk("filtroPlanColab=filtroDia;irPara('planejado')", nv, "vencida no Planejado", "vencidas no Planejado") + lk("irPara('minhas')", nr, "resposta nova em Atribuído a mim", "respostas novas em Atribuído a mim");
}

// ── a contagem do painel abre a lista das tarefas do caso ────────────────
function ltContaPoe(p){
  const c = p.querySelector("button.an-cnt"), l = p.querySelector(".an-tfs"); if(!c || !l) return;
  const ks = (_pcli.casos||"").split(",").map(id=>D.casoPorId.get(id)).filter(Boolean), ts = ks.flatMap(anTarefas), ab = ts.filter(t=>!t.feita && !t.sem);
  const on = _ltConta===_pcli.casos && !!ab.length; c.setAttribute("aria-expanded", on); l.hidden = !on; if(!on) return;
  ab.sort((a, b)=>(tmFt(b) - tmFt(a)) || (a.prazo||"9").localeCompare(b.prazo||"9"));
  const nf = ts.filter(t=>t.feita).length;
  l.innerHTML = ab.map(t=>`<button type="button" class="lt-tf ${anCor(t.prazo, t.fatal)}" data-lt="tf" data-id="${esc(t.id)}"><b>${t.fatal && tmFt(t) ? "Prazo fatal: " : ""}${esc(tmNomeOp(t))}</b><span>${esc(tmPes(t.para) || "ninguém")} · ${esc(t.prazo ? anDm(t.prazo) : "sem data")}</span></button>`).join("")
    + (nf ? `<button type="button" class="an-lk" data-lt="conc">Ver concluídas (${nf})</button>` : "");
}

// ── Lembretes: primeiro Responder, e o Concluir dentro dele (decisão 9 de 29.12.2026) ──
async function lbResponder(i){ const x = _pzCli[i]; if(x && !await lbTarefa(x)){ abrirPainelPrazo(i, "cli"); lbCampo(); } }
async function lbAbrir(x, fecha){ if(!await lbTarefa(x, fecha)) lbCampo(); }
// a linha que é tarefa do CRM abre o mesmo cartão das anotações, já na resposta
async function lbTarefa(x, fecha){
  const t = x.tc || (x.andId && (D.tarefasPorCaso.get(x.casoId)||[]).find(t=>t.andamento_id===x.andId && !t.concluida_em)), k = t && D.casoPorId.get(x.casoId); if(!k) return false;
  if(!_TQ.has(k.id)) await tqCarregar(k);
  const r = (_TQ.get(k.id)?.abertas||[]).find(y=>y.id===t.id || (y.ids||[]).includes(t.id)); if(!r || r.soTodo) return false;
  if(fecha) fecha();
  _tmAb = r.id; tqAbrir(k.id, r.id); setTimeout(()=>document.querySelector("#pcli .tm-form textarea")?.focus(), 0); return true;
}
function lbCampo(){
  const ta = document.getElementById("pp-com"), c = document.getElementById("lb-conc"); if(c) c.hidden = false;
  if(ta) setTimeout(()=>{ ta.scrollIntoView({block:"center"}); ta.focus(); }, 60);   // depois do foco que o painel dá ao título
}
// o texto escrito é gravado antes de concluir; sem gravar, nada se conclui
async function lbConcluir(b, casoId, andId, fecha, conclui){
  const ta = document.getElementById("pp-com"), txt = (ta && ta.value||"").trim(), k = D.casoPorId.get(casoId); b.disabled = true;
  if(txt && k) try{ await notaNoCaso(k, txt, andId||null); ta.value = ""; }catch(e){ b.disabled = false; return aviso("Não gravou: tente de novo"); }
  fecha(); conclui();
}

document.addEventListener("click", e=>{
  const b = e.target.closest && e.target.closest("[data-lt]"); if(!b || b.matches("details")) return;
  const a = b.dataset.lt, id = b.dataset.id;
  if(a==="resp") return rspAbrir(id);
  if(a==="feita"){ const t = ((_ltFeitas||{}).ls||[]).find(x=>x.id===id); if(t) ltVer(t.caso_id, t.id, t.andamento_id); return; }
  if(a==="tudo"){ _ltAb.tudo = true; return renderAtribuido(); }
  const p = b.closest("#pcli"); if(!p || !_pcli) return;
  if(a==="conta"){ _ltConta = _ltConta===_pcli.casos ? "" : _pcli.casos; return ltContaPoe(p); }
  if(a==="conc"){ const h = p.querySelectorAll(".pa-lista details.an-hist"); if(h.length) h[0].scrollIntoView({block:"center"}); else { const l = p.querySelector(".pa-lista .anots"); if(l){ _anLim.set(l.dataset.an, 999); anPintar(l.dataset.an); p.querySelector(".pa-lista details.an-hist")?.scrollIntoView({block:"center"}); } } return; }
  if(a==="tf"){ _tmVer = {tid:id, ate:Date.now()+3000}; ltProcurar(); }
});
document.addEventListener("keydown", e=>{ if((e.key==="Enter" || e.key===" ") && e.target.matches && e.target.matches('.rsp-lin[role="button"]')){ e.preventDefault(); e.target.click(); } });
