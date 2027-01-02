// F250e · a agenda Completa junta as três: os dias de todos, os eventos sem repetir (o almoço é de todos) e as vagas de cada um
const PROFS_AGENDA = ["paulo", "marcos", "amanda"];
async function carregarCompleta(){
  await Promise.all(PROFS_AGENDA.map(pr=>carregarAgenda(pr)));
  return juntarCompleta();
}
// F250g · junta o que já está guardado, sem ir ao Google: a Completa abre na hora quando as três já carregaram
function juntarCompleta(){
  const partes = PROFS_AGENDA.map(pr=>agq.cache[pr]).filter(Boolean);
  if(!partes.length){ if(agq.prof==="todos") agq.disp = null; return null; }
  const dias = juntarDias(partes);
  agq.cache.todos = {...partes[0], profissional:"todos", dias, alerta:null};
  if(agq.prof==="todos" && !agq.mes){ agq.disp = agq.cache.todos;
    if(!agq.sel || !dias.some(d=>d.data===agq.sel)) agq.sel = (dias.find(d=>!d.bloqueado)||dias[0]||{}).data || null; }
  return agq.cache.todos;
}
// F1033 · a Completa por mês (pedido do Paulo, 03.12.2026): todos os dias do mês escolhido, e os meses seguintes pelas setas
const MESES_AQ = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
const mesAtualAq = () => hoje().slice(0,7);
const mesSomar = (m, n) => { const d = new Date(+m.slice(0,4), +m.slice(5,7)-1+n, 1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; };
async function carregarMes(mes){
  const desde = mes===mesAtualAq() ? hoje() : mes+"-01";
  // shortcut: 23 dias úteis do Marcos e da Amanda e 5 quartas do Paulo cobrem um mês; o Apps Script limita a 30
  const rs = await Promise.all(PROFS_AGENDA.map(pr=>agendaApi("disponibilidade", {profissional:pr, desde, dias: pr==="paulo" ? 5 : 23})));
  if(agq.mes!==mes) return;
  const doMes = rs.map(r=>({...r, dias:r.dias.filter(d=>d.data.startsWith(mes))}));
  agq.mesPor = Object.fromEntries(PROFS_AGENDA.map((pr, i)=>[pr, doMes[i]]));
  agq.disp = {...doMes[0], profissional:"todos", dias:juntarDias(doMes.filter(r=>r.dias.length)), alerta:null};
  if(!agq.disp.dias.some(d=>d.data===agq.sel)) agq.sel = (agq.disp.dias.find(d=>!d.bloqueado)||agq.disp.dias[0]||{}).data || null;
}
async function irMesAgenda(n){
  // dos próximos dias, a seta › abre o mês corrente inteiro; voltar antes do mês corrente devolve os próximos dias
  const alvo = n===0 ? null : agq.mes ? mesSomar(agq.mes, n) : (n>0 ? mesAtualAq() : null);
  agq.mes = alvo && alvo >= mesAtualAq() ? alvo : null;
  if(!agq.mes){ juntarCompleta(); pintarAgenda(); return; }
  document.getElementById("conteudo-meio").innerHTML = esqueletoLista(8);
  try{ await carregarMes(agq.mes); }catch(e){ agq.erro = e; agq.mes = null; juntarCompleta(); }
  if(visao==="agendaq") pintarAgenda();
}
function navMesAgenda(r){
  if(agq.prof!=="todos") return "";
  const m = agq.mes;
  return `<div class="aq-nav" role="group" aria-label="Mês da agenda Completa">
    <span class="bgrupo"><button type="button" onclick="irMesAgenda(-1)" ${agq.mes?"":"disabled"} aria-label="mês anterior">‹</button><button type="button" onclick="irMesAgenda(1)" aria-label="${m?"próximo mês":"mês inteiro"}">›</button></span>
    <b>${m ? `${MESES_AQ[+m.slice(5,7)-1]} de ${m.slice(0,4)}` : "Próximos dias"}</b>
    ${agq.mes?`<button class="btn-mini" onclick="irMesAgenda(0)">Próximos dias</button>`:""}
    ${r.dias.length?"":`<span>Nenhum dia de atendimento neste mês.</span>`}</div>`;
}
function juntarDias(partes){
  const datas = [...new Set(partes.flatMap(r=>r.dias.map(d=>d.data)))].sort();
  const dias = datas.map(data=>{
    const ds = partes.map(r=>({r, d:r.dias.find(x=>x.data===data)})).filter(x=>x.d);
    const vistos = new Set(), eventos = [];
    ds.forEach(({r, d})=>(d.eventos||[]).forEach(e=>{ if(vistos.has(e.id)) return; vistos.add(e.id);
      eventos.push({...e, profissional: e.profissional || ((e.atendimento||e.vaga) ? r.profissional : null)}); }));
    const livres = {"001":[], "002":[]};
    ds.forEach(({r, d})=>["001","002"].forEach(t=>(d.livres[t]||[]).forEach(s=>livres[t].push({...s, profissional:s.profissional||r.profissional}))));
    return {data, diaSemana:ds[0].d.diaSemana, limite:null, bloqueado:ds.every(x=>x.d.bloqueado), lotado:false,
      atendimentos:ds.reduce((n, x)=>n + (x.d.atendimentos||0), 0), eventos, livres, reservas:[], janelas:ds[0].d.janelas};
  });
  return dias;
}
// F250g · com a agenda aberta, as dos outros profissionais carregam em segundo plano: trocar de Paulo para Marcos ou Amanda fica imediato
function preCarregarAgendas(){ PROFS_AGENDA.filter(pr=>pr!==agq.prof && !agq.cache[pr] && !agq.carregando[pr]).forEach(pr=>carregarAgenda(pr).catch(()=>{})); }
function nomeProf(id){ if(id==="todos") return "Completa"; const l = ((agq.disp||agq.cache.paulo||{}).profissionais)||[]; return (l.find(x=>x.id===id)||{}).nome || (id ? id[0].toUpperCase()+id.slice(1) : ""); }
function tratamentoProf(id){ const l = ((agq.disp||agq.cache.paulo||{}).profissionais)||[]; return (l.find(x=>x.id===id)||{}).tratamento || "o Dr. Paulo Roberto Tercini Filho"; }
// o contador da barra: a ocupação do próximo dia de atendimento do Paulo ("9/14")
// 11.92 · ADM-05 e DAD-15: o número é da agenda de quem está logado (o titular e quem não atende veem a do Paulo), com ⚠ acima do limite
function contadorAgenda(){
  const meu = semAcento(String((eu&&eu.nome)||"").split(" ")[0]).toLowerCase();
  const r = agq.cache[PROFS_AGENDA.includes(meu) ? meu : "paulo"], d = r && r.dias && r.dias.find(x=>!x.bloqueado);
  return d ? (d.limite ? `${d.atendimentos}/${d.limite}${d.atendimentos>d.limite?" ⚠":""}` : `${d.atendimentos}`) : null;
}
const hmMin = hm => { const [h,m] = String(hm).split(":").map(Number); return h*60+m; };
const hmTxt = hm => String(hm).replace(":","h");
const dataBR = fmtBarra;   // nulo vira "" em vez de quebrar a tela
const DIA_EXTENSO = ["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];
const diaExt = iso => DIA_EXTENSO[new Date(iso+"T12:00:00").getDay()];
const siglaData = iso => `${SIGLA_DIA[new Date(iso+"T12:00:00").getDay()]} ${iso.slice(8,10)}/${iso.slice(5,7)}`;
// F1011 · a mensagem diz se é presencial (com o endereço) ou por vídeo (pedido do Paulo, 03.12.2026)
const localAtend = mod => mod==="remoto" ? "por chamada de vídeo pelo WhatsApp, neste número"
  : "presencial, no escritório na Rua Rui Barbosa, 663, Centro, Monte Alto, em frente à agência do INSS";
function msgAgendaWhats(nome, data, inicio, tipo, prof, mod){
  const dur = tipo==="001" ? 45 : 30;
  return `Olá, ${String(nome||"").trim().split(" ")[0]}. Seu atendimento com ${tratamentoProf(prof||"paulo")} está agendado para ${diaExt(data)}, ${dataBR(data)}, às ${hmTxt(inicio)}, ${localAtend(mod)}, com duração prevista de ${dur} minutos.\n\n`
    + (prof==="marcos" ? "" : `Pedimos que traga a senha do Meu INSS (conta gov.br) atualizada.\n\n`)   // F422af · o atendimento do Dr. Marcos não pede a senha
    + `O horário é reservado exclusivamente para você. Se outra pessoa da família também precisar de atendimento, é necessário agendar um horário próprio para ela.\n\n`
    + `Em caso de imprevisto, pedimos que nos avise com antecedência.`;
}
const fmtTelBR = t => { const d=String(t||"").replace(/\D/g,""); return d.length===11 ? `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}` : d.length===10 ? `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}` : d; };
function mascararTel(inp){ const d=inp.value.replace(/\D/g,"").slice(0,11);
  inp.value = d.length>6 ? `(${d.slice(0,2)}) ${d.slice(2,d.length>10?7:6)}-${d.slice(d.length>10?7:6)}` : d.length>2 ? `(${d.slice(0,2)}) ${d.slice(2)}` : d; }
// F1616 · o telefone se formata enquanto se digita ou cola, em todo campo de telefone do CRM (Paulo, 01.01.2027). Roda na captura,
// antes do oninput do campo. Número de outro país e o que passa de 11 dígitos ficam como vieram: nada se corta em silêncio
document.addEventListener("input", e=>{
  const i = e.target; if(!i.matches || !i.matches('input[type="tel"],input[inputmode="tel"]')) return;
  if(/^\s*\+(?!55)/.test(i.value)) return;
  let d = i.value.replace(/\D/g,"");
  if(d.length>11) d = d.replace(/^16(?=16|55|0)/,"").replace(/^0+/,"");   // o "(16) " que já vem no campo, repetido pelo número colado
  if(d.length>11) d = d.replace(/^55/,"");
  if(d.length<3 || d.length>11 || d[0]==="0") return;
  const fim = i.selectionStart==null ? 0 : i.value.slice(i.selectionStart).replace(/\D/g,"").length;
  i.value = d; mascararTel(i);
  let p = i.value.length; for(let n = fim; n>0 && p>0; ) if(/\d/.test(i.value[--p])) n--;   // o cursor fica no mesmo dígito
  if(document.activeElement===i) i.setSelectionRange(p, p);
}, true);
// F1617 · o CPF se formata e se confere no 11º dígito em todo campo com data-cpf; o valor é o id do recado (vazio: o campo tem recado próprio)
const mascararCpf = d => d.slice(0,9).replace(/(\d{3})(?=\d)/g,"$1.") + (d.length>9 ? "-"+d.slice(9) : "");
document.addEventListener("input", e=>{
  const i = e.target; if(!i.matches || !i.matches("input[data-cpf]")) return;
  const d = i.value.replace(/\D/g,""); if(d.length>11) return;
  const fim = i.selectionStart==null ? 0 : i.value.slice(i.selectionStart).replace(/\D/g,"").length;
  i.value = mascararCpf(d);
  let p = i.value.length; for(let n = fim; n>0 && p>0; ) if(/\d/.test(i.value[--p])) n--;
  if(document.activeElement===i) i.setSelectionRange(p, p);
  const r = i.dataset.cpf && document.getElementById(i.dataset.cpf); if(!r) return;
  const dono = d.length===11 && i.dataset.cpf==="bal-msg" && D.clientes.find(x=>digitosCpf(x.cpf)===d);
  r.textContent = d.length<11 ? "" : !cpfValido(d) ? "CPF inválido: confira os números." : dono ? `Este CPF já é de ${dono.nome}.` : "CPF válido.";
}, true);
const cpfMascarado = c => { const d=String(c||"").replace(/\D/g,""); return d.length===11 ? `***.${d.slice(3,6)}.${d.slice(6,9)}-**` : "sem CPF"; };

// F153 · passo a passo do Paulo para dar ou tirar o acesso de alguém à agenda.
// Só o dono do Apps Script consegue; por isso aparece só para o admin.
const AGENDA_SCRIPT_EDITOR = "https://script.google.com/home/projects/1cfpCFFmgQfdPC0RuZxMag1EL5m2_d19Beq2wFjRfOPD7wNXDIB5TekKK/edit";
// F154 · o telefone digitado na agenda vira o principal do cadastro: grava
// `telefone` e, quando o cliente já tem a lista de telefones, troca nela o
// número do WhatsApp (ou acrescenta), para a ficha mostrar o mesmo número.
async function gravarTelefoneAgenda(c, digitos){
  const tl = fmtTelBR(digitos), hdr = {Prefer:"return=minimal"};
  await api(`/rest/v1/clientes?id=eq.${c.id}`,{method:"PATCH",headers:hdr,body:JSON.stringify({telefone:tl})});
  c.telefone = tl;
  const naColuna = Array.isArray(c.telefones), noCampos = Array.isArray((c.campos||{}).telefones);
  const lista = naColuna ? c.telefones : noCampos ? c.campos.telefones : null;
  if(lista && lista.length){
    const i = Math.max(0, lista.findIndex(t=>t.zap));
    const nova = lista.map((t,n)=>n===i ? {...t, numero:tl} : t);
    if(naColuna){ await api(`/rest/v1/clientes?id=eq.${c.id}`,{method:"PATCH",headers:hdr,body:JSON.stringify({telefones:nova})}); c.telefones = nova; }
    else { c.campos = {...c.campos, telefones:nova}; await api(`/rest/v1/clientes?id=eq.${c.id}`,{method:"PATCH",headers:hdr,body:JSON.stringify({campos:c.campos})}); }
  }
  if(typeof reindexarCliente==="function") reindexarCliente(c);
}
function passoColaboradorAgenda(){
  return `<details class="aq-passos"><summary>Como dar acesso à agenda a um colaborador novo</summary>
    <ol>
      <li>Abra o <a href="${AGENDA_SCRIPT_EDITOR}" target="_blank" rel="noopener">projeto “Agenda Quarta CRM” no Apps Script</a>, com a conta paulotercini@gmail.com.</li>
      <li>No arquivo Código.gs, localize a linha <code>const COLABORADOR = { nome: '', papel: 'equipe' };</code> e escreva o nome entre as aspas, por exemplo <code>nome: 'Fulana'</code>. Para outro administrador, troque <code>'equipe'</code> por <code>'admin'</code>.</li>
      <li>Salve com o ícone de disquete ou com Ctrl+S.</li>
      <li>No menu de funções, ao lado de “Depuração”, escolha <b>adicionarColaborador</b> e clique em <b>Executar</b>.</li>
      <li>Copie o token que aparece no Registro de execução. Se o registro mostrar só “Execução iniciada” e “Execução concluída”, escolha a função de novo e execute outra vez.</li>
      <li>Entregue o token só à própria pessoa, nunca em grupo. Ela abre Configurações no CRM, cola o token em “Seu token da agenda” e clica em Conectar.</li>
      <li>Apague o nome da linha <code>COLABORADOR</code> e salve, para não repetir o cadastro por engano.</li>
    </ol>
    <p class="meio-sub">Os tokens dos demais continuam valendo, e não é preciso nova implantação. Para tirar o acesso de quem saiu, faça os passos 1 a 3 com o nome dessa pessoa e execute <b>revogarColaborador</b>. Para reenviar o token a quem perdeu, execute <b>listarColaboradores</b>.</p>
  </details>`;
}

// ── a tela ─────────────────────────────────────────────────────────────
function cardLigarAgenda(msg){
  const admin = souAdmin();
  return `<section class="aq-ligar">
    <h3>Ligar a agenda de atendimentos</h3>
    <p class="meio-sub">${esc(msg||"A agenda grava no Google Agenda do Paulo por meio de um Apps Script. Cada pessoa usa o próprio token, que o Paulo entrega individualmente.")}</p>
    ${admin?`<label class="aq-campo">Endereço do Apps Script (vale para o escritório)
      <input id="aq-url" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(agendaUrl())}"></label>`
      : (agendaUrl()?"":`<p class="meio-sub">O Paulo ainda precisa informar o endereço do Apps Script.</p>`)}
    <label class="aq-campo">Seu token da agenda
      <input id="aq-token" type="password" autocomplete="off" placeholder="cole aqui o token que você recebeu" value="${esc(agendaToken())}"></label>
    <div class="form-linha"><button class="btn-mini forte" onclick="salvarLigacaoAgenda()">Conectar</button>
      <span class="meio-sub" id="aq-quem"></span></div>
    ${admin?passoColaboradorAgenda():""}
  </section>`;
}
async function salvarLigacaoAgenda(){
  const u = document.getElementById("aq-url"), t = document.getElementById("aq-token");
  try{ if(u && souAdmin() && u.value.trim()!==agendaUrl()) await guardarCfgApp("agenda_url", u.value.trim()); }
  catch(e){ return aviso("Não gravou o endereço: "+String(e.message||e).slice(0,80)); }
  guardar("crm_agenda_token", (t.value||"").trim());
  const q = document.getElementById("aq-quem");
  try{ const r = await agendaApi("quemSouEu"); if(q) q.textContent = `Conectado como ${r.usuario} (${r.papel})`;
    aviso(`Agenda conectada como ${r.usuario}`, false); agq.disp=null; renderAgendaQuarta(); }
  catch(e){ if(q) q.textContent = e.message; }
}
// F828 · sem o Google ligado, a Agenda não prende no formulário: mostra o que o CRM tem com data (o Calendário) e um aviso discreto
const avisoLigarAgenda = () => `<p class="meio-sub aq-semgoogle">Agenda do Google não ligada: aqui ficam os prazos e atendimentos do CRM. <button type="button" class="btn-mini" onclick="document.getElementById('conteudo-meio').innerHTML=cardLigarAgenda()" title="Ligar a agenda do Google">Ligar</button></p>`;
function renderAgendaQuarta(){
  if(!agendaUrl() || !agendaToken()){
    renderCalendario(); tituloLista(temaV10() ? "Agenda" : "📅 Agenda");
    document.getElementById("conteudo-meio").insertAdjacentHTML("afterbegin", avisoLigarAgenda()); return;
  }
  tituloLista(temaV10() ? "Agenda" : "📅 Agenda");
  const meio = document.querySelector(".meio"); if(temaV10()) meio.classList.add("ag-v10");
  document.getElementById("sub-lista").textContent = "Atendimentos presenciais, das 08h00 às 12h30 e das 13h30 às 18h30. Cada profissional tem a sua cor.";
  const alvo = document.getElementById("conteudo-meio");
  pintarTopoAgenda();
  carregarEspera(true).then(()=>{ if(visao==="agendaq" && agq.disp) pintarAgenda(); });   // F456
  carregar2027().then(()=>{ if(visao==="agendaq" && agq.disp) pintarAgenda(); });   // F1061
  agq.disp = agq.cache[agq.prof] || null;
  if(!agq.disp){
    alvo.innerHTML = `<div class="aq" aria-busy="true"><div class="aq-faixa">${Array.from({length:6},()=>`<span class="aq-dia sk-caixa">${skl("60%",11)}${skl("40%",10)}</span>`).join("")}</div>${esqueletoLista(8)}</div>`;
    carregarAgenda().then(()=>{ if(visao==="agendaq") { montarSidebar(); pintarTopoAgenda(); pintarAgenda(); } preCarregarAgendas(); });
  } else { pintarAgenda(); preCarregarAgendas(); }
  // 60 s, só com a aba à vista e a tela aberta
  clearInterval(agq.timer);
  agq.timer = setInterval(async ()=>{
    if(visao!=="agendaq"){ clearInterval(agq.timer); return; }
    if(document.visibilityState!=="visible") return;
    await carregarAgenda(); if(agq.prof!=="paulo") await carregarAgenda("paulo");
    await carregarEspera(true);
    if(agq.mes) await carregarMes(agq.mes).catch(()=>{});
    if(visao==="agendaq"){ montarSidebar(); pintarAgenda(); }
  }, 60000);
}
function pintarTopoAgenda(){
  const lista = ((agq.disp||agq.cache.paulo||{}).profissionais) || [{id:"paulo",nome:"Paulo"},{id:"marcos",nome:"Marcos"},{id:"amanda",nome:"Amanda"}];
  document.getElementById("topo-extra").innerHTML = `<div class="aq-topo">
    <div class="seg-colab aq-profs" role="group" aria-label="Profissional">${[...lista, {id:"todos", nome:"Completa"}].map(x=>`<button data-aqprof="${x.id}" aria-pressed="${agq.prof===x.id}" class="${agq.prof===x.id?"on":""}"><i class="aq-bola p-${x.id}"></i>${esc(x.nome)}</button>`).join("")}</div>
    ${agDono().pode?`<button class="btn-rap" onclick="abrirMinhaAgenda()" title="O mês do advogado: clique no dia para abrir, fechar ou marcar compromisso">Minha agenda</button>
    <button class="btn-rap" onclick="abrirDiasAgenda()">Dias de atendimento</button>
    <button class="btn-rap" onclick="abrirVagasAgenda()" title="Abrir e fechar vagas, fechar e reabrir período">Vagas</button>`:""}
    <button class="btn-rap aq-pesq" onclick="pesquisarAgenda()" title="Pesquisar atendimento pelo nome ou telefone" aria-label="Pesquisar atendimento"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></button>
    <button class="aq-agendar" onclick="abrirFluxoAgenda()">+ Agendar</button></div>`;
  document.querySelectorAll("[data-aqprof]").forEach(b=>b.onclick=async()=>{ agq.prof=b.dataset.aqprof; agq.mes=null;
    if(agq.prof==="todos" && PROFS_AGENDA.every(pr=>agq.cache[pr])) juntarCompleta();   // F250g · a Completa sai do que já está guardado
    agq.disp=agq.cache[agq.prof]||null; agq.sel=null; pintarTopoAgenda();
    if(!agq.disp){ document.getElementById("conteudo-meio").innerHTML = esqueletoLista(8); await carregarAgenda(); } else carregarAgenda().then(()=>visao==="agendaq"&&pintarAgenda());
    if(!agq.sel && agq.disp) agq.sel=(agq.disp.dias.find(d=>!d.bloqueado)||agq.disp.dias[0]||{}).data;
    if(visao==="agendaq") pintarAgenda(); });
}
// F507 · a lupa da Agenda: procura o atendimento pelo nome ou pelo telefone em todos os dias carregados das três agendas
// (Paulo, Marcos e Amanda; o Apps Script devolve os próximos dias de atendimento de cada um), e o clique abre o dia
function achadosAgenda(q){
  const t = semAcento(q).toLowerCase().trim(), dig = q.replace(/\D/g,"");
  if(t.length<2 && dig.length<4) return [];
  const vistos = new Set(), res = [];
  PROFS_AGENDA.forEach(pr=>((agq.cache[pr]||{}).dias||[]).forEach(d=>(d.eventos||[]).forEach(e=>{
    if(!e.atendimento || vistos.has(e.id)) return;
    const nome = nomeDoEvento(e), tel = String(e.telefone||"").replace(/\D/g,"");
    const bate = (t.length>=2 && semAcento(nome+" "+e.titulo).toLowerCase().includes(t)) || (dig.length>=4 && tel.includes(dig));
    if(bate){ vistos.add(e.id); res.push({...e, data:e.data||d.data, nome, profissional:e.profissional||pr}); }
  })));
  return res.sort((a,b)=>(a.data+a.inicio).localeCompare(b.data+b.inicio));
}
function pesquisarAgenda(){
  caixa(`<div class="aq-fluxo aq-pesquisa"><h3>Pesquisar na agenda</h3>
    <label class="aq-campo">Nome ou telefone do cliente<input id="aq-pq" class="aq-inp" autocomplete="off" placeholder="Digite ao menos 2 letras"></label>
    <div id="aq-pq-res" aria-live="polite"></div>
    <button class="btn-mini aq-pq-ant-bt" title="Procurar nos atendimentos que já passaram"><span aria-hidden="true">Anteriores</span><span class="sr-only">Procurar nos atendimentos que já passaram</span></button>
    <div id="aq-pq-ant" aria-live="polite"></div></div>`);
  const inp = document.getElementById("aq-pq"), out = document.getElementById("aq-pq-res"), ant = document.getElementById("aq-pq-ant");
  // F510 · o passado só vem a pedido, pelo Apps Script (até 5 anos), para não pesar a agenda nem a primeira tela
  document.querySelector(".aq-pq-ant-bt").onclick = async () => {
    const q = inp.value.trim();
    if(q.replace(/\s/g,"").length<2){ ant.innerHTML = `<p class="aq-vazio">Digite ao menos 2 letras.</p>`; inp.focus(); return; }
    ant.innerHTML = `${esqueletoLinhas(3)}`;
    try{
      const r = (await agendaApi("historico", {q})).atendimentos || [];
      if(inp.value.trim()!==q) return;
      // F554 · o atendimento de quem tem ficha abre a ficha
      ant.innerHTML = `<h4>Atendimentos anteriores</h4>` + (r.length ? `<ul class="aq-pq-lista">${r.map(e=>{ const cli = cliDoEvento(e);
        const miolo = `<i class="aq-bola p-${e.profissional||"paulo"}"></i>
        <b>${esc(nomeDoEvento(e))}</b><span>${diaExt(e.data)}, ${dataBR(e.data)} às ${hmTxt(e.inicio)} · ${esc(nomeProf(e.profissional||"paulo"))} · ${esc(e.tipo||"")}${cli?" · abrir a ficha":""}</span>`;
        return `<li>${cli ? `<button class="aq-pq-ficha" onclick="fecharCaixa();abrirFicha('${cli.id}')" title="Abrir a ficha de ${esc(cli.nome)}">${miolo}</button>` : `<span class="aq-pq-it">${miolo}</span>`}</li>`; }).join("")}</ul>`
        : `<p class="aq-vazio">Nenhum atendimento anterior encontrado.</p>`);
    }catch(e){
      if(inp.value.trim()!==q) return;
      ant.innerHTML = `<p class="aq-vazio">${e.codigo==="ACAO_INVALIDA" ? "A agenda do Google ainda está na versão antiga: falta publicar a versão nova do Apps Script." : esc(e.message)}</p>`;
    }
  };
  const pintar = () => {
    const q = inp.value, falta = PROFS_AGENDA.filter(pr=>!agq.cache[pr]);
    const r = achadosAgenda(q);
    const dias = PROFS_AGENDA.flatMap(pr=>((agq.cache[pr]||{}).dias||[]).map(d=>d.data)).sort();
    const nota = dias.length ? `<p class="meio-sub">Procura nos dias carregados, de ${dataBR(dias[0])} a ${dataBR(dias[dias.length-1])}${falta.length?`; ainda carregando a agenda de ${falta.map(nomeProf).join(" e ")}`:""}.</p>` : "";
    if(!q.trim()){ out.innerHTML = nota; return; }
    out.innerHTML = (r.length ? `<ul class="aq-pq-lista">${r.map(e=>`<li><button data-aqpq="${esc(e.id)}"><i class="aq-bola p-${e.profissional}"></i>
        <b>${esc(e.nome)}</b><span>${diaExt(e.data)}, ${dataBR(e.data)} às ${hmTxt(e.inicio)} · ${esc(nomeProf(e.profissional))} · ${esc(e.tipo||"")} · ${e.confirmado?"Confirmado":"Não confirmado"}</span></button></li>`).join("")}</ul>`
      : `<p class="aq-vazio">Nenhum atendimento encontrado.</p>`) + nota;
    out.querySelectorAll("[data-aqpq]").forEach(b=>b.onclick=()=>irAoAtendimento(r.find(e=>e.id===b.dataset.aqpq)));
  };
  inp.oninput = () => { ant.innerHTML = ""; pintar(); }; inp.focus(); pintar();
  // as agendas que ainda não vieram carregam agora, e a lista se refaz quando chegam
  PROFS_AGENDA.filter(pr=>!agq.cache[pr]).forEach(pr=>carregarAgenda(pr).then(()=>{ if(document.getElementById("aq-pq")===inp) pintar(); }).catch(()=>{}));
}
function irAoAtendimento(e){
  if(!e) return;
  fecharCaixa();
  if(agq.prof!=="todos") agq.prof = e.profissional;
  if(agq.prof==="todos") juntarCompleta();
  agq.disp = agq.cache[agq.prof] || agq.disp; agq.sel = e.data;
  if(visao!=="agendaq"){ irPara("agendaq"); return; }
  pintarTopoAgenda(); pintarAgenda();
  const b = document.querySelector(`[data-aqev="${CSS.escape(e.id)}"]`);
  if(b){ b.scrollIntoView({block:"center"}); b.classList.add("aq-achado"); b.focus({preventScroll:true}); setTimeout(()=>b.classList.remove("aq-achado"), 2500); }
}
// F554 · os atendimentos presenciais da pessoa: os próximos (agendamentosFuturos e a agenda já carregada) e os
// anteriores (historico do Apps Script, 5 anos); um pedido por pessoa a cada 10 minutos, guardado na sessão.
// o = {id, nome, tel}: com ficha vale o clienteId do evento ou o nome; sem ficha, o telefone (os próximos) e o nome.
const _atendCli = new Map();
const chaveAtend = o => o.id ? "c:"+o.id : o.tel ? "t:"+String(o.tel).replace(/\D/g,"").slice(-8) : "n:"+semAcento(o.nome||"").toLowerCase().trim();
const palavrasNome = n => semAcento(n||"").toLowerCase().split(/\s+/).filter(p=>p.length>2 && !["das","dos"].includes(p));
function eventoDaPessoa(e, o){
  if(o.id && e.clienteId) return e.clienteId===o.id;
  const t8 = String(o.tel||"").replace(/\D/g,"").slice(-8);
  if(!o.id && t8.length===8 && String(e.telefone||"").replace(/\D/g,"").endsWith(t8)) return true;
  const pal = palavrasNome(o.nome); if(pal.length<2) return false;
  const n = semAcento(nomeDoEvento(e)).toLowerCase();
  return n.includes(pal[0]) && n.includes(pal[pal.length-1]);
}
function atendimentosDe(o){
  const k = chaveAtend(o), m = _atendCli.get(k);
  if(m && (m.carregando || Date.now()-m.em < 600000)) return m;
  const novo = {o, k, carregando:true, em:Date.now(), fut:[], ant:[], erro:null};
  _atendCli.set(k, novo);
  let tel = String(o.tel||"").replace(/\D/g,""); if(tel.length>11 && tel.startsWith("55")) tel = tel.slice(2);
  const pal = palavrasNome(o.nome), q = pal.length>=2 ? pal[0]+" "+pal[pal.length-1] : "";
  const pFut = (o.id || tel.length>=10) ? agendaApi("agendamentosFuturos", o.id ? {clienteId:o.id} : {telefone:tel}).then(r=>r.agendamentos||[]).catch(()=>[]) : Promise.resolve([]);
  const pAnt = q ? agendaApi("historico", {q}).then(r=>r.atendimentos||[]).catch(e=>{ novo.erro = e.codigo==="ACAO_INVALIDA" ? "antiga" : "falha"; return []; }) : Promise.resolve([]);
  Promise.all([pFut, pAnt]).then(([fut, ant])=>{
    const h = hoje(), vistos = new Set(), unico = e => !vistos.has(e.id) && vistos.add(e.id);
    const daAgenda = PROFS_AGENDA.flatMap(pr=>((agq.cache[pr]||{}).dias||[]).flatMap(d=>(d.eventos||[])
      .filter(e=>e.atendimento).map(e=>({...e, data:e.data||d.data, profissional:e.profissional||pr}))));
    novo.fut = fut.filter(e=>e.atendimento!==false && e.data>=h).concat(daAgenda.filter(e=>e.data>=h && eventoDaPessoa(e, o)))
      .filter(unico).sort((a,b)=>(a.data+a.inicio).localeCompare(b.data+b.inicio));
    novo.ant = ant.filter(e=>e.data<=h && eventoDaPessoa(e, o)).filter(unico).sort((a,b)=>(b.data+b.inicio).localeCompare(a.data+a.inicio));
    novo.carregando = false; novo.em = Date.now();
    document.querySelectorAll("[data-atend]").forEach(el=>{ if(el.dataset.atend===k) el.outerHTML = htmlAtend(novo, el.dataset.modo); });
  });
  return novo;
}
// a ficha do atendimento: o clienteId do evento ou, sem ele, o cliente de nome igual ao do evento
const cliDoEvento = e => clienteDoEvento(e);
const linhaAtendTxt = e => `${diaExt(e.data)}, ${dataBR(e.data)} às ${hmTxt(e.inicio)} · ${nomeProf(e.profissional||"paulo")}${e.tipo?` · ${e.tipo}`:""}`;
function htmlAtend(m, modo){
  const cabe = e => modo!=="idf" || e.modalidade!=="remoto";   // F1413 · a Identificação lista apenas os presenciais; o vídeo segue na Agenda
  const k = esc(m.k), fut = m.fut.filter(e=>cabe(e) && !atendPassou(e)), ant = m.fut.filter(atendPassou).concat(m.ant).filter(cabe);
  if(modo==="zapbarra"){   // F899 · destaque do atendimento agendado à direita da barra Responder/Nota/Indicar
    const e = fut[0];
    return `<span class="ze-agend-dest${e?"":" vazio"}" role="status" data-atend="${k}" data-modo="zapbarra"${e?` title="${esc(linhaAtendTxt(e))}${e.confirmado?" · confirmado":""}${fut.length>1?` · e mais ${fut.length-1}`:""}"`:""}>${e
      ? `Atendimento agendado: <b>${diaExt(e.data)}, ${dataBR(e.data).slice(0,5)} às ${hmTxt(e.inicio)}</b> · ${esc(nomeProf(e.profissional||"paulo"))}${e.confirmado?" · confirmado":""}${fut.length>1?` (+${fut.length-1})`:""}` : ""}</span>`;
  }
  if(modo==="zap"){
    const e = fut[0];
    return `<span class="zt-agend${e?"":" vazio"}" data-atend="${k}" data-modo="zap"${e?` title="${esc(linhaAtendTxt(e))}${e.confirmado?" · confirmado":""}${fut.length>1?` · e mais ${fut.length-1}`:""}"`:""}>${e
      ? `Agendado: <b>${dataBR(e.data).slice(0,5)} às ${hmTxt(e.inicio)}</b> · ${esc(nomeProf(e.profissional||"paulo"))}${fut.length>1?` (+${fut.length-1})`:""}` : ""}</span>`;
  }
  if(modo==="aq"){   // o agendamento do primeiro atendimento (001) de quem já veio antes
    const e = ant[0]; if(!e) return `<div data-atend="${k}" data-modo="aq"></div>`;
    const cli = cliDoEvento(e);
    return `<div class="aq-msg aq-ja" role="status" data-atend="${k}" data-modo="aq">Já atendido em ${dataBR(e.data)} com ${esc(nomeProf(e.profissional||"paulo"))}${ant.length>1?` (${ant.length} atendimentos)`:""}.
      ${cli ? `Se for ${esc(cli.nome)}, o atendimento é de cliente (002). <button class="btn-mini" onclick="aqEhCliente('${cli.id}')" title="Agendar como cliente do escritório (002)"><span aria-hidden="true">Cliente</span><span class="sr-only">Agendar como cliente do escritório (002)</span></button>`
        : `Se for a mesma pessoa, cadastre a ficha para agendar como cliente (002).`}</div>`;
  }
  if(modo==="per" || modo==="perprev"){   // F562 · a tela Perícias: o atendimento presencial já agendado do cliente
    const e = fut[0];
    if(!e) return `<div class="${modo==="per"?"l4":"aviso"}" data-atend="${k}" data-modo="${modo}" hidden></div>`;
    const txt = `${dataBR(e.data)} às ${hmTxt(e.inicio)} com ${esc(nomeProf(e.profissional||"paulo"))}${e.confirmado?", confirmado":""}${fut.length>1?` (e mais ${fut.length-1})`:""}`;
    return modo==="per"
      ? `<div class="l4 ja-at" data-atend="${k}" data-modo="per" title="${esc(linhaAtendTxt(e))}">Atendimento presencial já agendado: <b>${txt}</b>.</div>`
      : `<div class="aviso forte ja-at" data-atend="${k}" data-modo="perprev">O cliente já tem atendimento presencial agendado: <b>${txt}</b>. Ao ligar, saem apenas os lembretes, sem a oferta do atendimento.</div>`;
  }
  if(modo==="aqcli"){
    const e = ant[0];
    return `<p class="meio-sub" data-atend="${k}" data-modo="aqcli">${e ? `Último atendimento: ${esc(linhaAtendTxt(e))}.` : ""}</p>`;
  }
  const li = (e, fut) => `<li class="ac-it"><b>${dataBR(e.data)} às ${hmTxt(e.inicio)}</b><span class="ac-data">${esc(nomeProf(e.profissional||"paulo"))}</span>
      ${fut ? `<button class="btn-mini" onclick='verAtendAgenda(${esc(JSON.stringify({id:e.id, data:e.data, profissional:e.profissional||"paulo"}))})' title="Abrir o dia na Agenda"><span aria-hidden="true">Agenda</span><span class="sr-only">Abrir o dia na Agenda</span></button>` : "<span></span>"}
      <small>${diaExt(e.data)}${e.tipo?` · ${e.tipo==="001"?"primeiro atendimento":"cliente"} (${e.tipo})`:""}${fut ? ` · ${e.confirmado?"confirmado":"não confirmado"}` : ""}</small></li>`;
  return `<section class="idf-card idf-atend" aria-labelledby="idf-atend" data-atend="${k}" data-modo="idf"><h3 class="adr-h" id="idf-atend">Atendimentos presenciais${!m.carregando?` (${fut.length+ant.length})`:""}</h3>
    ${m.carregando ? `${esqueletoLinhas(3)}` : `
    <h4>Próximos</h4>${fut.length ? `<ul class="ac-lista">${fut.map(e=>li(e, true)).join("")}</ul>` : `<p class="meio-sub">Nenhum atendimento presencial agendado.</p>`}
    <h4>Anteriores</h4>${ant.length ? `<ul class="ac-lista">${ant.slice(0,12).map(e=>li(e, false)).join("")}</ul>${ant.length>12?`<p class="meio-sub">e mais ${ant.length-12}.</p>`:""}`
      : `<p class="meio-sub">${m.erro==="antiga" ? "A agenda do Google ainda está na versão antiga: falta publicar a versão nova do Apps Script." : m.erro ? "Não foi possível ler os atendimentos anteriores." : "Nenhum atendimento presencial anterior nos últimos 5 anos."}</p>`}`}
  </section>`;
}
const caixaAtendimentos = c => htmlAtend(atendimentosDe({id:c.id, nome:c.nome}), "idf");
function zapAgendHtml(c, modo="zap"){
  const cli = clienteDaConversa(c);
  if(!cli && !c.telefone) return "";
  return htmlAtend(atendimentosDe(cli ? {id:cli.id, nome:cli.nome} : {tel:c.telefone, nome:c.contato_nome||""}), modo);
}
function aqEhCliente(id){
  const f = fluxo, c = D.cliPorId.get(id); if(!f || !c) return;
  f.cli=c; f.novo=false; f.tipo=(f.vaga&&f.vaga.tipo)||"002"; f.nome=c.nome; f.tel=(c.telefone||"").replace(/\D/g,"") || f.tel; f.corrigir=false; f.msg=""; pintarFluxo();
}
async function verAtendAgenda(e){
  if(clienteAberto) fecharFicha();
  if(!agq.cache[e.profissional]) await carregarAgenda(e.profissional).catch(()=>{});
  irAoAtendimento(e);
}
function pintarAgenda(){
  const alvo = document.getElementById("conteudo-meio");
  if(agq.erro && !agq.disp){
    if(["NAO_AUTORIZADO","SEM_URL"].includes(agq.erro.codigo)) { alvo.innerHTML = cardLigarAgenda(agq.erro.message); return; }
    alvo.innerHTML = `<p class="meio-sub">${esc(agq.erro.message)} <button class="btn-mini" onclick="agq.disp=null;renderAgendaQuarta()" title="tentar de novo"><span aria-hidden="true">Repetir</span><span class="sr-only">tentar de novo</span></button></p>`; return;
  }
  const r = agq.disp; if(!r) return;
  const dia = r.dias.find(d=>d.data===agq.sel) || r.dias[0];
  // F406b · o dia em que as vagas foram tiradas no Google e nada foi marcado diz "Sem vagas", em vez de 0/14
  const semVagas = d => !d.bloqueado && !d.atendimentos && !vagasDoDia(d).length;
  // F1215 · o cartão do dia diz só os números (atendimentos e vagas); o dia vazio fica apagado, e o "Sem vagas" vai ao leitor de tela
  const contaDia = d => d.limite ? `${d.atendimentos}/${capDia(d)}${lotDia(d)?" · lotado":""}` : `${d.atendimentos} atend.${lotDia(d)?" · lotado":""}`;
  const faixa = r.dias.map(d=>`<button class="aq-dia${d.data===agq.sel?" on":""}${d.bloqueado||semVagas(d)?" bloq":lotDia(d)?" lot":""}" data-aqdia="${d.data}">
      <b>${siglaData(d.data)}</b>
      ${fechadoAgenda(d)||d.bloqueado ? `<span>${fechadoAgenda(d)||"Feriado ou férias"}</span>` : semVagas(d) ? `<span class="sr-only">Sem vagas</span>` : `<span>${contaDia(d)}</span>`}${(n=>n?`<span class="aq-dia-livres">${n} ${n===1?"vaga":"vagas"}</span>`:"")(vagasDoDia(d).length)}</button>`).join("");
  alvo.innerHTML = `<div class="aq">
    ${r.alerta?`<div class="aq-alerta" role="alert">${esc(r.alerta)}</div>`:""}
    ${navMesAgenda(r)}
    <div class="aq-faixa" role="tablist" aria-label="Próximos dias de atendimento de ${esc(nomeProf(agq.prof))}">${faixa}</div>
    ${faixaLiberada()}
    ${dia ? barraDiaAgenda(dia, r) : ""}
    ${dia ? (celular() ? diaCelularAgenda(dia) : linhaDoTempoAgenda(dia, r)) : ""}
    ${dia ? periciasDaAgenda(dia.data) : ""}
    ${quadroEspera(dia)}
    ${quadro2027()}
    ${celular() ? recessoAgenda() : listaSemanaAgenda(r)}
    <p class="meio-sub">Conectado como ${esc(r.usuario||"")} (${esc(r.papel||"")}). A agenda se atualiza sozinha a cada minuto.
      <a href="#" onclick="event.preventDefault();document.getElementById('conteudo-meio').innerHTML=cardLigarAgenda()">trocar token</a></p>
  </div>`;
  alvo.querySelectorAll("[data-aqdia]").forEach(b=>b.onclick=()=>{ agq.sel=b.dataset.aqdia; pintarAgenda(); });
  alvo.querySelectorAll("[data-aqabre]").forEach(b=>b.onclick=()=>abrirFecharDia(agq.prof, b.dataset.aqabre, b.dataset.aqmodo==="abrir"));
  alvo.querySelectorAll("[data-aqev]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); const ev = dia.eventos.find(x=>x.id===b.dataset.aqev);
    if(!duploToqueAgenda(b.dataset.aqev)) menuEventoAgenda(b, ev); else { document.querySelectorAll(".aq-menu").forEach(m=>m.remove()); acaoEventoAgenda("abrir", ev); } });
  // E3.3 · a vaga da lista da semana leva o próprio dia (data-aqsem); a da grade, o dia escolhido
  const diaDe = b => r.dias.find(d=>d.data===b.dataset.aqsem) || dia;
  alvo.querySelectorAll("[data-aqvaga]").forEach(b=>b.onclick=e=>{ e.stopPropagation(); agendarNaVaga(diaDe(b), b.dataset.aqvaga); });
  alvo.querySelectorAll("[data-aqcol]").forEach(c=>c.onclick=e=>cliqueColunaAgenda(c, e, dia.data));
  alvo.querySelectorAll("[data-aqoutro]").forEach(b=>b.onclick=()=>abrirFluxoAgenda({data:dia.data, prof:b.dataset.aqprof||undefined, livre:true}));
  alvo.querySelectorAll("[data-aqaba]").forEach(b=>b.onclick=()=>{ agq.aba=b.dataset.aqaba; pintarAgenda(); });
  alvo.querySelectorAll("[data-aqabrir]").forEach(b=>b.onclick=()=>acaoEventoAgenda("abrir", diaDe(b).eventos.find(x=>x.id===b.dataset.aqabrir)));
  alvo.querySelectorAll("[data-aqdup]").forEach(li=>li.onclick=e=>{ if(!e.target.closest("button") && duploToqueAgenda(li.dataset.aqdup)) acaoEventoAgenda("abrir", diaDe(li).eventos.find(x=>x.id===li.dataset.aqdup)); });
}
// F1407 · dois cliques (computador) ou dois toques (celular) no mesmo atendimento em até 400 ms abrem a ficha do cliente
// (pedido do Paulo, 24.12.2026); o clique simples segue com o menu. Sem cliente no CRM, acaoEventoAgenda avisa.
let ultToqueAgenda = {id:"", t:0};
// clique fora ou Esc entre os dois zera a contagem: fechar o menu e voltar ao atendimento abre o menu, não a ficha
document.addEventListener("pointerdown", e=>{ const el = e.target.closest && e.target.closest("[data-aqev],[data-aqdup]");
  if(!el || (el.dataset.aqev||el.dataset.aqdup)!==ultToqueAgenda.id) ultToqueAgenda = {id:"", t:0}; }, true);
document.addEventListener("keydown", ()=>{ ultToqueAgenda = {id:"", t:0}; }, true);
function duploToqueAgenda(id){
  const agora = Date.now(), duplo = ultToqueAgenda.id===id && agora-ultToqueAgenda.t < 400;
  ultToqueAgenda = duplo ? {id:"", t:0} : {id, t:agora};
  return duplo;
}
// F250 · A VAGA DO GOOGLE AGENDA. O escritório deixa no Google Agenda os horários disponíveis com o título do tipo
// ("001", 45 minutos, ou "002", 30 minutos) e quem agenda troca esse título pelo nome do cliente. O Apps Script
// devolve essas vagas em livres[tipo] com vaga:true e o eventoId; agendar nelas troca o título do mesmo evento.
// F557: a vaga cujo horário já passou não é livre (a agenda carregada de manhã seguia oferecendo as das 9h às 10h43)
const vagaPassou = (data, inicio) => data < hoje() || (data===hoje() && hmMin(inicio) <= new Date().getHours()*60 + new Date().getMinutes());
const vagasDoDia = d => d && !d.bloqueado ? ["001", "002"].flatMap(t=>(d.livres[t]||[]).filter(s=>s.vaga && !vagaPassou(d.data, s.inicio)).map(s=>({...s, tipo:s.tipo||t})))
  .sort((a, b)=>hmMin(a.inicio)-hmMin(b.inicio)) : [];
// F607: no dia só de vagas do Google o total é atendimentos + vagas livres, e sem vaga livre o dia está lotado (mostrava 7/14 com tudo ocupado)
const soVagasDia = d => !["001", "002"].some(t=>((d.livres||{})[t]||[]).some(s=>!s.vaga));
const capDia = d => soVagasDia(d) ? d.atendimentos + vagasDoDia(d).length : d.limite;
const lotDia = d => !!d.lotado || (!d.bloqueado && !!d.atendimentos && soVagasDia(d) && !vagasDoDia(d).length);
// com vagas no dia, valem elas (dos dois tipos); sem vagas, os horários calculados do tipo escolhido, como antes
const livresDoDia = (d, tipo) => { const v = vagasDoDia(d); return v.length ? v : (d && d.livres[tipo]) || []; };
const minDoTipo = t => t==="001" ? 45 : 30;
// F250f · o rótulo da vaga: com código, "001 · 45 min"; a "LIVRE" do Marcos e da Amanda, "Livre · 30 min" (o tipo vem do cliente)
const minDaVaga = s => hmMin(s.fim) - hmMin(s.inicio);
const rotVaga = s => s.tipoFixo===false ? `Livre · ${minDaVaga(s)} min` : `${s.tipo} · ${minDoTipo(s.tipo)} min`;
// F1215 · a vaga livre é uma linha fina, sem o selo Livre (o botão tracejado já diz), e o avatar quadrado tem a cor do profissional
// E3.3 · a semana numa lista agrupada por dia ("Segunda, 07/12"), na linha única: hora | cliente · situação, modalidade · pessoa |
// chip da vaga (001/002) | quem atende | Abrir. A vaga livre entra na mesma lista, com o chip verde Livre e Agendar. No fim, o recesso.
function listaSemanaAgenda(r){
  const prof = x => x.profissional || (agq.prof==="todos" ? "paulo" : agq.prof);
  const av = x => `<span class="pzc-quem" title="${esc(nomeProf(prof(x)))}"><span class="pz-av aq-av p-${prof(x)}" aria-hidden="true">${esc(nomeProf(prof(x)).charAt(0))}</span></span>`;
  const dias = r.dias.filter(d=>!d.bloqueado).map(d=>{
    const itens = [...d.eventos.filter(e=>e.atendimento && !e.vaga), ...vagasDoDia(d).map(s=>({...s, _livre:true}))].sort((a, b)=>hmMin(a.inicio)-hmMin(b.inicio));
    if(!itens.length) return "";
    const nomeDia = diaExt(d.data).split("-")[0];
    return `<h4>${nomeDia.charAt(0).toUpperCase()+nomeDia.slice(1)}, ${dataBR(d.data).slice(0,5)}</h4><ul class="pzc-lista">${itens.map(x=>x._livre
      ? `<li class="pzc-lin pzc-c-lemb aq-sem-vaga"><span class="pzc-dia"><b>${x.inicio}</b></span>
          <span class="pzc-o"><span class="pzc-sub">Vaga livre · ${rotVaga(x).replace(/^Livre · /,"")} · ${esc(nomeProf(prof(x)))}</span></span><span class="pzc-nat"></span>${av(x)}
          <button type="button" class="aq-vaga p-${prof(x)} t${x.tipo}" data-aqvaga="${esc(x.eventoId)}" data-aqsem="${d.data}" title="agendar o cliente neste horário">Agendar<span class="sr-only"> ${x.inicio} · ${rotVaga(x)} · ${esc(nomeProf(prof(x)))}</span></button></li>`
      : `<li class="pzc-lin pzc-c-comp" data-aqdup="${esc(x.id)}" data-aqsem="${d.data}" title="dois cliques no nome abrem a ficha"><span class="pzc-dia"><b>${x.inicio}</b></span>
          <span class="pzc-o"><b class="pzc-t">${esc(nomeDoEvento(x))} · ${x.confirmado ? "confirmado" : "a confirmar"}</b><span class="pzc-sub">${x.modalidade==="remoto" ? "Por vídeo" : "Presencial"} · ${esc(nomeProf(prof(x)))}</span></span>
          <span class="pzc-nat"><span class="pz-pill pz-pill-compromisso">${esc(x.tipo||"")}</span></span>${av(x)}
          <button type="button" class="btn-mini" data-aqabrir="${esc(x.id)}" data-aqsem="${d.data}" title="Abrir o cliente">Abrir</button></li>`).join("")}</ul>`;
  }).join("");
  return `<section class="aq-sem" aria-label="Atendimentos da semana">${dias || `<p class="meio-sub">Nenhum atendimento nem vaga livre nos próximos dias.</p>`}${recessoAgenda()}</section>`;
}
// o recesso vem da configuração (escritorio_fechado_desde/ate); o último atendimento é o último dia útil antes dele
// o dia do recesso (ou de 2027, fechado até nova ordem) dizia "Feriado ou férias" ou "Sem vagas"
function fechadoAgenda(d){
  const de = cfgApp("escritorio_fechado_desde"), ate = cfgApp("escritorio_fechado_ate") || de;
  if(!de || d.data < de || d.atendimentos) return "";
  return d.data <= ate ? "Recesso" : d.bloqueado ? "Agenda fechada" : "";
}
function recessoAgenda(){
  const de = cfgApp("escritorio_fechado_desde"), ate = cfgApp("escritorio_fechado_ate") || de;
  if(!de || ate < hoje()) return "";
  let u = somaDias(de, -1); for(let i=0; i<15 && !ehDiaUtilEscritorio(u); i++) u = somaDias(u, -1);
  return `<p class="aq-recesso">Recesso de ${dataBR(de).slice(0,5)} a ${dataBR(ate).slice(0,5)} · último atendimento ${dataBR(u).slice(0,5)}</p>`;
}
// E3.5a · a perícia marcada no CRM aparece no dia da Agenda só para leitura (fora das vagas e da lotação do Google)
function periciasDaAgenda(data){
  const es = (D.eventos||[]).filter(e=>e.status==="agendada" && dataSP(e.data_hora)===data).sort((a,b)=>String(a.data_hora).localeCompare(String(b.data_hora)));
  if(!es.length) return "";
  return `<section class="aq-per" aria-label="Perícias do dia"><h4>Perícias do dia · ${es.length}</h4><ul class="pzc-lista">${es.map(e=>{
    const k = D.casoPorId.get(e.caso_id) || {}, c = D.cliPorId.get(k.cliente_id);
    return `<li class="pzc-lin pzc-c-comp"><span class="pzc-dia"><b class="pzc-hm">${horaSP(e.data_hora)}</b></span>
      <span class="pzc-o"><b class="pzc-t">${esc(c ? c.nome : "Cliente")} · ${esc(e.tipo||"Perícia")}</b>${e.local ? `<span class="pzc-sub">${esc(e.local)}</span>` : ""}</span>
      ${c ? `<button type="button" class="btn-mini" onclick="abrirFicha('${c.id}')">Abrir</button>` : ""}</li>`; }).join("")}</ul></section>`;
}
// F456 · LISTA DE ESPERA DA AGENDA (projeto aprovado pelo Paulo em 08.11.2026, onda 1, https://claude.ai/artifact/4bMHJrsaQjtVULDSdZxC1x):
// quem quer horário mais cedo ou não achou vaga entra na lista; a vaga liberada (cancelar ou remarcar) é oferecida, pelo
// clique da recepção, a quem cabe, na ordem de entrada, uma pessoa por vez, com 30 minutos para responder (15 no dia ou na véspera).
const ESP_PROF = {paulo:"o Dr. Paulo", marcos:"o Dr. Marcos", amanda:"a Dra. Amanda"};
async function carregarEspera(forcar){
  if(agq.espera && !forcar) return agq.espera;
  try{
    agq.espera = await api(`/rest/v1/agenda_espera?estado=in.(aguardando,oferta)&order=criado_em.asc`); agq.esperaErro = null;
    // F1562 · "em oferta" somente com a mensagem fora da fila: a situação vem da própria mensagem
    const ids = agq.espera.filter(e=>e.estado==="oferta").map(e=>(ultOferta(e)||{}).msg).filter(Boolean);
    agq.esperaMsgs = new Map(ids.length ? (await api(`/rest/v1/zap_mensagens?id=in.(${ids})&select=id,status`)).map(m=>[m.id, m.status]) : []);
  }
  catch(e){ agq.espera = agq.espera||[]; agq.esperaErro = msgErro(e); }
  return agq.espera;
}
const periodoDe = h => hmMin(h) < 750 ? "manha" : "tarde";
const profDaVaga = s => s.profissional || (agq.prof==="todos" ? "paulo" : agq.prof);
function esperaCabe(e, s, data){
  if((e.ate && data > e.ate) || (e.marcado && data >= e.marcado)) return false;
  if(!(e.profs||[]).includes(profDaVaga(s))) return false;
  if(s.tipoFixo!==false && s.tipo!==e.tipo) return false;
  if((e.dias||[]).length && !e.dias.includes(new Date(data+"T12:00:00").getDay())) return false;
  return !(e.periodos||[]).length || e.periodos.includes(periodoDe(s.inicio));
}
// vaga que começa em menos de 2 horas fica para o encaixe por telefone
const ofertavel = (data, s) => data > hoje() || (data===hoje() && hmMin(s.inicio) - (new Date().getHours()*60 + new Date().getMinutes()) >= 120);
// ordem de entrada pelo dia; no mesmo dia, quem está sem horário vem antes de quem quer antecipar
const ordemEspera = l => [...l].sort((a, b)=>(a.criado_em||"").slice(0,10).localeCompare((b.criado_em||"").slice(0,10)) || (!!a.marcado - !!b.marcado) || (a.criado_em||"").localeCompare(b.criado_em||""));
const ultOferta = e => (e.ofertas||[]).slice(-1)[0] || null;
// a oferta sem mensagem (anterior à F1562) ou com erro no envio não chegou à pessoa
const envioOferta = o => { const st = o.msg && (agq.esperaMsgs||new Map()).get(o.msg);
  return (!o.msg && o.origem!=="ia") || st==="erro" ? "falhou" : st==="fila" ? "enviando" : "ok"; };
const emOferta = () => new Set((agq.espera||[]).filter(e=>e.estado==="oferta").map(e=>(ultOferta(e)||{}).eventoId));
function quemCabe(dia, s){ return ordemEspera(agq.espera||[]).filter(e=>e.estado==="aguardando" && esperaCabe(e, s, dia.data)); }
// F527 · com a IA da lista de espera ligada, a vaga liberada vai ao banco e a assistente a oferece pelo WhatsApp
const iaEspera = () => cfgApp("zap_ia_espera")==="sim";
function registrarLiberada(ev){
  if(!ev || !ev.id || !iaEspera()) return;
  api(`/rest/v1/rpc/agenda_liberada_registrar`,{method:"POST", body:JSON.stringify({p_evento:ev.id, p_prof:ev.profissional, p_data:ev.data})}).catch(()=>{});
}
function faixaLiberada(){
  const L = agq.liberada; if(!L || !agq.disp) return "";
  const dia = agq.disp.dias.find(d=>d.data===L.data), s = dia && vagasDoDia(dia).find(x=>x.eventoId===L.id);
  if(!s || emOferta().has(s.eventoId) || !ofertavel(dia.data, s)) return "";
  const l = quemCabe(dia, s);
  return `<div class="aq-lib" role="status"><span class="t"><b>Vaga liberada: ${siglaData(dia.data)} às ${hmTxt(s.inicio)}, ${esc(nomeProf(profDaVaga(s)))}${s.tipoFixo===false?"":`, ${s.tipo}`}.</b>
    ${l.length ? ` ${l.length===1?"Uma pessoa da lista cabe":`${l.length} pessoas da lista cabem`}; a primeira é ${esc(l[0].nome)}.` : " Ninguém da lista cabe neste horário."}</span>
    ${l.length && iaEspera() ? " A assistente virtual oferece este horário pelo WhatsApp, uma pessoa por vez." : ""}
    ${l.length && !iaEspera()?`<button class="btn-rap forte" onclick="oferecerEspera('${l[0].id}','${esc(s.eventoId)}','${dia.data}')" title="oferecer este horário a ${esc(l[0].nome)}">Oferecer<span class="sr-only"> a ${esc(l[0].nome)}</span></button>`:""}
    <button class="btn-rap" onclick="agq.liberada=null;pintarAgenda()" title="deixar o horário livre na agenda">Livre<span class="sr-only"> na agenda</span></button></div>`;
}
function quadroEspera(dia){
  if(!agq.espera) return `<section class="aq-esp">${esqueletoLinhas(3)}</section>`;
  const l = ordemEspera(agq.espera), ofert = emOferta();
  const vs = dia ? vagasDoDia(dia).filter(s=>!ofert.has(s.eventoId) && ofertavel(dia.data, s)) : [];
  const linha = (e, i) => {
    const venc = e.ate && e.ate < hoje(), o = e.estado==="oferta" ? ultOferta(e) : null;
    const s = !o && !venc && e.estado==="aguardando" ? vs.find(x=>esperaCabe(e, x, dia.data)) : null;
    const desc = `${e.tipo} · ${(e.profs||[]).map(nomeProf).join(" ou ")} · ${(e.periodos||[]).length===2?"qualquer período":(e.periodos||[]).map(p=>p==="manha"?"manhã":"tarde").join("")} · desde ${dataBR((e.criado_em||"").slice(0,10))}${e.ate?` · até ${dataBR(e.ate)}`:""}`;
    const envio = o && envioOferta(o);
    const extra = envio==="falhou" ? `o CRM não enviou a oferta de ${siglaData(o.data)} às ${hmTxt(o.inicio)}` : o ? `oferecida ${siglaData(o.data)} às ${hmTxt(o.inicio)}; responde até ${new Date(o.ate).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}${new Date(o.ate) < new Date()?" (prazo vencido)":""}`
      : e.marcado ? `tem atendimento em ${dataBR(e.marcado)}, quer antecipar` : "sem horário marcado";
    const bts = o ? `${envio==="falhou"?`<button class="btn-mini" onclick="reenviarOferta('${e.id}')" title="enviar a oferta pelo WhatsApp, com novo prazo de resposta">Enviar</button>`:""}<button class="btn-mini" onclick="aceitouEspera('${e.id}')" title="aceitou: agendar neste horário">Aceitou</button><button class="btn-mini" onclick="recusouEspera('${e.id}')" title="recusou ou não respondeu no prazo: volta à lista">Recusou</button>`
      : s ? `<button class="btn-mini" onclick="oferecerEspera('${e.id}','${esc(s.eventoId)}','${dia.data}')" title="oferecer ${hmTxt(s.inicio)} a ${esc(e.nome)}">Oferecer<span class="sr-only"> ${hmTxt(s.inicio)}</span></button>` : "";
    return `<div class="aq-esp-it${s?" cabe":""}${venc?" venc":""}"><span class="aq-esp-o">${i+1}</span>
      <span><b>${esc(e.nome)}</b>${e.telefone?` · ${esc(fmtTelBR(e.telefone))}`:""}<small>${esc(desc)}</small><small>${esc(extra)}${e.obs?` · ${esc(e.obs)}`:""}</small></span>
      <span class="aq-esp-bts">${o?`<span class="aq-esp-pill of">${{falhou:"não enviada", enviando:"enviando"}[envio]||"em oferta"}</span>`:s?`<span class="aq-esp-pill">cabe às ${hmTxt(s.inicio)}</span>`:venc?`<span class="aq-esp-pill of">vencida</span>`:""}${bts}
        <button class="btn-mini" onclick="editarNaLista('agenda_espera','${e.id}')" aria-label="Editar ${esc(e.nome)}">Editar</button>
        <button class="btn-mini" onclick="retirarEspera('${e.id}')" title="tirar ${esc(e.nome)} da lista de espera" aria-label="Retirar ${esc(e.nome)} da lista">✕</button></span></div>`;
  };
  return `<section class="aq-esp" aria-label="Lista de espera"><div class="aq-esp-cab"><h4>Lista de espera · ${l.length}</h4>
    <button class="btn-rap" onclick="incluirEspera()" title="incluir uma pessoa na lista de espera">Incluir<span class="sr-only"> na lista de espera</span></button></div>
    ${agq.esperaErro?`<p class="aq-esp-vazio">${esc(agq.esperaErro)}</p>`:l.length?l.map(linha).join(""):`<p class="aq-esp-vazio">Ninguém na lista. Inclua quem quer um horário mais cedo ou não achou vaga.</p>`}</section>`;
}
function incluirEspera(op={}){
  const c = op.cli || null, at = new Date(Date.now()+30*864e5).toISOString().slice(0,10);
  const profs = op.prof ? [op.prof] : ["amanda","paulo"];
  const ck = (nome, v, on, rot) => `<label class="aq-ck"><input type="checkbox" data-esp${nome}="${v}" ${on?"checked":""}> ${rot}</label>`;
  caixa(`<div class="aq-fluxo aq-esp-form"><h3>Incluir na lista de espera</h3>
    <label class="aq-campo">Nome<input id="esp-nome" class="aq-inp" value="${esc((c&&c.nome)||op.nome||"")}"></label>
    <label class="aq-campo">Telefone com DDD<input id="esp-tel" class="aq-inp" inputmode="tel" value="${esc(fmtTelBR((c&&c.telefone)||op.tel||""))}" oninput="mascararTel(this)"></label>
    <h4>Tipo</h4><div class="aq-semana">${["001","002"].map(t=>`<label class="aq-ck"><input type="radio" name="esp-tipo" value="${t}" ${(op.tipo||(c?"002":"001"))===t?"checked":""}> ${t}</label>`).join("")}</div>
    <h4>Com</h4><div class="aq-semana">${PROFS_AGENDA.map(pr=>ck("prof", pr, profs.includes(pr), esc(nomeProf(pr)))).join("")}</div>
    <h4>Dias</h4><div class="aq-semana">${[1,2,3,4,5].map(n=>ck("dia", n, true, DIA_EXTENSO[n].replace("-feira",""))).join("")}</div>
    <h4>Período</h4><div class="aq-semana">${ck("per","manha",true,"manhã")}${ck("per","tarde",true,"tarde")}</div>
    <label class="aq-campo">Até<input id="esp-ate" type="date" class="aq-inp" min="${hoje()}" value="${at}"></label>
    <label class="aq-campo">Já tem atendimento em (opcional)<input id="esp-marc" type="date" class="aq-inp" min="${hoje()}" value="${esc(op.marcado||"")}"></label>
    <label class="aq-campo">Observação (opcional)<input id="esp-obs" class="aq-inp"></label>
    <div class="aq-bts"><button class="btn-rap" onclick="fecharCaixa()">Cancelar</button><button class="btn-rap forte" id="esp-salvar">Incluir</button></div></div>`);
  document.getElementById("esp-salvar").onclick = async ()=>{
    const v = id => document.getElementById(id).value.trim(), nome = v("esp-nome").replace(/\s+/g," "), tel = v("esp-tel").replace(/\D/g,"");
    const lis = a => [...document.querySelectorAll(`[data-esp${a}]:checked`)].map(i=>i.dataset["esp"+a]);
    if(!nomeCompleto(nome)) return aviso("Informe o nome completo. A agenda não aceita agendamento apenas com o primeiro nome.");
    if(tel.length<10) return aviso("Informe o telefone com o DDD, para a oferta pelo WhatsApp.");
    const pr = lis("prof"), dias = lis("dia").map(Number), per = lis("per");
    if(!pr.length || !dias.length || !per.length) return aviso("Escolha ao menos um profissional, um dia e um período.");
    const achados = c ? [c] : D.clientes.filter(x=>dsa(x.nome).trim()===dsa(nome));
    const corpo = {nome, telefone:tel, cliente_id:achados.length===1?achados[0].id:null, tipo:(document.querySelector('[name="esp-tipo"]:checked')||{}).value||"001",
      profs:pr, dias, periodos:per, ate:v("esp-ate")||null, marcado:v("esp-marc")||null, obs:v("esp-obs")||null, criado_por:eu.id};
    try{ await api(`/rest/v1/agenda_espera`,{method:"POST",headers:{Prefer:"return=minimal"}, body:JSON.stringify(corpo)}); }
    catch(e){ return aviso("Não incluí na lista: "+msgErro(e)); }
    fecharCaixa(); aviso(`${nome} entrou na lista de espera`, false);
    await carregarEspera(true); if(visao==="agendaq") pintarAgenda();
  };
}
async function mudarEspera(id, corpo){
  await api(`/rest/v1/agenda_espera?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=minimal"}, body:JSON.stringify({...corpo, atualizado_em:new Date().toISOString()})});
  await carregarEspera(true); if(visao==="agendaq") pintarAgenda();
}
function msgOferta(e, s, data){
  const h = new Date().getHours(), pn = (e.nome||"").split(" ")[0];
  return `${h<12?"Bom dia":h<18?"Boa tarde":"Boa noite"}, ${pn}. Surgiu um horário com ${ESP_PROF[profDaVaga(s)]||nomeProf(profDaVaga(s))} na ${diaExt(data)}, dia ${dataBR(data).slice(0,5)}, às ${hmTxt(s.inicio)}, no escritório.\n\nPodemos agendar o seu atendimento nesse horário?${e.marcado?` Com a sua resposta positiva, o atendimento já agendado para ${dataBR(e.marcado).slice(0,5)} fica liberado para outra pessoa.`:""}`;
}
async function oferecerEspera(id, eventoId, data){
  const e = (agq.espera||[]).find(x=>x.id===id), dia = agq.disp && agq.disp.dias.find(d=>d.data===data);
  const s = dia && vagasDoDia(dia).find(x=>x.eventoId===eventoId);
  if(!e || !s) return aviso("A vaga ou a pessoa não está mais disponível. Atualize a agenda.");
  if(!e.telefone) return aviso("A pessoa não tem telefone na lista. Inclua o número em Editar.");
  return enviarOferta(e, s, data, s.tipoFixo===false?e.tipo:s.tipo);
}
function reenviarOferta(id){
  const e = (agq.espera||[]).find(x=>x.id===id), o = e && ultOferta(e); if(!o) return;
  if(!ofertavel(o.data, o)) return aviso("Este horário já passou ou começa em menos de 2 horas. Clique em Recusou para devolver a pessoa à lista.");
  return enviarOferta(e, {eventoId:o.eventoId, inicio:o.inicio, profissional:o.prof}, o.data, o.tipo);
}
// F1563 · a agenda recusa nome sem sobrenome (Code.gs, agendar_): sem ele, o aceite da oferta não vira atendimento
const nomeCompleto = n => { const x = String(n||"").trim(); return x.length>=5 && /\s/.test(x); };
// F1562 · o clique envia: o banco grava a oferta e a mensagem juntas, e a assistente trata a resposta
async function enviarOferta(e, s, data, tipo){
  if(!nomeCompleto(e.nome)) return aviso(`Complete o nome de ${e.nome} em Editar antes de oferecer o horário. A agenda não aceita apenas o primeiro nome.`);
  if(agq.ofertando) return; agq.ofertando = true;
  const amanha = new Date(Date.now()+864e5).toLocaleDateString("sv"), prof = profDaVaga(s);
  const ate = new Date(Date.now() + (data<=amanha ? 15 : 30)*60000);
  const oferta = {eventoId:s.eventoId, data, inicio:s.inicio, prof, tipo, ate:ate.toISOString(), por:eu.id,
    rotulo:`${diaExt(data)}, ${dataBR(data).slice(0,5)}, às ${hmTxt(s.inicio)}, com ${ESP_PROF[prof]||nomeProf(prof)}`};
  try{ await api(`/rest/v1/rpc/agenda_espera_enviar`,{method:"POST", body:JSON.stringify({p_espera:e.id, p_oferta:oferta, p_texto:msgOferta(e, s, data)})}); }
  catch(err){ return aviso("A oferta não foi enviada: "+msgErro(err)); }
  finally{ agq.ofertando = false; }
  if(agq.liberada && agq.liberada.id===s.eventoId) agq.liberada = null;
  aviso(`Oferta enviada a ${e.nome}. A assistente virtual trata a resposta até as ${ate.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}.`, false);
  const reler = async ()=>{ await carregarEspera(true); if(visao==="agendaq") pintarAgenda(); };
  setTimeout(reler, 20000);   // a ponte leva alguns segundos para enviar; a tela relê a situação da mensagem
  await reler();
}
function aceitouEspera(id){
  const e = (agq.espera||[]).find(x=>x.id===id), o = e && ultOferta(e); if(!o) return;
  const cli = e.cliente_id ? D.cliPorId.get(e.cliente_id) : null;
  abrirFluxoAgenda({data:o.data, inicio:o.inicio, prof:o.prof, vaga:{eventoId:o.eventoId, tipo:o.tipo}, cli, busca:cli?"":e.nome, tel:e.telefone||""});
  fluxo.espera = id; if(!cli) pintarFluxo();
}
async function recusouEspera(id){
  const e = (agq.espera||[]).find(x=>x.id===id); if(!e) return;
  const of = [...(e.ofertas||[])]; if(of.length) of[of.length-1] = {...of[of.length-1], resposta:"recusou", resp_em:new Date().toISOString()};
  const o = ultOferta(e);
  try{ await mudarEspera(id, {estado:"aguardando", ofertas:of}); }catch(err){ return aviso(msgErro(err)); }
  if(o){ agq.liberada = {id:o.eventoId, data:o.data}; registrarLiberada({id:o.eventoId, profissional:o.prof, data:o.data}); }   // o horário passa ao próximo da lista
  if(visao==="agendaq") pintarAgenda();
}
// F1061 · LISTA "ATENDIMENTO 2027" (pedido do Paulo, 04.12.2026): a agenda de 2027 continua fechada; quem precisa de
// atendimento apenas em 2027 entra aqui, e no início de 2027 o escritório entra em contato para agendar.
const EST2027 = {aguardando:"aguarda contato", contatado:"contatado", agendado:"agendado"};
async function carregar2027(){
  try{ agq.l2027 = await api(`/rest/v1/agenda_2027?estado=in.(aguardando,contatado,agendado)&order=criado_em.asc`); agq.erro2027 = null; }
  catch(e){ agq.l2027 = []; agq.erro2027 = msgErro(e); }
}
function quadro2027(){
  const l = agq.l2027; if(!l) return "";
  const falta = l.filter(e=>e.estado==="aguardando").length;
  const linha = (e, i) => `<div class="aq-esp-it${e.estado==="agendado"?" venc":""}"><span class="aq-esp-o">${i+1}</span>
      <span><b>${esc(e.nome)}</b>${e.telefone?` · ${esc(fmtTelBR(e.telefone))}`:""}<small>desde ${dataBR((e.criado_em||"").slice(0,10))}${e.origem==="ia"?" · incluído pela assistente virtual":""}${e.obs?` · ${esc(e.obs)}`:""}</small></span>
      <span class="aq-esp-bts"><span class="aq-esp-pill${e.estado==="aguardando"?" of":""}">${EST2027[e.estado]}</span>
        ${e.telefone?`<button class="btn-mini" onclick="zapDoNumero('${esc(e.telefone)}')" title="abrir a conversa de ${esc(e.nome)} no WhatsApp">WhatsApp</button>`:""}
        ${e.estado==="aguardando"?`<button class="btn-mini" onclick="mudar2027('${e.id}','contatado')" title="o escritório já entrou em contato">Contatado</button>`:""}
        ${e.estado!=="agendado"?`<button class="btn-mini" onclick="mudar2027('${e.id}','agendado')" title="o atendimento já foi agendado">Agendado</button>`:""}
        <button class="btn-mini" onclick="editarNaLista('agenda_2027','${e.id}')" aria-label="Editar ${esc(e.nome)}">Editar</button>
        <button class="btn-mini" onclick="mudar2027('${e.id}','retirado')" title="tirar ${esc(e.nome)} da lista" aria-label="Retirar ${esc(e.nome)} da lista">✕</button></span></div>`;
  return `<section class="aq-esp" aria-label="Atendimento 2027"><div class="aq-esp-cab"><h4>Atendimento 2027 · ${falta} aguardam contato</h4>
    <button class="btn-rap" onclick="incluir2027()" title="incluir quem precisa de atendimento apenas em 2027">Incluir<span class="sr-only"> na lista Atendimento 2027</span></button></div>
    ${agq.erro2027?`<p class="aq-esp-vazio">${esc(agq.erro2027)}</p>`:l.length?l.map(linha).join(""):`<p class="aq-esp-vazio">Ninguém na lista. Inclua quem precisa de atendimento apenas em 2027; o escritório entra em contato no início do ano.</p>`}</section>`;
}
function incluir2027(){
  caixa(`<div class="aq-fluxo aq-esp-form"><h3>Incluir em Atendimento 2027</h3>
    <label class="aq-campo">Nome<input id="a27-nome" class="aq-inp"></label>
    <label class="aq-campo">Telefone com DDD<input id="a27-tel" class="aq-inp" inputmode="tel" oninput="mascararTel(this)"></label>
    <label class="aq-campo">Observação (opcional)<input id="a27-obs" class="aq-inp"></label>
    <div class="aq-bts"><button class="btn-rap" onclick="fecharCaixa()">Cancelar</button><button class="btn-rap forte" id="a27-salvar">Incluir</button></div></div>`);
  document.getElementById("a27-salvar").onclick = async ()=>{
    const v = id => document.getElementById(id).value.trim(), nome = v("a27-nome").replace(/\s+/g," "), tel = v("a27-tel").replace(/\D/g,"");
    if(nome.length<3) return aviso("Informe o nome.");
    if(tel.length<10) return aviso("Informe o telefone com o DDD, para o contato em 2027.");
    const achados = D.clientes.filter(x=>dsa(x.nome).trim()===dsa(nome));
    const corpo = {nome, telefone:tel, cliente_id:achados.length===1?achados[0].id:null, obs:v("a27-obs")||null, criado_por:eu.id};
    try{ await api(`/rest/v1/agenda_2027`,{method:"POST",headers:{Prefer:"return=minimal"}, body:JSON.stringify(corpo)}); }
    catch(e){ return aviso("Não incluí na lista: "+msgErro(e)); }
    fecharCaixa(); aviso(`${nome} entrou na lista Atendimento 2027`, false);
    await carregar2027(); if(visao==="agendaq") pintarAgenda();
  };
}
function agendarNaVaga(dia, eventoId){
  const s = vagasDoDia(dia).find(x=>x.eventoId===eventoId); if(!s) return;
  // o dia do mês adiante entra na agenda do profissional, de onde o passo do horário lê os dias (como agendarPeloZap)
  const pr = s.profissional || (agq.prof==="todos" ? "paulo" : agq.prof), dPr = agq.mes && agq.mesPor && agq.mesPor[pr] && agq.mesPor[pr].dias.find(d=>d.data===dia.data);
  if(dPr && agq.cache[pr] && !agq.cache[pr].dias.some(d=>d.data===dia.data))
    agq.cache[pr] = {...agq.cache[pr], dias:[...agq.cache[pr].dias, dPr].sort((a, b)=>a.data<b.data?-1:1)};
  abrirFluxoAgenda({data:dia.data, inicio:s.inicio, prof:s.profissional || (agq.prof==="todos" ? "paulo" : agq.prof), vaga:{eventoId, tipo:s.tipoFixo===false ? null : s.tipo}});
}
// F281 · A AGENDA NO WHATSAPP (pedido do Paulo, 26.10.2026): no canto de baixo à direita da tela do WhatsApp, os dias
// com vaga do Paulo, do Marcos e da Amanda, cada um na sua cor, e o clique na vaga abre o agendamento ali mesmo, já com
// o cliente da conversa aberta (ou o nome e o telefone do contato, se não for cliente). Lê a agenda Completa.
let zag = { aberta:null, prof:"todos", dia:null, desde:null, longe:null, longePor:null, longeErro:null, longeCarr:false };
function zagAberta(){ if(visao!=="whatsapp") return !!zag.fora; if(zag.aberta===null){ const v = ler("crm_zap_agenda"); zag.aberta = v==="1"; /* F377 · nasce recolhida: aberta, cobria a ficha do cliente e a conversa */ } return zag.aberta; }
function zagAlternar(){
  if(visao==="whatsapp"){ zag.aberta = !zagAberta(); guardar("crm_zap_agenda", zag.aberta ? "1" : "0"); } else zag.fora = !zag.fora;
  pintarAgendaZap(); if(zagAberta()) zagCarregar();
}
// F897 · botão Agendar ao lado do Indicar à IA: um clique abre as vagas livres para o cliente da conversa
function agendarAtendZap(){ if(!zagAberta()) zagAlternar(); else zagCarregar(); }
function zagProf(pr){ zag.prof = pr; zag.dia = null; pintarAgendaZap(); }
function zagDia(d){ zag.dia = zag.dia===d ? "" : d; pintarAgendaZap(); }
// as vagas da Completa por dia, só dos profissionais escolhidos
function zagDias(){
  const r = zag.desde ? zag.longe : agq.cache.todos; if(!r) return [];
  return r.dias.map(d=>({d, v:vagasDoDia(d).map(s=>({...s, profissional:s.profissional||"paulo"})).filter(s=>zag.prof==="todos" || s.profissional===zag.prof)}))
    .filter(x=>x.v.length);
}
// F852 · fora do WhatsApp, a Agenda flutuante agenda para o cliente da ficha aberta
const cliDaAgenda = c => (c && c.cliente_id && D.cliPorId.get(c.cliente_id)) || (!c && clienteAberto && D.cliPorId.get(clienteAberto)) || null;
function zagConversa(){ return visao==="whatsapp" && zapAberta ? zapConvs.find(c=>c.id===zapAberta) || null : null; }
const telDaConversa = c => { const d = String((c&&c.telefone)||"").replace(/\D/g,""); return /^55\d{10,11}$/.test(d) ? d.slice(2) : d; };
function pintarAgendaZap(){
  const el = document.getElementById("zap-ag"); if(!el) return;
  el.hidden = visao==="agendaq";   // na própria Agenda o botão sobra
  const profs = PROFS_AGENDA, todos = zag.desde ? !!zag.longe : profs.every(pr=>agq.cache[pr]);
  const dias = zagDias(), total = dias.reduce((n, x)=>n + x.v.length, 0);
  if(!zagAberta()){
    el.innerHTML = `<button class="zag-pilula" onclick="zagAlternar()" aria-expanded="false" aria-label="Agenda de atendimentos" title="abrir a agenda de atendimentos">
      ${zic("agenda",20)}<span class="zag-t">${profs.map(pr=>`<i class="aq-bola p-${pr}"></i>`).join("")}Agenda${todos?` · ${total} ${total===1?"vaga":"vagas"}`:""}</span></button>`;
    return;
  }
  let corpo;
  if(!agendaUrl() || !agendaToken()) corpo = `<p class="zag-vazio">A agenda não está conectada neste navegador. <a href="#" onclick="event.preventDefault();irPara('agendaq')">Conectar na Agenda</a></p>`;
  else if(zag.desde && zag.longeErro) corpo = `<p class="zag-vazio">${esc(zag.longeErro)}</p>`;
  else if(zag.desde && !todos) corpo = `<p class="zag-vazio">procurando as vagas a partir de ${dataBR(zag.desde)}…</p>`;
  else if(agq.erro && !todos) corpo = `<p class="zag-vazio">${esc(agq.erro.message)} <button class="btn-mini" onclick="zagCarregar(true)" title="tentar de novo"><span aria-hidden="true">Repetir</span><span class="sr-only">tentar de novo</span></button></p>`;
  else if(!todos) corpo = `${esqueletoLinhas(5)}`;
  else if(!dias.length) corpo = `<p class="zag-vazio">Nenhuma vaga livre ${zag.desde?`a partir de ${dataBR(zag.desde)}`:"nos próximos dias"}${zag.prof==="todos"?"":` de ${esc(nomeProf(zag.prof))}`}.</p>${zagMais()}`;
  else {
    if(zag.dia===null || (zag.dia && !dias.some(x=>x.d.data===zag.dia))) zag.dia = dias[0].d.data;
    corpo = dias.map(({d, v})=>{
      const por = profs.map(pr=>[pr, v.filter(s=>s.profissional===pr)]).filter(([, l])=>l.length);
      const aberto = d.data===zag.dia;
      return `<button class="zag-dia" data-zagdia="${d.data}" aria-expanded="${aberto}" onclick="zagDia('${d.data}')"><b>${siglaData(d.data)}</b>
          <span class="zag-conta">${por.map(([pr, l])=>`<span class="zag-n p-${pr}" title="${esc(nomeProf(pr))}: ${l.length} ${l.length===1?"vaga":"vagas"}">${esc(nomeProf(pr))} ${l.length}</span>`).join("")}</span></button>
        ${aberto ? `<div class="zag-vagas">${por.map(([pr, l])=>`<div class="zag-prof"><span><i class="aq-bola p-${pr}"></i>${esc(nomeProf(pr))}</span>
          <div class="zag-hs">${l.map(s=>`<button class="zag-vaga p-${pr} t${s.tipo}" data-zagvaga="${esc(s.eventoId)}" onclick="agendarPeloZap('${d.data}','${esc(s.eventoId)}')"
            title="agendar com ${esc(nomeProf(pr))} em ${dataBR(d.data)} às ${s.inicio}">${s.inicio}<small>${s.tipoFixo===false ? `${minDaVaga(s)} min` : s.tipo}</small></button>`).join("")}</div></div>`).join("")}</div>` : ""}`;
    }).join("") + zagMais();
  }
  const c = zagConversa(), cli = cliDaAgenda(c);
  el.innerHTML = `<section class="zag-cx" aria-label="Agenda de atendimentos">
    <div class="zag-cab"><h3><button type="button" class="zag-tit" onclick="irPara('agendaq')" title="abrir a tela da Agenda">Agenda de atendimentos</button></h3>
      <button onclick="zagCarregar(true)" title="atualizar as vagas" aria-label="Atualizar as vagas">↻</button>
      <button onclick="zagAlternar()" title="recolher a agenda" aria-label="Recolher a agenda">▾</button></div>
    <div class="zag-profs"><div class="seg-colab" role="group" aria-label="Profissional">${[["todos","Todos"], ...profs.map(pr=>[pr, nomeProf(pr)])].map(([id, nm])=>
      `<button data-zagprof="${id}" aria-pressed="${zag.prof===id}" class="${zag.prof===id?"on":""}" onclick="zagProf('${id}')">${id==="todos"?"":`<i class="aq-bola p-${id}"></i>`}${esc(nm)}</button>`).join("")}</div></div>
    <div class="zag-desde"><label for="zag-desde">A partir de</label>
      <input type="date" id="zag-desde" min="${hoje()}" value="${zag.desde||""}" onchange="zagBuscar(this.value)">
      ${zag.desde?`<button class="zl-link" onclick="zagBuscar('')" title="voltar às próximas"><span aria-hidden="true">Próximas</span><span class="sr-only">voltar às próximas</span></button>`:""}</div>
    <p class="zag-para">${c || cli ? `Agendar para: <b>${esc(cli ? cli.nome : (c.nome_perfil || fmtTelBR(telDaConversa(c))))}</b>${cli?"":" (não é cliente)"}` : visao==="whatsapp" ? "Clique na vaga para agendar sem sair do WhatsApp." : "Clique na vaga para agendar."}</p>
    <div class="zag-corpo">${corpo}</div></section>`;
}
// "Mais datas": continua do dia seguinte ao último que a busca trouxe
function zagMais(){
  const r = zag.desde ? zag.longe : agq.cache.todos, ult = r && r.dias.length && r.dias[r.dias.length-1].data;
  // F1175 · qualquer colaborador agenda em horário avulso (fora das vagas e do expediente) direto do painel
  const outro = `<button class="zag-mais" onclick="agendarOutroHorario()">Outro horário, fora das vagas</button>`;
  if(!ult || zag.longeErro) return outro;
  const dep = new Date(ult+"T12:00:00"); dep.setDate(dep.getDate()+1);
  return `<button class="zag-mais" onclick="zagBuscar('${dep.toISOString().slice(0,10)}')">Mais datas, depois de ${dataBR(ult)}</button>${outro}`;
}
function agendarOutroHorario(){ const c = zagConversa(), cli = cliDaAgenda(c);
  abrirFluxoAgenda({cli, tel:telDaConversa(c), busca:c && !cli ? (c.nome_perfil||"") : "", livre:true}); }
// F281 · procurar a partir de uma data adiante (o cliente que quer janeiro): as três agendas a partir dela, sem mexer na agenda de hoje
async function zagBuscar(desde){
  desde = desde && desde > hoje() ? desde : "";
  Object.assign(zag, {desde:desde||null, longe:null, longePor:null, longeErro:null, dia:null});
  pintarAgendaZap();
  if(!desde) return;
  try{
    const rs = await Promise.all(PROFS_AGENDA.map(pr=>agendaApi("disponibilidade", {profissional:pr, desde, dias: pr==="paulo" ? 5 : 25})));
    if(zag.desde!==desde) return;
    // a versão antiga do Apps Script não conhece o "desde" e devolve as datas de hoje
    if(rs.some(r=>r.dias.length && r.dias[0].data < desde)) zag.longeErro = "Para procurar datas adiante, a agenda do Google precisa da versão nova do Apps Script (F281). Até lá, aparecem só as próximas datas.";
    else { zag.longePor = Object.fromEntries(PROFS_AGENDA.map((pr, i)=>[pr, rs[i]])); zag.longe = {dias: juntarDias(rs)}; }
  }catch(e){ if(zag.desde===desde) zag.longeErro = e.message; }
  if(zag.desde===desde) pintarAgendaZap();
}
// as três agendas: a primeira vez, e de novo quando passou um minuto (ou no ↻)
async function zagCarregar(forcar){
  if(!agendaUrl() || !agendaToken()) return pintarAgendaZap();
  const velho = !PROFS_AGENDA.every(pr=>agq.cache[pr]) || Date.now() - (agq.em||0) > 60000;
  if(!forcar && !velho){ if(!agq.cache.todos){ juntarCompleta(); pintarAgendaZap(); } return; }
  pintarAgendaZap();
  await carregarCompleta().catch(()=>{});
  pintarAgendaZap();
}
function agendarPeloZap(data, eventoId){
  const dia = ((zag.desde ? zag.longe : agq.cache.todos)||{dias:[]}).dias.find(d=>d.data===data);
  const s = vagasDoDia(dia).find(x=>x.eventoId===eventoId); if(!s) return;
  // a data adiante entra na agenda do profissional, que é de onde o passo do horário lê os dias
  const pr = s.profissional||"paulo", dPr = zag.longePor && zag.longePor[pr] && zag.longePor[pr].dias.find(d=>d.data===data);
  if(dPr && agq.cache[pr] && !agq.cache[pr].dias.some(d=>d.data===data))
    agq.cache[pr] = {...agq.cache[pr], dias:[...agq.cache[pr].dias, dPr].sort((a, b)=>a.data<b.data?-1:1)};
  const c = zagConversa(), cli = cliDaAgenda(c);
  abrirFluxoAgenda({data, inicio:s.inicio, prof:s.profissional||"paulo", vaga:{eventoId, tipo:s.tipoFixo===false ? null : s.tipo},
    cli, tel:telDaConversa(c), busca:c && !cli ? (c.nome_perfil||"") : ""});
}
const AQ_INI0 = 8*60, AQ_FIM0 = 18*60+30, AQ_PX = 24;   // 24 px a cada 15 minutos
function linhaDoTempoAgenda(dia, r){
  if(dia.bloqueado) return `<div class="aq-vazio">Dia bloqueado por feriado ou férias.</div>`;
  // F1177 · o atendimento avulso antes das 8h ou depois das 18h30 alarga a linha do tempo (o de 18:30 não aparecia)
  const AQ_INI = Math.min(AQ_INI0, ...dia.eventos.map(e=>Math.floor(hmMin(e.inicio)/30)*30).filter(Number.isFinite));
  const AQ_FIM = Math.max(AQ_FIM0, ...dia.eventos.map(e=>Math.ceil(hmMin(e.fim)/30)*30).filter(Number.isFinite));
  const y = hm => (hmMin(hm)-AQ_INI)/15*AQ_PX;
  const alto = (AQ_FIM-AQ_INI)/15*AQ_PX;
  const horas = []; for(let m=AQ_INI; m<=AQ_FIM; m+=30) horas.push(m);
  // F1215 · uma coluna por profissional, na cor da agenda dele (na Completa, três; na agenda de um, uma)
  const profs = agq.prof==="todos" ? PROFS_AGENDA : [agq.prof];
  const profDe = e => e.profissional || (agq.prof==="todos" ? "paulo" : agq.prof);
  const passado = dia.data < hoje();
  const bloco = (e, nR) => {
    const por = autoriaAgenda(e), pr = profDe(e);
    const top = Math.max(0,y(e.inicio)), h = Math.max(AQ_PX-2, y(e.fim)-Math.max(0,y(e.inicio))-2);
    const fundo = !e.atendimento && !e.vaga;
    const pos = `top:${top}px;height:${h}px;left:calc(${fundo?0:e._raia}*100%/${nR});width:calc(${fundo?"100%":`100%/${nR}`} - 4px)`;
    if(e.vaga && vagaPassou(dia.data, e.inicio)) return `<div class="aq-ev outro" style="${pos}" title="vaga não usada · ${e.inicio} às ${e.fim} · o horário já passou"><span class="aq-ev-h">${e.inicio}–${e.fim}</span><b>Horário passado</b></div>`;
    if(e.vaga) return `<button class="aq-ev aq-ev-vaga p-${pr} t${e.tipo}" data-aqvaga="${esc(e.id)}" style="${pos}"
      title="vaga livre ${esc(e.tipoFixo===false?"":e.tipo||"")} · ${e.inicio} às ${e.fim} · clique para agendar${por.longa?" · "+esc(por.longa):""}"><span class="aq-ev-h">${e.inicio}${e.tipoFixo===false?"":` · ${esc(e.tipo||"")}`} · livre</span>${por.curta?`<span class="aq-ev-por">${esc(por.curta)}</span>`:""}</button>`;
    // a cor é do profissional; compromisso que não é atendimento fica cinza
    const cls = e.atendimento ? `aq-ev p-${pr} t${e.tipo}` : "aq-ev outro";
    const nome = e.atendimento ? (e.nome || e.titulo.replace(/^\s*00[12]\s*-\s*/,"").replace(/\s*-\s*(n[ãa]o confirmado|confirmado)\s*$/i,"")) : e.titulo;
    // F422ab: o evento de 15 minutos põe o nome na linha da hora, porque a segunda linha ficava cortada
    const curto = hmMin(e.fim)-hmMin(e.inicio) <= 15 ? " aq-curto" : "";
    return `<button class="${cls}${curto}" data-aqev="${esc(e.id)}" style="${pos}"
      ${e.atendimento?"":"tabindex=\"-1\""} title="${esc(e.titulo)} · ${e.inicio} às ${e.fim}${por.longa?" · "+esc(por.longa):""}">
      <span class="aq-ev-h">${e.inicio}–${e.fim}${e.atendimento?` · ${e.tipo}<span class="aq-selo ${e.confirmado?"ok":""}">${e.confirmado?"Confirmado":"Não confirmado"}</span>`:""}</span>
      <b>${esc(nome)}</b>${por.curta?`<span class="aq-ev-por">${esc(por.curta)}</span>`:""}</button>`;
  };
  const reservas = (r.dias.find(d=>d.data===dia.data)||{}).reservas || dia.reservas || [];
  const cols = profs.map(pr=>{
    // sobreposições antigas (lançadas à mão) lado a lado, em raias, dentro da coluna
    const evs = dia.eventos.filter(e=>profDe(e)===pr && hmMin(e.fim)>AQ_INI && hmMin(e.inicio)<AQ_FIM).slice().sort((a,b)=>hmMin(a.inicio)-hmMin(b.inicio));
    // o compromisso que não é atendimento fica ao fundo, na largura toda, e não abre raia (o almoço sem cor dividia a coluna)
    const raias = []; evs.forEach(e=>{ if(!e.atendimento && !e.vaga){ e._raia=0; return; } let i=raias.findIndex(f=>f<=hmMin(e.inicio)); if(i<0){ i=raias.length; raias.push(0); } raias[i]=hmMin(e.fim); e._raia=i; });
    const nR = Math.max(1, raias.length);
    evs.sort((a, b)=>(!!(a.atendimento||a.vaga)) - (!!(b.atendimento||b.vaga)));   // o de fundo primeiro, por baixo
    const nAt = evs.filter(e=>e.atendimento && !e.vaga).length, nV = evs.filter(e=>e.vaga && !vagaPassou(dia.data, e.inicio)).length;
    return { pr, nAt, nV, html: `<div class="aq-col" data-aqcol="${pr}" data-aqini="${AQ_INI}"${passado?"":` title="Clique num horário vazio para agendar fora das vagas com ${esc(nomeProf(pr))}"`}>
        ${horas.map(m=>`<i class="aq-linha${m%60?" meia":""}" style="top:${(m-AQ_INI)/15*AQ_PX}px"></i>`).join("")}
        ${pr==="paulo" ? `<div class="aq-almoco" style="top:${y("12:30")}px;height:${y("13:30")-y("12:30")}px"><span>Almoço</span></div>` : ""}
        ${pr==="paulo" ? reservas.map(v=>`<div class="aq-reserva" style="top:${y(v.inicio)}px;height:${y(v.fim)-y(v.inicio)}px"><span>Encaixe urgente, somente Paulo</span></div>`).join("") : ""}
        <div class="aq-evs">${evs.map(e=>bloco(e, nR)).join("")}</div></div>` };
  });
  const grade = `grid-template-columns:52px repeat(${profs.length},minmax(0,1fr))`;
  return `<div class="aq-tempo-cab"><b>${diaExt(dia.data).replace(/^./,c=>c.toUpperCase())}, ${dataBR(dia.data)}</b>
      ${passado?"":`<button class="btn-mini" data-aqoutro="1" title="Agendar fora das vagas">Outro horário</button>`}
      <span class="aq-leg"><i class="aq-sw-vaga"></i>vaga livre <i class="outro"></i>outro compromisso</span></div>
    <div class="aq-cols-cab" style="${grade}"><span></span>${cols.map(c=>`<div class="aq-col-cab"><span class="aq-av p-${c.pr}" aria-hidden="true">${esc(nomeProf(c.pr).charAt(0))}</span>
      <b>${esc(nomeProf(c.pr))}</b><span>${c.nAt} ${c.nAt===1?"atend.":"atend."} · ${c.nV} ${c.nV===1?"vaga":"vagas"}</span></div>`).join("")}</div>
    <div class="aq-tempo" style="height:${alto}px;${grade}">
      <div class="aq-horas">${horas.map(m=>`<span style="top:${(m-AQ_INI)/15*AQ_PX}px">${String(Math.floor(m/60)).padStart(2,"0")}:${String(m%60).padStart(2,"0")}</span>`).join("")}</div>
      ${cols.map(c=>c.html).join("")}
    </div>`;
}
// F1215 · o clique na área vazia da coluna abre o agendamento fora das vagas, no horário clicado (de 15 em 15 minutos)
function cliqueColunaAgenda(col, ev, data){
  if(ev.target.closest(".aq-ev") || data < hoje()) return;
  const m = +col.dataset.aqini + Math.floor((ev.clientY - col.getBoundingClientRect().top)/AQ_PX)*15;
  abrirFluxoAgenda({data, prof:col.dataset.aqcol, inicio:`${String(Math.floor(m/60)).padStart(2,"0")}:${String(m%60).padStart(2,"0")}`, livre:true});
}
// F1215 · no celular, o dia em lista: abas por profissional (na Completa), atendimentos com a borda na cor da agenda,
// vagas numa linha de horários tocáveis e o botão do horário fora das vagas
function diaCelularAgenda(dia){
  if(dia.bloqueado) return `<div class="aq-vazio">Dia bloqueado por feriado ou férias.</div>`;
  const profs = agq.prof==="todos" ? PROFS_AGENDA : [agq.prof];
  const profDe = e => e.profissional || (agq.prof==="todos" ? "paulo" : agq.prof);
  const ats = pr => dia.eventos.filter(e=>e.atendimento && !e.vaga && profDe(e)===pr).sort((a, b)=>hmMin(a.inicio)-hmMin(b.inicio));
  const aba = profs.includes(agq.aba) ? agq.aba : profs[0];
  const vagas = vagasDoDia(dia).filter(s=>profDe(s)===aba);
  const outros = dia.eventos.filter(e=>!e.atendimento && !e.vaga && profDe(e)===aba).sort((a, b)=>hmMin(a.inicio)-hmMin(b.inicio));
  const nomeDia = diaExt(dia.data).split("-")[0];
  return `<section class="aq-cel" aria-label="Atendimentos do dia">
    <h4>${nomeDia.charAt(0).toUpperCase()+nomeDia.slice(1)}, ${dataBR(dia.data).slice(0,5)}</h4>
    ${profs.length>1 ? `<div class="aq-abas" role="tablist">${profs.map(pr=>`<button role="tab" aria-selected="${pr===aba}" class="${pr===aba?"on ":""}p-${pr}" data-aqaba="${pr}">${esc(nomeProf(pr))} · ${ats(pr).length}</button>`).join("")}</div>` : ""}
    <ul class="aq-cel-lista">${[...ats(aba), ...outros].sort((a, b)=>hmMin(a.inicio)-hmMin(b.inicio)).map(e=>e.atendimento
      ? `<li><button class="aq-cel-at p-${aba}" data-aqev="${esc(e.id)}"><b>${e.inicio}</b><span><b>${esc(nomeDoEvento(e))}</b><small>${esc(e.tipo||"")} · ${e.confirmado?"confirmado":"a confirmar"} · ${e.modalidade==="remoto"?"por vídeo":"presencial"}</small></span></button></li>`
      : `<li><div class="aq-cel-at outro"><b>${e.inicio}</b><span>${esc(e.titulo||"")}</span></div></li>`).join("") || `<li class="meio-sub">Nenhum atendimento.</li>`}</ul>
    ${vagas.length ? `<h4>Vagas livres · toque para agendar</h4><div class="aq-cel-vagas">${vagas.map(x=>`<button type="button" class="aq-vaga p-${aba} t${x.tipo}" data-aqvaga="${esc(x.eventoId)}">${x.inicio}${x.tipoFixo===false?"":` · ${x.tipo}`}<span class="sr-only"> · ${rotVaga(x)} · ${esc(nomeProf(aba))}</span></button>`).join("")}</div>` : ""}
    ${dia.data < hoje() ? "" : `<button class="btn-rap aq-cel-outro" data-aqoutro="1" data-aqprof="${aba}">Outro horário, fora das vagas</button>`}
  </section>`;
}
// F406 · quem incluiu, quem alterou por último e, na vaga devolvida, quem a liberou (gravado pelo Apps Script no evento)
function autoriaAgenda(e){
  const em = d => d ? ` em ${d}` : "";
  if(e.vaga) return e.liberadoPor ? {curta:`liberada por ${e.liberadoPor}`, longa:`liberada por ${e.liberadoPor}${em(e.liberadoEm)}`} : {curta:"", longa:""};
  const curta = [e.agendadoPor && `por ${e.agendadoPor}`, e.alteradoPor && `${e.alteradoPor} ${e.alteracao||"alterou"}`].filter(Boolean).join(" · ");
  const longa = [e.agendadoPor && `Agendado por ${e.agendadoPor}${em(e.agendadoEm)}`, e.alteradoPor && `${e.alteradoPor} ${e.alteracao||"alterou"}${em(e.alteradoEm)}`].filter(Boolean).join(". ");
  return {curta, longa};
}
function menuEventoAgenda(el, ev){
  if(!ev || !ev.atendimento) return;
  document.querySelectorAll(".aq-menu").forEach(m=>m.remove());
  // lançado à mão no Google Agenda: só Confirmar e Abrir cliente (instrução 5.3.4)
  const podeMexer = ev.origemCrm;
  const m = document.createElement("div"); m.className = "aq-menu"; m.setAttribute("role","menu");
  const op = (acao, rot) => `<button role="menuitem" data-aqop="${acao}">${rot}</button>`;
  const por = autoriaAgenda(ev).longa;
  m.innerHTML = (por ? `<div class="aq-menu-por">${esc(por)}</div>` : "") + op("editar","Editar") + (ev.confirmado ? "" : op("confirmar","Confirmar"))
    + (podeMexer ? op("remarcar","Remarcar") : "")
    + op("cancelar","Cancelar")
    + (podeCadastrar() ? op("chegou","Chegou para o atendimento") : "")
    + op("abrir","Abrir cliente")
    + (ev.origemCrm ? op("whats","Copiar mensagem de WhatsApp") : "");
  document.body.appendChild(m);
  const r = el.getBoundingClientRect();
  m.style.top = Math.min(window.innerHeight-m.offsetHeight-8, r.top)+"px";
  m.style.left = Math.min(window.innerWidth-m.offsetWidth-8, r.right+6)+"px";
  const fora = e => { if(!m.contains(e.target)){ m.remove(); document.removeEventListener("click", fora, true); } };
  setTimeout(()=>document.addEventListener("click", fora, true));
  m.querySelectorAll("[data-aqop]").forEach(b=>b.onclick=async()=>{ m.remove(); await acaoEventoAgenda(b.dataset.aqop, ev); });
}
// F250e · Editar o atendimento já marcado, também o lançado à mão no Google Agenda: o nome e o telefone; o tipo e o status ficam
const nomeDoEvento = ev => ev.nome || ev.titulo.replace(/^\s*00[12]\s*-\s*/,"").replace(/\s*-\s*(n[ãa]o confirmado|confirmado)\s*$/i,"");
function editarEventoAgenda(ev){
  caixa(`<div class="aq-fluxo"><h3>Editar o atendimento <span class="aq-tipo">${esc(ev.tipo||"")} · ${dataBR(ev.data)} às ${hmTxt(ev.inicio)}</span></h3>
    <label class="aq-campo">Nome do cliente<input id="aq-ed-nome" class="aq-inp" value="${esc(nomeDoEvento(ev))}"></label>
    <label class="aq-campo">Telefone com DDD<input id="aq-ed-tel" class="aq-inp" inputmode="tel" value="${esc(fmtTelBR(ev.telefone||""))}" oninput="mascararTel(this)"></label>
    <div class="aq-bts"><button class="btn-rap" onclick="fecharCaixa()">Cancelar</button><button class="btn-rap forte" id="aq-ed-salvar">Salvar</button></div></div>`);
  document.getElementById("aq-ed-salvar").onclick = async ()=>{
    const nome = document.getElementById("aq-ed-nome").value.replace(/\s+/g," ").trim(), tel = document.getElementById("aq-ed-tel").value.replace(/\D/g,"");
    if(nome.length<3) return aviso("Informe o nome do cliente.");
    try{ await agendaApi("editar", {eventId:ev.id, nome, telefone:tel}); }
    catch(e){ return aviso(e.codigo==="ACAO_INVALIDA" ? "O Apps Script da agenda ainda está na versão antiga: implante a F250e para poder editar." : e.message); }
    fecharCaixa(); await agRecarrega();
    avisoDesfazer("Atendimento atualizado", async ()=>{ try{ await agendaApi("editar", {eventId:ev.id, nome:nomeDoEvento(ev), telefone:String(ev.telefone||"").replace(/\D/g,"")}); }catch(e){ return aviso(e.message); } await agRecarrega(); });
  };
  // F253 · o cursor vai ao nome só se ninguém já começou a digitar em outro campo da janela
  setTimeout(()=>{ const i = document.getElementById("aq-ed-nome"), a = document.activeElement; if(i && !(a && a.matches && a.matches("input,textarea,select"))){ i.focus(); i.select(); } }, 30);
}
// F884 · o clienteId gravado no agendamento não muda quando a equipe edita o nome (telefone do casal):
// se o nome do evento não é o da ficha gravada e há um único cliente com esse nome, vale o nome
function clienteDoEvento(ev){
  const nome = dsa(nomeDoEvento(ev).trim());
  const achados = (D.clientes||[]).filter(c=>c.nome && dsa(c.nome).trim()===nome);
  const gravado = ev.clienteId && D.cliPorId.get(ev.clienteId);
  if(gravado && (dsa((gravado.nome||"").trim())===nome || achados.length!==1)) return gravado;
  if(achados.length===1) return achados[0];
  // o atendimento lançado direto no Google ("002-Zila") não tem o nome completo: o telefone da descrição desempata
  const porTel = ev.telefone ? clientesDoTelefone(ev.telefone) : [];
  return porTel.length===1 ? porTel[0] : null;
}
const agRecarrega = async () => { await carregarAgenda(); if(agq.prof!=="paulo") await carregarAgenda("paulo"); montarSidebar(); if(visao==="agendaq") pintarAgenda(); };
// F1549 · Desfazer do cancelar e do remarcar: o atendimento volta ao horário de antes, na mesma vaga se ele nasceu de uma
function desfazAtendimento(ev, novoId, c, marca){
  return async () => {
    const e = [agq.disp, ...Object.values(agq.cache)].filter(Boolean).flatMap(r=>r.dias||[]).flatMap(d=>d.eventos||[]).find(x=>x.id===ev.id);
    const vaga = !!(e && e.vaga), dado = {profissional:ev.profissional, data:ev.data, inicio:ev.inicio, eventoId:vaga ? ev.id : "", foraDaVaga:!vaga};
    try{
      const r = await (novoId ? agendaApi("remarcar", {...dado, eventId:novoId})
        : agendaApi("agendar", {...dado, tipo:ev.tipo, nome:nomeDoEvento(ev), telefone:ev.telefone||"", clienteId:(c||{}).id||ev.clienteId||"", modalidade:ev.modalidade, orientacoesConfirmadas:true}));
      if(ev.confirmado) await agendaApi("confirmar", {eventId:r.evento.id});
      if(agq.liberada && agq.liberada.id===ev.id) agq.liberada = null;
      if(c) await registrarAgendaNoCliente(c, `Atendimento com ${nomeProf(ev.profissional)} mantido em ${dataBR(ev.data)} às ${hmTxt(ev.inicio)} (${ev.tipo}): ${novoId ? "remarcação" : "cancelamento"} ${novoId ? "desfeita" : "desfeito"}, por ${(eu.nome||"").split(" ")[0]}.`, marca ? {...marca, eventId:r.evento.id} : null);
    }catch(x){ return aviso(x.message); }
    if(document.querySelector("#modal .aq-fluxo")) fecharCaixa();
    await agRecarrega();
  };
}
async function acaoEventoAgenda(acao, ev){
  let volta = null;
  try{
    if(acao==="confirmar"){ await agendaApi("confirmar",{eventId:ev.id}); aviso("Atendimento confirmado", false); }
    else if(acao==="cancelar"){
      if(!await confirmar(`Cancelar o atendimento de ${ev.nome||ev.titulo} em ${dataBR(ev.data)} às ${hmTxt(ev.inicio)}?`)) return;
      await agendaApi("cancelar",{eventId:ev.id});
      agq.liberada = {id:ev.id, data:ev.data};   // F456 · a vaga volta e é oferecida à lista de espera
      registrarLiberada(ev);
      const c = clienteDoEvento(ev);
      volta = desfazAtendimento(ev, null, c, c && (c.campos||{}).agenda_quarta);
      if(c) await registrarAgendaNoCliente(c, `Atendimento presencial com ${nomeProf(ev.profissional)} de ${dataBR(ev.data)} às ${hmTxt(ev.inicio)} (${ev.tipo}) cancelado, por ${(eu.nome||"").split(" ")[0]}.`, null);
    }
    else if(acao==="remarcar"){ return abrirFluxoAgenda({remarcar:ev}); }
    else if(acao==="editar"){ return editarEventoAgenda(ev); }
    else if(acao==="chegou"){   // F425 · o cliente chegou: a ficha e a janela do balcão (CPF, senha do gov.br, dossiê, aviso)
      const c = clienteDoEvento(ev);
      if(!c) return chegouNovo(ev);
      await abrirFicha(c.id); return chegouAtendimento(c.id);
    }
    else if(acao==="abrir"){ const c = clienteDoEvento(ev); return c ? abrirFicha(c.id) : aviso("Não achei este cliente no CRM pelo nome do evento."); }
    else if(acao==="whats"){ try{ await navigator.clipboard.writeText(msgAgendaWhats(ev.nome, ev.data, ev.inicio, ev.tipo, ev.profissional, ev.modalidade)); }catch(e){} aviso("Mensagem copiada", false); return; }
  }catch(e){ aviso(e.message); }
  await agRecarrega();
  if(volta) avisoDesfazer("Atendimento cancelado", volta);
}
// F1431 · cada advogado abre e fecha a própria agenda; o administrador, as três (decisão do Paulo, 24.12.2026)
function agDono(){ const r = agq.disp || agq.cache.paulo || {}, admin = r.papel==="admin", meu = r.meu || null;
  return { admin, meu, pode: admin || !!meu, filtra: l => admin ? l : l.filter(x => x.id===meu), de: id => admin || id===meu }; }
// ── F152 · os dias de atendimento: dias fixos e trocas pontuais
async function abrirDiasAgenda(prof){
  const dono = agDono(); prof = dono.admin ? (prof || (agq.prof!=="todos" && agq.prof) || "paulo") : dono.meu;
  if(!prof) return aviso("Apenas o advogado muda a própria agenda.");
  const r = agq.cache[prof] || await carregarAgenda(prof);
  if(!r) return aviso("A agenda não respondeu.");
  const aj = r.ajustes || {dias:[], extras:[], folgas:[]};
  const lista = dono.filtra(r.profissionais || []), mot = aj.motivos || {};
  const hojeIso = hoje(), proximos = r.dias.map(d=>d.data);
  caixa(`<div class="aq-fluxo aq-diasfixos">
    <h3>Dias de atendimento</h3>
    <div class="aq-profsel">${lista.map(x=>`<button class="${prof===x.id?"on":""}" data-djprof="${x.id}"><i class="aq-bola p-${x.id}"></i>${esc(x.nome)}</button>`).join("")}</div>
    <h4>Toda semana</h4>
    <div class="aq-semana">${[1,2,3,4,5,6,0].map(n=>`<label class="aq-ck"><input type="checkbox" data-djdia="${n}" ${aj.dias.includes(n)?"checked":""}> ${DIA_EXTENSO[n]}</label>`).join("")}</div>
    <div class="aq-bts"><button class="btn-rap forte" id="dj-salvar" title="Salvar os dias fixos">Salvar<span class="sr-only"> os dias fixos</span></button></div>
    <h4>Semana padrão</h4>
    <p class="meio-sub">Os horários de cada dia viram vagas nas próximas 8 semanas, nos dias abertos, sem tocar em atendimento. Escreva o horário e o tipo, como 09:00 001, 09:45 002; sem tipo, vale 001.</p>
    <div class="aq-modelo">${aj.dias.slice().sort((a,b)=>(a||7)-(b||7)).map(n=>`<label class="aq-campo">${DIA_EXTENSO[n]}<input class="aq-inp" data-djmod="${n}" placeholder="09:00 001, 09:45 002" value="${esc(((aj.modelo||{})[n]||[]).map(x=>x[0]+" "+x[1]).join(", "))}"></label>`).join("") || `<p class="meio-sub">Marque antes os dias da semana.</p>`}</div>
    <div class="aq-bts"><button class="btn-rap forte" id="dj-modelo">Salvar<span class="sr-only"> a semana padrão</span></button></div>
    <h4>Trocar um dia</h4>
    <div class="aq-troca">
      <label class="aq-campo">Não atende em<select id="dj-de" class="aq-inp"><option value="">(nenhum)</option>${proximos.map(d=>`<option value="${d}">${siglaData(d)}</option>`).join("")}</select></label>
      <label class="aq-campo">Atende em<input id="dj-para" type="date" class="aq-inp" min="${hojeIso}"></label>
      <button class="btn-rap forte" id="dj-trocar">Trocar</button>
    </div>
    ${(aj.extras.length||aj.folgas.length)?`<h4>Trocas marcadas</h4><div class="aq-ajustes">${
      aj.folgas.map(d=>`<span>não atende ${siglaData(d)}${mot[d]?` (${esc(mot[d])})`:""} <button class="btn-mini" data-djdesf="${d}">desfazer</button></span>`).join("")
      + aj.extras.map(d=>`<span>atende ${siglaData(d)} <button class="btn-mini" data-djdesf="${d}">desfazer</button></span>`).join("")}</div>`:""}
    <div class="aq-bts"><button class="btn-rap" onclick="fecharCaixa()">Fechar</button></div></div>`);
  const depois = async (msg) => { delete agq.cache[prof]; await carregarAgenda(prof); if(prof===agq.prof) agq.disp=agq.cache[prof];
    montarSidebar(); if(visao==="agendaq"){ agq.sel=null; if(agq.disp) agq.sel=(agq.disp.dias.find(d=>!d.bloqueado)||agq.disp.dias[0]||{}).data; pintarAgenda(); }
    if(msg) aviso(msg, false); abrirDiasAgenda(prof); };
  document.querySelectorAll("[data-djprof]").forEach(b=>b.onclick=()=>abrirDiasAgenda(b.dataset.djprof));
  document.getElementById("dj-salvar").onclick = async ()=>{
    const dias = [...document.querySelectorAll("[data-djdia]:checked")].map(i=>+i.dataset.djdia);
    try{ await agendaApi("definirDias", {profissional:prof, dias}); await depois("Dias de atendimento salvos"); }catch(e){ aviso(e.message); } };
  document.getElementById("dj-modelo").onclick = async ()=>{
    const modelo = {}; document.querySelectorAll("[data-djmod]").forEach(i=>{ modelo[i.dataset.djmod] = lerModelo(i.value); });
    try{ const x = await agendaApi("salvarModelo", {profissional:prof, modelo}); await depois();
      avisoDesfazer(`Semana padrão salva: ${x.criadas} vaga(s) criada(s)${x.retiradas?`, ${x.retiradas} retirada(s)`:""}`,
        async ()=>{ try{ await agendaApi("salvarModelo", {profissional:prof, modelo:x.antes||{}}); await depois("Semana padrão desfeita"); }catch(e){ aviso(e.message); } }); }
    catch(e){ aviso(e.message); } };
  document.getElementById("dj-trocar").onclick = async ()=>{
    const de = document.getElementById("dj-de").value, para = document.getElementById("dj-para").value;
    if(!de && !para) return aviso("Escolha o dia que sai e o dia que entra.");
    try{ const x = await agendaApi("trocarDia", {profissional:prof, de, para});
      await depois(x.atendimentosNoDiaQueSai ? `Troca feita. Há ${x.atendimentosNoDiaQueSai} atendimento(s) em ${dataBR(de)}: remarque-os.` : "Troca feita"); }
    catch(e){ aviso(e.message); } };
  document.querySelectorAll("[data-djdesf]").forEach(b=>b.onclick=async()=>{
    try{ await agendaApi("desfazerAjuste", {profissional:prof, data:b.dataset.djdesf}); await depois("Troca desfeita"); }catch(e){ aviso(e.message); } });
}
// F1434 · Minha agenda: o mês do advogado; o clique no dia abre, fecha, reabre ou marca compromisso, com Desfazer
function estadoDiaAgenda(aj, d){
  if(aj.fechadoDesde && d >= aj.fechadoDesde && !(aj.reabre && d >= aj.reabre)) return {cls:"rec", txt:"Recesso"};
  if((aj.folgas||[]).includes(d)) return {cls:"fec", txt:(aj.motivos||{})[d] || "Fechado"};
  if((aj.extras||[]).includes(d) || (aj.dias||[]).includes(new Date(d+"T12:00:00").getDay())) return {cls:"abre", txt:"Atende"};
  return {cls:"", txt:""};
}
// F1453 · um clique no dia escolhido da agenda: Fechar agenda (motivo "Não atende") ou Abrir agenda (reabre o dia fechado; no dia
// sem vagas, copia os horários das outras semanas), sempre com Desfazer. Apenas o dono da agenda e o administrador veem a barra.
function barraDiaAgenda(dia, r){
  const prof = agq.prof; if(!prof || prof==="todos" || !agDono().de(prof) || dia.data < hoje()) return "";
  const st = estadoDiaAgenda(r.ajustes || {}, dia.data); if(st.cls==="rec") return "";
  const abrir = st.cls!=="abre" || !vagasDoDia(dia).length && !dia.atendimentos;
  return `<div class="aq-bts aq-barradia"><button class="btn-rap ${abrir?"forte":""}" data-aqabre="${dia.data}" data-aqmodo="${abrir?"abrir":"fechar"}">${abrir?"Abrir agenda":"Fechar agenda"}</button>
    <span class="meio-sub">${esc(nomeProf(prof))}, ${dataBR(dia.data)}${st.cls==="fec"?` · ${esc(st.txt)}`:""}</span></div>`;
}
async function abrirFecharDia(prof, d, abrir){
  const r = agq.cache[prof] || agq.disp || {}, st = estadoDiaAgenda(r.ajustes || {}, d);
  const volta = async (passos) => { try{ for(const [a, f] of passos) await agendaApi(a, f); delete agq.cache[prof]; await carregarAgenda(prof).catch(()=>{}); agq.disp = agq.cache[prof] || agq.disp; pintarAgenda(); aviso("Desfeito", false); }catch(e){ aviso(e.message); } };
  const depois = async () => { delete agq.cache[prof]; await carregarAgenda(prof).catch(()=>{}); agq.disp = agq.cache[prof] || agq.disp; montarSidebar(); pintarAgenda(); };
  try{
    if(!abrir){ const x = await agendaApi("bloquearPeriodo", {profissional:prof, de:d, ate:d, motivo:"Não atende"}); await depois();
      if((x.afetados||[]).length) afetadosAgenda(x.afetados, prof);
      return avisoDesfazer(`${dataBR(d)} fechado${x.atendimentos?`. Há ${x.atendimentos} atendimento(s) marcado(s)`:""}`, () => volta([["desbloquearPeriodo", {profissional:prof, datas:[d]}]])); }
    if(st.cls==="fec"){ const mot = (r.ajustes.motivos||{})[d] || ""; await agendaApi("desbloquearPeriodo", {profissional:prof, datas:[d]}); await depois();
      return avisoDesfazer(`${dataBR(d)} aberto`, () => volta([["bloquearPeriodo", {profissional:prof, de:d, ate:d, motivo:mot}]])); }
    const m = await agendaApi("modeloDoDia", {profissional:prof, data:d}), hs = m.horarios || [];
    if(!hs.length) return abrirMinhaAgenda(prof, d.slice(0,7), d);   // sem semana anterior: os horários são escritos à mão
    const troca = st.cls==="" ? await agendaApi("trocarDia", {profissional:prof, para:d}) : null;
    const x = await agendaApi("abrirVagas", {profissional:prof, vagas:hs.map(([inicio, tipo])=>({data:d, inicio, tipo}))}); await depois();
    avisoDesfazer(`${dataBR(d)} aberto: ${x.criadas||0} vaga(s) ${m.fonte==="semana padrão"?"da semana padrão":`como em ${dataBR(m.fonte)}`}`,
      () => volta([...(x.ids||[]).length ? [["fecharVagas", {profissional:prof, de:d, ate:d, ids:x.ids}]] : [], ...troca ? [["desfazerAjuste", {profissional:prof, data:d}]] : []]));
  }catch(e){ aviso(e.message); }
}
async function abrirMinhaAgenda(prof, mes, sel){
  const dono = agDono(); prof = dono.admin ? (prof || (agq.prof!=="todos" && agq.prof) || "paulo") : dono.meu;
  if(!prof) return aviso("Apenas o advogado muda a própria agenda.");
  const r = agq.cache[prof] || await carregarAgenda(prof);
  if(!r) return aviso("A agenda não respondeu.");
  const aj = r.ajustes || {}, hj = hoje(); mes = mes || hj.slice(0,7);
  const lista = dono.filtra(r.profissionais || []), vagasDe = d => { const x = (r.dias||[]).find(y=>y.data===d); return x ? vagasDoDia(x).length : null; };
  const pri = new Date(mes+"-01T12:00:00"), n = new Date(pri.getFullYear(), pri.getMonth()+1, 0).getDate();
  const cel = [...Array(pri.getDay()).fill(null), ...Array.from({length:n}, (_, i)=>`${mes}-${String(i+1).padStart(2,"0")}`)];
  const st = sel ? estadoDiaAgenda(aj, sel) : null;
  caixa(`<div class="aq-fluxo aq-mes">
    <h3>Minha agenda</h3>
    <div class="aq-profsel">${lista.map(x=>`<button class="${prof===x.id?"on":""}" data-maprof="${x.id}"><i class="aq-bola p-${x.id}"></i>${esc(x.nome)}</button>`).join("")}</div>
    <div class="aq-nav"><span class="bgrupo"><button type="button" data-mames="-1" ${mes<=hj.slice(0,7)?"disabled":""} aria-label="mês anterior">‹</button><button type="button" data-mames="1" aria-label="próximo mês">›</button></span>
      <b>${MESES_AQ[pri.getMonth()]} de ${pri.getFullYear()}</b></div>
    <div class="aq-mesgrade" role="grid" aria-label="Dias de ${esc(nomeProf(prof))}">${["D","S","T","Q","Q","S","S"].map(x=>`<span class="aq-mescab" aria-hidden="true">${x}</span>`).join("")}
      ${cel.map(d=>{ if(!d) return `<span></span>`; const e = estadoDiaAgenda(aj, d), v = e.cls==="abre" ? vagasDe(d) : null;
        return `<button class="aq-mesdia ${e.cls}${ehDiaUtil(d)?"":" nu"}${d===sel?" on":""}" data-madia="${d}" ${d<hj?"disabled":""} aria-label="${dataBR(d)} ${esc(e.txt||"sem atendimento")}"><b>${+d.slice(8)}</b><span>${esc(e.txt)}${v!=null?` · ${v} vaga${v===1?"":"s"}`:""}</span></button>`; }).join("")}</div>
    ${sel ? `<h4>${DIA_EXTENSO[new Date(sel+"T12:00:00").getDay()]}, ${dataBR(sel)}</h4>
      ${st.cls==="rec" ? `<p class="meio-sub">Dia dentro do recesso. Para reabrir, use Vagas > Abrir a partir de.</p>` : `<div class="aq-bts">
        ${st.cls==="abre" ? `<label class="aq-campo">Motivo<select id="ma-mot" class="aq-inp">${["Não atende","Férias","Audiência","Curso","Compromisso pessoal","Recesso do escritório"].map(m=>`<option>${m}</option>`).join("")}</select></label><button class="btn-rap forte" id="ma-fechar">Fechar agenda</button>` : ""}
        ${st.cls==="fec" ? `<button class="btn-rap forte" id="ma-reabrir">Abrir agenda</button>` : ""}
</div>
      ${st.cls==="" || (st.cls==="abre" && !vagasDe(sel)) ? `<div class="aq-bts"><button class="btn-rap forte" id="ma-atender">Abrir agenda</button></div><p class="meio-sub" id="ma-fonte">Buscando os horários das outras semanas…</p>
        <details class="aq-ajuste"><summary>Ajustar horários</summary><label class="aq-campo">Horários e tipo<textarea id="ma-hs" class="aq-inp" rows="3" placeholder="09:00 001, 09:45 002"></textarea></label></details>` : ""}
      <h4>Compromisso</h4><p class="meio-sub">Ocupa o horário e fecha as vagas livres que ele cobre. Os atendimentos marcados continuam.</p>
      <div class="aq-troca"><label class="aq-campo">Início<input id="ma-ini" type="time" class="aq-inp" value="09:00"></label><label class="aq-campo">Fim<input id="ma-fim" type="time" class="aq-inp" value="10:00"></label>
        <label class="aq-campo">Descrição<input id="ma-txt" class="aq-inp" maxlength="80" placeholder="Audiência, consulta"></label><button class="btn-rap forte" id="ma-comp">Marcar</button></div>`}
      ${(r.dias||[]).some(d=>d.data===sel) && prof===agq.prof ? `<div class="aq-bts"><button class="btn-rap" id="ma-ver">Ver o dia na agenda</button></div>` : ""}` : `<p class="meio-sub">Clique em um dia para abrir, fechar, reabrir ou marcar compromisso.</p>`}
    <div class="aq-bts"><button class="btn-rap" id="ma-dias" title="Dias fixos da semana e semana padrão">Dias e semana padrão</button><button class="btn-rap" id="ma-vagas" title="Vagas, período e recesso">Vagas e período</button></div>
    ${(aj.historico||[]).length ? `<h4>Últimas mudanças</h4><ul class="aq-hist">${aj.historico.map(h=>`<li><span>${esc(h.em)}</span> ${esc(h.quem)} ${esc(h.acao)}${h.datas?` ${esc(h.datas.replace(/\d{4}-\d{2}-\d{2}/g, dataBR))}`:""}${h.motivo?` (${esc(h.motivo)})`:""}</li>`).join("")}</ul>` : ""}
    <div class="aq-bts"><button class="btn-rap" onclick="fecharCaixa()">Fechar</button></div></div>`);
  const reabrirTela = async () => { delete agq.cache[prof]; await carregarAgenda(prof).catch(()=>{}); if(!agq.cache[prof]) agq.cache[prof] = r; if(prof===agq.prof) agq.disp = agq.cache[prof];
    montarSidebar(); if(visao==="agendaq") pintarAgenda(); };
  // como na janela Vagas, a janela fecha para o Desfazer ficar à vista (ele some com a caixa aberta, VIS-03)
  const rodar = async (acao, dados, msg, volta, depois) => { try{ let x = await agendaApi(acao, dados); if(depois){ const y = await depois(); x = {...x, ...y, criadas:y.criadas}; } fecharCaixa(); await reabrirTela();
      avisoDesfazer(msg(x), async ()=>{ try{ for(const [a, f] of volta(x)) await agendaApi(a, f); await reabrirTela(); aviso("Desfeito", false); }catch(e){ aviso(e.message); } }); }
    catch(e){ aviso(e.message); } };
  const $ = id => document.getElementById(id);
  document.querySelectorAll("[data-maprof]").forEach(b=>b.onclick=()=>abrirMinhaAgenda(b.dataset.maprof, mes));
  document.querySelectorAll("[data-mames]").forEach(b=>b.onclick=()=>abrirMinhaAgenda(prof, mesSomar(mes, +b.dataset.mames)));
  document.querySelectorAll("[data-madia]").forEach(b=>b.onclick=()=>abrirMinhaAgenda(prof, mes, b.dataset.madia));
  if($("ma-fechar")) $("ma-fechar").onclick = () => rodar("bloquearPeriodo", {profissional:prof, de:sel, ate:sel, motivo:$("ma-mot").value},
    x => { if((x.afetados||[]).length) setTimeout(()=>afetadosAgenda(x.afetados, prof), 0); return `${dataBR(sel)} fechado${x.atendimentos?`. Há ${x.atendimentos} atendimento(s) marcado(s)`:""}`; },
    () => [["desbloquearPeriodo", {profissional:prof, datas:[sel]}]]);
  if($("ma-reabrir")) $("ma-reabrir").onclick = () => { const mot = (aj.motivos||{})[sel] || "";
    rodar("desbloquearPeriodo", {profissional:prof, datas:[sel]}, () => `${dataBR(sel)} reaberto`, () => [["bloquearPeriodo", {profissional:prof, de:sel, ate:sel, motivo:mot}]]); };
  // F1452 · o dia abre de uma vez: horários e códigos da semana padrão ou da mesma semana anterior, e o advogado ajusta apenas as exceções
  if($("ma-hs")) agendaApi("modeloDoDia", {profissional:prof, data:sel}).then(x => { if(!$("ma-hs")) return; const hs = x.horarios || [];
      $("ma-hs").value = hs.map(h=>h.join(" ")).join(", ");
      $("ma-fonte").textContent = !hs.length ? "Sem semana anterior com vagas: escreva os horários, como 09:00 001, 09:45 002." : `${hs.length} horário(s) copiado(s) ${x.fonte==="semana padrão" ? "da semana padrão" : `de ${dataBR(x.fonte)}`}. Altere o que for diferente.`; })
    .catch(() => { if($("ma-fonte")) $("ma-fonte").textContent = "Escreva os horários, como 09:00 001, 09:45 002."; });
  if($("ma-atender")) $("ma-atender").onclick = () => { const vagas = lerModelo($("ma-hs").value).map(([inicio, tipo])=>({data:sel, inicio, tipo})), troca = st.cls==="";
    rodar(troca ? "trocarDia" : "abrirVagas", troca ? {profissional:prof, para:sel} : {profissional:prof, vagas},
      x => [troca ? `${nomeProf(prof)} atende em ${dataBR(sel)}` : "", x.criadas!=null ? `${x.criadas} vaga(s) aberta(s)${troca?"":` em ${dataBR(sel)}`}` : "",
        x.ocupadas ? `${x.ocupadas} horário(s) já ocupado(s)` : "", x.bloqueadas ? `${x.bloqueadas} em dia fechado` : ""].filter(Boolean).join("; "),
      x => [...(x.ids||[]).length ? [["fecharVagas", {profissional:prof, de:sel, ate:sel, ids:x.ids}]] : [], ...troca ? [["desfazerAjuste", {profissional:prof, data:sel}]] : []],
      troca && vagas.length ? async () => agendaApi("abrirVagas", {profissional:prof, vagas}) : null); };
  if($("ma-comp")) $("ma-comp").onclick = () => rodar("compromisso", {profissional:prof, data:sel, inicio:$("ma-ini").value, fim:$("ma-fim").value, texto:$("ma-txt").value},
    x => `Compromisso marcado em ${dataBR(sel)}${(x.vagas||[]).length?`; ${x.vagas.length} vaga(s) fechada(s)`:""}`,
    x => [["compromisso", {profissional:prof, remover:x.id}], ...((x.vagas||[]).length ? [["abrirVagas", {profissional:prof, vagas:x.vagas}]] : [])]);
  $("ma-dias").onclick = () => { fecharCaixa(); abrirDiasAgenda(prof); };
  $("ma-vagas").onclick = () => { fecharCaixa(); abrirVagasAgenda(prof); };
  if($("ma-ver")) $("ma-ver").onclick = () => { fecharCaixa(); agq.sel = sel; pintarAgenda(); };
}
// F1433 · "09:00 001, 9h45 002" vira [["09:00","001"],["09:45","002"]]; sem tipo, 001
function lerModelo(t){ return [...String(t||"").matchAll(/(\d{1,2})[:h](\d{2})(?:\s*(001|002))?/g)].map(m=>[m[1].padStart(2,"0")+":"+m[2], m[3]||"001"]); }
// F1243 · vagas por período (plano de autonomia, lote 3): abrir e fechar vagas livres, e bloquear dias (só o Paulo), com Desfazer
function abrirVagasAgenda(prof){
  const dono = agDono();
  prof = !dono.admin ? dono.meu : prof && prof!=="todos" ? prof : (agq.prof!=="todos" && agq.prof) || "paulo";
  if(!prof) return aviso("Apenas o advogado muda a própria agenda.");
  const r = agq.cache[prof] || agq.disp || agq.cache.paulo || {}, lista = dono.filtra(r.profissionais || [{id:"paulo",nome:"Paulo"},{id:"marcos",nome:"Marcos"},{id:"amanda",nome:"Amanda"}]);
  const aj = (r.profissional && r.profissional!==prof) ? {} : (r.ajustes || {}), hj = hoje();
  caixa(`<div class="aq-fluxo aq-vagas">
    <h3>Vagas e fechamentos</h3>
    <div class="aq-profsel">${lista.map(x=>`<button class="${prof===x.id?"on":""}" data-vgprof="${x.id}"><i class="aq-bola p-${x.id}"></i>${esc(x.nome)}</button>`).join("")}</div>
    <div class="aq-troca">
      <label class="aq-campo">De<input id="vg-de" type="date" class="aq-inp" min="${hj}" value="${hj}"></label>
      <label class="aq-campo">Até<input id="vg-ate" type="date" class="aq-inp" min="${hj}" value="${hj}"></label>
    </div>
    <h4>Abrir vagas</h4>
    <p class="meio-sub">Nos dias de atendimento do período, sem sobrepor atendimento ou compromisso.</p>
    <div class="aq-troca">
      <label class="aq-campo">Tipo<select id="vg-tipo" class="aq-inp"><option value="001">001 · primeiro atendimento</option><option value="002">002 · cliente do escritório</option></select></label>
      <label class="aq-campo">Horários<input id="vg-hs" class="aq-inp" placeholder="09:00, 09:45, 10:30"></label>
    </div>
    <div class="aq-bts"><button class="btn-rap forte" id="vg-abrir">Abrir</button><button class="btn-rap" id="vg-fechar" title="Retira as vagas livres do período">Fechar</button></div>
    <h4>Fechar período</h4><p class="meio-sub">Os dias de atendimento do período deixam de receber agendamento (IA, Agendar e lista de espera). Os atendimentos marcados continuam.</p>
    <label class="aq-campo">Motivo, visto apenas pela equipe<select id="vg-mot" class="aq-inp">${["Férias","Audiência","Curso","Compromisso pessoal","Recesso do escritório"].map(m=>`<option>${m}</option>`).join("")}</select></label>
    <div class="aq-bts"><button class="btn-rap forte" id="vg-bloq">Fechar<span class="sr-only"> período</span></button><button class="btn-rap" id="vg-desbloq">Reabrir<span class="sr-only"> período</span></button></div>
    ${aj.fechadoDesde?`<h4>Abrir a partir de</h4><p class="meio-sub">A agenda está fechada desde ${dataBR(aj.fechadoDesde)}${aj.reabre?` e reabre em ${dataBR(aj.reabre)}`:", sem data de reabertura"}.</p>
    <div class="aq-troca"><label class="aq-campo">Reabre em<input id="vg-reabre" type="date" class="aq-inp" value="${esc(aj.reabre||"")}"></label>
    <button class="btn-rap forte" id="vg-reabrir">Salvar<span class="sr-only"> a data de reabertura</span></button></div>`:""}
    <div class="aq-bts"><button class="btn-rap" onclick="fecharCaixa()">Fechar janela</button></div></div>`);
  const per = () => ({profissional:prof, de:document.getElementById("vg-de").value, ate:document.getElementById("vg-ate").value||document.getElementById("vg-de").value});
  const depois = async () => { delete agq.cache[prof]; await carregarAgenda(prof).catch(()=>{}); if(prof===agq.prof) agq.disp = agq.cache[prof];
    montarSidebar(); if(visao==="agendaq") pintarAgenda(); };
  const rodar = async (acao, dados, msg, volta) => { try{ const x = await agendaApi(acao, dados); fecharCaixa(); await depois();
      const t = msg(x), passos = volta ? volta(x) : [];   // F1549 · sem nada mudado não há o que desfazer
      if(passos.length) avisoDesfazer(t, async ()=>{ try{ for(const [a, d] of passos) await agendaApi(a, d); await depois(); aviso("Desfeito", false); }catch(e){ aviso(e.message); } }); else aviso(t, false); }
    catch(e){ aviso(e.message); } };
  document.querySelectorAll("[data-vgprof]").forEach(b=>b.onclick=()=>abrirVagasAgenda(b.dataset.vgprof));
  document.getElementById("vg-abrir").onclick = () => { const p = per(), horarios = (document.getElementById("vg-hs").value.match(/\d{1,2}[:h]\d{2}/g)||[]).map(h=>h.replace("h",":").padStart(5,"0"));
    if(!horarios.length) return aviso("Informe os horários, como 09:00, 09:45");
    rodar("abrirVagas", {...p, tipo:document.getElementById("vg-tipo").value, horarios},
      x => `${x.criadas ? `${x.criadas} vaga(s) aberta(s)` : `Nenhuma vaga aberta: confira se ${nomeProf(prof)} atende nesse período`}${x.ocupadas?`; ${x.ocupadas} horário(s) já ocupado(s)`:""}${x.bloqueadas?`; ${x.bloqueadas} em dia bloqueado`:""}`,
      x => x.criadas ? [["fecharVagas", {...p, ids:x.ids}]] : []); };
  document.getElementById("vg-fechar").onclick = async () => { const p = per();
    if(!await confirmar(`Retirar as vagas livres de ${nomeProf(prof)} de ${dataBR(p.de)} a ${dataBR(p.ate)}? Os atendimentos marcados continuam.`)) return;
    rodar("fecharVagas", p, x => x.fechadas ? `${x.fechadas} vaga(s) retirada(s)` : "Não há vaga livre no período", x => x.fechadas ? [["abrirVagas", {profissional:prof, vagas:x.vagas}]] : []); };
  document.getElementById("vg-bloq").onclick = async () => { const p = {...per(), motivo:document.getElementById("vg-mot").value};
    if(!await confirmar(`Fechar a agenda de ${nomeProf(prof)} de ${dataBR(p.de)} a ${dataBR(p.ate)} (${p.motivo})?`)) return;
    await rodar("bloquearPeriodo", p, x => { if((x.afetados||[]).length) setTimeout(()=>afetadosAgenda(x.afetados, prof), 0);
        return `${x.bloqueados.length ? `${x.bloqueados.length} dia(s) fechado(s)` : `Nenhum dia fechado: ${nomeProf(prof)} não atende nesse período`}${x.atendimentos?`. Há ${x.atendimentos} atendimento(s) marcado(s) nesses dias`:""}`; },
      x => x.bloqueados.length ? [["desbloquearPeriodo", {profissional:prof, datas:x.bloqueados}]] : []); };
  document.getElementById("vg-desbloq").onclick = () => { const p = per(), fec = (aj.folgas||[]).filter(d=>d>=p.de && d<=p.ate);
    rodar("desbloquearPeriodo", p, () => fec.length ? `${fec.length} dia(s) reaberto(s)` : "Não há dia fechado no período",
      () => fec.map(d=>["bloquearPeriodo", {profissional:prof, de:d, ate:d, motivo:(aj.motivos||{})[d]||""}])); };
  const rb = document.getElementById("vg-reabrir");
  if(rb) rb.onclick = () => { const d = document.getElementById("vg-reabre").value;
    rodar("reabrir", {profissional:prof, data:d}, () => d ? `Agenda de ${nomeProf(prof)} reaberta a partir de ${dataBR(d)}` : `Agenda de ${nomeProf(prof)} sem data de reabertura`,
      x => [["reabrir", {profissional:prof, data:x.antes||""}]]); };
}
// F1431 · o atendimento marcado no período fechado nunca sai: o advogado escolhe Manter ou Remarcar, um a um
function afetadosAgenda(lista, prof){
  caixa(`<div class="aq-fluxo aq-afetados"><h3>Atendimentos no período fechado</h3>
    <p class="meio-sub">Eles continuam marcados. Remarcar abre o novo horário com ${esc(nomeProf(prof))}; nada é enviado ao cliente sem o seu clique.</p>
    <ul class="aq-afet">${lista.map((e,i)=>`<li data-afi="${i}"><span>${esc(e.nome||e.titulo||"Atendimento")} · ${siglaData(e.data)} às ${esc(e.inicio)}</span>
      <button class="btn-rap forte" data-afrem="${i}">Remarcar</button><button class="btn-rap" data-afman="${i}">Manter</button></li>`).join("")}</ul>
    <div class="aq-bts"><button class="btn-rap" onclick="fecharCaixa()">Fechar janela</button></div></div>`);
  document.querySelectorAll("[data-afrem]").forEach(b=>b.onclick=()=>{ const ev = lista[+b.dataset.afrem]; fecharCaixa(); abrirFluxoAgenda({remarcar:ev}); });
  document.querySelectorAll("[data-afman]").forEach(b=>b.onclick=()=>{ b.closest("li").remove(); if(!document.querySelector(".aq-afet li")) fecharCaixa(); });
}
// o registro no cliente: andamento no caso ativo; sem caso, anotação do atendimento
async function registrarAgendaNoCliente(c, texto, marca){
  const k = (D.casosDoCliente.get(c.id)||[]).find(x=>x.fase!=="encerrado");
  c.campos = {...(c.campos||{})};
  if(marca!==undefined) c.campos.agenda_quarta = marca;
  try{
    if(k){
      await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=minimal"},
        body:JSON.stringify({caso_id:k.id, autor_id:eu.id, origem:"app", publico:false, texto})});
    } else {
      c.campos.atendimento = [...(c.campos.atendimento||[]), {em:new Date().toISOString(), quem:(eu.nome||"").split(" ")[0], autor_id:eu.id, texto}];
    }
    await api(`/rest/v1/clientes?id=eq.${c.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"}, body:JSON.stringify({campos:c.campos})});
  }catch(e){ aviso("A agenda gravou, mas o registro no cliente falhou: "+String(e.message||e).slice(0,80)); }
}
// o próximo atendimento, na ficha do cliente
// F1160c · o cliente marcado fica fora da oferta automática de antecipar o atendimento (campos.nao_antecipar)
function botaoNaoAntecipar(c){
  const nao = !!(c.campos||{}).nao_antecipar;
  return `<button class="btn-mini" aria-pressed="${nao}" onclick="alternarNaoAntecipar('${c.id}')" title="${nao?"Não recebe oferta automática para antecipar o atendimento. Clique para voltar a receber.":"Recebe oferta automática quando surgir horário mais cedo. Clique para não oferecer."}">${nao?"Não antecipar":"Antecipar"}</button>`;
}
async function alternarNaoAntecipar(cliId){
  const c = D.cliPorId.get(cliId); if(!c) return;
  const nao = !(c.campos||{}).nao_antecipar;
  try{ await gravarCamposBalcao(c, x=>{ if(nao) x.nao_antecipar = true; else delete x.nao_antecipar; return x; }); }
  catch(e){ return aviso("Não foi possível gravar. Tente de novo."); }
  aviso(nao ? "Este cliente não receberá oferta para antecipar o atendimento." : "Este cliente volta a receber oferta para antecipar o atendimento.");
  render();
}
// F1162 · a marca campos.agenda_quarta só mudava pelo Agendar e pelo Cancelar do CRM: o atendimento remarcado ou
// desmarcado direto no Google (ou por outra via) deixava na ficha a data antiga. A marca é conferida com a agenda
// carregada: devolve a marca certa, null se o atendimento sumiu do dia, ou a própria marca quando não há como saber.
// F1408 · passado o horário do atendimento de hoje (fim do evento; sem ele, início + 1 h), o aviso sai do Meu Dia, da
// etiqueta da ficha e do WhatsApp. Só na tela: a marca, o evento e as anotações ficam como estão.
function fimAtend(e){
  if(e.fim) return e.fim;
  const r = agq.cache[e.profissional||"paulo"], ev = ((r && r.dias) || []).flatMap(d=>d.eventos||[]).find(x=>x.id===(e.eventId||e.id));
  if(ev && ev.fim) return ev.fim;
  const [h, m] = String(e.inicio).split(":").map(Number), t = Math.min(h*60 + m + 60, 1439);
  return String(Math.floor(t/60)).padStart(2,"0") + ":" + String(t%60).padStart(2,"0");
}
const agoraHM = () => _FMT_HORA.format(new Date());
const atendPassou = e => !!(e && e.data) && (e.data < hoje() || (e.data===hoje() && /^\d\d:\d\d/.test(e.inicio||"") && agoraHM() >= fimAtend(e)));
// a tela aberta acompanha: quando um atendimento termina, redesenha (sem atrapalhar quem está escrevendo)
let _atendFim = null;
setInterval(()=>{
  if(document.hidden || !D.clientes) return;
  const s = D.clientes.filter(c=>{ const a = (c.campos||{}).agenda_quarta; return a && a.data===hoje() && atendPassou(a); }).map(c=>c.id).join()
    + "|" + [..._atendCli.values()].map(m=>m.fut.filter(atendPassou).length).join();
  if(s===_atendFim) return;
  const prim = _atendFim===null; _atendFim = s; if(prim) return;
  document.querySelectorAll("[data-atend]").forEach(el=>{ const m = _atendCli.get(el.dataset.atend); if(m) el.outerHTML = htmlAtend(m, el.dataset.modo); });
  if(!document.querySelector("input:focus, textarea:focus, [contenteditable]:focus")) render();
}, 60000);
function marcaAtual(c){
  const a = (c.campos||{}).agenda_quarta;
  if(!a || !a.data) return a;
  const r = agq.cache[a.profissional||"paulo"], dias = (r && r.dias) || [];
  if(!dias.length || a.data > dias[dias.length-1].data) return a;
  const doDia = dias.find(d=>d.data===a.data);
  if(doDia && doDia.bloqueado) return a;   // o dia bloqueado vem sem eventos: não prova nada
  const evs = dias.flatMap(d=>(d.eventos||[]).map(e=>({...e, data:e.data||d.data})))
    .filter(e=>e.atendimento && !e.vaga && e.data>=hoje() && (e.id===a.eventId || eventoDaPessoa(e, {id:c.id, tel:c.telefone, nome:c.nome})))
    .sort((x, y)=>(x.data+x.inicio).localeCompare(y.data+y.inicio));
  const e = evs.find(x=>x.id===a.eventId) || evs[0];
  if(!e) return doDia ? null : a;
  if(e.id===a.eventId && e.data===a.data && e.inicio===a.inicio) return a;
  return {...a, eventId:e.id, data:e.data, inicio:e.inicio, tipo:e.tipo||a.tipo, ...(e.modalidade?{modalidade:e.modalidade}:{})};
}
// grava a marca conferida nos clientes do profissional que acabou de carregar (só quando diverge)
async function conciliarMarcasAgenda(prof){
  for(const c of (D.clientes||[])){
    const a = (c.campos||{}).agenda_quarta;
    if(!a || !a.data || a.data<hoje() || (a.profissional||"paulo")!==prof) continue;
    const n = marcaAtual(c);
    if(n===a) continue;
    try{ await gravarCamposBalcao(c, x=>{ if(n) x.agenda_quarta = n; else delete x.agenda_quarta; return x; }); }catch(e){}
  }
}
function chipAgendaCliente(c){
  const a = marcaAtual(c);
  if(!a || !a.data || atendPassou(a)) return "";
  return botaoNaoAntecipar(c) + `<button class="chip aq-chip" onclick="agq.prof='${a.profissional||"paulo"}';agq.disp=agq.cache[agq.prof]||null;agq.sel='${a.data}';irPara('agendaq')" title="abrir a agenda nesse dia">Atendimento ${a.modalidade==="online"?"Online":"Presencial"} ${siglaData(a.data)} às ${hmTxt(a.inicio)}${a.profissional?` · ${esc(nomeProf(a.profissional))}`:""}</button>`;
}

// ── o fluxo de agendamento, em etapas ────────────────────────────────────
let fluxo = null;
function abrirFluxoAgenda(op={}){
  fluxo = { etapa: op.remarcar ? 5 : 1, cli:null, novo:false, tipo: op.remarcar ? op.remarcar.tipo : null,
    prof: (op.remarcar && op.remarcar.profissional) || op.prof || (agq.prof==="todos" ? "paulo" : agq.prof),
    nome:"", tel:"", telOk:false, acomp:null, data: op.data || agq.sel, inicio: op.inicio || null, obs:"",
    o1:false, o2:false, remarcar: op.remarcar || null, sugerir: op.sugerir || null, msg:"", feito:null, busca:"",
    vaga: op.vaga || null, eventoId: (op.vaga||{}).eventoId || null, abrirLivre: !!op.livre, livre: !!(op.livre && op.inicio) };   // F250 · F1215: horário clicado na coluna já vem preenchido
  if(op.vaga) fluxo.tipo = op.vaga.tipo;
  // F281 · do WhatsApp: o cliente da conversa vai direto à conferência do telefone; quem não é cliente, com o nome e o número
  if(op.cli){ Object.assign(fluxo, {cli:op.cli, tipo:fluxo.tipo||"002", nome:op.cli.nome, tel:(op.cli.telefone||"").replace(/\D/g,"") || op.tel || "", etapa:2}); }
  else { if(op.busca) fluxo.busca = op.busca; if(op.tel) fluxo.tel = op.tel; }
  if(op.remarcar){ const c = clienteDoEvento(op.remarcar); fluxo.cli = c; fluxo.nome = op.remarcar.nome || (c&&c.nome) || ""; fluxo.tel = op.remarcar.telefone || (c&&c.telefone) || ""; }
  pintarFluxo();
}
// F257 · o nome escrito de outro jeito também aparece (Luiz e Luis, Colatrelli e Collatrelli, Souza e Sousa): cada
// palavra vira a chave do som (sem acento, z = s, y = i, ph = f, letra dobrada simples) e aceita uma letra trocada
const chaveSom = w => dsa(w).replace(/ph/g,"f").replace(/y/g,"i").replace(/z/g,"s").replace(/(.)\1+/g,"$1");
function quaseIgual(a, b){   // b começa por a, com no máximo uma letra a mais, a menos ou trocada
  if(b.startsWith(a)) return true;
  if(a.length < 4) return false;
  const c = b.slice(0, a.length), d = b.slice(0, a.length + 1), e = b.slice(0, a.length - 1);
  const um = (x, y) => { if(Math.abs(x.length - y.length) > 1) return false; let i = 0, j = 0, dif = 0;
    while(i < x.length && j < y.length){ if(x[i]===y[j]){ i++; j++; continue; } if(++dif > 1) return false;
      if(x.length > y.length) i++; else if(y.length > x.length) j++; else { i++; j++; } }
    return dif + (x.length - i) + (y.length - j) <= 1; };
  return um(a, c) || um(a, d) || um(a, e);
}
const ultimos8 = t => String(t||"").replace(/\D/g,"").slice(-8);
function clientesDoTelefone(tel){   // quem já tem esse número, pelos 8 últimos dígitos (o DDD e o 9 variam)
  const u = ultimos8(tel); if(u.length < 8) return [];
  return D.clientes.filter(c => c.nome && [c.telefone, ...telefonesDe(c).map(t=>t.numero)].some(n => ultimos8(n) === u));
}
function buscarClientesAgenda(q){
  const n = dsa(q).replace(/\s+/g," ").trim(); if(n.replace(/\D/g,"").length<3 && n.length<3) return [];
  const partes = n.split(" ").filter(Boolean), dig = q.replace(/\D/g,"");
  if(dig.length >= 3 && !/[a-z]/.test(n))
    return D.clientes.filter(c => String(c.cpf||"").includes(dig) || (dig.length >= 4 && [c.telefone, ...telefonesDe(c).map(t=>t.numero)].some(t => String(t||"").replace(/\D/g,"").includes(dig))))
      .slice(0,8).map(c => ({c, como: String(c.cpf||"").includes(dig) ? "" : "telefone"}));
  const sons = partes.map(chaveSom);
  const iguais = [], parecidos = [];
  for(const c of D.clientes){ if(!c.nome) continue;
    const nome = dsa(c.nome).replace(/\s+/g," ");
    if(partes.every(p=>nome.includes(p))){ iguais.push({c, como:""}); continue; }
    const pals = nome.split(" ").map(chaveSom);
    if(sons.every(sp => pals.some(w => quaseIgual(sp, w)))) parecidos.push({c, como:"parecido"}); }
  return [...iguais.slice(0,8), ...parecidos.slice(0, Math.max(3, 8 - iguais.length))];
}
function sugAgendaHtml(f){
  const achados = buscarClientesAgenda(f.busca), temParecido = achados.some(a=>a.como==="parecido");
  return achados.map(({c, como})=>`${como==="parecido" && achados.find(a=>a.como==="parecido").c===c ? `<p class="aq-sug-t">Nome parecido: confira se não é a mesma pessoa</p>` : ""}<button data-aqcli="${c.id}"${como?` class="aq-${como}"`:""}><b>${esc(c.nome)}</b><span>${cpfMascarado(c.cpf)}${c.telefone?` · ${esc(fmtTelBR(c.telefone))}`:""} · ${esc(civilDe(c).cidade||"cidade não informada")}</span></button>`).join("")
    + (f.busca.trim().length>=3 ? `<button class="aq-novo" data-aqnovo="1"><b>Nenhum destes, é primeiro atendimento</b><span>cria o pré-cadastro e agenda ${f.vaga&&f.vaga.tipo?f.vaga.tipo:"001"}</span></button>` : "");
}
// F257 · o telefone do primeiro atendimento que já está num cadastro: pode ser a mesma pessoa (agenda como cliente)
// ou alguém pedindo para um familiar ou amigo (segue como primeiro atendimento)
function telJaCadastrado(f){
  const l = clientesDoTelefone(f.tel); if(!l.length) return "";
  return `<div class="aq-teljá" role="status"><b>Este telefone já está no cadastro de:</b>
    <div class="aq-sug">${l.slice(0,4).map(c=>`<button data-aqmesmo="${c.id}"><b>${esc(c.nome)}</b><span>É esta pessoa: agendar como cliente do escritório</span></button>`).join("")}</div>
    <p class="meio-sub">Se quem vem é outra pessoa (familiar ou amigo de quem ligou), continue como primeiro atendimento.</p></div>`;
}
function ligarTelJa(f){
  document.querySelectorAll("[data-aqmesmo]").forEach(b=>b.onclick=()=>{ const c = D.cliPorId.get(b.dataset.aqmesmo); if(!c) return;
    f.cli=c; f.novo=false; f.tipo=(f.vaga&&f.vaga.tipo)||"002"; f.nome=c.nome; f.tel=(c.telefone||"").replace(/\D/g,"") || f.tel; f.corrigir=false; f.msg=""; pintarFluxo(); });
}
function ligarSugAgenda(f){
  document.querySelectorAll("[data-aqcli]").forEach(b=>b.onclick=()=>{ f.cli=D.cliPorId.get(b.dataset.aqcli); f.novo=false; f.tipo=(f.vaga&&f.vaga.tipo)||"002"; f.nome=f.cli.nome; f.tel=(f.cli.telefone||"").replace(/\D/g,""); f.corrigir=false; f.etapa=2; f.msg=""; pintarFluxo(); });
  document.querySelectorAll("[data-aqnovo]").forEach(b=>b.onclick=()=>{ f.nome=f.busca.replace(/\d/g,"").replace(/\s+/g," ").trim() || (f.cli ? "" : f.nome); f.cli=null; f.novo=true; f.tipo=(f.vaga&&f.vaga.tipo)||"001"; f.etapa=2; f.msg=""; pintarFluxo(); });
}
function pintarFluxo(){
  const f = fluxo; if(!f) return;
  const passos = ["Quem","Tipo","Agendamentos","Acompanhante","Horário","Orientações"];
  const cab = `<div class="aq-passos">${passos.map((p,i)=>`<span class="${i+1===f.etapa?"on":i+1<f.etapa?"feito":""}">${i+1}. ${p}</span>`).join("")}</div>`;
  let corpo = "";
  const msg = f.msg ? `<div class="aq-msg" role="alert">${esc(f.msg)}</div>` : "";
  if(f.feito){ corpo = sucessoFluxo(); }
  else if(f.etapa===1){
    corpo = `<h3>Quem vem ao atendimento?${f.vaga?` <span class="aq-tipo">${f.vaga.tipo||"livre"} · ${dataBR(f.data)} às ${hmTxt(f.inicio)}</span>`:""}</h3>
      <input id="aq-busca" class="aq-inp" placeholder="Nome, CPF ou telefone" value="${esc(f.busca)}" autocomplete="off">
      <div class="aq-sug">${sugAgendaHtml(f)}</div>`;
  } else if(f.etapa===2){
    corpo = f.novo ? `<h3>Primeiro atendimento <span class="aq-tipo">001 · 45 minutos</span></h3>
        <label class="aq-campo">Nome completo<input id="aq-nome" class="aq-inp" value="${esc(f.nome)}"></label>
        <label class="aq-campo">Telefone com DDD<input id="aq-tel" class="aq-inp" inputmode="tel" placeholder="(16) 99999-9999" value="${esc(fmtTelBR(f.tel))}"></label>
        <div id="aq-tel-de">${telJaCadastrado(f)}</div>
        <div id="aq-ja">${htmlAtend(atendimentosDe({nome:f.nome}), "aq")}</div>
        <div class="aq-bts"><button class="btn-rap" data-aqvolta="1">Voltar</button><button class="btn-rap forte" id="aq-seg2">${clientesDoTelefone(f.tel).length?"É outra pessoa, continuar":"Continuar"}</button></div>`
      : `<h3>${esc(f.cli.nome)} <span class="aq-tipo">002 · 30 minutos</span> <button class="btn-mini" id="aq-trocar" title="Agendar para outra pessoa">Trocar<span class="sr-only"> a pessoa a ser atendida</span></button></h3>
        <p class="meio-sub">Cliente do escritório. Confira o telefone antes de seguir.</p>
        ${htmlAtend(atendimentosDe({id:f.cli.id, nome:f.cli.nome}), "aqcli")}
        ${f.corrigir||!f.tel ? `<label class="aq-campo">${f.tel?"Telefone com DDD":"Sem telefone no cadastro. Informe o telefone com DDD, que ele fica gravado no cliente"}<input id="aq-tel" class="aq-inp" inputmode="tel" placeholder="(16) 99999-9999" value="${esc(fmtTelBR(f.tel))}"></label>`
          : `<p class="aq-tel-atual">${esc(fmtTelBR(f.tel))}</p>`}
        <div class="aq-bts"><button class="btn-rap" data-aqvolta="1">Voltar</button>
          ${f.corrigir||!f.tel ? `<button class="btn-rap forte" id="aq-seg2" title="Salvar telefone e continuar"><span aria-hidden="true">Continuar</span><span class="sr-only">Salvar telefone e continuar</span></button>`
            : `<button class="btn-rap" id="aq-corrigir">Corrigir</button><button class="btn-rap forte" id="aq-seg2" title="Confirmar telefone">Confirmar<span class="sr-only"> telefone</span></button>`}</div>`;
  } else if(f.etapa===3){
    corpo = `<h3>Esta pessoa já tem atendimento marcado</h3>
      ${f.futuros.map(a=>`<p class="aq-futuro">Atendimento em ${dataBR(a.data)} às ${hmTxt(a.inicio)} (${a.tipo||""})</p>`).join("")}
      <div class="aq-bts"><button class="btn-rap" id="aq-remarcar-esse" title="Remarcar esse">Remarcar<span class="sr-only"> esse</span></button><button class="btn-rap forte" id="aq-seguir" title="Continuar mesmo assim">Continuar<span class="sr-only"> mesmo assim</span></button></div>`;
  } else if(f.etapa===4){
    corpo = `<h3>Alguém virá junto com assunto previdenciário próprio (cônjuge, familiar)?</h3>
      <div class="aq-bts"><button class="btn-rap ${f.acomp==="nao"?"forte":""}" data-aqacomp="nao">Não</button><button class="btn-rap ${f.acomp==="sim"?"forte":""}" data-aqacomp="sim">Sim</button></div>
      ${f.acomp==="sim"?`<div class="aq-msg">O agendamento é individual. A segunda pessoa precisa de horário próprio.</div>`:""}
      <div class="aq-bts"><button class="btn-rap" data-aqvolta="1">Voltar</button><button class="btn-rap forte" id="aq-seg4" data-falta="Responda Não ou Sim" ${f.acomp?"":"disabled"}>Continuar</button></div>`;
  } else if(f.etapa===5){
    const dispP = agq.cache[f.prof];
    const lista = ((dispP||agq.disp||{}).profissionais) || [];
    const dias = (dispP&&dispP.dias||[]).filter(d=>!d.bloqueado);
    // dia sem vaga (hoje depois do expediente, ou lotado) não serve de ponto de
    // F1549 · a remarcação conserva o tipo: a vaga do outro tipo era recusada como "acabou de ser preenchida"
    const livresAqui = d => livresDoDia(d, f.tipo).filter(s=>!f.remarcar || !s.vaga || s.tipoFixo===false || s.tipo===f.remarcar.tipo);
    // partida: o fluxo abre no primeiro dia que tem horário livre
    if(!f.livre && dias.length && (!f.data || !dias.some(d=>d.data===f.data && livresAqui(d).length)))
      f.data = (dias.find(d=>livresAqui(d).length)||dias[0]||{}).data;
    const dia = dias.find(d=>d.data===f.data);
    const livres = dia ? livresAqui(dia) : [], soVagas = livres.some(s=>s.vaga);
    const grupo = (tit, l) => l.length ? `<h4>${tit}</h4><div class="aq-horarios">${l.map(s=>`<button class="${s.inicio===f.inicio&&(!s.vaga||s.eventoId===f.eventoId)?"on":""}${f.sugerir&&s.inicio===f.sugerir.depoisDe?" sugerido":""}" data-aqhora="${s.inicio}"${s.vaga?` data-aqvev="${esc(s.eventoId)}"${s.tipoFixo===false?"":` data-aqtipo="${s.tipo}"`}`:""}>${s.inicio}${s.vaga?` <small>${rotVaga(s)}</small>`:""}</button>`).join("")}</div>` : "";
    corpo = `<h3>${f.remarcar?"Novo horário para "+esc(f.nome):"Escolha o horário"} <span class="aq-tipo">${f.tipo} · ${f.tipo==="001"?45:30} minutos</span></h3>
      <div class="aq-profsel" role="group" aria-label="Com quem">${lista.map(x=>`<button class="${f.prof===x.id?"on":""}" data-aqfprof="${x.id}" ${f.remarcar?"disabled":""}><i class="aq-bola p-${x.id}"></i>${esc(x.nome)}</button>`).join("")}</div>
      ${!dispP?esqueletoLinhas(3):""}
      <div class="aq-diasel">${dias.map(d=>`<button class="${d.data===f.data?"on":""}" data-aqdata="${d.data}" ${livresAqui(d).length?"":"disabled"}>${siglaData(d.data)}<small>${(n=>`${n} livre${n===1?"":"s"}`)(livresAqui(d).length)}</small></button>`).join("")}</div>
      ${soVagas ? grupo("Vagas livres no Google Agenda", livres) : grupo("Horários recomendados", livres.filter(s=>s.encaixado && !s.reserva))}
      ${soVagas ? "" : grupo("Outros horários", livres.filter(s=>!s.encaixado && !s.reserva))}
      ${grupo("Encaixe urgente", livres.filter(s=>s.reserva))}
      ${!livres.length && !f.livre?`<p class="meio-sub">Sem vaga livre neste dia.</p>`:""}
      ${true ? `<details class="aq-livre"${f.livre||f.abrirLivre?" open":""}><summary>outro horário</summary>
        <p class="meio-sub">Fora das vagas, só para caso específico.</p>
        <input type="date" id="aq-ldata" class="aq-inp" value="${esc(f.livre?f.data:"")}"> <input type="time" id="aq-lhora" class="aq-inp" step="300" value="${esc(f.livre?f.inicio:"")}">
        <button class="btn-rap" id="aq-lusar" title="Usar este horário">Usar<span class="sr-only"> este horário</span></button></details>` : ""}
      <div class="aq-bts"><button class="btn-rap" data-aqvolta="1" ${f.remarcar?"hidden":""}>Voltar</button>
        ${f.remarcar||f.espera?"":`<button class="btn-rap" id="aq-espera" title="Incluir na lista de espera, para receber a vaga que abrir">Espera<span class="sr-only"> (incluir na lista de espera)</span></button>`}
        <button class="btn-rap forte" id="aq-seg5" data-falta="Escolha o dia e o horário" ${f.inicio?"":"disabled"}>${f.remarcar?"Remarcar":"Continuar"}</button></div>`;
  } else if(f.etapa===6){
    corpo = `<h3>Orientações ao cliente</h3>
      <p class="meio-sub">${esc(f.nome)} · com ${esc(nomeProf(f.prof))} · ${diaExt(f.data)}, ${dataBR(f.data)} às ${hmTxt(f.inicio)} · ${f.tipo}</p>
      ${f.tipo==="002"
        // pedido do Paulo de 30.10.2026: no 002 o cliente já conhece a rotina, basta lembrar
        ? `<div class="aq-msg" id="aq-aviso002">Lembre o cliente: trazer a senha do Meu INSS atualizada. O atendimento é individual; outra pessoa com assunto próprio precisa de horário separado.</div>`
        : `<label class="aq-ck"><input type="checkbox" id="aq-o1" ${f.o1?"checked":""}> Orientei o cliente a trazer a senha do Meu INSS (conta gov.br) atualizada.</label>
      <label class="aq-ck"><input type="checkbox" id="aq-o2" ${f.o2?"checked":""}> Informei que o agendamento é individual e que outra pessoa com assunto próprio precisa de horário separado.</label>`}
      <div class="aq-bts" role="group" aria-label="Modalidade"><button class="btn-rap ${f.mod==="remoto"?"":"forte"}" data-aqmod="presencial" aria-pressed="${f.mod!=="remoto"}">Presencial</button><button class="btn-rap ${f.mod==="remoto"?"forte":""}" data-aqmod="remoto" aria-pressed="${f.mod==="remoto"}">Vídeo</button></div>
      <label class="aq-campo">Observações (opcional)<textarea id="aq-obs" rows="2" class="aq-inp">${esc(f.obs)}</textarea></label>
      <div class="aq-bts"><button class="btn-rap" data-aqvolta="1">Voltar</button><button class="btn-rap forte" id="aq-gravar" data-falta="Marque as duas orientações" ${orientou(f)?"":"disabled"}>Agendar</button></div>`;
  }
  caixa(`<div class="aq-fluxo">${f.feito?"":cab}${msg}${corpo}</div>`);
  ligarFluxo();
}
const orientou = f => f.tipo==="002" || (f.o1 && f.o2);
function sucessoFluxo(){
  const f = fluxo, e = f.feito, msg = msgAgendaWhats(f.nome, e.data, e.inicio, f.tipo, f.prof, e.modalidade||f.mod);
  return `<h3>${f.remarcar?"Atendimento remarcado":"Atendimento agendado"}</h3>
    <p class="aq-resumo"><b>${esc(f.nome)}</b> · com ${esc(nomeProf(f.prof))} · ${diaExt(e.data)}, ${dataBR(e.data)} às ${hmTxt(e.inicio)} · ${f.tipo} · ${f.tipo==="001"?45:30} minutos</p>
    <pre class="aq-whats">${esc(msg)}</pre>
    <div class="aq-bts"><button class="btn-rap" id="aq-copiar">Copiar</button>
      ${visao==="whatsapp" && zapAberta ? `<button class="btn-rap forte" id="aq-naconversa" title="Pôr na conversa"><span aria-hidden="true">Inserir</span><span class="sr-only">Pôr na conversa</span></button>` : ""}
      ${f.tel && !(visao==="whatsapp" && zapAberta)?`<a class="btn-rap" target="_blank" rel="noopener" href="https://wa.me/55${String(f.tel).replace(/\D/g,"")}?text=${encodeURIComponent(msg)}" aria-label="Abrir no WhatsApp">${iconeFonte("zap")} Abrir</a>`:""}
      ${f.cli && !(visao==="whatsapp" && zapAberta) ? btEnviarZap(f.cli.id, JSON.stringify(msg), "btn-rap") : ""}
      ${f.acomp==="sim"?`<button class="btn-rap forte" id="aq-segunda" title="Agendar a segunda pessoa">Agendar<span class="sr-only"> a segunda pessoa</span></button>`:""}
      <button class="btn-rap" onclick="fecharCaixa()">Fechar</button></div>`;
}
function ligarFluxo(){
  const f = fluxo, $ = id => document.getElementById(id);
  const on = (id, fn) => { const el=$(id); if(el) el.onclick=fn; };
  document.querySelectorAll("[data-aqvolta]").forEach(b=>b.onclick=()=>{ f.msg="";
    const volta = {2:1, 3:2, 4:(f.futuros&&f.futuros.length?3:2), 5:4, 6:5}; f.etapa = volta[f.etapa]||1; pintarFluxo(); });
  const busca = $("aq-busca");
  if(busca){ busca.focus(); busca.setSelectionRange(busca.value.length, busca.value.length);
    // F250e · a cada letra só a lista de sugestões muda: repintar a janela inteira fazia a tela piscar em branco
    busca.oninput = () => { f.busca = busca.value; const box = document.querySelector(".aq-fluxo .aq-sug"); if(box){ box.innerHTML = sugAgendaHtml(f); ligarSugAgenda(f); } }; }
  ligarSugAgenda(f);
  const tel = $("aq-tel"); if(tel) tel.oninput = () => { mascararTel(tel);
    if(f.novo){ f.tel = tel.value.replace(/\D/g,""); const box = $("aq-tel-de"); if(box){ box.innerHTML = telJaCadastrado(f); ligarTelJa(f); }
      const seg = $("aq-seg2"); if(seg) seg.textContent = clientesDoTelefone(f.tel).length ? "É outra pessoa, continuar" : "Continuar"; } };
  ligarTelJa(f);
  // F554 · quem já veio antes: o aviso segue o nome digitado
  const nomeAq = $("aq-nome"); if(nomeAq) nomeAq.onchange = () => { f.nome = nomeAq.value.replace(/\s+/g," ").trim();
    const box = $("aq-ja"); if(box) box.innerHTML = htmlAtend(atendimentosDe({nome:f.nome}), "aq"); };
  on("aq-corrigir", ()=>{ f.corrigir=true; pintarFluxo(); });
  // F477 · a agenda aberta pela conversa já traz o cliente dela; quem escreve pode pedir por outra pessoa
  on("aq-trocar", ()=>{ f.cli=null; f.novo=false; f.nome=""; f.busca=""; f.corrigir=false; f.etapa=1; f.msg=""; pintarFluxo(); });
  on("aq-seg2", async ()=>{
    if(f.novo){ f.nome = ($("aq-nome").value||"").replace(/\s+/g," ").trim(); }
    if($("aq-tel")) f.tel = $("aq-tel").value.replace(/\D/g,"");
    if(f.novo && (f.nome.length<5 || !f.nome.includes(" "))){ f.msg="Informe o nome completo."; return pintarFluxo(); }
    if(!/^\d{10,11}$/.test(f.tel)){ f.msg="Telefone inválido. Informe DDD e número."; return pintarFluxo(); }
    // a correção do telefone vai para o cadastro do cliente
    if(!f.novo && f.tel!==(f.cli.telefone||"").replace(/\D/g,"")){
      try{ await gravarTelefoneAgenda(f.cli, f.tel); }
      catch(e){ f.msg="Não gravou o telefone no cadastro: "+String(e.message||e).slice(0,80); return pintarFluxo(); }
    }
    f.msg=""; f.corrigir=false;
    try{ const r = await agendaApi("agendamentosFuturos", f.cli ? {clienteId:f.cli.id} : {telefone:f.tel}); f.futuros = r.agendamentos||[]; }
    catch(e){ f.futuros = []; }
    f.etapa = f.futuros.length ? 3 : 4; pintarFluxo();
  });
  on("aq-remarcar-esse", ()=>{ const ev=f.futuros[0]; fluxo=null; abrirFluxoAgenda({remarcar:{...ev, nome:ev.nome||f.nome, telefone:f.tel}}); });
  on("aq-seguir", ()=>{ f.etapa=4; pintarFluxo(); });
  document.querySelectorAll("[data-aqacomp]").forEach(b=>b.onclick=()=>{ f.acomp=b.dataset.aqacomp; pintarFluxo(); });
  on("aq-seg4", async ()=>{ f.etapa=5; pintarFluxo(); if(!agq.cache[f.prof]){ await carregarAgenda(f.prof); pintarFluxo(); } });
  document.querySelectorAll("[data-aqfprof]").forEach(b=>b.onclick=async()=>{ f.prof=b.dataset.aqfprof; f.data=null; f.inicio=null; pintarFluxo();
    if(!agq.cache[f.prof]){ await carregarAgenda(f.prof); } if(fluxo===f && f.etapa===5) pintarFluxo(); });
  document.querySelectorAll("[data-aqdata]").forEach(b=>b.onclick=()=>{ f.data=b.dataset.aqdata; f.inicio=null; f.eventoId=null; f.livre=false; pintarFluxo(); });
  document.querySelectorAll("[data-aqhora]").forEach(b=>b.onclick=()=>{ f.inicio=b.dataset.aqhora; f.livre=false;
    f.eventoId = b.dataset.aqvev || null; if(b.dataset.aqtipo) f.tipo = b.dataset.aqtipo; pintarFluxo(); });   // F250 · a vaga leva o tipo dela
  // F309 · o horário livre (fora das vagas), de qualquer colaborador (F1176): o Apps Script confere de novo
  on("aq-lusar", ()=>{ const d=$("aq-ldata").value, h=$("aq-lhora").value;
    if(!d || !h){ f.msg="Informe a data e o horário."; return pintarFluxo(); }
    Object.assign(f, {data:d, inicio:h, eventoId:null, livre:true, sobrepor:false, msg:""}); pintarFluxo(); });
  on("aq-seg5", async ()=>{ if(!f.remarcar){ f.etapa=6; return pintarFluxo(); } await gravarFluxo(); });
  const o1=$("aq-o1"), o2=$("aq-o2"), obs=$("aq-obs");
  if(o1) o1.onchange=()=>{ f.o1=o1.checked; $("aq-gravar").disabled=!orientou(f); };
  if(o2) o2.onchange=()=>{ f.o2=o2.checked; $("aq-gravar").disabled=!orientou(f); };
  if(obs) obs.oninput=()=>{ f.obs=obs.value; };
  document.querySelectorAll("[data-aqmod]").forEach(b=>b.onclick=()=>{ f.mod=b.dataset.aqmod; pintarFluxo(); });
  on("aq-gravar", ()=>gravarFluxo());
  on("aq-espera", ()=>{ const g = {cli:f.cli||f.preCli, nome:f.nome, tel:f.tel, tipo:f.tipo, prof:f.prof}; fluxo=null; fecharCaixa(); incluirEspera(g); });
  on("aq-copiar", async ()=>{ try{ await navigator.clipboard.writeText(msgAgendaWhats(f.nome, f.feito.data, f.feito.inicio, f.tipo, f.prof, f.feito.modalidade||f.mod)); }catch(e){} aviso("Mensagem copiada", false); });
  on("aq-naconversa", ()=>{ const t = $("zap-txt"); if(!t) return; t.value = msgAgendaWhats(f.nome, f.feito.data, f.feito.inicio, f.tipo, f.prof, f.feito.modalidade||f.mod);
    t.dispatchEvent(new Event("input", {bubbles:true})); fecharCaixa(); t.focus(); });
  on("aq-segunda", ()=>{ const e=f.feito; fecharCaixa(); abrirFluxoAgenda({data:e.data, prof:f.prof, sugerir:{depoisDe:e.fim}}); });
}
async function gravarFluxo(){
  const f = fluxo, bt = document.getElementById(f.remarcar?"aq-seg5":"aq-gravar"); let volta = null;
  if(bt){ bt.disabled = true; bt.textContent = "Gravando…"; }
  try{
    let r;
    if(f.remarcar){
      r = await agendaApi("remarcar", {eventId:f.remarcar.id, profissional:f.prof, data:f.data, inicio:f.inicio, eventoId:f.eventoId||"", foraDaVaga:!!f.livre, sobrepor:!!f.sobrepor});
    } else {
      // primeiro atendimento: o pré-cadastro nasce antes, para o evento já levar o cliente
      if(f.novo && !f.preCli){
        const nota = {em:new Date().toISOString(), quem:(eu.nome||"").split(" ")[0], autor_id:eu.id, texto:"Primeiro atendimento agendado pela agenda de quarta."};
        const [c] = await api(`/rest/v1/clientes`,{method:"POST",headers:{Prefer:"return=representation"},
          body:JSON.stringify({nome:f.nome, telefone:f.tel, campos:{primeiro_atendimento:"agendado", atendimento:[nota]}})});
        c._ix = dsa(c.nome+" "+(c.telefone||"")); c._nome_ix = dsa(c.nome);
        D.clientes.push(c); D.cliPorId.set(c.id, c); f.preCli = c;
      }
      const cli = f.cli || f.preCli;
      r = await agendaApi("agendar", {profissional:f.prof, tipo:f.tipo, nome:f.nome, telefone:f.tel, clienteId:cli?cli.id:"",
        data:f.data, inicio:f.inicio, eventoId:f.eventoId||"", observacoes:f.obs, modalidade:f.mod==="remoto"?"remoto":"presencial", orientacoesConfirmadas: orientou(f), foraDaVaga:!!f.livre, sobrepor:!!f.sobrepor});
    }
    const ev = r.evento; f.feito = ev; f.msg = "";
    // F422af · agendado para o mesmo dia já fica confirmado na agenda (pedido do Paulo, 09.11.2026)
    if(ev && ev.data===hoje() && !ev.confirmado){ const rc = await agendaApi("confirmar",{eventId:ev.id}).catch(()=>null); if(rc && rc.evento) f.feito = rc.evento; }
    if(f.remarcar){ agq.liberada = {id:f.remarcar.id, data:f.remarcar.data}; registrarLiberada(f.remarcar); }   // F456, F527
    if(f.espera){ const o = ((agq.espera||[]).find(x=>x.id===f.espera)||{}).ofertas||[];
      if(o.length) o[o.length-1] = {...o[o.length-1], resposta:"aceitou", resp_em:new Date().toISOString()};
      await mudarEspera(f.espera, {estado:"agendado", ofertas:o}).catch(()=>{}); }
    const c = f.cli || f.preCli || clienteDoEvento(ev);
    if(f.remarcar) volta = desfazAtendimento(f.remarcar, ev.id, c, c && (c.campos||{}).agenda_quarta);
    if(c) await registrarAgendaNoCliente(c, `Atendimento ${(ev.modalidade||f.mod)==="remoto"?"por vídeo":"presencial"} com ${nomeProf(f.prof)} ${f.remarcar?"remarcado para":"agendado para"} ${dataBR(ev.data)} às ${hmTxt(ev.inicio)} (${f.tipo}), por ${(eu.nome||"").split(" ")[0]}.`,
      {eventId:ev.id, data:ev.data, inicio:ev.inicio, tipo:f.tipo, profissional:f.prof});
    if(agq.prof===f.prof) agq.sel = ev.data;
  }catch(e){
    f.msg = e.message;
    // F309b · horário livre que bate com outro atendimento: o administrador confirma e agenda junto
    if(e.codigo==="SOBREPOSICAO" && f.livre && !f.sobrepor && await confirmar(`${e.message} Agendar mesmo assim?`)){ f.sobrepor = true; f.msg = ""; return gravarFluxo(); }
    if(e.codigo==="SOBREPOSICAO"){ f.sobrepor = false; f.etapa = 5; }
    if(e.codigo==="HORARIO_INDISPONIVEL"){ f.inicio=null; f.eventoId=null; f.livre=false; f.etapa=5; await carregarAgenda(f.prof); }
  }
  pintarFluxo();
  await carregarAgenda(f.prof); if(f.prof!==agq.prof) await carregarAgenda(); if(f.prof!=="paulo") await carregarAgenda("paulo");
  montarSidebar(); if(visao==="agendaq") pintarAgenda();
  if(volta) avisoDesfazer("Atendimento remarcado", volta);
  juntarCompleta(); if(zag.desde) zagBuscar(zag.desde); else pintarAgendaZap();
}

// ── atalhos de teclado ────────────────────────────────────────────────────
// "/" leva à pesquisa; Esc fecha o que estiver aberto.
function irParaPesquisa(){
  const app=document.getElementById("app");
  app.classList.add("busca-aberta"); aplicarMenu();
  const b=document.getElementById("busca"); b.focus(); b.select();
}
function digitando(){
  const a=document.activeElement, tag=(a&&a.tagName)||"";
  return tag==="INPUT" || tag==="TEXTAREA" || tag==="SELECT" || (a&&a.isContentEditable);
}
document.addEventListener("keydown",e=>{
  const busca=document.getElementById("busca");
  // 11.92 · VCP-02: o item do menu (div com role="button") abre com Enter e Espaço, como um botão
  if((e.key==="Enter" || e.key===" ") && e.target.matches && e.target.matches('.lista-item[role="button"]')){ e.preventDefault(); return e.target.click(); }
  if(e.key==="/" && !e.ctrlKey && !e.altKey && !e.metaKey && !digitando() && busca){
    e.preventDefault(); return irParaPesquisa();
  }
  // F14 · a lista anda com o teclado, mas só com a ficha fechada: dentro dela
  // as setas pertencem ao texto que se está escrevendo
  if(!digitando() && !clienteAberto && atalhoDeLista(e)) return;
  if(e.key==="?" && !digitando()){ e.preventDefault(); return janelaAtalhos(); }
  if(atalhoGeral(e)) return;
  if(e.key==="Escape"){
    // "aberto" é ter conteúdo e não estar escondido — caixa() abre com
    // display:"" e o teste antigo ("block") deixava o Esc passar reto e
    // fechar a FICHA por trás do modal, com o modal ainda na tela
    const modal=document.getElementById("modal");
    if(modal && modal.innerHTML && modal.style.display!=="none") return fecharCaixa();
    if(busca && busca.value){ busca.value=""; buscaTxt="";
      document.getElementById("busca-x").style.display="none"; return render(); }
    if(document.activeElement===busca) return busca.blur();
    if(digitando()) return document.activeElement.blur();   // Esc no campo só tira o foco
    if(clienteAberto) return fecharFicha();
    // F827 · no computador, Esc com a conversa aberta fecha a conversa (o painel do cliente tem o próprio Esc)
    if(zapAberta && !_pcli && !modalAberto() && document.getElementById("zap-dir") && !document.getElementById("app").classList.contains("celular")) return voltarListaZap();
  }
});
// ══════════════════════════════════════════════════════════════════════════
// F14 · O TECLADO, COMO NO TO DO
// ══════════════════════════════════════════════════════════════════════════
// Trabalhar a fila do dia exigia mouse para tudo. Agora a lista do meio anda
// com as setas, Enter abre a ficha, Espaço conclui a tarefa daquele caso e N
// põe o cursor na linha de acrescentar. Só vale com a ficha FECHADA: dentro
// dela as setas pertencem ao texto que se está escrevendo.
let cursorLista = -1;
function cartoesDaLista(){
  return [...document.querySelectorAll("#conteudo-meio .cartao[data-cli]")];
}
function pintarCursor(){
  const cs = cartoesDaLista();
  // 11.92 · VCP-03: o leitor de tela sabe qual linha o cursor marca
  cs.forEach((el,i)=>{ el.classList.toggle("no-cursor", i===cursorLista);
    if(i===cursorLista) el.setAttribute("aria-current","true"); else el.removeAttribute("aria-current"); });
  const alvo = cs[cursorLista];
  if(alvo) alvo.scrollIntoView({block:"nearest"});
}
function moverCursor(passo){
  const cs = cartoesDaLista();
  if(!cs.length) return false;
  cursorLista = cursorLista < 0 ? (passo > 0 ? 0 : cs.length-1)
                                : Math.max(0, Math.min(cs.length-1, cursorLista + passo));
  pintarCursor();
  return true;
}
// a tarefa daquele caso que é MINHA e está aberta. Uma só: com duas, o Espaço
// estaria escolhendo por mim qual das duas dar por feita.
function minhaTarefaDoCartao(cliId){
  const ks = D.casosDoCliente.get(cliId) || [];
  const minhas = ks.flatMap(k=>(D.tarefasPorCaso.get(k.id)||[])
    .filter(t=>!t.concluida_em && t.colaborador_id===eu.id));
  return minhas.length===1 ? minhas[0] : null;
}
function atalhoDeLista(e){
  const ctrlEnter = e.key==="Enter" && (e.ctrlKey || e.metaKey);   // F1004 · Ctrl+Enter abre a ficha; Enter abre o painel, como o clique
  if(!ctrlEnter && (e.ctrlKey || e.metaKey || e.altKey)) return false;
  if(e.key==="ArrowDown"){ e.preventDefault(); return moverCursor(1); }
  if(e.key==="ArrowUp"){ e.preventDefault(); return moverCursor(-1); }
  const cs = cartoesDaLista();
  if(!cs.length || cursorLista < 0 || !cs[cursorLista]) return false;
  const cliId = cs[cursorLista].dataset.cli;
  if(e.key==="Enter"){ e.preventDefault(); ctrlEnter ? abrirFicha(cliId) : cs[cursorLista].click(); return true; }
  if(e.key===" "){
    e.preventDefault();
    const t = minhaTarefaDoCartao(cliId);
    if(!t){ aviso("Sem tarefa sua em aberto neste caso, ou há mais de uma — abra a ficha", false); return true; }
    concluirDeVez(t.id);
    return true;
  }
  return false;
}
function janelaAtalhos(){
  const linhas=[["↑ ↓","andar pelos cartões da lista"],["Enter","abrir o painel do cartão"],["Ctrl+Enter","abrir a ficha do cartão"],
    ["Espaço","concluir a sua tarefa daquele caso"],
    ["/","ir para a pesquisa"],["Ctrl+K","paleta: listas, ações e clientes"],
    ["N","anotação rápida (com a ficha aberta, para este cliente)"],
    ["G e D","ir ao Meu Dia"],["G e P","ir ao Planejado"],["Esc","fechar o que estiver aberto"],
    ["?","esta lista"]];
  caixa(`<h3>Atalhos de teclado</h3>
    <p class="meio-sub">As setas, Enter e Espaço valem na lista, com a ficha fechada. Dentro de um campo de texto
      o teclado é do texto. No celular não há atalhos.</p>
    <div class="atalhos">${linhas.map(([k,r])=>
      `<div><kbd>${esc(k)}</kbd><span>${esc(r)}</span></div>`).join("")}</div>`);
}

// F451 (12.92) · Ctrl+K e os atalhos de uma tecla, como no Todoist, só no computador
let _gEm = 0;
const caixaAberta = () => { const m = document.getElementById("modal"); return !!(m && m.innerHTML && m.style.display!=="none"); };
const podeRapida = () => !!document.getElementById("fab-rapida")?.getClientRects().length;   // fixo: offsetParent é sempre nulo   // o nível que não tem o ⚡ não tem o N
function atalhoGeral(e){
  if(celular()) return false;
  if((e.ctrlKey||e.metaKey) && !e.altKey && (e.key||"").toLowerCase()==="k"){ e.preventDefault(); abrirPaleta(); return true; }
  if(e.ctrlKey || e.metaKey || e.altKey || digitando() || caixaAberta() || document.getElementById("paleta")) return false;
  const t = (e.key||"").toLowerCase();
  if(_gEm && Date.now()-_gEm < 1200 && (t==="d" || t==="p")){ _gEm = 0; e.preventDefault(); irPara(t==="d" ? "meudia" : "planejado"); return true; }
  _gEm = t==="g" ? Date.now() : 0;
  if(t==="g"){ e.preventDefault(); return true; }
  if(t==="n" && podeRapida()){ e.preventDefault(); anotacaoRapida(null, clienteAberto || undefined); return true; }
  return false;
}
function itensPaleta(q){
  const n = s => semAcento(String(s||"")).toLowerCase(), qq = n(q).trim(), dq = soDig(q);
  const vistos = new Set(), listas = [...document.querySelectorAll(".lista-item[data-v]")].filter(el=>!el.closest("[hidden]") && !vistos.has(el.dataset.v) && vistos.add(el.dataset.v))
    .map(el=>({tipo:"Lista", rot:el.getAttribute("aria-label")||el.textContent.trim(), ir:()=>el.click()}));
  const acoes = [
    podeRapida() && {tipo:"Ação", rot:"Anotação rápida", ir:()=>anotacaoRapida()},
    document.getElementById("btn-novo-cli") && {tipo:"Ação", rot:"Novo cliente", ir:()=>document.getElementById("btn-novo-cli").click()},
    {tipo:"Ação", rot:"Pesquisar", ir:irParaPesquisa},
    {tipo:"Ação", rot:"Atalhos de teclado", ir:janelaAtalhos},
  ].filter(Boolean);
  const casa = i => !qq || n(i.rot).includes(qq);
  const clientes = qq.length < 2 && dq.length < 3 ? [] : (D.clientes||[]).filter(c=>ehClienteDaLista(c) && (n(c.nome).includes(qq) || (dq.length>=3 && soDig(c.cpf).includes(dq))))
    .slice(0, 8).map(c=>({tipo:"Cliente", rot:c.nome, ir:()=>{ celInicio = temaV10() && celular(); abrirFicha(c.id); }}));
  if(!clientes.length && qq.length >= 4) clientes.push(...pesquisar(q, true).filter(ehClienteDaLista).slice(0, 8).map(c=>({tipo:"Cliente", rot:[c.nome, parteAchada(c, q)].filter(Boolean).join(" · "), ir:()=>{ celInicio = temaV10() && celular(); abrirFicha(c.id); }})));   // F982 · letra trocada
  return [...acoes.filter(casa), ...listas.filter(casa), ...clientes].slice(0, 14);
}
let _palIt = [], _palI = 0;
function abrirPaleta(){
  if(document.getElementById("paleta")) return document.querySelector("#paleta input").focus();
  const d = document.createElement("div"); d.id = "paleta"; d.setAttribute("role","dialog"); d.setAttribute("aria-label","Paleta de comandos");
  d.innerHTML = `<div class="pal-caixa"><input type="text" placeholder="Lista, ação ou cliente" autocomplete="off" aria-label="procurar lista, ação ou cliente" aria-controls="pal-lista">
    <ul id="pal-lista" role="listbox"></ul><p class="pal-pe">↑ ↓ escolhem · Enter abre · Esc fecha</p></div>`;
  document.body.appendChild(d);
  const inp = d.querySelector("input");
  d.onclick = e=>{ if(e.target===d) fecharPaleta(); };
  inp.oninput = ()=>pintarPaleta(inp.value, 0);
  inp.onkeydown = e=>{
    if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); return fecharPaleta(); }
    if(e.key==="ArrowDown" || e.key==="ArrowUp"){ e.preventDefault(); return pintarPaleta(inp.value, Math.max(0, Math.min(_palIt.length-1, _palI + (e.key==="ArrowDown"?1:-1)))); }
    if(e.key==="Enter"){ e.preventDefault(); usarPaleta(_palI); }
  };
  pintarPaleta("", 0); inp.focus();
}
