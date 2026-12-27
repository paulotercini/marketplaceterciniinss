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
      ${x ? `<label class="gd-c${!(x.esta||"").trim()?" gd-falta":""}"><span>Como está</span><input data-gd="ppp_e_${k}" value="${esc(x.esta||"")}" placeholder="${esc(esta)}"></label>
      <label class="gd-c"><span>Como deve constar</span><input data-gd="ppp_d_${k}" value="${esc(x.deve||deve)}"></label>` : ""}</div>`; }).join("")}
    <p class="meio-sub">A lei não fixa prazo para a retificação: os 30 dias são o prazo que o escritório pede. Até 13/10/1996 não se exige o responsável pelos registros ambientais, salvo ruído; até 03/12/1998 não se exige a informação de EPI (IN 128/2022, art. 281, § 4º-A).</p>`;
  const vs = pppVinculos(c);
  const vinc = vs.length ? `<label class="gd-c gd-larga"><span>Vínculo do CNIS</span><select data-gd="ppp_vinc"><option value="">Escolha a empresa</option>
      ${vs.map(v=>`<option value="${v.seq}"${String(p.vinculo_seq)===String(v.seq)?" selected":""}>${esc(v.origem||"Empregador")} · ${esc(v.inicio)} a ${esc(v.fim||"hoje")}${v.iean ? " · exposição informada" : ""}</option>`).join("")}</select></label>`
    : `<p class="meio-sub">Sem CNIS carregado: preencha a empresa à mão.</p>`;
  const sv = vs.find(v=>String(v.seq)===String(p.vinculo_seq)), semFim = sv && !sv.fim && !(p.saida||"").trim()
    ? `<p class="meio-sub gd-faltam ruim">O CNIS não traz a saída nem remuneração recente: confira na CTPS.</p>` : "";
  return `<p class="gd-esp">Empresa${chave==="ppp_carta" ? " e vínculo" : ""}</p>${vinc}${semFim}${so.map(([k,r])=>inp(k,r)).join("")}${pontos}`;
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
  if(JSON.stringify(p)===JSON.stringify(antes) || !await gravarCamposCli(c, {ppp:p})) return;
  gdDepois("Dado do PPP guardado", ()=>gravarCamposCli(c, {ppp:antes}));
}
