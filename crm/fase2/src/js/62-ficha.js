// ══════════════════════════════════════════════════════════════════════════
// F1505 · RETIFICAÇÃO DO PPP E ENTREGA DO LTCAT: carta e procuração no gerador de documentos (pedido do Paulo, 27.12.2026)
// ══════════════════════════════════════════════════════════════════════════
// Etapa 1 do fluxo: as duas folhas entram como abas do gerador (56-ficha.js), ao lado dos documentos que o cliente assina.
// Os dados da empresa e os pontos do PPP ficam em clientes.campos.ppp; a folha só sai sem lacuna (sem colchete, sem realce).
// A qualificação segue a régua do escritório (F23): sem RG, embora o modelo Word o traga.
const DOCS_PPP = ["ppp_carta","ppp_proc"];
// cada ponto do PPP: campo, o que pedir (sempre conforme o laudo) e o exemplo do "como está"
const PPP_VICIOS = [
  ["agente","15.3 Fator de risco","Omite o agente presente na atividade ou no setor","Incluir o agente e os períodos de exposição, conforme o laudo"],
  ["ruido_nen","15.4 Intensidade (ruído)","Valor em dB(A), sem identificar a grandeza","Nível de Exposição Normalizado (NEN) apurado no laudo"],
  ["epi_desc","15.4 Intensidade (desconto do EPI)","Valor já reduzido pela atenuação do protetor","Valor da exposição no ambiente, sem o desconto do EPI"],
  ["tecnica","15.5 Técnica utilizada","“Dosimetria”, “leitura instantânea”, “decibelímetro” ou “quantitativa”","Norma seguida no laudo: NHO-01 da FUNDACENTRO, com o NEN no campo 15.4, ou NR-15, Anexo 1, com a jornada medida"],
  ["epi_ca","15.7 e 15.8 EPI e CA","EPI eficaz “S”, sem número do CA ou com CA vencido no período","Número do CA de cada EPI entregue, ou “N”"],
  ["setor","13.3 e 14.2 Setor e atividades","Descrição genérica","Setor e tarefas efetivas, conforme o laudo"],
  ["responsavel","Responsável pelos registros ambientais","Ausente no período","Nome, conselho de classe e período do profissional legalmente habilitado"],
  ["cadastro","Dados cadastrais","Dado incorreto","Dado correto, conforme o documento"],
  // F1580 · o PPP eletrônico entregue com os campos vazios e a cópia ilegível ou cortada
  ["em_branco","Preenchimento do PPP","Formulário entregue sem período, agente nem responsável preenchidos","Preencher todos os campos, conforme o laudo"],
  ["legivel","Legibilidade do PPP","Campo ilegível ou cortado na cópia entregue","Nova via legível e completa"],
];
const PPP_RUIDO = ["ruido_nen","epi_desc","tecnica"];
const PPP_CAMPOS = [["razao","Razão social da empresa"],["cnpj","CNPJ"],["endereco","Endereço completo da empresa"],["email","E-mail da empresa"],
  ["setor_ac","A/C (setor)"],["admissao","Admissão"],["saida","Saída (data ou “até hoje”)"],["funcao","Função"],["ppp_data","PPP emitido em"],["prova","Prova do agente (opcional)"]];
const pppDe = c => ((c && c.campos)||{}).ppp || {};
const fmtCnpj = v => { const d = soDig(v||""); return d.length===14 ? d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5") : (v||""); };

DOCS_ESCRITORIO.ppp_carta = {rot:"Retificação do PPP", titulo:"SOLICITAÇÃO DE RETIFICAÇÃO DE PPP", texto:
`A/C <PPP_SETOR>
<PPP_EMPRESA>, CNPJ nº <PPP_CNPJ>
<PPP_EMP_END>

<NOMESEGURADO>, brasileiro(a), <ESTADOCIVIL>, <PROFISSAO>, inscrito(a) no CPF nº <CPF>, residente e domiciliado(a) <ENDERECO>, <BAIRRO>, na cidade de <CIDADE>, Estado de <ESTADO>, CEP <CEP>, trabalhou nessa empresa de <PPP_ADM> <PPP_SAI>, na função de <PPP_FUNCAO>. Por seu advogado, com procuração anexa, solicita a retificação do Perfil Profissiográfico Previdenciário (PPP) emitido em <PPP_DATA> e a entrega do Laudo Técnico das Condições Ambientais do Trabalho (LTCAT), com fundamento no art. 58, §§ 1º e 4º, da Lei 8.213/91, no art. 68, §§ 8º e 10, do Decreto 3.048/99 e nos arts. 281, § 6º, e 284, § 5º, II, da Instrução Normativa PRES/INSS 128/2022.

<PPP_CORPO>

<DATAEXTENSO>

____________________________
Paulo Roberto Tercini Filho
OAB/SP 331.110

____________________________
<NOMESEGURADO>
CPF <CPF>

Recebido por: ______________________________   Data: ____/____/______`};

DOCS_ESCRITORIO.ppp_proc = {rot:"Procuração PPP e LTCAT", titulo:"PROCURAÇÃO", texto:
`SOLICITAÇÃO E RETIFICAÇÃO DE PPP E LTCAT

OUTORGANTE: ${QUALIF}.

OUTORGADOS: PAULO ROBERTO TERCINI FILHO, inscrito na OAB/SP sob o nº 331.110; MARCOS HENRIQUE DE PÁDUA AMORIM, inscrito na OAB/SP sob o nº 464.306; e AMANDA CRISTIANE CARNEIRO GARCEZ, inscrita na OAB/SP sob o nº 511.528, todos com escritório profissional na Rua Rui Barbosa, nº 663, Centro, na cidade de Monte Alto, Estado de São Paulo, CEP 15910-000.

PODERES: específicos para representar o(a) outorgante, em conjunto ou isoladamente, perante <PPP_EMPRESA>, CNPJ <PPP_CNPJ>, suas filiais e sucessoras, o administrador judicial, se houver, e o prestador responsável pelos laudos e registros ambientais da empresa, podendo:
a) solicitar, receber e retirar o Perfil Profissiográfico Previdenciário (PPP) e o Laudo Técnico das Condições Ambientais do Trabalho (LTCAT), inclusive de períodos anteriores;
b) solicitar a retificação das informações do PPP e a emissão de novo formulário;
c) solicitar e receber os demais documentos sobre as condições ambientais do trabalho, a ficha de entrega de equipamentos de proteção individual, a ficha de registro de empregado e as declarações sobre alteração do ambiente de trabalho ou sobre a inexistência de laudo;
d) protocolar pedidos em meio físico ou eletrônico, prestar informações, assinar recibos e receber as respostas, inclusive por e-mail; e
e) substabelecer, com ou sem reserva de iguais poderes.

O(a) outorgante autoriza a entrega aos outorgados dos documentos acima, com os seus dados pessoais e funcionais, para a instrução de pedido previdenciário e das ações dele decorrentes.

<DATAEXTENSO>

________________________________________
<NOMESEGURADO>`};

// os marcadores da empresa e do vínculo, para preencherModeloDoc (37-casos.js)
GD_MARCA.push("<PPP_SETOR>","<PPP_EMPRESA>","<PPP_CNPJ>","<PPP_EMP_END>","<PPP_ADM>","<PPP_SAI>","<PPP_FUNCAO>","<PPP_DATA>");
function pppMapa(c, lac){
  const p = pppDe(c), v = k => (p[k]||"").trim() || lac;
  const sai = (p.saida||"").trim();
  return {"<PPP_SETOR>": (p.setor_ac||"").trim() || "Recursos Humanos e Segurança do Trabalho",
    "<PPP_EMPRESA>": (p.razao||"").trim() ? p.razao.trim().toLocaleUpperCase("pt-BR") : lac, "<PPP_CNPJ>": p.cnpj ? fmtCnpj(p.cnpj) : lac,
    "<PPP_EMP_END>": [(p.endereco||"").trim() || lac, (p.email||"").trim()].filter(Boolean).join(" · "),
    "<PPP_ADM>": v("admissao"), "<PPP_SAI>": !sai ? `a ${lac}` : /^até/i.test(sai) ? sai : `a ${sai}`,
    "<PPP_FUNCAO>": v("funcao"), "<PPP_DATA>": v("ppp_data"), "<PPP_CORPO>": pppCorpo(c, lac)};
}
// o corpo da carta numera as seções pelo que entra: sem ponto marcado, a carta pede só o LTCAT e a declaração
function pppCorpo(c, lac){
  const p = pppDe(c), vs = PPP_VICIOS.filter(([k])=>(p.vicios||{})[k]), sec = [];
  if(vs.length){
    const linhas = vs.map(([k,campo])=>{ const x = p.vicios[k]; return `| ${campo} | ${(x.esta||"").trim()||lac} | ${(x.deve||"").trim()||lac}`; });
    const ruido = vs.some(([k])=>PPP_RUIDO.includes(k)) ? "\n\nA metodologia de avaliação é a da FUNDACENTRO, quando existente (art. 68, § 12, do Decreto 3.048/99), e o NEN é a grandeza exigida para o ruído desde 01/01/2004 (art. 292, IV, da IN 128/2022). A falta da norma ou da grandeza é motivo de recusa do período pelo INSS, ainda que a exposição tenha ocorrido." : "";
    sec.push(["DA RETIFICAÇÃO DO PPP", `O PPP reproduz as informações do laudo técnico. O documento entregue ao segurado contém os pontos abaixo, que a empresa deve corrigir conforme o laudo.\n\n|# Campo do PPP | Como está | Como deve constar\n${linhas.join("\n")}${ruido}`]);
  }
  sec.push(["DA ENTREGA DO LTCAT", "O segurado solicita a cópia do LTCAT que serviu de base ao PPP, com as medições do setor em que trabalhou. Se não houver laudo de algum período, solicita declaração escrita da empresa, com a indicação do período sem laudo."]);
  sec.push(["DA DECLARAÇÃO SOBRE O AMBIENTE DE TRABALHO", "Se o laudo tiver data diversa do período trabalhado, solicita-se que o campo “Observações” do PPP informe se houve ou não alteração no ambiente de trabalho ou em sua organização, em leiaute, máquinas, equipamentos e proteção coletiva. Essa informação expressa permite que o INSS aceite o laudo de outra época (art. 279 da IN 128/2022)."]);
  const email = (dadosAdvogados().EMAIL_ESCRITORIO||"").trim();
  sec.push(["DO PRAZO E DA RESPOSTA", `Solicita-se a resposta por escrito em 30 dias, contados do recebimento, com a entrega dos documentos ou com o motivo da recusa, ${email ? `pelo e-mail ${email} ou ` : ""}no endereço do rodapé. A empresa que não mantém laudo atualizado ou que emite documento em desacordo com ele está sujeita à multa do art. 133 da Lei 8.213/91 (art. 58, § 3º).\n\nEm caso de recusa ou de falta de resposta, o pedido será apresentado à Justiça do Trabalho, perante a qual a pretensão de entrega e de retificação do PPP não prescreve (Tema 132 do Tribunal Superior do Trabalho).`]);
  const anexos = ["procuração com poderes para solicitar PPP e LTCAT","documento de identidade","páginas da CTPS com o vínculo","PPP atual",(p.prova||"").trim()].filter(Boolean);
  return sec.map(([t,x],i)=>`${i+1}. ${t}\n\n${x}`).join("\n\n")
    + `\n\nAnexos: ${anexos.slice(0,-1).join(", ")} e ${anexos.slice(-1)}.`;
}
// o que falta para a carta ou a procuração saírem sem lacuna
function pppFalta(c, chave){
  const p = pppDe(c), f = [];
  if(!(p.razao||"").trim()) f.push("razão social da empresa");
  if(soDig(p.cnpj||"").length!==14) f.push("CNPJ");
  if(chave!=="ppp_carta") return f;
  [["endereco","endereço da empresa"],["admissao","admissão"],["saida","saída"],["funcao","função"],["ppp_data","data do PPP"]]
    .forEach(([k,r])=>{ if(!(p[k]||"").trim()) f.push(r); });
  PPP_VICIOS.forEach(([k,campo])=>{ const x = (p.vicios||{})[k]; if(x && (!(x.esta||"").trim() || !(x.deve||"").trim())) f.push(`ponto ${campo}`); });
  return f;
}
// os campos da empresa e, na carta, os pontos do PPP; o ponto marcado já vem com o pedido "conforme o laudo", editável
function pppCampos(c, chave){
  const p = pppDe(c), vic = p.vicios||{};
  const precisa = chave==="ppp_carta" ? ["razao","cnpj","endereco","admissao","saida","funcao","ppp_data"] : ["razao","cnpj"];
  const inp = (k, rot) => `<label class="gd-c${precisa.includes(k) && (k==="cnpj" ? soDig(p.cnpj||"").length!==14 : !(p[k]||"").trim()) ? " gd-falta" : ""}"><span>${esc(rot)}</span><input data-gd="ppp_${k}" value="${esc(k==="cnpj" ? fmtCnpj(p[k]) : (p[k]||""))}"></label>`;
  const so = chave==="ppp_carta" ? PPP_CAMPOS : PPP_CAMPOS.slice(0,2);
  const pontos = chave!=="ppp_carta" ? "" : `<p class="gd-esp">Pontos do PPP a corrigir <span class="meio-sub">(o pedido é sempre conforme o laudo)</span></p>
    ${PPP_VICIOS.map(([k,campo,esta,deve])=>{ const x = vic[k]; return `<div class="ppp-v"><label class="ppp-chk"><input type="checkbox" data-gd="ppp_v_${k}"${x?" checked":""}> ${esc(campo)}</label>
      ${x ? `<label class="gd-c${!(x.esta||"").trim()?" gd-falta":""}"><span>Como está</span><textarea rows="2" class="ppp-tx" data-gd="ppp_e_${k}" placeholder="${esc(esta)}">${esc(x.esta||"")}</textarea></label>
      <label class="gd-c"><span>Como deve constar</span><textarea rows="2" class="ppp-tx" data-gd="ppp_d_${k}">${esc(x.deve||deve)}</textarea></label>` : ""}</div>`; }).join("")}
    <p class="meio-sub">A lei não fixa prazo para a retificação: os 30 dias são o prazo que o escritório pede. Até 13/10/1996 não se exige o responsável pelos registros ambientais, salvo ruído; até 03/12/1998 não se exige a informação de EPI (IN 128/2022, art. 281, § 4º-A).</p>`;
  const vs = pppVinculos(c);
  const vinc = vs.length ? `<label class="gd-c gd-larga"><span>Vínculo do CNIS</span><select data-gd="ppp_vinc"><option value="">Escolha a empresa</option>
      ${vs.map(v=>`<option value="${v.seq}"${String(p.vinculo_seq)===String(v.seq)?" selected":""}>${esc(v.origem||"Empregador")} · ${esc(v.inicio)} a ${esc(v.fim||"hoje")}${v.iean ? " · exposição informada" : ""}</option>`).join("")}</select></label>`
    : `<p class="meio-sub">Sem CNIS carregado: preencha a empresa à mão.</p>`;
  const sv = vs.find(v=>String(v.seq)===String(p.vinculo_seq)), semFim = sv && !sv.fim && !(p.saida||"").trim()
    ? `<p class="meio-sub gd-faltam ruim">O CNIS não traz a saída nem remuneração recente: confira na CTPS.</p>` : "";
  const antes = _gd.trId ? pontos : "", depois = _gd.trId ? "" : pontos;   // com o PPP ao lado, os erros vêm primeiro
  return `${antes}<p class="gd-esp">Empresa${chave==="ppp_carta" ? " e vínculo" : ""}</p>${vinc}${semFim}${so.map(([k,r])=>inp(k,r)).join("")}${pppEmpresaHtml(c)}${chave==="ppp_carta" ? pppConfHtml(c) + depois + (_pppEmp && !_pppEmp.erro && !_pppEmp.carregando ? pppEnvioHtml(c) : "") : ""}`;
}
// F1505 · os vínculos de empregado do CNIS carregado; os com exposição informada pelo empregador (IEAN) vêm primeiro
function pppVinculos(c){
  const g = typeof cnisDe==="function" ? cnisDe(c) : null;
  return ((g||{}).vinculos||[]).filter(v=>v.tipo!=="Benefício" && v.inicio && soDig(v.codigo||"").length===14)
    .map(v=>({...v, iean:(v.indicadores||[]).some(i=>/^IEAN/.test(String(i)))})).sort((a,b)=>b.iean - a.iean);
}
// sem data de fim, "até hoje" apenas com remuneração nos últimos 3 meses: a saída pode só não ter sido informada ao CNIS
function pppAtivo(v){
  const m = String(v.ultRemun||"").match(/^(\d{2})\/(\d{4})$/); if(!m) return false;
  const h = new Date(hoje()+"T12:00:00"), meses = (h.getFullYear() - +m[2])*12 + (h.getMonth()+1 - +m[1]);
  return meses <= 3;
}
async function pppGravar(campo, el){
  const c = D.cliPorId.get(_gd.cliId); if(!c) return;
  const antes = JSON.parse(JSON.stringify(pppDe(c))), p = JSON.parse(JSON.stringify(antes)), vic = p.vicios = p.vicios||{};
  const m = campo.match(/^ppp_([ved])_(\w+)$/), val = (el.value||"").trim();
  if(campo.startsWith("ppp_emp_")){ const e = pppEmpresa(antes.cnpj, antes.razao); return e && pppPatch("ppp_empresas", e.id, {[campo.slice(8)]: val || null}, "Empresa atualizada"); }
  if(campo==="ppp_vinc"){
    const v = pppVinculos(c).find(x=>String(x.seq)===el.value); if(!v) return;
    Object.assign(p, {vinculo_seq:v.seq, razao:v.origem||"", cnpj:soDig(v.codigo), admissao:v.inicio, saida:v.fim || (pppAtivo(v) ? "até hoje" : "")});
  } else if(m){
    const [, t, k] = m, base = PPP_VICIOS.find(x=>x[0]===k);
    if(t==="v"){ if(el.checked) vic[k] = {esta:"", deve:base[3]}; else delete vic[k]; }
    else if(vic[k]) vic[k][t==="e" ? "esta" : "deve"] = val;
  } else {
    const k = campo.slice(4);
    if(k==="cnpj" && val && soDig(val).length!==14) return aviso("O CNPJ tem 14 dígitos");
    p[k] = k==="cnpj" ? soDig(val) : val;
  }
  const e = pppEmpresa(p.cnpj, p.razao);   // F1509 · endereço e e-mail vazios vêm do cadastro da empresa
  if(e && !(p.endereco||"").trim() && e.endereco) p.endereco = e.endereco;
  if(e && !(p.email||"").trim() && pppEmailDe(e)) p.email = pppEmailDe(e);
  if(JSON.stringify(p)===JSON.stringify(antes) || !await gravarCamposCli(c, {ppp:p})) return;
  gdDepois("Dado do PPP guardado", ()=>gravarCamposCli(c, {ppp:antes}));
}

// F1509 · etapa 2: empresas e canais de contato. A empresa se acha pela raiz do CNPJ (8 dígitos), que vale para as filiais.
const PPP_TIPO = {email:"E-mail", maos:"Entrega em mãos", ar:"Correio com AR", cartorio:"Cartório", administrador:"Administrador judicial", cliente:"Pelo cliente"};
const PPP_SIT = {ativa:"Ativa", falida:"Falida", sucedida:"Sucedida por outra", encerrada:"Encerrada"};
let _pppEmp = null;
let _pppProm = null;
function pppCarregar(){
  if(_pppProm) return _pppProm;
  _pppEmp = {emp:[], can:[], ped:[], carregando:true};   // a busca sai uma vez; sem a tabela, a aba segue sem canais
  return _pppProm = Promise.all([todas("ppp_empresas","select=*"), todas("ppp_canais","select=*&order=criado_em"), todas("ppp_pedidos","select=*&order=criado_em")])
    .then(([emp, can, ped])=>Object.assign(_pppEmp, {emp, can, ped}), ()=>{ _pppEmp.erro = true; })
    .then(()=>{ _pppEmp.carregando = false; gdRefazer(); ppaSlots(); document.querySelectorAll(".bt-especial").forEach(el=>{ const k = D.casoPorId.get(el.dataset.caso); if(k) el.outerHTML = botaoEspecial(k); }); });
}
// sem CNPJ no cadastro, a empresa se acha pela primeira palavra da razão social
const pppPalavra = t => (semAcento(String(t||"")).toUpperCase().match(/[A-Z]{4,}/)||[""])[0];
function pppEmpresa(cnpj, razao){
  const r = soDig(cnpj||"").slice(0,8); if(r.length!==8 || !_pppEmp) return null;
  const nome = ` ${semAcento(String(razao||"")).toUpperCase()} `;
  return _pppEmp.emp.find(e=>(e.cnpj||"").slice(0,8)===r)
    || _pppEmp.emp.find(e=>!e.cnpj && pppPalavra(e.razao) && nome.includes(` ${pppPalavra(e.razao)} `)) || null;
}
const pppEmailDe = e => ((_pppEmp ? _pppEmp.can : []).find(x=>x.empresa_id===e.id && x.situacao!=="invalido" && x.tipo==="email")||{}).endereco || "";
function pppEmpresaHtml(c){
  const p = pppDe(c);
  if(soDig(p.cnpj||"").length!==14) return "";
  if(!_pppEmp || _pppEmp.carregando){ pppCarregar(); return `<p class="meio-sub">Procurando a empresa no cadastro de canais…</p>`; }
  if(_pppEmp.erro) return "";
  const e = pppEmpresa(p.cnpj, p.razao);
  if(!e) return `<p class="gd-esp">Canais da empresa</p><p class="meio-sub">Empresa sem cadastro de canais.</p>
    <button type="button" class="btn-mini" onclick="pppAcao('cadastrar')">Cadastrar empresa</button>`;
  const cs = _pppEmp.can.filter(x=>x.empresa_id===e.id).sort((a,b)=>(a.situacao==="invalido")-(b.situacao==="invalido"));
  const estado = x => x.situacao==="invalido" ? "Inválido: não usar" : x.situacao==="valido" ? `Confirmado em ${fmtBarra(x.confirmado_em)}`
    : `A confirmar no próximo envio${x.confirmado_em ? ` (informado em ${fmtBarra(x.confirmado_em)})` : ""}`;
  const aviso = e.situacao==="falida" ? `Massa falida: o pedido vai ao administrador judicial${e.sucessora ? ` (${esc(e.sucessora)})` : ""}.`
    : e.situacao==="sucedida" ? `Empresa sucedida: o pedido vai à sucessora${e.sucessora ? ` (${esc(e.sucessora)})` : ""}.`
    : e.situacao==="encerrada" ? "Empresa encerrada: confirme quem guarda os documentos antes do envio." : "";
  return `<p class="gd-esp">Canais da empresa</p>${aviso ? `<p class="meio-sub gd-faltam ruim">${aviso}</p>` : ""}
    <div class="gd-par"><label class="gd-c"><span>Situação da empresa</span><select data-gd="ppp_emp_situacao">${Object.entries(PPP_SIT).map(([k,r])=>`<option value="${k}"${e.situacao===k?" selected":""}>${r}</option>`).join("")}</select></label>
      <label class="gd-c"><span>Sucessora ou administrador</span><input data-gd="ppp_emp_sucessora" value="${esc(e.sucessora||"")}"></label></div>
    <ul class="ppp-canais">${cs.map(x=>`<li class="${x.situacao==="invalido" ? "ppp-inv" : ""}"><b>${esc(PPP_TIPO[x.tipo]||x.tipo)}</b>${x.endereco ? ` · ${esc(x.endereco)}` : ""}
      ${x.documentos ? `<br><span class="meio-sub">Exige: ${esc(x.documentos)}</span>` : ""}<br><span class="meio-sub">${estado(x)}${x.obs ? ` · ${esc(x.obs)}` : ""}</span>
      ${x.situacao!=="invalido" ? `<br><button type="button" class="btn-mini" onclick="pppAcao('confirmar','${x.id}')">Confirmado hoje</button> <button type="button" class="btn-mini" onclick="pppAcao('invalido','${x.id}')">Inválido</button>` : ""}</li>`).join("")
      || `<li class="meio-sub">Nenhum canal cadastrado.</li>`}</ul>
    <div class="gd-par"><label class="gd-c"><span>Novo canal</span><select id="ppp-n-tipo">${Object.entries(PPP_TIPO).map(([k,r])=>`<option value="${k}">${r}</option>`).join("")}</select></label>
      <label class="gd-c"><span>E-mail, endereço ou contato</span><input id="ppp-n-end"></label></div>
    <div class="gd-par"><label class="gd-c"><span>Documentos exigidos</span><input id="ppp-n-docs"></label>
      <label class="gd-c"><span>&nbsp;</span><button type="button" class="btn-mini" onclick="pppAcao('canal')">Adicionar canal</button></label></div>`;
}
// grava na tabela com Desfazer; a cópia local acompanha, para a tela não esperar nova busca
async function pppPatch(tab, id, novo, msg){
  const x = (tab==="ppp_empresas" ? _pppEmp.emp : _pppEmp.can).find(r=>r.id===id); if(!x) return;
  const antes = Object.fromEntries(Object.keys(novo).map(k=>[k, x[k] ?? null]));
  const grava = async v => { await api(`/rest/v1/${tab}?id=eq.${id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify(v)}); Object.assign(x, v); };
  try { await grava(novo); } catch(e){ return aviso("Não foi possível guardar: tente de novo"); }
  gdDepois(msg, ()=>grava(antes));
}
async function pppInsere(tab, linha, msg){
  let r;
  try { [r] = await api(`/rest/v1/${tab}`, {method:"POST", headers:{Prefer:"return=representation"}, body:JSON.stringify(linha)}); } catch(e){ return aviso("Não foi possível guardar: tente de novo"); }
  const lista = tab==="ppp_empresas" ? _pppEmp.emp : _pppEmp.can; lista.push(r);
  gdDepois(msg, async()=>{ await api(`/rest/v1/${tab}?id=eq.${r.id}`, {method:"DELETE"}); lista.splice(lista.indexOf(r), 1); });
}
async function pppAcao(acao, id){
  const c = D.cliPorId.get(_gd.cliId); if(!c || !_pppEmp) return;
  const p = pppDe(c), e = pppEmpresa(p.cnpj, p.razao);
  if(acao==="cadastrar") return pppInsere("ppp_empresas", {razao:(p.razao||"").trim() || "Empresa", cnpj:soDig(p.cnpj), endereco:(p.endereco||"").trim() || null}, "Empresa cadastrada");
  if(acao==="confirmar") return pppPatch("ppp_canais", id, {situacao:"valido", confirmado_em:hoje()}, "Canal confirmado hoje");
  if(acao==="invalido") return pppPatch("ppp_canais", id, {situacao:"invalido"}, "Canal marcado como inválido");
  if(acao==="canal" && e){
    const v = idv => (document.getElementById(idv).value||"").trim();
    if(!v("ppp-n-end")) return aviso("Informe o e-mail, o endereço ou o contato do canal");
    return pppInsere("ppp_canais", {empresa_id:e.id, tipo:v("ppp-n-tipo"), endereco:v("ppp-n-end"), documentos:v("ppp-n-docs") || null}, "Canal adicionado");
  }
}

// F1511 · etapa 3: conferência automática do PPP do dossiê, e-mail com botões de copiar, envio com prova, cobranças e desfecho.
// O CRM nunca envia: o advogado copia assunto, destinatário e texto para o próprio e-mail e registra aqui o envio.
const PPP_FORMA = ["email","maos","ar","cartorio","administrador"];
const PPP_PED = {rascunho:"Rascunho", enviado:"Enviado", recebido:"Recebido", respondido:"Respondido", recusado:"Recusado", sem_resposta:"Sem resposta"};
const PPP_FIM = {corrigido:["PPP corrigido","Confira o PPP novo antes de usar. Leve-o ao INSS antes da ação: o PPP juntado apenas em juízo pode deslocar os efeitos financeiros para a citação (Tema 1124/STJ)."],
  sem_laudo:["Sem laudo","Mantenha a declaração da empresa sobre a falta de laudo no requerimento e nos autos."],
  recusa:["Recusa","Cabe ação na Justiça do Trabalho para a entrega e a retificação do PPP (Tema 132/TST)."],
  silencio:["Sem resposta","Cabe ação na Justiça do Trabalho para a entrega e a retificação do PPP (Tema 132/TST)."]};
let _pppSug = [];
// o PPP do dossiê da mesma empresa (raiz do CNPJ): ruído sem NEN depois de 2004, responsável ausente e períodos sem PPP
function pppConferir(c){
  const p = pppDe(c), raiz = soDig(p.cnpj||"").slice(0,8);
  const out = typeof pppConfAnalise==="function" ? pppConfAnalise(c.id, raiz.length===8 ? raiz : "") : [];   // F1580 · em branco e conferência do PPP lido pela IA
  if(raiz.length!==8 || typeof fontesDoDossie!=="function") return out;
  const ppps = fontesDoDossie(c.id).ppps.filter(x=>soDig(x.cnpj||"").slice(0,8)===raiz); if(!ppps.length) return out;   // sem PPP no dossiê, nada a conferir
  const rs = ppps.flatMap(x=>x.riscos||[]), depois = (r, iso) => (isoBr(r.fim||"") || hoje()) > iso;
  const semNen = rs.filter(r=>r.db!=null && r.nen===false && depois(r, "2004-01-01"));
  if(semNen.length) out.push(["ruido_nen", `Ruído de ${semNen.map(r=>`${String(r.db).replace(".", ",")} dB(A) de ${r.ini||"?"} a ${r.fim||"hoje"}`).join("; ")}, sem NEN`]);
  if(ppps.some(x=>x.resp==="nao") && rs.some(r=>depois(r, "1996-10-13") || r.db!=null)) out.push(["responsavel", "Sem responsável pelos registros ambientais no período"]);
  const g = typeof cnisDe==="function" ? cnisDe(c) : null;
  (typeof lacunasPpp==="function" ? lacunasPpp(g, ppps) : []).filter(l=>l.raiz===raiz)
    .forEach(l=>out.push(["agente", `Sem fator de risco de ${ivsTxt(l.falta)}, período com exposição informada ao CNIS`]));
  return out;
}
const pppTemPpp = c => { const r = soDig(pppDe(c).cnpj||"").slice(0,8); return r.length===8 && typeof fontesDoDossie==="function" && fontesDoDossie(c.id).ppps.some(x=>soDig(x.cnpj||"").slice(0,8)===r); };
function pppConfHtml(c){
  _pppSug = pppConferir(c); const vic = pppDe(c).vicios||{};
  const v = pppVinculos(c).find(x=>String(x.seq)===String(pppDe(c).vinculo_seq)), falida = v && /FALID/i.test(semAcento(v.origem||"").toUpperCase());
  if(!_pppSug.length && !falida) return `<p class="meio-sub">Conferência automática: ${pppTemPpp(c) ? "nenhum vício encontrado no PPP do dossiê desta empresa" : "sem PPP desta empresa no dossiê; marque os pontos à mão"}.</p>`;
  return `<p class="gd-esp">Conferência automática <span class="meio-sub">(PPP do dossiê)</span></p><ul class="ppp-canais ppp-conf">
    ${_pppSug.map(([k,t],i)=>`<li>${esc(t)}${vic[k] ? ` <span class="meio-sub">· marcado</span>` : ` <button type="button" class="btn-mini" onclick="pppMarcar(${i})">Marcar</button>`}</li>`).join("")}
    ${falida ? `<li>O CNIS indica empresa falida: marque a situação “Falida” e envie ao administrador judicial.</li>` : ""}</ul>`;
}
async function pppMarcar(i){
  const c = D.cliPorId.get(_gd.cliId), s = _pppSug[i]; if(!c || !s) return;
  const antes = JSON.parse(JSON.stringify(pppDe(c))), p = JSON.parse(JSON.stringify(antes)), base = PPP_VICIOS.find(x=>x[0]===s[0]);
  (p.vicios = p.vicios||{})[s[0]] = {esta:s[2]||s[1], deve:s[3]||base[3]};   // a carta leva o "como está" do PPP, sem o texto interno
  if(!await gravarCamposCli(c, {ppp:p})) return;
  gdDepois("Ponto marcado", ()=>gravarCamposCli(c, {ppp:antes}));
}
// assunto e texto do e-mail, como o Paulo redigiu (27.12.2026)
function pppEmail(c){
  const p = pppDe(c), nome = (c.nome||"").toLocaleUpperCase("pt-BR"), sai = (p.saida||"").trim();
  return {assunto:`Solicitação de retificação de PPP e cópia do LTCAT: ${nome}`,
    texto:`Prezados,\n\nRepresento ${nome}, que trabalhou nessa empresa de ${p.admissao||"[data]"} ${/^até/i.test(sai) ? sai : `a ${sai||"[data]"}`}, na função de ${p.funcao||"[função]"}.\n\nEncaminho a solicitação de retificação do Perfil Profissiográfico Previdenciário (PPP) e de entrega da cópia do Laudo Técnico das Condições Ambientais do Trabalho (LTCAT), com a procuração e os documentos do segurado.\n\nPeço a confirmação do recebimento desta mensagem e a resposta por escrito em 30 dias. Se outro setor for o responsável, peço a indicação do contato.\n\nAtenciosamente,\nPaulo Roberto Tercini Filho\nOAB/SP 331.110`};
}
// o destinatário do pedido: na massa falida, o administrador judicial; o endereço marcado como inválido não se usa
function pppDestino(c){
  const p = pppDe(c), e = pppEmpresa(p.cnpj, p.razao), cs = e ? _pppEmp.can.filter(x=>x.empresa_id===e.id && /@/.test(x.endereco||"")) : [];
  const bom = t => (cs.find(x=>x.tipo===t && x.situacao!=="invalido")||{}).endereco, meu = (p.email||"").trim();
  return (e && e.situacao==="falida" && bom("administrador")) || (!cs.some(x=>x.situacao==="invalido" && x.endereco===meu) && meu) || bom("email") || "";
}
// abre o programa de e-mail com destinatário, assunto e texto; o CRM não envia, e o link de e-mail não leva anexo
async function pppEmailAbrir(){
  const c = D.cliPorId.get(_gd.cliId); if(!c) return;
  await pppCarregar();
  const p = pppDe(c), falta = [["admissao","admissão"],["saida","saída"],["funcao","função"]].filter(([k])=>!(p[k]||"").trim()).map(x=>x[1]);
  if(falta.length) return aviso(`Antes do e-mail, preencha: ${falta.join(", ")}`);
  const para = pppDestino(c), m = pppEmail(c), e = pppEmpresa(p.cnpj, p.razao);
  const a = Object.assign(document.createElement("a"), {href:`mailto:${encodeURIComponent(para).replace(/%40/g, "@")}?subject=${encodeURIComponent(m.assunto)}&body=${encodeURIComponent(m.texto.replace(/\n/g, "\r\n"))}`});
  document.body.append(a); a.click(); a.remove();
  aviso(!para ? "Sem e-mail da empresa no cadastro: preencha o destinatário. Anexe a carta e a procuração em PDF."
    : `E-mail para ${para}. Anexe a carta e a procuração em PDF.${e && e.situacao==="falida" ? " Massa falida: confira se é o endereço do administrador judicial." : ""}`, !para);
}
function pppCopiar(qual){
  const c = D.cliPorId.get(_gd.cliId); if(!c) return;
  const t = qual==="para" ? pppDestino(c) : pppEmail(c)[qual];
  if(!t) return aviso("Sem e-mail da empresa: cadastre um canal");
  navigator.clipboard.writeText(t).then(()=>aviso("Copiado", false), ()=>aviso("Não foi possível copiar", true));
}
// o bloco do envio, na aba da carta: e-mail para copiar e o registro do envio com a prova
function pppEnvioHtml(c){
  const p = pppDe(c), e = pppEmpresa(p.cnpj, p.razao); if(!e) return "";
  const forma = e.situacao==="falida" ? "administrador" : "email";
  return `<p class="gd-esp">E-mail à empresa <span class="meio-sub">(o botão E-mail abre a mensagem pronta; anexe a carta e a procuração em PDF; se nada abrir, copie os dados abaixo)</span></p>
    <div class="ppa-ind"><button type="button" class="btn-mini" onclick="pppCopiar('para')">Copiar destinatário</button>
      <button type="button" class="btn-mini" onclick="pppCopiar('assunto')">Copiar assunto</button>
      <button type="button" class="btn-mini" onclick="pppCopiar('texto')">Copiar texto</button></div>
    <p class="gd-esp">Envio do pedido</p>
    <div class="gd-par"><label class="gd-c"><span>Forma</span><select id="ppp-f-forma">${PPP_FORMA.map(k=>`<option value="${k}"${k===forma?" selected":""}>${PPP_TIPO[k]}</option>`).join("")}</select></label>
      <label class="gd-c"><span>Data do envio</span><input id="ppp-f-data" type="date" value="${hoje()}"></label></div>
    <label class="gd-c gd-larga"><span>Prova do envio (obrigatória)</span><input id="ppp-f-prova" placeholder="E-mail enviado, recibo assinado, código do AR ou protocolo do cartório"></label>
    <p class="meio-sub">A lei não fixa prazo: o escritório pede resposta em 30 dias. O registro cria as cobranças de 10 e 30 dias para o responsável pelo caso.</p>
    <button type="button" class="btn-mini forte" onclick="pppRegistrar()">Registrar envio</button>`;
}
async function pppRegistrar(){
  const c = D.cliPorId.get(_gd.cliId); if(!c || !_pppEmp) return;
  const p = pppDe(c), e = pppEmpresa(p.cnpj, p.razao), v = id => (document.getElementById(id).value||"").trim();
  const forma = v("ppp-f-forma"), data = v("ppp-f-data"), prova = v("ppp-f-prova");
  if(!e) return aviso("Cadastre a empresa antes do envio");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(data)) return aviso("Informe a data do envio");
  if(!prova) return aviso("Informe a prova do envio");
  const k = (D.casosDoCliente.get(c.id)||[]).find(x=>x.id===_gd.casoId) || (D.casosDoCliente.get(c.id)||[]).find(x=>x.fase!=="encerrado" && !ehPreCaso(x));
  const canal = _pppEmp.can.find(x=>x.empresa_id===e.id && x.tipo===forma && x.situacao!=="invalido");
  let ped, and;
  try{
    [ped] = await api(`/rest/v1/ppp_pedidos`, {method:"POST", headers:{Prefer:"return=representation"}, body:JSON.stringify({cliente_id:c.id, caso_id:k ? k.id : null,
      empresa_id:e.id, vicios:p.vicios||{}, situacao:"enviado", enviado_em:data, forma, canal_id:canal ? canal.id : null, prova, cobrar_em:somaDias(data, 30), criado_por:eu.id})});
    if(k){
      const quem = ((D.atrDoCaso && D.atrDoCaso.get(k.id)) || []).filter(Boolean); if(!quem.length) quem.push(eu.id);
      [and] = await api(`/rest/v1/andamentos`, {method:"POST", headers:{Prefer:"return=representation"}, body:JSON.stringify({caso_id:k.id, autor_id:eu.id, ao_todo:true,
        texto:`Pedido de retificação do PPP e entrega do LTCAT enviado a ${e.razao} em ${fmtBarra(data)} (${PPP_TIPO[forma]}). Prova: ${prova}. Cobrar a confirmação do recebimento em 10 dias e a resposta em 30 dias.`})});
      const ds = [somaDias(data, 10), somaDias(data, 30)].map(d=>d < hoje() ? hoje() : d);
      (await postTarefas(ds.flatMap(d=>quem.map(id=>({andamento_id:and.id, caso_id:k.id, colaborador_id:id, atribuido_por:eu.id, lembrar_em:d, natureza:"compromisso", caminho:"escrever"}))))).forEach(tarefaNaMemoria);
    }
  }catch(err){
    if(and) await api(`/rest/v1/andamentos?id=eq.${and.id}`, {method:"DELETE"}).catch(()=>{});
    if(ped) await api(`/rest/v1/ppp_pedidos?id=eq.${ped.id}`, {method:"DELETE"}).catch(()=>{});
    return aviso("Não foi possível registrar o envio: tente de novo");
  }
  (_pppEmp.ped = _pppEmp.ped||[]).push(ped);
  if(canal && canal.situacao!=="valido") api(`/rest/v1/ppp_canais?id=eq.${canal.id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({situacao:"valido", confirmado_em:data})}).then(()=>Object.assign(canal, {situacao:"valido", confirmado_em:data}), ()=>{});
  if(k) repintaExt(k);
  gdDepois(k ? "Envio registrado, com as cobranças de 10 e 30 dias" : "Envio registrado. Sem caso aberto: as cobranças ficam por conta do Anotar", async ()=>{
    if(and){ await api(`/rest/v1/andamentos?id=eq.${and.id}`, {method:"DELETE"}); D.tarefasPorCaso.set(k.id, (D.tarefasPorCaso.get(k.id)||[]).filter(t=>t.andamento_id!==and.id)); }
    await api(`/rest/v1/ppp_pedidos?id=eq.${ped.id}`, {method:"DELETE"}); _pppEmp.ped = _pppEmp.ped.filter(x=>x!==ped); if(k) repintaExt(k);
  });
}
// a linha do pedido no cartão Documentos do caso: situação, cobrança e desfecho; o botão abre a carta no gerador
function pppAbrir(cliId, casoId){ abrirGeradorDoc(cliId, "ppp_carta"); if(_gd) _gd.casoId = casoId; }
// o cartão aparece no caso de tempo especial, com PPP no dossiê, com vínculo de exposição informada (IEAN) ou com pedido registrado
function pppCartaoCaso(k){
  const mao = ppaMao(k); if(mao===false) return "";
  const c = D.cliPorId.get(k.cliente_id); if(!c) return "";
  if(!_pppEmp || _pppEmp.carregando){ pppCarregar(); return ""; }   // a busca termina e a linha entra no cartão Tempo especial (ppaSlots), sem repintar a ficha
  if(_pppEmp.erro) return "";
  const ps = _pppEmp.ped.filter(x=>x.cliente_id===k.cliente_id), nome = id => ((_pppEmp.emp.find(e=>e.id===id)||{}).razao) || "empresa";
  const especial = /especial/i.test(semAcento([k.beneficio, k.especie, k.titulo].join(" ")));
  if(!mao && !ppaEspecie(k) && !ps.some(x=>x.caso_id===k.id) && !ppaDocs(k).length) return "";   // F1580 · fora da aposentadoria e da revisão, só com PPP ou pedido do próprio caso
  const dossie = typeof fontesDoDossie==="function" && fontesDoDossie(c.id).ppps.length;
  if(!mao && !ps.length && !especial && !dossie && !pppVinculos(c).some(v=>v.iean)) return "";
  const linha = x => { const fim = x.desfecho && PPP_FIM[x.desfecho];
    return `<li><b>${esc(nome(x.empresa_id))}</b>: ${x.enviado_em ? `Enviado em ${fmtBarra(x.enviado_em)} (${esc(PPP_TIPO[x.forma]||"")})` : "Rascunho"}${x.situacao!=="enviado" && x.situacao!=="rascunho" ? ` · ${PPP_PED[x.situacao]||x.situacao}` : ""}${["enviado","recebido"].includes(x.situacao) && x.cobrar_em ? ` · resposta até ${fmtBarra(x.cobrar_em)}` : ""}
      ${fim ? `<br><span class="meio-sub">${esc(fim[0])}: ${esc(fim[1])}</span>` : `<br>${["recebido","respondido","recusado","sem_resposta"].filter(s=>s!==x.situacao).map(s=>`<button type="button" class="btn-mini" onclick="pppSituacao('${x.id}','${s}','${k.id}')">${PPP_PED[s]}</button>`).join(" ")}
        ${x.situacao!=="enviado" ? `<select aria-label="Desfecho do pedido" onchange="pppSituacao('${x.id}','','${k.id}',this.value)"><option value="">Desfecho</option>${Object.entries(PPP_FIM).map(([v,[r]])=>`<option value="${v}">${r}</option>`).join("")}</select>` : ""}`}
      <button type="button" class="btn-mini" onclick="excluirPedidoPpp('${x.id}','${k.id}')" title="Excluir o pedido registrado por engano">Excluir</button></li>`; };
  const vicio = !ps.length && especial && pppConferir(c).length;
  const u = ps.filter(x=>!x.desfecho), st = vicio ? "Falta pedir" : u.length ? (u.length>1 ? `${u.length} pedidos` : u[0].situacao==="enviado" && u[0].cobrar_em ? `Resposta até ${fmtBarra(u[0].cobrar_em)}` : PPP_PED[u[0].situacao]||"Rascunho") : ps.length ? "Encerrada" : "Sem pedido";
  return ppaLin("ret-" + k.id, "Retificação do PPP", st, vicio || u.some(x=>x.situacao==="enviado" && x.cobrar_em && x.cobrar_em<hoje()) ? "crit" : "", `<p><button type="button" class="btn-mini" onclick="pppAbrir('${k.cliente_id}','${k.id}')" title="Pedir retificação do PPP e entrega do LTCAT">Pedir</button></p>
    ${ps.length || vicio ? `<ul class="ppp-canais ppp-caso">${ps.map(linha).join("")}${vicio ? `<li class="ruim">PPP com vício e sem pedido de retificação registrado: peça a retificação antes da ação de tempo especial.</li>` : ""}</ul>` : `<p class="meio-sub">Nenhum pedido registrado.</p>`}`, "pcf-ppp");
}
async function pppSituacao(id, sit, casoId, desfecho){
  const x = ((_pppEmp||{}).ped||[]).find(r=>r.id===id), k = D.casoPorId.get(casoId); if(!x) return;
  const novo = desfecho ? {desfecho} : {situacao:sit}, antes = Object.fromEntries(Object.keys(novo).map(c=>[c, x[c] ?? null]));
  const grava = async v => { await api(`/rest/v1/ppp_pedidos?id=eq.${id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify(v)}); Object.assign(x, v); if(k) repintaExt(k); };
  try{ await grava(novo); }catch(e){ return aviso("Não foi possível guardar: tente de novo"); }
  avisoDesfazer(desfecho ? `Desfecho: ${PPP_FIM[desfecho][0]}` : `Pedido: ${PPP_PED[sit]}`, ()=>grava(antes), 30000);
}
