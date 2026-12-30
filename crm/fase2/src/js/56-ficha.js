// ══════════════════════════════════════════════════════════════════════════
// F1359 · GERADOR DE DOCUMENTOS COM PRÉVIA (pedido do Paulo, 18.12.2026)
// ══════════════════════════════════════════════════════════════════════════
// O documento do cartão Documentos abre num painel do CRM: campos à esquerda, a folha do escritório à direita, uma aba
// por documento. O campo grava no cadastro (com Desfazer) e a folha se refaz; o dado do cliente sai sublinhado só na
// prévia; a edição livre na folha vale só para aquele documento, e é ela que se imprime e se guarda em Documentos.
const GD_MARCA = ["<NOMESEGURADO>","<CPF>","<DATANASCIMENTO>","<ESTADOCIVIL>","<PROFISSAO>","<ENDERECO>","<BAIRRO>","<CIDADE>","<ESTADO>","<CEP>","<ESPECIE>","<DECL_NOME>","<DECL_CPF>"];
const GD_CSS = `.gd-dado{background:#fdf3c4;text-decoration:underline;text-decoration-color:#b08900}
  .gd-lac{background:#fbe0dc}section[contenteditable]:focus{outline:none}body{padding:12px 0}`;
let _gd = null;   // {cliId, chave, editado:{chave: html da folha editada}}

// lado = {trId, casoId}: a retificação aberta pelo quadro do PPP traz a página dele ao lado (67-ppp-analise.js)
function abrirGeradorDoc(cliId, chave, lado){
  const c = D.cliPorId.get(cliId); if(!c) return;
  const abas = lado ? DOCS_PPP : docsDaMateria(c, [...DOCS_FORMACAO, "ata", ...DOCS_PPP]);   // F1599 · fora do previdenciário, sem os papéis do INSS
  _gd = {cliId, chave: abas.includes(chave) || (chave==="b31_proc" || chave==="b31_contrato") && DOCS_ESCRITORIO[chave] ? chave : abas[0], editado:{}, ...lado};
  caixa(`<div class="gd${lado ? " gd-ppp" : ""}" role="dialog" aria-labelledby="gd-t">
    <h3 id="gd-t">${lado ? `<button type="button" class="btn-mini" onclick="pppQuadro('${lado.trId}','${lado.casoId}')" title="Voltar à posição por instância">Voltar ao PPP</button> Retificação do PPP de ` : "Documentos de "}${esc(c.nome||"")}</h3>
    <div class="gd-abas" role="tablist">${abas.map(ch=>`<button type="button" role="tab" class="gd-aba" data-gd-aba="${ch}">${esc(DOCS_ESCRITORIO[ch].rot)}</button>`).join("")}</div>
    <div class="gd-corpo">${lado ? ppaLadoHtml(ppaTr(lado.trId)) : ""}<div class="gd-campos" id="gd-campos"></div>
      <div class="gd-folha"><p class="gd-ed" id="gd-ed" hidden>A folha tem edição manual. <button type="button" class="btn-mini" onclick="gdRefazer(true)">Refazer</button> aplica o cadastro e descarta a edição.</p>
        <iframe id="gd-if" title="Prévia do documento" sandbox="allow-same-origin" srcdoc=""></iframe></div></div>
    <div class="gd-bts"><span class="gd-mais"><button type="button" class="btn-mini" onclick="baixarTodosFormacao('${c.id}')" title="Imprimir todos os documentos">Todos</button>
      ${modelosFormacao().map(m=>`<button type="button" class="btn-mini" onclick="gerarDocumento('${m.id}','${c.id}')" title="Modelo incluído">${esc(m.titulo)}</button>`).join("")}
      <button type="button" class="btn-mini" onclick="incluirModeloFormacao()" title="Enviar um novo modelo de documento">Incluir</button></span>
      <button type="button" class="btn-mini gd-ver" onclick="document.querySelector('.gd-folha').scrollIntoView({behavior:'smooth'})">Ver folha</button>
      <button type="button" class="btn-mini" id="gd-mail" hidden onclick="pppEmailAbrir()" title="Abrir o e-mail à empresa já preenchido">E-mail</button>
      <button type="button" class="btn-mini" onclick="gdSaida('zap')" title="Guardar e mandar pelo WhatsApp em PDF">WhatsApp</button>
      <button type="button" class="btn-mini" onclick="gdSaida('guardar')" title="Guardar a folha em Documentos, sem imprimir">Guardar</button>
      <button type="button" class="btn-rap forte" onclick="gdSaida('imprimir')" title="Imprimir e guardar em Documentos">Imprimir</button></div></div>`);
  document.querySelectorAll("[data-gd-aba]").forEach(b=>b.onclick=()=>{ gdLerFolha(); _gd.chave=b.dataset.gdAba; gdRefazer(); });
  gdRefazer();
}
// os campos que as peças usam, com o faltante em vermelho no alto; no contrato, a espécie e o ajuste de honorários
function gdCampos(c){
  const v = civilDe(c), falta = gdFalta(c), ks = D.casosDoCliente.get(c.id)||[], esp = especieDoContrato(c, ks);
  const inp = (campo, rot, val, o="") => `<label class="gd-c${!val && CAD_PRECISA.includes(campo==="logradouro" ? "endereco" : campo) ? " gd-falta" : ""}"><span>${rot}</span><input data-gd="${campo}" value="${esc(val||"")}" ${o}></label>`;
  const ec = CAD_CAMPOS.estado_civil;
  const contrato = ["contrato","termo"].includes(_gd.chave) ? `<p class="gd-esp">${variantePorEspecie(esp)==="outra" ? "Matéria" : "Espécie"}: <b>${esc(esp||"a definir")}</b> <span class="meio-sub">(vem do caso)</span></p>` : "";
  const fase = _gd.chave==="contrato" && variantePorEspecie(esp)==="incapacidade" ? `<label class="gd-c gd-larga"><span>Fase do contrato</span><select data-gd="contrato_fase">
      <option value="">INSS, recurso administrativo e judicial</option><option value="inss"${(c.campos||{}).contrato_fase==="inss"?" selected":""}>Só a fase do INSS (B31)</option></select></label>` : "";
  // F1599 · fora do previdenciário, os valores do contrato são os que o advogado informa aqui
  const hv = honorEstrutDe(c, esp) || {}, hin = (k, rot, tp, st) => `<label class="gd-c"><span>${rot}</span><input data-gd="hon_${k}" type="${tp}" ${st ? `min="0" step="${st}"` : ""} value="${esc(String(hv[k]??""))}"></label>`;
  const valores = _gd.chave==="contrato" && variantePorEspecie(esp)==="outra" ? `<p class="gd-esp">Honorários</p>
    <div class="gd-par">${hin("valor","Valor fixo (R$)","number","0.01")}${hin("pct","% do proveito econômico","number","0.5")}</div>
    <div class="gd-par">${hin("entrada","Entrada (R$)","number","0.01")}${hin("entrada_em","Data da entrada","date")}</div>
    <div class="gd-par">${hin("parcelas","Parcelas mensais (nº)","number","1")}${hin("primeira_em","1º vencimento","date")}</div>` : "";
  const ajuste = _gd.chave==="contrato" ? `<label class="gd-c gd-larga"><span>Ajuste de honorários (disposição expressa em contrário)</span>
      <textarea data-gd="ajuste" rows="3">${esc(honorAjusteDe(c, esp))}</textarea></label>` : "";
  const decl = (c.campos||{}).declarante || {};
  const terceiro = _gd.chave==="endereco" ? `<p class="gd-esp">Declarante: quem assina a declaração</p>
      <div class="gd-par">${inp("decl_nome","Nome do declarante",decl.nome)}${inp("decl_cpf","CPF do declarante",decl.cpf ? fmtCpf(decl.cpf) : "", 'inputmode="numeric"')}</div>` : "";
  const outros = _gd.chave==="termo" ? `<label class="gd-c gd-larga"><span>Outros serviços (sai marcado com X)</span>
      <input data-gd="termo_outros" value="${esc((c.campos||{}).termo_outros||"")}"></label>` : "";
  return `<p class="gd-faltam ${falta.length ? "ruim" : "bom"}">${falta.length ? `Faltam: ${esc(falta.join(", "))}` : "Cadastro completo"}</p>
    ${contrato}${valores}${DOCS_PPP.includes(_gd.chave) ? pppCampos(c, _gd.chave) + `<p class="gd-esp">Cliente</p>` : ""}
    ${inp("nome","Nome completo",c.nome)}
    <div class="gd-par">${inp("cpf","CPF",c.cpf ? fmtCpf(c.cpf) : "", 'inputmode="numeric"')}${inp("dn","Nascimento",dnIso(c.dn)||"", 'type="date"')}</div>
    <div class="gd-par"><label class="gd-c${!v.estado_civil ? " gd-falta" : ""}"><span>Estado civil</span><select data-gd="estado_civil"><option value="">—</option>
      ${ec.ops.map(([k,r])=>`<option value="${k}"${v.estado_civil===k?" selected":""}>${esc(r)}</option>`).join("")}</select></label>
      ${inp("profissao","Profissão",v.profissao)}</div>
    <div class="gd-par">${inp("cep","CEP",v.cep ? fmtCep(v.cep) : "", 'id="end-cep" inputmode="numeric"')}
      <label class="gd-c"><span>&nbsp;</span><button type="button" class="btn-mini" title="Pelo CEP digitado ou, sem CEP, pela rua" onclick="buscarCep('${c.id}', gdEndereco)">Buscar CEP</button></label></div>
    <span id="end-recado" class="meio-sub"></span>
    ${inp("logradouro","Rua",v.logradouro, 'id="end-logradouro"')}
    <div class="gd-par">${inp("numero","Número",v.numero, 'id="end-numero"')}${inp("complemento","Complemento",v.complemento, 'id="end-complemento"')}</div>
    <div class="gd-par">${inp("bairro","Bairro",v.bairro, 'id="end-bairro"')}${inp("cidade","Cidade",v.cidade, 'id="end-cidade"')}
      <label class="gd-c${!v.uf ? " gd-falta" : ""}"><span>UF</span><select data-gd="uf" id="end-uf"><option value="">UF</option>${UFS.map(u=>`<option${v.uf===u?" selected":""}>${u}</option>`).join("")}</select></label></div>
    ${fase}${ajuste}${outros}${terceiro}`;
}
// F1505 · nas abas do PPP, o que falta inclui a empresa, o vínculo e os pontos marcados
const gdFalta = c => [...faltaParaDocs(c), ...(DOCS_PPP.includes(_gd.chave) ? pppFalta(c, _gd.chave) : [])];
// repinta os campos e a folha da aba; a folha editada à mão só se refaz por pedido (Refazer)
function gdRefazer(descartar){
  if(!_gd) return;
  const c = D.cliPorId.get(_gd.cliId), box = document.getElementById("gd-campos"); if(!c || !box) return;
  if(descartar) delete _gd.editado[_gd.chave];
  document.querySelectorAll("[data-gd-aba]").forEach(b=>b.setAttribute("aria-selected", String(b.dataset.gdAba===_gd.chave)));
  document.getElementById("gd-mail").hidden = _gd.chave!=="ppp_carta";
  const topo = box.scrollTop; box.innerHTML = gdCampos(c); box.scrollTop = topo;
  box.querySelectorAll("[data-gd]").forEach(el=>el.onchange=()=>gdGravar(el.dataset.gd, el));
  const ed = _gd.editado[_gd.chave];
  document.getElementById("gd-ed").hidden = !ed;
  const ifr = document.getElementById("gd-if"), d = corpoDoDoc(_gd.chave, c, especieDoContrato(c, D.casosDoCliente.get(c.id)||[]), true);
  ifr.onload = () => {
    const doc = ifr.contentDocument, sec = doc && doc.querySelector("section"); if(!sec) return;
    doc.body.style.zoom = Math.min(1, (ifr.clientWidth - 8) / 820);   // a A4 inteira cabe na largura da prévia
    sec.addEventListener("input", ()=>{ _gd.editado[_gd.chave] = sec.innerHTML; document.getElementById("gd-ed").hidden = false; });
  };
  ifr.srcdoc = htmlImpressao(d.rot, ed ? `<section>${ed}</section>` : folhaDoc(d, c))
    .replace("<script>window.print()<\/script>", "").replace("</style>", GD_CSS + "</style>")
    .split("<section>").join('<section contenteditable="true" spellcheck="true">');
}
function gdLerFolha(){
  const sec = ((document.getElementById("gd-if")||{}).contentDocument||{}).querySelector?.("section");
  if(sec && _gd.editado[_gd.chave]) _gd.editado[_gd.chave] = sec.innerHTML;
}
async function gdGravar(campo, el){
  const c = D.cliPorId.get(_gd.cliId); if(!c) return;
  if(campo.startsWith("ppp_")) return pppGravar(campo, el);
  if(["cep","logradouro","numero","complemento","bairro","cidade","uf"].includes(campo)) return gdEndereco();
  let v = (el.value||"").trim();
  if(campo==="ajuste"){
    const esp = especieDoContrato(c, D.casosDoCliente.get(c.id)||[]), aj = {...(((c.campos||{}).honor_ajuste)||{})}, antes = {...aj};
    aj[variantePorEspecie(esp)] = v;
    if(!await gravarCamposCli(c, {honor_ajuste:aj})) return;
    return gdDepois("Ajuste de honorários guardado", ()=>gravarCamposCli(c, {honor_ajuste:antes}));
  }
  if(campo.startsWith("hon_")){
    const esp = especieDoContrato(c, D.casosDoCliente.get(c.id)||[]), vr = variantePorEspecie(esp), est = ((c.campos||{}).honor_estrut)||{}, antes = {...est};
    const k = campo.slice(4), h = {...(est[vr]||{}), outra:true};
    if(v && (el.type==="date" || +v>0)) h[k] = el.type==="date" ? v : +v; else delete h[k];
    if(h.pct>100) return aviso("O percentual não pode passar de 100%");
    if(h.valor && h.entrada>h.valor) return aviso("A entrada não pode passar do valor fixo");
    const novo = {...est, [vr]:h}; if(Object.keys(h).length===1) delete novo[vr];
    if(!await gravarCamposCli(c, {honor_estrut:novo})) return;
    return gdDepois("Honorários guardados", ()=>gravarCamposCli(c, {honor_estrut:antes}));
  }
  if(campo==="contrato_fase"){
    const antes = (c.campos||{}).contrato_fase || "";
    if(antes===v || !await gravarCamposCli(c, {contrato_fase:v})) return;
    return gdDepois("Fase do contrato guardada", ()=>gravarCamposCli(c, {contrato_fase:antes}));
  }
  if(campo==="termo_outros"){
    const antes = (c.campos||{}).termo_outros || "";
    if(antes===v || !await gravarCamposCli(c, {termo_outros:v})) return;
    return gdDepois("Outros serviços guardado", ()=>gravarCamposCli(c, {termo_outros:antes}));
  }
  if(campo==="decl_nome" || campo==="decl_cpf"){
    const antes = {...((c.campos||{}).declarante||{})}, k = campo.slice(5);
    if(k==="cpf"){ v = digitosCpf(v); if(v && v.length!==11) return aviso("O CPF tem 11 dígitos"); }
    if((antes[k]||"")===v || !await gravarCamposCli(c, {declarante:{...antes, [k]:v}})) return;
    return gdDepois("Declarante guardado", ()=>gravarCamposCli(c, {declarante:antes}));
  }
  if(campo==="cpf"){
    v = digitosCpf(v);
    if(v && v.length!==11) return aviso("O CPF tem 11 dígitos");
    const outro = v && D.clientes.find(x=>x.id!==c.id && digitosCpf(x.cpf)===v);
    if(outro) return aviso(`Esse CPF já é de ${outro.nome}: junte as fichas pela Identificação`);
  }
  if(campo==="dn") v = v ? v.slice(8,10)+v.slice(5,7)+v.slice(0,4) : "";   // o banco guarda DDMMAAAA
  if(campo==="nome" && !v) return aviso("O nome não pode ficar vazio");
  const antes = ["nome","cpf","dn"].includes(campo) ? (c[campo]||"") : valCli(c, campo);
  if(String(antes)===v) return;
  if(!await salvarCliCampo(c.id, campo, v)) return;
  if(campo==="dn") await lembretesDaIdade(c);
  if(campo==="nome" || campo==="cpf") reindexarCliente(c);
  gdDepois(`${({nome:"Nome",cpf:"CPF",dn:"Nascimento"})[campo] || (CAD_CAMPOS[campo]||{}).rot || campo} guardado`,
    async()=>{ await salvarCliCampo(c.id, campo, antes); if(campo==="dn") await lembretesDaIdade(c); if(campo==="nome" || campo==="cpf") reindexarCliente(c); });
}
async function gdEndereco(){
  const c = D.cliPorId.get(_gd.cliId); if(!c) return;
  const val = id => ((document.getElementById(id)||{}).value||"").trim(), v = civilDe(c);
  const ch = ["logradouro","numero","complemento","bairro","cidade","uf","cep"];
  const dados = {logradouro:val("end-logradouro"), numero:val("end-numero"), complemento:val("end-complemento"),
    bairro:val("end-bairro"), cidade:val("end-cidade"), uf:val("end-uf"), cep:soDig(val("end-cep"))};
  if(dados.cep && dados.cep.length!==8) return aviso("O CEP tem 8 dígitos");
  const antes = Object.fromEntries(ch.map(k=>[k, v[k]||""]));
  if(ch.every(k=>String(antes[k])===dados[k])) return;
  if(!await gravarEnderecoCli(c.id, dados)) return aviso("Não foi possível guardar o endereço — tente de novo");
  gdDepois("Endereço guardado", ()=>gravarEnderecoCli(c.id, antes));
}
// toda gravação refaz a folha e oferece Desfazer, que volta o cadastro e a folha
function gdDepois(msg, voltar){
  avisoDesfazer(msg, async()=>{ await voltar(); gdRefazer(); repintarFicha(); });
  gdRefazer(); repintarFicha();
}
// a folha que sai é a da tela: a editada à mão, ou a do cadastro, sem o sublinhado da prévia
async function gdSaida(modo){
  const c = D.cliPorId.get(_gd.cliId); if(!c) return;
  gdLerFolha();
  const d = corpoDoDoc(_gd.chave, c, especieDoContrato(c, D.casosDoCliente.get(c.id)||[]));
  const ed = _gd.editado[_gd.chave], falta = faltaParaDocs(c);
  // F1505 · a carta e a procuração do PPP não saem com lacuna: a lista do que falta vem antes
  const fp = DOCS_PPP.includes(_gd.chave) ? pppFalta(c, _gd.chave) : [];
  if(fp.length) return aviso(`Antes de gerar, preencha: ${fp.join(", ")}`);
  const folha = ed ? `<section>${ed.replace(/<span class="gd-(?:dado|lac)">([^<]*)<\/span>/g, "$1")}</section>` : folhaDoc(d, c);
  const titulo = `${d.rot} — ${c.nome}`;
  if(modo==="imprimir"){ janelaImpressao(titulo, folha); registrarDocGerado(c.id, [d.rot], falta); }
  const an = await guardarDocGerado(c.id, [d.rot], htmlImpressao(titulo, folha), falta);
  if(!an) return;
  if(modo==="guardar") aviso(`${d.rot} guardado em Documentos`, false);
  if(modo==="zap") docAoZap(an.id);
}
