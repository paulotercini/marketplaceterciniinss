// ════════════════════════════════════════════════════════════════════════
// F1557 · VÁRIAS TAREFAS POR CASO (modelo aprovado pelo Paulo em 29.12.2026; telas em https://claude.ai/artifact/HCZvapbcuqyJkejwgWUiA5)
// Cada tarefa tem nome, Atribuído a e Concluir em. A data ou a pessoa escolhida no Anotar pergunta se a tarefa é nova ou uma das abertas.
// Liga no fim da transição do To Do (config_app.todo_transicao_ate) ou antes, pela chave config_app.anotar_novo = 1 (F1564): com o To Do
// ainda em uso, o quadro, o cartão e as várias tarefas já valem; as listas e os textos do fim do To Do seguem a outra chave.
// ════════════════════════════════════════════════════════════════════════
const modeloTf = () => { if(!emTransicaoTodo()) return true; try{ return String(cfgApp("anotar_novo")||"").replace(/"/g, "").trim()==="1"; }catch(e){ return false; } };
const TM_LIMPO = () => ({modo:"nota", quem:[], data:"", fatal:false, alvo:"", inc:false, nome:undefined, edNome:false, conf:false, falta:"", cal:false, rep:"", apos:false, rev:""});

// ── leitura do texto: o nome da tarefa e a data, apenas como sugestão ───
const TM_VERBOS = "peticionar|solicitar|pedir|requerer|protocolar|manifestar|impugnar|recorrer|ligar|telefonar|contatar|cobrar|agendar|reagendar|remarcar|marcar|elaborar|preparar|redigir|enviar|encaminhar|juntar|anexar|verificar|conferir|checar|analisar|retornar|aguardar|acompanhar|calcular|cumprir|responder|avisar|informar|orientar|atualizar|revisar|digitalizar|buscar|obter|providenciar|gerar|assinar|consultar|confirmar|emitir|distribuir|ajuizar|fazer|levar|entregar|imprimir|separar|cadastrar|corrigir|retificar|cancelar|comparecer|entrar em contato|dar entrada|abrir|receber|pagar|falar|ver|mandar|chamar|perguntar|lembrar|combinar|especificar|apresentar|habilitar|expedir|averbar|complementar|recolher|estudar";
const TM_DIAS = "segunda|terça|quarta|quinta|sexta";
const TM_PONTO = "\u0001";   // o ponto de abreviatura (Dr., art.) não encerra a frase
function tmProvidencia(texto){
  const nomes = pessoasQueFazem().map(c=>c.nome.split(" ")[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") || "-";
  const re = new RegExp(`^(?:(?:por favor|favor|preciso|precisamos|precisa|vamos|falta|é necessário|é preciso|temos que|devemos)[,:]?\\s+)?((?:${TM_VERBOS})(?![\\p{L}]).*)$`, "iu");
  const chama = new RegExp(`^(?:\\([A-Z]{1,2}\\):?\\s*)?(?:@[\\p{L}]+[,:]?\\s+)*(?:(?:dr|dra)${TM_PONTO}?\\s*)?(?:(?:${nomes})\\s*[,:]\\s*)?`, "iu");
  const quando = new RegExp(`\\s*,?\\s*(?<!\\p{L})(?:(?:até|em|para|no dia|dia)\\s+(?:o dia\\s+)?(?:\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?|(?:${TM_DIAS})(?:-feira|(?=\\s*$)))|(?:(?:até|para)\\s+)?(?:depois de amanhã|amanhã|hoje)(?:\\s+(?:de manhã|à tarde|cedo))?)(?!\\p{L})`, "giu");
  const frases = String(texto||"").replace(/(?<!\p{L})(srs?|sras?|drs?|dras?|arts?|n|nº|proc|inc)\./giu, `$1${TM_PONTO}`).split(/[.;!?](?=\s|$)|\n+/).map(f=>f.trim().replace(chama, ""));
  for(const f of frases) for(const o of [f, ...f.split(/,\s+/).slice(1), ...f.split(/\s+e\s+/).slice(1)]){
    const m = o.trim().replace(/^[-,:\s]+/, "").match(re); if(!m) continue;
    let s = m[1].replace(quando, "").replace(/\s+/g, " ").trim(); const curto = s.replace(/\s+(?:ao|à|para o|para a|com o|com a) cliente$/iu, "");
    if(curto.split(" ").length>2) s = curto;
    if(s.length>60) s = s.slice(0, 60).replace(/\s+\S*$/, "").replace(/(?:\s+(?:de|do|da|dos|das|a|o|as|os|e|em|com|para|no|na|ao|que))+$/i, "");
    s = s.replaceAll(TM_PONTO, ".").replace(/[,:]$/, ""); if(s) return s[0].toUpperCase()+s.slice(1);
  }
  return "";
}
// dd/mm[/aa]: sem o ano, este ou o próximo, até 180 dias; "hoje" e data passada não sugerem nada
function tmData(txt){
  const h = hoje(), ano = +h.slice(0, 4);
  for(const m of String(txt||"").matchAll(/(?<![\d\/.])(\d{1,2})\/(\d{2})(?:\/(\d{4}|\d{2}))?(?![\d\/])/g)){
    const f = a => { const s = `${a}-${m[2]}-${m[1].padStart(2, "0")}`, x = new Date(s+"T12:00:00Z"); return !isNaN(x) && x.toISOString().slice(0, 10)===s ? s : null; };
    const s = m[3] ? f(m[3].length===2 ? "20"+m[3] : m[3]) : [f(ano), f(ano+1)].find(d=>d && d>=h && anFalta(d)<=180);
    if(s && s>=h) return s;
  }
  return /depois de amanhã(?!\p{L})/iu.test(txt) ? somaDias(h, 2) : /(?<!\p{L})amanhã(?!\p{L})/iu.test(txt) ? somaDias(h, 1) : "";
}

// ── regras ──────────────────────────────────────────────────────────────
const tmAdv = id => { const c = D.colPorId.get(id)||{}; return c.cargo==="advogado" || c.papel==="admin"; };
const tmRecepcao = quem => soAnotacao() && quem.some(id=>id!==eu.id && tmAdv(id));   // da recepção para advogado, sempre para hoje (Paulo, 29.12.2026)
const tmComuns = k => anTarefas(k).filter(t=>!t.feita && !t.fatal && !t.sem && (!t.todo || emTransicaoTodo()));
const tmTexto = t => anSemPz((t.r.andamentos||{}).texto || (t.r.andamento_id && textoDoAndamento(t.r.andamento_id)) || t.r.desc || "").replace(/\s+/g, " ").trim();
const tmNomeOp = t => (t.r.papel==="revisa" ? "Revisão: " : "") + tmNome(t);   // a revisão tem o mesmo nome da tarefa: a opção distingue as duas
const tmNome = t => t.todo && emTransicaoTodo() ? "Tarefa do Microsoft To Do" : t.r.oque || t.r.titulo || tmProvidencia(tmTexto(t)) || (x=>x.length>60 ? x.slice(0, 60).replace(/\s+\S*$/, "")+"…" : x)(tmTexto(t)) || (t.fatal ? "Prazo fatal" : "Tarefa");
const tmPes = q => q.map(anNome).join(", ").replace(/, ([^,]+)$/, " e $1"), tmMai = s => s ? s[0].toUpperCase()+s.slice(1) : s;
const tmAte = d => d===hoje() ? "até hoje" : `até ${anDm(d)}`;
const tmSem = d => new Date(d+"T12:00:00").toLocaleDateString("pt-BR", {weekday:"long"});
const tmFt = t => t.fatal && t.r.papel!=="revisa";   // o prazo fatal em si; a revisão dele é tarefa de quem confere e não muda o prazo do caso
const tmMesmos = (a, b) => [...a].sort().join()===[...b].sort().join();
function tmTroca(t, pa){ const quem = pa.quem.length ? pa.quem.slice() : t.para.slice(), trava = pa.quem.length>0 && !t.fatal && tmRecepcao(quem); return {quem, trava, data:trava ? hoje() : pa.data || t.prazo}; }
function tmMudanca(t, quem, data){ const p = [];
  if(data!==t.prazo) p.push(t.prazo ? `de ${anDm(t.prazo)} para ${anDm(data)}` : `para ${anDm(data)}`);
  if(!tmMesmos(quem, t.para)) p.push(t.para.length ? `passa de ${tmPes(t.para)} para ${tmPes(quem)}` : `passa para ${tmPes(quem)}`);
  return p.join(", e "); }
function tmResultado(k, pa, txt){
  if(!pclPaTf(pa)) return {tipo:"nota"};
  const ab = tmComuns(k), fatal = !!pa.fatal && !soAnotacao(), alvo = !fatal && pa.alvo && pa.alvo!=="nova" ? ab.find(t=>t.id===pa.alvo) : null;
  if(alvo) return {tipo:"muda", t:alvo, ...tmTroca(alvo, pa)};
  if(!fatal && pa.alvo!=="nova" && ab.length) return {tipo:"pergunta"};
  const quem = pa.quem.length ? pa.quem.slice() : [eu.id], trava = !fatal && tmRecepcao(quem);
  return {tipo:"nova", quem, trava, fatal, data:trava ? hoje() : pa.data || (fatal ? "" : pclPaDataPadrao()), nome:(pa.nome ?? tmProvidencia(txt)).trim()};
}
// o que continua como está: "As outras 2 tarefas e o prazo fatal não mudam."
function tmNaoMudam(k, menos, fatal, fora = []){
  const ts = anTarefas(k).filter(t=>!t.feita && (!t.todo || emTransicaoTodo()) && !t.sem && t.id!==menos && !fora.includes(t.id) && (!t.andId || t.andId!==menos)), f = ts.filter(tmFt).length, n = ts.length-f; if(!ts.length) return "";
  const x = [n && (n===1 ? "a outra tarefa" : `as outras ${n} tarefas`), f && (f===1 ? `o ${fatal ? "outro " : ""}prazo fatal` : `os ${fatal ? "outros " : ""}${f} prazos fatais`)].filter(Boolean).join(" e ");
  return ` ${tmMai(x)} não ${ts.length===1 ? "muda" : "mudam"}.`;
}

// quem revisa a tarefa e passa a executá-la deixa de revisar: há uma linha por pessoa em cada anotação
const tmRevs = (k, t, quem) => !t.andId || t.r.papel==="revisa" ? [] : anTarefas(k).filter(x=>!x.feita && x.id!==t.id && x.andId===t.andId && x.r.papel==="revisa" && x.para.some(id=>quem.includes(id) && !t.para.includes(id)));
const tmRevTx = (k, t, quem) => { const q = tmRevs(k, t, quem).flatMap(x=>x.para).filter(id=>quem.includes(id)); return !q.length ? "" : q.length===1 && q[0]===eu.id ? " A sua revisão deixa de existir." : ` A revisão de ${tmPes(q)} deixa de existir.`; };
const tmResta = (k, t, quem) => tmRevTx(k, t, quem) + tmNaoMudam(k, t.id, tmFt(t), tmRevs(k, t, quem).map(x=>x.id));
const tmJunta = (a, b) => { const x = String(b||"").trim(); return !x || String(a).includes(x) ? a : `${a}\n${b}`; };   // o que não gravou e o que se escreveu depois: nada se perde
const tmRasc = (k, txt) => guardarRascunho(k.id, tmJunta(txt, lerRascunho(k.id)));

// ── F1564 · o To Do ainda em uso: ele guarda uma data por caso, a mais próxima ──
const tmTodo = t => t.todo && !t.sem && !t.r.soTodo && emTransicaoTodo();   // a data do To Do com o cartão novo
// a data do To Do vira tarefa do CRM (no banco, com quem cuida do caso), para continuar valendo ao lado das outras
async function tmVira(k, data){
  const ls = await api(`/rest/v1/rpc/todo_vira_tarefa`, {method:"POST", body:JSON.stringify({p_caso:k.id, p_data:data})}) || [], ids = new Set(ls.map(x=>x.id));
  D.tarefasPorCaso.set(k.id, (D.tarefasPorCaso.get(k.id)||[]).filter(x=>!ids.has(x.id))); ls.forEach(tarefaNaMemoria);
}
// volta = a data da tarefa que está sendo reaberta: é ela mesma, sem criar outra. guarda = antes de outra tarefa: a data que já foi concluída como tarefa não volta, salvo se o caso está nela de novo
async function tmDoTodo(k, guarda, volta){
  const [c] = await api(`/rest/v1/casos?id=eq.${k.id}&select=prazo,todo_prazo,ronda`) || [];   // a ponte pode ter mudado a data com a tela aberta
  const mudou = c && ["prazo", "todo_prazo"].some(x=>(c[x]||null)!==(k[x]||null)); if(c) Object.assign(k, c); if(mudou || !_TQ.has(k.id)) await tqCarregar(k);
  const ts = anTarefas(k), t = ts.find(x=>x.todo && !x.feita && x.prazo); if(!t) return null;
  if(guarda && (volta===t.prazo || (k.prazo!==t.prazo && ts.some(x=>x.feita && x.r.caminho==="virada_todo" && x.r.todo_lembrar===t.prazo)))) return null;
  await tmVira(k, t.prazo); await tqCarregar(k);
  const n = anTarefas(k).find(x=>!x.feita && !x.todo && !x.fatal && x.prazo===t.prazo) || null; if(n) tmIdTroca(t.id, n.id);
  return n;
}
// antes de criar tarefa ou de mudar a data de outra: sem isto, a data do To Do daria lugar à nova e se perderia
const _tmTd = new Set();
async function tmGuardaTodo(k, volta){
  if(!emTransicaoTodo() || !k.todo_task_id) return true;
  if(_tmTd.has(k.id)) return false; _tmTd.add(k.id);   // o segundo clique espera o primeiro
  try{ await tmDoTodo(k, true, volta); return true; }catch(e){ aviso("Não gravou: tente de novo"); return false; }finally{ _tmTd.delete(k.id); }
}
// a data que o To Do deve mostrar depois que uma tarefa sai: a aberta mais próxima, de hoje em diante; sem ela, a vencida que continua aberta
async function tmProxima(k){
  const ds = (await api(`/rest/v1/andamento_tarefas?caso_id=eq.${k.id}&concluida_em=is.null&titulo=is.null&lembrar_em=not.is.null&select=lembrar_em`) || []).map(x=>x.lembrar_em).sort();
  return ds.find(d=>d>=hoje()) || ds.pop() || null;
}
const tmDespacho = (k, p) => ({prazo:p, ronda:{...(k.ronda||{}), despacho:{em:new Date().toISOString(), por:eu.id, prazo:p, ...(p ? {todo:null} : {concluido:true})}}});
// a data do caso acompanha a tarefa que mudou de data ou foi concluída; velhas nulo = o caso está sem data; fatal = o prazo que acaba de sair dele. Devolve o Desfazer
async function tmSegueTodo(k, velhas, fatal){
  if(!modeloTf() || !emTransicaoTodo() || !k.todo_task_id) return null;
  const [c] = await api(`/rest/v1/casos?id=eq.${k.id}&select=prazo,todo_prazo,ronda`) || []; if(!c) return null;   // a ponte pode ter mudado a data com a tela aberta
  Object.assign(k, c);
  if(velhas ? !k.prazo || !velhas.includes(k.prazo) || !prazoEhRetorno(k) : !!k.prazo) return null;
  if(fatal && k.todo_prazo && k.todo_prazo>=hoje() && k.todo_prazo!==fatal   // ao lado do prazo fatal, o To Do tinha a própria data; a que já foi tarefa (concluída ou com outra data) não volta
    && !(await api(`/rest/v1/andamento_tarefas?caso_id=eq.${k.id}&titulo=is.null&or=(lembrar_em.eq.${k.todo_prazo},todo_lembrar.eq.${k.todo_prazo})&select=id&limit=1`) || []).length) await tmVira(k, k.todo_prazo);
  const p = await tmProxima(k); if(p===k.prazo || (!p && !velhas)) return null;
  const antes = {prazo:k.prazo||null, ronda:k.ronda||{}}, eraT = k.todo_prazo, vai = tmDespacho(k, p);
  await patchCaso(k.id, vai); Object.assign(k, vai, {todo_prazo:p});
  await tqCarregar(k);
  return async () => { await patchCaso(k.id, antes); Object.assign(k, antes, {todo_prazo:eraT}); };
}

// ── gravação: uma mudança, um Desfazer; quem entra antes de quem sai ────
async function tmMudar(k, t, {quem, data, txt, imp}){
  if(t.todo && tmMudanca(t, quem, data)){   // F1564 · a do To Do muda como tarefa do CRM; sem pessoa escolhida, fica com quem cuida do caso
    const mesma = tmMesmos(quem, t.para), eraDia = data===t.prazo; let cai = false; try{ t = await tmDoTodo(k); }catch(e){ cai = true; }
    if(cai || !t){ if(!cai) anRepintar(k); aviso(cai ? "Não gravou: tente de novo" : "Esta tarefa já foi concluída ou alterada por outra pessoa"); return false; } if(eraDia) data = t.prazo; if(mesma || !quem.length) quem = t.para.slice();
  }else if(!t.todo && data!==t.prazo && !await tmGuardaTodo(k)) return false;
  const r = t.r, eraQuem = r.quem ? r.quem.slice() : [], eraData = r.lembrar_em, nome = tmNome(t), mud = tmMudanca(t, quem, data), resta = tmResta(k, t, quem), desf = [], avs = [], tem = !!(r.ids||[]).length;   // sem linha de tarefa (o prazo fatal apenas anotado), a resposta não cria nem retira ninguém
  const entra = tem ? quem.filter(id=>!eraQuem.includes(id)) : [], sai = tem ? eraQuem.filter(id=>!quem.includes(id)) : [], cli = (D.cliPorId.get(k.cliente_id)||{}).nome || "cliente", meu = (eu.nome||"").split(" ")[0];
  const tira = id => D.tarefasPorCaso.set(k.id, (D.tarefasPorCaso.get(k.id)||[]).filter(x=>x.id!==id));
  // do último passo ao primeiro: se um falhar, os anteriores esperam por ele (retirar a pessoa nova sem devolver a antiga apagaria a tarefa); a anotação não depende de nenhum
  const volta = async () => { let parou = false; for(let i = desf.length-1; i>=0; i--){ if(parou && !desf[i].solta) continue; try{ await desf[i](); desf.splice(i, 1); }catch(e){ parou = true; } } return !desf.length; };
  const pinta = async () => { const q = _pcli && _pcli.tq, c = q && q.it.tc; if(c && c!==r && r.andamento_id && c.andamento_id===r.andamento_id && c.natureza===r.natureza && (c.papel||"executa")===(r.papel||"executa")) q.it.tc = q.r = r;   // o painel segue a mesma tarefa, com as linhas de agora
    try{ await tqCarregar(k); anRepintar(k); }catch(e){} };
  const patch = (id, c) => api(`/rest/v1/andamento_tarefas?id=eq.${id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify(c)});
  const idVai = id => { if(r.id!==id){ tmIdTroca(r.id, id); r.id = id; } };
  let linhas = [], jas = [];
  try{
    if(tem){   // outra pessoa pode ter concluído ou retirado a tarefa com esta tela aberta
      linhas = await api(`/rest/v1/andamento_tarefas?id=in.(${r.ids.join(",")})&concluida_em=is.null&select=*`) || [];
      if(linhas.length<r.ids.length || linhas.some(x=>x.lembrar_em!==eraData)){ await pinta(); aviso("Esta tarefa já foi concluída ou alterada por outra pessoa"); return false; }
    }
    // uma linha por pessoa e anotação: quem revisa (ou já concluiu) passa a esta tarefa na mesma linha; quem tem outra aberta não a perde
    if(entra.length && r.andamento_id) jas = await api(`/rest/v1/andamento_tarefas?andamento_id=eq.${r.andamento_id}&colaborador_id=in.(${entra.join(",")})&select=*`) || [];
    const presa = jas.find(j=>!j.concluida_em && (j.papel!=="revisa" || r.papel==="revisa")); if(presa){ aviso(`${tmMai(tmPes([presa.colaborador_id]))} já tem esta tarefa em aberto: escolha outra pessoa`); return false; }
    if(txt){ const d = await notaNoCaso(k, txt, t.andId || undefined, imp), tira = ()=>d(true); tira.solta = true; desf.push(tira); }
    if(data!==eraData){ const m = moverData({tc:r}, data); try{ await m.p; }catch(e){ m.undo().catch(()=>{}); throw e; } desf.push(m.undo); if(tmFt(t)) desf.push(await tmPrazoDoCaso(k, t, eraData, data));
      else { const s = await tmSegueTodo(k, [eraData, r.todo_lembrar]); if(s) desf.push(s); } }
    const x = linhas[0]||r, copia = {lembrar_em:data, natureza:x.natureza, papel:x.papel || "executa", ...(x.repetir ? {repetir:x.repetir} : {}), ...(x.titulo ? {titulo:x.titulo} : {}), ...(x.oque ? {oque:x.oque} : {}),
      ...(x.lembrar_hora ? {lembrar_hora:x.lembrar_hora} : {}), ...((x.etapas||[]).length ? {etapas:x.etapas} : {}), importante:!!r.importante};
    for(const id of entra){
      const ja = jas.find(j=>j.colaborador_id===id);
      if(ja){
        const novo = {...copia, atribuido_por:eu.id, concluida_em:null}, era = Object.fromEntries(Object.keys(novo).map(c=>[c, ja[c] ?? null]));
        await patch(ja.id, novo); tira(ja.id); tarefaNaMemoria({...ja, ...novo}); r.ids.push(ja.id); r.quem.push(id);
        desf.push(async () => { await patch(ja.id, era); const i = r.ids.indexOf(ja.id); if(i>=0){ r.ids.splice(i, 1); r.quem.splice(i, 1); } tira(ja.id); tarefaNaMemoria(ja); });
        continue;
      }
      const tf = await criarTarefa({andamento_id:r.andamento_id, caso_id:r.caso_id, colaborador_id:id, atribuido_por:eu.id, ...copia});
      tarefaNaMemoria(tf); r.ids.push(tf.id); r.quem.push(id);
      desf.push(async () => { await api(`/rest/v1/andamento_tarefas?id=eq.${tf.id}`, {method:"DELETE"}); const i = r.ids.indexOf(tf.id); if(i>=0){ r.ids.splice(i, 1); r.quem.splice(i, 1); } tira(tf.id); });
    }
    for(const id of sai){
      const i = r.quem.indexOf(id), rid = r.ids[i], eraId = r.id, linha = (await api(`/rest/v1/andamento_tarefas?id=eq.${rid}&select=*`))[0]; if(!linha) continue;
      await api(`/rest/v1/andamento_tarefas?id=eq.${rid}`, {method:"DELETE"}); r.ids.splice(i, 1); r.quem.splice(i, 1); if(r.id===rid) idVai(r.ids[0]); tira(rid);
      desf.push(async () => { await api(`/rest/v1/andamento_tarefas`, {method:"POST", headers:{Prefer:"return=minimal"}, body:JSON.stringify(linha)}); tarefaNaMemoria(linha); r.ids.splice(i, 0, rid); r.quem.splice(i, 0, id); idVai(eraId); });
    }
  }catch(e){ const ok = await volta(); await pinta(); aviso(ok ? "Não gravou: tente de novo" : "Gravou apenas em parte: confira a tarefa"); return false; }
  if(txt) avs.push(tqAvisarResposta(k, r, txt)); else if(data!==eraData) avs.push(tqAvisarAutor(k, r, `🗓 ${meu} mudou a tarefa de ${cli} de ${fmtBarra(eraData)} para ${fmtBarra(data)}: ${nome}`));
  for(const id of entra) if(id!==eu.id) avs.push(tqAvisarAutor(k, {atribuido_por:id, andamento_id:r.andamento_id}, `👤 ${meu} atribuiu a você uma tarefa de ${cli} para ${fmtBarra(data)}: ${nome}`));
  await pinta();
  const desfaz = async () => { const ok = await volta(); if(ok) avs.forEach(tqApagarAviso); await pinta(); if(!ok) avisoDesfazer("Não foi possível desfazer tudo", desfaz, 30000); };
  avisoDesfazer(mud ? `${nome}: ${mud}.${resta}` : `Resposta anotada em ${nome}. A tarefa continua aberta.`, desfaz, 30000);
  return true;
}
// a tarefa que troca de linha (muda a pessoa) leva junto a resposta que estava sendo escrita
function tmIdTroca(de, para){
  if(_tmR.has(de)){ if(!_tmR.has(para)) _tmR.set(para, _tmR.get(de)); _tmR.delete(de); }
  if(_tmAb===de) _tmAb = para; if(_tmFoco && _tmFoco.id===de) _tmFoco.id = para;
}
// com dois prazos fatais, o caso guarda o mais próximo
const tmFatalMin = (k, data, menos) => anTarefas(k).filter(x=>!x.feita && tmFt(x) && x.prazo && x.id!==menos).map(x=>x.prazo).concat(data||[]).sort()[0] || "";
// a data do prazo fatal também está no carimbo da anotação e no caso: os três mudam juntos
async function tmPrazoDoCaso(k, t, era, data){
  const [a] = t.andId ? await api(`/rest/v1/andamentos?id=eq.${t.andId}&select=id,texto`) || [] : [], tx = a && a.texto, novo = tx && tx.replace(`[PRAZO ${fmt(era)}]`, `[PRAZO ${fmt(data)}]`), eraK = k.prazo, vaiK = tmFatalMin(k, data, t.id), mudaK = eraK!==vaiK && !!eraK && (eraK===era || eraK===tmFatalMin(k, "", t.id));
  const texto = async x => { await api(`/rest/v1/andamentos?id=eq.${a.id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({texto:x})}); for(const b of [...(D._andsFicha||[]), _anRows.get(a.id)].filter(Boolean)) if(b.id===a.id) b.texto = x; };
  const caso = async p => { await patchCaso(k.id, {prazo:p}); k.prazo = p; };
  if(novo && novo!==tx) await texto(novo);
  if(mudaK) try{ await caso(vaiK); }catch(e){ if(novo && novo!==tx) await texto(tx); throw e; }
  return async () => { if(novo && novo!==tx) await texto(tx); if(mudaK) await caso(eraK || null); };
}

// ── o Anotar: opções abaixo do campo ────────────────────────────────────
const tmDias = () => { const d = proxSegunda(), l = pclTfDias(); return l.some(x=>x[1]===d) ? l : [...l, [`Segunda, ${fmtBarra(d).slice(0, 5)}`, d]]; };   // F1573 · os atalhos do protótipo aprovado (29.12.2026)
const tmBt = (pc, r, on, mais, cls) => `<button type="button" class="esp-it${on ? " on" : ""}${cls||""}" data-pc="${pc}" aria-pressed="${!!on}"${mais||""}>${r}</button>`;
const tmPessoas = (a, quem, at) => `<div class="pcl-seg" role="group" aria-label="Atribuído a">${pessoasQueFazem().map(c=>{ const on = quem.includes(c.id), n = esc(c.nome.split(" ")[0]);
  return `<button type="button" ${at}="${a}" data-id="${c.id}" title="${n}" aria-label="${n}" aria-pressed="${on}" style="--av:${c.cor}"${on ? ` class="on"` : ""}>${esc(c.inicial||c.nome[0])}</button>`; }).join("")}</div>`;
const tmTrava = pa => { const d = pa.data && pa.data!==hoje() ? `, e não para ${anDm(pa.data)}` : ""; return ` Da recepção para advogado, a tarefa vai para hoje${d}.`; };
function tmDin(k, pa, txt){   // muda com o texto: a data sugerida e o nome da tarefa
  const r = tmResultado(k, pa, txt), d = !pa.data && !r.trava && tmData(txt), h = [];
  if(d) h.push(`<div class="pa-lin pcl-dias">${tmBt("pa-sug", `Usar a data do texto: ${esc(anDm(d))}`, false, ` data-data="${d}"`)}</div>`);
  if(r.tipo==="nova" && (pa.falta==="nome" || pa.edNome || (!r.nome && txt.split(/\s+/).length>1)))
    h.push(`<label class="pa-lin tm-nomel"><span class="pcl-rot">O que fazer:</span><input type="text" class="tm-nome" maxlength="60" placeholder="Exemplo: Ligar para o cliente" value="${esc(pa.nome ?? r.nome)}"></label>`);
  else if(r.tipo==="nova" && r.nome) h.push(`<div class="pa-lin"><button type="button" class="pa-lk" data-pc="pa-ed">Alterar o nome da tarefa</button></div>`);
  return h.join("");
}
function tmMiolo(k, pa, txt){
  const ab = tmComuns(k), outra = !!pa.data && !tmDias().some(([,d])=>d===pa.data), perg = pclPaTf(pa) && !pa.fatal && ab.length;
  const op = (v, r, s) => `<button type="button" class="tm-alvo${pa.alvo===v ? " on" : ""}" data-pc="pa-alvo" data-v="${esc(v)}" aria-pressed="${pa.alvo===v}"><b>${esc(r)}</b>${s ? `<span>${esc(s)}</span>` : ""}</button>`;
  return `<div class="pa-lin"><span class="pcl-rot">Atribuído a:</span>${tmPessoas("pa-quem", pa.quem, "data-pc")}${pa.quem.length ? `<span class="pcl-dias">${tmBt("pa-inc", "Incluir outra", pa.inc)}</span>` : ""}</div>
    <div class="pa-lin pcl-dias" role="group" aria-label="Concluir em"><span class="pcl-rot">Concluir em:</span>${tmDias().map(([r, d])=>tmBt("pa-dia", r, d===pa.data, ` data-data="${d}" title="${fmtBarra(d)}"`)).join("")}${tmBt("pa-cal", outra ? esc(anDm(pa.data)) : "Outra", outra, ` aria-expanded="${!!pa.cal}"`)}${soAnotacao() ? "" : tmBt("pa-fatal", "Prazo fatal", pa.fatal, ` title="Marca a data escolhida como prazo fatal (apenas no CRM)"`, " pa-fatal")}</div>
    ${pa.cal ? `<div class="tm-cal">${miniCal(hoje(), pa.data)}</div>` : ""}
    ${perg ? `<div class="tm-perg" role="group" aria-label="É uma tarefa nova ou é sobre uma destas?"><span class="pcl-rot">É uma tarefa nova ou é sobre uma destas?</span>${op("nova", "Tarefa nova")}${ab.map(t=>op(t.id, tmNomeOp(t), `${tmMai(tmPes(t.para) || "ninguém")}, ${t.prazo ? tmAte(t.prazo) : "sem data"}`)).join("")}</div>` : ""}
    <div class="tm-din">${tmDin(k, pa, txt)}</div>`;
}
// a frase diz, antes do clique, o que o Anotar vai gravar
function tmFrase(k, pa, txt){
  const r = tmResultado(k, pa, txt);
  if(r.tipo==="nota") return txt ? "Apenas anotação." : "";
  if(!txt && pa.falta==="texto") return "Escreva a anotação.";
  if(r.tipo==="pergunta") return "Escolha: tarefa nova ou uma das abertas.";
  if(r.tipo==="muda") return `Muda esta mesma tarefa. ${tmNome(r.t)}: ${tmMudanca(r.t, r.quem, r.data) || "a data e a pessoa continuam as mesmas"}.${tmRevTx(k, r.t, r.quem)} Nenhuma tarefa nova é criada.${r.trava ? tmTrava(pa) : ""}`;
  if(r.fatal && !r.data) return "Escolha a data do prazo fatal.";
  const quem = tmMai(tmPes(r.quem));
  if(!r.nome) return pa.falta==="nome" ? "Escreva o que fazer, para dar nome à tarefa." : `Escreva o que fazer. ${quem}, ${tmAte(r.data)}.`;
  if(pa.conf) return `Criar este prazo fatal? ${r.nome}, ${tmAte(r.data)}, ${tmSem(r.data)}. ${quem}. Clique em Confirmar.`;
  return `${r.fatal ? "Prazo fatal" : "Nova tarefa"}: ${r.nome}. ${quem}, ${tmAte(r.data)}.${r.trava ? tmTrava(pa) : ""}${tmExtraTx(pa, r)}${tmNaoMudam(k, undefined, r.fatal)}`;
}
function tmOp(pa, mais){
  const k = D.casoPorId.get(pa.casoId); pa.conf = false; pa.falta = "";   // quadro redesenhado: a confirmação recomeça
  return `<div class="pa-tf-op tm-op">${k ? tmMiolo(k, pa, "") : ""}</div>
    <div class="pcl-fim pa-fim"><span class="pa-res"${mais ? ` id="esc-frase"` : ""} aria-live="polite">${k ? esc(tmFrase(k, pa, "")) : ""}</span><span class="pcl-dias pa-modo">${mais||""}</span><button type="button" class="ajuda-bt" title="Como anotar" aria-label="Ajuda: como anotar" onclick="ajuda('caso:escrever',event)">?</button></div>`;
}
const tmSec = p => p.matches(".pa-sec") ? p : p.querySelector(".pa-sec");
const tmTa = s => s.querySelector(".an-esc textarea");
function tmFrasePoe(s, k, pa, txt){
  const f = s.querySelector(".pa-res"); if(f){ f.textContent = tmFrase(k, pa, txt); f.classList.toggle("tm-falta", !!(pa.falta || pa.conf)); }
  const b = s.querySelector(".an-esc [data-pc=anotar], .an-esc .esc-reg"); if(b) b.firstChild.textContent = pa.conf ? "Confirmar" : "Anotar";
}
function tmPintar(p){
  const s = tmSec(p), pa = pclPaDe(p), op = s && s.querySelector(".tm-op"), k = op && pa && D.casoPorId.get(pa.casoId); if(!k) return;
  const ta = tmTa(s), txt = ta ? ta.value.trim() : "", tf = pclPaTf(pa), ae = document.activeElement, dentro = op.contains(ae) && ae, ch = x => [x.className.replace(/ ?\bon\b/, ""), x.dataset.pc, x.dataset.id, x.dataset.data, x.dataset.v].join("|");
  const era = dentro && ch(dentro), sel = dentro && dentro.matches(".tm-nome") ? [dentro.selectionStart, dentro.selectionEnd] : null;
  pa.modo = tf ? "tf" : "nota"; s.classList.toggle("modo-tf", tf);
  op.innerHTML = tmMiolo(k, pa, txt);
  ligarMiniCal(op.querySelector(".mcal"), d=>{ pa.data = d; pa.cal = false; pa.conf = false; pa.falta = ""; tmPintar(p); });
  if(era){ const x = [...op.querySelectorAll("button,input")].find(x=>ch(x)===era), f = x || ta; if(f) f.focus({preventScroll:true}); if(x && sel) x.setSelectionRange(...sel); }
  tmFrasePoe(s, k, pa, txt);
  if(p.matches(".esc-v12")){ tmExtraPoe(pa); folgaComposer(); }
}
function tmAcao(p, b, a, pa){
  const tira = id => pa.quem.filter(x=>x!==id), id = b.dataset.id;
  if(a==="pa-quem"){ pa.quem = pa.quem.includes(id) ? tira(id) : pa.inc ? [...pa.quem, id] : [id]; pa.inc = false; }
  else if(a==="pa-inc") pa.inc = !pa.inc;
  else if(a==="pa-dia"){ pa.data = pa.data===b.dataset.data ? "" : b.dataset.data; pa.cal = false; }
  else if(a==="pa-sug"){ pa.data = b.dataset.data; pa.cal = false; }
  else if(a==="pa-cal") pa.cal = !pa.cal;
  else if(a==="pa-fatal") pa.fatal = !pa.fatal;
  else if(a==="pa-alvo") pa.alvo = pa.alvo===b.dataset.v ? "" : b.dataset.v;
  else if(a==="pa-ed") pa.edNome = true;
  else return;
  pa.conf = false; pa.falta = ""; if(!pclPaTf(pa)) pa.alvo = "";
  tmPintar(p);
  const k = D.casoPorId.get(pa.casoId); if(a==="pa-ed"){ const i = p.querySelector(".tm-nome"); if(i){ i.focus(); i.select(); } }
  if(k && !_TQ.has(k.id)) tqCarregar(k).then(()=>{ if(p.isConnected) tmPintar(p); }).catch(()=>{});   // as tarefas do caso vêm do banco para a pergunta
}
const tmSemLista = k => !_TQ.has(k.id) || _TQ.get(k.id).falhou;   // a leitura das tarefas falhou: sem ela, a pergunta não apareceria e nasceria uma tarefa repetida
// o Anotar com pessoa, data ou prazo fatal: devolve a tarefa nova a criar; null quando falta algo ou quando a mudança já foi gravada aqui
async function tmAntes(p, k, ta, txt, pa){
  if(tmSemLista(k)) await tqCarregar(k); if(tmSemLista(k)){ aviso("Sem conexão com o banco: tente de novo"); return null; }
  const r = tmResultado(k, pa, txt), falta = f => { pa.falta = f; tmPintar(p); return null; };
  if(r.tipo==="pergunta"){ falta("alvo"); const b = p.querySelector(".tm-alvo"); if(b){ b.focus({preventScroll:true}); b.closest(".tm-perg").scrollIntoView({block:"nearest"}); } return null; }
  if(r.tipo==="muda"){
    const ex = p.matches(".esc-v12") && tmExtra(); if(ex && (ex.repetir || ex.revisor)){ aviso("Repetir e Revisa valem para a tarefa nova"); return null; }
    if(_tdGravando) return null; _tdGravando = true;
    // o texto sai do campo apenas depois de gravado; o redesenho da gravação encontra o campo já vazio
    const imp = anImp(ta), era = {...pa}; _ultAnot.clear(); ta.value = ""; anImpPoe(ta, false); Object.assign(pa, TM_LIMPO());
    const noCaso = p.matches(".esc-v12"); if(noCaso) limparRascunho(k.id);
    let ok = false; try{ ok = await tmMudar(k, r.t, {quem:r.quem, data:r.data, txt, imp}); }finally{ _tdGravando = false; }
    // a gravação redesenha a ficha: vale o campo que está na tela, se ainda for o deste caso (outro cliente pode ter sido aberto)
    const q = p.isConnected ? p : noCaso && document.querySelector(".esc-v12") || p, paQ = q.isConnected && pclPaDe(q), s = paQ && paQ.casoId===k.id ? tmSec(q) : null, t2 = s && tmTa(s);
    if(ok){ if(s){ if(noCaso) desarmarResposta(); tmPintar(q); } return null; }
    if(!t2){ if(txt){ tmRasc(k, txt); aviso(`Não gravou. O texto ficou guardado no campo Anotar do caso de ${(D.cliPorId.get(k.cliente_id)||{}).nome || "cliente"}`); } return null; }
    Object.assign(paQ, era, {alvo:tmComuns(k).some(x=>x.id===era.alvo) ? era.alvo : ""});
    t2.value = tmJunta(txt, t2.value); if(noCaso) guardarRascunho(k.id, t2.value); anImpPoe(t2, imp); s.classList.add("escrevendo"); if(noCaso) s.classList.add("esc-aberto"); tmPintar(q);
    return null;
  }
  if(r.fatal && !r.data) return falta("data");
  if(!r.nome){ falta("nome"); const i = p.querySelector(".tm-nome"); if(i) i.focus(); return null; }
  if(r.fatal && !pa.conf){ pa.conf = true; tmPintar(p); return null; }
  if(!await tmGuardaTodo(k)) return null;
  return {quem:r.quem, data:r.data, nome:r.nome};
}
// o Mais do caso: repetir e quem revisa, para a tarefa que o Anotar vai criar
const tmExtra = () => { const pa = _escPa.pa || {}; return {revisor:pa.rev || "", repetir:regraRepetir(pa.rep || "", !!pa.apos) || null}; };
const tmExtraTx = (pa, r) => { const rot = !r.fatal && rotRepetir(regraRepetir(pa.rep, pa.apos)); return (rot ? ` Repete ${rot}.` : "") + (pa.rev && !r.quem.includes(pa.rev) ? ` ${tmMai(tmPes([pa.rev]))} revisa.` : ""); };
// o quadro redesenhado devolve aos campos do Mais o que já estava escolhido
function tmExtraPoe(pa){ const p = (id, v) => { const e = document.getElementById(id); if(e && e.value!==v) e.value = v; }, c = document.getElementById("tf-rep-apos"); p("tf-rep", pa.rep || ""); p("tf-rev", pa.rev || ""); if(c) c.checked = !!pa.apos; }
document.addEventListener("change", e=>{
  const campo = {"tf-rep":"rep", "tf-rev":"rev", "tf-rep-apos":"apos"}[e.target.id], cx = campo && modeloTf() && e.target.closest(".esc-v12"); if(!cx || !_escPa.pa) return;
  _escPa.pa[campo] = campo==="apos" ? e.target.checked : e.target.value; _escPa.pa.conf = false; tmPintar(cx);
});
document.addEventListener("input", e=>{
  const s = e.target.closest && e.target.closest(".pa-sec"); if(!s || !s.querySelector(".tm-op")) return;
  const pa = pclPaDe(s.closest("#pcli") || s), k = pa && D.casoPorId.get(pa.casoId), ta = tmTa(s); if(!k || !ta) return;
  const nome = e.target.matches(".tm-nome"); if(!nome && e.target!==ta) return;
  if(nome) pa.nome = e.target.value;
  pa.conf = false; pa.falta = pa.falta==="nome" && !nome ? "nome" : "";
  if(!nome) s.querySelector(".tm-din").innerHTML = tmDin(k, pa, ta.value.trim());   // o campo do texto não se redesenha: o acento e o Ctrl+Z seguem intactos
  tmFrasePoe(s, k, pa, ta.value.trim());
});
document.addEventListener("keydown", e=>{   // Enter no nome grava, como no texto
  if(e.key!=="Enter" || e.isComposing || !e.target.matches || !e.target.matches(".pa-sec .tm-nome")) return;
  e.preventDefault(); const b = e.target.closest(".pa-sec").querySelector(".an-esc .btn-mini"); if(!e.repeat && b && !b.disabled) b.click();
});

// ── o cartão da tarefa: nome, conversa, Atribuído a e Concluir em, Responder ──
const _tmR = new Map();   // id da tarefa -> o que está no formulário; o rascunho segue guardado ao cancelar, no Esc e ao abrir outra
let _tmAb = "", _tmFoco = null;   // um formulário aberto por vez
let _tmDt = "";   // F1588 · a tarefa com o calendário aberto pelo clique na data: escolher o dia grava, sem resposta (Paulo, 30.12.2026)
const tmR = id => { if(!_tmR.has(id)) _tmR.set(id, {txt:"", quem:[], data:"", inc:false, cal:false, conf:"", cumpr:"", falta:""}); return _tmR.get(id); };
const tmPode = t => { const k = D.casoPorId.get(t.casoId), g = anPode() && !!k && !t.r.soTodo, linha = !!(t.r.ids||[]).length, so = soAnotacao(); return {
  muda: g && (linha || tmTodo(t)) && (!t.fatal || !so),   // o prazo fatal, apenas o advogado altera e conclui
  conclui: g && (t.fatal ? !so : t.para.includes(eu.id) || (!so && !t.r.repetir)) }; };
function tmEstado(t){
  const n = t.prazo ? anFalta(t.prazo) : null;
  return (t.fatal ? "Prazo fatal" : n===null ? "Tarefa sem data" : n<-1 ? `Venceu há ${-n} dias` : n===-1 ? "Venceu ontem" : n===0 ? "Vence hoje" : n===1 ? "Vence amanhã" : "Tarefa aberta")
    + (t.r.papel==="revisa" ? " · Revisão" : "") + (t.todo ? " · To Do" : "") + ((D.colPorId.get(t.r.atribuido_por)||{}).papel==="assistente_ia" ? " (automática)" : "");
}
function tmLido(t){ const r = tmR(t.id), tr = tmTroca(t, r), mud = tmMudanca(t, tr.quem, tr.data); return {r, ...tr, mud}; }
// F1588 · o caso tem outra tarefa aberta que vence antes desta: quem veio pela data dela está no cartão errado
const tmAntesDela = (k, t) => anTarefas(k).filter(x=>!x.feita && !x.sem && x.id!==t.id && x.prazo && x.prazo<t.prazo && tmPode(x).muda).sort((a, b)=>a.prazo.localeCompare(b.prazo))[0];
const tmOutraTx = x => `A tarefa ${x.prazo===hoje() ? "de hoje" : `de ${anDm(x.prazo)}`} é outra: ${tmNome(x)}.`;
function tmDataHtml(k, t){
  const x = tmAntesDela(k, t);
  return `<div class="tm-fop tm-dt">${x ? `<div class="tm-fr">${esc(tmOutraTx(x))} <button type="button" class="an-lk" data-a="tm-data" data-outra="${esc(x.id)}">Mudar a data dela</button></div>` : ""}
    <div class="pa-lin pcl-dias" role="group" aria-label="Nova data">${tmDias().map(([r, d])=>`<button type="button" class="esp-it${d===t.prazo ? " on" : ""}" data-a="tm-dia-ja" data-d="${d}" aria-pressed="${d===t.prazo}" title="${fmtBarra(d)}">${r}</button>`).join("")}</div>
    <div class="tm-cal">${miniCal(hoje(), t.prazo)}</div></div>`;
}
async function tmGravaData(k, t, d){
  if(_anGravando) return; _tmDt = "";
  if(d===t.prazo){ anRefazer(k); const x = tmAntesDela(k, t); return aviso(`Esta tarefa já está para ${anDm(d)}.${x ? " "+tmOutraTx(x) : ""}`); }
  if(tmFt(t)){ Object.assign(tmR(t.id), {data:d, quem:[], conf:"mudar", falta:""}); _tmAb = t.id; return anRefazer(k); }   // o prazo fatal continua com a confirmação
  _anGravando = true; let ok = false;
  try{ ok = await tmMudar(k, t, {quem:t.para.slice(), data:d}); }finally{ _anGravando = false; }
  if(!ok) anRefazer(k);
}
function tmFraseR(k, t){
  const {r, mud, trava} = tmLido(t), p = tmPode(t);
  if(r.falta && r.data && r.data===t.prazo){ const x = tmAntesDela(k, t); return `Esta tarefa já está para ${anDm(r.data)}.${x ? " "+tmOutraTx(x) : ""}`; }
  if(r.falta) return p.muda ? "Escreva a resposta ou mude a pessoa ou a data." : "Escreva a resposta.";
  if(r.conf==="concluir") return "O prazo fatal foi cumprido? Confira a data do cumprimento e clique em Concluir de novo.";
  if(mud) return (t.fatal && !tmFt(t) ? `Altera a revisão: ${mud}. O prazo fatal não muda.` : t.fatal ? `${r.conf ? "Confirmar a alteração do" : "Altera o"} prazo fatal: ${mud}.${r.conf ? " Clique em Confirmar." : ""}` : `A tarefa muda: ${mud}.${trava ? tmTrava(r) : ""}`) + (t.fatal && !tmFt(t) ? "" : tmResta(k, t, tmLido(t).quem));
  return p.conclui ? `Enviar mantém ${tmFt(t) ? "o prazo aberto" : "a tarefa aberta"}, com a mesma pessoa e a mesma data. Concluir encerra ${tmFt(t) ? "o prazo" : t.fatal ? "a revisão" : "a tarefa"}.` : `Enviar grava a resposta. ${tmFt(t) ? "O prazo continua aberto" : "A tarefa continua aberta"}.`;
}
function tmForm(k, t){
  const {r, mud} = tmLido(t), p = tmPode(t), outra = !!r.data && !tmDias().some(([,d])=>d===r.data);
  const bt = (a, x, on, mais) => `<button type="button" class="esp-it${on ? " on" : ""}" data-a="${a}" aria-pressed="${!!on}"${mais||""}>${x}</button>`;
  return `<div class="tm-ops">${p.muda ? `<div class="pa-lin"><span class="pcl-rot">Atribuído a:</span>${tmPessoas("tm-quem", r.quem, "data-a")}${r.quem.length ? `<span class="pcl-dias">${bt("tm-inc", "Incluir outra", r.inc)}</span>` : ""}</div>
    <div class="pa-lin pcl-dias" role="group" aria-label="Concluir em"><span class="pcl-rot">Concluir em:</span>${tmDias().map(([x, d])=>bt("tm-dia", x, d===r.data, ` data-d="${d}" title="${fmtBarra(d)}"`)).join("")}${bt("tm-cal", outra ? esc(anDm(r.data)) : "Outra", outra, ` aria-expanded="${!!r.cal}"`)}</div>
    ${r.cal ? `<div class="tm-cal">${miniCal(hoje(), r.data || t.prazo)}</div>` : ""}` : ""}
    ${r.conf==="concluir" ? `<label class="pa-lin"><span class="pcl-rot">Cumprido em:</span><input type="date" class="tm-cumpr" max="${hoje()}" value="${r.cumpr || hoje()}"></label>` : ""}</div>
    <div class="tm-fr${r.falta || r.conf ? " tm-falta" : ""}" aria-live="polite">${esc(tmFraseR(k, t))}</div>
    <div class="tm-pe">${p.conclui && !mud ? `<button type="button" class="btn-mini" data-a="tm-concluir">Concluir</button>` : ""}<span class="tm-esp"></span><button type="button" class="btn-mini" data-a="tm-cancelar">Cancelar</button><button type="button" class="btn-mini forte" data-a="tm-enviar">${r.conf==="mudar" ? "Confirmar" : "Enviar"}</button></div>`;
}
// a conversa, da fala mais nova à mais antiga; o texto que criou a tarefa vem por último
function tmConversa(fs, t, n){
  const cr = fs.slice(1).map(f=>({f})).concat(t.resps.slice().sort((a, b)=>String(a.em).localeCompare(String(b.em))).flatMap(m=>anFalasDe(m).map((f, i)=>({f, n:i ? null : m})))).reverse();
  let dia = ""; const rd = (em, some) => { const d = anD(em); if(!d || d===dia) return ""; dia = d; return `<div class="an-rd"${some}>${esc(anDia(d))}</div>`; };
  const h = cr.map(({f, n:m}, i)=>{ const some = i>=AN_RESPS ? " hidden" : "";
    return `${rd(f.em, some)}<div class="an-r"${m ? ` ${anAt(m)}` : ""}${some}><div class="an-fx">${anFala(f)}</div>${m ? anEst(m) : ""}${m && anMeu(m) && anPode() ? anMenu(m) : ""}</div>`; }).join("");
  const resto = cr.length - AN_RESPS;
  return `<div class="an-conv">${h}${resto>0 ? anBt("resps", `Ver ${resto} ${resto===1 ? "resposta anterior" : "respostas anteriores"}`, "an-lk") : ""}${fs[0] ? `${cr.length ? rd(fs[0].em, "") : ""}${anFala(fs[0], "an-t")}` : ""}</div>`;
}
function tmCartao(t, n, o, comTexto){
  const k = D.casoPorId.get(t.casoId), g = anPode() && !!k, por = t.r.atribuido_por, fatalSolta = t.id.startsWith("fatal-"), p = tmPode(t), aberto = g && _tmAb===t.id;
  const fs = t.texto ? [{autor:por || n.autor, em:t.r.criado_em || n.em, texto:anSemPz(t.texto)}] : comTexto ? anFalas(n.autor, n.em, anSemPz(n.texto)) : [];
  const ea = comTexto && !n.row.fixa, imp = !!t.r.importante || (ea && anMarcada(n)), nome = tmNome(t), so1 = s => String(s||"").replace(/[\s.]+/g, " ").trim().toLowerCase();
  const it = (a, r) => `<button type="button" class="tl-mais-it" role="menuitem" data-a="${a}">${r}</button>`;
  const its = (fatalSolta || t.todo ? [] : [it("tq-abrir", "Abrir"), p.muda ? it("tm-renomear", "Renomear") : ""]).concat(ea ? anItens(n, true) : []).filter(Boolean);
  const avs = t.para.slice(0, 3).map(id=>anAv(id, "an-avm", por ? `, solicitada por ${anNome(por)}` : "")).join("") + (t.para.length>3 ? ` +${t.para.length-3}` : "") || "ninguém";
  const dt = g && p.muda && !aberto && _tmDt===t.id;
  const toca = (x, rot, cls, a) => p.muda && !aberto ? `<button type="button" class="an-lk ${cls}" data-a="${a||"tm-resp"}" title="${rot}" aria-label="${rot}"${a ? ` aria-expanded="${dt}"` : ""}>${x}</button>` : `<span class="${cls}">${x}</span>`;
  const r = aberto ? tmR(t.id) : null, rasc = !aberto && (_tmR.get(t.id)||{}).txt;
  return `<div class="an-tq tm-tq ${anCor(t.prazo, t.fatal)}" data-t="${esc(t.id)}" data-caso="${esc(t.casoId)}" data-id="${esc(n.row.fixa ? "" : n.id)}">
    <div class="an-tqr"><span>${esc(tmEstado(t))}</span>${ea ? anEst(n, imp) : anEstBt(imp, g && !fatalSolta && !t.todo ? `data-a="tq-imp"` : "")}${its.length ? anPontos(its, "tarefa") : ""}</div>
    ${fs[0] && !t.resps.length && fs.length===1 && so1(fs[0].texto)===so1(nome) ? "" : `<div class="tm-nm">${esc(nome)}</div>`}
    ${tmConversa(fs, t, n)}
    <div class="an-m">Atribuído a: ${toca(avs, "Mudar a pessoa", "tm-avs")}<span aria-hidden="true">·</span>${toca(esc(anPrazo(t)), "Mudar a data", "an-pz", "tm-data")}</div>
    ${dt ? tmDataHtml(k, t) : ""}
    ${aberto ? `<div class="tm-form"><div class="an-esc tm-esc"><textarea rows="1" placeholder="Responder…" aria-label="Responder: ${esc(nome)}">${esc(r.txt)}</textarea>${AN_MIC}</div><div class="tm-fop">${tmForm(k, t)}</div></div>`
      : g ? `<div class="an-ac">${anBt("tm-resp", "Responder", "btn-mini forte")}${rasc ? `<span class="tm-rasc">Resposta não enviada: ${esc(rasc.slice(0, 40))}${rasc.length>40 ? "…" : ""}</span>` : ""}</div>` : ""}
  </div>`;
}
const tmPodeReabrir = t => anPode() && !!t.r.concluida_em && !t.todo && !!(t.r.ids||[]).length && (t.fatal ? !soAnotacao() : !soAnotacao() || t.para.includes(eu.id));
// só as opções, a frase e o pé se redesenham; o campo do texto fica como está
function tmFopPintar(tq, k, t){
  const f = tq.querySelector(".tm-fop"), ae = document.activeElement, ch = x => [x.dataset.a, x.dataset.id, x.dataset.d, x.className.replace(/ ?\bon\b/, "")].join("|"), era = f && f.contains(ae) ? ch(ae) : ""; if(!f) return;
  // a frase fica no lugar e troca apenas o texto: assim o leitor de tela a anuncia
  const n = document.createElement("div"); n.innerHTML = tmForm(k, t); const a = f.querySelector(".tm-fr"), b = n.querySelector(".tm-fr");
  f.querySelector(".tm-ops").replaceWith(n.querySelector(".tm-ops")); f.querySelector(".tm-pe").replaceWith(n.querySelector(".tm-pe")); a.className = b.className; if(a.textContent!==b.textContent) a.textContent = b.textContent;
  ligarMiniCal(f.querySelector(".mcal"), d=>{ const r = tmR(t.id); r.data = d; r.cal = false; r.conf = ""; r.falta = ""; tmFopPintar(tq, k, t); });
  if(era){ const x = [...f.querySelectorAll("button,input")].find(x=>ch(x)===era); (x || tq.querySelector(".tm-form textarea")).focus({preventScroll:true}); }
}
const tmDoCaso = (casoId, id) => { const k = D.casoPorId.get(casoId); return k ? anTarefas(k).find(x=>x.id===id) : null; };
async function tmClique(b, a, raiz){
  const casa = b.closest("[data-t]"), casoId = casa.dataset.caso, k = D.casoPorId.get(casoId); let id = casa.dataset.t; if(!k) return;
  const ch = raiz.dataset.an, acha = () => [...document.querySelectorAll(".anots")].filter(e=>e===raiz || e.dataset.an===ch).map(e=>e.querySelector(`.an-tq[data-t="${CSS.escape(_tmAb || id)}"]`)).find(Boolean);
  if(a==="tm-data"){ id = b.dataset.outra || id; _tmDt = _tmDt===id ? "" : id; if(!_TQ.has(casoId)) await tqCarregar(k); anRefazer(k);
    const x = raiz.isConnected && raiz.querySelector(`.an-tq[data-t="${CSS.escape(id)}"]`); if(x){ x.querySelector("[data-a=tm-data]").focus({preventScroll:true}); x.scrollIntoView({block:"nearest"}); } return; }
  if(a==="tm-resp"){ _tmDt = ""; tmR(id).falta = ""; _tmAb = id; anRefazer(k); const ta = (acha()||raiz).querySelector(".tm-form textarea"); if(ta){ ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
    if(!_TQ.has(casoId)) await tqCarregar(k); return; }
  if(a==="tm-cancelar"){ const r = tmR(id); Object.assign(r, {quem:[], data:"", inc:false, cal:false, conf:"", falta:""}); if(!r.txt.trim()) _tmR.delete(id); const tq = acha(); _tmAb = ""; _tmFoco = null; anRefazer(k); void tq;
    const x = raiz.querySelector(`.an-tq[data-t="${CSS.escape(id)}"] .an-ac [data-a=tm-resp]`); if(x) x.focus({preventScroll:true}); return; }
  if(!_TQ.has(casoId)) await tqCarregar(k);
  const t = tmDoCaso(casoId, id); if(!t) return; if(t.todo) t.andId = casa.dataset.id || null;   // a do To Do está presa à última anotação da equipe
  if(a==="tm-dia-ja") return tmGravaData(k, t, b.dataset.d);
  if(a==="tm-reabrir"){ b.disabled = true; await tqConcluir(casoId, id, false); const v = tmDoCaso(casoId, id); if(!v || v.feita){ anRepintar(k); return; }   // não reabriu: o aviso de erro já está na tela
    if(tmFt(t) && t.prazo && (!k.prazo || (t.prazo<k.prazo && k.prazo===tmFatalMin(k, "", id)))) await marcarTarefaComPrazo(casoId, t.prazo); await tqCarregar(k); anRepintar(k); return aviso(`${tmNome(t)}: tarefa reaberta`, false); }
  if(a==="tm-renomear"){
    const v = await pedirPc("Renomear a tarefa", `<label class="tj-campo"><span class="tj-rot">O que fazer</span><input type="text" data-pcm="oque" maxlength="60" value="${esc(t.r.oque || tmNome(t))}" autofocus data-enter-ok></label>`, "Salvar"), nome = v && String(v.oque||"").trim(), era = t.r.oque || null;
    if(!nome || nome===era) return;
    const poe = async x => { await api(`/rest/v1/andamento_tarefas?id=${tqFiltro(t.r)}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({oque:x})}); [...(D.tarefasPorCaso.get(casoId)||[]), ...(D.tarefasFicha||[])].forEach(y=>{ if((t.r.ids||[]).includes(y.id)) y.oque = x; }); await tqCarregar(k); anRepintar(k); };
    try{ await poe(nome); }catch(e){ return aviso("Não gravou: tente de novo"); }
    return avisoDesfazer(`Tarefa renomeada: ${nome}`, ()=>poe(era), 30000); }
  const tq = b.closest(".an-tq"), r = tmR(id), ta = tq.querySelector(".tm-form textarea"), txt = (ta ? ta.value : r.txt).trim(), p = tmPode(t);
  if(a==="tm-quem" || a==="tm-inc" || a==="tm-dia" || a==="tm-cal"){
    const q = b.dataset.id;
    if(a==="tm-quem"){ r.quem = r.quem.includes(q) ? r.quem.filter(x=>x!==q) : r.inc ? [...r.quem, q] : [q]; r.inc = false; }
    if(a==="tm-inc"){ r.inc = !r.inc; }
    if(a==="tm-dia"){ r.data = r.data===b.dataset.d ? "" : b.dataset.d; r.cal = false; }
    if(a==="tm-cal") r.cal = !r.cal;
    r.conf = ""; r.falta = ""; return tmFopPintar(tq, k, t); }
  if(_anGravando) return;
  const {quem, data, mud} = tmLido(t), fecha = () => { _tmR.delete(id); if(_tmAb===id) _tmAb = ""; _tmFoco = null; },
    volta = era => { _tmR.set(id, {...era, txt:tmJunta(era.txt, (_tmR.get(id)||{}).txt)}); if(!_tmAb) _tmAb = id; };   // outra resposta aberta neste meio-tempo continua aberta
  if(a==="tm-enviar"){
    if(!txt && !mud){ r.falta = "texto"; tmFopPintar(tq, k, t); return ta.focus(); }
    if(tmFt(t) && mud && r.conf!=="mudar"){ r.conf = "mudar"; return tmFopPintar(tq, k, t); }
    _anGravando = true; b.disabled = true; const era = {...r, txt:ta.value, conf:""}; ta.value = ""; fecha();   // o que se escrever durante a gravação é outro texto
    let ok = false; try{ ok = await tmMudar(k, t, {quem, data, txt}); }finally{ _anGravando = false; }
    if(!ok){ if(t.todo && !tmDoCaso(casoId, id)) id = (tmComuns(k).find(x=>x.prazo===t.prazo)||{}).id || id;   // já virou tarefa do CRM: o formulário reabre nela
      const v = tmDoCaso(casoId, id);
      if(v && !v.feita){ volta(era); anRefazer(k); }
      else if(txt) tmGuarda(k, txt); }
    return; }
  if(a==="tm-concluir" && p.conclui && !mud){
    if(tmFt(t) && r.conf!=="concluir"){ r.conf = "concluir"; return tmFopPintar(tq, k, t); }
    const dia = (tq.querySelector(".tm-cumpr")||{}).value || hoje(), era = {...r, txt:ta.value, conf:""}; if(tmFt(t) && dia>hoje()) return aviso("A data do cumprimento não pode ser futura");
    _anGravando = true; b.disabled = true; ta.value = ""; fecha();
    // a resposta grava antes: se ela falhar, a tarefa continua aberta. Na que repete e na revisão do prazo fatal, a própria conclusão escreve o ✔ (uma anotação só)
    const junto = !!t.r.repetir || t.fatal, minha = t.r.repetir && ((t.r.ids||[])[(t.r.quem||[]).indexOf(eu.id)] || (t.r.ids||[])[0]); let nota = null, erro = false;
    try{
      if(tmFt(t)) await tmCumprir(k, t, txt, dia);
      else if(t.todo) await concluirRetornoDoCaso(casoId, txt, t.andId || undefined, ()=>anRepintar(k));
      else { if(txt && !junto) nota = await notaNoCaso(k, "✔ "+txt, t.andId || undefined);
        await tqConcluir(casoId, id, true, !!txt, {resultado:"", data:"", dito:txt, desfaz:nota ? [nota] : []}); }
      await tqCarregar(k);
    }catch(e){ erro = true; aviso("Não gravou: tente de novo"); }finally{ _anGravando = false; }
    const v = tmDoCaso(casoId, id), ainda = v && !v.feita && (!minha || (v.r.ids||[]).includes(minha));   // não concluiu: o formulário reabre, com o texto que não gravou
    if(ainda) volta(nota ? {...era, txt:""} : era); else if(erro && txt && !nota) tmGuarda(k, txt);
    anRepintar(k); }
}
// a tarefa já não aceita a resposta: o texto vai para o Anotar do caso, se estiver vazio
function tmGuarda(k, txt){
  const s = [...document.querySelectorAll(".pa-sec")].find(s=>{ const pa = pclPaDe(s.closest("#pcli") || s), ta = tmTa(s); return pa && pa.casoId===k.id && ta && !ta.value.trim(); });
  if(!s){ tmRasc(k, txt); return aviso(`A tarefa já foi concluída ou alterada. Sua resposta ficou guardada no campo Anotar do caso: ${txt}`); }
  if(s.matches(".esc-v12")){ guardarRascunho(k.id, txt); s.classList.add("esc-aberto"); } s.classList.add("escrevendo"); tmTa(s).value = txt; tmPintar(s.closest("#pcli") || s);
  aviso("A tarefa já foi concluída ou alterada por outra pessoa. Sua resposta está no campo Anotar");
}
// o cumprimento pelo núcleo do prazo fatal (F326): traz antes a anotação do prazo e as linhas da tarefa, que podem não estar na memória
async function tmCumprir(k, t, texto, data){
  if(t.andId && !(D._andsFicha||[]).some(a=>a.id===t.andId)){ const [a] = await api(`/rest/v1/andamentos?id=eq.${t.andId}&select=*`) || []; if(a) (D._andsFicha = D._andsFicha || []).push(a); }
  const mem = new Set((D.tarefasPorCaso.get(k.id)||[]).map(x=>x.id)), faltam = (t.r.ids||[]).filter(i=>!mem.has(i));
  if(faltam.length) (await api(`/rest/v1/andamento_tarefas?id=in.(${faltam.join(",")})&select=*`) || []).forEach(tarefaNaMemoria);
  const naFila = naFilaDoPrazo(k); await registrarCumprimento(k.id, {andId:t.andId, texto, data, tipo:"cumprido"});
  const outro = (!k.prazo || (naFila && !naFilaDoPrazo(k))) && tmFatalMin(k, "", t.id); if(outro) await marcarTarefaComPrazo(k.id, outro);   // o outro prazo fatal aberto segura o caso em Tarefas com Prazo
  else await tmSegueTodo(k, null, t.prazo).catch(()=>{});
}
document.addEventListener("input", e=>{
  const ta = e.target.matches && e.target.matches(".tm-form textarea, .tm-cumpr") && e.target, tq = ta && ta.closest(".an-tq"); if(!tq) return;
  const r = tmR(tq.dataset.t); if(ta.matches(".tm-cumpr")){ r.cumpr = ta.value; return; }
  r.txt = ta.value; _tmFoco = {id:tq.dataset.t, p:ta.selectionStart};
  if(r.falta){ r.falta = ""; const k = D.casoPorId.get(tq.dataset.caso), t = tmDoCaso(tq.dataset.caso, tq.dataset.t); if(k && t) tmFopPintar(tq, k, t); }
});
document.addEventListener("focusin", e=>{ if(e.target.matches && e.target.matches(".tm-form textarea")) _tmFoco = {id:e.target.closest(".an-tq").dataset.t, p:e.target.selectionStart}; });
document.addEventListener("focusout", e=>{ const t = e.target; if(t.matches && t.matches(".tm-form textarea")) setTimeout(()=>{ if(t.isConnected && document.activeElement!==t) _tmFoco = null; }, 0); });
document.addEventListener("keydown", e=>{
  const c = e.key==="Escape" && _tmDt && e.target.closest && e.target.closest(".an-tq"), l = c && c.querySelector(".tm-dt") && c.querySelector("[data-a=tm-data]"); if(l){ e.preventDefault(); e.stopImmediatePropagation(); return l.click(); }   // o Esc fecha o calendário, sem fechar o painel
  const f = e.target.closest && e.target.closest(".tm-form"); if(!f || e.isComposing) return;
  if(e.key==="Enter" && !e.shiftKey && e.target.matches("textarea")){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat) f.querySelector("[data-a=tm-enviar]").click(); }
  if(e.key==="Escape"){ e.preventDefault(); e.stopImmediatePropagation(); f.querySelector("[data-a=tm-cancelar]").click(); }
}, true);
document.addEventListener("mousedown", e=>{ if(e.target.closest && e.target.closest(".tm-fop button")) e.preventDefault(); });   // o cursor continua no texto, e o Enter envia
// depois de cada redesenho: o calendário volta a responder e o cursor volta ao campo
function tmDepois(){
  document.querySelectorAll(".pa-sec").forEach(s=>{ if(s.querySelector(".tm-op")) tmPintar(s.closest("#pcli") || s); });   // o Anotar redesenhado volta a responder, com a frase do texto que está no campo
  document.querySelectorAll(".tm-fop .mcal").forEach(m=>{ const tq = m.closest(".an-tq"), k = D.casoPorId.get(tq.dataset.caso), t = tmDoCaso(tq.dataset.caso, tq.dataset.t);
    if(!m.onclick && t && m.closest(".tm-dt")) return ligarMiniCal(m, d=>{ if(t.todo) t.andId = tq.dataset.id || null; tmGravaData(k, t, d); });
    if(!m.onclick && t) ligarMiniCal(m, d=>{ const r = tmR(t.id); r.data = d; r.cal = false; r.conf = ""; r.falta = ""; tmFopPintar(tq, k, t); }); });
  if(!_tmFoco || (document.activeElement && document.activeElement!==document.body)) return;
  const ta = document.querySelector(`.an-tq[data-t="${CSS.escape(_tmFoco.id)}"] .tm-form textarea`);
  if(ta){ const p = _tmFoco.p; ta.focus({preventScroll:true}); try{ ta.setSelectionRange(p, p); }catch(e){} if(_tmFoco) _tmFoco.p = p; }
}
// F1557 · o painel lateral da tarefa: o mesmo cartão da anotação, sem comandos próprios
function tmPainel(tq, it, cli){
  const k = it.k, r = it.tc, a = tq.a, linhas = () => [a, tq.mae, ...(tq.conv||[])].filter(Boolean).map(x=>({...x, caso_id:x.caso_id || k.id}));
  return `<div class="pcl-topo"><button type="button" class="pcl-x" data-pc="fechar" aria-label="Fechar o painel">×</button></div>
    <section class="pcl-cx pcl-tf"><p class="pcl-tf-cli">${esc(cli ? cli.nome : "")}${` · ${esc(tituloCaso(k))}`} <button type="button" class="pa-lk" data-pc="ficha" title="Abrir a ficha">Abrir</button></p>
      ${anHtml("tq-"+r.id, linhas, {casos:[k.id], dias:AN_DIAS, tarefa:String(r.id), vazio:"Tarefa concluída."})}</section>`;
}

// ── as outras portas (anotação rápida, resumo do WhatsApp, Dar seguimento): a mesma pergunta ──
// livre: a data veio apenas do texto; sem escolha, fica a anotação
function tmAlvoHtml(casoId, id, livre, sel){
  const k = casoId && D.casoPorId.get(casoId); if(!k || !anPode()) return "";
  if(!_TQ.has(k.id)) tqCarregar(k).then(()=>{ const e = document.getElementById(id), n = e && tmAlvoHtml(casoId, id, livre, e.dataset.v); if(n) e.outerHTML = n; if(id==="seg-alvo") atualizarFraseSeg(); }).catch(()=>{});
  const ab = tmComuns(k), op = (v, r, s) => `<button type="button" class="tm-alvo${sel===v ? " on" : ""}" data-v="${esc(v)}" aria-pressed="${sel===v}" onclick="tmAlvoPoe(this)"><b>${esc(r)}</b>${s ? `<span>${esc(s)}</span>` : ""}</button>`;
  if(!ab.length && !livre) return `<div id="${id}" hidden></div>`;
  return `<div id="${id}" class="tm-perg tm-porta" role="group" aria-label="Tarefa" data-caso="${esc(casoId)}" data-livre="${livre ? 1 : ""}" data-v="${esc(sel||"")}"><span class="pcl-rot">${ab.length ? "É uma tarefa nova ou é sobre uma destas?" : "Criar tarefa?"}</span>${op("nova", "Tarefa nova")}${ab.map(t=>op(t.id, tmNomeOp(t), `${tmMai(tmPes(t.para) || "ninguém")}, ${t.prazo ? tmAte(t.prazo) : "sem data"}`)).join("")}
    <small class="meio-sub" aria-live="polite">${esc(tmAlvoFrase(k, sel, livre, id))}</small></div>`;
}
// a pessoa e a data escolhidas em cada porta; a data lida no texto da anotação rápida vale apenas para a tarefa nova
function tmPortaPa(id){
  const v = i => (document.getElementById(i)||{}).value || "", pa = TM_LIMPO();
  if(id==="za-passo-ck"){ const data = v("za-data"); return {...pa, data, quem:data && v("za-atr") ? [v("za-atr")] : []}; }
  if(id==="seg-alvo") return segAberto ? {...pa, data:v("seg-data"), quem:[...segAberto.quem]} : pa;
  const c = capturaDoTexto(v("ar-texto"), true); return {...pa, data:arLembrete() || "", dataTxt:c.data && c.data.iso || "", quem:c.quem ? [c.quem.id] : []};
}
const tmPortaNova = pa => { const quem = pa.quem.length ? pa.quem : [eu.id]; return {quem, data:tmRecepcao(quem) ? hoje() : pa.data || pa.dataTxt || pclPaDataPadrao()}; };
function tmAlvoFrase(k, v, livre, id){
  if(!v) return livre ? "Com pessoa ou data, escolha uma das opções. Sem elas, fica apenas a anotação." : "Com pessoa ou data, escolha uma das opções.";
  const pa = tmPortaPa(id); if(v==="nova"){ const n = tmPortaNova(pa); return `Nova tarefa. ${tmMai(tmPes(n.quem))}, ${tmAte(n.data)}.${tmNaoMudam(k)}`; }
  const t = tmComuns(k).find(x=>x.id===v); if(!t) return "Esta tarefa já não está aberta: escolha outra opção.";
  const r = tmTroca(t, pa); return `Muda esta mesma tarefa: ${tmMudanca(t, r.quem, r.data) || "a data e a pessoa continuam as mesmas"}. Nenhuma tarefa nova é criada.${r.trava ? tmTrava(pa) : ""}${tmResta(k, t, r.quem)}`;
}
const tmPortaFrase = e => { const s = e.querySelector("small"), k = D.casoPorId.get(e.dataset.caso), f = k && s ? tmAlvoFrase(k, e.dataset.v, e.dataset.livre, e.id) : ""; if(f && s.textContent!==f) s.textContent = f; };
["input", "change", "click"].forEach(ev=>document.addEventListener(ev, ()=>{ if(document.querySelector(".tm-porta")) setTimeout(()=>document.querySelectorAll(".tm-porta").forEach(tmPortaFrase)); }));   // a frase acompanha a pessoa e a data da porta
function tmAlvoPoe(b){
  const e = b.parentNode, v = e.dataset.v===b.dataset.v ? "" : b.dataset.v; e.dataset.v = v;
  e.querySelectorAll(".tm-alvo").forEach(x=>{ const on = x.dataset.v===v; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
  if(e.id==="za-passo-ck" && zapAnot && zapAnot.r) zapAnot.r.alvo = v;   // o painel do WhatsApp se redesenha a cada mensagem
  tmPortaFrase(e);
}
// devolve {nota} | {nova, quem, data} | {t, quem, data}; null quando falta a escolha
async function tmPorta(casoId, id, toque){
  const k = D.casoPorId.get(casoId), e = document.getElementById(id), v = e && e.dataset.v || ""; if(!k) return {nota:true};
  if(tmSemLista(k)) await tqCarregar(k); if(toque && tmSemLista(k)){ aviso("Sem conexão com o banco: tente de novo"); return null; }
  const pa = tmPortaPa(id), t = v && v!=="nova" && tmComuns(k).find(x=>x.id===v);
  if(t) return {t, ...tmTroca(t, pa)};
  if(v && v!=="nova"){ e.outerHTML = tmAlvoHtml(casoId, id, e.dataset.livre); aviso("Esta tarefa já não está aberta: escolha outra opção"); return null; }
  if(!v && !toque) return {nota:true};
  if(!v && tmComuns(k).length){ if(e && e.hidden) e.outerHTML = tmAlvoHtml(casoId, id); const p = document.getElementById(id); if(p){ p.scrollIntoView({block:"nearest"}); const b = p.querySelector("button"); if(b) b.focus(); } aviso("Escolha: tarefa nova ou uma das abertas"); return null; }
  if(!await tmGuardaTodo(k)) return null;
  return {nova:true, ...tmPortaNova(pa)};
}
const TM_NAO_MUDOU = "Anotado, mas a tarefa não mudou: altere a data ou a pessoa na ficha";
