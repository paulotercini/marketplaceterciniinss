// ════════════════════════════════════════════════════════════════════════
// F1580 · ANÁLISE DO PPP POR INSTÂNCIA (pedido do Paulo, 30.12.2026)
// ════════════════════════════════════════════════════════════════════════
// Etapa 2: a rotina do Claude (assinatura, sem a API) lê sozinha os PPPs da fila (view ppp_fila, F1586); o PPP com
// texto e sem período, agente nem responsável é marcado "PPP em branco", sem leitura. Etapa 3: a conferência mostra a página ao lado
// dos campos dela; datas, intensidade e técnica de cada período se confirmam uma a uma, o resto em bloco, e a correção guarda o
// valor da IA, o corrigido, quem e quando. Etapa 4: cada período se divide nas datas de corte e cada fração busca as linhas da
// matriz de agentes (regra do tabela_caso.py: a linha tem de cobrir a fração inteira). Etapa 5: o quadro "Tempo especial por
// instância", com a correção de célula (motivo e fonte) e o Gravar análise. Interno: não vai ao portal do cliente.
const PPA_INST = [["inss","INSS"],["crps","CRPS"],["catanduva","Catanduva (Vara e JEF)"],["recursais_sp","Turmas Recursais"],["tnu_stj_stf","TNU, STJ e STF"],["trf3","TRF3"]];
const PPA_CEL = {"ACEITA":"Aceita", "NEGA":"Nega", "DIVERGE":"Diverge", "CONDICIONAL":"Exige prova", "NÃO LOCALIZADO":"Não localizado"};
const PPA_CORTES = ["1997-03-05","2003-11-18","2003-12-31","2019-11-13","2022-12-31"];
// marcos que apenas alguns agentes têm: a fração se divide neles e volta a se unir quando nada muda (categoria profissional; dispensa do
// responsável, IN 128, art. 281, § 4º-A; EPI; cancerígeno, Decreto 10.410/2020)
const PPA_MARCOS = ["1995-04-28","1996-10-13","1998-12-02","2020-06-30"];
const PPA_POR_QUADRO = 4;   // como o tabela_caso.py: quatro frações por quadro
const PPA_ROT = {empresa:"Empresa", cnpj:"CNPJ", admissao:"Admissão", emissao:"Data de emissão", representante_legal:"Representante legal", observacoes:"Observações do PPP",
  inicio:"Início", fim:"Fim", setor:"Setor", cargo:"Cargo", funcao:"Função", cbo:"CBO", gfip:"Código GFIP (13.7)", atividades:"Atividades",
  agente:"Agente", intensidade:"Intensidade", tecnica:"Técnica", norma:"Norma citada", epc_eficaz:"EPC eficaz", epi_eficaz:"EPI eficaz", ca:"CA dos EPI", epi_requisitos:"Requisitos do EPI (15.9)",
  responsavel:"Responsável (seção 16)", conselho:"Conselho", responsavel_periodo:"Período do responsável"};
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
  const novo = {carregando:true, itens:(m||{}).itens||[], fila:(m||{}).fila||new Set(), em:Date.now(), lida:!!(m && m.lida)}; _ppaTr.set(cliId, novo);
  Promise.all([todas("ppp_transcricoes", `select=*&cliente_id=eq.${cliId}&order=criado_em`), ppaMatriz(), api(`/rest/v1/ppp_fila?select=id&cliente_id=eq.${cliId}`).catch(()=>[])])
    .then(([it, , f])=>{ novo.itens = it||[]; novo.fila = new Set((f||[]).map(x=>x.id)); }, ()=>{ novo.erro = true; })
    .then(()=>{ novo.carregando = false; novo.lida = true; ppaRepintar(cliId); });
  return novo;
}
function ppaRepintar(cliId){
  // a leitura chega depois da pintura: o dossiê, a contagem e a retificação se refazem com ela, sem tirar o cursor de quem escreve
  if(clienteAberto===cliId && pppTrDoCliente(cliId).length && !document.querySelector("#detalhe :is(input,textarea,select,[contenteditable]):focus")) return repintarFicha();
  ppaSlots(cliId);
}
function ppaSlots(cliId){
  document.querySelectorAll(".ppa-slot").forEach(el=>{ const k = ppaCasoPa(el.dataset.cli, el.dataset.caso); if(k.cliente_id && (!cliId || k.cliente_id===cliId)) el.innerHTML = ppaCartao(k, !!el.dataset.pa); });
}
const ppaReler = cliId => { _ppaLidos.em = 0; const m = _ppaTr.get(cliId); if(m) m.em = 0; ppaCarregar(cliId); };
// fontesDoDossie, a retificação do PPP e o pacote do Claude; a leitura do documento oculto ou apagado não conta
function pppTrDoCliente(cliId){
  const ids = new Set((D.anexos||[]).filter(a=>a.cliente_id===cliId && !a.oculto && ppaEhPpp(a)).map(a=>a.id)); if(!ids.size) return [];
  return ppaCarregar(cliId).itens.filter(t=>t.texto && ids.has(t.anexo_id));
}
const ppaTr = id => { for(const m of _ppaTr.values()){ const t = (m.itens||[]).find(x=>x.id===id); if(t) return t; } return null; };
const ppaLinha = id => ((_ppaMz||{}).linhas||[]).find(l=>l.id===id) || null;

// F1586 · a leitura automática corre sem ninguém na tela: em Novidades, os clientes com PPP em que as duas leituras divergem
let _ppaLidos = {em:0, ls:[]};
function secaoPppConferir(){
  if(Date.now()-_ppaLidos.em > 3e5){ _ppaLidos.em = Date.now();
    todas("ppp_transcricoes", "select=anexo_id,cliente_id&estado=eq.a%20conferir&divergencias=not.is.null&order=criado_em").then(ls=>{ _ppaLidos.ls = ls||[]; if(visao==="novidades" && _ppaLidos.ls.length) render(); }, ()=>{}); }
  const n = new Map(); for(const t of _ppaLidos.ls) if(D.cliPorId.has(t.cliente_id)) n.set(t.cliente_id, (n.get(t.cliente_id)||0) + 1);
  if(!n.size) return "";
  const tot = [...n.values()].reduce((a, b)=>a + b, 0);
  return `<details class="docs-novos"${window._ppaConfAberto ? " open" : ""} ontoggle="window._ppaConfAberto=this.open"><summary class="secao">PPP com divergência a decidir (${tot}, ${n.size} cliente${n.size>1 ? "s" : ""})</summary>${[...n].map(([id, q])=>
    `<div class="nov"><div class="nov-corpo"><div class="nov-cli" data-cli="${esc(id)}"><span class="nov-nome">${esc(D.cliPorId.get(id).nome)}</span></div><div class="nov-txt">${q} PPP${q>1 ? "s" : ""} no cartão Tempo especial</div></div></div>`).join("")}</details>`;
}

// ── os PPPs do caso e o PPP em branco ─────────────────────────────────────
const ppaEhPdf = a => /pdf/i.test(a.tipo||"") || /\.pdf$/i.test(a.nome||"");
const PPA_NOME = /(^|[^a-zà-ú])ppp(?![a-zà-ú])|profissiogr/i;   // "PPP_empresa.pdf" também: o \b não separa o sublinhado
// F1593 · o título no começo do texto, como na fila (ppp_fila): o processo ou a petição que apenas cita o PPP não é o PPP
const ppaSep = a => /^separado em/.test(a.ppp_nao_lido||"");   // F1594 · o arquivo que reunia vários PPPs: valem os PDFs gerados, um por PPP
const ppaEhPpp = a => ppaEhPdf(a) && !ppaSep(a) && (PPA_NOME.test(a.nome||"") || PPA_CAB.test((a.texto||"").slice(0, 400)));
// o tempo especial interessa à aposentadoria (menos a por incapacidade) e à revisão; o caso ainda sem espécie também conta
const ppaEspTxt = k => { const e = (k.precaso||{}).especie; return semAcento([especieDoCaso(k), (ESPECIES.find(x=>x[0]===e)||[])[1] || e || ""].join(" ")).toLowerCase().trim(); };
function ppaEspecie(k){
  const t = ppaEspTxt(k);
  return !t || /revis|tempo especial|^especial/.test(t) || (/aposentadoria/.test(t) && !/incapacidade|invalidez/.test(t));
}
// ligado (true) ou desligado (false) à mão pelo botão Especial; undefined segue a espécie e os documentos
const ppaMao = k => (trilhaDe(k).cartoes||{}).ppp;
const ppaVisivel = k => { const m = ppaMao(k); return m!==undefined ? m : !!ppaDocs(k).length || !!pppCartaoCaso(k); };
const botaoEspecial = k => { const on = ppaVisivel(k); return `<button type="button" class="btn-mini bt-especial${on ? " on" : ""}" data-caso="${k.id}" aria-pressed="${on}" onclick="alternarEspecial('${k.id}')" title="${on ? "Desligar o cartão Tempo especial: sai da tela, os dados ficam" : "Ligar o cartão Tempo especial neste caso"}">Especial</button>`; };
const alternarEspecial = id => { const k = D.casoPorId.get(id); return k && definirCartao(id, "ppp", !ppaVisivel(k), true); };
// noutra espécie, vale apenas o PPP guardado no próprio caso, e não o que está solto na ficha do cliente
function ppaDocs(k){
  const solto = ppaMao(k)===true || ppaEspecie(k);
  return (D.anexos||[]).filter(a=>a.cliente_id===k.cliente_id && (k.semCaso || (a.caso_id ? a.caso_id===k.id : solto)) && !a.oculto && ppaEhPpp(a));
}
// o PPP eletrônico com texto e com os campos vazios: o leitor devolve só os títulos. É vício, sem chamar a IA
function pppEmBranco(t){
  if(!PPA_CAB.test(t||"")) return false;
  const p = lerPppTexto(t);
  // F1593 · o PDF digitalizado traz "à" entre as datas, ou as datas fora de ordem: com cinco datas, há dado preenchido (mesma regra em ppp_fila)
  return !!p && !p.riscos.length && p.resp!=="sim" && !/\d{2}\/\d{2}\/\d{4}\s+[aà](?=\s|$)/.test(t) && (t.match(/\d{2}\/\d{2}\/\d{4}/g)||[]).length<5;
}
// a página que falta: a leitura informa; no PPP com texto e sem leitura, vale a numeração impressa ("Página 1 de 3")
function ppaFaltaPagina(a, tr){
  if(tr) return ((tr.conferencia||{}).completo||{}).ok ? "" : (tr.dados||{}).falta_pagina || "";
  const ns = [...String((a||{}).texto||"").matchAll(/p[áa]g(?:ina)?\.?:?\s*(\d{1,2})\s*(?:de|\/)\s*(\d{1,2})(?!\d|\/)/gi)].map(m=>[+m[1], +m[2]]), tot = ns.length ? ns[0][1] : 0;
  if(tot<2 || ns.some(([, t])=>t!==tot) || a.paginas>=tot) return "";
  const f = Array.from({length:tot}, (_, i)=>i+1).filter(n=>!ns.some(([x])=>x===n));
  return f.length ? `página${f.length>1 ? "s" : ""} ${f.join(", ").replace(/, (\d+)$/, " e $1")} de ${tot}` : "";
}
const ppaAvisoPagina = (a, tr, bt) => { const f = ppaFaltaPagina(a, tr); return f ? `<p class="ppa-falta" role="note"><b>Falta página do PPP</b>: ${esc(f.replace(/\.$/, ""))}. ${bt ? `Obtenha a página e anexe o PPP de novo.${tr ? ` <button type="button" class="btn-mini" onclick="ppaCompleto('${tr.id}')" title="Conferi o documento: não falta página">Está completo</button>` : ""}` : "O quadro considera apenas as páginas existentes."}</p>` : ""; };
async function ppaCompleto(trId){
  const tr = ppaTr(trId); if(!tr) return;
  const v = {conferencia:{...(tr.conferencia||{}), completo:{ok:true, por:eu.id, em:new Date().toISOString()}}, texto:String(tr.texto||"").replace(/ · Falta página: .*/, "")};
  try{ await api(`/rest/v1/ppp_transcricoes?id=eq.${trId}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify(v)}); }
  catch(e){ return aviso("Não foi possível guardar: tente de novo"); }
  Object.assign(tr, v); ppaRepintar(tr.cliente_id);
  if(document.querySelector(`#modal .ppa-tela[data-conf="${trId}"]`)) ppaConfPintar();
}
const ppaDigitalizado = a => String(a.texto||"").trim().length < 50;

// F1586 · a rotina roda em dias úteis; Ler agora põe o documento no início da fila e inicia a leitura na hora, para o cliente que
// está no atendimento. A leitura anterior vale até a nova chegar
const PPA_ROTINA = "O Claude lê os PPPs em dias úteis, às 7h, 10h, 13h e 16h";
const _ppaAgora = new Map();   // documento → hora em que a leitura começou, enquanto esta tela espera
async function pppAgora(anexoId){
  const a = (D.anexos||[]).find(x=>x.id===anexoId); if(!a || _ppaAgora.has(anexoId)) return;
  if(((_ppaTr.get(a.cliente_id)||{}).itens||[]).some(t=>t.anexo_id===anexoId)
    && !await confirmar(`Ler de novo o PPP "${a.nome}"? Quando a nova leitura chegar, a anterior, com a conferência e as correções dela, será substituída.`)) return;
  if(_ppaAgora.has(anexoId)) return;
  _ppaAgora.set(anexoId, new Date()); ppaRepintar(a.cliente_id);
  let r;
  try{ r = await api("/functions/v1/ppp_transcricao", {method:"POST", body:JSON.stringify({acao:"agora", anexo_id:anexoId})}); a.ppp_nao_lido = null; }
  catch(e){ _ppaAgora.delete(anexoId); ppaRepintar(a.cliente_id); return aviso("Leitura não iniciada: " + e.message); }
  if(!r || !r.iniciada){ _ppaAgora.delete(anexoId); ppaReler(a.cliente_id); return aviso(`A leitura não começou agora. O PPP ficou em primeiro lugar na fila. ${PPA_ROTINA}.`); }
  aviso("Leitura iniciada. O cartão avisa quando ela terminar.", false);
  ppaEsperar(a, 40);
}
async function pppSegunda(trId){
  const tr = ppaTr(trId), a = tr && (D.anexos||[]).find(x=>x.id===tr.anexo_id); if(!a || _ppaAgora.has(a.id)) return;
  _ppaAgora.set(a.id, new Date()); ppaRepintar(a.cliente_id);
  let r;
  try{ r = await api("/functions/v1/ppp_transcricao", {method:"POST", body:JSON.stringify({acao:"segunda", id:trId})}); }
  catch(e){ _ppaAgora.delete(a.id); ppaReler(a.cliente_id); return aviso("Segunda leitura não iniciada: " + e.message); }
  if(!r || !r.iniciada){ _ppaAgora.delete(a.id); ppaRepintar(a.cliente_id); return aviso(`A segunda leitura não começou agora. O PPP ficou em primeiro lugar na fila. ${PPA_ROTINA}.`); }
  aviso("Segunda leitura iniciada. O cartão avisa quando ela terminar.", false);
  ppaEsperar(a, 40, "ppp_segunda_fila");
}
// confere a cada 30 s, por até 20 minutos, se o documento saiu da fila (lido, ou não lido com o motivo)
function ppaEsperar(a, faltam, vista="ppp_fila"){
  setTimeout(async ()=>{
    const f = await api(`/rest/v1/${vista}?select=id&id=eq.${a.id}`).catch(()=>null);
    if((!f || f.length) && faltam > 1) return ppaEsperar(a, faltam-1, vista);
    _ppaAgora.delete(a.id);
    if(!f || f.length){ ppaReler(a.cliente_id); return aviso(`A leitura do PPP "${a.nome}" ainda não terminou. Ele continua na fila.`); }
    const [n] = await api(`/rest/v1/anexos?select=ppp_nao_lido&id=eq.${a.id}`).catch(()=>[]) || [];
    a.ppp_nao_lido = n ? n.ppp_nao_lido : null;
    if(ppaSep(a)){   // os PDFs gerados entram no cartão e são acompanhados até a leitura
      const nv = await api(`/rest/v1/anexos?select=*&caminho=like.${encodeURIComponent(`${a.cliente_id}/${a.id}-*`)}`).catch(()=>[]) || [];
      for(const x of nv){ if(!(D.anexos||[]).some(y=>y.id===x.id)) (D.anexos = D.anexos||[]).unshift(x); if(!_ppaAgora.has(x.id)){ _ppaAgora.set(x.id, new Date()); ppaEsperar(x, 40); } }
      ppaReler(a.cliente_id); return aviso(`"${a.nome}" foi ${a.ppp_nao_lido}. A leitura de cada um continua.`, false);
    }
    ppaReler(a.cliente_id);
    const [t] = a.ppp_nao_lido ? [] : await api(`/rest/v1/ppp_transcricoes?select=*&anexo_id=eq.${a.id}`).catch(()=>[]) || [], falta = t ? ppaFaltaPagina(a, t) : "", dv = t && t.divergencias ? ppaDiverge(t).length : 0;
    // o PPP lido na hora recebe em seguida a segunda leitura
    if(t && !t.segunda && t.segunda_pedida_em && t.estado!=="conferido"){ _ppaAgora.set(a.id, new Date()); ppaRepintar(a.cliente_id); ppaEsperar(a, 40, "ppp_segunda_fila"); }
    aviso(a.ppp_nao_lido ? `PPP "${a.nome}" não lido: ${a.ppp_nao_lido}` : falta ? `PPP "${a.nome}" lido, com página faltante: ${falta}` : t && t.estado==="conferido" ? `PPP "${a.nome}" conferido: as duas leituras coincidem` : dv ? `PPP "${a.nome}": ${dv} ${dv>1 ? "pontos" : "ponto"} a decidir` : `PPP "${a.nome}" lido. A segunda leitura começa em seguida`, false);
  }, 30000);
}

// ── F1584 · o PPP em vários arquivos (fotos do WhatsApp, PDFs avulsos): as páginas escolhidas viram um PDF do caso ──
// a foto é lida do CRM (zap_mensagens.midia_url), e não da cópia no Drive; a que está só na pasta entra pelo botão Computador
let _ppaR = null;
const PPA_R_LOTE = 40;
// F1594 · Anexar PPP: qualquer arquivo do computador, do Drive, do WhatsApp ou já guardado na ficha, e a leitura começa na hora (Paulo, 30.12.2026)
const pppBotaoReunir = (k, pa) => podeGravarCaso() && (pa || ppaMao(k)===true || ppaEspecie(k) || ppaDocs(k).length)
  ? `<button type="button" onclick="pppReunir('${k.id}'${pa ? `,'${k.cliente_id}'` : ""})" title="Escolher o PPP no computador, no Drive, no WhatsApp ou nos arquivos do cliente e iniciar a leitura">Anexar PPP</button>` : "";
async function pppReunir(casoId, paCli){
  const k = ppaCasoPa(paCli, casoId); if(!k.cliente_id || !podeGravarCaso()) return;
  const r = _ppaR = {casoId:k.id||null, cliId:k.cliente_id, q:"", itens:[], sel:[], ate:PPA_R_LOTE, estado:"", lendo:true};
  caixa(`<div class="exp-tela ppa-tela ppa-reunir"><h3 style="margin:0 0 8px">Anexar PPP</h3>
    <p class="meio-sub" style="margin:0 0 8px">Escolha o arquivo do PPP. Se o PPP estiver em vários, clique na ordem das páginas: eles formam um só PDF.</p>
    <div class="ppa-barra"><input type="file" id="ppa-r-arq" accept="image/*,application/pdf" multiple hidden onchange="ppaRArquivos(this)">
      <button type="button" class="btn-mini" onclick="document.getElementById('ppa-r-arq').click()" title="Escolher fotos ou PDFs no computador ou na pasta do cliente no Drive">Computador ou Drive</button>
      <input type="search" id="ppa-r-q" placeholder="Buscar pelo nome" aria-label="Buscar pelo nome do arquivo" autocomplete="off" oninput="_ppaR.q=this.value;ppaRPintar()"></div>
    <div class="ppa-r-itens"></div>
    <div class="ppa-rodape"><label class="ppa-cp">Empresa do PPP (opcional)<input id="ppa-r-emp" maxlength="60"></label>
      <button type="button" class="btn-mini forte" id="ppa-r-ok" disabled onclick="ppaRGravar()">Anexar</button></div></div>`);
  ppaRPintar();
  const docs = (D.anexos||[]).filter(a=>a.cliente_id===k.cliente_id && !a.oculto && a.caminho && (/^image\//.test(a.tipo||"") || ppaEhPdf(a)))
    .map(a=>({id:a.id, fim:!(/^image\//.test(a.tipo||"") || ppaEhPpp(a) || PPA_CAB.test(a.texto||"")), nome:a.nome||"Arquivo", em:a.criado_em, caminho:a.caminho, mime:a.tipo||"application/pdf"}));
  let zap = [];
  try{
    const cs = await todas("zap_conversas", `select=id&cliente_id=eq.${k.cliente_id}`);
    if(cs.length) zap = (await todas("zap_mensagens", `select=id,tipo,texto,midia_url,midia_nome,midia_mime,momento,apagada_em&conversa_id=in.(${cs.map(c=>c.id).join(",")})&direcao=eq.entrada&tipo=in.(imagem,documento)&midia_url=not.is.null&order=momento.desc`))
      .filter(m=>!m.apagada_em && (m.tipo==="imagem" || /^image\/|pdf/.test(m.midia_mime||"")))
      .map(m=>({id:m.id, nome:m.tipo==="imagem" ? m.texto||"Foto" : m.midia_nome||"Documento", em:m.momento, caminho:m.midia_url, mime:m.midia_mime||"image/jpeg"}));
  }catch(e){ r.estado = "Não foi possível carregar as fotos do WhatsApp. Feche e abra de novo, ou use o botão Computador ou Drive."; }
  r.lendo = false;
  const vistos = new Set();
  const dia = x => fmtTS(x.em).slice(0, 10), todos = [...zap, ...docs].filter(x=>!vistos.has(x.caminho) && vistos.add(x.caminho)).sort((a, b)=>a.em<b.em ? 1 : -1);
  // o dia mais recente primeiro e, no mesmo dia, na ordem do envio: é a ordem em que o cliente fotografou
  const dias = new Map(); for(const x of todos){ const d = dia(x); (dias.get(d) || dias.set(d, []).get(d)).unshift(x); }
  const l = [...dias.values()].flat(); r.itens.push(...l.filter(x=>!x.fim), ...l.filter(x=>x.fim));   // o PDF que não menciona o PPP fica no fim da lista
  if(_ppaR===r) ppaRPintar();
}
const ppaRPdf = x => /pdf/i.test(x.mime);
function ppaRPintar(){
  const r = _ppaR, cx = document.querySelector("#modal .ppa-r-itens"); if(!r || !cx) return;
  const q = dsa(r.q||"").trim(), ach = q ? r.itens.filter(x=>dsa(x.nome).includes(q) || r.sel.includes(x.id)) : r.itens, vis = ach.filter((x, i)=>i<r.ate || r.sel.includes(x.id));
  cx.innerHTML = vis.map(x=>`<div class="ppa-r-it" data-r="${esc(x.id)}"><button type="button" class="ppa-r-foto" aria-pressed="false" onclick="ppaRMarcar('${esc(x.id)}')">
      ${x.mini ? `<img src="${x.mini}" alt="">` : ppaRPdf(x) ? `<span class="ppa-r-pdf">PDF</span>` : `<img class="zap-mini" data-mini="${esc(x.caminho)}" alt="">`}<b class="ppa-r-n"></b>
      <span class="ppa-r-nome">${esc(x.nome)}</span><span class="meio-sub">${x.em ? fmtTS(x.em) : "do computador"}</span></button>
      <span class="ppa-ind"><button type="button" class="btn-mini" onclick="ppaRVer('${esc(x.id)}')" title="Abrir em tamanho real">Ver</button><button type="button" class="btn-mini" onclick="ppaRGirar('${esc(x.id)}')" title="Girar 90 graus">Girar</button></span>
      ${ppaRPdf(x) ? `<label class="ppa-cp">Páginas<input value="${esc(x.pgs||"")}" placeholder="todas" title="Apenas algumas páginas do PDF, por exemplo 1-4, 7" oninput="_ppaR.itens.find(i=>i.id==='${esc(x.id)}').pgs=this.value"></label>` : ""}</div>`).join("")
    + (ach.length>vis.length ? `<button type="button" class="btn-mini" onclick="_ppaR.ate+=PPA_R_LOTE;ppaRPintar()">Mostrar mais ${Math.min(PPA_R_LOTE, ach.length - vis.length)}</button>` : "")
    + (r.lendo ? esqueletoLinhas(4, "Carregando as fotos do WhatsApp") : r.estado || !ach.length ? `<p class="meio-sub" role="status">${esc(r.estado || (q ? "Nenhum arquivo com esse nome." : "Nenhuma foto nem PDF deste cliente no CRM. Use o botão Computador ou Drive."))}</p>` : "");
  ppaRSel(); carregarMinis(cx);
}
function ppaRSel(){
  const r = _ppaR; if(!r) return;
  document.querySelectorAll("#modal .ppa-r-it").forEach(el=>{
    const x = r.itens.find(i=>i.id===el.dataset.r), n = r.sel.indexOf(x.id) + 1, b = el.querySelector(".ppa-r-foto"), im = el.querySelector("img");
    b.setAttribute("aria-pressed", String(!!n)); b.setAttribute("aria-label", `${x.nome}${n ? `, ordem ${n}` : ""}`); el.querySelector(".ppa-r-n").textContent = n || "";
    if(im) im.style.transform = x.giro ? `rotate(${x.giro}deg)` : "";
  });
  const ok = document.getElementById("ppa-r-ok"); if(ok && !r.gravando){ ok.disabled = !r.sel.length; ok.textContent = r.sel.length>1 ? `Anexar ${r.sel.length} em um PDF` : "Anexar"; }
}
function ppaRMarcar(id){
  const r = _ppaR; if(!r || r.gravando) return;
  if(r.sel.includes(id)) r.sel = r.sel.filter(x=>x!==id); else { r.sel.push(id); ppaRMini(r.itens.find(x=>x.id===id)); }
  ppaRSel();
}
function ppaRGirar(id){ const x = _ppaR && !_ppaR.gravando && _ppaR.itens.find(i=>i.id===id); if(x){ x.giro = ((x.giro||0) + 90) % 360; ppaRSel(); } }
async function ppaRVer(id){
  const x = _ppaR.itens.find(i=>i.id===id), guia = window.open("", "_blank");
  try{ const u = x.arq ? URL.createObjectURL(x.arq) : await linkArquivo(x.caminho); if(guia) guia.location = u; else window.location = u; }
  catch(e){ if(guia) guia.close(); aviso("Não foi possível abrir o arquivo"); }
}
const ppaRBytes = async x => x.arq || (await baixarArquivo(x.caminho)).blob();
// a primeira página do PDF escolhido, para conferir a ordem; sem ela, fica o nome
async function ppaRMini(x){
  if(!x || x.mini || !ppaRPdf(x)) return;
  try{
    const lib = await carregarPdfJs(), doc = await lib.getDocument({data:new Uint8Array(await (await ppaRBytes(x)).arrayBuffer()), isEvalSupported:false}).promise;
    const p = await doc.getPage(1), v = p.getViewport({scale:300 / p.getViewport({scale:1}).width}), cv = Object.assign(document.createElement("canvas"), {width:v.width, height:v.height});
    await p.render({canvasContext:cv.getContext("2d"), viewport:v}).promise; x.mini = cv.toDataURL("image/jpeg", .8); doc.destroy();
    const el = document.querySelector(`#modal .ppa-r-it[data-r="${x.id}"] .ppa-r-pdf`); if(el) el.outerHTML = `<img src="${x.mini}" alt="">`;
    ppaRSel();
  }catch(e){}
}
function ppaRArquivos(inp){
  const r = _ppaR; if(!r || r.gravando) return;
  const semExt = f => f.name.replace(/\.[^.]+$/, "");   // "PPP" antes de "PPP (2)"
  const nv = [...inp.files].filter(f=>/^image\/|pdf/.test(f.type)).sort((a, b)=>semExt(a).localeCompare(semExt(b), "pt-BR", {numeric:true}))
    .map(f=>({id:"pc" + crypto.randomUUID(), nome:f.name, arq:f, mime:f.type, mini:/^image\//.test(f.type) ? URL.createObjectURL(f) : ""}));
  if(nv.length<inp.files.length) aviso("Apenas fotos e PDFs podem ser anexados");
  inp.value = ""; r.itens.unshift(...nv); r.ate += nv.length; r.sel.push(...nv.map(x=>x.id)); ppaRPintar(); nv.forEach(ppaRMini);
}
// F1593 · "1-4, 7": o PDF que reúne mais de um PPP é separado em um arquivo por PPP. Vazio, todas as páginas
function ppaRFaixa(t, tot){
  const v = String(t||"").trim(); if(!v) return Array.from({length:tot}, (_, i)=>i);
  return v.split(/[,;]/).flatMap(f=>{
    const m = f.trim().match(/^(\d+)(?:\s*(?:-|–|a)\s*(\d+))?$/), a = m && +m[1], b = m && +(m[2]||m[1]);
    if(!m || a<1 || b<a || b>tot) throw new Error(`páginas "${v}" não existem no PDF, que tem ${tot}; escreva, por exemplo, 1-4`);
    return Array.from({length:b-a+1}, (_, i)=>a-1+i);
  });
}
async function ppaRMontar(itens){
  await cdnScript("https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js", "PDFLib");
  const {PDFDocument, degrees} = window.PDFLib, doc = await PDFDocument.create();
  for(const x of itens){
    let faixa = "";
    try{
      const b = await ppaRBytes(x), g = x.giro||0;
      if(ppaRPdf(x)){
        const o = await PDFDocument.load(await b.arrayBuffer());
        let ix; try{ ix = ppaRFaixa(x.pgs, o.getPageCount()); }catch(e){ faixa = e.message; throw e; }
        for(const p of await doc.copyPages(o, ix)){ p.setRotation(degrees((p.getRotation().angle + g) % 360)); doc.addPage(p); }
        continue;
      }
      // pelo canvas: respeita a orientação gravada pela câmera, aplica o giro e aceita PNG e WebP
      const im = await createImageBitmap(b, {imageOrientation:"from-image"}), f = Math.min(1, 2400 / Math.max(im.width, im.height)), w = im.width*f, h = im.height*f;
      const cv = Object.assign(document.createElement("canvas"), g % 180 ? {width:h, height:w} : {width:w, height:h}), ct = cv.getContext("2d");
      ct.translate(cv.width/2, cv.height/2); ct.rotate(g * Math.PI/180); ct.drawImage(im, -w/2, -h/2, w, h);
      const j = await doc.embedJpg(await (await new Promise(ok=>cv.toBlob(ok, "image/jpeg", .9))).arrayBuffer()), e = 842 / Math.max(j.width, j.height);
      doc.addPage([j.width*e, j.height*e]).drawImage(j, {x:0, y:0, width:j.width*e, height:j.height*e});
    }catch(e){ throw new Error(faixa || `"${x.nome}" não pôde ser lido; retire-o ou envie em outro formato`); }
  }
  return doc.save();
}
async function ppaRGravar(){
  const r = _ppaR, bt = document.getElementById("ppa-r-ok"); if(!r || r.gravando || !r.sel.length) return;
  r.gravando = true; bt.disabled = true; bt.textContent = "Anexando…";
  const emp = document.getElementById("ppa-r-emp").value.replace(/[\\/:*?"<>|]+/g, " ").trim();
  const itens = r.sel.map(id=>r.itens.find(x=>x.id===id)), x = itens[0], um = itens.length===1 && ppaRPdf(x), inteiro = um && !x.giro && !String(x.pgs||"").trim();
  const fim = id => { if(_ppaR===r && document.querySelector("#modal .ppa-reunir")) fecharCaixa(); ppaReler(r.cliId); return pppAgora(id); };
  // o PPP que já está neste cartão não é copiado: apenas a leitura começa
  if(inteiro && !emp && ppaDocs(ppaCasoPa(r.cliId, r.casoId)).some(a=>a.id===x.id)) return fim(x.id);
  const base = um ? x.nome.replace(/\.pdf$/i, "") : "", nome = emp ? `PPP ${emp}` : base ? (PPA_NOME.test(base) ? base : `PPP ${base}`) : `PPP reunido em ${new Date().toLocaleDateString("pt-BR").replace(/\//g, ".")}`;
  try{
    // o PDF inteiro segue sem alteração, inclusive o protegido contra edição
    const an = await anexarArquivo(r.casoId, r.cliId, new File([inteiro ? await ppaRBytes(x) : await ppaRMontar(itens)], `${nome}.pdf`, {type:"application/pdf"}));
    if(an) return fim(an.id);
  }catch(e){ aviso("PPP não anexado: " + (e.message||e)); }
  r.gravando = false; ppaRSel();
}

// ── o cartão do caso: uma linha por PPP e uma da retificação; o clique abre o detalhe (Paulo, 30.12.2026: a página do caso com pouca informação) ──
const _ppaAberto = new Set();   // as linhas abertas continuam abertas quando a tela se refaz
const ppaLin = (id, nome, st, tom, corpo, cls="") => `<details class="ppa-lin ${cls}" ${_ppaAberto.has(id) ? "open" : ""} data-lin="${id}" ontoggle="_ppaAberto[this.open ? 'add' : 'delete'](this.dataset.lin)"><summary><span class="ppa-lin-n">${esc(nome)}</span><span class="ppa-lin-s ${tom}">${esc(st)}</span></summary><div class="ppa-lin-c">${corpo}</div></details>`;
function pppAnaliseCaso(k){ return ppaMao(k)===false ? "" : `<div class="ppa-slot" data-caso="${k.id}">${ppaCartao(k)}</div>`; }
// no primeiro atendimento, o cliente que ainda não tem caso usa um caso de memória, sem id: os documentos ficam na ficha
const ppaCasoPa = (cliId, casoId) => D.casoPorId.get(casoId) || {id:"", cliente_id:cliId, semCaso:true};
function ppaAtendimento(c, pc){
  const k = ppaCasoPa(c.id, (pc||{}).caso_id||"");
  return ppaMao(k)!==false && (ppaDocs(k).length || periodosSel(c).includes("especial")) ? `<div class="ppa-slot" data-pa="1" data-cli="${c.id}" data-caso="${k.id}">${ppaCartao(k, true)}</div>` : "";
}
function ppaCartao(k, pa){
  const docs = ppaDocs(k), ret = pa ? "" : pppCartaoCaso(k); if(!pa && !docs.length && !ret && !ppaMao(k)) return "";
  const st = ppaCarregar(k.cliente_id); if(st.erro) return "";
  const cab = `<div class="db-cab"><h3>Tempo especial</h3>${pppBotaoReunir(k, pa).replace("<button ", `<button class="btn-mini" `)}${docs.some(a=>st.itens.some(t=>t.anexo_id===a.id)) ? `<button type="button" class="btn-mini" onclick="pppTodos('${k.cliente_id}','${k.id}')" title="Todos os PPPs lidos: cada período, a posição de cada instância e as retificações">Enquadramento</button>` : ""}</div>`;
  if(st.carregando && !st.lida) return `<section class="db pcf ppa" aria-label="Tempo especial">${cab}${esqueletoLinhas(3)}</section>`;
  return `<section class="db pcf ppa" aria-label="Tempo especial">${cab}${docs.map(a=>ppaLinhaDoc(k, a, st)).join("") || `<p class="meio-sub" title="Use o botão Anexar PPP">Nenhum PPP nos arquivos do cliente.</p>`}${ret}</section>`;
}
function ppaLinhaDoc(k, a, st){
  const col = id => ((D.colPorId && D.colPorId.get(id))||{}).nome || "colaborador", tr = st.itens.find(t=>t.anexo_id===a.id), agora = _ppaAgora.get(a.id), fila = st.fila.has(a.id), falta = ppaFaltaPagina(a, tr);
  const lin = (st1, tom, corpo) => ppaLin(a.id, (tr && ppaV(tr, "cadastro.empresa")) || a.nome, st1, tom, `<button type="button" class="arq-abrir" onclick="abrirAnexo('${a.id}')" title="abrir o PDF">${esc(a.nome)}</button>${corpo}`);
  const ler = (rot, dica) => agora ? `<span class="meio-sub" role="status">Leitura iniciada às ${agora.toLocaleTimeString("pt-BR", {hour:"2-digit", minute:"2-digit"})}</span>`
    : `<button type="button" class="btn-mini" onclick="pppAgora('${a.id}')" title="${dica}">${rot}</button>`;
  if(!tr && !ppaDigitalizado(a) && pppEmBranco(a.texto)) return lin(agora ? "Lendo" : "Em branco", agora ? "" : "crit", `<p><b>PPP em branco</b>: sem período, agente nem responsável preenchidos. Vício: peça a retificação do PPP. <button type="button" class="btn-mini" onclick="pppAbrir('${k.cliente_id}','${k.id}')" title="Abrir a carta de retificação do PPP">Pedir</button> ${ler("Ler agora", "Se o PDF está preenchido, iniciar a leitura deste PPP")}</p>`);
  if(!tr){
    const nao = a.ppp_nao_lido && !fila;
    return lin(agora ? "Lendo" : nao ? "Não lido" : falta ? "Falta página" : fila ? "Na fila" : "Sem leitura", nao || falta ? "crit" : "", `<p><span class="meio-sub"${fila ? ` title="${PPA_ROTINA}"` : ""}>${nao ? `Não lido: ${esc(a.ppp_nao_lido)}` : ppaDigitalizado(a) ? "Digitalizado, sem texto" : "Com texto"}${a.paginas!=null ? ` · ${a.paginas} página${a.paginas===1 ? "" : "s"}` : ""}${agora ? " · " : fila ? " · na fila da leitura automática" : ""}</span> ${ler("Ler agora", "Iniciar a leitura deste PPP agora, sem esperar a fila")}${nao && /mais de um PPP/i.test(a.ppp_nao_lido) ? ` <button type="button" class="btn-mini" onclick="pppReunir('${k.id}','${k.semCaso ? k.cliente_id : ""}')" title="Gerar um PDF para cada PPP: escolha este arquivo e informe as páginas">Separar</button>` : ""}</p>${ppaAvisoPagina(a, null, true)}`);
  }
  const conf = tr.estado==="conferido", n = tr.divergencias ? ppaDiverge(tr).length : 0, nao2 = (tr.segunda||{}).nao_lido;
  return lin(agora ? "Lendo" : `${conf ? "Conferido" : tr.divergencias ? (n ? `${n} a decidir` : "A concluir") : nao2 ? "A conferir" : "Aguarda a 2ª leitura"}${falta ? " · Falta página" : ""}`, falta || n ? "crit" : conf ? "ok" : "",
    `<p class="meio-sub">${conf ? (tr.conferido_por ? `Conferido por ${esc(col(tr.conferido_por))} em ${fmtTS(tr.conferido_em)}` : `Conferido por dupla leitura em ${fmtTS(tr.conferido_em)}: as duas coincidem`)
      : tr.divergencias ? `Duas leituras independentes. ${n ? `Falta decidir ${n} ${n>1 ? "pontos em que divergem" : "ponto em que divergem"}` : "Divergências decididas: falta concluir"}`
      : nao2 ? `A segunda leitura não foi feita (${esc(nao2)}): confira por página` : `Lido em ${fmtTS(tr.criado_em)}. O PPP fica conferido quando a segunda leitura coincidir`}</p>
    <p class="ppa-ind">${!conf && !tr.divergencias && !nao2 && !agora ? `<button type="button" class="btn-mini" onclick="pppSegunda('${tr.id}')" title="Iniciar agora a segunda leitura, sem esperar a fila">2ª leitura agora</button>` : ""}
    <button type="button" class="btn-mini" onclick="pppConferirTr('${tr.id}','${k.id}')">${conf ? "Ver leitura" : n ? "Decidir" : "Conferir"}</button>
    ${conf ? `<button type="button" class="btn-mini" onclick="pppQuadro('${tr.id}','${k.id}')" title="Posição de cada instância por período">Quadro</button>` : ""}
    ${ler("Ler de novo", "Fazer outra leitura agora (a conferência recomeça)")}</p>${ppaAvisoPagina(a, tr, true)}${conf ? ppaResumo(tr, k.id) : ""}`);
}

// o quadro no próprio cartão: a melhor posição e uma linha por instância; Quadro abre o detalhe
const PPA_OBST = {"EP-02":"EPI eficaz no PPP", "BI-05":"EPI eficaz no PPP", "BI-06":"EPI eficaz no PPP", "PR-02":"falta o responsável pelos registros"};
// os obstáculos da fração que alguma instância opõe; a conversão após a EC 103 vale para todo período e o CA é matéria da retificação
const ppaBarra = (an, f) => f.obst.filter(id=>!/^(TS-02|EP-03)$/.test(id) && ppaUnanime(an, id)!=="ACEITA");
const ppaBarraTxt = (an, fs) => [...new Set(fs.flatMap(f=>ppaBarra(an, f)).map(id=>PPA_OBST[id] || ppaLinha(id).agente))].join("; ");
// F1604 · o tempo especial após a EC 103 não converte em comum (art. 25, § 2º): serve apenas à aposentadoria especial. "especial", "pcd" ou "comum"; vazio sem espécie definida
function ppaDestino(k){
  const de = x => { const t = ppaEspTxt(x); return /apos\S* especial|\bb46\b(?!\.conv)/.test(t) ? "especial" : !/aposentadoria|\bapos\b|\bb(41|42|57)\b|tempo especial em comum/.test(t) || /incapacidade|invalidez/.test(t) ? "" : /deficiencia|\bpcd\b/.test(t) ? "pcd" : /idade|contribuicao|professor|\bb(41|42|57)\b|em comum/.test(t) ? "comum" : ""; };
  // sem aposentadoria no próprio caso, valem as dos casos abertos do cliente; a especial prevalece, por ser a que aproveita o período
  const meu = de(k); if(meu) return meu;
  const ds = (D.casosDoCliente.get(k.cliente_id)||[]).filter(stAberto).map(de);
  return ["especial", "pcd", "comum"].find(d=>ds.includes(d)) || "";
}
function ppaNoCaso(tr, casoId){
  const cr = ppaCruzar(tr), an = tr.analise||{}, d = ppaDestino(ppaCasoPa(tr.cliente_id, casoId)); if(d==="especial") return cr;
  return {...cr, fr:cr.fr.map(f=>{
    if(f.a<="2019-11-13" || (f.fora && !f.depois)) return f;   // o que não enquadra em nenhum benefício mantém o próprio motivo
    if(!d) return {...f, corte:true};
    const sim = f.id ? PPA_INST.filter(([x])=>ppaValor(an, f.id, x).v==="ACEITA") : [], ob = f.id && ppaBarraTxt(an, [f]);
    const pos = !f.id ? (f.depois ? "após a retificação do PPP" : f.cand.length ? "linha a escolher em Aprofundar" : f.nota) : !sim.length ? "exige outra prova" : `aceita ${sim.length===PPA_INST.length ? "em todas as instâncias" : `por ${sim.map(([, n])=>n).join(", ")}`}${ob ? `, com obstáculo: ${ob}` : ""}`;
    return {...f, id:"", cand:[], livre:false, fora:true, depois:false, ec:d, nota:`${d==="pcd" ? "o TRF3 diverge" : "serve apenas à aposentadoria especial"} (${pos})`};
  })};
}
const ppaForaRot = f => f.ec==="pcd" ? "INSS não converte" : f.ec ? "Não converte" : "Não enquadra";
// o ruído com defeito de medição: o que muda com o PPP retificado
function ppaDepois(tr, fr){
  const an = tr.analise||{}, sim = PPA_INST.filter(([x])=>ppaValor(an, "RU-05", x).v==="ACEITA");
  return sim.length && fr.some(f=>f.depois) ? `Com o PPP retificado, o ruído é aceito ${sim.length===PPA_INST.length ? "em todas as instâncias" : `por ${sim.map(([, n])=>n).join(", ")}`}, se o NEN superar 85 dB(A).` : "";
}
function ppaMelhor(tr, fr){
  const ec = fr.filter(f=>f.ec), resto = fr.filter(f=>!f.ec), d = ppaDepois(tr, fr);
  return [!ec.length || resto.some(f=>!f.fora) ? ppaMelhorHoje(tr, resto) : "", d,
    // F1605 · na da pessoa com deficiência o INSS nega e o TRF3 diverge (acórdãos de 12/2026 e 06/2026, conferidos no site do tribunal)
    ec.some(f=>f.ec==="pcd") ? "Após 13/11/2019, o INSS não converte o período na aposentadoria da pessoa com deficiência (IN 128, art. 310, § 1º). Em juízo, há divergência: a 9ª Turma do TRF3 converte (Decreto 3.048, art. 70-F, § 1º); a 10ª Turma e julgado de Turma Recursal limitam à EC 103. Na aposentadoria especial, o período conta por inteiro." :
    ec.length ? `O período após 13/11/2019 não converte em tempo comum (EC 103, art. 25, § 2º): serve apenas à aposentadoria especial.` : fr.some(f=>f.corte) ? "Após 13/11/2019, o período serve apenas à aposentadoria especial, sem conversão em tempo comum." : ""].filter(Boolean).join(" ");
}
function ppaMelhorHoje(tr, fr){
  const an = tr.analise||{}, sim = (id, x) => ppaValor(an, id, x).v==="ACEITA", nomes = l => l.length===PPA_INST.length ? "em todas as instâncias" : `por ${l.map(([, n])=>n).join(", ")}`;
  const pos = fr.filter(f=>f.id).map(f=>{ const ag = PPA_INST.filter(([x])=>sim(f.id, x)); return {f, ag, livre:ag.filter(([x])=>ppaBarra(an, f).every(o=>sim(o, x)))}; })
    .sort((x, y)=>y.livre.length - x.livre.length || y.ag.length - x.ag.length)[0];
  if(pos && pos.ag.length){ const {f, ag, livre} = pos, ini = `Melhor posição: ${ppaBr(f.a)} a ${ppaBr(f.b)} (${esc(f.agente)}), aceita `;
    return livre.length===ag.length ? `${ini}${nomes(ag)}.` : `${ini}pelo agente ${nomes(ag)}, com obstáculo: ${esc(ppaBarraTxt(an, [f]))}.${livre.length ? ` Sem obstáculo ${nomes(livre)}.` : ""}`; }
  return !fr.length || fr.some(f=>!f.id && !f.fora) ? "Há período a pesquisar ou linha a escolher." : fr.every(f=>f.fora) ? "Pelo PPP atual, nenhum período enquadra pelo agente." : "Pelo PPP atual, nenhum período enquadra pelo agente sem outra prova.";
}
function ppaResumo(tr, casoId){
  if(!_ppaMz || !_ppaMz.linhas.length) return "";
  const {fr, avisos} = ppaNoCaso(tr, casoId); if(!fr.length) return "";
  return `<p class="ppa-frase">${ppaMelhor(tr, fr)}</p>${avisos.length ? `<p class="meio-sub">Conferir: ${avisos.length} ${avisos.length>1 ? "pontos" : "ponto"} no Quadro.</p>` : ""}${fr.length>4 ? `<p class="meio-sub">${fr.length} períodos: a posição de cada instância está no Quadro.</p>` : `<div class="ppa-rola" tabindex="0" role="region" aria-label="Posição de cada instância por período"><table class="ppa-q"><thead><tr><th>Instância</th>${fr.map(f=>`<th>${ppaBr(f.a)} a ${ppaBr(f.b)}</th>`).join("")}</tr></thead><tbody>${PPA_INST.map(([x, n])=>
    `<tr><th scope="row">${n}</th>${fr.map(f=>{ const v = f.id ? ppaValor(tr.analise||{}, f.id, x).v : f.ec==="pcd" ? (x==="trf3" ? "DIVERGE" : "Não converte") : f.fora ? ppaForaRot(f) : ""; return `<td>${v ? `<span class="ppa-cel ppa-${f.id || v==="DIVERGE" ? ppaPlano(v).replace(/\s+/g, "-") : "nega"}">${PPA_CEL[v]||esc(v)}</span>` : "-"}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`}`;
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
  // o campo em branco vem sem página: vale a do campo vizinho do mesmo grupo, e não a primeira do PDF
  const pg = x => (ppaCampoIa(tr, x.k)||{}).pagina, viz = (x, j) => { const o = out.map((y, n)=>[y, n]).filter(([y])=>y.g===x.g && pg(y));
    return pg((o.filter(([, n])=>n<j).pop() || o[0] || [x])[0]); };
  return out.map((x, j)=>({...x, f:ppaCampoIa(tr, x.k), pag:pg(x) || viz(x, j) || 1}));
}
function ppaPaginas(tr){ const ps = [...new Set(ppaCampos(tr).map(x=>x.pag))].sort((a, b)=>a-b); return ps.length ? ps : [1]; }
// F1596 · as divergências por decidir, reunidas: a mesma dúvida repetida em vários períodos é uma só decisão
function ppaDiverge(tr){
  const cf = tr.conferencia||{}, cps = ppaCampos(tr), gs = new Map();
  for(const x of tr.divergencias||[]){
    if((cf[x.k]||{}).ok) continue;
    const [g, i, campo] = x.k.split("."), c = g==="cadastro" ? i : campo, linha = c==="linha", f = linha ? null : ppaCampoIa(tr, x.k);
    const a = linha ? ppaV(tr, `periodos.${i}.agente`) : f && f.estado==="lido" ? f.valor : "", id = JSON.stringify([c, a, x.b, x.so]);
    if(!gs.has(id)) gs.set(id, {c, a, b:x.b, so:x.so, est:f && f.estado, ks:[], per:[], pag:(cps.find(y=>linha ? y.i===+i && y.c==="agente" : y.k===x.k)||{pag:1}).pag});
    const o = gs.get(id); o.ks.push(x.k); if(g!=="cadastro") o.per.push(+i);
  }
  return [...gs.values()].sort((a, b)=>a.pag-b.pag);
}
// sem a segunda leitura, a confirmação é por página
const ppaFaltaPag = tr => ppaPaginas(tr).filter(p=>!((tr.conferencia||{})[`pagina.${p}`]||{}).ok);
const ppaFalta = tr => tr.divergencias ? ppaDiverge(tr) : ppaFaltaPag(tr);
const ppaPer = (tr, is) => { const ps = [...new Set(is.map(i=>`${ppaV(tr, `periodos.${i}.inicio`)||"?"} a ${ppaV(tr, `periodos.${i}.fim`)||"?"}`))]; return ps.slice(0, 2).join("; ") + (ps.length>2 ? ` e mais ${ps.length-2}` : ""); };
function ppaDivHtml(tr, gs){
  return gs.map((g, n)=>{
    const bt = (rot, v, dica) => `<button type="button" class="btn-mini" onclick="ppaDecidir('${tr.id}',${n},'${v}')" title="${dica}">${esc(rot)}</button>`, ag = g.per.length && !/^(agente|linha)$/.test(g.c) ? [...new Set(g.per.map(i=>ppaV(tr, `periodos.${i}.agente`)))].filter(Boolean).slice(0, 3).join(", ") : "";
    return `<div class="ppa-cp ppa-ruim ppa-div"><b>${g.c==="linha" ? `Linha que apenas a ${g.so}ª leitura encontrou: ${esc(g.a||"agente não lido")}` : esc(PPA_ROT[g.c]||g.c)}</b>
      ${g.per.length ? `<span class="meio-sub" title="${esc([...new Set(g.per.map(i=>ppaPer(tr, [i])))].join("; "))}">${ag ? esc(ag) + " · " : ""}${esc(ppaPer(tr, g.per))}</span>` : ""}
      <div class="ppa-ind">${g.c==="linha" ? bt("Existe no PPP", "a", "Manter a linha") + bt("Não existe", "x", "Excluir a linha da leitura") : bt(g.a || `(${g.est||"em branco"})`, "a", "Vale a primeira leitura") + bt(g.b || "(sem valor)", "b", "Vale a segunda leitura")}
        <button type="button" class="btn-mini" aria-pressed="${_ppaConf.pag===g.pag}" onclick="ppaIrPagina(${g.pag})">Ver a página ${g.pag}</button></div>
      ${g.c==="linha" ? "" : `<input id="ppa-div-${n}" aria-label="Outro valor" placeholder="Outro valor" onchange="if(this.value.trim()) ppaDecidir('${tr.id}',${n},'v',this.value)">`}</div>`; }).join("");
}
function ppaDecidir(trId, n, qual, valor){
  const tr = ppaTr(trId), g = tr && ppaDiverge(tr)[n]; if(!g) return;
  const cf = {...(tr.conferencia||{})}, base = {ok:true, por:eu.id, em:new Date().toISOString()};
  for(const k of g.ks) cf[k] = qual==="x" ? {...base, excluir:true} : qual==="a" ? base : {...base, ia:g.a||null, valor:qual==="b" ? g.b||"" : valor.trim()};
  const p = ppaDiverge({...tr, conferencia:cf})[0]; if(p) _ppaConf.pag = p.pag;   // a página da próxima dúvida já aparece
  ppaGravarConf(tr, cf);
}
async function pppConferirTr(trId, casoId){
  const tr = ppaTr(trId); if(!tr) return;
  _ppaConf = {trId, casoId, pag:tr.divergencias && (ppaDiverge(tr)[0]||{}).pag || ppaPaginas(tr)[0], doc:null};
  ppaConfPintar();
}
function ppaConfPintar(){
  const c = _ppaConf, tr = c && ppaTr(c.trId); if(!tr) return;
  const a = (D.anexos||[]).find(x=>x.id===tr.anexo_id) || {}, cf = tr.conferencia||{}, fechada = tr.estado==="conferido";
  const pags = ppaPaginas(tr), todos = ppaCampos(tr), campos = todos.filter(x=>x.pag===c.pag), dupla = !!tr.divergencias, falta = ppaFalta(tr);
  const grupos = [...new Set(campos.map(x=>x.g))];
  const lin = x => {
    const ruim = x.f && x.f.estado!=="lido", ia = x.f ? (x.f.estado==="lido" ? x.f.valor||"" : `(${x.f.estado})`) : "", cr = cf[x.k];
    return `<div class="ppa-cp${ruim ? " ppa-ruim" : ""}${cr && cr.valor!==undefined ? " ppa-corr" : ""}"><label for="ppa-${x.k}">${esc(PPA_ROT[x.c]||x.c)}</label>
      <input id="ppa-${x.k}" value="${esc(ppaV(tr, x.k))}" placeholder="${esc(ia)}" ${fechada ? "disabled" : ""} onchange="ppaCorrigir('${tr.id}','${x.k}',this.value)">
      ${ruim ? `<span class="ppa-est">${esc(x.f.estado)}</span>` : ""}${cr && cr.valor!==undefined ? `<span class="meio-sub">IA: ${esc(cr.ia ?? "vazio")} · corrigido por ${esc(((D.colPorId && D.colPorId.get(cr.por))||{}).nome||"")} em ${fmtTS(cr.em)}</span>` : ""}</div>`;
  };
  const pOk = (cf[`pagina.${c.pag}`]||{}).ok, lista = grupos.map(g=>`<p class="gd-esp">${esc(g)}</p>${campos.filter(x=>x.g===g).map(lin).join("")}`).join("") || `<p class="meio-sub">Nenhum campo lido nesta página.</p>`;
  const partes = {
    ".ppa-intro": ppaAvisoPagina(a, tr, true) + (fechada ? `${tr.conferido_por ? "Conferido" : "Conferido por dupla leitura"} em ${fmtTS(tr.conferido_em)}.`
      : dupla ? (falta.length ? "As duas leituras coincidem em todo o resto. Escolha o valor correto conforme a página." : "Nada a decidir. Conclua a conferência.")
      : "Falta a segunda leitura: quando ela terminar, restam apenas as divergências. Para concluir sem ela, compare os campos com a página e confirme cada página."),
    ".ppa-campos": fechada ? lista : dupla ? ppaDivHtml(tr, falta) + `<details class="ppa-todos"${c.todos ? " open" : ""} ontoggle="if(_ppaConf) _ppaConf.todos=this.open"><summary>Campos da página ${c.pag}</summary>${lista}</details>`
      : lista + (pOk ? `<p class="ppa-okk">✓ Página conferida</p>` : `<button type="button" class="btn-mini" data-ppa-k="pagina.${c.pag}" onclick="ppaConfirmar('${tr.id}','pagina.${c.pag}')">Confirmar esta página</button>`),
    ".ppa-rodape": `<span class="bgrupo">${pags.map(p=>`<button type="button" class="btn-mini" aria-pressed="${p===c.pag}" onclick="ppaIrPagina(${p})">Página ${p}${fechada || dupla ? "" : falta.includes(p) ? " · falta" : " ✓"}</button>`).join("")}</span>
      ${tr.dados && tr.dados.observacao ? `<span class="meio-sub">IA: ${esc(tr.dados.observacao)}</span>` : ""}
      ${fechada ? `<span class="ppa-ind">${c.casoId!=null ? `<button type="button" class="btn-mini" onclick="pppQuadro('${tr.id}','${c.casoId}')" title="Voltar à posição por instância">Voltar ao quadro</button>` : ""}
        <button type="button" class="btn-mini" onclick="ppaReabrir('${tr.id}')" title="Corrigir um campo sem nova leitura pela IA">Editar</button></span>`
        : `${falta.length ? (dupla ? `<span class="ppa-prox">Falta decidir: ${falta.length}</span>` : `<button type="button" class="btn-mini ppa-prox" onclick="ppaIrFalta()" title="Ir à página que falta">Falta confirmar a página ${falta[0]}</button>`) : ""}<button type="button" class="btn-mini forte" ${falta.length ? "disabled" : ""} onclick="ppaConcluir('${tr.id}')">Concluir conferência</button>`}`};
  // a mesma leitura já aberta: troca apenas os campos, sem refazer a janela, para não voltar ao início nem perder o que se digita
  const tela = document.querySelector(`#modal .ppa-tela[data-conf="${tr.id}"]`);
  if(!tela) caixa(`<div class="exp-tela ppa-tela" data-conf="${tr.id}"><h3 style="margin:0 0 8px">Conferência do PPP: ${esc(a.nome||"")}</h3>
    <div class="meio-sub ppa-intro" style="margin:0 0 8px"></div>
    <div class="ppa-lado">${ppaPdfHtml()}<div class="ppa-campos"></div></div><div class="ppa-rodape"></div></div>`);
  const raiz = tela || document.querySelector("#modal .ppa-tela"), cps = raiz.querySelector(".ppa-campos"), topo = c.vista===c.pag ? cps.scrollTop : 0;
  const foco = raiz.contains(document.activeElement) && document.activeElement.id, meio = foco && document.activeElement.value;
  for(const [q, h] of Object.entries(partes)) raiz.querySelector(q).innerHTML = h;
  const volta = foco && document.getElementById(foco); if(volta){ volta.focus({preventScroll:true}); if(meio!==undefined && volta.value!==meio) volta.value = meio; }
  cps.scrollTop = topo;
  if(c.vista!==c.pag){ c.vista = c.pag; ppaRenderPagina(); }
}
// a página do PDF com Girar e Ampliar: na conferência e ao lado da carta de retificação
function ppaPdfHtml(nav=""){
  const c = _ppaConf||{};
  return `<div class="ppa-ver"><div class="ppa-barra">${nav}<button type="button" class="btn-mini" onclick="ppaGirar()" title="Girar a página 90 graus">Girar</button>
    <button type="button" class="btn-mini ppa-amp" aria-pressed="${!!c.amplo}" onclick="ppaAmpliar(this)" title="Ampliar ou ajustar à largura">Ampliar</button></div>
    <div class="ppa-pdf${c.amplo ? " amplo" : ""}"><canvas id="ppa-cv" aria-label="Página do PPP"></canvas></div></div>`;
}
const _ppaGiro = new Map();   // o giro vale para o PPP inteiro, enquanto o CRM estiver aberto
function ppaGirar(){ const c = _ppaConf; if(!c) return; _ppaGiro.set(c.trId, ((_ppaGiro.get(c.trId)||0) + 90) % 360); ppaRenderPagina(); }
function ppaAmpliar(b){ const c = _ppaConf; if(!c) return; c.amplo = !c.amplo; b.setAttribute("aria-pressed", String(c.amplo)); document.querySelector("#modal .ppa-pdf").classList.toggle("amplo", c.amplo); }
function ppaIrPagina(p){
  const c = _ppaConf; if(!c) return; c.pag = p; if(!c.lado) return ppaConfPintar();
  document.querySelectorAll("#modal [data-ppa-pg]").forEach(b=>b.setAttribute("aria-pressed", String(+b.dataset.ppaPg===p))); ppaRenderPagina();
}
function ppaIrFalta(){
  const c = _ppaConf, tr = c && ppaTr(c.trId), p = tr && ppaFaltaPag(tr)[0]; if(!p) return;
  if(p!==c.pag) ppaIrPagina(p);
  const b = document.querySelector(`#modal [data-ppa-k="pagina.${p}"]`); if(b){ b.scrollIntoView({block:"center"}); b.focus({preventScroll:true}); }
}
async function ppaRenderPagina(){
  const c = _ppaConf, tr = c && ppaTr(c.trId), cv = document.getElementById("ppa-cv"); if(!cv || !tr) return;
  const vez = c.vez = (c.vez||0) + 1;
  try{
    if(!c.doc) c.doc = (async()=>{ const a = (D.anexos||[]).find(x=>x.id===tr.anexo_id), lib = await carregarPdfJs(), r = await baixarArquivo(a.caminho);
      return lib.getDocument({data:new Uint8Array(await r.arrayBuffer()), isEvalSupported:false}).promise; })();
    const doc = await c.doc, p = await doc.getPage(Math.min(c.pag, doc.numPages)), vp = p.getViewport({scale:2, rotation:(p.rotate + (_ppaGiro.get(c.trId)||0)) % 360});
    // desenha à parte e troca no fim: dois cliques seguidos não disputam a mesma tela
    const t = Object.assign(document.createElement("canvas"), {width:vp.width, height:vp.height});
    await p.render({canvasContext:t.getContext("2d"), viewport:vp}).promise;
    if(vez!==c.vez || !cv.isConnected) return;
    cv.width = t.width; cv.height = t.height; cv.getContext("2d").drawImage(t, 0, 0);
    cv.dataset.pronta = "1"; cv.dataset.pag = c.pag; cv.setAttribute("aria-label", `Página ${c.pag} do PPP`);
    cv.parentElement.scrollTop = cv.parentElement.scrollLeft = 0;
  }catch(e){ if(vez===c.vez) cv.replaceWith(Object.assign(document.createElement("p"), {className:"meio-sub", textContent:"Não foi possível mostrar a página aqui; abra o PDF pelo cartão."})); }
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
  if(v === (ia||"")){ if((tr.divergencias||[]).some(x=>x.k===k)) cf[k] = {ok:true, por:eu.id, em:new Date().toISOString()}; else delete cf[k]; } else cf[k] = {ok:true, ia, valor:v, por:eu.id, em:new Date().toISOString()};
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
  const tr = ppaTr(trId); if(!tr || ppaFalta(tr).length) return;
  try{ await api("/functions/v1/ppp_transcricao", {method:"POST", body:JSON.stringify({acao:"concluir", id:trId})}); }
  catch(e){ const m = String(e.message||e).match(/"erro":"([^"]+)"/); return aviso(`Conferência não concluída: ${m ? m[1] : e.message}`); }
  ppaReler(tr.cliente_id); fecharCaixa();
  aviso("Conferência concluída: o quadro por instância está no cartão", false);
}

// ── etapa 4: frações e linhas da matriz ───────────────────────────────────
const ppaMais1 = iso => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const ppaMenos1 = iso => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
function ppaDividir(a, b, extra = []){
  const out = []; for(const c of [...new Set([...PPA_CORTES, ...extra])].sort()) if(a<=c && b>c){ out.push([a, c]); a = ppaMais1(c); }
  out.push([a, b]); return out.filter(([x, y])=>x<=y);
}
const ppaCobre = (l, a, b) => (!l.ini || l.ini<=a) && (!l.fim || l.fim>=b);
const ppaToca = (l, a, b) => (!l.ini || l.ini<=b) && (!l.fim || l.fim>=a);
// os níveis de ruído escritos no campo: norma, jornada, fator de dobra e nível de corte não são nível; o NEN, quando informado, prevalece
function ppaNivel(t){
  const s = ppaPlano(t).replace(/\bn(ho|r)[\s-]*\d+/g, " ").replace(/\bq\s*=\s*\d+|\bnc\s*=?\s*\d+|(nivel de corte|dobra)\D{0,12}\d+/g, " ").replace(/\d+(?:[.,]\d+)?\s*(h|hs|horas?|min|minutos?|%)(?![a-z])/g, " ");
  const nen = s.match(/\bnen\b\D{0,12}(\d+(?:[.,]\d+)?)/), ns = (nen ? [nen[1]] : s.match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>+x.replace(",", ".")).filter(n=>n>=30 && n<=150);
  const ate = /\bate\b|inferior|abaixo|menor|</.test(s), max = Math.max(...ns);
  return {n:ns.length ? max : null, min:ate ? 0 : Math.min(...ns), varios:ns.length>1 || ate || /pico|variav/.test(s), sup:!ate && /superior|acima|maior|>/.test(s)};
}
// a jornada escrita no PPP, em horas: sem o NEN, a NHO-01 depende da jornada de 8 horas (IN 128, art. 292, § 1º)
const ppaJornada = t => { const m = ppaPlano(t).match(/(\d{1,2})(?:[.,:]\d+)?\s*(?:h|hs|horas?)(?![a-z])/); return m ? +m[1] : /oito horas|480\s*min/.test(ppaPlano(t)) ? 8 : null; };
// o ruído por fração, sem arredondar: "superior a 90" passa de 90; "90,00" não passa; níveis dos dois lados do limite ficam a conferir
function ppaRuido(a, b, nv, tec, impacto){
  if(nv.n==null) return ["RU-10"];
  const t = ppaPlano(tec), passa = (n, lim) => n>lim || (nv.sup && n>=lim), gt = lim => passa(nv.n, lim), todos = lim => passa(nv.min, lim);
  if(b<="1997-03-05") return !gt(80) ? [] : todos(80) ? ["RU-01"] : ["misto"];
  if(b<="2003-11-18") return !gt(90) ? nv.n>=85 ? ["RU-03"] : [] : todos(90) ? ["RU-02"] : ["misto"];
  if(impacto || /impacto|linear/.test(t)) return ["RU-15"];
  // F1603 · o dB(C) é a unidade do impacto (NR-15, Anexo 2, limite de 120 dB(C)); na dosimetria, a norma exige o circuito "A" (Anexo 1): não enquadra até a retificação
  if(/db\s*\(c\)|\bdbc\b|decibel\s*\(c\)/.test(t)) return gt(85) ? ["dbc"] : [];
  if(nv.varios) return gt(85) ? ["RU-11"] : [];
  if(nv.n===85 && !nv.sup) return ["RU-09"];
  if(!gt(85)) return [];
  const nen = /\bnen\b/.test(t), nho = nen || /nho/.test(t), nr = /nr[\s-]*15/.test(t), jor = ppaJornada(t);
  if(b<="2003-12-31") return nho || nr ? ["sem linha"] : ["RU-04"];   // a linha RU-04 é a da medição sem norma citada
  if(nho && nr) return ["RU-14"]; if(nho) return !nen && jor && jor!==8 ? ["RU-16"] : ["RU-05"]; if(/q\s*=\s*5|dobra\s*(de\s*)?5/.test(t)) return ["RU-13"]; if(nr) return ["RU-06"];
  if(/pontual|instant|decibelimetro/.test(t)) return ["RU-08"]; if(/dosim|\bdose\b/.test(t)) return ["RU-07"];
  return ["RU-10"];
}
const PPA_FORA = new Set(["Ruído","Prova","EPI","Tempo e segurado"]);
// palavra comum a agentes diferentes não localiza a linha: "poeira de algodão" não é sílica
const PPA_VAZIAS = new Set("agente agentes quimico quimicos fisico fisicos biologico biologicos exposicao risco riscos fator fatores nocivo nocivos outros demais avaliacao qualitativa quantitativa acima abaixo limite contato direto com sem para pela pelo poeira poeiras mineral minerais trabalho trabalhos trabalhador atividade atividades geral gerais servico servicos produto produtos limpeza material presenca habitual permanente".split(" "));
const PPA_BIO = /biol|virus|bacter|fung|parasit|bacilo|micro-?\s?organism|microrganism|sangue|secrec|infect/;
// o que não é químico, para não oferecer a linha dos químicos do rol dos Decretos
const PPA_NAOQ = /calor|eletric|tensao|radia|\bfrio|vibra|umid|press|ergon|postur|acident|queda|altura|levantamento|esforco|mecanic|moviment|ilumin|poeiras? (de|do|da) (algodao|madeira)/;
// cancerígeno do Grupo 1 da LINACH, com CAS: o EPI não afasta a especialidade (IN 128, art. 298)
const PPA_CANC = /benzeno|amianto|asbesto|silica|cristobalita|quartzo|hexavalente|cromo vi\b|formaldeido|formol|cadmio|berilio|arsenio|butadieno|cloreto de vinila|oxido de etileno|mineral nao tratad/;
const PPA_SEM = /^\s*(ausencia|inexist|nenhum|nao (ha\b|houve|existe|se aplica|identific)|sem (exposicao|agente|fator|risco)|n\/?a\s*$)/;
const ppaRadical = p => p.replace(/oes$/, "ao").replace(/s$/, "");
// tensão em volts e temperatura em graus Celsius escritas no agente ou na intensidade (a maior)
const ppaVolts = t => { const m = [...ppaPlano(t).matchAll(/(\d+(?:\.\d{3})*(?:,\d+)?|\d+\.\d+)\s*(k?)v(?:olts?)?(?![a-z])/g)].map(x=>+x[1].replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".") * (x[2] ? 1000 : 1)); return m.length ? Math.max(...m) : null; };
const ppaGraus = t => { const m = [...ppaPlano(t).matchAll(/(\d+(?:[.,]\d+)?)\s*(?:º|°|o)?\s*c(?![a-z])/g)].map(x=>+x[1].replace(",", ".")); return m.length ? Math.max(...m) : null; };
function ppaOutros(agente, medida, a, b){
  const s = ppaPlano(agente), m = `${agente} ${medida}`, bio = PPA_BIO.test(s), volts = ppaVolts(m), graus = ppaGraus(m);
  if(/eletric|tensao/.test(s) && volts!=null && volts<=250) return {ids:[], nota:"tensão até 250 V, abaixo do limite", fora:true};
  if(/calor/.test(s) && b<="1997-03-05" && graus!=null && graus<=28) return {ids:[], nota:"temperatura até 28 °C, abaixo do limite", fora:true};
  // o PPP eletrônico escreve o limite ao lado da medida: "24.3 grau Celsius (ºC) (Limite de Tolerância aplicável: 26.7)"
  const lt = /calor/.test(s) && b>"1997-03-05" && ppaPlano(medida).match(/^\D*(\d+(?:[.,]\d+)?)\D*limite de tolerancia\D*(\d+(?:[.,]\d+)?)/);
  if(lt && +lt[1].replace(",", ".")<=+lt[2].replace(",", ".")) return {ids:[], nota:`${lt[1].replace(".", ",")} °C, sem superar o limite de ${lt[2].replace(".", ",")} °C escrito no PPP`, fora:true};
  const ps = s.split(/[^a-z0-9]+/).filter(p=>p.length>=4 && !PPA_VAZIAS.has(p)).map(ppaRadical);
  const ls = _ppaMz.linhas.filter(l=>!PPA_FORA.has(l.grupo) && ppaCobre(l, a, b)), tem = l => { const w = ppaPlano(l.agente).split(/[^a-z0-9]+/); return ps.some(p=>w.some(x=>x.startsWith(p))); };
  const naoIon = /nao[\s-]+ionizante/.test(s);
  let ids = ls.filter(tem).map(l=>l.id).filter(id=>!/ionizante/.test(s) || (naoIon ? id!=="FI-04" : !/^FI-0[78]$/.test(id)));
  // o biológico se nomeia pelo micro-organismo, que a matriz não traz: vale o grupo, sem as linhas do EPI
  if(bio) ids = [...new Set([...ids, ...ls.filter(l=>l.grupo==="Biológicos").map(l=>l.id)])];
  else if(b<="1997-03-05" && !PPA_NAOQ.test(s) && ls.some(l=>l.id==="QU-01")) ids = [...new Set(["QU-01", ...ids])];
  if(PPA_CANC.test(s)) ids = [...new Set([...ids, ...ls.filter(l=>/^QU-0[56]$/.test(l.id)).map(l=>l.id)])];
  return {ids:ids.filter(id=>!/^BI-0[56]$/.test(id)), nota:"pesquisar antes de usar"};
}
const ppaBr = iso => fmtBarra(iso);
// junta as frações seguidas: "01/02/2005 a 31/12/2020"
function ppaFaixas(fs){
  const out = []; for(const f of [...fs].sort((x, y)=>x.a < y.a ? -1 : 1)){ const u = out[out.length-1]; if(u && f.a<=ppaMais1(u[1])) u[1] = f.b > u[1] ? f.b : u[1]; else out.push([f.a, f.b]); }
  return out.map(([a, b])=>`${ppaBr(a)} a ${ppaBr(b)}`).join(" e de ");
}
function ppaCruzar(tr){
  const an = tr.analise||{}, d = tr.dados||{}, fr = [], avisos = [], faltas = [], v = k => ppaV(tr, k), grupo = new Map();   // o mesmo vício é um só no PPP inteiro, com os intervalos somados
  const hojeIso = hoje(), emissao = isoBr(v("cadastro.emissao")) || hojeIso;
  // o campo ilegível ou cortado que a conferência não corrigiu pede nova via
  ppaCampos(tr).filter(x=>x.f && /ilegível|cortado/.test(x.f.estado) && !((tr.conferencia||{})[x.k]||{}).valor)
    .forEach(x=>{ const o = `${PPA_ROT[x.c]||x.c}${x.i!=null ? ` do período ${x.i+1}` : ""} ${x.f.estado} na página ${x.pag}`; faltas.push(["legivel", `${o}: obter cópia legível`, o]); });
  (d.periodos||[]).forEach((_, i)=>{
    const P = c => v(`periodos.${i}.${c}`), ini = isoBr(P("inicio")), fim = isoBr(P("fim")) || emissao, ag = P("agente");
    const categoria = () => { const cargo = P("cargo") || P("funcao"); if(ini && ini<="1995-04-28") avisos.push(`Até 28/04/1995, conferir a categoria profissional pelo cargo${cargo ? ` (${cargo})` : ""}.`); };
    if(!ini || !ag) categoria();
    if(!ini || !ag) return faltas.push(["agente", `Período ${i+1} sem ${!ini ? "data de início" : "agente"} legível: a fração não se calcula`, `Período ${i+1} sem ${!ini ? "data de início" : "agente"}`]);
    if(fim < ini) return faltas.push(["agente", `Período ${i+1} com o fim (${ppaBr(fim)}) anterior ao início (${ppaBr(ini)}): a fração não se calcula`, `Período ${i+1} com o fim (${ppaBr(fim)}) anterior ao início (${ppaBr(ini)})`, "Datas corretas do período"]);
    if(PPA_SEM.test(ppaPlano(ag).replace(/^(?:(?:na|[fqbema])\s*-\s*)?(?:\d\d\.\d\d\.\d{3}\s*-\s*)?/, ""))){ categoria(); fr.push({k:`${i}|${ini}`, i, a:ini, b:fim, agente:ag, medida:"", cand:[], id:"", fora:true, nota:"o PPP declara não haver agente nocivo", obst:[], falta:[]}); return; }
    const plano = ppaPlano(ag), ruido = /ruido|pressao sonora/.test(plano), bio = PPA_BIO.test(plano), eletr = /eletric|tensao/.test(plano), nv = ppaNivel(P("intensidade"));
    const tec = [P("tecnica"), P("norma"), P("intensidade")].join(" "), epi = /^s/i.test(P("epi_eficaz")), ca = P("ca"), resp = P("responsavel") || P("conselho"), respQ = P("responsavel_periodo");
    const cita = c => P(c) ? `“${P(c)}”` : "em branco";
    const est = c => { const f = ppaCampoIa(tr, `periodos.${i}.${c}`); return f && !P(c) ? f.estado : ""; }, ruim = c => /ilegível|cortado/.test(est(c));
    const negaReq = /(^|[^a-z])n(ao)?(?![a-z])/.test(ppaPlano(P("epi_requisitos")));   // algum item do campo 15.9 respondido "N"
    // F1591 · o PPP eletrônico do Meu INSS traz o registro no conselho e deixa o nome em branco: o registro identifica o responsável
    // o trecho que cada responsável cobre; sem a data final, segue até o fim do período
    const cobre = resp && !/^\s*at[ée]\b/i.test(respQ) ? [...respQ.matchAll(/(\d{2}\/\d{2}\/\d{4})(?:\s*(?:a|à|até|-|–)\s*(\d{2}\/\d{2}\/\d{4}))?/gi)].map(m=>[isoBr(m[1]), m[2] ? isoBr(m[2]) : "9999-12-31"]).filter(([x, y])=>x && y) : [];
    if(resp && !cobre.length && (respQ || ruim("responsavel_periodo"))) avisos.push(`Período ${i+1}: conferir se o responsável pelos registros cobre todo o tempo trabalhado (Tema 208/TNU).`);
    const extra = [...PPA_MARCOS, ...cobre.flatMap(([x, y])=>[ppaMenos1(x), ...(y<"9999" ? [y] : [])])], minhas = [];
    for(const [a, b] of ppaDividir(ini, fim, extra)){
      const k = `${i}|${a}`, o = ruido ? null : ppaOutros(ag, P("intensidade"), a, b), bruto = ruido ? ppaRuido(a, b, nv, tec, /impacto/.test(plano)) : o.ids, misto = bruto[0]==="misto";
      const cand = bruto.filter(id=>{ const l = ppaLinha(id); return l && ppaCobre(l, a, b); });
      minhas.push({k, i, a, b, cand, misto, semLinha:bruto[0]==="sem linha", dbc:bruto[0]==="dbc", o});
    }
    // fora do ruído, a linha é sempre escolha de quem confere; a escolha feita numa fração vale para as demais do mesmo agente que a linha cobre
    const esc1 = an.escolhas||{}, doPeriodo = Object.keys(esc1).filter(k=>k.startsWith(`${i}|`)).map(k=>esc1[k]);
    for(const f of minhas){ const {k, a, b, cand} = f;
      const id = f.id = ruido ? cand[0]||"" : esc1[k]==="-" ? "" : cand.includes(esc1[k]) ? esc1[k] : doPeriodo.find(x=>cand.includes(x)) || "";
      const obst = f.obst = [], toca = x => { const l = ppaLinha(x); if(l && ppaToca(l, a, b)) obst.push(x); };
      const semResp = resp ? cobre.length && !cobre.some(([x, y])=>x<=a && y>=b) : !ruim("responsavel") && !ruim("conselho"), exige = ruido || b>"1996-10-13";   // IN 128, art. 281, § 4º-A, I, a
      if(epi){ if(ruido) toca("RU-12"); else if(bio){ toca("BI-05"); toca("BI-06"); } else { toca("EP-01"); if(!eletr && !PPA_CANC.test(plano) && id!=="QU-05") toca("EP-02"); }
        if(!ruido && (!ca || negaReq)) toca("EP-03"); }
      if(semResp && exige) toca("PR-02");
      PPA_PROVA.forEach(([x])=>{ if((an.prova||{})[x]) toca(x); });
      toca("TS-02");
      const falta = f.falta = [], pede = (chave, texto, esta, deve) => { falta.push(texto); const c = [chave, texto, esta, deve].join("|"), g = grupo.get(c) || {chave, texto, esta, deve, fs:[]}; g.fs.push({a, b}); grupo.set(c, g); };
      // o NEN é exigível desde 01/01/2004; antes, o PPP informa o valor da medição (IN 128, art. 292, I a IV e § 2º)
      if(f.misto || (id==="RU-11" && b<="2003-12-31")) pede("ruido_nen", "Falta o histograma ou a memória de cálculo do ruído", `Intensidade ${cita("intensidade")}, sem o histograma nem a memória de cálculo`, "Histograma ou memória de cálculo da medição, conforme o laudo");
      else if(id==="RU-10" && b<="2003-12-31") pede("ruido_nen", "Falta o valor medido do ruído, em dB(A)", `Intensidade ${cita("intensidade")}`, "Valor da medição do ruído em dB(A), conforme o laudo");
      else if(/^RU-(06|07|08|10|11|13|16)$/.test(id)){ const tecn = /^RU-(07|08|10)$/.test(id) && !/nho|nr/.test(ppaPlano(tec));
        pede(tecn ? "tecnica" : "ruido_nen", "Falta o NEN pela NHO-01, com a jornada e a norma de medição", tecn ? `Técnica ${cita("tecnica")}, sem a norma de medição` : `Intensidade ${cita("intensidade")}, sem o NEN`); }
      if(id==="RU-05" && !/\bnen\b/.test(ppaPlano(tec)) && ppaJornada(tec)!==8){ avisos.push(`Período ${i+1}: a NHO-01 sem o NEN vale no INSS apenas com a jornada de 8 horas na documentação.`); pede("ruido_nen", "Falta o NEN ou a jornada de 8 horas da medição pela NHO-01", `Intensidade ${cita("intensidade")}, sem o NEN nem a jornada da medição`, "NEN no campo 15.4 ou a indicação de que a medição se refere à jornada de 8 horas, conforme o laudo"); }
      if(f.dbc) pede("ruido_nen", "Ruído em dB(C): falta a medição em dB(A), com o NEN pela NHO-01", `Intensidade ${cita("intensidade")}, em dB(C), unidade do ruído de impacto, com a técnica ${cita("tecnica")}`, "Nível em dB(A), com o NEN no campo 15.4 e a metodologia da NHO-01 da FUNDACENTRO, conforme o laudo");
      // a medição corrigida passa à linha RU-05, a do NEN pela NHO-01
      f.depois = ruido && a>"2003-12-31" && nv.n>85 && (f.dbc || /^RU-(06|07|08|10|11|13|14)$/.test(id));
      if(id==="RU-14") pede("tecnica", "Falta separar as normas: limite da NR-15, Anexo 1, e dosimetria pela NHO-01, com o NEN ou a jornada", `Técnica ${cita("tecnica")} e norma ${cita("norma")}, sem separar o limite da metodologia`,
        "Limite de tolerância da NR-15, Anexo 1, e dosimetria pela NHO-01 da FUNDACENTRO, com o NEN no campo 15.4, conforme o laudo");
      if(/^QU-(02|13)$/.test(id)) pede("agente", "Falta o nome e o CAS do agente químico", `Agente ${cita("agente")}, sem o nome e o CAS do agente químico`, "Nome e número CAS de cada agente químico, conforme o laudo");
      if(id==="QU-04") pede("agente", "Falta a medição do agente pela NR-15, Anexo 11", `Agente ${cita("agente")}, sem a medição`, "Concentração medida do agente, conforme o laudo (NR-15, Anexo 11)");
      if(id==="CA-04") pede("agente", "Falta o IBUTG e a taxa metabólica do calor", `Agente ${cita("agente")}, sem o IBUTG nem a taxa metabólica`, "IBUTG e taxa metabólica da atividade, conforme o laudo (NR-15, Anexo 3)");
      if(eletr && ppaVolts(`${ag} ${P("intensidade")}`)==null) pede("agente", "Falta a tensão elétrica, em volts", `Agente ${cita("agente")}, sem a tensão`, "Tensão elétrica da exposição, em volts, conforme o laudo");
      if(/vibra/.test(plano) && b>"1997-03-05" && !/\d/.test(P("intensidade"))) pede("agente", "Falta a medição da vibração (aren e VDVR no corpo inteiro; aren nas mãos e nos braços)", `Agente ${cita("agente")}, intensidade ${cita("intensidade")}, sem a medição`, "Valores medidos da vibração, em aren (m/s²) e, no corpo inteiro, também em VDVR (m/s^1,75), conforme o laudo");
      if(epi && !ca && b>"1998-12-02") pede("epi_ca", "EPI eficaz “S” sem o número do CA", "EPI eficaz “S”, sem o número do CA");
      if(semResp && exige) pede("responsavel", "Sem responsável pelos registros ambientais", "Sem responsável pelos registros ambientais");
      else if(resp && est("responsavel_periodo")==="em branco" && exige) pede("responsavel", "Responsável pelos registros sem o período de atuação", "Responsável pelos registros sem o período de atuação");
      f.fora = !cand.length && !f.misto && !f.semLinha && (ruido || !!f.o.fora);
      f.nota = f.misto ? "níveis acima e abaixo do limite: conferir o histograma" : f.semLinha ? "trecho sem linha na matriz para a norma citada: pesquisar" : id ? "" : cand.length ? (esc1[k]==="-" ? "pesquisar antes de usar" : "linha da matriz a escolher") : f.dbc ? "medido em dB(C), e a norma exige dB(A)" : ruido ? "nível abaixo do limite da época" : f.o.nota;
    }
    const pesa = f => f.obst.filter(o=>ppaUnanime(an, o)!=="ACEITA").join(), igual = (x, y) => !PPA_CORTES.includes(x.b) && x.id===y.id && x.nota===y.nota && x.cand.join()===y.cand.join() && pesa(x)===pesa(y);
    const juntas = []; for(const f of minhas){ const u = juntas[juntas.length-1];
      if(u && igual(u, f)){ u.b = f.b; u.obst = [...new Set([...u.obst, ...f.obst])]; u.falta = [...new Set([...u.falta, ...f.falta])]; }
      else juntas.push({...f, agente:ag, livre:!ruido && f.cand.length>0, medida:[P("intensidade"), P("tecnica")].filter(Boolean).join(" · ")}); }
    fr.push(...juntas);
    // o que o agente não resolve e a pessoa precisa olhar
    if(juntas.some(f=>!(f.id && ppaUnanime(an, f.id)==="ACEITA") && f.a<="1995-04-28")) categoria();
    if(!ruido && epi && negaReq && fim>"1998-12-02") avisos.push(`Período ${i+1}: o campo 15.9 nega requisito do EPI, o que permite impugnar a eficácia.`);
    if(fim>"1995-04-28" && /\b(eventual|eventualmente|intermitente|ocasional|ocasionalmente|esporadic\w*)\b/.test(ppaPlano(`${P("atividades")} . ${v("cadastro.observacoes")}`).replace(/\bnao[\s-]+(ocasional|eventual|intermitente)(\s*(,|nem|e|ou)+\s*(nao\s+)?(intermitente|eventual|ocasional))*/g, " ")))
      avisos.push(`Período ${i+1}: as atividades ou as observações mencionam exposição eventual ou intermitente. Conferir a permanência.`);
  });
  // na lista, um item por vício, ainda que a medida mude; na carta, cada valor com o seu intervalo
  for(const g of grupo.values()) faltas.push([g.chave, `${g.texto}, de ${ppaFaixas([...grupo.values()].filter(x=>x.texto===g.texto).flatMap(x=>x.fs))}`, `${g.esta}, de ${ppaFaixas(g.fs)}`, g.deve]);
  return {fr, avisos:[...new Set(avisos)], faltas:faltas.filter((x, j, s)=>s.findIndex(y=>y[1]===x[1] && y[2]===x[2])===j)};
}
// a conferência concluída entra na retificação do PPP (F1511): os pontos que faltam e o PPP em branco
function pppConfAnalise(cliId, raiz){
  const out = [];
  for(const a of (D.anexos||[]).filter(x=>x.cliente_id===cliId && !x.oculto && ppaEhPpp(x) && pppEmBranco(x.texto) && !pppTrDoCliente(cliId).some(t=>t.anexo_id===x.id))){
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
// a posição igual nas seis instâncias; vazio quando há diferença entre elas
const ppaUnanime = (an, id) => { const vs = new Set(PPA_INST.map(([x])=>ppaValor(an, id, x).v)); return vs.size===1 ? [...vs][0] : ""; };
function ppaAtualizarChave(tr){
  const chave = `${tr.conferido_em||""}|${_ppaMz.versao}`, an = tr.analise||{};
  if(an.chave===chave) return an;
  tr.analise = {...an, chave, gerado_em:new Date().toISOString()};   // refeito: PPP, conferência ou versão da matriz mudaram
  api(`/rest/v1/ppp_transcricoes?id=eq.${tr.id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({analise:tr.analise})}).catch(()=>{});
  return tr.analise;
}
const ppaEscolha = (tr, f, casoId) => `<select aria-label="Linha da matriz" onchange="ppaEscolher('${tr.id}','${(f.ks||[f.k]).join(";")}',this.value,'${casoId}')"><option value="">Escolha a linha</option><option value="-"${((tr.analise||{}).escolhas||{})[f.k]==="-" ? " selected" : ""}>Nenhuma destas</option>${f.cand.map(id=>`<option value="${id}"${id===f.id ? " selected" : ""}>${id}: ${esc(ppaLinha(id).agente)}</option>`).join("")}</select>`;
// o mesmo agente com as mesmas linhas possíveis é uma decisão só, em qualquer período; as medidas ficam à vista, e o período que destoa se ajusta no Aprofundar
const ppaSemJuntos = l => [...l.reduce((m, f)=>{ const k = [f.agente, f.livre, f.nota, f.cand.join()].join("|"), u = m.get(k); if(u){ u.ks.push(f.k); u.fs.push(f); } else m.set(k, {...f, ks:[f.k], fs:[f]}); return m; }, new Map()).values()];
const ppaMedidas = f => { const ms = [...new Set(f.fs.map(x=>x.medida.split(" · ")[0]).filter(Boolean))]; return f.livre && ms.length>1 ? `<br><span class="meio-sub">Medidas: ${ms.map(esc).join(", ")}. A escolha vale para todos os períodos; o que destoar se ajusta em Aprofundar.</span>` : ""; };
let _ppaFundo = false;   // Aprofundar aberto: a janela se refaz a cada escolha e volta como estava
function pppQuadro(trId, casoId){
  const tr = ppaTr(trId); if(!tr || !_ppaMz) return;
  if(_ppaMz.erro || !_ppaMz.linhas.length) return aviso("A matriz de agentes não carregou: recarregue a página");
  const era = document.querySelector("#modal .ppa-quadro"), topo = era ? era.closest(".modal-cx").scrollTop : 0;
  const an = ppaAtualizarChave(tr), {fr, faltas, avisos} = ppaNoCaso(tr, casoId), emp = ppaV(tr, "cadastro.empresa") || "empresa não lida";
  const rotFr = f => `${ppaBr(f.a)} a ${ppaBr(f.b)}`, un = id => ppaUnanime(an, id), nomes = (id, v) => PPA_INST.filter(([x])=>ppaValor(an, id, x).v===v).map(([, n])=>n).join(", ");
  const faz = id => { const t = ppaLinha(id).providencia||""; return /^nenhuma/i.test(t) ? "" : ` ${esc(t)}`; };
  const escolha = f => ppaEscolha(tr, f, casoId);
  const linhas4 = ppaCruzar(tr).fr.map(f=>`<tr><td>${rotFr(f)}</td><td>${esc(f.agente)}${f.medida ? `<br><span class="meio-sub">${esc(f.medida)}</span>` : ""}</td><td>${f.livre ? escolha(f) : f.id ? `${f.id}: ${esc(ppaLinha(f.id).agente)}` : `- <span class="meio-sub">${esc(f.nota)}</span>`}</td>
      <td>${f.obst.filter(id=>un(id)!=="ACEITA").map(id=>`<span title="${esc(ppaLinha(id).agente)} (${esc(ppaLinha(id).periodo)})">${id}</span>`).join(", ") || "-"}</td><td>${f.falta.map(esc).join("<br>") || "-"}</td></tr>`).join("");
  // a posição depende da linha da matriz: os períodos do mesmo agente na mesma linha formam uma coluna
  const tabela = todas => { let h = ""; const fs = [...todas.reduce((m, f)=>{ const k = `${f.agente}|${f.id}`; m.has(k) ? m.get(k).fs.push(f) : m.set(k, {...f, fs:[f]}); return m; }, new Map()).values()]; for(let j = 0; j < fs.length; j += PPA_POR_QUADRO){
    const bl = fs.slice(j, j + PPA_POR_QUADRO);
    h += `<div class="ppa-rola"><table class="ppa-q"><thead><tr><th>Instância</th>${bl.map(f=>`<th>${ppaFaixas(f.fs)}<br><span class="meio-sub">${esc(f.agente)}</span></th>`).join("")}</tr></thead><tbody>
      ${PPA_INST.map(([x, n])=>`<tr><th scope="row">${n}</th>${bl.map(f=>{ const {v, c} = ppaValor(an, f.id, x);
        return `<td><button type="button" class="ppa-cel ppa-${ppaPlano(v).replace(/\s+/g, "-")}${c ? " ppa-corr" : ""}" onclick="ppaCorrigirCel('${tr.id}','${f.id}','${x}','${casoId}')"
          title="${c ? `Corrigida: ${esc(c.motivo)} (${esc(c.fonte)})` : "Corrigir esta célula"}">${PPA_CEL[v]||esc(v)}${c ? " *" : ""}</button></td>`; }).join("")}</tr>`).join("")}</tbody></table></div>`; } return h; };
  const ids = [...new Set(fr.map(f=>f.id).filter(Boolean))], das = id => fr.filter(f=>f.id===id), rotId = id => `${esc([...new Set(das(id).map(f=>f.agente))].join(", "))}, ${ppaFaixas(das(id))}`;
  const com = fr.filter(f=>f.id), diverso = com.filter(f=>!un(f.id)), igual = com.filter(f=>un(f.id)), sem = fr.filter(f=>!f.id), obst = [...new Set(fr.filter(f=>!f.fora || f.depois).flatMap(f=>f.obst))].filter(id=>un(id)!=="ACEITA");
  // à vista, no atendimento: onde há diferença entre as instâncias e a providência, em uma linha; o fundamento fica no Aprofundar
  const situ = id => un(id) ? `${PPA_CEL[un(id)]||un(id)} em todas as instâncias.` : ["DIVERGE", "CONDICIONAL"].filter(v=>nomes(id, v)).map(v=>`${PPA_CEL[v]}: ${nomes(id, v)}.`).join(" ");
  const fazer = ids.filter(id=>un(id)!=="ACEITA").map(id=>`<li><b>${rotId(id)}</b>. ${situ(id)}${faz(id)}</li>`)
    .concat(obst.filter(id=>!/^(TS-02|EP-03)$/.test(id)).map(id=>`<li><b>${esc(ppaLinha(id).agente)}</b>. ${un(id) ? situ(id) : nomes(id, "NEGA") ? `Nega: ${nomes(id, "NEGA")}.` : situ(id)}${faz(id)}</li>`)).join("");
  const plenas = igual.filter(f=>un(f.id)==="ACEITA"), porId = fs => [...new Set(fs.map(f=>f.id))].map(id=>{ const g = fs.filter(f=>f.id===id); return `${esc([...new Set(g.map(f=>f.agente))].join(", "))}, ${ppaFaixas(g)}`; }).join("; ");
  const aceitas = porId(plenas.filter(f=>!ppaBarra(an, f).length)), comBarra = plenas.filter(f=>ppaBarra(an, f).length), barradas = porId(comBarra);
  const motivos = ids.filter(id=>un(id)!=="ACEITA").map(id=>`<li><b>${id}</b>. ${esc(ppaLinha(id).fundamento)}</li>`).join("");
  const obsts = obst.map(id=>`<li><b>${id}</b>, ${esc(ppaLinha(id).agente)} (${esc(ppaLinha(id).periodo)}): ${un(id) ? situ(id) : PPA_INST.map(([x, n])=>`${n} ${PPA_CEL[ppaValor(an, id, x).v]||""}`).join(" · ")}</li>`).join("");
  const corr = (_ppaMz.correcoes||[]).map(c=>`<li><b>${esc(c.linha_id)}</b>, ${esc((PPA_INST.find(([x])=>x===c.instancia)||[, c.instancia])[1])}: ${PPA_CEL[c.valor_matriz]||esc(c.valor_matriz)} para ${PPA_CEL[c.valor_proposto]||esc(c.valor_proposto)}. ${esc(c.motivo)} <span class="meio-sub">Fonte: ${esc(c.fonte)}</span> <button type="button" class="btn-mini" onclick="ppaCorrecaoFeita('${c.id}','${tr.id}','${casoId}')" title="A matriz do repositório já foi corrigida: sai da lista">Feita</button></li>`).join("");
  caixa(`<div class="exp-tela ppa-tela ppa-quadro"><h3 style="margin:0 0 4px">PPP de ${esc(emp)}: posição de cada instância por período</h3>${ppaAvisoPagina(null, tr, false)}
    <p class="ppa-frase">${ppaMelhor(tr, fr)}</p>
    ${aceitas ? `<p class="ppa-okk">Aceita em todas as instâncias: ${aceitas}.</p>` : ""}
    ${barradas ? `<p class="ppa-sem"><b>Aceita pelo agente, com obstáculo</b> (${esc(ppaBarraTxt(an, comBarra))}): ${barradas}.</p>` : ""}
    ${ppaSemJuntos(sem).map(f=>`<p class="ppa-sem"><b>${esc(f.agente)}, ${ppaFaixas(f.fs)}</b>: ${f.livre ? escolha(f) : `${f.fora ? `${ppaForaRot(f).replace(/^Não/, "não")}. ` : ""}${esc(f.fora ? f.nota[0].toUpperCase() + f.nota.slice(1) : f.nota)}`}${ppaMedidas(f)}</p>`).join("")}
    ${avisos.map(t=>`<p class="ppa-sem">${esc(t)}</p>`).join("")}
    ${tabela(diverso) || (fr.length ? "" : `<p class="meio-sub">Sem fração calculada.</p>`)}
    ${fazer ? `<p class="gd-esp">O que fazer</p><ul class="ppp-canais ppa-fazer">${fazer}</ul>` : ""}
    ${faltas.length ? `<p class="gd-esp">Erros do PPP a corrigir</p><ul class="ppp-canais">${[...new Set(faltas.map(([, t])=>t))].map(t=>`<li>${esc(t)}</li>`).join("")}</ul>` : ""}
    <details class="ppa-fundo"${_ppaFundo ? " open" : ""} ontoggle="_ppaFundo=this.open"><summary class="btn-mini">Aprofundar</summary>
      <fieldset class="ppa-prova"><legend>Situação da prova</legend>${PPA_PROVA.map(([id, r])=>`<label class="ppp-chk"><input type="checkbox" ${(an.prova||{})[id] ? "checked" : ""} onchange="ppaProva('${tr.id}','${id}',this.checked,'${casoId}')"> ${r} (${id})</label>`).join("")}</fieldset>
      <p class="gd-esp">Frações e linhas da matriz</p>
      <div class="ppa-rola"><table class="ppa-q ppa-fr"><thead><tr><th>Fração</th><th>Agente e medida</th><th>Linha da matriz</th><th>Obstáculo</th><th>Falta para fechar a linha</th></tr></thead><tbody>${linhas4}</tbody></table></div>
      ${igual.length ? `<p class="gd-esp">Posição igual em todas as instâncias</p>${tabela(igual)}` : ""}
      ${motivos ? `<p class="gd-esp">Fundamento de cada linha</p><ul class="ppp-canais">${motivos}</ul>` : ""}
      ${obsts ? `<p class="gd-esp">Obstáculos</p><ul class="ppp-canais">${obsts}</ul>` : ""}
      ${corr ? `<p class="gd-esp">Correções da matriz a fazer</p><ul class="ppp-canais">${corr}</ul>` : ""}
      <p class="meio-sub ppa-rod">Matriz de agentes, versão ${esc(_ppaMz.versao)}, carregada em ${fmtTS(_ppaMz.carregada_em)} · quadro gerado em ${fmtTS(an.gerado_em)}. Interno: não vai à peça, ao requerimento nem à mensagem ao cliente.</p></details>
    <div class="ppa-rodape"><span class="ppa-ind"><button type="button" class="btn-mini" onclick="pppTodos('${tr.cliente_id}','${casoId}')" title="Todos os PPPs lidos do cliente, período por período">Enquadramento</button>
      <button type="button" class="btn-mini" onclick="pppConferirTr('${tr.id}','${casoId}')" title="Ver ou editar a leitura do PPP ao lado do PDF">Ver leitura</button></span>
      <span class="ppa-ind"><button type="button" class="btn-mini${faltas.length ? " forte" : ""}" onclick="ppaRetificar('${tr.id}','${casoId}')" title="Abrir a carta já preenchida, ao lado do PPP">Pedir retificação</button>
      <button type="button" class="btn-mini" onclick="ppaGravarAnalise('${tr.id}','${casoId}')">Gravar análise</button></span></div></div>`);
  document.querySelector("#modal .modal-cx").scrollTop = topo;
}
// a carta de retificação já preenchida com os dados e os erros deste PPP, ao lado da página dele
const ppaMesma = (p, tr) => p.anexo_id ? p.anexo_id===tr.anexo_id : !soDig(p.cnpj||"") || soDig(p.cnpj).slice(0, 8)===soDig(ppaV(tr, "cadastro.cnpj")).slice(0, 8);
function ppaPreencher(c, tr, base){
  const p = JSON.parse(JSON.stringify(base)), v = k => ppaV(tr, k).trim(), dia = t => ppaBr(isoBr(t)) || t, n = ((tr.dados||{}).periodos||[]).length - 1, cnpj = soDig(v("cadastro.cnpj"));
  const adm = dia(v("cadastro.admissao")), vs = pppVinculos(c).filter(x=>cnpj && soDig(x.codigo).slice(0, 8)===cnpj.slice(0, 8)), vinc = vs.find(x=>dia(x.inicio)===adm) || (vs.length===1 && !adm ? vs[0] : null);
  const fim = isoBr(v(`periodos.${n}.fim`)), em = isoBr(v("cadastro.emissao"));
  const novo = {razao:v("cadastro.empresa"), cnpj:cnpj.length===14 ? cnpj : "", admissao:adm || (vinc ? vinc.inicio : ""), funcao:v(`periodos.${n}.funcao`) || v(`periodos.${n}.cargo`), ppp_data:dia(v("cadastro.emissao")), vinculo_seq:vinc ? vinc.seq : "",
    // o último dia do PPP é a saída apenas quando anterior à emissão; no contrato em curso vale o CNIS
    saida:vinc ? vinc.fim || (pppAtivo(vinc) ? "até hoje" : "") : fim && em && fim < em ? ppaBr(fim) : ""};
  for(const [k, x] of Object.entries(novo)) if(x!=="" && !String(p[k]??"").trim()) p[k] = x;
  const e = pppEmpresa(p.cnpj, p.razao);
  if(e && !(p.endereco||"").trim() && e.endereco) p.endereco = e.endereco;
  if(e && !(p.email||"").trim() && pppEmailDe(e)) p.email = pppEmailDe(e);
  const vic = p.vicios = p.vicios||{}, auto = p.auto||{}, por = {};
  for(const [k, t, esta, deve] of ppaCruzar(tr).faltas){ const g = por[k] = por[k] || {esta:[], deve:new Set()}; g.esta.push(esta||t); g.deve.add(deve || PPP_VICIOS.find(x=>x[0]===k)[3]); }
  for(const [k, g] of Object.entries(por)){
    const x = {esta:g.esta.join("; "), deve:[...g.deve].join("; ")}, meu = vic[k] && (vic[k].esta||"").trim();
    // o ponto que a pessoa redigiu ou desmarcou fica como está; o preenchido pelo CRM acompanha a leitura
    if(meu ? meu===auto[k] && meu!==x.esta : vic[k] || auto[k]!==x.esta) vic[k] = x;
    auto[k] = x.esta;
  }
  return Object.assign(p, {auto, anexo_id:tr.anexo_id});
}
async function ppaRetificar(trId, casoId){
  const tr = ppaTr(trId), c = tr && D.cliPorId.get(tr.cliente_id); if(!c) return;
  const antes = JSON.parse(JSON.stringify(pppDe(c))), mesma = ppaMesma(antes, tr), outras = (c.campos||{}).ppp_outras||{};
  if(!mesma && !antes.anexo_id && !await confirmar(`Trocar os dados da retificação guardada (${antes.razao||"outra empresa"}) pelos deste PPP?`)) return;
  await pppCarregar();
  const p = ppaPreencher(c, tr, ppaRascunho(c, tr)), mudou = JSON.stringify(p)!==JSON.stringify(antes);
  // a carta de outro PPP sai da tela e fica guardada, com o que a pessoa escreveu nela
  if(mudou && !await gravarCamposCli(c, {ppp:p, ...(!mesma && antes.anexo_id ? {ppp_outras:{...outras, [antes.anexo_id]:antes}} : {})})) return;
  const pg = ppaCampos(tr).find(x=>x.c==="agente");
  _ppaConf = {trId, pag:pg ? pg.pag : 1, doc:null, lado:true};
  abrirGeradorDoc(c.id, "ppp_carta", {trId, casoId});
  ppaRenderPagina();
  if(mudou) gdDepois("Pedido preenchido com os dados do PPP", ()=>gravarCamposCli(c, {ppp:antes, ppp_outras:outras}));
}
// F1601 · todos os PPPs lidos do cliente em uma tela: cada período com a posição de cada instância, o que corrigir e as cartas prontas
const ppaRascunho = (c, tr) => { const p = pppDe(c); return ppaMesma(p, tr) ? p : ((c.campos||{}).ppp_outras||{})[tr.anexo_id] || {}; };
// o cliente com os dados da carta deste PPP, em memória: as folhas saem dele sem trocar a carta que está na tela
const ppaCliCarta = (c, tr) => ({...c, campos:{...(c.campos||{}), ppp:ppaPreencher(c, tr, ppaRascunho(c, tr))}});
const PPA_CURTO = {responsavel:"responsável pelos registros", ruido_nen:"medição do ruído", tecnica:"norma da medição", agente:"dados do agente", epi_ca:"número do CA", legivel:"trecho ilegível"};
const ppaFaltaCarta = c2 => [...new Set([...faltaParaDocs(c2), ...pppFalta(c2, "ppp_carta")])];
function ppaTodosDe(cliId, casoId){
  const its = ppaCarregar(cliId).itens, docs = ppaDocs(ppaCasoPa(cliId, casoId)), ini = t => ((t.dados||{}).periodos||[]).map((_, i)=>isoBr(ppaV(t, `periodos.${i}.inicio`))).filter(Boolean).sort()[0] || "9";
  const trs = docs.map(a=>its.find(t=>t.anexo_id===a.id)).filter(Boolean).sort((x, y)=>ini(x) < ini(y) ? -1 : 1);
  return {trs, ler:docs.filter(a=>{ const t = its.find(x=>x.anexo_id===a.id); return !_ppaAgora.has(a.id) && (t ? t.estado!=="conferido" && !t.divergencias && !t.segunda : ppaDigitalizado(a) || !pppEmBranco(a.texto)); }), branco:docs.filter(a=>!its.some(t=>t.anexo_id===a.id) && !ppaDigitalizado(a) && pppEmBranco(a.texto))};
}
async function pppTodos(cliId, casoId){
  const c = D.cliPorId.get(cliId); if(!c || !_ppaMz) return;
  if(_ppaMz.erro || !_ppaMz.linhas.length) return aviso("A matriz de agentes não carregou: recarregue a página");
  await pppCarregar();
  const era = document.querySelector("#modal .ppa-geral"), topo = era ? era.closest(".modal-cx").scrollTop : 0;
  const {trs, ler, branco} = ppaTodosDe(cliId, casoId), n = PPA_INST.length; let prontas = 0;
  const maiusc = t => t[0].toUpperCase() + t.slice(1), depois = d => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate()+1); return x.toISOString().slice(0, 10); };
  const blocos = trs.map(tr=>{
    const conf = tr.estado==="conferido", an = conf ? ppaAtualizarChave(tr) : tr.analise||{}, {fr, faltas} = ppaNoCaso(tr, casoId), pag = ppaFaltaPagina(null, tr);
    const falta = conf && faltas.length ? ppaFaltaCarta(ppaCliCarta(c, tr)) : [], pronta = conf && faltas.length && !falta.length; if(pronta) prontas++;
    // três respostas: a instância que aceita o agente e nega pelo obstáculo, a que diverge e a condicional dizem Depende; o motivo fica na dica e no Quadro
    const cel = (f, x) => { const {v} = ppaValor(an, f.id, x), ob = v!=="NEGA" && ppaBarra(an, f).some(id=>ppaValor(an, id, x).v==="NEGA");
      return ob ? ["Depende", maiusc(ppaBarraTxt(an, [f]))] : v==="ACEITA" || v==="NEGA" ? [PPA_CEL[v], ""] : v==="NÃO LOCALIZADO" ? ["Pesquisar", PPA_CEL[v]] : [v==="CONDICIONAL" ? PPA_CEL[v] : "Depende", PPA_CEL[v]||v]; };
    const nome = t => { const l = t.replace(/^\d\d\.\d\d\.\d{3}\s*-\s*/, ""); return l.length>38 ? l.slice(0, 36).trim() + "…" : l; };
    const lins = [];   // frações seguidas do mesmo agente com as mesmas respostas são uma linha
    for(const f of [...fr].sort((x, y)=>x.a < y.a ? -1 : x.a > y.a ? 1 : 0)){
      const cs = f.id ? PPA_INST.map(([x])=>cel(f, x)) : [], ch = JSON.stringify([f.agente, f.medida, f.id ? cs : f.nota]), u = lins.find(l=>l.ch===ch && depois(l.b)===f.a);
      if(u) u.b = f.b; else lins.push({ch, f, cs, a:f.a, b:f.b});
    }
    const td = ([t, dica], k = 1) => `<td${k>1 ? ` colspan="${k}"` : ""}><span class="ppa-cel ppa-${{Aceita:"aceita", Nega:"nega"}[t]||"condicional"}"${dica ? ` title="${esc(dica)}"` : ""}>${t}${k>1 ? " em todas" : ""}</span></td>`;
    const lin = ({f, cs, a, b}) => `<tr><th scope="row">${ppaBr(a)} a ${ppaBr(b)}</th><td title="${esc([f.agente, f.medida].filter(Boolean).join(" · "))}">${esc(nome(f.agente))}${/\d/.test(f.medida) ? ` <span class="meio-sub">${esc(f.medida.split(" · ")[0].replace(/ \(Limite de Toler[^)]*\)/i, ""))}</span>` : ""}</td>${
      !cs.length ? `<td colspan="${n}">${f.fora ? `<span class="ppa-cel ppa-nega">${ppaForaRot(f)}</span> ` : ""}<span class="meio-sub" title="${esc(maiusc(f.nota))}">${f.fora ? esc(maiusc(f.nota)) : "Pesquisar"}</span>${conf && f.livre ? ` <button type="button" class="btn-mini" onclick="pppQuadro('${tr.id}','${casoId}')" title="${esc(maiusc(f.nota))}">Escolher</button>` : ""}</td>`
      : cs.every(x=>x[0]===cs[0][0]) ? td([cs[0][0], [...new Set(cs.map(x=>x[1]).filter(Boolean))].join("; ")], n) : cs.map(x=>td(x)).join("")}</tr>`;
    const ret = [...new Set(faltas.map(([k])=>PPA_CURTO[k]||k))].join(", ");
    return `<tbody class="ppa-um" data-tr="${tr.id}"><tr class="ppa-emp"><th scope="rowgroup" colspan="${n+2}"><div><span>${esc(ppaV(tr, "cadastro.empresa") || "Empresa não lida")}${conf && !pag ? "" : ` <span class="ppa-lin-s crit"${pag ? ` title="${esc(pag)}"` : ""}>${[!conf && "A conferir", pag && "Falta página"].filter(Boolean).join(" · ")}</span>`}</span>
      ${conf ? `<button type="button" class="btn-mini" onclick="pppQuadro('${tr.id}','${casoId}')" title="Fundamento, providências e correção de cada posição">Quadro</button>` : `<button type="button" class="btn-mini" onclick="pppConferirTr('${tr.id}','${casoId}')">Conferir</button>`}</div></th></tr>
      ${lins.map(lin).join("") || `<tr><td colspan="${n+2}"><span class="meio-sub">Sem período calculado</span></td></tr>`}
      ${ret ? `<tr class="ppa-ret"><td colspan="${n+2}"><div><span title="${esc([...new Set(faltas.map(([, t])=>t))].join("\n"))}"><b>Retificar</b>: ${esc(ret)}${fr.some(f=>f.depois) ? `<br>${esc(ppaDepois(tr, fr))}` : fr.some(f=>f.ec) && fr.every(f=>f.fora) ? `<br>A retificação aproveita ${fr.some(f=>f.ec==="pcd") ? "à aposentadoria especial e, na 9ª Turma do TRF3, à da pessoa com deficiência" : "apenas à aposentadoria especial"}.` : ""}</span>${conf ? `<button type="button" class="btn-mini" onclick="ppaRetificar('${tr.id}','${casoId}')" title="${pronta ? "Carta pronta: abrir ao lado do PPP" : esc(`Falta para a carta: ${falta.join(", ")}`)}">${pronta ? "Ver carta" : "Completar carta"}</button>` : ""}</div></td></tr>` : ""}</tbody>`; }).join("");
  caixa(`<div class="exp-tela ppa-tela ppa-geral"><h3 style="margin:0 0 8px">Enquadramento dos PPPs</h3>
    ${ler.length || branco.length ? `<p class="ppa-ind">${ler.length ? `<span>${ler.length} a ler</span><button type="button" class="btn-mini" onclick="ppaLerFaltam('${cliId}','${casoId}')" title="Iniciar agora as leituras que faltam">Ler agora</button>` : ""}${branco.length ? `<span title="${esc(branco.map(a=>a.nome).join("\n"))}">${branco.length} em branco</span><button type="button" class="btn-mini" onclick="pppAbrir('${cliId}','${casoId}')" title="Solicitar o PPP preenchido à empresa">Pedir</button>` : ""}</p>` : ""}
    ${blocos ? `<div class="ppa-rola" tabindex="0" role="region" aria-label="Períodos de cada PPP e posição de cada instância"><table class="ppa-q"><thead><tr><th>Período</th><th>Agente</th>${PPA_INST.map(([, t])=>`<th title="${t}">${t.replace(/ \(.*/, "").replace("Turmas ", "").replace(", STJ e ", "/STJ/")}</th>`).join("")}</tr></thead>${blocos}</table></div>` : `<p class="meio-sub">Nenhum PPP lido.</p>`}
    <div class="ppa-rodape"><button type="button" class="btn-mini${prontas ? " forte" : ""} ppa-prox" ${prontas ? "" : "disabled"} onclick="ppaImprimirCartas('${cliId}','${casoId}')" title="Imprimir a carta e a procuração de cada PPP com carta pronta, e guardar em Documentos">Imprimir cartas (${prontas})</button></div></div>`);
  document.querySelector("#modal .modal-cx").scrollTop = topo;
}
async function ppaLerFaltam(cliId, casoId){
  for(const a of ppaTodosDe(cliId, casoId).ler){ const t = ppaCarregar(cliId).itens.find(x=>x.anexo_id===a.id); await (t ? pppSegunda(t.id) : pppAgora(a.id)); }
  if(document.querySelector("#modal .ppa-geral")) pppTodos(cliId, casoId);
}
function ppaImprimirCartas(cliId, casoId){
  const c = D.cliPorId.get(cliId); if(!c) return;
  const esp = especieDoContrato(c, D.casosDoCliente.get(cliId)||[]), procs = new Set(), folhas = [], rots = new Set();
  for(const tr of ppaTodosDe(cliId, casoId).trs.filter(t=>t.estado==="conferido" && ppaCruzar(t).faltas.length)){
    const c2 = ppaCliCarta(c, tr), raiz = soDig(pppDe(c2).cnpj||"").slice(0, 8); if(ppaFaltaCarta(c2).length) continue;
    for(const ch of procs.has(raiz) ? ["ppp_carta"] : DOCS_PPP){ const d = corpoDoDoc(ch, c2, esp); folhas.push(folhaDoc(d, c2)); rots.add(d.rot); }   // uma procuração por empresa
    procs.add(raiz);
  }
  if(!folhas.length) return;
  const titulo = `Retificação do PPP — ${c.nome}`;
  janelaImpressao(titulo, folhas.join("")); registrarDocGerado(cliId, [...rots], []); guardarDocGerado(cliId, [...rots], htmlImpressao(titulo, folhas.join("")), []);
}
// a coluna do PPP no gerador, com todas as páginas do PDF
function ppaLadoHtml(tr){
  const n = Math.max(tr.paginas||1, ...ppaPaginas(tr));
  return ppaPdfHtml(`<span class="bgrupo">${Array.from({length:n}, (_, i)=>`<button type="button" class="btn-mini" aria-pressed="${i+1===_ppaConf.pag}" data-ppa-pg="${i+1}" onclick="ppaIrPagina(${i+1})">Página ${i+1}</button>`).join("")}</span>`);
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
  document.querySelector("#modal .ppa-geral") ? pppTodos(tr.cliente_id, casoId) : pppQuadro(tr.id, casoId);
}
function ppaEscolher(trId, k, id, casoId){ const tr = ppaTr(trId); if(tr) ppaGravarAn(tr, {...(tr.analise||{}), escolhas:{...((tr.analise||{}).escolhas||{}), ...Object.fromEntries(k.split(";").map(x=>[x, id]))}}, casoId); }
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
function ppaTexto(tr, casoId){
  const an = tr.analise||{}, {fr, faltas, avisos} = ppaNoCaso(tr, casoId), emp = ppaV(tr, "cadastro.empresa") || "empresa não lida";
  const rot = f => `${ppaBr(f.a)} a ${ppaBr(f.b)}, ${f.agente}${f.id ? ` (${f.id})` : ""}`;
  const ls = [`PPP de ${emp}, conferido em ${fmtTS(tr.conferido_em)}. Matriz de agentes, versão ${_ppaMz.versao}; quadro gerado em ${fmtTS(an.gerado_em)}.`, ""];
  for(const f of fr){
    ls.push(`Fração ${rot(f)}${f.medida ? `; ${f.medida}` : ""}.`);
    ls.push(f.id ? PPA_INST.map(([x, n])=>{ const {v, c} = ppaValor(an, f.id, x); return `${n}: ${PPA_CEL[v]||v}${c ? ` (célula corrigida: ${c.motivo}; fonte: ${c.fonte})` : ""}`; }).join("; ") + "."
      : `${f.fora ? ppaForaRot(f) : "Sem posição definida"}: ${f.nota}.`);
    const obst = f.obst.filter(id=>ppaUnanime(an, id)!=="ACEITA");
    if(obst.length) ls.push(`Obstáculo: ${obst.map(id=>`${id}, ${ppaLinha(id).agente}`).join("; ")}.`);
    ls.push("");
  }
  const fp = ppaFaltaPagina(null, tr); if(fp) ls.push(`Falta página do PPP: ${fp}. A análise considera apenas as páginas existentes.`, "");
  if(avisos.length) ls.push("A conferir:", ...avisos.map(t=>`- ${t}`), "");
  ls.push(ppaMelhor(tr, fr), "");
  if(faltas.length) ls.push("Vícios para a retificação do PPP:", ...new Set(faltas.map(([, t])=>`- ${t}`)));
  return ls.join("\n").trim();
}
async function ppaGravarAnalise(trId, casoId){
  const tr = ppaTr(trId), k = tr && ppaCasoPa(tr.cliente_id, casoId); if(!k) return;
  const texto = ppaTexto(tr, casoId), emp = ppaV(tr, "cadastro.empresa") || "empresa não lida";
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)))].map(b=>b.toString(16).padStart(2, "0")).join("");
  try{
    await api("/rest/v1/analises_ia", {method:"POST", headers:{Prefer:"return=minimal"},
      body:JSON.stringify({cliente_id:k.cliente_id, caso_id:k.id||null, titulo:`PPP de ${emp}: posição de cada instância por período`, texto, projeto:"CRM", hash, autor_id:eu.id})});
  }catch(e){ if(e.status===409) return aviso("Esta análise já está gravada, sem mudança", false); return aviso("Não foi possível gravar a análise: tente de novo"); }
  if(typeof _anIa!=="undefined") _anIa.delete(k.cliente_id);
  fecharCaixa(); repintaExt(k);
  aviso("Análise gravada no cartão Análises", false);
}
