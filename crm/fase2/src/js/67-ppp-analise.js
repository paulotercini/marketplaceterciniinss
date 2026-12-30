// ════════════════════════════════════════════════════════════════════════
// F1580 · ANÁLISE DO PPP POR INSTÂNCIA (pedido do Paulo, 30.12.2026)
// ════════════════════════════════════════════════════════════════════════
// Etapa 2: o botão Ler PPP envia o PDF à IA (função ppp_transcricao), só por clique, com a contagem de páginas antes; o PPP com
// texto e sem período, agente nem responsável é marcado "PPP em branco", sem IA. Etapa 3: a conferência mostra a página ao lado
// dos campos dela; datas, intensidade e técnica de cada período se confirmam uma a uma, o resto em bloco, e a correção guarda o
// valor da IA, o corrigido, quem e quando. Etapa 4: cada período se divide nas datas de corte e cada fração busca as linhas da
// matriz de agentes (regra do tabela_caso.py: a linha tem de cobrir a fração inteira). Etapa 5: o quadro "Tempo especial por
// instância", com a correção de célula (motivo e fonte) e o Gravar análise. Interno: não vai ao portal do cliente.
const PPA_INST = [["inss","INSS"],["crps","CRPS"],["catanduva","Catanduva (Vara e JEF)"],["recursais_sp","Turmas Recursais"],["tnu_stj_stf","TNU, STJ e STF"],["trf3","TRF3"]];
const PPA_CEL = {"ACEITA":"Aceita", "NEGA":"Nega", "DIVERGE":"Diverge", "CONDICIONAL":"Condicional", "NÃO LOCALIZADO":"Não localizado"};
const PPA_CORTES = ["1997-03-05","2003-11-18","2003-12-31","2019-11-13","2022-12-31"];
const PPA_POR_QUADRO = 4;   // como o tabela_caso.py: quatro frações por quadro
const PPA_ROT = {empresa:"Empresa", cnpj:"CNPJ", admissao:"Admissão", emissao:"Data de emissão", representante_legal:"Representante legal",
  inicio:"Início", fim:"Fim", setor:"Setor", cargo:"Cargo", funcao:"Função", cbo:"CBO", gfip:"Código GFIP (13.7)", atividades:"Atividades",
  agente:"Agente", intensidade:"Intensidade", tecnica:"Técnica", norma:"Norma citada", epc_eficaz:"EPC eficaz", epi_eficaz:"EPI eficaz", ca:"CA dos EPI",
  responsavel:"Responsável (seção 16)", conselho:"Conselho", responsavel_periodo:"Período do responsável"};
const PPA_INDIV = {datas:["inicio","fim"], intensidade:["intensidade"], tecnica:["tecnica"]};
const PPA_PROVA = [["PR-01","PPP sem LTCAT"],["PR-03","Laudo extemporâneo"],["PR-06","PPP juntado apenas em juízo"],["PR-07","Requerimento no Meu INSS sem marcar tempo especial"]];
const PPA_CAB = /Perfil Profissiogr[áa]fico Previdenci[áa]rio/i;
const _ppaTr = new Map();
let _ppaMz = null, _ppaConf = null;
const ppaPlano = t => semAcento(String(t||"")).toLowerCase();

// ── carga: as transcrições do cliente e a matriz (uma vez) ────────────────
function ppaMatriz(){
  if(_ppaMz) return _ppaMz.prom;
  _ppaMz = {linhas:[], correcoes:[], versao:"", carregada_em:""};
  return _ppaMz.prom = Promise.all([todas("matriz_agentes","select=*&order=id"), api("/rest/v1/matriz_versao?select=*"), todas("matriz_correcoes","select=*&feita=eq.false&order=criado_em")])
    .then(([l, v, c])=>Object.assign(_ppaMz, {linhas:l||[], versao:((v||[])[0]||{}).versao||"", carregada_em:((v||[])[0]||{}).carregada_em||"", correcoes:c||[]}), ()=>{ _ppaMz.erro = true; });
}
function ppaCarregar(cliId){
  const m = _ppaTr.get(cliId); if(m && (m.carregando || Date.now() - m.em < 300000)) return m;   // 5 min, como o cartão Análises
  const novo = {carregando:true, itens:(m||{}).itens||[], em:Date.now(), lida:!!(m && m.lida)}; _ppaTr.set(cliId, novo);
  Promise.all([todas("ppp_transcricoes", `select=*&cliente_id=eq.${cliId}&order=criado_em`), ppaMatriz()])
    .then(([it])=>{ novo.itens = it||[]; }, ()=>{ novo.erro = true; })
    .then(()=>{ novo.carregando = false; novo.lida = true; ppaRepintar(cliId); });
  return novo;
}
function ppaRepintar(cliId){
  // a leitura chega depois da pintura: o dossiê, a contagem e a retificação se refazem com ela, sem tirar o cursor de quem escreve
  if(clienteAberto===cliId && pppTrDoCliente(cliId).length && !document.querySelector("#detalhe :is(input,textarea,select,[contenteditable]):focus")) return repintarFicha();
  const k = x => { const y = D.casoPorId.get(x.dataset.caso); return y && y.cliente_id===cliId ? y : null; };
  document.querySelectorAll(".ppa-slot").forEach(el=>{ if(k(el)) el.innerHTML = ppaCartao(k(el)); });
  document.querySelectorAll(".pcf-ppp[data-caso]").forEach(el=>{ if(k(el)) el.outerHTML = pppCartaoCaso(k(el)); });
}
const ppaReler = cliId => { const m = _ppaTr.get(cliId); if(m) m.em = 0; ppaCarregar(cliId); };
// fontesDoDossie, a retificação do PPP e o pacote do Claude; a leitura do documento oculto ou apagado não conta
function pppTrDoCliente(cliId){
  const ids = new Set((D.anexos||[]).filter(a=>a.cliente_id===cliId && !a.oculto && ppaEhPpp(a)).map(a=>a.id)); if(!ids.size) return [];
  return ppaCarregar(cliId).itens.filter(t=>t.texto && ids.has(t.anexo_id));
}
const ppaTr = id => { for(const m of _ppaTr.values()){ const t = (m.itens||[]).find(x=>x.id===id); if(t) return t; } return null; };
const ppaLinha = id => ((_ppaMz||{}).linhas||[]).find(l=>l.id===id) || null;

// ── os PPPs do caso e o PPP em branco ─────────────────────────────────────
const ppaEhPdf = a => /pdf/i.test(a.tipo||"") || /\.pdf$/i.test(a.nome||"");
const PPA_NOME = /(^|[^a-zà-ú])ppp(?![a-zà-ú])|profissiogr/i;   // "PPP_empresa.pdf" também: o \b não separa o sublinhado
const ppaEhPpp = a => ppaEhPdf(a) && (PPA_NOME.test(a.nome||"") || PPA_CAB.test(a.texto||""));
// o tempo especial interessa à aposentadoria (menos a por incapacidade) e à revisão; o caso ainda sem espécie também conta
function ppaEspecie(k){
  const e = (k.precaso||{}).especie, t = semAcento([especieDoCaso(k), (ESPECIES.find(x=>x[0]===e)||[])[1] || e || ""].join(" ")).toLowerCase().trim();
  return !t || /revis|tempo especial|^especial/.test(t) || (/aposentadoria/.test(t) && !/incapacidade|invalidez/.test(t));
}
// ligado (true) ou desligado (false) à mão pelo botão Especial; undefined segue a espécie e os documentos
const ppaMao = k => (trilhaDe(k).cartoes||{}).ppp;
const ppaVisivel = k => { const m = ppaMao(k); return m!==undefined ? m : !!ppaDocs(k).length || pppCartaoCaso(k).includes("<section"); };
const botaoEspecial = k => { const on = ppaVisivel(k); return `<button type="button" class="btn-mini bt-especial${on ? " on" : ""}" data-caso="${k.id}" aria-pressed="${on}" onclick="alternarEspecial('${k.id}')" title="${on ? "Desligar os cartões Tempo especial por instância e Retificação do PPP: saem da tela, os dados ficam" : "Ligar os cartões Tempo especial por instância e Retificação do PPP neste caso"}">Especial</button>`; };
const alternarEspecial = id => { const k = D.casoPorId.get(id); return k && definirCartao(id, "ppp", !ppaVisivel(k), true); };
// noutra espécie, vale apenas o PPP guardado no próprio caso, e não o que está solto na ficha do cliente
function ppaDocs(k){
  const solto = ppaMao(k)===true || ppaEspecie(k);
  return (D.anexos||[]).filter(a=>a.cliente_id===k.cliente_id && (a.caso_id ? a.caso_id===k.id : solto) && !a.oculto && ppaEhPpp(a));
}
// o PPP eletrônico com texto e com os campos vazios: o leitor devolve só os títulos. É vício, sem chamar a IA
function pppEmBranco(t){
  if(!PPA_CAB.test(t||"")) return false;
  const p = lerPppTexto(t);
  return !!p && !p.riscos.length && p.resp!=="sim" && !/\d{2}\/\d{2}\/\d{4}\s+a\b/.test(t);
}
const ppaDigitalizado = a => String(a.texto||"").trim().length < 50;

async function ppaContarPaginas(a){
  const lib = await carregarPdfJs(), r = await baixarArquivo(a.caminho);
  const doc = await lib.getDocument({data:new Uint8Array(await r.arrayBuffer()), isEvalSupported:false}).promise;
  const n = doc.numPages; doc.destroy && doc.destroy(); return n;
}
const _ppaLendo = new Set();
async function pppLer(anexoId){
  const a = (D.anexos||[]).find(x=>x.id===anexoId); if(!a) return;
  if(_ppaLendo.has(anexoId)) return aviso("Este PPP já está em leitura", false);
  if(!ppaDigitalizado(a) && pppEmBranco(a.texto)) return aviso("PPP em branco: não há o que ler; peça a retificação");
  let n = a.paginas; if(n==null) n = await ppaContarPaginas(a).catch(()=>null);
  if(!await confirmar(`Enviar o PPP "${a.nome}" à IA para leitura? O PDF tem ${n!=null ? `${n} página${n===1 ? "" : "s"}` : "número de páginas não contado"}.${((_ppaTr.get(a.cliente_id)||{}).itens||[]).some(t=>t.anexo_id===anexoId) ? " A leitura anterior, com a conferência e as correções dela, será substituída." : ""}`)) return;
  _ppaLendo.add(anexoId); ppaRepintar(a.cliente_id);
  aviso("Lendo o PPP pela IA. A leitura leva de 1 a 3 minutos.", false);
  try{
    const r = await api("/functions/v1/ppp_transcricao", {method:"POST", body:JSON.stringify({acao:"ler", anexo_id:anexoId})});
    if(!r || r.erro) throw new Error((r && r.erro) || "sem resposta");
  }catch(e){ const m = String(e.message||e).match(/"erro":"([^"]+)"/); _ppaLendo.delete(anexoId); ppaRepintar(a.cliente_id); return aviso(`Leitura não concluída: ${m ? m[1] : e.message}`); }
  _ppaLendo.delete(anexoId); ppaReler(a.cliente_id);
  aviso("PPP lido: confira os campos", false);
}
const pppBotaoLer = a => ppaEhPdf(a) && PPA_NOME.test(a.nome||"") && !pppEmBranco(a.texto)
  ? `<button type="button" class="btn-mini" onclick="pppLer('${a.id}')" title="Enviar o PPP à IA para leitura (só por este botão)">Ler PPP</button>` : "";

// ── o cartão do caso ──────────────────────────────────────────────────────
function pppAnaliseCaso(k){
  if(ppaMao(k)===false || (!ppaDocs(k).length && !ppaMao(k))) return "";
  return `<div class="ppa-slot" data-caso="${k.id}">${ppaCartao(k)}</div>`;
}
function ppaCartao(k){
  const st = ppaCarregar(k.cliente_id), cab = `<div class="db-cab"><h3>Tempo especial por instância</h3></div>`;
  if(st.carregando && !st.lida) return `<section class="db pcf ppa" aria-label="Tempo especial por instância">${cab}<p class="meio-sub">Carregando…</p></section>`;
  if(st.erro) return "";
  const col = id => ((D.colPorId && D.colPorId.get(id))||{}).nome || "colaborador";
  const li = a => {
    const tr = st.itens.find(t=>t.anexo_id===a.id), nome = `<button type="button" class="arq-abrir" onclick="abrirAnexo('${a.id}')" title="abrir o PDF">${esc(a.nome)}</button>`;
    if(!ppaDigitalizado(a) && pppEmBranco(a.texto)) return `<li class="ruim">${nome}<br><b>PPP em branco</b>: sem período, agente nem responsável preenchidos. Vício: peça a retificação do PPP. <button type="button" class="btn-mini" onclick="pppAbrir('${k.cliente_id}','${k.id}')" title="Abrir a carta de retificação do PPP">Pedir</button></li>`;
    if(_ppaLendo.has(a.id)) return `<li>${nome}<br><span class="meio-sub" role="status">Lendo pela IA, de 1 a 3 minutos</span></li>`;
    if(!tr) return `<li>${nome}<br><span class="meio-sub">${ppaDigitalizado(a) ? "Digitalizado, sem texto" : "Com texto"}${a.paginas!=null ? ` · ${a.paginas} página${a.paginas===1 ? "" : "s"}` : ""}</span> <button type="button" class="btn-mini" onclick="pppLer('${a.id}')" title="Enviar o PPP à IA para leitura (só por este botão)">Ler PPP</button></li>`;
    const conf = tr.estado==="conferido";
    return `<li>${nome}<br><span class="meio-sub">${conf ? `Conferido por ${esc(col(tr.conferido_por))} em ${fmtTS(tr.conferido_em)}` : `Lido pela IA em ${fmtTS(tr.criado_em)}, a conferir`}</span>
      <button type="button" class="btn-mini" onclick="pppConferirTr('${tr.id}')">${conf ? "Ver leitura" : "Conferir"}</button>
      ${conf ? `<button type="button" class="btn-mini" onclick="pppQuadro('${tr.id}','${k.id}')" title="Posição de cada instância por período">Quadro</button>` : ""}
      <button type="button" class="btn-mini" onclick="pppLer('${a.id}')" title="Ler de novo pela IA (a conferência recomeça)">Ler de novo</button>${conf ? ppaResumo(tr) : ""}</li>`;
  };
  return `<section class="db pcf ppa" aria-label="Tempo especial por instância">${cab}<ul class="ppp-canais ppp-caso">${ppaDocs(k).map(li).join("") || `<li>Nenhum PPP entre os arquivos do cliente. Inclua o PDF no cartão Arquivos para a leitura.</li>`}</ul></section>`;
}

// o quadro no próprio cartão: a melhor posição e uma linha por instância; Quadro abre o detalhe
function ppaMelhor(tr, fr){
  const aceitas = f => f.id ? PPA_INST.filter(([x])=>ppaValor(tr.analise||{}, f.id, x).v==="ACEITA").map(([, n])=>n) : [];
  const m = fr.filter(f=>f.id).sort((x, y)=>aceitas(y).length - aceitas(x).length)[0];
  return m && aceitas(m).length ? `Melhor posição: ${ppaBr(m.a)} a ${ppaBr(m.b)} (${esc(m.agente)}, ${m.id}), aceita por ${aceitas(m).join(", ")}.`
    : "Nenhuma fração é aceita sem condição em instância alguma.";
}
function ppaResumo(tr){
  if(!_ppaMz || !_ppaMz.linhas.length) return "";
  const {fr} = ppaCruzar(tr); if(!fr.length) return "";
  return `<p class="ppa-frase">${ppaMelhor(tr, fr)}</p><div class="ppa-rola" tabindex="0" role="region" aria-label="Posição de cada instância por período"><table class="ppa-q"><thead><tr><th>Instância</th>${fr.map(f=>`<th>${ppaBr(f.a)} a ${ppaBr(f.b)}</th>`).join("")}</tr></thead><tbody>${PPA_INST.map(([x, n])=>
    `<tr><th scope="row">${n}</th>${fr.map(f=>{ const v = f.id ? ppaValor(tr.analise||{}, f.id, x).v : ""; return `<td>${v ? `<span class="ppa-cel ppa-${ppaPlano(v).replace(/\s+/g, "-")}">${PPA_CEL[v]||esc(v)}</span>` : "-"}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`;
}

// ── etapa 3: conferência ──────────────────────────────────────────────────
const ppaCampoIa = (tr, k) => { const [g, i, c] = k.split("."); return g==="cadastro" ? ((tr.dados||{}).cadastro||{})[i] : ((((tr.dados||{}).periodos||[])[+i])||{})[c]; };
function ppaV(tr, k){
  const c = (tr.conferencia||{})[k]; if(c && c.valor!==undefined) return c.valor || "";
  const f = ppaCampoIa(tr, k); return f && f.estado==="lido" ? (f.valor||"") : "";
}
function ppaCampos(tr){
  const d = tr.dados||{}, out = Object.keys(PPA_ROT).filter(c=>(d.cadastro||{})[c]).map(c=>({k:`cadastro.${c}`, g:"Cadastro", c}));
  (d.periodos||[]).forEach((p, i)=>Object.keys(PPA_ROT).filter(c=>p[c]).forEach(c=>out.push({k:`periodos.${i}.${c}`, g:`Período ${i+1}`, i, c})));
  return out.map(x=>({...x, f:ppaCampoIa(tr, x.k), pag:(ppaCampoIa(tr, x.k)||{}).pagina || 1}));
}
const ppaIndivDe = c => Object.keys(PPA_INDIV).find(x=>PPA_INDIV[x].includes(c));
function ppaPaginas(tr){ const ps = [...new Set(ppaCampos(tr).map(x=>x.pag))].sort((a, b)=>a-b); return ps.length ? ps : [1]; }
function ppaFaltaConferir(tr){
  const cf = tr.conferencia||{}, d = tr.dados||{};
  const ind = (d.periodos||[]).flatMap((_, i)=>Object.keys(PPA_INDIV).map(x=>`periodos.${i}.${x}`)).filter(k=>!(cf[k]||{}).ok);
  return [...ind, ...ppaPaginas(tr).filter(p=>!(cf[`pagina.${p}`]||{}).ok).map(p=>`página ${p}`)];
}
async function pppConferirTr(trId){
  const tr = ppaTr(trId); if(!tr) return;
  _ppaConf = {trId, pag:ppaPaginas(tr)[0], doc:null};
  ppaConfPintar();
}
function ppaConfPintar(){
  const c = _ppaConf, tr = c && ppaTr(c.trId); if(!tr) return;
  const a = (D.anexos||[]).find(x=>x.id===tr.anexo_id) || {}, cf = tr.conferencia||{}, fechada = tr.estado==="conferido";
  const pags = ppaPaginas(tr), campos = ppaCampos(tr).filter(x=>x.pag===c.pag), falta = ppaFaltaConferir(tr);
  const grupos = [...new Set(campos.map(x=>x.g))];
  const lin = x => {
    const ruim = x.f && x.f.estado!=="lido", ia = x.f ? (x.f.estado==="lido" ? x.f.valor||"" : `(${x.f.estado})`) : "", cr = cf[x.k];
    return `<div class="ppa-cp${ruim ? " ppa-ruim" : ""}${cr && cr.valor!==undefined ? " ppa-corr" : ""}"><label for="ppa-${x.k}">${esc(PPA_ROT[x.c]||x.c)}</label>
      <input id="ppa-${x.k}" value="${esc(ppaV(tr, x.k))}" placeholder="${esc(ia)}" ${fechada ? "disabled" : ""} onchange="ppaCorrigir('${tr.id}','${x.k}',this.value)">
      ${ruim ? `<span class="ppa-est">${esc(x.f.estado)}</span>` : ""}${cr && cr.valor!==undefined ? `<span class="meio-sub">IA: ${esc(cr.ia ?? "vazio")} · corrigido por ${esc(((D.colPorId && D.colPorId.get(cr.por))||{}).nome||"")} em ${fmtTS(cr.em)}</span>` : ""}</div>`;
  };
  const indiv = g => { const i = campos.find(x=>x.g===g && x.i!=null); if(!i) return "";
    return `<div class="ppa-ind">${Object.keys(PPA_INDIV).filter(x=>campos.some(y=>y.g===g && PPA_INDIV[x].includes(y.c))).map(x=>{ const k = `periodos.${i.i}.${x}`, ok = (cf[k]||{}).ok;
      return ok ? `<span class="ppa-okk">✓ ${x==="datas" ? "Datas" : PPA_ROT[x]} conferid${x==="datas" ? "as" : "a"}</span>`
        : `<button type="button" class="btn-mini" ${fechada ? "disabled" : ""} onclick="ppaConfirmar('${tr.id}','${k}')">Confirmar ${x==="datas" ? "datas" : PPA_ROT[x].toLowerCase()}</button>`; }).join("")}</div>`; };
  const pOk = (cf[`pagina.${c.pag}`]||{}).ok;
  caixa(`<div class="exp-tela ppa-tela"><h3 style="margin:0 0 8px">Conferência do PPP: ${esc(a.nome||"")}</h3>
    <p class="meio-sub" style="margin:0 0 8px">${fechada ? `Conferido em ${fmtTS(tr.conferido_em)}.` : "Confira cada campo contra a página. Campo ilegível, cortado ou em branco vem em destaque e não é deduzido. Corrija digitando no campo."}</p>
    <div class="ppa-lado"><div class="ppa-pdf"><canvas id="ppa-cv" aria-label="Página ${c.pag} do PPP"></canvas></div>
      <div class="ppa-campos">${grupos.map(g=>`<p class="gd-esp">${esc(g)}</p>${indiv(g)}${campos.filter(x=>x.g===g).map(lin).join("")}`).join("") || `<p class="meio-sub">Nenhum campo lido nesta página.</p>`}
        ${fechada ? "" : pOk ? `<p class="ppa-okk">✓ Demais campos desta página conferidos</p>` : `<button type="button" class="btn-mini" onclick="ppaConfirmar('${tr.id}','pagina.${c.pag}')">Confirmar os demais campos desta página</button>`}</div></div>
    <div class="ppa-rodape"><span class="bgrupo">${pags.map(p=>`<button type="button" class="btn-mini${p===c.pag ? " ativo" : ""}" onclick="ppaIrPagina(${p})">Página ${p}</button>`).join("")}</span>
      ${tr.dados && tr.dados.observacao ? `<span class="meio-sub">IA: ${esc(tr.dados.observacao)}</span>` : ""}
      ${fechada ? `<button type="button" class="btn-mini" onclick="ppaReabrir('${tr.id}')" title="Corrigir um campo sem nova leitura pela IA">Reabrir</button>` : `<button type="button" class="btn-mini forte" ${falta.length ? `disabled title="Falta conferir: ${esc(falta.join(", "))}"` : ""} onclick="ppaConcluir('${tr.id}')">Concluir conferência</button>`}</div></div>`);
  ppaRenderPagina();
}
function ppaIrPagina(p){ if(_ppaConf){ _ppaConf.pag = p; ppaConfPintar(); } }
async function ppaRenderPagina(){
  const c = _ppaConf, tr = c && ppaTr(c.trId), cv = document.getElementById("ppa-cv"); if(!cv || !tr) return;
  try{
    if(!c.doc){ const a = (D.anexos||[]).find(x=>x.id===tr.anexo_id); const lib = await carregarPdfJs(), r = await baixarArquivo(a.caminho);
      c.doc = await lib.getDocument({data:new Uint8Array(await r.arrayBuffer()), isEvalSupported:false}).promise; }
    const p = await c.doc.getPage(Math.min(c.pag, c.doc.numPages)), vp = p.getViewport({scale:1.3});
    cv.width = vp.width; cv.height = vp.height;
    await p.render({canvasContext:cv.getContext("2d"), viewport:vp}).promise;
    cv.dataset.pronta = "1";
  }catch(e){ cv.replaceWith(Object.assign(document.createElement("p"), {className:"meio-sub", textContent:"Não foi possível mostrar a página aqui; abra o PDF pelo cartão."})); }
}
async function ppaGravarConf(tr, cf){
  const antes = tr.conferencia;
  tr.conferencia = cf;
  try{ await api(`/rest/v1/ppp_transcricoes?id=eq.${tr.id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({conferencia:cf})}); }
  catch(e){ tr.conferencia = antes; aviso("Não foi possível guardar a conferência: tente de novo"); }
  ppaConfPintar();
}
function ppaCorrigir(trId, k, valor){
  const tr = ppaTr(trId); if(!tr) return;
  const f = ppaCampoIa(tr, k), ia = f && f.estado==="lido" ? f.valor : null, v = String(valor||"").trim();
  const cf = {...(tr.conferencia||{})};
  if(v === (ia||"")) delete cf[k]; else cf[k] = {ok:true, ia, valor:v, por:eu.id, em:new Date().toISOString()};
  ppaGravarConf(tr, cf);
}
function ppaConfirmar(trId, k){
  const tr = ppaTr(trId); if(!tr) return;
  ppaGravarConf(tr, {...(tr.conferencia||{}), [k]:{ok:true, por:eu.id, em:new Date().toISOString()}});
}
async function ppaReabrir(trId){
  const tr = ppaTr(trId); if(!tr) return;
  const v = {estado:"a conferir", conferido_por:null, conferido_em:null, texto:String(tr.texto||"").replace("(transcrito pela IA, conferido)", "(transcrito pela IA, a conferir)")};
  try{ await api(`/rest/v1/ppp_transcricoes?id=eq.${trId}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify(v)}); }
  catch(e){ return aviso("Não foi possível reabrir: tente de novo"); }
  Object.assign(tr, v); ppaRepintar(tr.cliente_id); ppaConfPintar();
}
async function ppaConcluir(trId){
  const tr = ppaTr(trId); if(!tr || ppaFaltaConferir(tr).length) return;
  try{ await api("/functions/v1/ppp_transcricao", {method:"POST", body:JSON.stringify({acao:"concluir", id:trId})}); }
  catch(e){ const m = String(e.message||e).match(/"erro":"([^"]+)"/); return aviso(`Conferência não concluída: ${m ? m[1] : e.message}`); }
  ppaReler(tr.cliente_id); fecharCaixa();
  aviso("Conferência concluída: o quadro por instância está no cartão", false);
}

// ── etapa 4: frações e linhas da matriz ───────────────────────────────────
const ppaMais1 = iso => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
function ppaDividir(a, b){
  const out = []; for(const c of PPA_CORTES) if(a<=c && b>c){ out.push([a, c]); a = ppaMais1(c); }
  out.push([a, b]); return out.filter(([x, y])=>x<=y);
}
const ppaCobre = (l, a, b) => (!l.ini || l.ini<=a) && (!l.fim || l.fim>=b);
const ppaToca = (l, a, b) => (!l.ini || l.ini<=b) && (!l.fim || l.fim>=a);
function ppaNivel(t){
  const s = ppaPlano(t), ns = (s.match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>+x.replace(",", "."));
  return {n:ns.length ? ns[0] : null, varios:ns.length>1 || /pico|variav/.test(s), sup:/superior|acima|maior|>/.test(s)};
}
// o ruído por fração, sem arredondar: "superior a 90" passa de 90; "90,00" não passa
function ppaRuido(a, b, nv, tec){
  if(nv.n==null) return ["RU-10"];
  const t = ppaPlano(tec), gt = lim => nv.n>lim || (nv.sup && nv.n>=lim);
  if(b<="1997-03-05") return gt(80) ? ["RU-01"] : [];
  if(b<="2003-11-18") return gt(90) ? ["RU-02"] : nv.n>=85 ? ["RU-03"] : [];
  if(/impacto|db\s*\(?c\)?|linear/.test(t)) return ["RU-15"];
  if(nv.varios) return ["RU-11"];
  if(nv.n===85 && !nv.sup) return ["RU-09"];
  if(!gt(85)) return [];
  if(b<="2003-12-31") return ["RU-04"];
  const nho = /nho|\bnen\b/.test(t), nr = /nr[\s-]*15/.test(t);
  if(nho && nr) return ["RU-14"]; if(nho) return ["RU-05"]; if(/q\s*=\s*5|dobra\s*(de\s*)?5/.test(t)) return ["RU-13"]; if(nr) return ["RU-06"];
  if(/pontual|instant|decibelimetro/.test(t)) return ["RU-08"]; if(/dosim/.test(t)) return ["RU-07"];
  return ["RU-10"];
}
const PPA_FORA = new Set(["Ruído","Prova","EPI","Tempo e segurado"]);
const PPA_VAZIAS = new Set("agente agentes quimico quimicos fisico fisicos biologico biologicos exposicao risco riscos nocivo nocivos outros demais avaliacao qualitativa quantitativa acima abaixo limite contato com sem para pela pelo".split(" "));
function ppaOutros(agente, a, b){
  const ps = ppaPlano(agente).split(/[^a-z0-9]+/).filter(p=>p.length>=4 && !PPA_VAZIAS.has(p));
  const ls = _ppaMz.linhas.filter(l=>!PPA_FORA.has(l.grupo) && ppaCobre(l, a, b));
  const porPalavra = ls.filter(l=>ps.some(p=>ppaPlano(`${l.id} ${l.grupo} ${l.agente} ${l.caracteristica}`).includes(p)));
  if(porPalavra.length) return porPalavra.map(l=>l.id);
  // o biológico se nomeia pelo micro-organismo ("vírus, bactérias"), que a matriz não traz: vale o grupo, sem as linhas do EPI
  return /biol|virus|bacter|fung|parasit|bacilo/.test(ppaPlano(agente)) ? ls.filter(l=>l.grupo==="Biológicos" && !/^BI-0[56]$/.test(l.id)).map(l=>l.id) : [];
}
const ppaBr = iso => fmtBarra(iso);
function ppaCruzar(tr){
  const an = tr.analise||{}, d = tr.dados||{}, fr = [], faltas = [], v = k => ppaV(tr, k);
  const hojeIso = hoje(), emissao = isoBr(v("cadastro.emissao")) || hojeIso;
  // o campo ilegível ou cortado que a conferência não corrigiu pede nova via
  ppaCampos(tr).filter(x=>x.f && /ilegível|cortado/.test(x.f.estado) && !((tr.conferencia||{})[x.k]||{}).valor)
    .forEach(x=>faltas.push(["legivel", `${PPA_ROT[x.c]||x.c}${x.i!=null ? ` do período ${x.i+1}` : ""} ${x.f.estado} na página ${x.pag}: obter cópia legível`]));
  (d.periodos||[]).forEach((_, i)=>{
    const P = c => v(`periodos.${i}.${c}`), ini = isoBr(P("inicio")), fim = isoBr(P("fim")) || emissao, ag = P("agente");
    if(!ini || !ag) return faltas.push(["agente", `Período ${i+1} sem ${!ini ? "data de início" : "agente"} legível: a fração não se calcula`]);
    const ruido = /ru[ií]do/i.test(ag), bio = /biol|virus|bacter|fung|parasit/.test(ppaPlano(ag)), nv = ppaNivel(P("intensidade"));
    const tec = [P("tecnica"), P("norma"), P("intensidade")].join(" "), epi = /^s/i.test(P("epi_eficaz")), ca = P("ca"), resp = P("responsavel");
    for(const [a, b] of ppaDividir(ini, fim)){
      const k = `${i}|${a}`, cand = (ruido ? ppaRuido(a, b, nv, tec) : ppaOutros(ag, a, b)).filter(id=>{ const l = ppaLinha(id); return l && ppaCobre(l, a, b); });
      const id = cand.length===1 ? cand[0] : (an.escolhas||{})[k] && cand.includes(an.escolhas[k]) ? an.escolhas[k] : "";
      const obst = [], toca = x => { const l = ppaLinha(x); if(l && ppaToca(l, a, b)) obst.push(x); };
      if(epi){ if(ruido) toca("RU-12"); else if(bio){ toca("BI-05"); toca("BI-06"); } else { toca("EP-01"); toca("EP-02"); } if(!ca) toca("EP-03"); }
      if(!resp) toca("PR-02");
      PPA_PROVA.forEach(([x])=>{ if((an.prova||{})[x]) toca(x); });
      toca("TS-02");
      const falta = [];
      if(/^RU-(06|07|08|10|11|13)$/.test(id)) falta.push([/^RU-(07|08|10)$/.test(id) && !/nho|nr/.test(ppaPlano(tec)) ? "tecnica" : "ruido_nen", `Falta o NEN pela NHO-01, com a jornada e a norma de medição, de ${ppaBr(a)} a ${ppaBr(b)} (${id})`]);
      if(id==="RU-14") falta.push(["tecnica", `Falta separar as normas de ${ppaBr(a)} a ${ppaBr(b)}: limite da NR-15, Anexo 1, e dosimetria pela NHO-01, com o NEN ou a jornada (${id})`]);
      if(/^QU-(02|13)$/.test(id)) falta.push(["agente", `Falta o nome e o CAS do agente químico de ${ppaBr(a)} a ${ppaBr(b)} (${id})`]);
      if(id==="QU-04") falta.push(["agente", `Falta a medição do agente pela NR-15, Anexo 11, de ${ppaBr(a)} a ${ppaBr(b)} (${id})`]);
      if(epi && !ca && obst.includes("EP-03")) falta.push(["epi_ca", `EPI eficaz “S” sem o número do CA de ${ppaBr(a)} a ${ppaBr(b)}`]);
      if(!resp) falta.push(["responsavel", `Sem responsável pelos registros ambientais de ${ppaBr(a)} a ${ppaBr(b)} (PR-02)`]);
      faltas.push(...falta);
      fr.push({k, i, a, b, agente:ag, medida:[P("intensidade"), P("tecnica")].filter(Boolean).join(" · "), cand, id,
        nota:!cand.length ? (ruido && nv.n!=null ? "nível abaixo do limite da época" : "pesquisar antes de usar") : "", obst, falta:falta.map(x=>x[1])});
    }
  });
  return {fr, faltas:faltas.filter((x, j, s)=>s.findIndex(y=>y[1]===x[1])===j)};
}
// a conferência concluída entra na retificação do PPP (F1511): os pontos que faltam e o PPP em branco
function pppConfAnalise(cliId, raiz){
  const out = [];
  for(const a of (D.anexos||[]).filter(x=>x.cliente_id===cliId && x.texto && pppEmBranco(x.texto))){
    const p = lerPppTexto(a.texto)||{}, r = soDig(p.cnpj||"").slice(0, 8);
    if(!raiz || !r || r===raiz) out.push(["em_branco", `PPP ${a.nome ? `"${a.nome}" ` : ""}em branco: sem período, agente nem responsável preenchidos`]);
  }
  if(_ppaMz && _ppaMz.linhas.length) for(const tr of pppTrDoCliente(cliId).filter(t=>t.estado==="conferido")){
    const r = soDig(ppaV(tr, "cadastro.cnpj")).slice(0, 8); if(raiz && r && r!==raiz) continue;
    out.push(...ppaCruzar(tr).faltas);
  }
  return out;
}

// ── etapa 5: o quadro por instância ───────────────────────────────────────
function ppaValor(an, id, inst){
  const c = (an.correcoes||{})[`${id}|${inst}`], l = ppaLinha(id);
  return c && !(l && l[inst]===c.valor) ? {v:c.valor, c} : {v:l ? l[inst] : "", c:null};   // a matriz nova que já traz a correção dispensa a marca
}
function ppaAtualizarChave(tr){
  const chave = `${tr.conferido_em||""}|${_ppaMz.versao}`, an = tr.analise||{};
  if(an.chave===chave) return an;
  tr.analise = {...an, chave, gerado_em:new Date().toISOString()};   // refeito: PPP, conferência ou versão da matriz mudaram
  api(`/rest/v1/ppp_transcricoes?id=eq.${tr.id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({analise:tr.analise})}).catch(()=>{});
  return tr.analise;
}
function pppQuadro(trId, casoId){
  const tr = ppaTr(trId); if(!tr || !_ppaMz) return;
  if(_ppaMz.erro || !_ppaMz.linhas.length) return aviso("A matriz de agentes não carregou: recarregue a página");
  const an = ppaAtualizarChave(tr), {fr, faltas} = ppaCruzar(tr), emp = ppaV(tr, "cadastro.empresa") || "empresa não lida";
  const rotFr = f => `${ppaBr(f.a)} a ${ppaBr(f.b)}`;
  const linhas4 = fr.map(f=>{ const sel = f.cand.length>1
      ? `<select aria-label="Linha da matriz" onchange="ppaEscolher('${tr.id}','${f.k}',this.value,'${casoId}')"><option value="">Escolha a linha</option>${f.cand.map(id=>`<option value="${id}"${id===f.id ? " selected" : ""}>${id}: ${esc(ppaLinha(id).agente)}</option>`).join("")}</select>`
      : f.id ? `${f.id}: ${esc(ppaLinha(f.id).agente)}` : `- <span class="meio-sub">${esc(f.nota)}</span>`;
    return `<tr><td>${rotFr(f)}</td><td>${esc(f.agente)}${f.medida ? `<br><span class="meio-sub">${esc(f.medida)}</span>` : ""}</td><td>${sel}</td>
      <td>${f.obst.map(id=>`<span title="${esc(ppaLinha(id).agente)} (${esc(ppaLinha(id).periodo)})">${id}</span>`).join(", ") || "-"}</td><td>${f.falta.map(esc).join("<br>") || "-"}</td></tr>`; }).join("");
  let quadros = "";
  for(let j = 0; j < fr.length; j += PPA_POR_QUADRO){
    const bl = fr.slice(j, j + PPA_POR_QUADRO);
    quadros += `<table class="ppa-q"><thead><tr><th>Instância</th>${bl.map(f=>`<th>${rotFr(f)}<br><span class="meio-sub">${esc(f.agente)}${f.id ? ` · ${f.id}` : ""}</span></th>`).join("")}</tr></thead><tbody>
      ${PPA_INST.map(([x, n])=>`<tr><th scope="row">${n}</th>${bl.map(f=>{ if(!f.id) return `<td title="pesquisar antes de usar">-</td>`;
        const {v, c} = ppaValor(an, f.id, x);
        return `<td><button type="button" class="ppa-cel ppa-${ppaPlano(v).replace(/\s+/g, "-")}${c ? " ppa-corr" : ""}" onclick="ppaCorrigirCel('${tr.id}','${f.id}','${x}','${casoId}')"
          title="${c ? `Corrigida: ${esc(c.motivo)} (${esc(c.fonte)})` : "Corrigir esta célula"}">${PPA_CEL[v]||esc(v)}${c ? " *" : ""}</button></td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
  }
  const ids = [...new Set(fr.map(f=>f.id).filter(Boolean))];
  const motivos = ids.map(id=>{ const dc = PPA_INST.filter(([x])=>/DIVERGE|CONDICIONAL/.test(ppaValor(an, id, x).v)).map(([x, n])=>`${n}: ${PPA_CEL[ppaValor(an, id, x).v]}`);
    return dc.length ? `<li><b>${id}</b> (${dc.join("; ")}). ${esc(ppaLinha(id).fundamento)} <span class="meio-sub">Providência: ${esc(ppaLinha(id).providencia)}</span></li>` : ""; }).join("");
  const obsts = [...new Set(fr.flatMap(f=>f.obst))].map(id=>{ const l = ppaLinha(id);
    return `<li><b>${id}</b>, ${esc(l.agente)} (${esc(l.periodo)}): ${PPA_INST.map(([x, n])=>`${n} ${PPA_CEL[ppaValor(an, id, x).v]||""}`).join(" · ")}</li>`; }).join("");
  const corr = (_ppaMz.correcoes||[]).map(c=>`<li><b>${esc(c.linha_id)}</b>, ${esc((PPA_INST.find(([x])=>x===c.instancia)||[, c.instancia])[1])}: ${PPA_CEL[c.valor_matriz]||esc(c.valor_matriz)} para ${PPA_CEL[c.valor_proposto]||esc(c.valor_proposto)}. ${esc(c.motivo)} <span class="meio-sub">Fonte: ${esc(c.fonte)}</span> <button type="button" class="btn-mini" onclick="ppaCorrecaoFeita('${c.id}','${tr.id}','${casoId}')" title="A matriz do repositório já foi corrigida: sai da lista">Feita</button></li>`).join("");
  const vicios = faltas.length ? `<ul class="ppp-canais">${faltas.map(([, t])=>`<li>${esc(t)}</li>`).join("")}</ul><button type="button" class="btn-mini" onclick="fecharCaixa();pppAbrir('${tr.cliente_id}','${casoId}')" title="Abrir a carta de retificação; os vícios aparecem na conferência automática">Pedir retificação</button>` : `<p class="meio-sub">Nada a pedir na retificação do PPP.</p>`;
  caixa(`<div class="exp-tela ppa-tela"><h3 style="margin:0 0 4px">PPP de ${esc(emp)}: posição de cada instância por período</h3>
    <p class="ppa-frase">${ppaMelhor(tr, fr)}</p>
    <fieldset class="ppa-prova"><legend>Situação da prova</legend>${PPA_PROVA.map(([id, r])=>`<label class="ppp-chk"><input type="checkbox" ${(an.prova||{})[id] ? "checked" : ""} onchange="ppaProva('${tr.id}','${id}',this.checked,'${casoId}')"> ${r} (${id})</label>`).join("")}</fieldset>
    <p class="gd-esp">Frações e linhas da matriz</p>
    <table class="ppa-q ppa-fr"><thead><tr><th>Fração</th><th>Agente e medida</th><th>Linha da matriz</th><th>Obstáculo</th><th>Falta para fechar a linha</th></tr></thead><tbody>${linhas4}</tbody></table>
    <p class="gd-esp">Tempo especial por instância</p>${quadros || `<p class="meio-sub">Sem fração calculada.</p>`}
    ${motivos ? `<p class="gd-esp">Por que diverge ou depende de condição</p><ul class="ppp-canais">${motivos}</ul>` : ""}
    ${obsts ? `<p class="gd-esp">Obstáculos</p><ul class="ppp-canais">${obsts}</ul>` : ""}
    <p class="gd-esp">Vícios para a retificação do PPP</p>${vicios}
    ${corr ? `<p class="gd-esp">Correções da matriz a fazer</p><ul class="ppp-canais">${corr}</ul>` : ""}
    <p class="meio-sub ppa-rod">Matriz de agentes, versão ${esc(_ppaMz.versao)}, carregada em ${fmtTS(_ppaMz.carregada_em)} · quadro gerado em ${fmtTS(an.gerado_em)}. Interno: não vai à peça, ao requerimento nem à mensagem ao cliente.</p>
    <div class="ppa-rodape"><span></span><button type="button" class="btn-mini forte" onclick="ppaGravarAnalise('${tr.id}','${casoId}')">Gravar análise</button></div></div>`);
}
async function ppaCorrecaoFeita(id, trId, casoId){
  const grava = feita => api(`/rest/v1/matriz_correcoes?id=eq.${id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({feita})});
  const c = _ppaMz.correcoes.find(x=>x.id===id); if(!c) return;
  try{ await grava(true); }catch(e){ return aviso("Não foi possível guardar: tente de novo"); }
  _ppaMz.correcoes = _ppaMz.correcoes.filter(x=>x!==c); pppQuadro(trId, casoId);
  avisoDesfazer("Correção retirada da lista", async ()=>{ await grava(false); _ppaMz.correcoes.push(c); }, 30000);
}
async function ppaGravarAn(tr, an, casoId){
  const antes = tr.analise; tr.analise = an;
  try{ await api(`/rest/v1/ppp_transcricoes?id=eq.${tr.id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({analise:an})}); }
  catch(e){ tr.analise = antes; aviso("Não foi possível guardar: tente de novo"); }
  pppQuadro(tr.id, casoId);
}
function ppaEscolher(trId, k, id, casoId){ const tr = ppaTr(trId); if(tr) ppaGravarAn(tr, {...(tr.analise||{}), escolhas:{...((tr.analise||{}).escolhas||{}), [k]:id}}, casoId); }
function ppaProva(trId, id, ligado, casoId){ const tr = ppaTr(trId); if(tr) ppaGravarAn(tr, {...(tr.analise||{}), prova:{...((tr.analise||{}).prova||{}), [id]:ligado}}, casoId); }
function ppaCorrigirCel(trId, id, inst, casoId){
  const tr = ppaTr(trId), l = ppaLinha(id); if(!tr || !l) return;
  const atual = ppaValor(tr.analise||{}, id, inst);
  caixa(`<h3 style="margin:0 0 8px">Corrigir a célula ${esc(id)}, ${esc(PPA_INST.find(([x])=>x===inst)[1])}</h3>
    <p class="meio-sub">Na matriz: ${PPA_CEL[l[inst]]||esc(l[inst])}. A correção vale neste quadro e entra na lista "Correções da matriz a fazer"; a matriz do repositório não muda pelo CRM.</p>
    <label class="ppa-cp">Valor correto<select id="ppa-cv-v">${Object.entries(PPA_CEL).map(([v, r])=>`<option value="${v}"${v===atual.v ? " selected" : ""}>${r}</option>`).join("")}</select></label>
    <label class="ppa-cp">Motivo<input id="ppa-cv-m" placeholder="sem dado do cliente" value="${esc((atual.c||{}).motivo||"")}"></label>
    <label class="ppa-cp">Fonte<input id="ppa-cv-f" placeholder="norma, acórdão ou enunciado conferido" value="${esc((atual.c||{}).fonte||"")}"></label>
    <div class="ppa-rodape"><button type="button" class="btn-mini" onclick="pppQuadro('${trId}','${casoId}')">Voltar</button>
      <button type="button" class="btn-mini forte" onclick="ppaGravarCel('${trId}','${id}','${inst}','${casoId}')">Gravar correção</button></div>`);
}
async function ppaGravarCel(trId, id, inst, casoId){
  const tr = ppaTr(trId), l = ppaLinha(id); if(!tr || !l) return;
  const valor = document.getElementById("ppa-cv-v").value, motivo = document.getElementById("ppa-cv-m").value.trim(), fonte = document.getElementById("ppa-cv-f").value.trim();
  if(!motivo || !fonte) return aviso("Informe o motivo e a fonte da correção");
  try{
    const [c] = await api("/rest/v1/matriz_correcoes", {method:"POST", headers:{Prefer:"return=representation"},
      body:JSON.stringify({linha_id:id, instancia:inst, valor_matriz:l[inst], valor_proposto:valor, motivo, fonte, versao:_ppaMz.versao, autor_id:eu.id})}) || [];
    if(c) _ppaMz.correcoes.push(c);
  }catch(e){ return aviso("Não foi possível gravar a correção: tente de novo"); }
  ppaGravarAn(tr, {...(tr.analise||{}), correcoes:{...((tr.analise||{}).correcoes||{}), [`${id}|${inst}`]:{valor, motivo, fonte, por:eu.id, em:new Date().toISOString()}}}, casoId);
}
// o texto gravado em analises_ia, pelo mesmo caminho do registrar_analise (hash do texto, sem duplicar)
function ppaTexto(tr){
  const an = tr.analise||{}, {fr, faltas} = ppaCruzar(tr), emp = ppaV(tr, "cadastro.empresa") || "empresa não lida";
  const rot = f => `${ppaBr(f.a)} a ${ppaBr(f.b)}, ${f.agente}${f.id ? ` (${f.id})` : ""}`;
  const ls = [`PPP de ${emp}, conferido em ${fmtTS(tr.conferido_em)}. Matriz de agentes, versão ${_ppaMz.versao}; quadro gerado em ${fmtTS(an.gerado_em)}.`, ""];
  for(const f of fr){
    ls.push(`Fração ${rot(f)}${f.medida ? `; ${f.medida}` : ""}.`);
    ls.push(f.id ? PPA_INST.map(([x, n])=>{ const {v, c} = ppaValor(an, f.id, x); return `${n}: ${PPA_CEL[v]||v}${c ? ` (célula corrigida: ${c.motivo}; fonte: ${c.fonte})` : ""}`; }).join("; ") + "."
      : `Sem linha na matriz: ${f.nota}.`);
    if(f.obst.length) ls.push(`Obstáculo: ${f.obst.map(id=>`${id}, ${ppaLinha(id).agente}`).join("; ")}.`);
    ls.push("");
  }
  if(faltas.length) ls.push("Vícios para a retificação do PPP:", ...faltas.map(([, t])=>`- ${t}`));
  return ls.join("\n").trim();
}
async function ppaGravarAnalise(trId, casoId){
  const tr = ppaTr(trId), k = D.casoPorId.get(casoId); if(!tr || !k) return;
  const texto = ppaTexto(tr), emp = ppaV(tr, "cadastro.empresa") || "empresa não lida";
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)))].map(b=>b.toString(16).padStart(2, "0")).join("");
  try{
    await api("/rest/v1/analises_ia", {method:"POST", headers:{Prefer:"return=minimal"},
      body:JSON.stringify({cliente_id:k.cliente_id, caso_id:k.id, titulo:`PPP de ${emp}: posição de cada instância por período`, texto, projeto:"CRM", hash, autor_id:eu.id})});
  }catch(e){ if(e.status===409) return aviso("Esta análise já está gravada, sem mudança", false); return aviso("Não foi possível gravar a análise: tente de novo"); }
  if(typeof _anIa!=="undefined") _anIa.delete(k.cliente_id);
  fecharCaixa(); repintaExt(k);
  aviso("Análise gravada no cartão Análises", false);
}
