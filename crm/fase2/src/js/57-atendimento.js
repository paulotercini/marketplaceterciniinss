// ════════════════════════════════════════════════════════════════════════
// F1361 a F1365 · ATENDIMENTO COM ROTEIRO (pedido do Paulo, 18.12.2026; protótipo aprovado no artefato
// "Atendimento: escolha dos benefícios e roteiro")
// ════════════════════════════════════════════════════════════════════════
// F1361 · a escolha ganha os PERÍODOS da vida contributiva, que se combinam com qualquer espécie (a aposentadoria
// da pessoa com deficiência com tempo especial e rural), e o OUTRO ASSUNTO, para o caso sem espécie, até fora do
// previdenciário. O período que a espécie já contém vem marcado "pela espécie"; o período escolhido sugere a
// espécie que ele abre, para o melhor benefício. Tudo vive no ad do pré-caso (periodos, outro).
// F1362 · o roteiro "Falta perguntar": uma aba por benefício, período e outro assunto, só o que falta. Quem atende
// apenas marca a pergunta feita; com gravação a resposta vem da transcrição, sem gravação abre a resposta curta.
// F1363 · o Conferir corre sozinho a cada 5 minutos da gravação (até 6 vezes) e, sem gravação, lê a anotação digitada;
// o quadro passa a "Corrigir com o cliente", e o "Pedir:" entra em Documentos a pedir com um toque.
// F1364 · ao transcrever, a lista "Solicitei:" do resumo entra sozinha em Documentos a pedir.
// F1365 · a ata do atendimento ao cliente, no gerador de documentos (F1359), com o timbre do escritório.

// [chave, rótulo, módulo da Análise de Direito que o período abre (quando há)]
const PERIODOS = [["especial","Tempo especial","especial"],["rural","Tempo rural","rural"],["defic","Período com deficiência","defic"],
  ["magisterio","Magistério","magisterio"],["rpps","Serviço público · CTC"],["ci","Contribuinte individual ou MEI"],["semreg","Trabalho sem registro"],
  ["rt","Reclamatória trabalhista"],["aprendiz","Aluno-aprendiz"],["militar","Serviço militar"],["exterior","Trabalho no exterior"],
  ["intercalado","Benefício por incapacidade intercalado"],["concomit","Atividades concomitantes"]];
// o período que abre outra espécie a comparar: [família, opção] do BENEF
const PERIODO_COMPARA = {especial:["especial","b46"], rural:["rural","hibrida"], defic:["tempo","pcd"], magisterio:["tempo","professor"]};
// [pergunta, por que importa]; a pergunta do benefício sai dos requisitos da Análise de Direito
const PERG_PERIODO = {
  especial:[["Em que empresas e funções trabalhou exposto a ruído, química, calor, eletricidade ou agente biológico?","Tempo especial: período e agente nocivo"],
    ["Tem PPP ou laudo dessas empresas? Alguma fechou?","Prova do tempo especial: PPP e LTCAT"]],
  rural:[["Em que anos trabalhou na roça, em que propriedade e com quem?","Tempo rural: período e regime de economia familiar"],
    ["Há documento da época em seu nome ou da família?","Início de prova material"]],
  defic:[["Qual a deficiência e desde quando?","Data de início e grau da deficiência (LC 142/2013)"],
    ["O que deixou de conseguir fazer no dia a dia e no trabalho?","Avaliação funcional da deficiência"]],
  magisterio:[["Em que escolas lecionou, em que função e em que níveis de ensino?","Magistério na educação básica"]],
  rpps:[["Em que órgão público trabalhou e em que período?","Contagem recíproca: CTC do regime próprio"]],
  ci:[["Em que meses pagou como autônomo ou MEI, e em qual alíquota?","Recolhimento de 5% ou 11% exige complementação"]],
  semreg:[["Em que empresa trabalhou sem registro e quem pode confirmar?","Vínculo sem anotação: prova e testemunhas"]],
  rt:[["Teve processo trabalhista? Houve sentença ou acordo?","Reclamatória como início de prova"]],
  aprendiz:[["Estudou em escola técnica com remuneração, alimentação ou material?","Aluno-aprendiz: certidão da escola"]],
  militar:[["Prestou serviço militar? Tem o certificado de reservista?","Tempo militar por certidão"]],
  exterior:[["Em que país trabalhou e por quanto tempo?","Acordo internacional de previdência"]],
  intercalado:[["Recebeu auxílio-doença entre períodos de trabalho?","Benefício intercalado conta como carência"]],
  concomit:[["Teve dois empregos ou atividades ao mesmo tempo?","Soma dos salários de atividades concomitantes"]],
};
// o outro assunto pode nem ser previdenciário: o roteiro é o de qualquer consulta
const PERG_OUTRO = [["Qual é o assunto, nas palavras do cliente?","Registro da demanda"],
  ["Há documento, carta, decisão ou processo sobre isso? Desde quando?","Ponto de partida e prazo"],
  ["Há prazo correndo, audiência ou data marcada?","Urgência"],
  ["Quem mais está envolvido: empresa, órgão público ou familiar?","Partes"],
  ["O que a pessoa espera do escritório?","Pedido"]];
const periodoRot = k => (PERIODOS.find(p=>p[0]===k)||[k,k])[1];

// os períodos que as espécies marcadas já contêm (o BPC do deficiente não conta: não soma tempo)
function periodosDaEspecie(c){
  const ops = opcoesSel(c), out = {};
  for(const o of ops) if(o.mods.includes("tempos") || o.mods.includes("carencia"))
    for(const [k,, mod] of PERIODOS) if(mod && o.mods.includes(mod)) out[k] = o.rot;
  return out;
}
// os períodos só aparecem quando a espécie depende de tempo ou de carência
const temTempo = c => opcoesSel(c).some(o=>o.mods.includes("tempos") || o.mods.includes("carencia"));
const periodosSel = c => { const ad = admDe(c), imp = periodosDaEspecie(c);
  return PERIODOS.map(p=>p[0]).filter(k=>imp[k] || (temTempo(c) && (ad.periodos||[]).includes(k))); };
const outroDe = c => admDe(c).outro || null;

function escolhaExtraHtml(c){
  const ad = admDe(c), imp = periodosDaEspecie(c), sel = new Set(ad.periodos||[]), o = outroDe(c);
  const chip = ([k, rot]) => imp[k]
    ? `<button type="button" class="ben-opc on" aria-pressed="true" disabled title="incluído por ${esc(imp[k])}">${esc(rot)} <small>· pela espécie</small></button>`
    : `<button type="button" class="ben-opc${sel.has(k)?" on":""}" aria-pressed="${sel.has(k)}" data-periodo="${k}" onclick="periodoAlt('${c.id}','${k}')">${esc(rot)}</button>`;
  const benef = benefSel(c);
  const comparar = [...new Set(periodosSel(c).map(k=>PERIODO_COMPARA[k]).filter(Boolean).map(x=>x.join(".")))]
    .map(x=>x.split(".")).filter(([fam, op])=>!(benef[fam]||[]).includes(op));
  const per = temTempo(c) ? `<div class="ben-per"><span class="ben-ramo-rot">Períodos e condições da vida contributiva</span>
      <p class="meio-sub">Somam-se na contagem da espécie: por exemplo, a aposentadoria da pessoa com deficiência com tempo especial e rural.</p>
      <div class="ben-ops">${PERIODOS.map(chip).join("")}</div>
      ${comparar.length ? `<div class="ben-comp"><span class="meio-sub">Para o melhor benefício, comparar também:</span>${comparar.map(([fam, op])=>{ const b = benefOpcao(fam, op);
        return b ? `<button type="button" class="ben-opc" data-comparar="${fam}.${op}" onclick="benefIncluir('${c.id}','${fam}','${op}')">${esc(b[1])}</button>` : ""; }).join("")}</div>` : ""}</div>`
    : `<p class="meio-sub ben-per-nada">Os períodos da vida contributiva aparecem quando a espécie depende de tempo ou de carência.</p>`;
  return `${per}<div class="ben-outro"><button type="button" class="ben-opc${o?" on":""}" aria-pressed="${!!o}" data-outro onclick="outroAlt('${c.id}')">Outro assunto</button>
      <span class="meio-sub">quando o caso não se encaixa em espécie nenhuma, ou ainda não se sabe qual é, mesmo fora do previdenciário</span>
      ${o ? `<input type="text" class="ben-outro-txt" data-outro-txt value="${esc(o.assunto||"")}" placeholder="Descreva o assunto em uma linha" aria-label="Assunto do atendimento" oninput="outroTxt('${c.id}',this.value)">` : ""}</div>`;
}
function periodoAlt(cliId, k){
  const c = D.cliPorId.get(cliId); if(!c) return;
  admSalvar(cliId, a=>{ const s = new Set(a.periodos||[]); s.has(k) ? s.delete(k) : s.add(k); a.periodos = PERIODOS.map(p=>p[0]).filter(x=>s.has(x)); });
  benefRepintar(cliId);
}
function benefIncluir(cliId, fam, o){
  const c = D.cliPorId.get(cliId); if(!c || (benefSel(c)[fam]||[]).includes(o)) return;
  benefOpc(cliId, fam, o);
}
function outroAlt(cliId){
  const c = D.cliPorId.get(cliId); if(!c) return;
  admSalvar(cliId, a=>{ a.outro = a.outro ? null : {assunto:""}; });
  benefRepintar(cliId);
}
// o assunto grava sem repintar: o campo continua com o foco
function outroTxt(cliId, v){
  admSalvar(cliId, a=>{ a.outro = {...(a.outro||{}), assunto:String(v).slice(0, 160)}; });
  const ab = document.querySelector('#pa-roteiro [data-rt-aba="outro"] .rt-aba-rot'); if(ab) ab.textContent = String(v).trim() || "Outro assunto";
}
// a linha que resume o que se vai verificar
function resumoEscolha(c){
  const es = opcoesSel(c).map(o=>o.rot), ps = periodosSel(c).map(k=>periodoRot(k).split(" · ")[0].toLowerCase()), o = outroDe(c);
  let t = es.join(", ");
  if(ps.length) t += (t ? ", com " : "Com ") + ps.join(", ");
  if(o) t += (t ? "; " : "") + (o.assunto ? `outro assunto: ${o.assunto}` : "outro assunto");
  return t;
}

// o outro assunto sem espécie não passa pela Análise de Direito: conclui o atendimento e abre os Documentos (a ata)
async function paConcluirOutro(cliId){
  const c = D.cliPorId.get(cliId); if(!c || !outroDe(c)) return;
  if(preCasoAberto(c)) await concluirEtapa(cliId, "pa");
  irSubCad("documentos");
}

// ── F1362 · o roteiro ───────────────────────────────────────────────────
const _rtAba = new Map(), _rtAberta = new Set(), _rtVer = new Set();
const rtGravando = () => !!atendRec;
// as abas: um benefício (requisitos a informar), um período ou o outro assunto
function roteiroAbas(c, ks){
  const v = admDe(c).valores || {}, abas = [];
  for(const o of opcoesSel(c)){
    let x = null, a = null; try{ x = reqCtx(c, ks, o.o); a = avaliarReq(o.o, x); }catch(e){ continue; }
    const pre = (REQ_EXTRA[o.o]||{}).pre || {}, itens = [];
    for(const r of (a||{rs:[]}).rs.filter(r=>r.est==="informar")){
      const cs = (r.campos||[]).filter(k=>k!=="der"); if(!cs.length) continue;
      const id = `r:${o.o}:${r.id}`;
      // respondido na Análise de Direito: some, salvo se acabou de ser marcado e a resposta curta está aberta
      if(cs.every(k=>v[k]) && !_rtAberta.has(`${c.id}|${id}`)) continue;
      itens.push({id, t:semCodigo(r.rot), m:semCodigo(String(r.txt||"")).slice(0, 140), campos:cs.map(k=>{ let d = null; try{ d = (pre[k] ? pre[k](x) : null) || (x.preUsado||{})[k] || null; }catch(e){} return {k, d}; })});
    }
    abas.push({id:`b:${o.o}`, rot:o.rot.split(" · ")[0], itens});
  }
  for(const k of periodosSel(c)) abas.push({id:`p:${k}`, rot:periodoRot(k).split(" · ")[0], itens:(PERG_PERIODO[k]||[]).map(([t, m], i)=>({id:`p:${k}:${i}`, t, m}))});
  const o = outroDe(c);
  if(o) abas.push({id:"outro", rot:o.assunto || "Outro assunto", itens:PERG_OUTRO.map(([t, m], i)=>({id:`o:${i}`, t, m}))});
  return abas;
}
function roteiroPerguntas(c, ks){
  const abas = roteiroAbas(c, ks); if(!abas.length) return "";
  const ad = admDe(c), feitas = (ad.roteiro||{}).feitas || {}, resp = (ad.roteiro||{}).resp || {}, grav = rtGravando();
  const todos = abas.flatMap(a=>a.itens), nf = todos.filter(q=>feitas[q.id]).length, falta = todos.length - nf;
  let at = _rtAba.get(c.id); if(!abas.some(a=>a.id===at)) at = (abas.find(a=>a.itens.some(q=>!feitas[q.id])) || abas[0]).id;
  _rtAba.set(c.id, at);
  const aba = abas.find(a=>a.id===at), pend = aba.itens.filter(q=>!feitas[q.id] || _rtAberta.has(`${c.id}|${q.id}`));
  const v = ad.valores || {};
  const resposta = q => q.campos ? `<div class="adm-campos">${q.campos.map(f=>campoAd(c, f.k, v, f.d)).join("")}</div>`
    : `<input type="text" class="rt-resp" data-rt-resp="${esc(q.id)}" value="${esc(resp[q.id]||"")}" placeholder="Resposta curta (opcional)" aria-label="Resposta curta" oninput="rtResp('${c.id}',this)">`;
  const li = q => { const ab = _rtAberta.has(`${c.id}|${q.id}`);
    return `<li class="rt-q"><label><input type="checkbox" class="rt-ck" data-rt-q="${esc(q.id)}"${feitas[q.id]?" checked":""} onchange="rtMarcar('${c.id}',this)">
      <span><b>${esc(q.t)}</b>${q.m ? `<small class="meio-sub">${esc(q.m)}</small>` : ""}</span></label>
      ${ab ? `<div class="rt-aberta">${resposta(q)}<button type="button" class="btn-mini" onclick="rtPronto('${c.id}','${esc(q.id)}')">Pronto</button></div>` : ""}</li>`; };
  const lf = todos.filter(q=>feitas[q.id]), ver = _rtVer.has(c.id);
  return `<div class="pa-roteiro" id="pa-roteiro" data-cli="${c.id}"><div class="rt-cab"><h4>Falta perguntar</h4><span class="meio-sub">${falta ? `faltam ${falta} de ${todos.length}` : "roteiro completo"}</span></div>
    <div class="rt-barra" aria-hidden="true"><i style="width:${todos.length ? Math.round(nf / todos.length * 100) : 100}%"></i></div>
    <div class="rt-abas" role="tablist" aria-label="Perguntas por assunto">${abas.map(a=>{ const f = a.itens.filter(q=>!feitas[q.id]).length;
      return `<button type="button" role="tab" class="ben-opc rt-aba${a.id===at?" on":""}${f?"":" rt-ok"}" aria-selected="${a.id===at}" data-rt-aba="${esc(a.id)}" onclick="rtAba('${c.id}','${esc(a.id)}')"><span class="rt-aba-rot">${esc(a.rot)}</span> <b>${f ? `falta ${f}` : "completo"}</b></button>`; }).join("")}</div>
    ${pend.length ? `<ul class="rt-lista">${pend.map(li).join("")}</ul>` : `<p class="rt-vazio">Nada falta neste assunto.</p>`}
    <p class="meio-sub rt-nota">${grav ? "Marque a pergunta feita; a resposta vem da gravação." : "Marque a pergunta feita; sem gravação, a resposta curta é opcional e o Conferir lê a anotação."}</p>
    ${lf.length ? `<button type="button" class="adr-link rt-feitas" aria-expanded="${ver}" onclick="rtVer('${c.id}')">${ver ? "Esconder as já perguntadas" : `${lf.length} já ${lf.length===1?"perguntada":"perguntadas"}`}</button>
      ${ver ? `<ul class="rt-feitas-l">${lf.map(q=>`<li>${esc(q.t)}${resp[q.id] ? ` <small class="meio-sub">· ${esc(resp[q.id])}</small>` : ""} <button type="button" class="adr-link" onclick="rtDesfazer('${c.id}','${esc(q.id)}')">Desfazer</button></li>`).join("")}</ul>` : ""}` : ""}
  </div>`;
}
// repinta só o roteiro: os campos da Análise e a gravação seguem como estão
function rtRepintar(cliId){
  const el = document.getElementById("pa-roteiro"); if(!el || el.dataset.cli!==cliId) return;
  const c = D.cliPorId.get(cliId); if(!c) return;
  const h = roteiroPerguntas(c, D.casosDoCliente.get(cliId)||[]);
  if(h) el.outerHTML = h; else el.remove();
}
function rtAba(cliId, id){ _rtAba.set(cliId, id); rtRepintar(cliId); }
function rtVer(cliId){ _rtVer.has(cliId) ? _rtVer.delete(cliId) : _rtVer.add(cliId); rtRepintar(cliId); }
function rtMarcar(cliId, el){
  const id = el.dataset.rtQ, c = D.cliPorId.get(cliId); if(!c) return;
  if(!el.checked) return rtDesfazer(cliId, id);
  admSalvar(cliId, a=>{ const r = a.roteiro || {}; a.roteiro = {...r, feitas:{...(r.feitas||{}), [id]:{em:new Date().toISOString(), quem:(eu.nome||"").split(" ")[0]}}}; });
  if(!rtGravando()) _rtAberta.add(`${cliId}|${id}`);
  else { const abas = roteiroAbas(c, D.casosDoCliente.get(cliId)||[]), f = (admDe(c).roteiro||{}).feitas || {}, at = _rtAba.get(cliId);
    // com gravação, a aba completa passa à próxima que ainda tem pergunta
    if(!(abas.find(a=>a.id===at)||{itens:[]}).itens.some(q=>!f[q.id])){ const p = abas.find(a=>a.itens.some(q=>!f[q.id])); if(p) _rtAba.set(cliId, p.id); } }
  rtRepintar(cliId);
}
function rtPronto(cliId, id){ _rtAberta.delete(`${cliId}|${id}`); rtRepintar(cliId); }
function rtDesfazer(cliId, id){
  _rtAberta.delete(`${cliId}|${id}`);
  admSalvar(cliId, a=>{ const r = a.roteiro || {}, f = {...(r.feitas||{})}; delete f[id]; a.roteiro = {...r, feitas:f}; });
  rtRepintar(cliId);
}
function rtResp(cliId, el){ const id = el.dataset.rtResp, v = String(el.value).slice(0, 300);
  admSalvar(cliId, a=>{ const r = a.roteiro || {}; a.roteiro = {...r, resp:{...(r.resp||{}), [id]:v}}; }); }
// o texto do roteiro para o Conferir sem gravação: as perguntas feitas e as respostas curtas
function roteiroTexto(c){
  const r = admDe(c).roteiro || {}, abas = roteiroAbas(c, D.casosDoCliente.get(c.id)||[]), feitas = r.feitas || {}, resp = r.resp || {};
  return abas.flatMap(a=>a.itens.filter(q=>feitas[q.id]).map(q=>`${a.rot}: ${q.t}${resp[q.id] ? ` ${resp[q.id]}` : ""}`)).join("\n");
}

// ── F1363 · o Conferir sozinho e o Conferir sem gravação ─────────────────
const CONF_AUTO_MS = 5 * 60 * 1000, CONF_AUTO_MAX = 6;
let _confAuto = null;
function confAutoLigar(){
  confAutoDesligar(); atendConf.auto = 0;
  _confAuto = setInterval(()=>{
    if(!atendVivo){ return confAutoDesligar(); }
    if(atendConferindo || !podeGravarCaso()) return;
    if((atendConf.auto||0) >= CONF_AUTO_MAX) return confAutoDesligar();
    atendConf.auto = (atendConf.auto||0) + 1; conferirAgora();
  }, CONF_AUTO_MS);
}
function confAutoDesligar(){ if(_confAuto){ clearInterval(_confAuto); _confAuto = null; } }
// sem gravação: o texto é o que se digitou (o campo da anotação, as respostas curtas e as anotações do atendimento)
async function conferirSemGravar(cliId){
  const c = D.cliPorId.get(cliId); if(!c || atendConferindo || atendRec) return;
  const nota = (document.getElementById("atend-nota")||{}).value || "", pc = preCasoAberto(c);
  const ns = ((c.campos||{}).atendimento||[]).filter(n=>!pc || !n.precaso_id || n.precaso_id===pc.id).slice(-5).map(n=>n.texto).filter(Boolean);
  const texto = [nota, roteiroTexto(c), ...ns].map(s=>String(s).trim()).filter(Boolean).join("\n");
  if(!texto) return aviso("Escreva a anotação ou marque as perguntas antes de conferir");
  if(atendConf.cli && atendConf.cli !== cliId) confZerar();
  Object.assign(atendConf, {cli: cliId, caso: pc && pc.caso_id || null, estado:"conferindo", erro:"", porTexto:true});
  atendConferindo = true; pintarGravarAtend(); painelConferir();
  try{
    const d = await postAtend("", JSON.stringify({texto, conferir: true, contexto: contextoConferir(cliId, atendConf.caso)}), "application/json");
    Object.assign(atendConf, {pend: d.pendencias || [], hora: new Date(), estado:""});
  }catch(e){ Object.assign(atendConf, {estado:"", erro: String(e.message||e).slice(0, 160)}); }
  finally{ atendConferindo = false; pintarGravarAtend(); painelConferir(); }
}
// o "Pedir:" do quadro vai a Documentos a pedir
async function docDoConferir(cliId, i){
  const c = D.cliPorId.get(cliId), l = ((atendConf.pend||[])[i]||""), t = String(l).replace(/^Pedir:\s*/, "").trim();
  if(!c || !t) return;
  const ok = await gravarDocsAnotados(c, its=>{ if(!its.some(x=>dsa(x.nome)===dsa(t))) its.push({nome:t, entregue:null}); });
  if(ok){ (atendConf.pedidos ||= new Set()).add(i); painelConferir(); aviso("Entrou em Documentos a pedir", false); }
}

// ── F1364 · a lista "Solicitei:" do resumo vira Documentos a pedir ────────
function docsDoResumo(resumo){
  const ls = String(resumo||"").split("\n").map(s=>s.trim()), out = [];
  for(let i = 0; i < ls.length; i++){
    const m = ls[i].match(/^Solicitei(?: os seguintes documentos)?\s*:?\s*(.*)$/i); if(!m) continue;
    const resto = m[1].replace(/[.;]\s*$/, "").trim();
    if(resto){ out.push(...resto.split(/;\s*|,\s*|\s+e\s+(?=[a-záéíóú])/i).map(s=>s.trim()).filter(s=>s.length > 2)); continue; }
    for(let j = i + 1; j < ls.length && /^[-•]\s*/.test(ls[j]); j++) out.push(ls[j].replace(/^[-•]\s*/, "").replace(/[.;]\s*$/, "").trim());
  }
  return [...new Set(out.filter(Boolean).map(s=>s.charAt(0).toUpperCase() + s.slice(1)))].slice(0, 20);
}
async function docsDoResumoGravar(cliId, resumo){
  const c = cliId && D.cliPorId.get(cliId), ds = docsDoResumo(resumo); if(!c || !ds.length) return 0;
  let n = 0;
  await gravarDocsAnotados(c, its=>{ for(const t of ds) if(!its.some(x=>dsa(x.nome)===dsa(t))){ its.push({nome:t, entregue:null, origem:"gravacao"}); n++; } });
  return n;
}

// ── F1365 · a ata do atendimento ao cliente ─────────────────────────────
function ataCorpo(c){
  const pc = preCasoAberto(c), its = ((docsAnotadosDe(c, pc)||{}).itens||[]).filter(i=>!i.entregue).map(i=>i.nome);
  const assunto = resumoEscolha(c);
  return [`Nesta data, o(a) cliente foi atendido(a) no escritório${assunto ? ` sobre: ${assunto}` : ""}.`,
    its.length ? `Documentos que o(a) cliente deve providenciar e entregar no escritório:\n${its.map(t=>`- ${t}`).join("\n")}` : "Nenhum documento foi pedido neste atendimento.",
    "O escritório analisará o caso com os documentos entregues e dará retorno ao(à) cliente pelo telefone ou pelo WhatsApp cadastrados.",
    "Esta ata registra o que foi tratado no atendimento e não substitui a procuração nem o contrato de honorários."].join("\n\n");
}
