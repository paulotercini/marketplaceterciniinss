const TRAMITA = {escritorio:"Escritório", inss:"INSS", conselho:"CRPS", judicial:"Judicial",
  pagamento:"Pagamento", encerrado:"Encerrado", aposentadoria_futura:"Aposentadoria futura"};
const lcCop = (v, rot) => `<span class="cop lc-num" data-cop="${esc(v)}" data-cop-msg="${esc(rot)} copiado" title="clique para copiar">${esc(v)}</span>`;
// F1527/F1529 · cada número do caso se corrige (✎), se move a outro caso (⇄) ou se retira deste (✕) ali mesmo, com Desfazer
// e a marca "mov:" que a sincronização do To Do respeita; aba "cnj" processo, "crps" recurso, "inss" protocolo, "nb" benefício
function lcCorNum(k, aba, d, nome){
  if(!(typeof podeExcluir==="function" && podeExcluir()) || !d) return "";
  const nb = aba==="nb", b = (f, ic, tit) => `<button class="lapis" onclick="${f}" title="${esc(tit)}" aria-label="${esc(tit)}">${ic}</button>`;
  return (nb ? (d===soDig(k.nb) ? "" : b(`lcCorrigirNb('${k.id}','${d}')`, "✎", `corrigir ${nome}`)) : b(`corCorrigir('${k.id}','${aba}','${d}')`, "✎", `corrigir ${nome}`))
    + (corPodeLevar(k) ? b(nb ? `lcMoverNb('${k.id}','${d}')` : `corMover('${k.id}','${aba}','${d}')`, "⇄", `levar ${nome} a outro caso deste cliente`) : "")
    + b(nb ? `lcTirarNb('${k.id}','${d}')` : `corRetirar('${k.id}','${aba}','${d}')`, "✕", `retirar ${nome} deste caso`);
}
// F1551 · o segundo NB tinha apenas ⇄ e ✕
async function lcCorrigirNb(id, d){
  const k = D.casoPorId.get(id); if(!k) return;
  const v = await pedirPc("Corrigir o NB", edCampo("NB","nb",fmtNb(d),"required"), "Gravar"); if(!v) return;
  const novo = soDig(v.nb);
  if(novo===d) return;
  if(!novo || nbsDoCaso(k).some(n=>soDig(n)===novo)) return aviso(novo ? "Este NB já está no caso" : "Informe o NB");
  await casoGravar(k, {nbs:(k.nbs||[]).map(n=>soDig(n)===d ? novo : n)}, "NB corrigido");
}
function lcMoverNb(id, d){
  const k = D.casoPorId.get(id); if(!k) return;
  caixa(`<h3 style="margin:0 0 6px">Levar o NB ${esc(fmtNb(d))}</h3><p class="meio-sub">Escolha o caso de destino.</p>
    <div class="esp-lista">${corDestinos(k).map(x=>`<button class="esp-it" onclick="lcMoverNbOk('${id}','${d}','${x.id}')">${esc(rotCurtoCaso(x))}</button>`).join("")}</div>`);
}
async function lcMoverNbOk(id, d, paraId){
  fecharCaixa();
  const k = D.casoPorId.get(id), antes = {nb:k.nb||null, nbs:k.nbs||[]};   // F1551 · o principal volta como principal
  if(!await moverNumero("nb", d, id, paraId)) return aviso("Não foi possível levar o NB");
  repintarFicha(); avisoDesfazer(`NB levado a ${rotCurtoCaso(D.casoPorId.get(paraId)||{})}`, async ()=>{ if(await moverNumero("nb", d, paraId, id)){ await patchCaso(id, antes); Object.assign(k, antes); } repintarFicha(); });
}
async function lcTirarNb(id, d){
  const k = D.casoPorId.get(id); if(!k) return;
  if(!await confirmar(`Retirar o NB ${fmtNb(d)} deste caso?\n\n${noModelo("O", "A sincronização do To Do não o devolve, e o")} Desfazer reverte.`)) return;
  const resto = nbsDoCaso(k).filter(n=>soDig(n)!==d);
  await casoGravar(k, {nb:resto[0]||null, nbs:resto.slice(1), arquivados:{...(k.arquivados||{}), [`mov:nb:${d}`]:{para:null, por:eu.id, em:new Date().toISOString()}}}, `NB ${fmtNb(d)} retirado do caso`);
}
function lcNumeros(k){
  const lcCor = (aba, d, nome) => lcCorNum(k, aba, d, nome);
  const prev = ehPrev(k), nbs = prev ? nbsDoCaso(k) : [], nups = prev ? crpsNups(k) : [], procs = processosDoCaso(k);
  const par = trilhaParalela(k), j = dadosJudiciais(k);
  const linha = (rot, itens, add, tit) => `<div class="lc-linha"><span class="lc-k">${rot}</span>${itens.join("")}
    <button class="lc-add" onclick="${add}" title="${esc(tit)}" aria-label="${esc(tit)}">+</button></div>`;
  const partes = [];
  // F504 · a tramitação e o aviso da etapa saíram do quadro de detalhes e abrem aqui, no alto
  const fe = faseEfetiva(k), tram = (TRAMITA[fe] || NOME_FASE[fe] || fe || "") + (k.fase==="outro" && fe!=="outro" ? " · prazo correndo" : "");
  if(tram) partes.push(`<div class="lc-linha lc5-tram"><span class="lc-f"><span class="lc-k">Tramitação</span>${(a=>a
    ? (rotA=>a.replace('class="lc-acesso"', 'class="lc-tram lc-tram-link"').replace(/^(<(a|button)\b[^>]*>)[\s\S]*$/, (_, ab, tg)=>`${ab}<span class="lc-tram-n">${esc(tram)}</span> · abrir no ${esc(rotA)}${IC_SVG.ir}</${tg}>`))(a.replace(/<[^>]*>/g, "").replace("↗", "").trim())
    : `<span class="lc-tram">${esc(tram)}</span>`)(acessosDoCaso(k).atual[0])}</span></div>`);
  (a=>a && partes.push(`<div class="lc-linha lc5-tram"><span class="lc-f lc-etapa-aviso" title="etapa do caso: ${esc(k.etapa||"a definir")}">${a}</span></div>`))(etapasDaFase(k).length ? avisoEtapa(k) : "");
  // F162 · o NB principal se troca ali mesmo (o + só acrescenta outro)
  if(nbs.length) partes.push(linha("NB", [
      `<span id="lcnb-nb-${k.id}">${k.nb?lcCop(fmtNb(k.nb),"NB"):""}<button class="lapis" title="trocar ou apagar o NB principal" onclick="editarFato('${k.id}','nb','lcnb')">✎</button>${lcCor("nb", soDig(k.nb), "o NB "+fmtNb(k.nb))}</span>`,
      ...nbs.filter(n=>n!==String(k.nb||"").trim()).map(n=>`<span class="lc-f">${lcCop(fmtNb(n),"NB")}${lcCor("nb", soDig(n), "o NB "+fmtNb(n))}</span>`)],
    `lcNovoNb('${k.id}')`, "acrescentar outro NB"));
  if(nups.length) partes.push(linha("E-SisREC", nups.map(n=>`<span class="lc-f">${lcCop(formatarNup(n),"Número do recurso")}${lcCor("crps", soDig(n), "o recurso "+formatarNup(n))}</span>`), `lcNovoNup('${k.id}')`, "acrescentar outro recurso"));
  if(procs.length) partes.push(linha("Judicial", [
      ...procs.map(p=>`<span class="lc-f">${lcCop(fmtProc(p.numero),"Número do processo")}${
        (p.principal&&procs.length>1)?`<span class="lc-papel">principal</span>`:""}${
        p.nosso?"":`<span class="lc-papel">só acompanho</span>`}${
        (par&&soDig(par.numero)===soDig(p.numero))?`<span class="lc-papel ins" title="mandado de segurança que corre em paralelo, para destravar o recurso">MS · instrumental</span>`
        : p.papel==="ms"?`<span class="lc-papel ins" title="mandado de segurança">MS</span>`
        : p.papel==="cumprimento"?`<span class="lc-papel" title="cumprimento de sentença, RPV ou precatório">Cumprimento</span>`:""}${
        lcCor("cnj", soDig(p.numero), "o processo "+fmtProc(p.numero))}</span>`),
      j&&j.rito?`<span class="lc-papel">${esc(j.rito)}</span>`:"",
      j&&j.orgao?`<span class="lc-vazio" title="${esc(tituloOrgao(j.orgao)||j.orgao)}">${esc(String(tituloOrgao(j.orgao)||j.orgao).split(" - ")[0])}</span>`:"",
      botoesPjeDoCaso(k, "btn-mini", ' style="text-decoration:none"')
    ], `lcNovoProc('${k.id}')`, "acrescentar outro processo"));
  const outros = acessosDoCaso(k).outros;
  if(outros.length) partes.push(`<div class="lc-linha"><span class="lc-k">Acessos</span>${outros.join("")}</div>`);
  const falta = [["NB","lcNovoNb",prev && !nbs.length],["E-SisREC","lcNovoNup",prev && !nups.length],["Judicial","lcNovoProc",!procs.length]].filter(x=>x[2]);
  if(falta.length) partes.push(`<div class="lc-linha"><span class="lc-k">Incluir</span>${
    falta.map(([r,f])=>`<button class="btn-mini" onclick="${f}('${k.id}')">+ ${r}</button>`).join("")}</div>`);
  // F1231 · a lista dos números retirados (Processos soltos) e dos ignorados, de todo o escritório
  if(typeof podeExcluir==="function" && podeExcluir()) partes.push(`<div class="lc-linha"><span class="lc-k">Retirados</span><button class="btn-mini" onclick="corSoltos()" title="Processos soltos, ignorados e arquivados de todos os casos"><span aria-hidden="true">Soltos</span><span class="sr-only">Processos soltos, ignorados e arquivados</span></button></div>`);
  partes.push(`<div class="lc-linha"><span class="lc-k">Arquivados</span><button class="btn-mini" onclick="corSoltos(true)" title="Cartões arquivados de todos os casos, com Abrir e Reativar"><span aria-hidden="true">Arquivados</span><span class="sr-only">Cartões arquivados de todos os casos</span></button></div>`);
  // F220 · com mais de um caso aberto, o número que está no caso errado vai ao certo daqui
  if(casosParaOrganizar(k.cliente_id).length>1) partes.push(`<div class="lc-linha"><span class="lc-k">Outros casos</span>
    <button class="btn-mini" onclick="organizarCasos('${k.cliente_id}')" title="levar NB, protocolo, recurso e processo ao caso certo, ou juntar os casos que são o mesmo benefício"><span aria-hidden="true">⇄ Organizar</span><span class="sr-only">⇄ organizar os números dos casos</span></button></div>`);
  // F287 · aberto, o cartão se lê em seções com título, rótulo à esquerda e valor à direita (pedido do Paulo, 27.10.2026)
  // F1099 · a Gestão do caso abre tudo de uma vez pelo botão do cabeçalho; o segundo botão saiu
  // F1104 · fila, recurso parado e atrasados saíram do alto do cartão (pedido do Paulo, 06.12.2026)
  const extra = [filaTrf3(k), recursoParado(k), chipsAtrasados(k, "gestao")].join("").trim();
  if(extra) partes.push(`<div class="lc-linha lc-gest-extra"><span class="lc-k">Andamento e valores</span>${extra}</div>`);
  return `<div class="lc-numeros" id="lc-numeros-${k.id}"><h4 class="lc-sec">Números do caso</h4>${partes.join("")}</div>`;
}
const lcFichaAberta = new Set();
// F114 · todas as datas do caso, na ordem da leitura. A linha mostra as
// essenciais da espécie e gestão do caso guarda o resto.
const DATAS_SECUNDARIAS = ["der","dib","dii","dat","cat_em","dcb","dcb_prorrogar_em","did","grau_deficiencia",
  "consolidacao_em","obito_em","prisao_em","parto_em","cadunico","primeiro_pagamento_em","decisao_em","ajuizado_em",
  "dip","citado_em","ciencia_indeferimento_em"];   // F831
// F1249 · a data nova pode ter nome livre e pode ir ao cartão principal (pedido do Paulo, 13.12.2026).
// As de nome livre e a escolha do cartão moram em casos.trilha (datas_outras, datas_cartao).
const datasCartao = k => trilhaDe(k).datas_cartao || [];
const datasOutras = k => trilhaDe(k).datas_outras || [];
function lcNovaData(casoId){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const faltam = DATAS_SECUNDARIAS.filter(c=>!k[c]);
  caixa(`<h3 style="margin:0 0 6px">＋ Data do caso</h3>
    <p class="meio-sub" style="margin:0 0 8px">A espécie escolhida já traz na linha as datas que decidem este pedido. Aqui entram as demais.</p>
    <div class="form-linha" style="align-items:center">
      <select id="lc-dt-campo" style="flex:1;min-width:180px">${faltam.map(c=>`<option value="${c}">${esc(FATOS[c].rot)}</option>`).join("")}<option value="__outra">Outra data (escrever o nome)</option></select>
      <input type="text" id="lc-dt-nome" placeholder="nome da data (ex.: DRD, perícia judicial)" style="display:none;flex:1;min-width:180px">
      <input type="date" id="lc-dt-valor">
    </div>
    <p class="meio-sub" id="lc-dt-dica" style="margin:8px 0 0">${esc(faltam.length ? FATOS[faltam[0]].dica : "")}</p>
    <div class="form-linha" style="margin-top:10px;align-items:center">
      <label class="meio-sub"><input type="checkbox" id="lc-dt-cartao"> Mostrar no cartão principal do caso?</label>
      <button class="btn-rap" onclick="fecharCaixa()">cancelar</button>
      <button class="btn-mini forte" style="margin-left:auto" onclick="lcGuardarData('${casoId}')">guardar</button>
    </div>`);
  const sel = document.getElementById("lc-dt-campo");
  sel.onchange = () => {
    const outra = sel.value==="__outra", f = FATOS[sel.value];
    document.getElementById("lc-dt-nome").style.display = outra ? "" : "none";
    document.getElementById("lc-dt-dica").textContent = outra ? "Data sem campo próprio no CRM: o nome escrito aparece no caso." : f.dica;
    document.getElementById("lc-dt-valor").style.display = outra || f.tipo==="data" ? "" : "none";
  };
  sel.onchange();
  document.getElementById("lc-dt-valor").focus();
}
async function lcGuardarData(casoId){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const campo = document.getElementById("lc-dt-campo").value;
  const valor = document.getElementById("lc-dt-valor").value || null;
  const noCartao = document.getElementById("lc-dt-cartao").checked;
  if(!valor) return aviso("Escolha a data");
  let corpo, rot;
  if(campo==="__outra"){
    rot = (document.getElementById("lc-dt-nome").value||"").trim();
    if(!rot) return aviso("Escreva o nome da data");
    const outras = [...datasOutras(k), {id:"d"+Date.now().toString(36), rot, data:valor}];
    const cartao = noCartao ? [...datasCartao(k), outras.at(-1).id] : datasCartao(k);
    corpo = {trilha:{...trilhaDe(k), datas_outras:outras, datas_cartao:cartao}};
  } else {
    rot = FATOS[campo].rot;
    corpo = {[campo]: valor};
    if(campo==="dcb"){ corpo.dcb_prorrogacao_pedida = false; corpo.dcb_prorrogar_em = diaDoLembreteDcb(valor); }
    if(noCartao && !datasCartao(k).includes(campo)) corpo.trilha = {...trilhaDe(k), datas_cartao:[...datasCartao(k), campo]};
  }
  if(await casoGravar(k, corpo, `${rot} guardada`)) fecharCaixa();
}
// leva ao cartão principal ou tira dele uma data (campo do caso ou id de data de nome livre)
async function lcDataCartao(casoId, chave){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const ls = datasCartao(k), cartao = ls.includes(chave) ? ls.filter(x=>x!==chave) : [...ls, chave];
  const corpo = {trilha:{...trilhaDe(k), datas_cartao:cartao}};
  await casoGravar(k, corpo, ls.includes(chave) ? "Data retirada do cartão" : "Data no cartão");
}
// F1549 · a data de nome livre tinha apenas Retirar: nome e dia se corrigem na mesma janela
async function lcEditarDataOutra(casoId, id){
  const k = D.casoPorId.get(casoId), d = k && datasOutras(k).find(x=>x.id===id); if(!d) return;
  const v = await pedirPc("Editar a data", edCampo("Nome da data","rot",d.rot,"required") + edCampo("Data","data",String(d.data||"").slice(0,10),'type="date" required'), "Gravar"); if(!v) return;
  await casoGravar(k, {trilha:{...trilhaDe(k), datas_outras:datasOutras(k).map(x=>x.id===id ? {...x, rot:v.rot.trim(), data:v.data} : x)}}, "Data corrigida");
}
async function lcApagarDataOutra(casoId, id){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const corpo = {trilha:{...trilhaDe(k), datas_outras:datasOutras(k).filter(x=>x.id!==id), datas_cartao:datasCartao(k).filter(x=>x!==id)}};
  await casoGravar(k, corpo, "Data retirada");
}
// a data de nome livre, no mesmo formato do campo do caso
function lcCampoOutra(k, d, naGestao){
  return `<span class="lc-f" title="data acrescentada ao caso"><span class="lc-k">${esc(d.rot)}</span>
    <span class="cop lc-num" data-cop="${fmtBarra(d.data)}" data-cop-msg="${esc(d.rot)} copiada" title="clique para copiar">${fmtBarra(d.data)}</span>
    ${naGestao ? `<button class="btn-mini" onclick="lcEditarDataOutra('${k.id}','${d.id}')" title="corrigir o nome ou o dia desta data">Editar</button> <button class="btn-mini" onclick="lcApagarDataOutra('${k.id}','${d.id}')" title="retirar esta data do caso">Retirar</button>` : ""}</span>`;
}
const lcBotaoCartao = (k, chave) => `<button class="btn-mini" onclick="lcDataCartao('${k.id}','${chave}')" title="mostrar ou não esta data no cartão principal do caso">${datasCartao(k).includes(chave) ? "Tirar do cartão" : "No cartão"}</button>`;
function lcGestao(k){
  const prots = (k.protocolos||[]).map(String).filter(Boolean);
  const fx = k.fixo || {};
  const quem = k.checado_por && D.colPorId.get(k.checado_por);
  return `<div class="lc-gestao" id="lc-gestao-${k.id}">
    <div class="lc-linha"><span class="lc-k">Protocolos</span>${prots.length?prots.map(p=>`<span class="lc-f">${lcCop(p,"Protocolo")}${lcCorNum(k, "inss", soDig(p), "o protocolo "+p)}</span>`).join(""):`<span class="lc-vazio">nenhum</span>`}
      <button class="lc-add" onclick="novoProtocolo('${k.id}')" title="inserir protocolo do INSS" aria-label="inserir protocolo do INSS">+</button></div>
    <div class="lc-linha"><span class="lc-k">Verificação</span>
      <button class="chip-acomp ${k.acompanhamento==="manual"?"on":""}" onclick="mudarAcomp('${k.id}','manual')"
        title="precisamos checar de tempos em tempos (ex.: E-SISREC com a senha do cliente) — entra na lista 🔎 Checagem manual">Manual</button>
      <button class="chip-acomp ${k.acompanhamento==="automatico"?"on":""}" onclick="mudarAcomp('${k.id}','automatico')"
        title="o portal/robô acompanha sozinho — não precisa de checagem">Automática</button>
      <button class="btn-mini" onclick="checarAcomp('${k.id}')" title="registra que você verificou o caso agora"><span aria-hidden="true">✓ Verificado</span><span class="sr-only">✓ verifiquei agora</span></button>
      <span class="lc-vazio">${k.checado_em?`última: ${quem?esc(quem.nome.split(" ")[0]):"?"} · ${fmtBarra(dataSP(k.checado_em))}`:"ninguém verificou ainda"}</span></div>
    ${(faseEfetiva(k)==="judicial"||k.fase==="pagamento")?`<div class="lc-linha"><span class="lc-k">Gratuidade</span>
      <button class="chip-acomp ${k.gratuidade==="concedida"?"on":""}" onclick="mudarGratuidade('${k.id}','concedida')" title="a justiça gratuita foi deferida">Concedida</button>
      <button class="chip-acomp ${k.gratuidade==="negada"?"on":""}" onclick="mudarGratuidade('${k.id}','negada')" title="indeferida ou não pedida: a linha do caso passa a mostrar Sem gratuidade, em vermelho">Não concedida</button>
      <span class="lc-vazio">${k.gratuidade?"clique de novo para limpar":"não informada"}</span></div>`:""}
    <div class="lc-linha"><span class="lc-k">Cartões</span>${(()=>{ const mao = trilhaDe(k).cartoes||{};
      return CARTOES_CASO.map(([f, r])=>`<button class="chip-acomp ${mao[f]===true?"on":""}" onclick="alternarCartao('${k.id}','${f}')"
        title="clique para alternar entre automático, ligado e desligado">${r}: ${f in mao ? (mao[f] ? "ligado" : "desligado") : "automático"}</button>`).join(""); })()}</div>
    ${k.fase==="encerrado" ? "" : `<div class="lc-linha"><span class="lc-k">Exigência</span>${k.exigencia_prazo ? `<span>até ${fmt(k.exigencia_prazo)}${k.exigencia_descricao ? ` · ${esc(cortaFrase(k.exigencia_descricao, 80))}` : ""}</span><button class="btn-mini" onclick="editarExigencia('${k.id}')">Editar</button><button class="btn-mini" onclick="cumprirExigencia('${k.id}')">Cumprida</button>` : `<button class="btn-mini" onclick="editarExigencia('${k.id}')" title="Registrar uma exigência do INSS neste caso">Registrar</button>`}</div>
    <div class="lc-linha"><span class="lc-k">Atribuído a</span>${/* F1549 · a troca também na Gestão, e não apenas no painel das listas */equipeAtiva().map(c=>`<button class="chip-acomp ${(D.atrDoCaso.get(k.id)||[])[0]===c.id?"on":""}" onclick="passarCasoA('${k.id}','${c.id}')" title="Passar o caso a ${esc(c.nome)}">${esc(c.nome.split(" ")[0])}</button>`).join("")}</div>`}
    <div class="lc-linha"><span class="lc-k">Comentário fixo</span>${fx.texto
      ? `<span class="lc-fixo-txt">${esc(fx.texto)}</span>${fx.lembrar_em?`<span class="lc-papel">lembrar ${fmtBarra(fx.lembrar_em)}</span>`:""}
         <button class="btn-mini" onclick="lcEditarFixo('${k.id}')">✎ editar</button>`
      : `<button class="lc-add" onclick="lcEditarFixo('${k.id}')" title="fixar um comentário em destaque acima dos prazos" aria-label="fixar um comentário">+</button>`}</div>
    ${/* F114 · as datas secundárias moram aqui, fora da linha. Aparecem as
         preenchidas; as vazias entram pelo ＋, que só oferece o que falta. */""}
    <div class="lc-linha"><span class="lc-k">Datas</span>${(()=>{
      const naLinha = new Set(camposEssenciais(k).filter(c=>!datasCartao(k).includes(soCampo(c))).map(soCampo));
      const tem = DATAS_SECUNDARIAS.filter(c=>c!=="der" && !naLinha.has(c) && k[c]).map(c=>lcCampo(k,c)+lcBotaoCartao(k,c))
        .concat(datasOutras(k).map(d=>lcCampoOutra(k,d,true)+lcBotaoCartao(k,d.id)));
      return (tem.length ? tem.join("") : `<span class="lc-vazio">só as da linha do caso</span>`);
    })()}
      <button class="lc-add" onclick="lcNovaData('${k.id}')" title="informar outra data do caso" aria-label="informar outra data do caso">+</button></div>
    <div class="lc-linha"><span class="lc-k">Ações</span>${acoesDoCaso(k)}</div>
    ${(b=>b ? `<div class="lc-linha"><span class="lc-k">Cadastro</span>${b}</div>` : "")(botaoExcluirFicha(k.cliente_id))}
    ${podeEstrutural()?`<div class="lc-linha"><span class="lc-k">Cliente</span><button class="btn-mini" onclick="levarCaso('${k.id}')" title="Levar este caso a outro cliente, com andamentos, documentos e tarefas">Levar</button></div>`:""}
    ${podeEstrutural()?`<div class="lc-linha"><span class="lc-k">Dividir</span><button class="btn-mini" onclick="dividirCaso('${k.id}')" title="Cria um caso do mesmo cliente com as anotações escolhidas">Dividir</button></div>`:""}
    ${(fs=>fs.length ? `<div class="lc-linha"><span class="lc-k">Fundidos</span>${fs.map(x=>`<span class="lc-papel">${esc(tituloCaso(x))}</span>${podeEstrutural()?`<button class="btn-mini" onclick="desfazerFusaoDe('${x.id}')" title="Reabre o caso fundido neste e devolve o que a fusão trouxe">Desfazer</button>`:""}`).join("")}</div>` : "")(casosFundidosEm(k.id))}
    <div class="lc-linha"><span class="lc-k">Histórico</span><button class="btn-mini" onclick="verHistorico('caso','${k.id}',tituloCaso(D.casoPorId.get('${k.id}')))" title="Alterações feitas neste caso e nos cartões do processo, com Reverter">Histórico</button></div>
    <details class="lc-ficha" ${lcFichaAberta.has(k.id)?"open":""} ontoggle="this.open?lcFichaAberta.add('${k.id}'):lcFichaAberta.delete('${k.id}')">
      <summary>Ficha completa do caso: natureza, datas, incapacidade, documentos solicitados</summary>
      ${blocoFatos(k)}
    </details>
  </div>`;
}
// ══════════════════════════════════════════════════════════════════════════
// F114 · O ESSENCIAL DE CADA ESPÉCIE NA LINHA DO CASO (pedido do Paulo,
// 17.09). A linha mostra o que decide AQUELE pedido e só isso. Incapacidade
// temporária pede DCB; aposentadoria da pessoa com deficiência pede DID e
// grau; pensão pede a data do óbito; auxílio-reclusão, a data da prisão. O
// resto das datas desce para gestão do caso, onde nada se perde.
// A regra é herdada: a ESPÉCIE traz a lista base e a SUBESPÉCIE acrescenta.
// "B42.PCD.ESP" resolve como B42 mais B42.PCD, nunca como regra nova.
// Acima de todas elas, DIB e DCB preenchidas aparecem na linha em QUALQUER
// espécie: benefício que já saiu e cessação marcada não se escondem atrás
// de um clique (pedido do Paulo, 18.09).
// Levantamento em crm/fase2/REGRAS-POR-ESPECIE.md, com a fonte de cada item.
// ══════════════════════════════════════════════════════════════════════════
// O campo com "?" na frente só aparece PREENCHIDO. Serve para o dado que
// nasce depois, como a DIB, que não existe enquanto o pedido está em pé.
const ESSENCIAL = {
  // incapacidade · a DII fixa qualidade e carência, a DCB comanda a prorrogação
  B31:["dii","dcb"], "B31.PREEX":["did"],
  B91:["dat","dii","dcb"],
  B32:["dii"], "B32.CONV":["dcb"],
  B92:["dat","dii"],
  B52:["dii","dcb"], B04:["dii"],
  // auxílio-acidente · a consolidação separa do B31 e a DCB do B31 fixa a DIB
  B36:["consolidacao_em","dcb"],
  B94:["dat","consolidacao_em","dcb"],
  B26:["dii"],
  // aposentadorias · quem decide é a DER, já na linha, e a DIB quando sai
  B41:[], "B41.PCD":["did","grau_deficiencia"],
  B42:[], "B42.PCD":["did","grau_deficiencia"],
  B46:[], B57:[],
  // dependentes · a data do evento é que abre a janela de retroação
  B21:["obito_em"], "B21.INVAL":["did"],
  B01:["obito_em"], B93:["obito_em","dat"],
  B25:["prisao_em"],
  // maternidade e assistenciais
  B80:["parto_em"],
  B87:["did","cadunico"], B88:["cadunico"],
  // revisões e serviços · o 1º pagamento é que conta a decadência do art. 103
  REV:["primeiro_pagamento_em","dib","?ciencia_indeferimento_em"],
  REST:["dcb"],
  IIR:["did"],
};
// vale para TODA espécie, inclusive a que não tem lista própria: benefício
// que já saiu mostra a DIB, e cessação marcada mostra a DCB — sem abrir
// gestão do caso (pedido do Paulo, 18.09).
const ESSENCIAL_SEMPRE = ["?dib","?dcb"];
const soCampo = t => String(t).replace(/^\?/,"");
function camposEssenciais(k){
  const toks = [];
  const juntar = lista => { for(const t of (lista||[])){
    const i = toks.findIndex(x=>soCampo(x)===soCampo(t));
    if(i<0) toks.push(t);
    else if(t[0]!=="?") toks[i] = t;   // o "sempre à vista" vence o "só preenchido"
  }};
  const p = String(k.subespecie || k.especie || "").split(".");
  for(let i=1;i<=p.length;i++) juntar(ESSENCIAL[p.slice(0,i).join(".")]);
  juntar(ESSENCIAL_SEMPRE);
  juntar((trilhaDe(k).datas_cartao||[]).filter(c=>FATOS[c]).map(c=>"?"+c));   // F1249 · as levadas ao cartão
  // F236 · pedido negado e sem DIB: não há benefício nem cessação a informar; a DCB só aparece se alguém a preencher
  if(!k.dib && !k.dcb && (k.resultado==="indeferido" || /indeferid/i.test(k.situacao_inss||"") || (faseDaEtapa(k)==="inss" && (decisaoDoInss(k)||{}).resultado==="indeferido")))
    return toks.map(t => soCampo(t)==="dcb" ? "?dcb" : t);
  if(k.fase==="encerrado") return toks.map(t => t[0]==="?" ? t : "?"+t);   // F236 · encerrado: só o que tem valor
  return toks;
}
// o aviso que a própria data calcula — aparece só quando muda a conduta
function lcJanela(k, campo){
  if(campo==="dcb" && k.dcb && !k.dcb_prorrogacao_pedida && k.fase!=="encerrado"){
    const d = diasAte(k.dcb);
    // F236 · no recurso e na ação, a DCB passada é a cessação discutida: dado do caso, e não alarme
    if(d<0 && dcbPassadaForaDoInss(k)) return `<small class="lc-jan" title="a cessação que o recurso ou a ação discute">cessou em ${fmtBarra(k.dcb).slice(0,5)}</small>`;
    if(d<0) return `<small class="lc-jan venc" title="o benefício já cessou e a prorrogação não foi pedida">cessou há ${-d} d</small>`;
    return `<small class="lc-jan ${d<=15?"venc":""}" title="${d<=15?"a prorrogação se pede nos últimos 15 dias do benefício":"a prorrogação se pede nos últimos 15 dias do benefício, não antes"}">em ${d} d</small>`;
  }
  if((campo==="obito_em" || campo==="prisao_em") && k[campo]){
    const ondeDib = campo==="obito_em" ? "no óbito" : "na prisão";
    const t = `requerimento em até 90 dias retroage ${ondeDib}, e em até 180 dias para dependente menor de 16 anos (art. 74, I, da Lei 8.213/91)`;
    const lim = somaDias(k[campo], 90);
    if(k.der) return k.der <= lim
      ? `<small class="lc-jan ok" title="${esc(t)}">DIB ${ondeDib}</small>`
      : `<small class="lc-jan venc" title="${esc(t)}">DER fora dos 90 d, DIB na DER</small>`;
    const d = diasAte(lim);
    return d<0 ? `<small class="lc-jan venc" title="${esc(t)}">os 90 d venceram há ${-d} d</small>`
               : `<small class="lc-jan ${d<=30?"venc":""}" title="${esc(t)}">90 d até ${fmtBarra(lim)}</small>`;
  }
  if(campo==="cadunico" && k.cadunico){
    const d = diasAte(somaDias(k.cadunico, 730));
    return d<0 ? `<small class="lc-jan venc" title="o CadÚnico vence em 2 anos e o benefício é bloqueado sem atualização">venceu há ${-d} d</small>`
      : `<small class="lc-jan ${d<=60?"venc":""}" title="o CadÚnico vale 2 anos">vence em ${d} d</small>`;
  }
  // F831 · a mesma conta da decadência do caso (10 anos do dia 1º do mês seguinte; a ciência do indeferimento conta do dia)
  if((campo==="primeiro_pagamento_em" || campo==="ciencia_indeferimento_em") && k[campo]){
    const dc = decadenciaCaso({[campo]:k[campo]}), lim = dc.ate, d = dc.dias;
    const t = `${dc.base} (Lei 8.213/91, art. 103); a ação não interrompe a decadência (Tema 975/STJ)`;
    return d<0 ? `<small class="lc-jan venc" title="${esc(t)}">decaiu há ${-Math.round(d/30)} meses</small>`
      : `<small class="lc-jan ${d<=365?"venc":""}" title="${esc(t)}">decai em ${fmtBarra(lim)}</small>`;
  }
  return "";
}
// um campo do caso na linha, com o valor, o aviso e a canetinha. O prefixo
// "lc" mantém os ids fora do caminho do cartão de fatos, que usa "fx".
function lcCampo(k, token){
  const so = String(token)[0]==="?", campo = soCampo(token);
  const f = FATOS[campo]; if(!f) return "";
  const v = k[campo];
  if(so && !v) return "";              // o dado que só existe depois, como a DIB
  const mostra = !v ? `<button type="button" class="lc-vazio lc-informar" onclick="editarFato('${k.id}','${campo}','lc')" title="informar ${esc(f.rot)}">a informar</button>`
    : f.tipo==="data" ? `<span class="cop lc-num" data-cop="${fmtBarra(v)}" data-cop-msg="${esc(f.rot)} copiada" title="clique para copiar">${fmtBarra(v)}</span>`
    : `<b class="lc-manual">${esc(v)}</b>`;
  return `<span class="lc-f${campo==="dcb" && dcbEmVermelho(k) ? " lc-dcb" : ""}" title="${esc(f.dica + fonteQuadro(k, campo))}"><span class="lc-k">${esc(f.rot)}</span>
    <span id="lc-${campo}-${k.id}">${mostra}</span>${lcJanela(k, campo)}
    <button class="lapis" title="alterar ${esc(f.rot)}" onclick="editarFato('${k.id}','${campo}','lc')">✎</button></span>`;
}
// F121 · a posição na fila de julgamento, só o número, na linha do caso
// [BUG 20.09.2026] RECURSO PARADO HÁ ANOS ficava aberto no Conselho sem dizer
// nada. Quando o NUP órfão do e-Sisrec vira caso, ninguém confere a idade do
// recurso: o de uma cliente não tem movimento desde 14/02/2021
// e estava lá, ativo, na lista. O CRM não sabe se acabou, mas sabe dizer há
// quanto tempo não anda — e isso basta para o caso ser revisto.
const MESES_PARADO = 6;
function ultimoEventoCrps(k){
  let maior = "";
  for(const b of crpsBlocos(k)) for(const e of (b.eventos || [])){
    const d = String(e.data || "").slice(0, 10);       // dd/mm/aaaa
    const iso = /^\d{2}\/\d{2}\/\d{4}$/.test(d) ? `${d.slice(6)}-${d.slice(3,5)}-${d.slice(0,2)}` : "";
    if(iso > maior) maior = iso;
  }
  return maior || null;
}
function recursoParado(k){
  if(faseEfetiva(k) !== "conselho") return "";
  const u = ultimoEventoCrps(k);
  if(!u || u >= somaMeses(hoje(), -MESES_PARADO)) return "";
  const dica = `o recurso não tem movimento no e-Sisrec desde ${fmtBarra(u)}. `
    + "Confira se já foi decidido: caso encerrado no Conselho não deveria seguir nesta lista.";
  return `<span class="lc-f" title="${esc(dica)}">
    <span class="lc-k">Recurso</span><b class="lc-parado">parado desde ${fmtBarra(u)}</b></span>`;
}
// O painel cobre a 3ª Região inteira, vara e JEF de primeiro grau inclusive, e
// a fila de cada um é fila de julgamento do seu órgão. Por isso a posição vale
// para todos, e a dica nomeia o órgão em vez de afirmar segundo grau.
function filaTrf3(k){
  const t = k.trf3;
  if(!t || !t.ordem || faseEfetiva(k)!=="judicial") return "";
  const tot = t.total ? ` de ${Number(t.total).toLocaleString(IDIOMA)}` : "";
  const dica = `posição na ordem de julgamento de ${t.orgao||"o órgão julgador"}${t.turma?` (${t.turma})`:""}`
    + `${t.consultado_em?`, consulta de ${fmtBarra(t.consultado_em)}`:""}`
    + ". Painel público do TRF3. Clique para copiar a mensagem pronta ao cliente.";
  return `<span class="lc-f" title="${esc(dica)}" onclick="copiarTrf3('${k.id}')" style="cursor:copy">
    <span class="lc-k">Fila</span><b class="lc-fila">${t.ordem}º</b><small class="lc-jan">${esc(tot)}</small>
    ${/* F236 · a posição anda: a data da consulta e a previsão viajam com o número, na tela e não só no title */""}
    ${t.consultado_em?`<small class="lc-jan">em ${esc(fmtBarra(t.consultado_em).slice(0,5))}</small>`:""}
    ${t.projecao&&t.projecao.previsao?`<small class="lc-jan" title="estimativa nossa pelo ritmo do órgão, não é data do tribunal">previsão ~${esc(mesAno(t.projecao.previsao))}</small>`:""}
    ${t.prioridade==="S"?`<small class="lc-jan ok" title="o processo tramita com prioridade">prioridade</small>`:""}</span>`;
}
// ── ACESSOS DO CASO (pedido do Paulo, 10.10.2026) ──────────────────────
// Um clique leva ao portal onde o caso está. Fica à vista só o da fase atual
// (INSS: PAT, ou Meu INSS quando o pedido não está no PAT; Conselho:
// e-SISREC; Judicial: o grau mais alto do processo). Os demais aparecem no +
// da linha do caso. O PAT abre pela tarefa do protocolo; o Meu INSS não tem
// endereço por pedido conhecido, por isso abre a página inicial e deixa o
// protocolo copiado. O eproc só tem link quando a coleta o trouxe (o endereço
// leva o hash da sessão).
const PAT_TAREFA = "https://atendimento.inss.gov.br/tarefas/detalhar_tarefa/";
const MEU_INSS = "https://meu.inss.gov.br/";
function abrirMeuInss(prot){
  if(prot) copiar(prot, "Protocolo copiado — cole na consulta de pedidos do Meu INSS");
  window.open(MEU_INSS, "_blank", "noopener");
}
function acessosDoCaso(k){
  // F301 · o símbolo do sistema (INSS, e-SISREC, PJe, e-SAJ, eproc) antes do nome
  const ic = rot => iconeFonte(/^PAT|INSS/.test(rot) ? "inss" : /SISREC/.test(rot) ? "crps" : /e-SAJ/.test(rot) ? "esaj" : /eproc/.test(rot) ? "eproc" : /PJe/.test(rot) ? "pje" : "");
  const a = (href, rot, tit) => `<a class="lc-acesso" href="${urlOk(href)}" target="_blank" rel="noopener" title="${esc(tit)}">${ic(rot)} ${esc(rot)} ↗</a>`;
  const prots = (k.protocolos||[]).map(x=>soDig(x)).filter(Boolean);
  const inss = [];
  if(k.processo_link) inss.push(a(k.processo_link, "PAT", "abrir a tarefa no PAT"));
  else if(prots.length) inss.push(`<button class="lc-acesso" onclick="abrirMeuInss('${prots[0]}')"
      title="o pedido não está no PAT: abre o Meu INSS e copia o protocolo ${prots[0]}">${iconeFonte("inss")} Meu INSS ↗</button>`);
  // protocolo com tarefa no PAT, além do que já tem link
  prots.filter(x=>!String(k.processo_link||"").endsWith(x)).slice(0, k.processo_link?3:0)
    .forEach(x=>inss.push(a(PAT_TAREFA+x, `PAT ${x}`, `abrir a tarefa ${x} no PAT`)));
  const conselho = crpsNups(k).map(n=>a(linkERecursos(n), crpsNups(k).length>1?`e-SISREC ${formatarNup(n)}`:"e-SISREC",
    `abrir o recurso ${formatarNup(n)} no e-SISREC`));
  // judicial: um por grau, o mais alto primeiro
  const m = linksPjeDoCaso(k), graus = Object.keys(m).filter(g=>m[g] && !g.includes("|")).sort().reverse();
  let jud = graus.map(g=>a(m[g], `${nomeSistemaDoLink(m[g])} · ${g}`, `abrir os autos do ${g} na sua sessão do ${nomeSistemaDoLink(m[g])}`));
  if(!jud.length && k.pje_link) jud = [a(k.pje_link, nomeSistemaDoLink(k.pje_link), "abrir os autos digitais")];
  if(!jud.length && justicaDoNumeroCnj(k.processo)==="estadual"){
    const l = linkEsajPorNumero("1º grau", k.processo);
    if(l) jud = [a(l, "e-SAJ · 1º grau", "abrir a consulta do processo no e-SAJ")];
  }
  const fe = faseEfetiva(k);   // F236
  const ordem = !ehPrev(k) ? [jud]     // F615 · fora da previdenciária não há Meu INSS, PAT nem e-SISREC
    : fe==="inss" ? [inss, conselho, jud]
    : fe==="conselho" ? [conselho, inss, jud]
    : (fe==="judicial" || fe==="pagamento") ? [jud, conselho, inss] : [[], inss, conselho, jud];
  const [atual, ...resto] = ordem;
  // no Judicial só o grau mais alto fica à vista; o outro grau vai para o +
  return { atual: atual.slice(0,1), outros: [...atual.slice(1), ...resto.flat()] };
}
// a gratuidade só fala quando foi negada (pedido do Paulo, 10.10.2026)
const semGratuidade = k => (faseEfetiva(k)==="judicial" || k.fase==="pagamento") && k.gratuidade==="negada";
async function mudarGratuidade(casoId, v){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const novo = k.gratuidade===v ? null : v;
  await casoGravar(k, {gratuidade: novo}, novo ? `Gratuidade ${novo==="concedida" ? "concedida" : "não concedida"}` : "Gratuidade não informada");
}
// F236 · o título da tarefa do To Do quando não é só o nome do cliente ("Renegociar empréstimo do banco")
function tituloProprio(k){
  const t = semCpfTitulo(k.titulo||"").replace(/\s*#\s*[A-Z]?\d{2,3}(\.[A-Z.]+)?\s*$/i,"").trim(), c = D.cliPorId.get(k.cliente_id);
  return t && dsa(t)!==dsa((c||{}).nome||"") ? t : "";
}
// a lista do To Do de onde o caso da fase "outro" veio, e a do prazo fatal
function listaDoOutro(k){
  const l = listaDe(k), de = (k.ronda||{}).prazo_de;
  return l==="—" ? "Outros" : de && de!==l ? `${l} · veio de ${de}` : l;
}
// F504 · O QUADRO DO CASO (protótipo do Lovable aprovado pelo Paulo, 10.11.2026): o cabeçalho na cor de onde o
// caso está agora (a mesma tinta dos cartões do Dashboard, F486) e, no canto direito, o nome do lugar
const LC_FASE = {escritorio:["var(--p-petroleo-12)","Escritório"], inss:["var(--p-azul-46)","INSS"], conselho:["var(--p-laranja-59)","CRPS"],
  judicial:["var(--p-roxo-14)","Judicial"], pagamento:["var(--p-roxo-14)","Pagamento"], encerrado:["var(--p-cinza-20)","Encerrado"]};
function lcLugar(k){
  if(k.fase==="encerrado") return LC_FASE.encerrado;
  if(ehPreCaso(k)) return [LC_FASE.escritorio[0], "Em formação", "caso em formação, antes de gerar a procuração e o contrato"];   // F1522
  const fe = faseEfetiva(k), dica = k.fase==="outro" ? listaDoOutro(k) : "";
  // o caso da fase "outro" diz o lugar verdadeiro (F236) e a lista do To Do fica no title
  return LC_FASE[fe] ? [...LC_FASE[fe], dica] : [LC_FASE.escritorio[0], dica || NOME_FASE[fe] || fe || "Escritório", ""];
}
// F615 · o cartão do caso não previdenciário: processo, vara, partes e valor da causa. Vara, valor e
// polos vêm do cabeçalho do PJe (casos.ronda.detalhes, F509) e de orgao_judicial
function detalhesPje(k){
  const dig = soDig(k.processo||""), ds = Object.entries((k.ronda||{}).detalhes||{});
  return ((ds.find(([c])=>c.split("|")[0]===dig) || ds[0] || [])[1]) || {};
}
// F1625 · AS PARTES DO CASO (pedido do Paulo, 02.01.2027): um ou mais autores e réus na Gestão do caso. O que foi escrito à mão
// mora em casos.trilha.partes = {ativo:[nomes], passivo:[nomes]} e prevalece, lado a lado, sobre o que o PJe e o cadastro dizem.
// O INSS como réu fica discreto; a parte contrária que não seja o INSS aparece também no cartão do caso.
const ehParteInss = n => /\bINSS\b|instituto nacional d[oe] segur(o|idade) social|^\W*(chefe|gerente|superintendente)\b/i.test(n||"");
const parteOculta = n => /segredo de justi/i.test(n||"") || /^([A-ZÀ-Ú]\.\s*){2,}$/i.test(n||"");
function partesAutomaticas(k){
  const cli = ((D.cliPorId.get(k.cliente_id)||{}).nome||"").trim(), dig = soDig(k.processo||"");
  // o 1º grau primeiro: no 2º grau o PJe traz recorrente e recorrido, e não autor e réu
  const ds = Object.entries((k.ronda||{}).detalhes||{}).filter(([c, d])=>d && (!dig || c.split("|")[0]===dig) && (d["Polo ativo"] || d["Polo passivo"]))
    .sort(([a],[b])=>/\|1/.test(b) - /\|1/.test(a));
  const [chave, d] = ds[0] || ["", {}];
  let lados = [d["Polo ativo"], d["Polo passivo"]].map(v=>{ const n = String(v||"").trim(), mais = /\s+e outr[oa]s?\b.*$/i;
    return {n: n.replace(mais, ""), mais: mais.test(n)}; });
  if(chave && !/\|1/.test(chave) && ehParteInss(lados[0].n) && lados[1].n && !ehParteInss(lados[1].n)) lados = lados.reverse();   // recurso do INSS
  const nome = (n, outro, i) => !n ? "" : (parteOculta(n) && (i===0 || ehParteInss(outro))) || dsa(n)===dsa(cli) ? cli || n
    : /^\W*instituto nacional do seguro social/i.test(n) ? "INSS" : tituloOrgao(n);
  const [a, p] = [nome(lados[0].n, lados[1].n, 0) || cli, nome(lados[1].n, lados[0].n, 1) || (ehPrev(k) ? "INSS" : "")];
  return {ativo: a ? [a] : [], passivo: p ? [p] : [], // no mandado de segurança, os outros são o próprio INSS
    mais: {ativo: lados[0].mais, passivo: lados[1].mais && (p==="INSS" || !ehParteInss(p))}};
}
function partesDoCaso(k){
  const au = partesAutomaticas(k), mao = trilhaDe(k).partes || {}, tem = l => Array.isArray(mao[l]) && mao[l].length>0;
  return {ativo: tem("ativo") ? mao.ativo : au.ativo, passivo: tem("passivo") ? mao.passivo : au.passivo,
    mais: {ativo: au.mais.ativo && !tem("ativo"), passivo: au.mais.passivo && !tem("passivo")}};
}
// antes do processo judicial não há autor nem réu
const rotParte = (k, lado, varios) => (k.processo ? {ativo:["Autor","Autores"], passivo:["Réu","Réus"]} : {ativo:["Requerente","Requerentes"], passivo:["Requerido","Requeridos"]})[lado][varios ? 1 : 0];
const lapisPartes = k => `<button class="lapis" title="escrever as partes do caso" aria-label="escrever as partes do caso" onclick="editarPartes('${k.id}')">✎</button>`;
function lcPartes(k){
  const P = partesDoCaso(k), c = D.cliPorId.get(k.cliente_id), rep = representanteDe(c);
  const linha = lado => { const ns = P[lado], rot = rotParte(k, lado, ns.length>1 || P.mais[lado]);
    return `<div class="lc-linha lc-parte" data-lado="${lado}"><span class="lc-k">${rot}</span>${ns.map(n=>ehParteInss(n) ? `<span class="lc-vazio">${esc(n)}</span>`
        : `<b class="lc-parte-n">${esc(n)}</b>${rep && c && dsa(n)===dsa(c.nome) ? `<span class="lc-vazio">${verboRepresentante(c)} por ${esc(rep.nome)}</span>` : ""}`).join("") || `<span class="lc-vazio">a informar</span>`}${
      P.mais[lado] ? `<button type="button" class="btn-mini" onclick="editarPartes('${k.id}','${lado}')" title="o PJe indica mais de uma parte e não traz os nomes">e outros: informar</button>` : ""}
      <button class="lc-add" onclick="editarPartes('${k.id}','${lado}')" title="acrescentar ${rotParte(k, lado).toLowerCase()}" aria-label="acrescentar ${rotParte(k, lado).toLowerCase()}">+</button></div>`; };
  return `<div class="lc-partes-bl"><h4 class="lc-sec">Partes do caso ${lapisPartes(k)}</h4>${linha("ativo")}${linha("passivo")}</div>`;
}
// a parte contrária no cartão do caso previdenciário: apenas quando não é o INSS
function lcContraria(k){
  const P = partesDoCaso(k), cli = dsa((D.cliPorId.get(k.cliente_id)||{}).nome||""), e = l => P[l].some(n=>dsa(n)===cli);
  const lado = cli && e("passivo") && !e("ativo") ? "ativo" : "passivo", ns = P[lado].filter(n=>!ehParteInss(n));
  const falta = P.mais[lado];   // "INSS e outros" esconde outra parte, como o ex-cônjuge na pensão
  if(!ns.length && !falta) return "";
  return `<span class="lc-f lc-partes lc-contraria"><span class="lc-k">${ns.length ? rotParte(k, lado, ns.length>1) : "Outra parte"}</span>${ns.length ? `<b>${esc(ns.join(", "))}</b>` : ""}${
    falta ? `<button type="button" class="lc-vazio lc-informar" onclick="editarPartes('${k.id}','${lado}')" title="o PJe indica outra parte além do INSS e não traz o nome">${ns.length ? "e outros" : "a informar"}</button>` : ""}${lapisPartes(k)}</span>`;
}
// F1626 · as partes que não são o cliente nem o INSS, para a pesquisa
function outrasPartes(k){
  const P = partesDoCaso(k), cli = dsa((D.cliPorId.get(k.cliente_id)||{}).nome||"");
  return ["ativo","passivo"].flatMap(l=>P[l].filter(n=>!ehParteInss(n) && dsa(n)!==cli).map(n=>({lado:l, nome:n})));
}
// "Réu: Fulano", quando a pesquisa achou o cliente pela parte, e não pelo nome dele
function parteAchada(c, txt){
  const ts = termosBusca(txt), casa = s => ts.every(t=>dsa(s).includes(t)); if(!ts.length || casa(c.nome)) return "";
  for(const k of D.casosDoCliente.get(c.id)||[]) for(const x of outrasPartes(k)) if(casa(x.nome)) return `${rotParte(k, x.lado)}: ${x.nome}`;
  return "";
}
function lcGradeArea(k){
  const d = detalhesPje(k), dv = rx => d[Object.keys(d).find(c=>rx.test(c))] || "";
  const vara = orgaoJudCurto(dv(/^[óo]rg[ãa]o julgador/i) || k.orgao_judicial || ""), valor = dv(/^valor da causa/i);
  const P = partesDoCaso(k), lado = l => P[l].length ? `<b>${esc(P[l].join(", "))}${P.mais[l] ? " e outros" : ""}</b>` : `<span class="lc-vazio">a informar</span>`;
  const f = (rot, v, cls="") => `<span class="lc-f${cls}"><span class="lc-k">${rot}</span>${v || `<span class="lc-vazio">a informar</span>`}</span>`;
  return [f("Processo", k.processo ? lcCop(fmtProc(k.processo), "Número do processo") : ""),
    f("Vara", vara ? esc(vara) : ""),
    `<span class="lc-f lc-partes"><span class="lc-k">Partes</span><span>${lado("ativo")} × ${lado("passivo")}</span>${lapisPartes(k)}</span>`,
    f("Valor da causa", valor ? esc(valor) : "")].join("");
}
async function gravarRonda(k, ronda, msg){
  const antes = k.ronda || null;
  try{ await patchCaso(k.id, {ronda}); }catch(e){ return aviso("Não gravou — tente de novo"); }
  k.ronda = ronda; fecharCaixa(); repintarSusp();
  avisoDesfazer(msg, async ()=>{ k.ronda = antes; await patchCaso(k.id, {ronda:antes}).catch(()=>{}); aviso("Desfeito"); repintarSusp(); });
}
const ptLinha = n => `<div class="pt-lin"><input maxlength="200" value="${esc(n)}" placeholder="Nome da parte" aria-label="Nome da parte"><button type="button" class="btn-mini" onclick="this.parentNode.remove()" title="Retirar esta parte">Retirar</button></div>`;
function ptMais(bt){ bt.insertAdjacentHTML("beforebegin", ptLinha("")); bt.previousElementSibling.querySelector("input").focus(); }
function editarPartes(casoId, lado){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const P = partesDoCaso(k), grupo = l => `<fieldset class="pt-lado" data-lado="${l}"><legend>${rotParte(k, l, true)}</legend>${(P[l].length ? P[l] : [""]).map(ptLinha).join("")}
    <button type="button" class="btn-mini pt-mais" onclick="ptMais(this)">+ ${rotParte(k, l)}</button></fieldset>`;
  caixa(`<div class="adr-modal" role="dialog" aria-labelledby="pt-tit"><h3 id="pt-tit">Partes do caso</h3>${grupo("ativo")}${grupo("passivo")}
    <p class="meio-sub" style="margin:0">Lado sem nome volta ao que consta do PJe e do cadastro.</p>
    <div class="adr-modal-bts"><button type="button" class="adr-bt" onclick="fecharCaixa()">Cancelar</button><button type="button" class="adr-bt adr-primario" onclick="gravarPartes('${casoId}')">Gravar</button></div></div>`);
  const bt = lado && P[lado].length && document.querySelector(`.pt-lado[data-lado="${lado}"] .pt-mais`);
  if(bt) ptMais(bt); else { const i = document.querySelector(`.pt-lado${lado ? `[data-lado="${lado}"]` : ""} input`); if(i) i.focus(); }
}
async function gravarPartes(casoId){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const au = partesAutomaticas(k), partes = {};
  for(const l of ["ativo","passivo"]){
    const ns = [...document.querySelectorAll(`.pt-lado[data-lado="${l}"] input`)].map(i=>i.value.replace(/\s+/g," ").trim()).filter((n,i,a)=>n && a.findIndex(x=>dsa(x)===dsa(n))===i);
    // igual ao automático não se grava, para acompanhar a correção do cadastro; com "e outros", gravar confirma os nomes
    if(ns.length && (au.mais[l] || ns.join("|")!==au[l].join("|"))) partes[l] = ns;
  }
  const trilha = {...trilhaDe(k)};
  if(Object.keys(partes).length) trilha.partes = partes; else delete trilha.partes;
  if(JSON.stringify(trilha.partes)===JSON.stringify(trilhaDe(k).partes)) return fecharCaixa();
  if(await casoGravar(k, {trilha}, "Partes gravadas")) fecharCaixa();
}
function escolherArea(casoId){
  const k = D.casoPorId.get(casoId); if(!k) return;
  caixa(`<h3 style="margin:0 0 4px">Matéria do caso <small class="meio-sub">· ${esc(tituloProprio(k) || tituloCaso(k))}</small></h3>
    <p class="meio-sub" style="margin:0 0 8px">Fora da previdenciária o caso fica só com as anotações e os prazos anotados à mão: sem DER, NB, espécie, Meu INSS, CRPS, Resumo do caso nem etapas do INSS.</p>
    <div class="form-linha" style="flex-wrap:wrap;gap:6px">${Object.entries(AREAS).map(([a, r])=>
      `<button class="btn-mini${areaDe(k)===a?" on":""}" data-area="${a}" onclick="gravarArea('${casoId}','${a}')" aria-pressed="${areaDe(k)===a}">${esc(r)}</button>`).join("")}</div>`);
}
async function gravarArea(casoId, area){
  const k = D.casoPorId.get(casoId); if(!k || !AREAS[area]) return;
  const antes = areaDe(k); if(antes===area){ fecharCaixa(); return; }
  try{ await patchCaso(casoId, {area}); histCaso(k, {area}); }catch(e){ return aviso("Não gravou — tente de novo"); }
  k.area = area; fecharCaixa(); repintarSusp();
  avisoDesfazer(`Matéria: ${AREAS[area]}`, async ()=>{ k.area = antes; await patchCaso(casoId, {area:antes}).catch(()=>{}); aviso("Desfeito"); repintarSusp(); });
  // F1590 · o caso não previdenciário costuma ser do Dr. Marcos: oferece levá-lo à lista dele, sem obrigar
  if(area!=="previdenciaria" && !listaMarcos(k) && D.colaboradores.some(c=>/^marcos\b/i.test(c.nome||"") && c.ativo!==false))
    caixa(`<div class="adr-modal" role="dialog" aria-labelledby="area-marcos"><h3 id="area-marcos">Levar o caso à lista do Dr. Marcos?</h3>
      <p class="meio-sub" style="margin:0">O caso de matéria ${esc(AREAS[area].toLowerCase())} costuma ser dele. Na lista ${esc(LISTA_MARCOS)}, ele é o responsável.</p>
      <div class="adr-modal-bts"><button type="button" class="adr-bt" onclick="fecharCaixa()">Manter<span class="sr-only"> na lista atual</span></button>
      <button type="button" class="adr-bt adr-primario" onclick="fecharCaixa();moverCaso('${casoId}', LISTA_MARCOS)">Levar<span class="sr-only"> à lista do Dr. Marcos</span></button></div></div>`);
}
// F1099 · O CARTÃO DO CASO (pedido do Paulo, 05.12.2026): a espécie, os dados principais e a Gestão do caso em cima,
// as etapas e o resumo, num cartão só que atravessa a tela.
// F1464 · no computador o cabeçalho leva o degradê do celular e o Pergunte à IA; sai a linha em movimento (pedido do Paulo, 24.12.2026)
// F1104 · as fases com cartão ativo, a do caso primeiro ("CRPS e Judicial")
function fasesAtivas(k, lugar){
  const {liga} = cartoesDoCaso(k, (D._andsFicha||[]).filter(a=>a.caso_id===k.id));
  const fs = [lugar, ...CARTOES_CASO.filter(([f])=>liga(f)).map(([,r])=>r)].filter((r,i,a)=>r && a.indexOf(r)===i);
  return fs.length > 1 ? fs.slice(0,-1).join(", ") + " e " + fs[fs.length-1] : fs[0] || "";
}
function cartaoDoCaso(k){
  const lt = linhaTempoCaso(k), rs = quadroResumo(k);
  const ia = iaNoCartao(k) ? barraPergunteIA(k) : "";
  return `<section class="cx-topo${ia ? " cx-ia" : ""}" style="--fase:${lcLugar(k)[0]}">${linhaCaso(k, ia)}${lt}${rs}</section>`;
}
function iaNoCartao(k){ return !celular(); }   // F1464 · nos demais casos a barra segue abaixo do cartão
function linhaCaso(k, ia=""){
  const n = lcNivel(k.id), prev = ehPrev(k);
  const [cor, lugar, dica] = lcLugar(k);
  const chips = [
    k.natureza?`<span class="chip nat-chip" title="natureza do pedido">${esc(rotNatureza(k.natureza))}</span>`:"",
    (s=>s?`<button type="button" class="chip lc-susp" onclick="suspenderCaso('${k.id}')" title="${esc(tituloSusp(s))}: clique para alterar ou retomar">⏸ Suspenso · ${esc(rotSusp(s))}</button>`:"")(suspensaoDe(k)),
    (c=>c && !suspensaoDe(k) && k.fase!=="encerrado" ? `<span class="chip lc-susp lc-susp-conf" title="o movimento do ${esc(c.fonte)} fala em suspensão, mas não traz o número do tema">⏸ Suspensão sem tema · <button type="button" class="btn-mini" onclick="suspenderCaso('${k.id}')" title="Informar o tema da suspensão">Suspender<span class="sr-only"> informando o tema</span></button> <button type="button" class="btn-mini" onclick="suspConferirNao('${k.id}')" title="O caso não está suspenso por tema">Não<span class="sr-only"> está suspenso por tema</span></button></span>` : "")((k.ronda||{}).susp_conferir),
    semGratuidade(k)?`<span class="chip lc-sem-grat" title="a gratuidade da justiça não foi concedida neste processo: custas e honorários de sucumbência podem ser cobrados">Sem gratuidade</span>`:"",
    // F1104 · a etapa saiu do alto do cartão (fica na Gestão do caso) e a fase atual foi para o canto direito (pedido do Paulo, 06.12.2026)
].filter(Boolean).join("");
  return `<section class="linha-caso lc5" data-n="${n}" aria-label="O caso" style="--lc-cor:${cor}">
    <div class="lc-topo">
      <div class="lc5-cab">
        ${!prev ? `<div class="lc-sobre-l"><span class="lc-sobre lc5-esp lc5-area" title="matéria do caso">${esc(AREAS[areaDe(k)])}</span>
        <button class="lapis" title="trocar a matéria deste caso" aria-label="trocar a matéria deste caso" onclick="escolherArea('${k.id}')">✎</button></div>`
        : areaAEscolher(k) ? `<div class="lc-sobre-l"><button type="button" class="lc-sobre lc5-esp lc5-area-esc" onclick="escolherArea('${k.id}')" title="caso da lista do Dr. Marcos sem espécie: escolher a matéria">Matéria?<span class="sr-only"> escolher a matéria do caso</span></button></div>`
        : `<div class="lc-sobre-l">${k.especie ? `<span class="lc-sobre lc5-esp" title="espécie do INSS">${esc(k.especie)}</span>` : `<span class="lc-sobre lc5-esp lc5-esp-vazia" title="espécie não definida">?</span>`}
        <button class="lapis" title="trocar a espécie ou o pedido deste caso" aria-label="trocar a espécie ou o pedido deste caso" onclick="escolherEspecie('${k.id}')">✎</button></div>`}
        <div class="lc-cab"><b class="lc-ben ${(k.especie||k.beneficio||tituloProprio(k))?"":"lc-vazio"}" title="${esc(k.especie?`${k.especie} · `:"")}${esc((k.especie||k.beneficio) ? tituloCaso(k) : tituloProprio(k) || tituloCaso(k))}. Clique na canetinha para trocar">${
          !prev ? esc(tituloProprio(k) || `Caso ${AREAS[areaDe(k)].toLowerCase()}`) : (k.especie||k.beneficio) ? esc(tituloCaso(k)) : tituloProprio(k) ? esc(tituloProprio(k)) : "definir o pedido"}</b></div>
        ${ehPreCaso(k) && podeAtender() ? `<button type="button" class="lc5-lugar lc5-lista" aria-haspopup="menu" onclick="menuLista(event,'${k.id}')" title="lista do pré-caso. Clique para trocar de lista">${esc(listaNoSeletor(k)==="—" ? "🙋 Escritório" : listaNoSeletor(k)).replace(/^\S+\s/, "")}<span class="lc5-seta" aria-hidden="true">▾</span></button><button type="button" class="lc-criar" onclick="moverPreCaso('${k.cliente_id}','${k.id}','caso')" title="criar o caso: escolher a fase de início (INSS, Conselho de Recursos ou Judicial), o número e a data">Criar caso</button>` /* F1530 · lista à vista e Criar caso em destaque (pedido do Paulo, 28.12.2026) */
          : k.fase!=="encerrado" && !ehPreCaso(k) ? `<button type="button" class="lc5-lugar lc5-lista" aria-haspopup="menu" onclick="menuLista(event,'${k.id}')" title="${esc(dica ? `lista: ${dica}. ` : "")}Clique para trocar de lista">${prev ? `Fase atual: <b>${esc(fasesAtivas(k, lugar))}</b>` : esc(lugar)}<span class="lc5-seta" aria-hidden="true">▾</span></button>` /* F1494 · a Fase atual troca de lista (Paulo, 26.12.2026) */
          : `<span class="lc5-lugar" title="${esc(dica ? `lista: ${dica}` : "onde o caso está agora")}">${prev ? `Fase atual: <b>${esc(fasesAtivas(k, lugar))}</b>` : esc(lugar)}</span>`}
        ${/* F1549 · a exigência registrada fica à vista no cartão e se edita no clique */exigAberta(k) ? `<button type="button" class="lc5-lugar lc5-lista" onclick="editarExigencia('${k.id}')" title="${esc(k.exigencia_descricao||"Exigência do INSS")}. Clique para editar">Exigência até <b>${fmt(k.exigencia_prazo)}</b></button>` : ""}
        ${/* F1099 · Gestão do caso no canto direito do cartão, abre números, gestão e ações (pedido do Paulo, 05.12.2026) */""}<button type="button" class="lc-mais lc-dobra lc-gestao-bt" onclick="lcAbrir('${k.id}',${n?0:2})" aria-expanded="${n?"true":"false"}"
          title="${n?"fechar a gestão do caso":"tramitação, números do caso (NB, e-Sisrec, processo judicial), gestão, ações e cadastro"}"><span>Gestão do caso</span>${setaAlca(!n)}</button>
        
        ${menuMais([
          `<button class="tl-mais-it lc-claude" role="menuitem" onclick="menuClaude('${k.id}')" title="pedir ao Claude sobre este caso (abre o Claude com o pedido escrito)"><span aria-hidden="true">✦ Claude</span><span class="sr-only">✦ Pedir ao Claude</span></button>`,
          k.fase!=="encerrado" && !ehPreCaso(k) ? `<button class="tl-mais-it desp-bt" role="menuitem" onclick="despachar('${k.id}',event)" title="${nasTelas("Adiar", "Concluir por hoje")}: escolher quando o cliente volta à fila e tirar do Meu Dia; se quiser, passar a outra pessoa">${nasTelas("Adiar", `✔ Concluir<span class="sr-only"> por hoje</span>`)}</button>` : "",
          k.fase!=="encerrado" && !ehPreCaso(k) && !suspensaoDe(k) ? `<button class="tl-mais-it lc-suspender" role="menuitem" onclick="suspenderCaso('${k.id}')" title="marcar o caso como suspenso por tema do STF, do STJ, da TNU ou do TRF3">⏸ Suspender<span class="sr-only"> por tema</span></button>` : "",
          `<button class="tl-mais-it lc-area" role="menuitem" onclick="escolherArea('${k.id}')" title="trocar a matéria do caso (previdenciária, cível, trabalhista, família, criminal, tributária)">Matéria<span class="sr-only"> do caso</span></button>`,
          `<button class="tl-mais-it lc-apagadas" role="menuitem" onclick="verApagadas('${k.id}')" title="ver as anotações e os prazos apagados deste caso, com quem apagou e quando">Apagadas<span class="sr-only"> anotações</span></button>`,
          /* F1413 · saiu da Identificação (Paulo, 23.12.2026) */
          k.fase!=="encerrado" ? `<button class="tl-mais-it sep-abrir" role="menuitem" onclick="separarParaCliente('${k.cliente_id}')" title="Imprimir e separar para o cliente">Separar<span class="sr-only">: imprimir e separar para o cliente</span></button>` : "",
          k.fixo && k.fixo.texto ? "" : `<button class="tl-mais-it fixar-caso" role="menuitem" onclick="lcEditarFixo('${k.id}')" title="fixar um comentário que aparece em destaque ao abrir o caso">${ICO_PIN} Fixar<span class="sr-only"> comentário</span></button>`,
        ]).replace('class="tl-mais"', 'class="tl-mais mais-baixo lc-menu"')}${ia}
      </div>
      ${chips ? `<div class="lc5-chips">${chips}</div>` : ""}
      ${/* F504 · a grade de detalhes: datas na fonte do CRM, NB e protocolo na fonte de código; o toque no número copia */""}
      <div class="lc-placa lc5-grade">
      ${!prev ? lcGradeArea(k) : `${k.fase==="encerrado" && !k.der ? "" : `<span class="lc-f"><span class="lc-k">DER</span><span id="lc-der-${k.id}">${/* F1551 · sem este id a canetinha da DER não abria o campo */""}${k.der
        ? `<span class="cop lc-num" data-cop="${fmtBarra(k.der)}" data-cop-msg="DER copiada" title="clique para copiar${esc(fonteQuadro(k,"der"))}">${fmtBarra(k.der)}</span>`
        : `<button type="button" class="lc-vazio lc-informar" onclick="editarFato('${k.id}','der','lc')" title="informar a DER">a informar</button>`}</span><button class="lapis" title="alterar a DER" onclick="editarFato('${k.id}','der','lc')">✎</button></span>`}
      ${/* F1104 · no alto, apenas as datas principais; NB, protocolo, fila, atrasados e etapa ficam na Gestão do caso (pedido do Paulo, 06.12.2026) */""}${k.ajuizado_em && !ehPreCaso(k) /* F1526 · pré-caso não foi ajuizado */ ? lcCampo(k,"?ajuizado_em").replace(">Distribuído em<",">Ajuizamento<") : ""}
      ${lcContraria(k)}
      ${camposEssenciais(k).filter(c=>(FATOS[soCampo(c)]||{}).tipo==="data" && soCampo(c)!=="ajuizado_em").map(c=>lcCampo(k,c)).join("")}
      ${datasOutras(k).filter(d=>datasCartao(k).includes(d.id)).map(d=>lcCampoOutra(k,d)).join("")}
      ${n ? avisoQuadro(k) : (q=>q ? `<button type="button" class="chip lc-conferir" onclick="lcAbrir('${k.id}',2)" title="há dado do caso a conferir: abre a Gestão do caso com Aceitar, Apagar ou Manter">conferir</button>` : "")(avisoQuadro(k))}
      ${chipsAtrasados(k, "topo")}`}
      </div>
    </div>
    ${n>=1?lcPartes(k)+lcNumeros(k):""}
    ${n>=2?lcGestao(k):""}
    ${/* F1104 · a Linha da incapacidade mora na Gestão do caso (pedido do Paulo, 06.12.2026) */""}${n>=1?faixaIncapacidade(k):""}
  </section>`;
}
// ══════════════════════════════════════════════════════════════════════════
// F183 · A JORNADA E A TRILHA DO RITO (canvas "Trilha de etapas", 06.10.2026)
// ══════════════════════════════════════════════════════════════════════════
// No alto do caso, de ponta a ponta: a JORNADA (Escritório vermelho, INSS
// amarelo, Conselho azul, Judicial verde) e, abaixo, a TRILHA da fase com as
// etapas do rito daquele caso. Cada etapa é marcada por si (cumprida com data,
// atual, não houve), e não pela posição: no JEF de incapacidade e no
// acidentário a perícia vem antes da contestação, e a trilha diz isso.
// A execução (trânsito ao levantamento) fica em roxo dentro da judicial.
// As marcas moram em casos.trilha = {rito, m:{"<rito>:<etapa>":{s,d,x}}};
// a etapa ATUAL também grava casos.etapa com a palavra antiga equivalente
// (PUB_TRILHA), que é a que o portal e o resto do CRM já entendem.
// Etapa: "Grupo|Nome" abre grupo; "*" na frente = só se houver; "#" = execução.
// F545 · as fases seguem as cores dos quadros do caso (LC_FASE): Escritório verde, INSS azul, Conselho marrom, Judicial e Pagamento roxo
// (F504). Nenhuma fase usa vermelho
// nem âmbar, que no CRM querem dizer prazo fatal e prazo perto.
const COR_FASE = {
  escritorio:{n:"Escritório", c:"var(--p-petroleo-12)", f:"var(--p-petroleo-2)", t:"var(--p-petroleo-13)"},
  inss:      {n:"INSS",       c:"var(--p-azul-46)", f:"var(--p-azul-47)", t:"var(--p-azul-48)"},
  conselho:  {n:"CRPS",   c:"var(--p-laranja-59)", f:"var(--p-laranja-60)", t:"var(--p-laranja-61)"},
  judicial:  {n:"Judicial",   c:"var(--p-roxo-14)", f:"var(--p-roxo-15)", t:"var(--p-roxo-16)"}};
const COR_EXEC = {c:"var(--p-roxo-14)", f:"var(--p-roxo-15)", t:"var(--p-roxo-16)"};
const DOCS_AGUARDO = ["relatório médico","PPP e LTCAT da empresa","prontuário médico","documento do RH ou empregador",
  "cópia do processo administrativo","CTPS e carnês","documentos pessoais","acesso gov.br"];
const EXEC_TRILHA = ["#Execução|Trânsito em julgado","#Implantação do benefício","#Cálculos (contadoria ou INSS)",
  "#Manifestação sobre os cálculos","#*Impugnação do INSS","#Cálculos homologados","#RPV ou precatório expedido",
  "#RPV paga","#Levantamento","#Honorários recebidos"];
const TRILHAS = {
  escritorio:{fase:"escritorio", nome:"Atendimento", e:["Primeiro contato","Atendimento presencial","Triagem",
    "Análise de direito","Aguardando documentos","Documentos completos","Contrato e procurações assinados","Pronto para protocolar"]},
  peticao:{fase:"escritorio", nome:"Petição inicial", e:["A redigir","Redigida","Revisão","A protocolar"]},
  futura:{fase:"escritorio", nome:"Aposentadoria futura", e:["Monitorando","*Contribuição orientada","Documentação em dia","Pronto para protocolar"]},
  inss_apos:{fase:"inss", nome:"Aposentadorias e pensão", e:["Requerimento protocolado","Em análise","*Em exigência",
    "*Exigência cumprida","*Justificação administrativa","Decisão","Carta de concessão"]},
  inss_inc:{fase:"inss", nome:"Incapacidade", e:["Requerimento protocolado","*Análise documental (Atestmed)","*Reanálise documental","Perícia agendada",
    "Perícia realizada","Decisão","*Pedido de prorrogação","DCB"]},
  inss_b94:{fase:"inss", nome:"Auxílio-acidente", e:["Requerimento protocolado","*Em exigência","Perícia agendada",
    "Perícia realizada","Decisão","Carta de concessão"]},
  inss_bpc:{fase:"inss", nome:"BPC e aposentadoria PCD", e:["Requerimento protocolado","CadÚnico conferido",
    "Avaliação social agendada","Avaliação social realizada","Perícia médica agendada","Perícia médica realizada","*Em exigência","Decisão"]},
  crps_junta:{fase:"conselho", nome:"Junta de Recursos", e:["Recurso ordinário protocolado","*Contrarrazões do INSS",
    "Encaminhado à Junta","Distribuído ao relator","*Diligência ou parecer médico","Pautado","Acórdão da Junta","*Embargos de declaração"]},
  crps_camara:{fase:"conselho", nome:"Câmara de Julgamento", e:["Recurso especial protocolado","*Contrarrazões",
    "Encaminhado à Câmara","Distribuído ao relator","Pautado","Acórdão da Câmara","*Embargos de declaração","Cumprimento pelo INSS"]},
  // F236 · a citação expedida ("aguardando citação") é passo próprio, antes ou depois da perícia, e os conclusos para sentença também
  jef_inc:{fase:"judicial", nome:"JEF · incapacidade e BPC", e:["Ajuizamento|Ação distribuída","*Instrução|Citação expedida","Perícia médica designada",
    "Perícia realizada","Laudo juntado","Manifestação sobre o laudo","*Avaliação social","Citação e contestação","*Proposta de acordo",
    "*Conclusos para sentença","Sentença|Sentença","*Embargos de declaração","Recurso|Recurso inominado","Contrarrazões","Acórdão da Turma Recursal",
    "*Pedido de uniformização", ...EXEC_TRILHA]},
  jef_apos:{fase:"judicial", nome:"JEF · aposentadorias", e:["Ajuizamento|Ação distribuída","*Instrução|Citação expedida","Citação e contestação","Réplica",
    "*Audiência e testemunhas","*Cálculo da contadoria","*Conclusos para sentença","Sentença|Sentença","*Embargos de declaração","Recurso|Recurso inominado",
    "Contrarrazões","Acórdão da Turma Recursal","*Pedido de uniformização", ...EXEC_TRILHA]},
  vara:{fase:"judicial", nome:"Vara Federal · rito comum", e:["Ajuizamento|Ação distribuída","*Instrução|Citação expedida","Citação e contestação","Réplica",
    "Especificação de provas","*Perícia técnica ou audiência","*Alegações finais","*Conclusos para sentença","Sentença|Sentença","*Embargos de declaração",
    "Recurso|Apelação","Contrarrazões","Acórdão do TRF3","*Recurso especial ou extraordinário", ...EXEC_TRILHA]},
  acid:{fase:"judicial", nome:"Acidentário · TJSP", e:["Ajuizamento|Ação distribuída","Instrução|Nomeação do perito e quesitos",
    "Perícia designada","Perícia realizada","Laudo juntado","*Manifestação sobre o laudo","*Esclarecimentos do perito","*Citação expedida",
    "Citação e contestação","Réplica","*Conclusos para sentença","Sentença|Sentença","Recurso|Apelação ou remessa necessária","Acórdão do TJSP","*Recurso especial ou extraordinário", ...EXEC_TRILHA]},
  delegada:{fase:"judicial", nome:"Competência delegada · TJSP", e:["Ajuizamento|Ação distribuída","*Instrução|Citação expedida","Citação e contestação","Réplica",
    "Especificação de provas","*Perícia técnica ou audiência","*Alegações finais","*Conclusos para sentença","Sentença|Sentença","*Embargos de declaração",
    "Recurso|Apelação","Contrarrazões","Acórdão do TRF3","*Recurso especial ou extraordinário", ...EXEC_TRILHA]},
  ms:{fase:"judicial", nome:"Mandado de segurança", e:["Ajuizamento|Impetração","Liminar|Decisão da liminar",
    "Instrução|Informações da autoridade","Parecer do MPF","Sentença|Sentença","Fim|Ordem cumprida pelo INSS",
    "*Remessa necessária ao TRF3","Trânsito em julgado"]},
};
// a palavra antiga (casos.etapa) de cada etapa, para o portal e os filtros
const PUB_TRILHA = {"Primeiro contato":"em atendimento","Atendimento presencial":"em atendimento","Triagem":"em atendimento",
  "Análise de direito":"análise de direito","Aguardando documentos":"reunindo documentos","Documentos completos":"reunindo documentos",
  "Contrato e procurações assinados":"aguardando o cliente","A redigir":"a redigir","Redigida":"redigida","Revisão":"redigida",
  "A protocolar":"a protocolar","Monitorando":"monitorando","Documentação em dia":"documentação em dia",
  "Pronto para protocolar":"pronto para protocolar","Requerimento protocolado":"requerimento protocolado",
  "Em análise":"aguardando análise","Em exigência":"em exigência","Exigência cumprida":"aguardando análise",
  "Perícia agendada":"aguardando perícia","Perícia médica agendada":"aguardando perícia","Avaliação social agendada":"aguardando perícia",
  "Perícia realizada":"perícia realizada","Perícia médica realizada":"perícia realizada","Avaliação social realizada":"perícia realizada",
  "Decisão":"decidido","Carta de concessão":"decidido","Recurso ordinário protocolado":"recurso protocolado",
  "Recurso especial protocolado":"recurso protocolado","Encaminhado à Junta":"aguardando distribuição",
  "Encaminhado à Câmara":"aguardando distribuição","Diligência ou parecer médico":"em diligência","Pautado":"em pauta",
  "Acórdão da Junta":"julgado","Acórdão da Câmara":"julgado","Ação distribuída":"ação distribuída",
  "Impetração":"ação distribuída","Citação e contestação":"contestação apresentada","Perícia médica designada":"perícia designada",
  "Perícia designada":"perícia designada","Laudo juntado":"perícia realizada","Sentença":"sentença publicada",
  "Recurso inominado":"em recurso","Apelação":"em recurso","Apelação ou remessa necessária":"em recurso",
  "Acórdão da Turma Recursal":"em recurso","Acórdão do TRF3":"em recurso","Acórdão do TJSP":"em recurso",
  "Implantação do benefício":"aguardando implantação","Cálculos (contadoria ou INSS)":"aguardando RPV",
  "RPV ou precatório expedido":"RPV expedida","RPV paga":"recebido",
  // F236 · os passos sem palavra mantinham a etapa velha quando marcados como atuais
  "Citação expedida":"aguardando citação","Réplica":"contestação apresentada","Especificação de provas":"contestação apresentada",
  "Nomeação do perito e quesitos":"perícia designada","Perícia técnica ou audiência":"perícia designada",
  "Esclarecimentos do perito":"perícia realizada","Manifestação sobre o laudo":"perícia realizada","Avaliação social":"perícia realizada",
  "Alegações finais":"aguardando sentença","Conclusos para sentença":"aguardando sentença","Parecer do MPF":"aguardando sentença",
  "Pedido de uniformização":"em recurso","Recurso especial ou extraordinário":"em recurso","Remessa necessária ao TRF3":"em recurso",
  "Trânsito em julgado":"aguardando implantação","Manifestação sobre os cálculos":"aguardando RPV","Impugnação do INSS":"aguardando RPV",
  "Cálculos homologados":"aguardando RPV","Levantamento":"recebido","Honorários recebidos":"recebido",
  "Análise documental (Atestmed)":"aguardando análise","Reanálise documental":"aguardando análise","Justificação administrativa":"aguardando análise",
  "Contrarrazões do INSS":"recurso protocolado","Cumprimento pelo INSS":"julgado","Contribuição orientada":"monitorando"};
const lerEtapaTrilha = x => { const ex = x.startsWith("#"); x = ex ? x.slice(1) : x;
  const op = x.startsWith("*"); x = op ? x.slice(1) : x;
  const [g, n] = x.includes("|") ? x.split("|") : ["", x];
  return {g, n, op, ex}; };
const FASE_TRILHA = {escritorio:"escritorio", peticao_inicial:"escritorio", aposentadoria_futura:"escritorio",
  inss:"inss", conselho:"conselho", judicial:"judicial", pagamento:"judicial"};
function faseDaTrilha(k){
  if(!ehPrev(k)) return null;      // F615 · o caso não previdenciário não tem trilha de etapas
  // F189 · lista sem processo previdenciário (tarefas pessoais) não tem trilha,
  // nem Pagamentos sem processo: a trilha inventada ali só confundia
  const temPrev = k.processo || (k.protocolos||[]).length || k.especie || k.beneficio;
  if(k.fase==="outro" && !temPrev) return null;
  if(k.fase==="pagamento" && !k.processo) return null;
  if(k.fase==="outro"){ const de=(k.ronda||{}).prazo_de||k.origem_lista||"";
    return /INSS/.test(de)?"inss":/Conselho/.test(de)?"conselho":/Judicial|Peti/.test(de)?"judicial":"escritorio"; }
  return FASE_TRILHA[k.fase] || null;
}
// o rito que o caso pede, pela fase, pela espécie e pelo número do processo
function ritoPadrao(k, fase){
  const esp = k.especie || "", inc = /^B(31|32|91|92|87|88)$/.test(esp);
  if(fase==="escritorio") return k.fase==="peticao_inicial" ? "peticao" : k.fase==="aposentadoria_futura" ? "futura" : "escritorio";
  if(fase==="inss") return /^B(31|32|91|92)$/.test(esp) ? "inss_inc" : esp==="B94" ? "inss_b94"
    : /^B(87|88)$/.test(esp) ? "inss_bpc" : "inss_apos";
  if(fase==="conselho") return k.re_protocolado_em ? "crps_camara" : "crps_junta";
  const proc = String(k.processo||""), procs = (()=>{ try{ return processosDoCaso(k)||[]; }catch(e){ return []; } })();
  if(procs.length && procs.every(p=>p.papel==="ms")) return "ms";
  if(/\.8\.26\./.test(proc) || (esp==="B94" && !/\.4\.03\./.test(proc) && /\.8\./.test(proc))) return "acid";
  if(/\.4\.03\.61/.test(proc)) return "vara";
  return (inc || esp==="B94") ? "jef_inc" : "jef_apos";
}
const trilhaDe = k => (k.trilha && typeof k.trilha==="object") ? k.trilha : {};
// F189 · o rito que a rotina crm/conducao.py tirou dos dados, com motivo e confiança
const ritoDados = (k, fase) => { const x = ((k.conducao||{}).ritos||{})[fase];
  return x && TRILHAS[x.r] && TRILHAS[x.r].fase===fase ? x : null; };
const ritoManual = (k, fase) => { const r = (trilhaDe(k).ritos||{})[fase];
  return TRILHAS[r] && TRILHAS[r].fase===fase ? r : null; };
function ritoDe(k, fase){
  return ritoManual(k, fase) || (ritoDados(k, fase)||{}).r || ritoPadrao(k, fase);
}
const marcaTrilha = (k, rito, nome) => (trilhaDe(k).m||{})[rito+":"+nome] || null;
let trVer = {}, trSel = {}, trAbre = {}, trAjuda = false, trFut = {}, trTempo = {};   // fase em vista, etapa aberta, grupos abertos, legenda
function jornadaFases(k){
  const atual = faseDaTrilha(k), ordem = ["escritorio","inss","conselho","judicial"], ia = ordem.indexOf(atual);
  const marcou = (trilhaDe(k).fases)||{};
  // F220 · o recurso protocolado e a ação ajuizada também dizem que a fase houve, sem o número
  const houve = {escritorio:true, inss:!!((k.protocolos||[]).length || k.nb || k.der),
    conselho:!!((k.crps_nups||[]).length || k.ro_protocolado_em || k.re_protocolado_em),
    // F236 · o processo de outro advogado (🔭 só acompanho) não diz que a fase judicial houve
    judicial:!!(processosDoCaso(k).some(p=>p.nosso) || k.ajuizado_em)};
  // F236 · a fase depois da atual que já houve (o INSS de quem está na petição inicial, o MS paralelo) não está "a vir"
  // F236 · na petição inicial, o Conselho que não houve não está "a vir": a via escolhida foi a ação
  // F1550 · com a ação ajuizada, o caso que volta ao INSS (implantação, prorrogação) também não tem o Conselho a vir
  const pulou = f => f==="conselho" && (k.fase==="peticao_inicial" || (atual==="inss" && processosDoCaso(k).some(p=>p.nosso && p.papel!=="ms")));
  return ordem.map((f,i)=>({f, st: i===ia ? "a" : i<ia ? (marcou[f] || (houve[f] ? "f" : "n")) : (marcou[f] || (houve[f] ? "f" : pulou(f) ? "n" : "v"))}));
}
// o que a fase concluída diz: a última etapa cumprida e a data
function resumoFase(k, f){
  // F236 · o resultado do INSS é o do INSS: casos.resultado é a última decisão, que pode ser do juízo ou da Junta
  if(f==="inss"){ const d = decisaoDoInss(k); if(d) return `${dCurta(d.data)} · ${d.resultado==="deferido" ? "concedido" : d.resultado || "decidido"}`; }
  if(f==="judicial" && faseDaTrilha(k)!=="judicial" && (trilhaParalela(k) || processosDoCaso(k).some(x=>x.nosso && x.papel==="ms"))) return "MS em curso";
  // F236 · o Escritório do caso que nasceu de um pré-caso diz o último passo do atendimento, com a data e quem o fechou
  if(f==="escritorio" && k.precaso && k.precaso.etapas){ const NOMES = {identificacao:"identificação", pa:"primeiro atendimento", analise:"análise", documentos:"documentos"};
    const u = Object.entries(k.precaso.etapas).filter(([n, e])=>NOMES[n] && e && e.em).sort((a, b)=>String(a[1].em).localeCompare(String(b[1].em))).pop();
    if(u){ const q = ((D.colPorId.get(u[1].quem)||{}).nome||"").split(" ")[0]; return `${dCurta(String(u[1].em).slice(0,10))} · ${NOMES[u[0]]}${q ? ` (${q})` : ""}`; } }
  const rito = ritoDe(k, f), ets = TRILHAS[rito].e.map(lerEtapaTrilha), MK = marcasDaTrilha(k, f, null, rito, ets), ini = f==="inss" ? iniciosDasFases(k) : {}, fim = f==="inss" ? [ini.conselho.d, ini.judicial.d].filter(Boolean).sort()[0] : "";
  let ult = null;
  ets.forEach((e,i)=>{ const m = MK[i]; if(fim && m && (m.d>fim || m.v && !m.d)) return;   // F1503 · o que o INSS fez depois do recurso ou da ação é de outro pedido
    if(m && (m.s==="f"||m.s==="a") && (!ult || (m.d||"")>=(ult.m.d||""))) ult = {e, m}; });
  // F1503 · houve recurso ao Conselho: o INSS decidiu, ainda que falte a data; o motivo do indeferimento está no e-Recursos
  if(f==="inss" && ini.conselho.d && ult && /protocolad|an[áa]lise|agendad|realizad|exig/i.test(ult.e.n)) return crpsDoCaso(k, andsDoCaso(k)).some(b=>(b.eventos||[]).some(e=>/motivo de indeferimento/i.test(`${e.bruto||""} ${e.resumo||""}`))) ? "indeferido" : "decidido";
  // a data vem na frente: é ela que some primeiro quando a aba aperta
  return ult ? `${ult.m.d?`${dCurta(ult.m.d)} · `:""}${ult.e.n.toLowerCase()}` : "concluída";
}
// F327 · o title da etapa diz quando e por qual fonte ela foi cumprida (pedido do Paulo, 31.10.2026)
function tituloEtapa(e, m){
  if(m.s==="f") return `${e.n} · cumprida${m.d?` em ${fmtBarra(m.d)}`:""}${m.por ? ` ${m.por}` : m.v ? " pelos fatos oficiais" : " (marcada pela equipe)"}`;
  if(m.s==="a") return `${e.n} · etapa atual${m.d?` desde ${fmtBarra(m.d)}`:""}${m.por?` ${m.por}`:""}`;
  if(m.s==="n") return `${e.n} · não houve`;
  return e.op ? `${e.n} · só se houver` : `${e.n} · a vir`;
}
// F327 · há quanto tempo o caso está na etapa e se passou do prazo: o prazo de análise do INSS (RE 1.171.152) quando
// corre; fora dele, o tempo habitual da fase, que é estimativa do escritório (shortcut: valores fixos, ajustar com o uso)
const ETAPA_HABITUAL = {inss:90, conselho:180, judicial:180, pagamento:60};
function tempoNaEtapa(k, desde, fase){
  if(!desde) return null;
  const dias = diasEntreIso(desde, hoje()); if(!(dias>=0)) return null;
  const mora = fase==="inss" ? prazoMora(k) : null;
  if(mora && mora.vencido) return {dias, longo:true, por:`prazo de análise do INSS vencido em ${fmtBarra(mora.data)}`};
  const lim = ETAPA_HABITUAL[fase];
  return {dias, longo: !mora && !!lim && dias>lim, por: mora ? `prazo de análise até ${fmtBarra(mora.data)}` : lim ? `tempo habitual da fase: até ${lim} dias (estimativa)` : ""};
}
// os grupos da trilha (Ajuizamento, Instrução...); trilha sem grupo = um só
function gruposTrilha(ets){
  const gs = [];
  ets.forEach((e,i)=>{ if(e.g || !gs.length) gs.push({g:e.g, ex:e.ex, ix:[]}); gs[gs.length-1].ix.push(i); });
  return gs;
}
// F383 (12.41) · o histórico vertical das etapas (proposta aprovada pelo Paulo em 02.11.2026): cada etapa cumprida diz a fonte
function fonteEtapa(m){
  if(m.s!=="f" && m.s!=="a") return "";
  const t = m.por || (m.v ? "pelos fatos oficiais" : m.s==="f" ? "marcada pela equipe" : "");
  return t ? `<span class="tr-fonte">${esc(t)}</span>` : "";
}
// F383 (12.41) · o mandado de segurança em curso ao lado do recurso ganha uma linha própria abaixo do resumo
function linhaParalela(k, faseAt){
  const p = trilhaParalela(k); if(!p) return "";
  let ult = null;
  try{ const r = ritoDe(k, "judicial"), ets = TRILHAS[r].e.map(lerEtapaTrilha), ms = marcasDaTrilha(k, "judicial", faseAt, r, ets);
    ms.forEach((m,i)=>{ if(m.s==="f" && (!ult || (m.d||"")>=(ult.d||""))) ult = {n:ets[i].n, d:m.d}; }); }catch(e){}
  const desde = (ult && ult.d) || p.desde, dias = desde ? diasEntreIso(desde, hoje()) : null, C = COR_FASE.judicial;
  return `<button type="button" class="tr-par" style="--tc:${C.c};--tt:${C.t}" onclick="trVerFase('${k.id}','judicial')" title="ver as etapas do processo judicial">
    <small>Em paralelo · Judicial</small> <span>${esc(p.classe || "Mandado de segurança")}${ult ? `: <b>${esc(ult.n.toLowerCase())}</b>` : ""}${desde ? ` desde ${dCurta(desde)}${dias>=0 ? ` (há ${dias} ${dias===1?"dia":"dias"})` : ""}` : ""}</span></button>`;
}
// F386 · as etapas numa linha do tempo, por meses (variação C do protótipo do Lovable, escolha do Paulo de 03.11.2026): uma
// faixa por fase que houve, uma barra por etapa datada, da data dela à da etapa seguinte (a atual vai até hoje) e a linha de hoje
function ganttEtapas(k, faseAt){
  const h = hoje(), lanes = [];
  for(const {f, st} of jornadaFases(k)){
    if(st==="v") continue;
    let ets = [], ms = [];
    try{ const r = ritoDe(k, f); ets = TRILHAS[r].e.map(lerEtapaTrilha); ms = marcasDaTrilha(k, f, faseAt, r, ets); }catch(e){}
    const ds = ets.map((e,i)=>({n:e.n, m:ms[i]||{}})).filter(x=>x.m.d && (x.m.s==="f" || x.m.s==="a")).sort((a,b)=>a.m.d<b.m.d ? -1 : 1);
    lanes.push({f, st, ds});
  }
  const todas = lanes.flatMap(l=>l.ds.map(x=>x.m.d));
  if(!todas.length) return `<p class="meio-sub tr-gt-vazio">Nenhuma etapa com data para pôr na linha do tempo.</p>`;
  const ini = todas.reduce((a,b)=>a<b ? a : b).slice(0,7)+"-01", fim = somarMeses(h.slice(0,7)+"-01", 1), tot = Math.max(1, diasEntreIso(ini, fim));
  const pos = d => Math.max(0, Math.min(100, 100*diasEntreIso(ini, d)/tot));
  // o fim da última etapa de uma fase encerrada é o começo da fase seguinte que tem data
  const proxIni = f => { const l = lanes.slice(lanes.findIndex(x=>x.f===f)+1).find(x=>x.ds.length); return l ? l.ds[0].m.d : h; };
  const meses = []; for(let m = ini; m < fim; m = somarMeses(m, 1)) meses.push(m);
  const passo = Math.max(1, Math.ceil(meses.length/8));
  const MES = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
  const regua = meses.map((m, n)=>n % passo ? "" : `<span style="left:${pos(m)}%">${MES[+m.slice(5,7)-1]}/${m.slice(2,4)}</span>`).join("");
  const faixa = l => { const C = COR_FASE[l.f];
    const barras = l.ds.map((x, j)=>{ const cur = x.m.s==="a" && l.f===faseAt, de = x.m.d, ate = l.ds[j+1] ? l.ds[j+1].m.d : cur ? h : proxIni(l.f);
      const n = Math.max(0, diasEntreIso(de, ate)), w = Math.max(pos(ate) - pos(de), 0.8);
      const t = `${x.n}: desde ${fmtBarra(de)}, ${cur ? "há " : ""}${n} ${n===1 ? "dia" : "dias"}${x.m.por ? `, ${x.m.por}` : ""}`;
      return `<i class="tr-gt-b${cur ? " tr-gt-at" : ""}" style="left:${pos(de)}%;width:${w}%" title="${esc(t)}"><span>${w > 9 ? esc(x.n) : ""}</span><b class="sr-only">${esc(t)}</b></i>`; }).join("");
    return `<div class="tr-gt-l tr-gt-${l.st}" style="--tc:${C.c};--tt:${C.t}"><span class="tr-gt-n">${esc(C.n)}${l.st==="n" ? "<small>não houve</small>" : ""}</span><div class="tr-gt-t">${barras}</div></div>`; };
  return `<div class="tr-gt" role="group" aria-label="Etapas do caso por meses"><div class="tr-gt-r"><span class="tr-gt-n"></span><div class="tr-gt-m">${regua}</div></div>
    <div class="tr-gt-c">${lanes.map(faixa).join("")}<div class="tr-gt-hoje" style="left:calc(110px + (100% - 110px) * ${pos(h)/100})"><span>hoje</span></div></div></div>`;
}
const minusc1 = t => /^[A-ZÀ-Ú][a-zà-ú]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
function faixaTrilha(k){
  const faseAt = faseDaTrilha(k); if(!faseAt) return "";
  const ver = trVer[k.id] || faseAt, C = COR_FASE[ver], rito = ritoDe(k, ver), T = TRILHAS[rito];
  // fase que já passou: a etapa que ficou "atual" nela foi a última cumprida
  // F236 · as marcas: as gravadas, as cumpridas pelos fatos oficiais (sem gravar) e a atual pela etapa do caso
  const ets = T.e.map(lerEtapaTrilha), MK = marcasDaTrilha(k, ver, faseAt, rito, ets), mk = e => MK[ets.indexOf(e)] || {};
  const selK = k.id+":"+rito, sel = trSel[selK];
  // F236 · uma etapa só na tela: a aba da fase, o "Agora:" e a placa leem a etapa do caso
  const agora = etapaAgora(k);
  const fases = jornadaFases(k), stVer = (fases.find(x=>x.f===ver)||{}).st;
  // F243 · a aba da fase atual diz a etapa (o "Agora:" de antes), se ela está desatualizada e o passo por vir
  const MK0 = f => f===ver ? MK : null;
  const abas = fases.map(({f,st})=>{
    const c = COR_FASE[f], txt = st==="a" ? (agora || (k.fase==="pagamento" ? resumoFase(k, f) : "em curso")) : st==="f" ? resumoFase(k, f) : st==="n" ? "não houve" : "a vir";
    const mkA = st==="a" ? MK0(f) : null, aguarda = mkA ? (i=>i>=0 && !mkA[i].d ? ` · aguardando ${esc(ets[i].n)}` : "")(mkA.findIndex(m=>m.s==="a")) : "";
    const stHtml = st==="a" && !celular() ? `<span class="jn-atual">atual</span>` : st==="a" ? `<span class="tr-agora"><b>${esc(agora||"a definir")}</b>${etapaDesmentida(k) ? ` <small class="et-velha" title="um fato oficial mais novo diz outra coisa: veja a sugestão na placa">(desatualizada)</small>` : ""}${aguarda}</span>` : esc(txt);
    const par = st!=="a" && f==="judicial" && !!trilhaParalela(k);   // F323 · o MS ao lado do recurso não é passado
    const and = !celular() && abaDoCaso.id===k.id && ABA_DA_FASE[f]===abaDoCaso.aba;   // F404 · o cartão dos andamentos abertos
    return `<button role="tab" aria-selected="${ver===f}" class="jn-b jn-${st}${par?" jn-par":""}${ver===f?" jn-ver":""}${and?" jn-and":""}" style="--fc:${c.c};--ff:${c.f};--ft:${c.t}"
      onclick="trVerFase('${k.id}','${f}')" title="${esc(`${c.n}: ${String(txt)}`)}"><span class="jn-nome"><i></i><span class="jn-txt">${c.n}</span></span><span class="jn-st">${stHtml}</span></button>`; }).join("");
  const alt = Object.entries(TRILHAS).filter(([,t])=>t.fase===ver);
  // o tipo de processo é uma escolha rara: um seletor, e não cinco pílulas
  const dd = ritoManual(k, ver) ? null : ritoDados(k, ver);
  const porQue = ritoManual(k, ver) ? "escolhido pela equipe" : dd ? `pelos dados: ${dd.por}` : "pela espécie";
  const confirma = dd && dd.c==="baixa" ? `<span class="tr-prov" title="sem sinal firme nos dados: ${esc(dd.por)}">provável
    <button class="tr-bt" onclick="trRito('${k.id}','${ver}','${rito}')">confirmar</button></span>` : "";
  const chips = alt.length>1 ? `${confirma}<label class="tr-ritos" title="${esc(porQue)}">tipo <select onchange="trRito('${k.id}','${ver}',this.value)" aria-label="Tipo de processo">${alt.map(([id,t])=>
    `<option value="${id}" ${id===rito?"selected":""}>${esc(t.nome)}</option>`).join("")}</select></label>` : "";
  // fase passada: dá para dizer que não houve (ou que houve)
  const houveBt = (stVer==="f"||stVer==="n") ? `<button class="tr-houve" onclick="trFaseHouve('${k.id}','${ver}','${stVer==="n"?"f":"n"}')">${stVer==="n"?"esta fase houve":"esta fase não houve"}</button>` : "";
  // F323 · a próxima etapa (a primeira depois da atual que não foi cumprida nem pulada) ganha o contorno e a palavra "próxima"
  const iAt = ets.findIndex(e=>mk(e).s==="a");
  const pxI = iAt<0 ? -1 : ets.findIndex((e,j)=>j>iAt && !["f","n"].includes(mk(e).s) && !(e.op && !mk(e).s));
  // F383 (12.41) · no histórico vertical, as etapas depois da próxima ficam escondidas até "Mostrar as etapas seguintes"
  const corte = pxI>=0 ? pxI : iAt, futura = (i, m) => iAt>=0 && i>corte && !["f","n","a"].includes(m.s) && i!==sel;
  // F386 · quantos dias durou cada etapa (protótipo do Lovable): da data dela à da próxima etapa datada; a atual, até hoje
  const datadas = ets.map((e,i)=>({i, m:MK[i]||{}})).filter(x=>x.m.d && (x.m.s==="f" || x.m.s==="a"));
  const durDe = i => { const j = datadas.findIndex(x=>x.i===i); if(j<0) return "";
    const fim = datadas[j+1] ? datadas[j+1].m.d : datadas[j].m.s==="a" ? hoje() : null; if(!fim || fim<datadas[j].m.d) return "";
    const n = diasEntreIso(datadas[j].m.d, fim), cur = datadas[j].m.s==="a";
    return `<span class="tr-dur">${cur ? "há " : ""}${n} ${n===1 ? "dia" : "dias"}</span>`; };
  // os grupos cumpridos (e a execução ainda não começada) ficam recolhidos
  const itens = [];
  for(const G of gruposTrilha(ets)){
    const ms = G.ix.map(i=>({i, e:ets[i], m:mk(ets[i])}));
    const feito = ms.length>1 && ms.some(x=>x.m.s==="f") && ms.every(x=>x.m.s==="f" || x.m.s==="n" || (x.e.op && !x.m.s));
    const execVazia = G.ex && ms.every(x=>!x.m.s);
    const chave = k.id+":"+rito+":"+G.g;
    if(G.g && (feito || execVazia) && !trAbre[chave] && !ms.some(x=>x.i===sel)){
      const n = ms.filter(x=>x.m.s==="f").length, tot = ms.filter(x=>!x.e.op || x.m.s==="f").length;
      itens.push(`<li style="--tc:${(G.ex?COR_EXEC:C).c};--tt:${(G.ex?COR_EXEC:C).t}"${futura(G.ix[0], {}) ? ` class="tr-fut"` : ""}><span class="tr-g${G.ex?" tr-g-ex":""}">${esc(G.g)}</span>
        <button class="tr-et tr-grp ${feito?"tr-sf":"tr-sv"}" aria-expanded="false" onclick="trGrupo('${chave}')"
          title="mostrar as etapas de ${esc(G.g)}"><span class="tr-b"></span><span class="tr-nm">${feito?`${n} de ${tot} cumpridas`:`${ms.length} etapas · a vir`}</span><span class="tr-d">mostrar ›</span></button></li>`);
      continue;
    }
    ms.forEach(({i,e,m},n)=>{
      const cor = e.ex ? COR_EXEC : C;
      const rot = n===0 && G.g ? `<span class="tr-g${e.ex?" tr-g-ex":""}">${esc(G.g)}${(feito||execVazia)&&trAbre[chave]?` <a href="#" onclick="trGrupo('${chave}');return false" class="tr-rec">recolher</a>`:""}</span>` : `<span class="tr-g"></span>`;
      itens.push(`<li style="--tc:${cor.c};--tt:${cor.t}"${e.ex?" data-ex":""}${futura(i, m) ? ` class="tr-fut"` : ""}>${rot}
        <button class="tr-et tr-s${m.s||(e.op?"o":"v")}${i===sel?" tr-sel":""}${i===pxI?" tr-px":""}" data-tri="${i}" onclick="trEscolher('${k.id}','${rito}',${i})" aria-pressed="${i===sel}"
          title="${esc(tituloEtapa(e, m))}"><span class="tr-b"></span><span class="tr-nm">${esc(e.n)}</span>${m.x?`<span class="tr-x">${esc(m.x)}</span>`:""}${fonteEtapa(m)}<span class="tr-d">${esc(m.d?fmtBarra(m.d):m.s==="a"?"aguardando":i===pxI?"próxima":"")}</span>${durDe(i)}</button></li>`);
    });
  }
  let pnl = "";
  if(sel!=null && ets[sel]){
    const es = ets[sel], ms = mk(es), q = `'${k.id}','${rito}',${sel}`;
    const est = ms.s==="f" ? `cumprida${ms.d?` em ${fmtBarra(ms.d)}`:""}${ms.v?" (pelos fatos oficiais)":""}` : ms.s==="a" ? "etapa atual"
      : ms.s==="n" ? `não houve${ms.v?" (pedido indeferido)":""}` : es.op ? "só se houver" : "a vir";
    const docSel = es.n==="Aguardando documentos" ? `<label class="tr-doc"><select aria-label="Qual documento falta" onchange="trDetalhe(${q},this.value)">
      <option value="">qual documento?</option>${DOCS_AGUARDO.map(d=>`<option ${ms.x===d?"selected":""}>${esc(d)}</option>`).join("")}</select></label>` : "";
    pnl = `<div class="tr-pnl" role="group" aria-label="Marcar a etapa ${esc(es.n)}"><span class="tr-pnl-info"><b>${esc(es.n)}</b> · ${est}</span>${docSel}<span class="tr-acoes">
      ${ms.s!=="f"?`<button class="tr-bt" onclick="trMarcar(${q},'f')">Cumprida hoje</button>`:""}
      ${ms.s!=="a" && ver===faseAt?`<button class="tr-bt forte" onclick="trMarcar(${q},'a')">É a etapa atual</button>`:""}
      ${ms.s!=="n"?`<button class="tr-bt tr-bt-n" onclick="trMarcar(${q},'n')">Não houve</button>`:""}
      ${ms.s && !ms.v?`<button class="tr-bt" onclick="trMarcar(${q},'')">Desmarcar</button>`:""}
      <button class="tr-x-bt" aria-label="fechar" title="fechar" onclick="trEscolher('${k.id}','${rito}',null)">✕</button></span></div>`;
  }
  const leg = trAjuda ? `<div class="tr-leg" id="tr-leg"><span><i class="tr-lf"></i>cumprida</span><span><i class="tr-la"></i>atual</span><span><i class="tr-lv"></i>a vir</span>
      <span><i class="tr-lo"></i>só se houver</span><span><i class="tr-ln"></i>não houve</span>${ver==="judicial"?`<span><i class="tr-lx"></i>execução</span>`:""}
      <span>A data vem da anotação que cumpriu a etapa. Grupos cumpridos ficam recolhidos; clique para abrir.</span></div>` : "";
  // F243 · a faixa compacta (pedido do Paulo, 18.10.2026): as fases numa linha e as etapas logo abaixo; o nome da trilha, o
  // tipo de processo, a legenda e "esta fase não houve" ficam no "?", que ganha um ponto quando o tipo pede confirmação
  // F320 · as etapas recolhidas (plano de interface limpa, 31.10.2026): no computador a faixa nasce com as fases e uma linha
  // só, com a etapa, desde quando, a barra de progresso e o próximo passo; "ver as etapas" abre a trilha inteira
  // a inicial minúscula só na palavra comum ("Acórdão do TRF3" fica "acórdão do TRF3"; "INSS" fica)
  const cel = celular(), aberta = cel || etapasAbertas() || sel!=null || trAjuda;
  const resumo = cel ? "" : (()=>{
    const vis = ets.map((e,i)=>({e, i, m:MK[i]||{}})).filter(x=>!x.e.op || x.m.s);
    const ia = vis.findIndex(x=>x.m.s==="a"), at = ia>=0 ? vis[ia] : null;
    const prox = ia>=0 ? vis.slice(ia+1).find(x=>x.m.s!=="f" && x.m.s!=="n") : null;
    const seg = vis.map((x,j)=>`<i class="${x.m.s==="f"?"f":x.m.s==="a"?"a":x.m.s==="n"?"n":""}"></i>`).join("");
    const t = at && ver===faseAt ? tempoNaEtapa(k, at.m.d, faseDaEtapa(k)==="pagamento" ? "pagamento" : ver) : null;
    return `<div class="tr-resumo${t && t.longo ? " tr-resumo-longo" : ""}"${ver===faseAt?"":" hidden"}><span class="tr-agora"><small>Etapa</small> <b>${esc(agora||"a definir")}</b>${at && !at.m.d ? `<span class="tr-aguarda"> aguardando ${esc(minusc1(at.e.n))}</span>` : ""}${etapaDesmentida(k) ? ` <small class="et-velha" title="um fato oficial mais novo diz outra coisa: veja a sugestão na placa">(desatualizada)</small>` : ""}</span>
      ${at ? (()=>{
        const ha = t ? ` <span class="tr-ha${t.longo?" tr-longo":""}" title="${esc(t.por)}">(há ${t.dias} ${t.dias===1?"dia":"dias"})</span>` : "";
        return `<span class="tr-pos">${at.m.d ? `desde ${dCurta(at.m.d)}${ha} · ` : ""}${ia+1} de ${vis.length}</span>`; })() : ""}
      <span class="tr-prog" aria-hidden="true">${seg}</span>
      ${prox ? `<span class="tr-prox">Próximo: ${esc(minusc1(prox.e.n))}</span>` : ""}</div>${ver===faseAt ? linhaParalela(k, faseAt) : ""}`; })();
  return `<section class="tr-faixa tr tr-compacta${aberta?" tr-aberta":" tr-fechada"}${trFut[k.id]?" tr-fut-ver":""}" style="--tc:${C.c};--tt:${C.t};--tf:${C.f}" aria-label="Jornada e trilha do caso">
    <div class="jn-l" role="tablist" aria-label="Fases do caso">${abas}<button class="tr-ajuda${confirma ? " tr-ajuda-pend" : ""}" aria-expanded="${trAjuda}" aria-controls="tr-leg"
      title="${esc(`${T.nome}: o tipo de processo e o que cada marca quer dizer`)}" onclick="trAjuda=!trAjuda;trRepintar()">?</button>
</div>
    ${resumo}
    <div class="tr-corpo"${aberta?"":" hidden"}>
      ${trAjuda ? `<div class="tr-cab"><h3>${esc(T.nome)}</h3>${ver===faseAt ? "" : `<span class="meio-sub">${stVer==="v"?"fase ainda não alcançada":"fase anterior"}</span>`}
        ${houveBt}${chips}</div>` : ""}
      ${leg}
      ${trTempo[k.id] ? ganttEtapas(k, faseAt) : ""}<div class="tr-rol-box"${trTempo[k.id] ? " hidden" : ""}><button class="tr-seta tr-seta-esq" aria-label="etapas anteriores" tabindex="-1" onclick="trRolar(-1)">‹</button>
        <div class="tr-rol" onscroll="trSombra(this)"><ol class="tr-l" style="--n:${itens.length}">${itens.join("")}</ol></div>
        <button class="tr-seta tr-seta-dir" aria-label="próximas etapas" tabindex="-1" onclick="trRolar(1)">›</button></div>
      <button type="button" class="tr-tempo-bt" aria-pressed="${!!trTempo[k.id]}" onclick="trTempo['${k.id}']=!trTempo['${k.id}'];trRepintar()" title="${trTempo[k.id] ? "voltar à lista das etapas" : "ver as etapas de todas as fases numa linha do tempo, por meses"}">${trTempo[k.id] ? "Lista" : "Meses"}</button>
      ${trTempo[k.id] ? "" : (n => n ? `<button type="button" class="tr-fut-bt" aria-expanded="${!!trFut[k.id]}" onclick="trFut['${k.id}']=!trFut['${k.id}'];trRepintar()">${trFut[k.id] ? "Esconder as etapas seguintes" : `Mostrar as etapas seguintes (${n})`}</button>` : "")(itens.filter(x=>x.includes(' class="tr-fut"')).length)}
      ${pnl}
    </div></section>`;
}
// F286 · a alça de recolher (pedido do Paulo, 26.10.2026): no meio da borda de baixo, recolhe o quadro inteiro (as fases,
// as etapas e a linha da incapacidade) e o devolve; a escolha fica guardada neste computador
// F299 · no celular a trilha nasce recolhida e só abre no toque (pedido do Paulo, 30.10.2026); a escolha tem chave própria
const trOculta = () => celular() ? ler("crm_trilha_oculta_cel")!=="0" : ler("crm_trilha_oculta")==="1";
function trAlternar(fechar){
  if(celular()) guardar("crm_trilha_oculta_cel", fechar ? "" : "0"); else guardar("crm_trilha_oculta", fechar ? "1" : "");
  trRepintar();
}
const setaAlca = baixo => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${baixo ? "M6 9l6 6 6-6" : "M6 15l6-6 6 6"}"/></svg>`;
function alcaTrilha(fechada){
  const seta = setaAlca(fechada);
  return `<button type="button" class="tr-alca" aria-expanded="${!fechada}" title="${fechada ? "mostrar as fases e as etapas do caso" : "recolher as fases e as etapas"}"
    aria-label="${fechada ? "mostrar as fases e as etapas do caso" : "recolher as fases e as etapas"}" onclick="trAlternar(${fechada ? 0 : 1})">${seta}${fechada ? "<span>Fases e etapas</span>" : ""}</button>`;
}
const etapasAbertas = () => ler("crm_etapas")==="1";
function etapasAlternar(abrir){ guardar("crm_etapas", abrir ? "1" : ""); if(!abrir){ trAjuda = false; trSel = {}; } trRepintar(); }
// F666 · o caso guarda só as fases (Escritório, INSS, CRPS, Judicial, Tudo) como navegação; as etapas saíram da tela
function faixaSoFases(k){
  const t = faixaTrilha(k), i = t ? t.indexOf('class="jn-l"') : -1; if(i<0) return "";
  return t.slice(0, t.indexOf("</div>", i) + 6).replace('class="tr-faixa ', 'class="tr-so-fases tr-faixa ').replace(/<button class="tr-ajuda[\s\S]*?<\/button>/, "") + "</section>";
}
function faixaTrilhaComAlca(k){
  const t = faixaTrilha(k);
  if(!t) return faixaIncapacidade(k);
  if(!celular()){ const ab = /tr-aberta/.test(t.slice(0, 200));
    return t.replace(/<\/section>\s*$/, `${faixaIncapacidade(k)}<button type="button" class="tr-alca tr-alca-et" aria-expanded="${ab}" onclick="etapasAlternar(${ab?0:1})">${setaAlca(!ab)}<span>${ab ? "recolher etapas" : "ver as etapas"}</span></button></section>`); }
  if(trOculta()) return `<div class="tr-recolhida">${alcaTrilha(true)}</div>`;
  return t.replace(/<\/section>\s*$/, `${faixaIncapacidade(k)}${alcaTrilha(false)}</section>`);
}
// repinta sem perder a rolagem da ficha e põe a etapa atual no meio da trilha
function trRepintar(){
  const rol = document.querySelector(".det-rolagem"), y = rol ? rol.scrollTop : 0;
  const tr = document.querySelector(".tr-rol"), x = tr ? tr.scrollLeft : null;
  repintarFicha();
  const rol2 = document.querySelector(".det-rolagem"); if(rol2) rol2.scrollTop = y;
  trCentrar(x);
}
function trCentrar(x){
  const tr = document.querySelector(".tr-rol"); if(!tr) return;
  if(x!=null) tr.scrollLeft = x;
  else { const a = tr.querySelector(".tr-sel") || tr.querySelector(".tr-sa") || [...tr.querySelectorAll(".tr-sf")].pop();   // F236
    if(a){ const sb = tr.style.scrollBehavior; tr.style.scrollBehavior = "auto";
      tr.scrollLeft = a.offsetLeft - tr.clientWidth/2 + a.offsetWidth/2; tr.style.scrollBehavior = sb; } }
  trSombra(tr);
}
// a borda esmaecida diz que a trilha continua para o lado
function trSombra(tr){
  const box = tr && tr.parentElement; if(!box) return;
  box.classList.toggle("tr-mais-esq", tr.scrollLeft > 4);
  box.classList.toggle("tr-mais-dir", tr.scrollLeft + tr.clientWidth < tr.scrollWidth - 4);
}
function trRolar(dir){ const tr = document.querySelector(".tr-rol"); if(tr) tr.scrollBy({left: dir*tr.clientWidth*0.7}); }
function trVerFase(casoId, f){
  trVer[casoId] = f;
  // F405 · no computador o cartão da fase também abre os andamentos dela: Escritório volta às anotações
  if(!celular() && ABA_DA_FASE[f]){ subAba = abaPedida[casoId] = ABA_DA_FASE[f]; guardar("crm_subaba", subAba); }
  trRepintar(); trCentrar();
}
const ABA_DA_FASE = {escritorio:"escritorio", inss:"inss", conselho:"crps", judicial:"cnj"};
let abaPedida = {}, abaDoCaso = {};
// F405 · a seta recolhe a coluna dos prazos e do cartão do caso; fica guardada neste computador
const esqOculta = () => ler("crm_caso_esq")==="0";
function esqAlternar(){ guardar("crm_caso_esq", esqOculta() ? "" : "0"); trRepintar(); }
// F836 · com a ficha aberta, a lista do meio vira faixa de 216px (nome e data); a escolha fica neste computador
const listaFaixa = () => ler("crm_lista_faixa")!=="0";
function listaPintar(){ const f = listaFaixa(); document.getElementById("app").classList.toggle("lista-faixa", f); document.getElementById("lista-alca").setAttribute("aria-expanded", String(!f)); }
function listaAlternar(){ guardar("crm_lista_faixa", listaFaixa() ? "0" : ""); listaPintar(); }
listaPintar();
const dirOculta = () => ler("crm_caso_dir")==="0";
function dirAlternar(){ guardar("crm_caso_dir", dirOculta() ? "" : "0"); trRepintar(); }
function trEscolher(casoId, rito, i){
  const c = casoId+":"+rito; trSel[c] = (i==null || trSel[c]===i) ? null : i; trRepintar();
  if(trSel[c]!=null) document.querySelector(`.tr-et[data-tri="${i}"]`)?.focus({preventScroll:true});
}
function trGrupo(chave){ trAbre[chave] = !trAbre[chave]; trRepintar(); }
// setas percorrem as etapas; Esc fecha o quadro da etapa
document.addEventListener("keydown", e=>{
  const b = e.target && e.target.closest && e.target.closest(".tr-l .tr-et");
  // Esc fecha só o quadro da etapa: sem o stop, o Esc da ficha a fechava junto
  if(e.key==="Escape" && document.querySelector(".tr-pnl")){ e.preventDefault(); e.stopImmediatePropagation(); document.querySelector(".tr-x-bt")?.click(); return; }
  if(!b || !["ArrowRight","ArrowLeft","ArrowUp","ArrowDown","Home","End"].includes(e.key)) return;
  // F383 (12.41) · na lista vertical a mais nova fica no alto: a seta para cima avança, a para baixo volta
  const todos = [...b.closest(".tr-l").querySelectorAll(".tr-et")].filter(x=>x.offsetParent), i = todos.indexOf(b);
  const j = e.key==="Home" ? 0 : e.key==="End" ? todos.length-1 : Math.max(0, Math.min(todos.length-1, i + (["ArrowRight","ArrowUp"].includes(e.key)?1:-1)));
  e.preventDefault(); todos[j].focus(); todos[j].scrollIntoView({block:"nearest", inline:"nearest"});
}, true);   // captura: roda antes do Esc que fecha a ficha
async function trFaseHouve(casoId, f, st){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const t = {...trilhaDe(k)}; t.fases = {...(t.fases||{}), [f]:st};
  if(await trGravar(k, t)) trRepintar();
}
async function trGravar(k, t, etapa){
  const antes = {trilha:k.trilha, etapa:k.etapa};
  histCaso(k, {trilha:t, ...(etapa!==undefined?{etapa}:{})});
  k.trilha = t; if(etapa!==undefined) k.etapa = etapa;
  try{ await patchCaso(k.id, {trilha:t, ...(etapa!==undefined?{etapa}:{})}); }
  catch(e){ Object.assign(k, antes); aviso("Não gravou. Tente de novo; se repetir, avise o administrador."); return false; }
  return true;
}
async function trRito(casoId, fase, rito){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const t = {...trilhaDe(k)}; t.ritos = {...(t.ritos||{}), [fase]:rito};
  if(await trGravar(k, t)){ trRepintar(); trCentrar(); }
}
// marca uma etapa: f cumprida (hoje), a atual (a antiga atual vira cumprida),
// n não houve, '' desmarca. A atual leva casos.etapa junto.
function trilhaComMarca(k, rito, nome, st, d){
  const t = {...trilhaDe(k)}, m = {...(t.m||{})}, chave = rito+":"+nome, hj = d || hoje();
  if(st==="a") for(const c of Object.keys(m)) if(c.startsWith(rito+":") && m[c].s==="a") m[c] = {...m[c], s:"f", d:m[c].d||hj};
  if(st) m[chave] = {...(m[chave]||{}), s:st, ...(st==="f"||st==="a" ? {d:(m[chave]||{}).d||hj} : {})};
  else delete m[chave];
  t.m = m; return t;
}
async function trMarcar(casoId, rito, i, st){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const e = lerEtapaTrilha(TRILHAS[rito].e[i]);
  const antes = {trilha:k.trilha||null, etapa:k.etapa||null};
  const t = trilhaComMarca(k, rito, e.n, st);
  const etapa = st==="a" ? (PUB_TRILHA[e.n] || k.etapa || null) : undefined;
  if(await trGravar(k, t, etapa)){
    trSel[casoId+":"+rito] = null;
    if(st==="a"){ montarSidebar(); render(); }
    trRepintar();
    avisoDesfazer(st==="a"?`Etapa atual: ${e.n}`:st==="f"?`${e.n}: cumprida`:st==="n"?`${e.n}: não houve`:`${e.n}: desmarcada`, async()=>{
      if(await trGravar(k, antes.trilha, antes.etapa)){ montarSidebar(); render(); trRepintar(); } });
  }
}
async function trDetalhe(casoId, rito, i, x){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const e = lerEtapaTrilha(TRILHAS[rito].e[i]), t = {...trilhaDe(k)}, m = {...(t.m||{})}, c = rito+":"+e.n;
  m[c] = {...(m[c]||{s:"a", d:hoje()}), x:x||undefined}; t.m = m;
  if(await trGravar(k, t)) trRepintar();
}
// a etapa que a providência declara (marcarEtapa/gravarEtapa, palavra antiga)
// acende a etapa equivalente da trilha, com a data de hoje: é a data da anotação
function trilhaSegueEtapa(k, etapa){
  const fase = faseDaTrilha(k); if(!fase || !etapa) return null;
  const rito = ritoDe(k, fase), alvo = TRILHAS[rito].e.map(lerEtapaTrilha)
    .find(e=>(PUB_TRILHA[e.n]===etapa || e.n.toLowerCase()===String(etapa).toLowerCase()) && (marcaTrilha(k,rito,e.n)||{}).s!=="f");
  return alvo ? trilhaComMarca(k, rito, alvo.n, "a") : null;
}
// F182 · "Nas outras abas": o que o caso tem nas demais divisões da ficha,
// com o dado que importa e o atalho. Só entra a linha que tem o que mostrar.
// integração, etapa 3 · a faixa do caso: no alto da Análise, das Perícias e
// dos Honorários, diz de que caso a parte está falando e leva até ele
function faixaDoCaso(ks){
  const vivos = (ks||[]).filter(k=>k.fase!=="encerrado");
  if(!vivos.length) return "";
  return `<nav class="faixa-caso" aria-label="${vivos.length>1?"Casos":"Caso"} do cliente"><span class="fc-rot">${vivos.length>1?"Casos":"Caso"}</span>
    ${vivos.map(k=>`<button type="button" class="fc-caso" onclick="irAoCaso('${k.id}')" title="abrir o caso">
      ${k.especie?`<span class="fc-esp">${esc(k.especie)}</span>`:""}<span class="fc-tit">${esc(tituloCaso(k))}</span>
      <span class="fc-fase">${esc(NOME_FASE[k.fase]||k.fase||"")}${k.etapa?` · ${esc(k.etapa)}${etapaEstaVelha(k)?" (desatualizada)":""}`:""}</span></button>`).join("")}</nav>`;
}
function irAoCaso(id){ casoSel=id; abaAtiva=2; repintarFicha(); }
// F236 · a análise do caso: a que se ligou a ele ao gerar (detalhes.caso_id), a do Desfecho, a da etapa ou a do pré-caso
function analiseDoCaso(k){
  const pc = (k && k.precaso) || {}, as = analisesDe(k && k.cliente_id);
  const aid = (pc.desfecho||{}).analise_id || ((pc.etapas||{}).analise||{}).analise_id;
  return as.find(a=>(a.detalhes||{}).caso_id===k.id) || (aid && as.find(a=>a.id===aid)) || (pc.id && as.find(a=>(a.detalhes||{}).precaso_id===pc.id)) || null;
}
const rotDaOpcao = op => ((BENEF_ORDEM.flatMap(f=>BENEF[f]||[]).find(x=>x[0]===op))||[,op])[1];
// os requisitos que a análise gravou (detalhes.modulos.requisitos), com o nome de cada um no catálogo e o estado
function reqGravadosHtml(d){
  const rs = ((d||{}).modulos||{}).requisitos||[]; if(!rs.length) return "";
  const cat = REQ_BENEF[d.beneficio]||[];
  return `<ul class="da-req">${rs.map(r=>{ const def = cat.find(x=>x.id===r.id), [rotE, cls] = REQ_EST[r.est] || [r.est||"", "info"];
    return `<li><i class="pa-bola ${cls}" aria-hidden="true"></i><span><b>${esc(def ? def.rot.replace(/\s*\([^)]*\)/g, "") : r.id)}</b> ${esc(rotE)}${r.txt ? `: ${esc(semCodigo(r.txt))}` : ""}</span></li>`; }).join("")}</ul>`;
}
const rotFora = f => { const [p, v=""] = String(f).split(/:(.*)/); return p==="cnis.ind" ? `indicador ${v} do CNIS` : p==="falta" ? `falta de ${v.toUpperCase()}`
  : p==="rais.lic" ? (v==="nenhuma" ? "licença sem remuneração na RAIS (nenhuma)" : `licença da RAIS ${v}`) : p==="cnpj" ? `CNPJ ${v}` : (v || p); };
// F236 · o caso que nasceu de um pré-caso mostra o que o atendimento decidiu: o Desfecho (benefício, via, data do direito e a
// linha de cada benefício), a análise registrada com os requisitos, os itens levados do Primeiro atendimento e a volta à análise
function quadroDoAtendimento(k, recolher){
  const pc = k && k.precaso; if(!pc || k.pre_caso) return "";
  const df = pc.desfecho||{}, a = analiseDoCaso(k);
  if(!df.tipo && !a) return "";
  const quem = id => ((D.colPorId.get(id)||{}).nome||"").split(" ")[0];
  const d = (a && a.detalhes)||{}, m = a && cenMelhor(a), ad = k.ad||{};
  const dataDir = df.data_direito || d.data_direito || (m && m.data) || (d.modulos||{}).quando || null;
  const via = (df.via || pc.via)==="jud" ? "via judicial" : (df.via || pc.via)==="adm" ? "via administrativa" : "";
  const escolhidos = Object.entries(ad.beneficios || (d.modulos||{}).beneficios || {}).flatMap(([f, os])=>(os||[]).map(o=>(benefOpcao(f, o)||[,o])[1]));
  const lev = d.levados||[], fora = ad.fora||[];
  const ets = [["identificacao","Identificação"],["pa","Primeiro atendimento"],["analise","Análise"],["documentos","Documentos"]]
    .filter(([x])=>(pc.etapas||{})[x]).map(([x, r])=>{ const e = pc.etapas[x]; return `${r} ${fmtBarra(String(e.em||"").slice(0,10)).slice(0,5)}${quem(e.quem) ? ` (${esc(quem(e.quem))})` : ""}`; });
  const corpo = `
    <p class="meio-sub">${df.tipo==="caso" && df.em ? `virou caso em ${fmtBarra(String(df.em).slice(0,10))}${quem(df.quem) ? ` por ${esc(quem(df.quem))}` : ""}` : "nasceu de um pré-caso"}${pc.lembrete_id ? " · veio de um card de Aposentadorias futuras" : ""}</p>
    <p><b>Desfecho:</b> ${esc([df.beneficio || k.beneficio || "", via, rotNatureza(k.natureza || pc.natureza)].filter(Boolean).join(" · "))}${dataDir ? ` · direito ${dataDir <= hoje() ? "desde" : "em"} <b>${fmtBarra(dataDir)}</b>` : ""}</p>
    ${(df.linhas||[]).length ? `<ul class="desf-linhas">${df.linhas.map(l=>`<li class="desf-${l.acao||"falta"}"><b>${esc(l.rot)}:</b> ${esc(l.txt)}</li>`).join("")}</ul>` : ""}
    ${(()=>{ // F236 · o custo da demora: direito antes do pedido, e a aposentadoria paga desde o pedido (Lei 8.213/91, arts. 49 e 54)
      if(!dataDir || !k.der || dataDir >= k.der || !(ESP_APOS.test(k.especie||"") || /^apos/i.test(k.beneficio||""))) return "";
      const dias = diasEntreIso(dataDir, k.der), v = (m && +m.valor) || smEm(k.der) || 0;
      return `<p class="meio-sub"><b>Custo da demora:</b> direito desde ${fmtBarra(dataDir)}, pedido em ${fmtBarra(k.der)}: ${dias} dias sem benefício${v ? `, cerca de ${moedaBR(Math.round(v/30*dias))}` : ""} (a aposentadoria paga desde o pedido, salvo o empregado que pede em até 90 dias do desligamento: Lei 8.213/91, arts. 49 e 54).</p>`; })()}
    ${escolhidos.length ? `<p><b>Benefício escolhido:</b> ${esc(escolhidos.join("; "))}</p>` : ""}
    ${pc.honorarios || pc.hon ? `<p><b>Honorários combinados:</b> ${esc(pc.honorarios || resumoHon(pc.hon))}</p>` : ""}
    ${a ? `<p><b>Análise de Direito de ${fmtBarra(a.data_analise)}</b>${quem(a.autor_id) ? ` (${esc(quem(a.autor_id))})` : ""}${m && m.regra ? `: ${esc(m.regra)}${m.data ? ` em ${fmtBarra(m.data)}` : ""}${m.valor ? `, ${moedaBR(m.valor)}` : ""}` : ""}</p>${reqGravadosHtml(d)}`
      : `<p class="meio-sub">Nenhuma análise registrada no atendimento.</p>`}
    ${lev.length ? `<details><summary>Levados do Primeiro atendimento (${lev.length})</summary><ul>${lev.map(x=>`<li>${esc(x.txt)}${x.fonte ? ` <small>· ${esc(x.fonte)}</small>` : ""}</li>`).join("")}</ul></details>` : ""}
    ${fora.length ? `<p class="meio-sub">Deixados de fora no Primeiro atendimento: ${esc(fora.map(rotFora).join("; "))}.</p>` : ""}
    ${ets.length ? `<p class="meio-sub">Passos: ${ets.join(" · ")}${pc.cidade ? ` · cidade: ${esc(pc.cidade)}` : ""}</p>` : ""}
    ${a ? `<p><button type="button" class="btn-mini" onclick="abrirAnaliseDoCaso('${k.cliente_id}','${a.id}')" title="Abrir a análise"><span aria-hidden="true">Análise</span><span class="sr-only">Abrir a análise</span></button></p>` : ""}`;
  // F236 · no clássico (o visual padrão) o quadro vem recolhido, com o desfecho à vista: ele fica acima do campo de escrever
  return recolher ? `<details class="do-atend da-rec"><summary><b>Do atendimento</b> · ${esc([df.beneficio || k.beneficio || "", via, rotNatureza(k.natureza || pc.natureza)].filter(Boolean).join(" · "))}${dataDir ? ` · direito ${dataDir <= hoje() ? "desde" : "em"} ${fmtBarra(dataDir)}` : ""}</summary>${corpo}</details>`
    : `<section class="do-atend" aria-labelledby="da-t-${k.id}"><h3 id="da-t-${k.id}">Do atendimento</h3>${corpo}</section>`;
}
function abrirAnaliseDoCaso(cliId, aid){
  _adSel.set(cliId, aid); adVisivel.add(cliId); _atendAberto.delete(cliId);
  abaAtiva = 0; irSubCad("direito");
}
function irOutraAba(qual){
  if(qual==="pericias") abaAtiva=3;
  else if(qual==="honorarios") abaAtiva=4;
  else { abaAtiva=0; subCad=qual; guardar("crm_subcad", qual); }
  repintarFicha();
}
function painelOutrasAbas(k){
  const linhas = linhasOutrasAbas(k);
  if(!linhas.length) return "";
  return `<section class="outras-abas" aria-label="Nas outras abas"><h3>Nas outras abas</h3>
    ${linhas.map(([q,aba,txt,cor])=>`<button class="oa-linha" onclick="irOutraAba('${q}')">
      <span class="oa-ponto" style="background:${cor}"></span>
      <span class="oa-txt" title="${esc(txt)}"><small>${aba}</small><span class="fp2-sr">${esc(txt)}</span><span aria-hidden="true">${esc(String(txt).split(" · ")[0].split(": ")[0])}</span></span>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>`).join("")}
  </section>`;
}
// F320 · o aviso de cada aba vira um ponto ao lado do nome dela no menu da ficha (plano de interface limpa, 31.10.2026):
// o vermelho vence o âmbar, e o azul (a data do direito) só entra no title
// F1413 · a Identificação não leva aviso no menu (Paulo, 23.12.2026)
const ABA_DA_LINHA = {pericias:"per", honorarios:"hon"};
function pontoAba(k, qual){
  if(!k || !temaV10()) return "";
  let ls; try{ ls = linhasOutrasAbas(k).filter(l=>ABA_DA_LINHA[l[0]]===qual); }catch(e){ return ""; }
  const alerta = ls.filter(l=>l[3]!=="var(--azul)" && l[3]!=="var(--prox)" && l[3]!=="var(--cinza)");
  const vm = alerta.find(l=>l[3]==="var(--venc)"), x = vm || alerta[0];
  if(!x) return "";
  const curto = String(x[2]).split(" · ")[0].split(": ")[0].replace(/ às peças$/, "");
  return ` <span class="mt-ponto" style="--pc:${x[3]}" title="${esc(ls.map(l=>`${l[1]}: ${l[2]}`).join("\n"))}"><i aria-hidden="true"></i>${esc(curto)}</span>`;
}
function linhasOutrasAbas(k){
  const c = D.cliPorId.get(k.cliente_id); if(!c) return [];
  const hj = hoje(), ks = D.casosDoCliente.get(c.id)||[k], linhas = [];
  // F236 · o cadastro que falta às peças (a mesma régua da Identificação), o que deixa de existir sem CPF e nascimento, a senha
  // do Meu INSS no caso que corre lá e o estado civil que a certidão de óbito da pensão desmente
  let linhaCad = null;
  { const lac = faltaParaDocs(c), semId = [!c.cpf && "CPF", !c.dn && "nascimento"].filter(Boolean), f = sexoDe(c)==="F";
    const semSenha = ["inss","conselho"].includes(k.fase) && !((((D._ficha||{}).cliId===c.id) && (D._ficha||{}).creds)||[]).some(x=>x.tipo==="meu_inss");
    const viuva = /^B(21|93)$/.test(k.especie||"") && k.obito_em && /^casad/i.test(valCli(c, "estado_civil"));
    const partes = [lac.length ? `${plu(lac.length, "dado falta", "dados faltam")} às peças: ${lac.slice(0, 4).join(", ")}${lac.length > 4 ? "…" : ""}` : "",
      semId.length ? `sem ${semId.join(" e ")}, não há portal do cliente${!c.cpf ? " nem dossiê" : ""}` : "",
      semSenha ? "sem a senha do Meu INSS" : "",
      viuva ? `o cadastro diz ${f ? "casada" : "casado"}, mas pelo óbito de ${fmtBarra(k.obito_em)} é ${f ? "viúva" : "viúvo"}: corrija antes da procuração e das declarações` : "",
      lac.length && qualifDaInicial(c) ? "a petição inicial traz os dados: use na Identificação" : "",
      // F236 · sem o CNIS no CRM, qualidade, carência e tempo ficam "a informar"
      /^(inss|conselho|judicial|peticao_inicial)$/.test(faseEfetiva(k)||k.fase) && !(faseDaEtapa(k)==="judicial" && grauEtapa("judicial", k.etapa||"") >= 4)
        && !cnisDe(c) && !docsDoDossie(c.id).some(a=>/^CNIS · /.test(a.nome||"")) ? "o CNIS não está no CRM" : ""].filter(Boolean);   // depois da sentença, não pesa
    if(partes.length) linhaCad = ["identificacao","Cadastro", partes.join(" · "), "var(--venc)"]; }
  const ev = (D.eventos||[]).filter(e=>ks.some(x=>x.id===e.caso_id) && e.status!=="cancelada" && dataSP(e.data_hora)>=hj)
    .sort((a,b)=>a.data_hora<b.data_hora?-1:1)[0];
  // F236 · a que passou sem confirmação vem antes; o texto diz o tipo (julgamento não é perícia) e o caso, se for outro
  const evc = (D.eventos||[]).filter(e=>ks.some(x=>x.id===e.caso_id && x.fase!=="encerrado") && e.status==="agendada" && dataSP(e.data_hora)<hj)
    .sort((a,b)=>a.data_hora<b.data_hora?1:-1)[0];
  const deOutroCaso = e => e.caso_id!==k.id ? ` · ${tituloCaso(D.casoPorId.get(e.caso_id)||{})}` : "";   // F236 · (deOutro é dos honorários)
  if(evc) linhas.push(["pericias","Perícias",`${tipoEv(evc.tipo)} de ${fmtBarra(dataSP(evc.data_hora)).slice(0,5)} · aconteceu? confirme${deOutroCaso(evc)}`,"var(--venc)"]);
  if(ev) linhas.push(["pericias","Perícias",`${tipoEv(ev.tipo)} ${fmtBarra(dataSP(ev.data_hora)).slice(0,5)} às ${horaSP(ev.data_hora)}${ev.local?` · ${ev.local}`:""}${deOutroCaso(ev)}`,"var(--p-laranja-32)"]);
  // F236 · a análise do caso (a que se ligou a ele no gerar) vale mais que a última do cliente, e a data do direito aparece
  const an = analiseDoCaso(k) || analisesDe(c.id).slice().sort((a,b)=>(a.data_analise||"")<(b.data_analise||"")?1:-1)[0];
  if(an){
    const m = cenMelhor(an), dd = (an.detalhes||{}).data_direito || (m&&m.data) || ((an.detalhes||{}).modulos||{}).quando;
    linhas.push(["direito","Análise de Direito", dd ? (dd<=hj?`direito desde ${fmtBarra(dd)}`:`atinge o direito em ${fmtBarra(dd)}`)
      : `análise de ${fmtBarra(an.data_analise)}`, "var(--azul)"]);
  }
  // F236 · documento (📄) e tarefa são coisas diferentes: cada um na sua linha, com a data mais próxima; o clique leva às
  // Pendências do caso, no alto de Documentos, onde o item está à vista
  const tsK = (D.tarefas||[]).filter(t=>t.caso_id===k.id && !t.concluida), ehDoc = t => /^📄/.test(t.titulo||"");
  const docs = tsK.some(ehDoc) ? tsK.filter(ehDoc).map(t=>({nome:t.titulo.replace(/^📄\s*/, ""), ate:t.prazo||null})) : docsPendentes(c.id);
  const outrasK = tsK.filter(t=>!ehDoc(t)).map(t=>({nome:t.titulo, ate:t.prazo||null}));
  const ate = xs => (d=>d ? ` · até ${fmtBarra(d).slice(0,5)}` : "")(xs.map(x=>x.ate).filter(Boolean).sort()[0]);
  // F236 · o pedido com data mostra a data (a mais próxima); a cor diz o estado: vencido ou sem data em vermelho
  const ateDoc = docs.map(d=>d.ate).filter(Boolean).sort()[0];
  if(docs.length) linhas.push(["documentos","Documentos",
    `${docs.length} ${docs.length===1?"pendente":"pendentes"}${ate(docs)} · ${docs.slice(0,2).map(d=>d.nome).join(", ")}`, !ateDoc || ateDoc<hj ? "var(--venc)" : "var(--p-laranja-32)"]);
  if(outrasK.length) linhas.push(["documentos","Tarefas do caso",
    `${outrasK.length} ${outrasK.length===1?"aberta":"abertas"}${ate(outrasK)} · ${outrasK.slice(0,2).map(d=>d.nome).join(", ")}`, "var(--prox)"]);
  // F236 · os honorários DESTE caso, pelo estado: o vencido em vermelho (o mais antigo e a próxima), o a vencer em âmbar;
  // o de outro caso só entra vencido, dizendo de qual; a parcela sem caso pede o vínculo; a concessão propõe o contrato
  const abCli = (D.pagamentos||[]).filter(p=>p.status==="aberto" && !valorSuspeito(p) && (p.cliente_id===c.id || ks.some(x=>x.id===p.caso_id)));
  const somaV = l => l.reduce((t,p)=>t+(+p.valor||0), 0), valTxt = p => pgSemValor(p) ? "a calcular" : moedaBR(p.valor);
  const meus = abCli.filter(p=>casoDoPgto(p)===k.id);
  const vencP = meus.filter(p=>p.vencimento && p.vencimento<hj && !pgSemValor(p) && natPgto(p)!=="exito").sort((a,b)=>a.vencimento<b.vencimento?-1:1);
  const futP = meus.filter(p=>p.vencimento && p.vencimento>=hj).sort((a,b)=>a.vencimento<b.vencimento?-1:1);
  if(vencP.length) linhas.push(["honorarios","Honorários", `${moedaBR(somaV(vencP))} vencido${vencP.length>1?"s":""} há ${-diasAte(vencP[0].vencimento)} d · ${origemPgto(vencP[0])}${futP[0]?` · próxima ${valTxt(futP[0])} em ${dCurta(futP[0].vencimento)}`:""}`, "var(--venc)"]);
  else if(futP.length) linhas.push(["honorarios","Honorários", `próximo vencimento ${dCurta(futP[0].vencimento)} · ${valTxt(futP[0])}`, "var(--p-laranja-32)"]);
  else if(meus.length) linhas.push(["honorarios","Honorários", `${meus.length} a receber sem data · ${meus.some(pgSemValor)?"a calcular":moedaBR(somaV(meus))}`, "var(--cinza)"]);
  const deOutro = abCli.filter(p=>{ const o = casoDoPgto(p); return o && o!==k.id && p.vencimento && p.vencimento<hj && !pgSemValor(p); });
  if(deOutro.length){ const ko = D.casoPorId.get(casoDoPgto(deOutro[0]));
    linhas.push(["honorarios","Honorários de outro caso", `${moedaBR(somaV(deOutro))} vencido · ${ko?`${tituloCaso(ko)}${ko.fase==="encerrado"?" (encerrado)":""}`:""}`, "var(--venc)"]); }
  const soltos = abCli.filter(p=>!casoDoPgto(p));
  if(soltos.length) linhas.push(["honorarios","Honorários sem caso", `${soltos.length} parcela${soltos.length>1?"s":""} sem caso: diga de qual benefício é`, "var(--p-laranja-32)"]);
  const pr = propostaHonorarios(c, k), lanc = pr ? pr.itens.filter(x=>!x.condic) : [];
  // F236 · a data com o ano quando não é deste ano, e a sentença que ainda está em recurso é previsão, e não lançamento
  const sobRec = !!(pr && pr.motivo.em && /senten/.test(pr.motivo.rot||"") && (k.etapa==="em recurso"
    || fatosDaEtapa(k, andsDoCaso(k)).some(f=>f.fase==="judicial" && f.etapa==="em recurso" && f.data>pr.motivo.em)));
  if(lanc.length) linhas.push(["honorarios","Honorários a lançar", `${lanc.length} pelo contrato${(t=>t?` · ${lanc.some(x=>x.valor && /^≈/.test(x.nota||""))?"≈ ":""}${moedaBR(t)}`:"")(somaV(lanc))} · ${pr.motivo.rot}${pr.motivo.em?` em ${dCurta(pr.motivo.em)}`:""}${sobRec?" · previsão: a sentença está em recurso":""}`, "var(--p-laranja-32)"]);
  if(linhaCad) linhas.push(linhaCad);   // F236 · por último: o que é do caso vem antes do cadastro
  return linhas;
}
function lcNovoNb(casoId){
  caixa(`<h3 style="margin:0 0 6px">＋ NB</h3>
    <div class="form-linha"><input id="lc-nb-inp" placeholder="216.197.676-6" style="flex:1"
      onkeydown="if(event.key==='Enter')lcGuardarNb('${casoId}')">
      <button class="btn-mini forte" onclick="lcGuardarNb('${casoId}')">guardar</button></div>`);
  document.getElementById("lc-nb-inp").focus();
}
async function lcGuardarNb(casoId){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const v = (document.getElementById("lc-nb-inp").value||"").trim(); if(!v) return;
  if(nbsDoCaso(k).some(n=>soDig(n)===soDig(v))) return aviso("Este NB já está no caso");
  const corpo = k.nb ? {nbs:[...(Array.isArray(k.nbs)?k.nbs:[]), v]} : {nb:v};
  if(await casoGravar(k, corpo, "NB guardado")) fecharCaixa();
}
function lcNovoNup(casoId){
  caixa(`<h3 style="margin:0 0 6px">＋ Recurso (e-Sisrec)</h3>
    <div class="form-linha"><input id="lc-nup-inp" placeholder="44236.386953/2023-61" style="flex:1"
      onkeydown="if(event.key==='Enter')lcGuardarNup('${casoId}')">
      <button class="btn-mini forte" onclick="lcGuardarNup('${casoId}')">guardar</button></div>`);
  document.getElementById("lc-nup-inp").focus();
}
function lcGuardarNup(casoId){
  const v = (document.getElementById("lc-nup-inp").value||"").trim();
  fecharCaixa(); return salvarCrpsNup(casoId, null, v);
}
function lcNovoProc(casoId){
  caixa(`<h3 style="margin:0 0 6px">＋ Processo judicial</h3>
    <div class="form-linha"><input id="lc-proc-inp" placeholder="número CNJ, 20 dígitos" style="flex:1"
      onkeydown="if(event.key==='Enter')lcGuardarProc('${casoId}')">
      <button class="btn-mini forte" onclick="lcGuardarProc('${casoId}')">guardar</button></div>`);
  document.getElementById("lc-proc-inp").focus();
}
function lcGuardarProc(casoId){
  const v = (document.getElementById("lc-proc-inp").value||"").trim();
  fecharCaixa(); return acrescentarProcesso(casoId, v);
}
function lcEditarFixo(casoId){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const fx = k.fixo || {};
  caixa(`<h3 style="margin:0 0 6px">Comentário fixo do caso</h3>
    <p class="meio-sub" style="margin:0 0 8px">Fica em destaque acima dos prazos enquanto estiver preenchido. Apague o texto para tirar.</p>
    <textarea id="lc-fx-texto" rows="3" style="width:100%;box-sizing:border-box">${esc(fx.texto||"")}</textarea>
    <div class="form-linha" style="margin-top:8px;align-items:center">
      <label class="meio-sub" title="na data escolhida o comentário entra nos prazos e providências, como lembrete">lembrar em
        <input type="date" id="lc-fx-data" value="${esc(fx.lembrar_em||"")}"></label>
      <button class="btn-rap" onclick="fecharCaixa()">cancelar</button>
      <button class="btn-mini forte" style="margin-left:auto" onclick="lcGuardarFixo('${k.id}')">guardar</button>
    </div>`);
  document.getElementById("lc-fx-texto").focus();
}
async function lcGuardarFixo(casoId){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const texto = (document.getElementById("lc-fx-texto").value||"").trim();
  const lembrar_em = document.getElementById("lc-fx-data").value || null;
  const fixo = texto ? {texto, lembrar_em, por:eu.id, em:new Date().toISOString()} : null;
  if(await casoGravar(k, {fixo}, fixo ? "Comentário fixado no caso" : "Comentário fixo retirado")) fecharCaixa();
}
// o comentário fixo em destaque, acima dos prazos — só existe preenchido
function faixaFixo(k){
  const fx = k.fixo; if(!fx || !fx.texto) return "";
  const quem = fx.por && D.colPorId.get(fx.por);
  return `<div class="fixo-caso" onclick="lcEditarFixo('${k.id}')" title="comentário fixo do caso — clique para editar">
    <span class="fixo-ico">${ICO_PIN}</span><span class="fixo-txt">${esc(fx.texto)}</span>
    <small class="fixo-de">${quem?esc(quem.nome.split(" ")[0]):""}${fx.em?` · ${fmt(dataSP(fx.em))}`:""}${fx.lembrar_em?` · lembrar ${fmtBarra(fx.lembrar_em)}`:""}</small>
  </div>`;
}
function blocoFatos(k){
  const incap = ehIncapacidade(k) || /^B(31|32|91|92|94|36)$/.test(k.especie||"") || k.dcb || k.dii;
  const rec = recorrerAte(k), dRec = rec ? diasAte(rec) : null;
  const prots = (k.protocolos||[]);
  const st = subtarefasDe(k.id), feitas = st.filter(t=>t.concluida).length;
  const procs = processosDoCaso(k);
  // F58 · o cartão na ordem do Paulo: espécie → o essencial DA FASE → a
  // janela de datas → "mais informações" (o resto, dobrado) → responsável →
  // e as ações (fundir / não é caso / encerrar) POR ÚLTIMO. Poucas
  // informações à vista; nada sumiu — o que saiu da frente mora no ➕.
  const linhaProt = `<div class="fx"><dt title="protocolo do requerimento no INSS">Protocolo</dt>
        <dd>${prots.length?prots.map(p=>`<span class="fx-prot" title="copiar" onclick="copiar('${p}','Protocolo copiado')">${esc(p)}</span>`).join(" "):`<span class="fx-vazio">—</span>`}
        <button class="lapis" title="acrescentar protocolo" onclick="novoProtocolo('${k.id}')">✎</button></dd></div>`;
  const linhaRec = rec?`<div class="fx fx-prazo ${dRec<0?"passou":dRec<=10?"perto":""}">
        <dt title="30 dias contados da decisão">Recorrer até</dt>
        <dd>${fmt(rec)} <small>${dRec<0?`venceu há ${-dRec} d`:dRec===0?"é hoje":`faltam ${dRec} d`}</small></dd></div>`:"";
  const fase = faseEfetiva(k);   // F236 · no 🗓 Tarefas com Prazo o cartão continua o da fase do caso
  // F69 · o ➕ virou botão (o details saiu): aberto sobrevive à repintura
  // pela mesma mecânica maisAberto/maisDobra do F58
  const botaoMais = k2 => `<button class="fx-mais-bt"
    title="etapas anteriores, números e datas que não precisam ficar à vista"
    onclick="maisDobra('${k2.id}',${maisAberto.has(k2.id)?"false":"true"});repintarFicha()">${
    maisAberto.has(k2.id)?"➖ menos informações":"➕ mais informações"}</button>`;
  // o essencial de cada fase (o resto vai para o ➕ mais informações)
  let miolo="", noMais=[];
  if(fase==="judicial"){
    miolo = `<dl class="fx-grade">
      ${campoFato(k,"ajuizado_em")}
      ${campoFato(k,"orgao_judicial")}
    </dl>
    ${procs.length?`<div class="fx-procs">${procs.map(p=>`<span class="fx-prot" title="abrir a sub-aba Andamentos do CNJ"
        onclick="irSubAba('cnj')">${esc(fmtProc(p.numero))}</span>${p.principal?`<span class="chip ben">principal</span>`:""}${
        p.papel!=="acao"?`<span class="chip neutro">${esc(PAPEIS_PROCESSO[p.papel].curto)}</span>`:""}`).join(" ")}</div>`
      :`<dl class="fx-grade">${campoFato(k,"processo")}</dl>`}`;
    noMais = ["nb","dib","der","decisao_em","classe_judicial", ...(procs.length?["processo"]:[])];
  } else if(fase==="conselho"){
    const temRO=!!k.ro_protocolado_em, temED=!!k.ed_protocolado_em;
    miolo = `${linhaAcomp(k)}
    <dl class="fx-grade">
      ${campoFato(k,"ro_protocolado_em")}${reanalisePreclusa(k) ? `<p class="fx-nota meio-sub">O recurso veio dentro dos 10 dias sem a reanálise: a reanálise ficou preclusa (Portaria Conjunta 13/2026, art. 9º, § 1º, com a redação da Portaria Conjunta 54/2026).</p>` : ""}
      ${(temRO||temED)?campoFato(k,"ed_protocolado_em"):""}
      ${(temED||k.re_protocolado_em)?campoFato(k,"re_protocolado_em"):""}
    </dl>`;
    noMais = ["nb","der","dib","decisao_em",
      ...(k.ajuizado_em?["ajuizado_em"]:[]),
      ...(k.classe_judicial?["classe_judicial"]:[]), ...(k.orgao_judicial?["orgao_judicial"]:[])];
  } else {
    // INSS, Escritório, Pagamento e afins: a vida administrativa.
    // F69/F70 · o protocolo mora DENTRO do mais; o ➕ fica LOGO ABAIXO da
    // DER (a vaga ao lado da DER ficou reservada para o dado relevante do
    // INSS que o Paulo ainda vai escolher)
    miolo = `${fase==="inss"?linhaAcomp(k):""}${linhaMarcadores(k)}
    <dl class="fx-grade">${campoFato(k,"der")}</dl>
    <div class="fx-mais-linha">${botaoMais(k)}</div>`;
    noMais = ["nb","dib","decisao_em",
      ...(k.ajuizado_em?["ajuizado_em"]:[]),
      ...(k.classe_judicial?["classe_judicial"]:[]), ...(k.orgao_judicial?["orgao_judicial"]:[])];
  }
  // F69 · o corpo do "mais informações" (era o <details>): mesmo conteúdo,
  // agora renderizado onde a fase pede — INSS logo após a DER, judicial e
  // conselho depois do quadro de datas
  const blocoMais = () => `<div class="fx-mais-corpo">
      ${trilhaProcessual(k)}
      ${(()=>{
        if(k.fase!=="conselho" && k.fase!=="judicial") return "";
        const pos=TRILHA.indexOf(k.fase);
        const cands=(D.casosDoCliente.get(k.cliente_id)||[]).filter(x=>x.id!==k.id &&
          (x.fase==="encerrado" || (TRILHA.indexOf(x.fase)>=0 && TRILHA.indexOf(x.fase)<pos)));
        if(cands.length!==1) return "";
        const o=cands[0];
        return `<div class="fx-rec"><span class="fx-rot">⇄</span>
          <span class="meio-sub">Este ${k.fase==="conselho"?"recurso":"processo judicial"} parece a
            continuação de <b>${esc(tituloCaso(o))}</b>
            (${esc(listaDe(o)!=="—"?listaDe(o):(NOME_FASE[o.fase]||""))}${o.fase==="encerrado"?" · ✔ encerrado":""}) —
            o mesmo pedido, em fases diferentes.</span>
          <button class="btn-mini" onclick="fundirCasos('${o.id}','${k.id}')" title="⇄ fundir os dois neste"><span aria-hidden="true">⇄ Fundir</span><span class="sr-only">⇄ fundir os dois neste</span></button>
        </div>`;})()}
      ${(fase==="judicial"||fase==="conselho")?linhaMarcadores(k):""}
      <dl class="fx-grade">
        ${noMais.map(cp=>campoFato(k,cp)).join("")}
        ${linhaProt}
      </dl>
      ${/* É AQUI que as abas nascem. 🖥 Recurso e ⚖️ CNJ só aparecem quando o
           caso tem o número — e o número se digita neste ponto, na aba
           Andamentos do Escritório, que existe sempre. */""}
      ${linhaNumerosDasAbas(k)}
      ${k.fase==="aposentadoria_futura"?`<div class="fx-rec">
        <span class="fx-rot">🔔</span>
        <button class="btn-mini" onclick="casoViraLembrete('${k.id}')" title="transformar em lembrete do cliente"><span aria-hidden="true">Lembrete</span><span class="sr-only">transformar em lembrete do cliente</span></button>
        <span class="meio-sub">este caso é um "avisar de tempos em tempos"? O lugar disso agora é a
          aba 🙏 Aposentadorias futuras — o botão cria o card e encerra o caso.</span>
      </div>`:""}
    </div>`;
  return `<section class="fatos fatos-processo">
    <div class="fatos-topo">
      <h3>${esc(tituloCaso(k))}</h3>
      ${/* F1229 · o Encerrar no alto do caso, ao lado do título (pedido do Paulo, 13.12) */""}${k.fase!=="encerrado" && !ehPreCaso(k) && k.fase!=="pagamento"
        ? `<button class="btn-mini" onclick="janelaEncerrar('${k.id}')" title="encerrar: resultado, motivo e honorários">Encerrar<span class="sr-only"> o caso</span></button>${botaoCartoes(k)}${botaoEspecial(k)}` : ""}
      ${/* F69 · a espécie mora NA FRENTE do nome (só o B+número), com o ✎
           abrindo a lista das espécies cabíveis — o quadro ESPÉCIE saiu */""}
      <span class="esp-cod" id="fx-especie-${k.id}">${k.especie
        ?esc(String(k.especie).toUpperCase())
        :`<span class="fx-vazio">espécie?</span>`}<button class="lapis"
        title="alterar a espécie — a lista mostra as espécies cabíveis"
        onclick="editarFato('${k.id}','especie')">✎</button></span>
      ${k.natureza?`<span class="chip nat-chip" title="natureza do pedido">${esc(rotNatureza(k.natureza))}</span>`:""}
      ${chipRevisao(k, D.cliPorId.get(k.cliente_id))}
      <span class="chip ben" title="a lista deste caso${noModelo("", " (a mesma do To Do)")}">${
        esc(listaDe(k)!=="—"?listaDe(k):(NOME_FASE[k.fase]||""))}</span>
      ${(j=>!j?"":`${j.ms?`<span class="chip per" title="classe: ${esc(j.classe||"")}">Mandado de Segurança</span>`:""}${
        j.rito?`<span class="chip neutro" title="classe: ${esc(j.classe||"")} — a localização atual">${j.rito==="JEF"?"🏛 JEF":"📜 Rito comum"}</span>`:""}${
        j.orgao?`<span class="chip neutro" title="órgão julgador: ${esc(tituloOrgao(j.orgao)||j.orgao)}">${esc((tituloOrgao(j.orgao)||j.orgao).split(" - ")[0])}</span>`:""}`)(dadosJudiciais(k))}
      ${botoesPjeDoCaso(k, "chip neutro", ' style="text-decoration:none"')}
      ${!k.beneficio?`<input id="ben-${k.id}" list="lista-beneficios" placeholder="qual é o benefício?"
        style="padding:4px 8px;border:1px solid var(--borda);border-radius:6px;font-size:13px">
        <button class="btn-mini" onclick="salvarBeneficio('${k.id}')">definir</button>`:""}
      ${chipExig(k)}
      ${k.parceria?`<span class="chip ben">${esc(k.parceria)}</span>`:""}
      ${k.exigencia_prazo?`<button class="btn-mini" onclick="copiarMsgExigencia('${k.id}')" title="msg ao cliente"><span aria-hidden="true">Mensagem</span><span class="sr-only">msg ao cliente</span></button>
        <button class="btn-mini" onclick="cumprirExigencia('${k.id}')">✔ cumprida</button>
        <button class="btn-mini" onclick="editarExigencia('${k.id}')" title="Editar ou excluir a exigência">Editar</button>`:""}
    </div>
    ${linhaNatureza(k)}
    ${temaV10()?"":linhaEtapaClassica(k)}
    ${miolo}
    ${linhaRec?`<dl class="fx-grade">${linhaRec}</dl>`:""}
    ${(fase!=="judicial"&&fase!=="conselho"&&maisAberto.has(k.id))?blocoMais():""}
    ${incap?`<div class="fx-incap">
      <div class="fx-incap-rot">Benefício por incapacidade</div>
      <dl class="fx-grade">
        ${campoFato(k,"dii")}
        ${ehAcidentario(k)?campoFato(k,"dat"):""}
        ${!k.dcb && camposEssenciais(k).includes("?dcb") ? "" : campoFato(k,"dcb")}${/* F236 · negado: só se alguém a preencher */""}
        ${k.dcb?campoFato(k,"dcb_prorrogar_em"):""}
      </dl>
      ${k.dcb?`<div class="fx-prorrog">
        <label class="cfg-ck"><input type="checkbox" ${k.dcb_prorrogacao_pedida?"checked":""}
          onchange="salvarProrrog('${k.id}',this.checked)"> prorrogação já pedida</label>
        ${chipDcb(k)||`<span class="chip prazo ok">✔ alarme desligado</span>`}
      </div>`:""}
    </div>`:""}
    ${temaV10()?"":quadroDatas(k)}
    ${(fase==="judicial"||fase==="conselho")
      ?`<div class="fx-mais-linha">${botaoMais(k)}</div>${maisAberto.has(k.id)?blocoMais():""}`:""}
    ${/* F69 · a linha do Responsável SAIU do cartão (pedido do Paulo: a
         atribuição de caso gerava confusão) — fica só o checklist */""}
    <div class="fatos-pe">
      <button class="fx-docs" onclick="var d=document.getElementById('docs-${k.id}');d.classList.toggle('aberto')">
        📎 Documentos solicitados <b>${feitas} / ${st.length}</b></button>
    </div>
    <div class="fx-docs-lista" id="docs-${k.id}">${checklistCaso(k)}</div>
    ${/* F58 · as ações moram POR ÚLTIMO (pedido do Paulo): decidir o destino
         do caso é a última coisa da leitura, não a primeira */""}
    <div class="fatos-topo" style="border-top:1px dashed var(--borda);padding-top:8px;margin-top:8px">
      <span style="margin-left:auto;display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap">${acoesDoCaso(k)}</span>
    </div>
  </section>`;
}
// F670 · linha do tempo do caso (protótipo do Base44 aprovado pelo Paulo, 21.11.2026): total desde o 1º contato e a barra
// das fases na cor de cada uma, com o ano em que começou. Tudo lido do que já está gravado; nada se digita aqui.
// F1466 · projeto B, Escala de tempo (escolha do Paulo, 25.12.2026): uma linha contínua em que a distância é o tempo real, do primeiro
// contato à previsão da fase atual, com um ponto por ato e o alfinete em hoje. No celular ocupa o lugar da barra INSS | CRPS | Judicial.
// duração média medida da fase, em dias (F674); 0 = sem média
function mediaFase(k, f){
  const esp = String(k.especie||"").replace(/\D/g,"").slice(0,2);
  return f==="inss" ? (/^(31|32|91|92)$/.test(esp) ? 18 : /^(87|88)$/.test(esp) ? 30 : esp ? 45 : 0)
    : f==="conselho" ? 425 : f==="judicial" ? (/^jef/.test(ritoDe(k, "judicial")||"") ? 274 : 0) : 0;
}
const LTC_FASE = {escritorio:{...COR_FASE.escritorio, a:"Esc."}, inss:COR_FASE.inss, conselho:COR_FASE.conselho, judicial:{...COR_FASE.judicial, a:"Jud."},
  implantacao:{...COR_EXEC, n:"Implantação", a:"Impl."}, honorarios:{...COR_FASE.escritorio, n:"Honorários", a:"Honor."}};
const ltcDia = d => Math.floor(Date.parse(d+"T12:00Z")/864e5), ltcIso = n => new Date(n*864e5+432e5).toISOString().slice(0,10);
const ltcMes = d => `${["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"][+d.slice(5,7)-1]}/${d.slice(2,4)}`;
const ltcDias = n => `${n} ${n===1?"dia":"dias"}`;
// o começo de cada fase, conferido contra a fonte oficial. A data que não se sustenta não entra na linha: al diz o que conferir
function iniciosDasFases(k){
  const d10 = s => String(s||"").slice(0,10), telas = telasPat(k), rec = ehRecursoPat;
  // só o pedido de benefício tem DER: a revisão, o acerto do CNIS e o recurso têm a data deles
  const ped = telas.filter(b=>!rec(b) && !/^CANCEL/.test(b.status||"") && !/revis|atualizar|apura|validar|encaminhamento|calcular/i.test(b.nomeServico||"")).map(b=>d10(b.dataEntradaRequerimento)).filter(Boolean).sort();
  const prot = [k.ro_protocolado_em, k.re_protocolado_em, ...telas.filter(rec).map(b=>b.dataEntradaRequerimento)].map(d10).filter(Boolean).sort();
  const evs = crpsDoCaso(k, andsDoCaso(k)).flatMap(b=>b.eventos||[]).map(e=>d10(CRPS.dataParaISO(e.data))).filter(Boolean);
  const conselho = {d:[...prot, ...evs].sort()[0]||""}, judicial = ajuizamentoDe(k), der = d10(k.der), inss = {d:der || ped[0] || ""};
  const dia = d => ltcDia(d), perto = ped.filter(d=>der && Math.abs(dia(d)-dia(der))<=120).pop();
  if(der && !ped.includes(der)){
    if(prot.includes(der)){ inss.d = ped.filter(d=>d<der)[0] || ""; inss.al = ["DER é a data do recurso", `a DER do cadastro (${fmtBarra(der)}) é a data do recurso`]; }
    else if(perto) inss.al = [`PAT: ${fmtBarra(perto)}`, `o PAT registra o pedido em ${fmtBarra(perto)}`]; }
  if(ped[0] && ped[0]<inss.d){ inss.der = inss.d; inss.d = ped[0]; }   // F1469 · a fase começa no primeiro pedido, ainda que a DER do caso seja a de um pedido seguinte
  if(inss.d && !inss.al && !ped.includes(inss.d) && !telas.some(b=>!rec(b) && d10(b.dataEntradaRequerimento)===inss.d)) inss.al = conselho.d && inss.d>conselho.d ? ["DER posterior ao recurso", "DER posterior ao recurso, conferir"] : judicial.d && inss.d>judicial.d && k.fase!=="inss" ? ["DER posterior à ação", "DER posterior ao ajuizamento, conferir"] : null;
  return {inss, conselho, judicial};
}
// F1487 · AS DATAS EXATAS DO CASO (pedido do Paulo, 26.12.2026): cada marco com a data da fonte oficial e o documento guardado no CRM.
// Entra apenas a data que a fonte traz por escrito: PAT, e-Recursos, movimento do tribunal, DataJud, laudo e agenda. Data estimada, da
// coleta ou da anotação não entra. {d, f, s: rótulo curto, n: nome, doc: id do anexo ou caminho do acórdão, cu: cumprimento, pr: ordem de corte}
const RX_MOV_TRIB = /^(?:PJe|e-SAJ TJSP|eproc TJSP)(?: \(([^)]*)\))?: ([\s\S]*)$/;
// o que o movimento do tribunal decide: [tipo, precisão da fonte, é do cumprimento]. A publicação, a intimação e a conclusão não são o ato
function atoDoTribunal(t, g2){
  const s = dsa(t).trim(), l = s.split(/ · /).map(p=>atoDoSegmento(p, g2)).filter(Boolean).sort((a,b)=>a[1]-b[1])[0];
  // sem o nome do julgamento, vale o documento novo do próprio movimento; a cópia ("ID de origem") e a publicação não são o ato
  const q = l || (/id de origem|public|disponib|intima|juntad/.test(s) ? null : g2 && /📎 acordao/.test(s) ? ["ac", 2] : !g2 && /📎 (sentenca|sent\d)/.test(s) ? ["se", 2] : null);
  const so = g2 && q && !/📎 acordao/.test(s) && /📎 decisao|monocratic/.test(s);   // decisão do relator, sem acórdão
  return so && q[0]==="ac" ? ["mo", q[1]] : so && q[0]==="ed" ? ["ed", q[1], false, true] : q;
}
function atoDoSegmento(p, g2){
  const m = p.split(" — ")[0].trim();
  if(/^📎|^(publica|disponibiliz|intima|conclus|remet|remessa|decorrid|decurso|processo |peticao|pedido|documento|impugnacao)/.test(m)) return null;
  if(/^(certidao de |certificado o )?transit(o|ado) em julgado/.test(m)) return ["tr", 0];
  if(/((classe|evoluid).* para .*cumprimento de sentenca)|cumprimento de sentenca iniciad|^execucao iniciada/.test(m)) return ["ic", 0, true];
  if(/^incidente processual instaurado — .*(requisicao de pequeno valor|precatorio)/.test(p)) return [/precatorio/.test(p) ? "pc" : "rp", 1, true];
  if(/requisicao de pag|requisicao de pequeno valor|\brpv\b|precatorio|requisitorio/.test(m) && /prepara|expedi|envi|deferid|gerad|remessa/.test(m) && !/\bpag[ao]\b|perici|perito|cancel|indefer/.test(m))
    return [/precatorio/.test(m) && !/pequeno valor|rpv/.test(m) ? "pc" : "rp", /expedi|prepara|gerad/.test(m) ? 0 : 1, true];
  if(/^(expedi|juntad|recebid|certid)/.test(m)) return null;
  if(/embargos/.test(m) ? /declara/.test(m) && /acolh|rejeit|provid|conhecid/.test(m) : /^julgado virtualmente — [^—]{0,60}embargos/.test(p)) return ["ed", 0];
  if(/^extin(ta|cao) (a|da) execucao/.test(m)) return ["se", 0, true];
  if(g2) return /monocratic/.test(m) ? ["mo", 0] : /seguimento|admi/.test(m) ? null
    : /^(conhecid|nao conhecid|negado provimento|dado provimento|provid|prejudicad|(nao[- ])?provimento|sentenca (confirmada|desconstituida)|anula|julgad[oa] |acordao$)|^(concedid|denegad)\S* .*seguranca/.test(m) ? ["ac", 0]
    : /^(deliberado em sessao - julgado|acordao|merito$)/.test(m) ? ["ac", 1] : null;
  return /^homologad[oa] o acordo em execucao/.test(m) ? ["se", 0, true]
    : /^(julgad[oa]s? .*(procedente|extint)|homologad[oa] (o acordo|a transacao)|homologacao d[ea] (transacao|acordo)|(concedid|denegad)\S* .*seguranca|seguranca$|denegacao|(im)?procedencia|procedente|improcedente|extint[oa]|extincao|indeferi(da|mento da) (a )?peticao inicial|(declarada|pronunciada) a (decadencia|prescricao)|pronuncia de|perempcao|sentenca$|sentenca - )/.test(m) ? ["se", 0] : null;
}
function marcosDoCaso(k, ini){
  const d10 = v => String(v||"").slice(0,10), hj = hoje(), out = [], add = (d,f,s,n,pr,doc,x) => { d = d10(d); if(/^\d{4}-\d\d-\d\d$/.test(d) && d<=hj && !out.some(o=>o.d===d && o.n===n)) out.push({d, f, s, n, pr, doc:doc||"", ...(x||{})}); };
  const docs = (D.anexos||[]).filter(a=>a.caso_id===k.id), ands = andsDoCaso(k).filter(a=>a && !a.excluir && !corAlheio(k, a)), isoBR = (d,m,a) => `${a}-${m}-${d}`;
  const dif = (a,b) => Math.abs(ltcDia(a)-ltcDia(b));
  // ── INSS: a entrada, as perícias e a conclusão
  const telas = telasPat(k).filter(b=>!/^CANCEL/.test(b.status||"") && !ehRecursoPat(b));
  const doPat = (b, rx) => { const l = docs.filter(a=>String(a.caminho||"").startsWith(`pat/${soDig(b.protocolo)}/`)), i = l.find(a=>/\/processo-integral$/.test(a.caminho));
    return ((rx && l.find(a=>rx.test(a.nome||""))) || i || {}).id; };
  const entrou = d => { const b = telas.find(b=>d10(b.dataEntradaRequerimento)===d); return b && doPat(b); };
  const al = ini.inss.al ? ini.inss.al[0] : "", pat = /^PAT: (\d\d)\/(\d\d)\/(\d{4})/.exec(al);
  if(pat){ const d = isoBR(pat[1], pat[2], pat[3]); add(d, "inss", "Pedido", "Requerimento ao INSS, pelo PAT", 0, entrou(d)); }
  else if(ini.inss.d && !/posterior/.test(al)){ const v = ini.inss.der; add(ini.inss.d, "inss", v ? "1º pedido" : "DER", v ? "Primeiro requerimento ao INSS" : "Requerimento ao INSS (DER)", 0, entrou(ini.inss.d)); if(v) add(v, "inss", "DER", "Requerimento ao INSS (DER)", 0, entrou(v)); }
  const fim = telas.filter(b=>/^CONCLU/.test(b.status||"")).map(b=>{ const c = (b.comentarios||[]).filter(c=>c.incluidoPorServidor && /conclu|defer|conced/i.test(c.conteudo||"")).map(c=>d10(c.dataCriacao)).sort().pop();
    return {d:c || d10(b.dataUltimaAtualizacao), b}; }).filter(x=>x.d && !(x.d<ini.inss.d));
  fim.forEach(x=>add(x.d, "inss", "Conclusão", `Conclusão no INSS${telas.length>1 && x.b.nomeServico ? ` (${x.b.nomeServico})` : ""}`, 1, doPat(x.b, /despacho|decis|indeferimento|carta|comunica/i)));
  const dec = fim.length ? null : decisaoDoInss(k); if(dec && (!dec.apr || dec.nota)) add(dec.data, "inss", "Conclusão", dec.nota ? "Decisão do INSS, pela data da anotação" : "Decisão do INSS", 1, (docs.find(a=>/carta de (concess|indefer)|comunica[çc][ãa]o de decis/i.test(a.nome||""))||{}).id);
  const ajz = ini.judicial.d, der0 = [ini.inss.d, ...telas.map(b=>d10(b.dataEntradaRequerimento))].filter(Boolean).sort()[0] || "9999", fInss = fim.map(x=>x.d).concat(dec ? [dec.data] : []).sort().pop() || ajz || hj;
  const per = [];   // {d, f, soc, p: 0 laudo, 1 PAT, 2 agenda, doc}
  for(const b of telas) for(const a of b.agendamentos||[]){ const m = /(\d\d)\/(\d\d)\/(\d{4})/.exec(a.data||""), s = a.situacaoAgendamento||""; if(m && !/CANCEL|N[AÃ]O|REMARC|AUSEN/i.test(s)) per.push({d:isoBR(m[1],m[2],m[3]), f:"inss", soc:/social/i.test(a.tipo||""), p:/CUMPRID|REALIZ/i.test(s) ? 1 : 2}); }
  // F1502 · o agendamento escrito no PAT; o pedido de nova data feito antes do dia marcado substitui o anterior
  const ags = agendaDoPat(ands);
  for(const x of ags) if(x.d>=der0 && !x.velho && !(fim.length && fim.length===telas.length && x.d>fInss)) per.push({d:x.d, f:"inss", soc:x.soc, p:1.5});
  for(const a of docs){ if(!a.texto) continue;
    // o laudo do INSS traz a data de cada exame; valem os que caem entre o pedido e a decisão deste caso
    for(const m of a.texto.matchAll(/RESUMO\s+Data Exame:\s*(\d\d)\/(\d\d)\/(\d{4})/g)){ const d = isoBR(m[1],m[2],m[3]); if(d>=der0 && d<=fInss) per.push({d, f:"inss", p:0, doc:a.id}); }
    if(ajz && /^(pje|esaj|eproc)$/.test(a.origem||"") && /^laudo/i.test(a.nome||"") && !/dossi|sabi/i.test(a.nome)){
      const m = /data\s+(?:d[aoe]\s+)?(?:realiza[çc][ãa]o\s+)?(?:d[aoe]\s+)?(?:per[íi]cia|avalia[çc][ãa]o|exame)(?:\s+(?:m[ée]dic[ao]|t[ée]cnic[ao]|pericial|judicial|social))*\s*:?\s*(\d\s?\d)\s*[\/.]\s*(\d\s?\d)\s*[\/.]\s*(\d\s?\d\s?\d\s?\d)/i.exec(a.texto) || /per[íi]cia(?: m[ée]dica| judicial)? (?:se realizou|(?:foi )?realizada)(?: no dia| em| aos)? (\d\d)[\/.](\d\d)[\/.](\d{4})/i.exec(a.texto), d = m && isoBR(...m.slice(1).map(soDig)), j = dataDoAnexo(a);
      if(d && d>=ajz && d<=j) per.push({d, f:"judicial", soc:/social/i.test(a.nome), p:0, doc:a.id}); } }
  // a agenda guarda também o dia de conferir o resultado: a nota de origem decide se a data é a da perícia
  const daNota = o => { const s = dsa(o).trim(); if(!s) return true; if(!obsDePericia(o)) return false;
    if(/incorret|verific|\bver\b|aviso|aguard|lembr|\bate\b|a partir|resultado|\bapos\b|atendimento|fixou|\bdii\b/.test(s) || /^\S+( \S+)?\. /.test(s)) return false;
    const a = ands.find(a=>dsa(a.texto).includes(s)), t = a && dsa(a.texto), antes = t ? t.slice(0, t.indexOf(s)).split(/[.\n;]/).pop() : "";
    return !/verific|\bver\b|resultado|aguard|lembr|\bapos\b|\bate\b|outro advogado/.test(antes) && (!!a || /(agendad|marcad)a/.test(s)) && /^\D{0,60}\d\d?[\/.]\d/.test(s); };
  const evs = (D.eventos||[]).filter(e=>e.caso_id===k.id && e.status!=="cancelada" && ehPericiaInss(e) && daNota(e.obs||"")).map(e=>({e, d:dataSP(e.data_hora)})).filter(x=>x.d && x.d<=hj);
  for(const {e,d} of evs){ if(der0!=="9999" && d<der0) continue;   // perícia de pedido anterior ao deste caso
    const soc = /social/i.test(e.tipo||""), og = origemDaPericia(k, e, ands, ajz);
    if(ags.some(x=>x.velho && x.soc===soc && x.d===d) && !ags.some(x=>!x.velho && x.soc===soc && x.d===d)) continue;
    if(evs.some(y=>/remarcad/i.test(y.e.obs||"") && y.d>d && dif(y.d,d)<=90)) continue;   // a remarcada substitui a anterior
    per.push({d, f:og || "judicial", inc:!og, soc:/social/i.test(e.tipo||""), p:2}); }
  // F1503 · a perícia que a agenda não traz e a nota diz com o dia e o ano ("agendada para o dia 18 de agosto de 2026"); a data nova escrita até o dia marcado substitui
  const MES = ["janeiro","fevereiro","marco","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"], dit = [];
  for(const a of ands) if(/^(todo|app)$/.test(a.origem||"")) for(const m of dsa(a.texto||"").matchAll(/(pericia|avaliacao social)(?: (?:medica|judicial|presencial|no inss))* (?:foi )?(?:re)?(?:agendada|marcada) (?:para |em )?(?:o )?(?:dia )?(\d\d?)(?:[\/.](\d\d)[\/.]| de ([a-z]+) de )(\d{4})/g)){
    const mm = m[3] || String(MES.indexOf(m[4])+1).padStart(2,"0"), x = {soc:m[1]!=="pericia", d:isoBR(m[2].padStart(2,"0"), mm, m[5]), em:dataSP(a.criado_em), a}; if(mm!=="00") dit.push(x); }
  for(const x of dit) if(x.d>=der0 && x.d<=hj && x.em<=x.d && !dit.some(y=>y.soc===x.soc && y.d!==x.d && y.em>=x.em && y.em<=x.d) && !per.some(y=>!!y.soc===x.soc && dif(y.d,x.d)<=15)){
    const og = origemDaPericia(k, {data_hora:`${x.d}T12:00:00-03:00`, obs:"", tipo:"Perícia"}, ands, ajz) || ""; if(og) per.push({d:x.d, f:og, soc:x.soc, p:2.5}); }
  per.sort((a,b)=>a.p-b.p);
  // F1503 · saem a data trocada depois ("adiantou para o dia 04/12"), a da agenda a poucos dias da perícia provada por laudo e, na espécie sem
  // incapacidade, a perícia do INSS posterior ao recurso ou à ação, que é de outro pedido
  const recI = [ini.conselho.d, ajz].filter(d=>d && d>(ini.inss.der || ini.inss.d || "")).sort()[0], semInc = /^B?(41|42|46|57|21|80)/.test(k.especie||"");
  // F1503 · com o agendamento escrito no PAT, a perícia da agenda que ele não traz é de outro pedido; o auxílio-acidente não tem avaliação social
  const agI = ags.some(x=>!x.velho && !x.soc && x.d>=der0), acid = /^B?(36|94)/.test(k.especie||"");
  // F1503 · "perícia confirmada para o dia 20/04": sai a outra data, a menos de 60 dias
  const conf = x => ands.some(a=>/^(todo|app)$/.test(a.origem||"") && dataSP(a.criado_em)<=x.d && per.some(y=>y!==x && !!y.soc===!!x.soc && y.d!==x.d && dif(y.d,x.d)<=60 && new RegExp(`pericia (foi )?confirmada para (o dia )?${fmtBarra(y.d).slice(0,5)}`).test(dsa(a.texto||""))));
  const trocou = x => ands.some(a=>/^(todo|app)$/.test(a.origem||"") && dataSP(a.criado_em)<=x.d && per.some(y=>y!==x && !!y.soc===!!x.soc && y.d!==x.d && dif(y.d,x.d)<=60 && dataSP(a.criado_em)<=y.d && new RegExp(`(adiant|antecip|remarc|reagend)\\S* (a |o )?(pericia|avaliacao social)?[^.\\n]{0,40}${fmtBarra(y.d).slice(0,5)}`).test(dsa(a.texto||""))));
  const fora = x => x.p>=2 && (x.f==="inss" && semInc && recI && x.d>recI || per.some(y=>y.p<=1 && !!y.soc===!!x.soc && y.d!==x.d && dif(y.d,x.d)<=7) || x.f==="inss" && (acid && x.soc || agI && !x.soc) || conf(x)) || x.p>=1.5 && trocou(x);
  per.splice(0, per.length, ...per.filter((x,i)=>!fora(x)));
  per.forEach((x,i)=>{ if(per.some((y,j)=>j<i && y.d===x.d && !!y.soc===!!x.soc)) return;
    const o = x.soc ? "Avaliação social" : "Perícia"; add(x.d, x.f, x.soc ? "Av. social" : "Perícia", `${o}${x.inc ? "" : x.f==="judicial" ? " judicial" : " no INSS"}${x.p===2.5 ? ", pela anotação" : x.p===2 ? ", pela agenda" : x.p===1.5 ? ", agendada no PAT" : ""}${x.inc ? ". Não consta se é do INSS ou judicial" : ""}`, 3, x.doc, x.inc ? {inc:true} : {}); });
  // ── CRPS: os acórdãos do e-Recursos, cada um com o seu PDF
  const esp = d10(k.re_protocolado_em) || "9999", cr = [];
  for(const b of crpsDoCaso(k, ands)) for(const e of b.eventos||[]){ const s = dsa(`${e.bruto||""} ${e.resumo||""}`), d = isoCrps(e.data);
    if(!d || !decideOCaso(e) || /cumprimento de acord|acordao cumprido|analise de acord/.test(s)) continue;
    const cam = /- acordao: [^/]*\bcaj\b/.test(s) ? true : /\bjr\b|junta de rec/.test(s) ? false : /\bcaj\b|camara/.test(s) || d>=esp, o = cam ? "Câmara" : "Junta", q = /embargo/.test(s) ? "ED" : /monocrat/.test(s) ? "Mon." : /revis/.test(s) ? "Rev." : "Ac.", doc = ((e.arquivos||[]).find(f=>f.storage)||{}).storage;
    const ja = cr.find(x=>x.o===o && x.q===q && dif(x.d,d)<=3); if(ja){ ja.doc = ja.doc||doc; continue; } cr.push({d, o, q, doc}); }
  const Q = {ED:"Embargos de declaração,", "Mon.":"Decisão monocrática,", "Rev.":"Revisão de acórdão,", "Ac.":"Acórdão da"};
  cr.forEach(x=>add(x.d, "conselho", `${x.q} ${x.o}`, `${Q[x.q]} ${x.o==="Junta" ? "Junta de Recursos" : "Câmara de Julgamento"}`, x.q==="Ac." ? 1 : 2, x.doc && "crps:"+x.doc));
  // ── Judicial e cumprimento de sentença: o movimento do tribunal e, sem ele, o DataJud
  const pr = processosDoCaso(k).filter(p=>p.nosso && !(k.especie && RX_CRIMINAL.test((datajudDe(k, p.numero)||{}).classe||""))), cumpr = new Set(pr.filter(p=>p.papel==="cumprimento").map(p=>soDig(p.numero))), mv = [];
  for(const a of ands){ const m = RX_MOV_TRIB.exec(a.texto||""); if(!m || /(habilita|impugna)[çc][ãa]o de cr[ée]dito/i.test(m[2])) continue;
    const td = d10(dataDoMovimento(a)), tj = td && transitoEscrito(m[2], td, ajz); if(tj) mv.push({t:"tr", p:0, cu:false, n:"", a, d:tj});   // F1503
    const g2 = /2º|turma|tribunal|recurs/i.test(m[1]||""), q = atoDoTribunal(m[2], g2), d = d10(/:\d{4}-\d\d-\d\dT/.test(a.origem_id||"") ? dataDoMovimento(a) : ""); if(!q || !d) continue;
    const num = ((m[2].match(/\d{7}-?\d\d\.?\d{4}\.?\d\.?\d\d\.?\d{4}(?!.*\d{7}-)/)||[])[0]||""), n = soDig(num) || (/\d{20}/.exec(a.origem_id||"")||[""])[0], e = q[0]==="tr" && /julgado em (\d\d)\/(\d\d)\/(\d{4})/i.exec(m[2]);
    mv.push({t:q[0], p:q[0]==="tr" && !e ? 1 : q[1], cu:!!q[2] || cumpr.has(n), n, g2, a, dm:q[3], d:e ? isoBR(e[1],e[2],e[3]) : d}); }
  for(const p of pr) for(const i of (datajudDe(k, p.numero)||{}).instancias||[]) for(const h of i.historico||[]){ const g2 = !/^(G1|JE)$/.test(i.grau||""), q = atoDoTribunal(h.nome||"", g2);
    if(q) mv.push({t:q[0], p:3+q[1], cu:!!q[2] || p.papel==="cumprimento", n:soDig(p.numero), g2, d:d10(h.data)}); }
  for(const p of pr) if(p.papel==="cumprimento"){ const a = ajuizadoDoProc(k, p); if(a) mv.push({t:"ic", p:0, cu:true, n:soDig(p.numero), d:a}); }
  // F1503 · o documento "Sentença" que se segue aos embargos da sentença anterior é o julgamento deles
  const pEmb = ands.filter(a=>/^PJe \(1º/.test(a.texto||"") && /juntada de peticao de embargos de declaracao/.test(dsa(a.texto))).map(a=>d10(dataDoMovimento(a)));
  mv.filter(x=>x.t==="se" && x.p===2 && !x.cu && !x.g2 && pEmb.some(p=>p<x.d && mv.some(y=>y.t==="se" && y.n===x.n && y.d<=p))).forEach(x=>{ x.t = "ed"; });
  const cDe = {}; mv.forEach(x=>{ if(x.cu && x.n && !(cDe[x.n]<=x.d)) cDe[x.n] = x.d; });
  mv.forEach(x=>{ if(x.d>cDe[x.n]) x.cu = true; });   // o mesmo processo, depois de iniciado o cumprimento
  if(!mv.some(x=>x.t==="rp" || x.t==="pc")) for(const r of (concessaoDoCaso(k)||{}).reqs||[]) if(r.em) mv.push({t:r.precatorio ? "pc" : "rp", p:0, cu:true, n:"", d:d10(r.em), doc:(r.anexo||{}).id});
  if(ajz && !ajuizamentoDe(k).cu) add(ajz, "judicial", "Ajuizam.", "Ajuizamento da ação", 0, (documentosDoCaso(k).find(x=>x.inicial && x.id)||{}).id);
  const NOME = {se:/senten|^SENT\d/i, ed:/senten|ac[óo]rd|^(SENT|ACOR)\d/i, ac:/ac[óo]rd|^ACOR|voto/i, mo:/decis|monocr/i, tr:/tr[âa]nsito/i, ic:/cumprimento|^EXECUMPR|peti[çc][ãa]o/i, rp:RX_REQUISICAO, pc:RX_REQUISICAO}, JAN = {tr:120, ic:9999, rp:60, pc:60, ac:45};
  const andDe = new Map(ands.map(a=>[a.id, a])), jud = docs.filter(a=>/^(pje|esaj|eproc)$/.test(a.origem||""));
  const achaDoc = g => { const rx = NOME[g.t], bom = a => rx.test(a.nome||"") && !/intima|publica|per[íi][ct]/i.test(a.nome||""), ids = new Set(g.l.map(x=>x.a && x.a.id).filter(Boolean)), pres = jud.filter(a=>ids.has(a.andamento_id));
    const perto = jud.filter(a=>bom(a) && andDe.has(a.andamento_id) && dif(dataDoAnexo(a), g.d)<=(g.t==="tr" ? 120 : 10)).sort((a,b)=>dif(dataDoAnexo(a),g.d)-dif(dataDoAnexo(b),g.d) || /ID de origem/i.test(a.nome)-/ID de origem/i.test(b.nome));
    return (pres.find(bom) || (pres.length===1 && g.t!=="tr" && g.t!=="ic" ? pres[0] : null) || (g.t==="ic" ? null : perto[0]) || {}).id; };
  const gr = [];
  mv.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0).forEach(x=>{ const g = gr.filter(g=>g.t===x.t && g.cu===x.cu && (g.t==="ic" || !!g.g2===!!x.g2) && dif(g.d0, x.d)<=(JAN[x.t]||25)).pop(); g ? g.l.push(x) : gr.push({t:x.t, cu:x.cu, g2:x.g2, d0:x.d, l:[x]}); });
  gr.forEach(g=>{ g.v = g.l.slice().sort((a,b)=>a.p-b.p || (a.d<b.d?-1:1))[0]; if(g.t==="tr" && g.v.p===1) g.v = g.l.find(x=>x.p>2 && x.n===g.v.n && x.d<g.v.d) || g.v; /* F1503 · a certidão vem depois do trânsito que o DataJud registra */ g.d = g.v.d; });
  // a sessão que julgou os embargos e a cópia da decisão do relator não são outro acórdão
  const sobra = g => g.t==="ac" && gr.some(y=>y!==g && y.g2 && (y.t==="ed" && g.v.p%3 && dif(y.d,g.d)<=25 || y.t==="mo" && dif(y.d,g.d)<=3 && !g.l.some(x=>x.a && /📎 ac[óo]rd/i.test(x.a.texto))));
  const cnj = n => n.replace(/^(\d{7})(\d\d)(\d{4})(\d)(\d\d)(\d{4})$/, "$1-$2.$3.$4.$5.$6"), varios = new Set(gr.filter(g=>g.t==="se" && !g.cu).map(g=>g.v.n).filter(Boolean)).size>1;   // mais de uma ação no caso: o quadro diz de qual é a data
  for(const g of gr){ if(sobra(g)) continue; const v = g.v, c = g.cu;
    const [s, n, r] = {se:c ? ["Sent. cumpr.", "Sentença no cumprimento", 1] : ["Sentença", "Sentença", 0], ac:c ? ["Ac. cumpr.", "Acórdão no cumprimento", 1] : ["Acórdão", "Acórdão", 0],
      ed:g.g2 ? ["ED acórdão", `${v.dm ? "Decisão" : "Acórdão"} dos embargos de declaração${c ? " no cumprimento" : ""}`, 2] : ["ED sent.", `${c ? "Decisão" : "Sentença"} dos embargos de declaração${c ? " no cumprimento" : ""}`, 2], mo:["Dec. mon.", `Decisão monocrática${c ? " no cumprimento" : ""}`, 1],
      tr:c ? ["Trâns. cumpr.", "Trânsito em julgado no cumprimento", 2] : ["Trânsito", "Trânsito em julgado", 0], ic:["Cumprim.", "Início do cumprimento de sentença", 1], rp:["RPV", "Expedição da RPV", 0], pc:["Precatório", "Expedição do precatório", 0]}[g.t];
    add(g.d, "judicial", s, n+(varios && v.n ? `, processo ${cnj(v.n)}` : ""), r, (g.l.find(x=>x.doc)||{}).doc || achaDoc(g), c ? {cu:true} : {}); }
  if(ajz) out.splice(0, out.length, ...out.filter(o=>!(o.f==="judicial" && !o.cu && o.d<ajz && /^(Sentença|ED|Acórdão|Dec|Trânsito)/.test(o.s))));   // F1503 · atos da ação anterior, de outro pedido
  // F1503 · depois do trânsito em julgado não há perícia nesta ação: a data da agenda é lembrete ou de outro processo
  const tr0 = out.filter(o=>o.s==="Trânsito").map(o=>o.d).sort()[0]; if(tr0 && !out.some(o=>o.s==="Sentença" && o.d>tr0)) out.splice(0, out.length, ...out.filter(o=>!(o.f==="judicial" && /pela (agenda|anotação)/.test(o.n) && o.d>tr0)));
  // ── honorários: o primeiro e o último pagamento recebidos
  const pg = (D.pagamentos||[]).filter(p=>p.caso_id===k.id && p.status==="recebido" && p.pago_em).map(p=>String(p.pago_em).length>10 ? dataSP(p.pago_em) : p.pago_em).sort(), ult = pg[pg.length-1];
  if(ult){ add(pg[0], "honorarios", pg[0]===ult ? "Honor." : "1º honor.", pg[0]===ult ? "Pagamento de honorários" : "Primeiro pagamento de honorários", 0); if(pg[0]!==ult) add(ult, "honorarios", "Últ. honor.", "Último pagamento de honorários", 0); }
  const no = x => /^Cumprim/.test(x.s) ? 3 : /^Trâns/.test(x.s) ? 2 : /^ED/.test(x.s) ? 1 : 0;   // no mesmo dia: sentença, embargos, trânsito, cumprimento
  return out.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:no(a)-no(b));
}
const ajuizadoDoProc = (k, p) => { const n = soDig(p.numero), ano = n.slice(9,13); return [p.ajuizado, (datajudDe(k, n)||{}).ajuizado_em].map(d=>String(d||"").slice(0,10)).filter(d=>d.slice(0,4)===ano).sort()[0] || ""; };
const ltcCor = a => a.dcb ? {c:"var(--p-vermelho-23)", t:"var(--p-vermelho-23)"} : a.inc ? {c:"var(--p-cinza-28)", t:"var(--p-cinza-28)"} : a.cu ? LTC_FASE.implantacao : LTC_FASE[a.f];   // F1498 · a perícia sem origem conhecida fica em cinza
let ltcM = {}, ltcSel = {};   // o modelo desenhado de cada caso e a fase clicada
function modeloTempo(k, cel){
  if(!ehPrev(k) || ehPreCaso(k)) return null;
  const d10 = s => !s ? "" : String(s).length>10 ? dataSP(s) : String(s), jorn = jornadaFases(k);
  const pg = (D.pagamentos||[]).filter(p=>p.caso_id===k.id);
  const pago = pg.filter(p=>p.status==="recebido" && p.pago_em).map(p=>d10(p.pago_em)).sort();
  const enc = k.fase==="encerrado", ref = (enc && d10(k.encerrado_em)) || hoje(), dec = decisaoDoInss(k), ini = iniciosDasFases(k);
  // F982 · depois de fusão ou de número levado, o início é o mais antigo entre este caso, os casos fundidos nele e os que
  // dividem com ele um número (NB, protocolo, NUP, processo); a DER também é contato
  const prim = x => andsDoCaso(x).filter(a=>!a.excluir).map(a=>a.criado_em).filter(Boolean).sort()[0];
  const meus = new Set(Object.values(numerosDoCaso(k)).flat().map(soDig).filter(Boolean));
  const ligados = (D.casosDoCliente.get(k.cliente_id)||[]).concat((D.fundidos||[]).filter(x=>x.cliente_id===k.cliente_id)).filter(x=>x.id!==k.id && ((((x.arquivados||{}).fundido||{}).para===k.id)
    || Object.values(numerosDoCaso(x)).flat().some(n=>meus.has(soDig(n)))));
  const cli = D.cliPorId.get(k.cliente_id) || {}, ini0 = d10([prim(k), ini.inss.d, ...ligados.flatMap(x=>[prim(x), x.criado_em, iniciosDasFases(x).inss.d])].filter(Boolean).sort()[0]   // F670b · o início é a primeira anotação
    || [cli.criado_em, k.criado_em].filter(Boolean).sort()[0]) || ref;
  // a primeira anotação do escritório: o andamento dos portais pode ser anterior ao contrato
  const esc0 = d10([k, ...ligados].flatMap(x=>andsDoCaso(x).filter(a=>!a.excluir && !/^(pje|pat|crps|djen)$/.test(a.origem||"")).map(a=>a.criado_em)).filter(Boolean).sort()[0]);
  // os atos: apenas os que têm fonte com data (portais, agenda e documentos). A marca feita à mão na trilha guarda o dia do clique, e o
  // andamento sem a data do ato guarda o dia da coleta (col): nenhum dos dois entra
  const houve = jorn.filter(x=>x.st==="f" || x.st==="a").map(x=>x.f), atos = [], fatos = fatosDaEtapa(k, andsDoCaso(k)).filter(x=>!x.col && x.data<=ref);
  const esp = [k.re_protocolado_em, ...telasPat(k).filter(b=>b.siglaServico==="RECESP").map(b=>b.dataEntradaRequerimento), ...fatos.filter(x=>x.passos.includes("Recurso especial protocolado")).map(x=>x.data)].filter(Boolean).map(d=>String(d).slice(0,10)).sort()[0] || "9999";
  for(const f of houve) for(const e of [...new Set(f==="conselho" ? [...TRILHAS.crps_junta.e, ...TRILHAS[ritoDe(k, f)].e] : TRILHAS[ritoDe(k, f)].e)].map(lerEtapaTrilha)){   // o caso na Câmara passou pela Junta
    if(/^(Requerimento protocolado|Ação distribuída|Impetração)$/.test(e.n) || (f==="inss" && e.n==="Decisão")) continue;   // o começo e a decisão entram adiante, com a data conferida
    // o mesmo acórdão do e-Recursos servia à Junta e à Câmara: antes do recurso especial é da Junta; depois, da Câmara
    const d = fatos.filter(x=>x.fase===f && x.passos.includes(e.n) && (!/C[âa]mara/.test(e.n) || x.data>=esp) && (!/Junta/.test(e.n) || x.data<=esp)).map(x=>x.data).sort()[0];
    if(d) atos.push({d, f, n:e.n}); }
  for(const x of fatos) if(x.etapa==="perícia realizada" && !x.passos.length && houve.includes(x.fase)) atos.push({d:x.data, f:x.fase, n:"Perícia marcada, sem confirmação"});
  if(dec && dec.data<=ref) atos.push({d:dec.data, f:"inss", n:`${dec.resultado ? `Benefício ${dec.resultado==="deferido" ? "concedido" : dec.resultado}` : "Decisão do INSS"}${dec.apr ? " (data da anotação)" : ""}`});
  const impl = k.fase==="pagamento" || atos.some(a=>/implanta/i.test(a.n)) || (!!(k.dib||k.dcb) && (enc || k.fase==="outro" || (dec||{}).resultado==="deferido"));   // a DIB sozinha não diz que o benefício foi implantado
  // F1550 · com a ação ajuizada e o benefício ativo no INSS, o processo segue pelos atrasados e é a fase atual; a implantação abre a segunda linha
  const pr = enc ? null : frenteProrrog(k), jud = !!pr && k.fase==="inss" && houve.includes("judicial") && processosDoCaso(k).some(p=>p.nosso && p.papel!=="ms");
  const de = {inss:ini.inss.d, conselho:ini.conselho.d, judicial:ini.judicial.d, implantacao:atos.filter(a=>/implanta/i.test(a.n)).map(a=>a.d).sort()[0]};
  for(const x of ligados){ const d = iniciosDasFases(x).inss.d; if(d && de.inss && d<de.inss) de.inss = d; }   // F982 · o pedido do caso fundido neste também conta
  const ult = houve.map(f=>de[f]).filter(Boolean).sort().pop() || ""; de.honorarios = pago.find(d=>d>=ult);   // a parcela paga antes da última fase não abre os honorários
  de.escritorio = [ini0, esc0, ...atos.map(a=>a.d), ...houve.map(f=>de[f])].filter(Boolean).sort()[0];
  // F1469 · o caso começa no primeiro pedido, e não na visita ao escritório (Paulo, 25.12.2026); sem a data do pedido, no primeiro ato
  // formal conhecido. O Escritório só ocupa a linha do caso que ainda não tem nenhum deles
  const ped0 = (jorn[0]||{}).st==="a" ? "" : houve.filter(f=>f!=="escritorio").map(f=>de[f]).filter(d=>d && d<=ref).sort()[0];
  const S = [...houve.filter(f=>!ped0 || f!=="escritorio"), ...(impl && !jud ? ["implantacao"] : []), ...(de.honorarios ? ["honorarios"] : [])].map(f=>{ const i = de[f]||""; return {f, i: i>ref ? "" : i, al:(ini[f]||{}).al, ...(f==="escritorio" && esc0 ? {esc:esc0} : {})}; });
  S.forEach((p,j)=>{ if(p.i) return;   // sem data cadastrada: o lugar é o meio entre as vizinhas, e o quadro diz que falta a data
    if(!j){ p.sd = true; p.i = ped0; return; }
    const a = ltcDia(S[j-1].i), b = ltcDia((S.slice(j+1).find(x=>x.i && x.i>=S[j-1].i)||{}).i || ref); p.sd = true; p.i = ltcIso(Math.round((a+b)/2)); });
  const at = enc ? null : k.fase==="pagamento" ? S[S.length-1] : jud ? S.find(p=>p.f==="judicial") : S.find(p=>(jorn.find(x=>x.f===p.f)||{}).st==="a");
  S.sort((a,b)=>a.i<b.i?-1:a.i>b.i?1:0);
  const dI = S.find(p=>p.f==="inss"); if(dI && dec && dec.apr && !dI.al) dI.al = ["fim: data da anotação", "a data da decisão é a da anotação, conferir"];
  const acordao = atos.filter(a=>a.f==="conselho" && /ac[óo]rd[ãa]o/i.test(a.n)).map(a=>a.d).sort().pop();
  S.forEach((p,j)=>{ p.at = p===at; p.h = mediaFase(k, p.f);
    p.par = !p.at && !enc && (p.f==="judicial" ? !!trilhaParalela(k) : p.f==="conselho" && !acordao && !faseEncerrada(k,"crps") && !impl);
    const o = p.f==="inss" && dec ? dec.data : p.f==="conselho" ? acordao : "";
    p.o = p.at || p.par ? ref : o && o>=p.i ? o : (S[j+1]||{}).i || ref; });
  // o começo da fase também é ato, quando a trilha não o trouxe
  const COM = {inss:"Requerimento ao INSS (DER)", conselho:"Recurso protocolado", judicial:"Ação ajuizada", honorarios:"Honorários recebidos"};
  S.forEach(p=>{ if(!p.sd && COM[p.f] && !atos.some(a=>a.f===p.f && a.d===p.i)) atos.push({d:p.i, f:p.f, n:COM[p.f]}); });
  if(ini.inss.der && ini.inss.der<=ref) atos.push({d:ini.inss.der, f:"inss", n:"Requerimento ao INSS (DER)"});
  if(ped0) atos.splice(0, atos.length, ...atos.filter(a=>a.d>=S[0].i && a.f!=="escritorio"));
  else if(esc0 && esc0<=ref) atos.push({d:esc0, f:"escritorio", n:"Primeira anotação do escritório"});
  if(!atos.some(a=>a.d===S[0].i)) atos.push({d:S[0].i, f:S[0].f, n:"Primeiro registro do caso"});
  // F1487 · o marco com data exata substitui o ato do mesmo tipo que a trilha deduziu
  const mc = marcosDoCaso(k, ini).filter(x=>x.d>=S[0].i), TIPO = [[/perícia|avaliação social/i], [/acórdão|câmara|junta/i], [/^sentença/i], [/trânsito/i], [/ajuiz/i, /ajuizada/i], [/honorários/i], [/requerimento ao inss/i], [/conclusão no inss|decisão do inss/i, /^(benefício (concedido|indeferido)|decisão do inss)/i]];
  atos.splice(0, atos.length, ...atos.filter(a=>!mc.some(x=>x.f===a.f && TIPO.some(([r,q])=>r.test(x.n) && (q||r).test(a.n)) && (x.d===a.d || !/^(inss|honorarios)$/.test(a.f) || Math.abs(ltcDia(x.d)-ltcDia(a.d))<=3))), ...mc.filter(x=>x.d<=ref));
  if(!atos.some(a=>a.d===S[0].i)) atos.push({d:S[0].i, f:S[0].f, n:"Primeiro registro do caso"});
  atos.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
  const fut = enc ? [] : [...jorn.filter(x=>x.st==="v").map(x=>x.f), ...(impl || jud ? [] : ["implantacao"]), ...(de.honorarios ? [] : ["honorarios"])];
  const t0 = ltcDia(S[0].i), r = ltcDia(ref), pv = at && !at.sd && at.h ? ltcDia(at.i)+at.h : 0, prev = pv>r ? pv : 0;
  const t1 = Math.max(prev || r+Math.max(1, Math.round((r-t0)*.03)), pr ? ltcDia(pr.dcb) : 0, pr && pr.per ? ltcDia(pr.per) : 0), Z = fut.length ? 100-Math.min(cel || S.length<2 ? 56 : 44, (cel?14:11)*fut.length) : 100;
  // a largura é o tempo; a fase curta recebe o mínimo para o nome caber, e as outras cedem na proporção
  const b = [...S.map(p=>ltcDia(p.i)), t1], min = Math.min(cel?11:8, Z/S.length), w = S.map((p,j)=>Z*(b[j+1]-b[j])/(t1-t0)), fixo = new Set();
  for(let v=0; v<S.length; v++){ const curtas = w.map((_,j)=>j).filter(j=>!fixo.has(j) && w[j]<min); if(!curtas.length) break;
    curtas.forEach(j=>{ w[j] = min; fixo.add(j); });
    const livre = w.filter((_,j)=>!fixo.has(j)).reduce((a,x)=>a+x, 0), cabe = Z-min*fixo.size; w.forEach((x,j)=>{ if(!fixo.has(j)) w[j] = x*cabe/livre; }); }
  const x = [0]; w.forEach(v=>x.push(x[x.length-1]+v)); fut.forEach((f,j)=>{ S.push({f, fut:true}); x.push(Z+(100-Z)*(j+1)/fut.length); });
  const mcD = mc.filter(x=>x.d<=ref), rq = mcD.filter(x=>/^(RPV|Precatório)$/.test(x.s)).pop(), fimC = /^(pagamento|judicial)$/.test(k.fase) && rq && mcD.filter(x=>x.s==="Trâns. cumpr." && x.d>rq.d).pop();   // F1502 · o cumprimento extinto
  const m = {id:k.id, cel, S, x, b, atos, mc, enc, ref, Z, prev: prev ? ltcIso(prev) : "", at: at ? S.indexOf(at) : -1, ag: enc ? null : fimC ? {t:"Cumprimento de sentença encerrado", q:`trânsito em julgado em ${fmtBarra(fimC.d)}`, por:"movimento do tribunal"} : aguardaDoCaso(jud ? {...k, fase:"judicial"} : k, andsDoCaso(k)), velha: etapaDesmentida(k), pr, fat: k.fase==="pagamento" ? "judicial" : (S.find(p=>p.at)||{}).f};
  if(pr){ if(jud) pr.ini = de.implantacao || (k.resultado && k.resultado!=="indeferido" && d10(k.decisao_em)>=(de.judicial||"9999") ? d10(k.decisao_em) : "");
    const M = [[pr.ini, "Implant.", "Benefício implantado"], [pr.pedida, "Prorrog.", "Prorrogação requerida ao INSS"], [pr.per>=ref ? pr.per : "", "Perícia", "Perícia da prorrogação no INSS"], [pr.negada, "Negada", "Prorrogação negada pelo INSS"], [pr.dcb, "DCB", "DCB: o benefício cessa"]].filter(x=>x[0]).map(([d,s,n])=>({d, f:"inss", s, n, pr:s==="DCB" ? -1 : 0, doc:"", dcb:s==="DCB", fr:true}));
    m.mc = [...mc, ...M].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0); }
  m.hj = ltcX(m, r);
  { const a = new Date(S[0].i+"T12:00Z"), h = new Date(ref+"T12:00Z"), n = (h.getUTCFullYear()-a.getUTCFullYear())*12 + h.getUTCMonth()-a.getUTCMonth() - (h.getUTCDate()<a.getUTCDate()?1:0), y = Math.floor(n/12), q = n%12;
    m.tot = [y ? `${y} ${y>1?"anos":"ano"}` : "", q ? `${q} ${q>1?"meses":"mês"}` : ""].filter(Boolean).join(" e ") || "menos de um mês"; }
  return m;
}
// da data para a posição na linha e da posição para a data
function ltcX(m, d){ const n = m.b.length-1; let j = 0; while(j<n-1 && m.b[j+1]<=d) j++;
  return m.x[j]+(m.x[j+1]-m.x[j])*Math.min(1, (d-m.b[j])/Math.max(1, m.b[j+1]-m.b[j])); }
function ltcData(m, v){ const n = m.b.length-1; let j = 0; while(j<n-1 && m.x[j+1]<=v) j++;
  return [ltcIso(Math.round(m.b[j]+(m.b[j+1]-m.b[j])*(v-m.x[j])/(m.x[j+1]-m.x[j]))), j]; }
// o que o quadro diz: três linhas no computador, uma no celular (l)
function ltcAgora(m){
  // o total conta do primeiro pedido: sem a data dele, o quadro pede a data em vez de contar da visita ao escritório ou da ação
  const p = m.S[m.at], total = m.S[0].sd || (m.S[0].f==="escritorio" && m.at!==0) ? "falta a data do pedido" : `${m.tot} no total`;
  if(!p) return {f:m.S[0].f, a: m.enc ? "Caso encerrado" : "Em andamento", b: `${m.enc ? "em" : "desde"} ${fmtBarra(m.enc ? m.ref : m.S[0].i)}`, c:total};
  const n = LTC_FASE[p.f].n, pr = m.pr && m.pr.curto;
  if(pr && !p.sd) return {f:p.f, a:`${n} há ${ltcDias(ltcDia(m.ref)-ltcDia(p.esc||p.i))}`, b:`desde ${fmtBarra(p.esc||p.i)}`, c:pr, al:/^(abrir|feita|negada)$/.test(m.pr.st), t:`INSS: ${m.pr.t}`};
  return p.sd ? {f:p.f, a:n, b:"sem data de início", c:total} : {f:p.f, a:`${n} há ${ltcDias(ltcDia(m.ref)-ltcDia(p.esc||p.i))}`, b:`desde ${fmtBarra(p.esc||p.i)}`, c:total};
}
// F1499 · o que se aguarda hoje: só com o mouse (ou o toque) sobre o alfinete (Paulo, 26.12)
function ltcHoje(m){ const g = m.ag, j = m.S.findIndex(p=>p.f===(m.S[m.at]||m.S[0]).f); return {f:m.S[j].f, j, hoje:true, a:g.t, b:g.q, c:m.pr && m.pr.curto || g.por, t:`${g.t}${g.q ? `, ${g.q}` : ""} (${g.por})${m.pr ? `. INSS: ${m.pr.t}` : ""}`, l:`${g.t}${g.q ? ` · ${g.q}` : ""}`}; }
function ltcDaFase(m, j){
  const p = m.S[j], n = LTC_FASE[p.f].n;
  if(p.fut) return {f:p.f, j, fut:true, a:n, b:"fase futura", c:"", l:`${n}: fase futura`};
  const [av, ex] = p.al||[""];   // o aviso ocupa o lugar da duração habitual; por extenso, na dica e na linha do celular
  if(p.sd) return {f:p.f, j, a:n, b:"sem data de início", c:av, al:!!av, t:ex, l:`${n}: ${ex||"sem data de início"}`};
  if(p.esc) return {f:p.f, j, a:n, b:`desde ${fmtBarra(p.esc)}`, c:"primeira anotação", l:`${n}: desde ${fmtBarra(p.esc)}`};
  const d = ltcDia(p.o)-ltcDia(p.i), corre = p.at || p.par, mais = !!p.h && d>p.h;
  return {f:p.f, j, a:`${n}: ${ltcDias(d)}`, b: corre ? `em curso desde ${fmtBarra(p.i)}` : `${p.i.slice(0,4)===p.o.slice(0,4) ? fmtBarra(p.i).slice(0,5) : fmtBarra(p.i).slice(0,6)+p.i.slice(2,4)} a ${fmtBarra(p.o)}`,
    c: av || (p.h ? `habitual: ${p.h} dias` : ""), al:mais || !!av, t:ex, l: ex ? `${n}: ${ex}` : `${n}: ${ltcDias(d)}${p.h ? `, habitual ${p.h}` : ""}`};
}
function ltcDoPonto(m, v, larg){
  if(v>=m.Z && m.Z<100) return ltcDaFase(m, Math.min(m.S.length-1, m.x.findLastIndex(x=>x<=v)));
  let [d, j] = ltcData(m, v), vx = v;
  const perto = m.atos.map(a=>[Math.abs(ltcX(m, ltcDia(a.d))-v)*larg/100, a]).sort((a,b)=>a[0]-b[0])[0];
  if(perto && perto[0]<7){ d = perto[1].d; const q = m.S.findIndex(p=>p.f===perto[1].f); if(q>=0) j = q; vx = ltcX(m, ltcDia(d)); }
  if(d>m.ref && m.pr){ const g = m.mc.filter(a=>a.fr && a.d>=d).sort((a,b)=>a.d<b.d?-1:1)[0]; if(g) return {f:"inss", j, v:vx, a:fmtBarra(g.d), b:g.n, c:"", l:`${fmtBarra(g.d)}: ${g.n}`}; }
  if(d>m.ref) return {f:m.S[j].f, j, v:vx, a:fmtBarra(d), b: m.prev ? "previsão" : "depois de hoje", c: m.prev ? `fim da fase em ${ltcMes(m.prev)}` : "", l: m.prev ? `${LTC_FASE[m.S[m.at].f].n}: fim previsto em ${ltcMes(m.prev)}` : fmtBarra(d)};
  const u = m.atos.filter(a=>a.d<=d).pop(), mesmo = m.atos.filter(a=>a.d===u.d), n = [...new Set(mesmo.map(a=>a.n))].join(" e ");
  return {f:m.S[j].f, j, v:vx, a:fmtBarra(d), b:n, c: u.d===d ? (u.cu ? "Cumprimento de sentença" : LTC_FASE[u.f].n) : `em ${fmtBarra(u.d)}`, l:`${fmtBarra(u.d)}: ${n}`};
}
const LTC_PIN = `<svg class="ltc-pin" viewBox="0 0 18 24" aria-hidden="true"><path d="M9 24C7 19 .8 15.2.8 8.8a8.2 8.2 0 0 1 16.4 0C17.2 15.2 11 19 9 24z"/><circle cx="9" cy="8.8" r="3.3"/></svg>`;
// a pista: a linha, os meses, os pontos dos atos, o alfinete e os nomes. bt = o botão que cada fase já tinha (a navegação não muda)
function ltcPista(m, bt){
  const {S, x, Z, hj, cel} = m, C = p => LTC_FASE[p.f].c, pc = v => +v.toFixed(2);
  const grad = cor => `linear-gradient(90deg,${S.map((p,j)=>`${cor(p)} ${pc(j ? x[j]+1.5 : 0)}%,${cor(p)} ${pc(j<S.length-1 ? x[j+1]-1.5 : 100)}%`).join(",")})`;
  const claro = grad(p=>p.fut ? "var(--p-cinza-4)" : `color-mix(in srgb,${C(p)} 34%,var(--p-branco))`), cheio = grad(p=>p.fut ? "var(--p-cinza-4)" : p.sd ? `color-mix(in srgb,${C(p)} 34%,var(--p-branco))` : C(p));
  const t0 = m.b[0], t1 = m.b[m.b.length-1], esq = (m.prev && Z-hj<9) || hj>92, marcas = [];
  const dts = !cel && m.mc.length;   // F1487 · as datas exatas ocupam o lugar dos anos
  if(!cel && !dts){ const vao = t1-t0, passo = vao<=120 ? 1 : vao<=600 ? 3 : vao<=1500 ? 6 : 12, ini = ltcIso(t0); let ult = -9;
    for(let a = +ini.slice(0,4), q = 0; ; q += passo){ const d = `${a+Math.floor(q/12)}-${String(q%12+1).padStart(2,"0")}-01`, n = ltcDia(d); if(n>=t1) break; if(n<=t0) continue;
      const v = ltcX(m, n); if(v<3 || v-ult<9 || v>Z-(m.prev?6:3) || (esq ? v>hj-10 && v<hj+4 : v>hj-5 && v<hj+10)) continue;
      ult = v; marcas.push(`<span class="ltc-m" style="left:${pc(v)}%"></span><span class="ltc-t" style="left:${pc(v)}%">${passo===12 ? d.slice(0,4) : ltcMes(d)}</span>`); }
    if(m.prev) marcas.push(`<span class="ltc-t ltc-prev${Z>85 ? " ltc-dir" : ""}" style="left:${pc(Z)}%">previsão ${ltcMes(m.prev)}</span>`); }
  let uv = -9; const pontos = m.atos.map(a=>{ const v = ltcX(m, ltcDia(a.d)); if(v-uv<(cel?3:1.8)) return ""; uv = v;   // atos no mesmo lugar viram um ponto; o quadro diz cada um
    return `<span class="ltc-e" style="left:${pc(v)}%;--fc:${ltcCor(a).c}"></span>`; }).join("");
  const nomes = S.map((p,j)=>{ const f = LTC_FASE[p.f], cls = `ltc-b${p.fut ? " ltc-v" : ""}${p.at ? " ltc-a" : ""}${p.par ? " ltc-par" : ""}${p.sd || p.al ? " ltc-cf" : ""}${f.n.length>8 ? " ltc-lg" : f.a ? " ltc-md" : ""}`, pos = `left:${pc(x[j])}%;width:${pc(x[j+1]-x[j])}%;--fc:${f.c};--ft:${f.t}`;
    const ab = f.a ? `<span class="ltc-ab" data-a="${f.a}" aria-hidden="true"></span>` : "";
    // F1500 · a etapa do cadastro pode estar atrasada: a dica da fase atual diz o mesmo que o "hoje"
    return bt[p.f] ? bt[p.f].replace(/ title="[^"]*/, t=>p.f===m.fat && (m.ag || m.velha) ? ` title="${f.n}${m.ag ? `: ${esc(minusc1(m.ag.t))}` : ""}` : t).replace(/ title="[^"]*/, t=>/ jn-and"/.test(bt[p.f]) && p.f!=="escritorio" ? t+". Clique de novo para voltar às anotações do Escritório" : t).replace('class="', `data-f="${p.f}" class="${cls} `).replace(/ style="[^"]*"/, "").replace("<button ", `<button style="${pos}" `).replace("</button>", ab+"</button>")
      : `<span class="${cls}" style="${pos}"><span class="jn-txt">${f.n}</span>${ab}</span>`; });
  return nomes[0]+`<span class="ltc-r ltc-r0" style="background:${claro}"></span><span class="ltc-r ltc-r1" style="--corte:inset(0 ${pc(100-hj)}% 0 0);background:${cheio}"></span>${marcas.join("")}${nomes.slice(1).join("")}${pontos}${ltcFrente(m)}<span class="ltc-c" hidden></span><span class="ltc-pino" style="left:${pc(hj)}%"${m.ag ? ` role="img" aria-label="Hoje: ${esc(m.ag.t)}"` : ""}>${LTC_PIN}</span>${dts ? `<ltc-datas><svg aria-hidden="true"></svg>${m.mc.map((a,i)=>ltcRotulo(m, a, i)).join("")}<span class="ltc-fx ltc-fh" data-x="${pc(hj)}">${m.enc ? "fim" : "hoje"}</span>${m.prev && !(m.pr && m.pr.dcb>m.ref) ? `<span class="ltc-fx" data-x="${pc(Z)}">previsão<br>${ltcMes(m.prev)}</span>` : ""}</ltc-datas>` : `<span class="ltc-h${esq ? " ltc-esq" : ""}" style="left:${pc(hj)}%">${m.enc ? "fim" : "hoje"}</span>`}<span class="ltc-l"></span>`;
}
// F1550 · a segunda linha: o benefício ativo no INSS, da implantação à DCB, sob a linha do caso; cheia até hoje, clara até a DCB
function ltcFrente(m){
  if(!m.pr || m.cel) return "";
  const i = m.S.findIndex(p=>p.f==="implantacao" && !p.fut), a = m.pr.ini ? ltcX(m, ltcDia(m.pr.ini)) : i>=0 ? m.x[i] : ltcX(m, Math.min(ltcDia(m.pr.abre), ltcDia(m.ref))), b = ltcX(m, ltcDia(m.pr.dcb)), h = Math.min(b, m.hj), c = LTC_FASE.inss.c;
  return `<span class="ltc-fr" style="left:${a.toFixed(2)}%;width:${(b-a).toFixed(2)}%;background:linear-gradient(90deg,${c} ${b>a ? (100*(h-a)/(b-a)).toFixed(1) : 100}%,color-mix(in srgb,${c} 34%,var(--p-branco)) 0)" title="Benefício ativo no INSS. ${esc(m.pr.t)}"></span><span class="ltc-dcb" style="left:${b.toFixed(2)}%"></span>`;
}
// F1487 · o rótulo da data; com o documento no CRM é botão e abre em nova aba
function ltcRotulo(m, a, i){   // a fase clicada tem todas as suas datas à vista
  const dt = `${a.d.slice(8,10)}/${a.d.slice(5,7)}/${a.d.slice(2,4)}`, c = ltcCor(a), t = `${a.n}: ${fmtBarra(a.d)}`, est = `class="ltc-d"${a.fr && a.d>m.ref ? " data-fu" : ""} data-i="${i}" data-p="${m.sel===(a.cu ? "implantacao" : a.f) ? -1 : a.pr}" data-x="${+ltcX(m, ltcDia(a.d)).toFixed(2)}" style="--fc:${c.c};--ft:${c.t}"`, tx = `<span>${esc(a.s)}</span><b>${dt}</b>`;
  return a.doc ? `<button type="button" ${est} title="${esc(t)}. Abrir o documento em nova aba" aria-label="${esc(t)}. Abrir o documento em nova aba" onclick="${a.doc.startsWith("crps:") ? `abrirDecisao('${esc(a.doc.slice(5))}')` : `abrirAnexo('${esc(a.doc)}')`}">${tx}</button>` : `<span ${est} title="${esc(t)}. O documento não está no CRM">${tx}</span>`;
}
// cada rótulo o mais perto possível do seu ponto, sem encostar no vizinho, com um fio até a linha. Se não couberem todos, sai primeiro o de
// menor peso (perícia, embargos), que segue legível pelo cursor
function ltcArruma(el){
  const W = el.clientWidth; if(!W) return;
  let l, fx, fim;
  for(const mn of [false, true]){ el.classList.toggle("mn", mn);   // 12px; sem largura para todas, 10px
  const q = [...el.querySelectorAll(".ltc-d,.ltc-fx")].map(e=>{ e.hidden = false; return {e, w:e.offsetWidth+8, c:e.dataset.x*W/100, fx:e.classList.contains("ltc-fx") || "fu" in e.dataset, p:+e.dataset.p}; });
  fx = q.filter(x=>x.fx).sort((a,b)=>b.e.classList.contains("ltc-fh")-a.e.classList.contains("ltc-fh") || a.c-b.c).map(x=>({...x, l:Math.max(0, Math.min(W-x.w+8, x.c-x.w/2+4))})); fim = fx.length ? fx[0].l-8 : W; l = q.filter(x=>!x.fx).sort((a,b)=>a.c-b.c);
  if(l.reduce((s,x)=>s+x.w, 0)<=fim+8) break; }
  let fio = ""; const liga = (x, v) => { const m = v+(x.w-8)/2; fio += `<path d="M${m.toFixed(1)} 24V26L${x.c.toFixed(1)} 30V33" style="stroke:${x.e.style.getPropertyValue("--fc")}"/>`; };
  fx.reduce((v,x,i)=>{ if(i && x.l<v){ if(v+x.w-8>W) x.e.hidden = true; else x.l = v; } x.e.style.left = x.l+"px"; if(!x.e.hidden && "fu" in x.e.dataset) liga(x, x.l); return x.e.hidden ? v : x.l+x.w; }, 0);   // F1550 · depois de "hoje": a perícia da prorrogação e a DCB, em ordem
  while(l.reduce((s,x)=>s+x.w, 0)>fim+8 && l.length){ const pior = Math.max(...l.map(x=>x.p)), i = l.findLastIndex(x=>x.p===pior); l[i].e.hidden = true; l.splice(i, 1); }
  // blocos: os que se encostam andam juntos, na média das posições desejadas
  let B = []; for(const x of l){ B.push({q:[x], s:x.c-x.w/2, w:x.w}); for(;;){ const b = B[B.length-1], a = B[B.length-2]; b.l = Math.max(0, Math.min(fim+8-b.w, b.s/b.q.length));
    if(!a || a.l+a.w<=b.l) break; a.s += b.s-b.q.length*a.w; a.w += b.w; a.q.push(...b.q); B.pop(); } }
  for(const b of B){ let v = b.l; for(const x of b.q){ x.e.style.left = v+"px"; liga(x, v); v += x.w; } }
  el.querySelector("svg").innerHTML = fio;
}
customElements.define("ltc-datas", class extends HTMLElement{ connectedCallback(){ this.ro = new ResizeObserver(()=>ltcArruma(this)); this.ro.observe(this); } disconnectedCallback(){ this.ro.disconnect(); } });
function linhaTempoCaso(k){
  const m = modeloTempo(k, false); if(!m) return "";
  const chave = k.id+":pc", nova = !ltcM[chave]; ltcM[chave] = m;
  // F670c · cada fase do processo é o botão que abre o seu cartão (decisão do Paulo, 21.11)
  const so = faixaSoFases(k), bt = {};
  (so.match(/<button role="tab"[\s\S]*?<\/button>/g)||[]).forEach(b=>{ const q = /trVerFase\('[^']*','(\w+)'\)/.exec(b); if(q) bt[q[1]] = b; });
  const resto = so.replace(/<button role="tab"[\s\S]*?<\/button>/g, "");
  const s = m.S.findIndex(p=>p.f===ltcSel[k.id]), q = s<0 ? ltcAgora(m) : ltcDaFase(m, s); m.sel = ltcSel[k.id];
  const ltc = `<div class="ltc jn-l${nova ? " ltc-nova" : ""}" aria-label="Linha do tempo do caso"><div class="ltc-i" title="${esc(q.t||"")}" style="--ft:${LTC_FASE[q.f].t}"><b>${esc(q.a)}</b><span>${esc(q.b)}</span><span${q.al ? ' class="al"' : ""}>${esc(q.c)}</span></div><div class="ltc-p${m.mc.length ? " ltc-dt" : ""}" data-ltc="${chave}" role="group" aria-label="Fases do caso">${ltcPista(m, bt)}</div></div>`;
  // a linha do tempo ocupa o lugar da fila das fases, dentro da mesma faixa
  return resto ? resto.replace(/<div class="jn-l"[^>]*>[\s\S]*?<\/div>/, ()=>ltc).replace('class="tr-so-fases ', 'class="tr-so-fases ltc-faixa ') : `<section class="ltc-faixa">${ltc}</section>`;
}
// no celular, a linha do tempo é a própria barra dos andamentos; sem lugar para um cartão que existe, fica a barra de antes
function linhaTempoCel(k, menu){
  const bt = {}, FASE = {inss:"inss", crps:"conselho", cnj:"judicial"};
  const bs = menu.match(/<button[\s\S]*?<\/button>/g)||[], tudo = bs[bs.length-1];
  bs.forEach(b=>{ const q = /irSubAba\('(\w+)'\)/.exec(b); if(q && FASE[q[1]]) bt[FASE[q[1]]] = b.replace(/>([^<]*)<\/button>/, '><span class="jn-txt">$1</span></button>'); });
  if(!Object.keys(bt).length) return menu;   // F680 · o Escritório é nome na linha, sem botão: o toque em Casos volta a ele
  const m = modeloTempo(k, true); if(!m || Object.keys(bt).some(f=>!m.S.some(p=>p.f===f))) return menu;
  const chave = k.id+":cel", nova = !ltcM[chave]; ltcM[chave] = m;
  return `<div class="sub-menu menu-andamentos ltc-cel ltc-p${nova ? " ltc-nova" : ""}" data-ltc="${chave}" role="group" aria-label="Linha do tempo do caso">${ltcPista(m, bt)}${tudo}</div>${m.mc.length ? `<div class="ltc-fita" role="group" aria-label="Datas do caso">${m.mc.map((a,i)=>ltcRotulo(m, a, i)).join("")}</div>` : ""}`;
}
// o cursor, o dedo e o teclado leem a linha; ao sair, o quadro volta ao estado atual
{
  const mod = P => P && ltcM[P.dataset.ltc]; let arr = null, viu = null, volta = 0;
  const diz = (P, q) => { const I = P.parentElement.querySelector(".ltc-i"), L = P.querySelector(".ltc-l"), C = P.querySelector(".ltc-c"), t = q.fut ? "var(--p-cinza-28)" : LTC_FASE[q.f].t;
    if(I){ I.style.setProperty("--ft", t); [q.a,q.b,q.c].forEach((s,i)=>I.children[i].textContent = s); I.children[2].classList.toggle("al", !!q.al); I.classList.toggle("ltc-hoje", !!q.hoje); I.title = q.t||""; }
    L.style.setProperty("--ft", t); L.textContent = q.l || ""; P.classList.toggle("ltc-vendo", !!q.l);
    C.hidden = q.v==null; if(q.v!=null) C.style.left = q.v+"%";
    P.querySelectorAll(".ltc-b").forEach((b,j)=>b.classList.toggle("ltc-on", j===q.j)); viu = q.l ? P : null; };
  const solta = () => { clearTimeout(volta); const P = viu, m = mod(P); viu = null; if(!m || !P.isConnected) return;
    const s = m.cel ? -1 : m.S.findIndex(p=>p.f===ltcSel[m.id]); diz(P, s<0 ? ltcAgora(m) : {...ltcDaFase(m, s), l:"", j:-1}); };
  const noHoje = (P, cx, cy) => { if(!mod(P).ag) return false; const n = P.querySelector(".ltc-fh,.ltc-h"), r = n && n.getBoundingClientRect();
    return Math.abs(cx - P.querySelector(".ltc-pino").getBoundingClientRect().left)<=14 || !!r && cx>=r.left && cx<=r.right && cy>=r.top && cy<=r.bottom; };
  const ponto = (P, cx, cy) => { const r = P.getBoundingClientRect(); diz(P, noHoje(P, cx, cy) ? ltcHoje(mod(P)) : ltcDoPonto(mod(P), Math.max(0, Math.min(100, 100*(cx-r.left)/r.width)), r.width)); };
  const marco = (P, r) => { const m = mod(P), a = m.mc[r.dataset.i]; diz(P, {f:a.f, j:m.S.findIndex(p=>p.f===a.f), v:+r.dataset.x, a:fmtBarra(a.d), b:a.n, c:a.doc ? "clique abre o documento" : "sem documento no CRM", l:""}); viu = P; };
  const pista = e => { const P = e.target.closest && e.target.closest(".ltc-p"); return mod(P) ? P : null; };
  document.addEventListener("pointerdown", e=>{ const P = pista(e); arr = P ? {P, x:e.clientX, id:e.pointerId, foi:false} : null; });
  document.addEventListener("pointermove", e=>{
    if(arr){ if(!arr.foi && Math.abs(e.clientX-arr.x)>5){ arr.foi = true; try{ arr.P.setPointerCapture(arr.id); }catch(_){} } if(arr.foi){ clearTimeout(volta); ponto(arr.P, e.clientX, e.clientY); } return; }
    if(e.pointerType!=="mouse") return;
    const P = pista(e), r = P && e.target.closest(".ltc-d"); if(r) marco(P, r); else if(P) ponto(P, e.clientX, e.clientY); else if(viu && !viu.contains(document.activeElement)) solta(); });
  const fim = e => { if(arr && arr.foi && e.pointerType!=="mouse"){ clearTimeout(volta); volta = setTimeout(solta, 3500); } if(arr && !arr.foi) arr = null; else if(arr) setTimeout(()=>{ arr = null; }, 0); };
  document.addEventListener("pointerup", fim); document.addEventListener("pointercancel", ()=>{ arr = null; });
  document.addEventListener("click", e=>{
    if(arr && arr.foi){ e.preventDefault(); e.stopPropagation(); return; }   // arrastar lê a linha, não abre o cartão
    const P = pista(e), b = P && e.target.closest(".ltc-b"); if(!b) return;
    const m = mod(P), j = [...P.querySelectorAll(".ltc-b")].indexOf(b), ch = P.dataset.ltc;
    if(!m.cel){ if(b.matches(".jn-and:not([data-f=escritorio])")){ e.preventDefault(); e.stopPropagation(); ltcSel = {}; trVerFase(m.id, "escritorio"); }   // F1497 · o segundo clique na fase volta às anotações
      else if(b.dataset.f) ltcSel = {[m.id]:b.dataset.f}; return; }
    // no celular o toque abre o cartão e diz a duração da fase por 3,5 segundos, na linha já redesenhada
    setTimeout(()=>{ const N = [...document.querySelectorAll(".ltc-cel")].find(x=>x.dataset.ltc===ch), n = mod(N); if(!n) return;
      diz(N, noHoje(N, e.clientX, e.clientY) ? ltcHoje(n) : ltcDaFase(n, j)); clearTimeout(volta); volta = setTimeout(solta, 3500); }, 60);
  }, true);
  document.addEventListener("focusin", e=>{ const b = e.target.closest && e.target.closest(".ltc .ltc-b"), P = b && pista(e); if(P && b.matches(":focus-visible")) diz(P, ltcDaFase(mod(P), [...P.querySelectorAll(".ltc-b")].indexOf(b))); });
  document.addEventListener("focusin", e=>{ const r = e.target.closest && e.target.closest(".ltc .ltc-d"), P = r && pista(e); if(P && r.matches(":focus-visible")) marco(P, r); });
  document.addEventListener("focusout", e=>{ if(pista(e) && viu) solta(); });
}
