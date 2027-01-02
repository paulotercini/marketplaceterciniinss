const FOLGA_INCREMENTAL = 2*60000, CARGA_CHEIA_A_CADA = 7*864e5;
const levar = async tabela => { const ks = Object.keys(tabela);
  const vs = await Promise.all(ks.map(k=>tabela[k]())); return Object.fromEntries(ks.map((k,i)=>[k,vs[i]])); };
const marcaDe = (linhas, antes=0) => linhas.reduce((m,l)=>{ const t=Date.parse(l.mudou_em); return t>m ? t : m; }, antes);
function marcasDaCarga(r){
  const m = Object.fromEntries(Object.keys(INCREMENTAIS).map(k=>[k, marcaDe(r[k]||[])]));
  // tabela vazia não tem carimbo: vale o mais novo das outras ("nada até agora")
  const teto = Math.max(0, ...Object.values(m));
  for(const k in m) if(!m[k]) m[k] = teto;
  return m;
}
function incrementalPronto(){
  return !!(D && D._bruto1 && D._marcas && Date.now() - (D._cheiaEm||0) < CARGA_CHEIA_A_CADA
    && Object.keys(INCREMENTAIS).every(k => D._marcas[k] > 0 && Array.isArray(D._bruto1[k])));
}
async function cargaIncremental(){
  const base = D._bruto1, marcas = D._marcas, ks = Object.keys(INCREMENTAIS);
  const desde = ms => new Date(ms - FOLGA_INCREMENTAL).toISOString();
  const pequenas = Object.fromEntries(Object.entries(CARGA_1).filter(([k])=>!INCREMENTAIS[k]));
  const [r, fora, ...novos] = await Promise.all([
    levar(pequenas),
    todas("apagados", `select=tabela,id&em=gte.${desde(Math.min(...ks.map(k=>marcas[k])))}`),
    ...ks.map(k => todas(INCREMENTAIS[k].t, `${INCREMENTAIS[k].sel}&mudou_em=gte.${desde(marcas[k])}`)),
  ]);
  let mudou = false;
  const novasMarcas = {};
  ks.forEach((k, i) => {
    const x = INCREMENTAIS[k], porId = new Map(base[k].map(l=>[l.id, l]));
    for(const l of novos[i]){
      const velho = porId.get(l.id);
      if(!velho || velho.mudou_em !== l.mudou_em) mudou = true;
      porId.set(l.id, l);
    }
    for(const a of fora) if(a.tabela === x.t && porId.delete(a.id)) mudou = true;
    let lista = [...porId.values()];
    if(x.fica) lista = lista.filter(x.fica);
    if(x.ord) lista.sort(x.ord);
    r[k] = lista;
    novasMarcas[k] = marcaDe(novos[i], marcas[k]);
  });
  if(!mudou) mudou = Object.keys(pequenas).some(k => JSON.stringify(r[k]) !== JSON.stringify(base[k]));
  return {r, marcas: novasMarcas, mudou};
}
let dadosDoCache = false;
// Devolve true quando montou dados novos. `leve` é a vigia da tela aberta:
// reaproveita a segunda leva e NUNCA faz carga completa (18 MB a cada 3 min
// consumiriam a cota do mês em poucos dias).
let cargasAndando = 0;
async function carregar(op={}){
  cargasAndando++;
  try{ return await carregarJa(op); } finally{ cargasAndando--; }
}
async function carregarJa(op){
  const d30 = new Date(); d30.setDate(d30.getDate()-30);
  window.__d30 = d30;
  const D0 = D;
  const inc = incrementalPronto() ? await cargaIncremental().catch(()=>null) : null;
  if(op.leve){
    // outra carga trocou D, a pessoa abriu uma ficha enquanto a consulta ia e
    // voltava, ou nada mudou: a vigia não mexe em D
    if(D !== D0 || cargasAndando > 1 || !inc || !inc.mudou || (op.livre && !op.livre())){
      // carimbo só anda com o dado dentro de D; sem mudança, pode andar
      if(inc && !inc.mudou && D === D0) D._marcas = inc.marcas;
      return false;
    }
  }
  const p2 = op.leve ? Promise.resolve(D._bruto2||{}) : levar(CARGA_2);
  p2.catch(()=>{});
  const r1 = inc ? inc.r : await levar(CARGA_1);
  // a mesma régua de ordem nas duas cargas, para a lista não trocar nomes de
  // lugar entre a carga completa (ordem do banco) e a incremental
  if(!inc) for(const [k, x] of Object.entries(INCREMENTAIS)) if(x.ord && Array.isArray(r1[k])) r1[k].sort(x.ord);
  const marcas = inc ? inc.marcas : marcasDaCarga(r1), cheiaEm = inc ? D._cheiaEm : Date.now();
  if(op.cedo){ montarD(r1); D._completo = false; dadosDoCache = false; op.cedo(); completarD(await p2); }
  else { montarD({...r1, ...(await p2)}); dadosDoCache = false; }
  D._marcas = marcas; D._cheiaEm = cheiaEm;
  D._completo = true;
  if(!op.leve) guardarSessao();
  return true;
}
// E1 · A TELA ABERTA SE ATUALIZA SOZINHA. A cada 3 min, com a aba à vista,
// busca só o que mudou (alguns KB) e repinta a lista: o que a sincronização
// trouxe do To Do e o que os colegas gravaram no CRM. Com ficha ou caixa
// aberta, ou com algo digitado e não gravado na tela, espera o ciclo seguinte.
const VIGIA_MS = 180000;
let vigiaLigada = false, vigiando = false;
const VISTAS_VIGIADAS = ["meudia","planejado","minhas","importante","recebimentos","checagem",
  "particulares","mencoes","novidades","calendario","quadro","tabela","periciasaviso","sugestoesdia","pessoas","quadro1","quadro2","quadro3","dashboard",
  "auditoria","semtodo","contatar","insumos"];
function telaOcupada(){
  if(clienteAberto || buscaTxt) return true;
  if(!visao.startsWith("fase:") && !VISTAS_VIGIADAS.includes(visao)) return true;
  const m = document.getElementById("modal");
  if(m && m.style.display !== "none" && m.innerHTML) return true;
  const foco = document.activeElement;
  if(foco && foco.matches && foco.matches("input,textarea,select,[contenteditable]")) return true;
  // escrito e não gravado (o campo perdeu o foco, mas o texto está lá)
  return [...document.querySelectorAll("#conteudo-meio :is(input,textarea,select)")].some(el =>
    el.type==="checkbox"||el.type==="radio" ? el.checked!==el.defaultChecked
    : el.tagName==="SELECT" ? [...el.options].some(o=>o.selected!==o.defaultSelected)
    : el.type!=="hidden" && el.value!==el.defaultValue);
}
async function vigiarMudancas(){
  if(vigiando || cargasAndando || document.hidden || syncRodando || !D || !D._completo || !D._marcas
     || telaOcupada()) return;
  vigiando = true;
  try{ if(await carregar({leve:true, livre:()=>!telaOcupada()})){ montarSidebar(); render(); } }
  catch(e){}
  finally{ vigiando = false; }
}
// o que só telas secundárias usam: entra em D quando chegar, sem tocar no resto
const _analisesGravadas = new Map();
function completarD(r){
  D.and30 = r.and30||[]; D.novid = r.novid||[]; D.modelos = r.modelos||[]; D.sugestoes = r.sugestoes||[];
  D.leads = r.leads||[]; D.docs = r.docs||[]; D.ckls = r.ckls||[]; D.docModelos = r.docModelos||[];
  D.frases = r.frases||[]; D.lembrarMotivos = r.lembrarMotivos||[]; D.rotinas = r.rotinas||[];
  D.rotinasFeitas = r.rotinasFeitas||[];
  D.insumos = r.insumos||[];   // F1532
  D.sinalizados = r.sinal||[];
  if(D.casoPorId) retraduzirCrps(D.novid);   // F236 · na 2ª leva, com os casos já montados
  D.mencoesEnv = r.mencEnv||[];   // F236
  // ⚖️ F48 — null preservado de propósito (tabela ausente ≠ tabela vazia)
  D.analises = r.anals===undefined ? [] : r.anals;
  // F244 · a análise registrada há pouco que a carga ainda não trouxe (a busca saiu antes da gravação) continua na memória:
  // sem isso o Desfecho voltava a "nenhuma análise registrada" e desligava o botão (o f219 esgotava o tempo no GitHub)
  if(Array.isArray(D.analises)) for(const [id, g] of _analisesGravadas){
    if(Date.now() - g.em > 120000 || D.analises.some(x=>x.id===id)) _analisesGravadas.delete(id); else D.analises.push(g.a); }
  D.analisesPorCliente = new Map();
  for(const a of (D.analises||[])){
    if(!D.analisesPorCliente.has(a.cliente_id)) D.analisesPorCliente.set(a.cliente_id,[]);
    D.analisesPorCliente.get(a.cliente_id).push(a);
  }
  D.inssCal = r.inssCal||[];
  // conta o que cobra ação: minha conversa com mensagem nova, ou conversa
  // aberta sem dono nenhum (para o gestor, toda; para o colaborador, F362, a que tem mensagem não lida). O resto não precisa de contador piscando.
  // F594 · a conversa que a IA conduz não conta como nova
  D.zapResumo = contaZapResumo(r.zaps);
  // só guarda o que é da segunda leva (a primeira já está em _bruto1)
  D._bruto2 = Object.fromEntries(Object.keys(CARGA_2).map(k=>[k, r[k]]));
  setTimeout(rspCarregar, 0);   // F1558 · as respostas novas vêm depois da tela
}
function montarD(r){
  let {colaboradores, clientes, casos, atribuicoes, tarefas, eventos, pagamentos, meudia, mencoes, apos, listaPref, cfgs, tarefasAnd, lembs} = r;
  D = {excluidos:{clientes:[],casos:[]}};
  [clientes, casos] = separarExcluidos(clientes||[], casos||[]);   // F1022
  // F1425 · o caso fundido em outro (casca encerrada com a marca "fundido") sai das listas, contagens e pesquisa;
  // fica no casoPorId para o Desfazer, a linha do tempo e os vínculos antigos. Sem destino visível, continua à vista.
  const todosCasos = casos, vivos = new Set(casos.map(k=>k.id));
  const fundido = k => k.fase==="encerrado" && !!((k.arquivados||{}).fundido||{}).para && vivos.has(k.arquivados.fundido.para) && k.arquivados.fundido.para!==k.id;
  const fundidos = casos.filter(fundido); casos = casos.filter(k=>!fundido(k));
  D = {excluidos:D.excluidos, fundidos, colaboradores, clientes, casos, atribuicoes, tarefas, eventos, pagamentos, meudia, mencoes, apos, listaPref};
  D._bruto1 = {colaboradores, clientes, casos:todosCasos, atribuicoes, tarefas, eventos, pagamentos, meudia, mencoes, apos, listaPref, cfgs, tarefasAnd, lembs, atrTodo:r.atrTodo, qualid:r.qualid, seguidores:r.seguidores};
  D.seguidores = r.seguidores||[];   // F441
  D.lembretes = lembs||[];
  D.qualidade = r.qualid===undefined ? [] : r.qualid;   // F282 · null: rodar o schema_qualidade.sql
  D.eventosConferir = (eventos||[]).filter(e=>e.status==="a_confirmar");   // F1621 · fora de D.eventos: nenhuma tela o trata como agendado
  D.eventos = semEventoRepetido((eventos||[]).filter(e=>e.status!=="a_confirmar"));   // F236 · "Perícia" e "Perícia médica" do mesmo dia são uma perícia só
  completarD(r);
  D.prefPorLista = new Map((listaPref||[]).map(x=>[x.chave,x]));
  D.config = new Map((cfgs||[]).map(x=>[x.chave,x.valor]));
  avisoAtribTodo();   // F1109 · AGD-04: fim da transição (F1320: segue a chave)
  D.atrTodo = r.atrTodo ? r.atrTodo.filter(x=>x.colaborador_id===eu.id) : null;
  D.atrTodoDe = new Map(); for(const x of r.atrTodo||[]) if(x.colaborador_id) D.atrTodoDe.set(x.todo_task_id, [...new Set([...(D.atrTodoDe.get(x.todo_task_id)||[]), x.colaborador_id])]);
  // a cor do colaborador entra crua em dezenas de style="background:..." —
  // sanear UMA vez aqui protege todos os pontos de render de uma vez
  for(const co of D.colaboradores||[])
    if(!/^#[0-9a-fA-F]{3,8}$/.test(co.cor||"")) co.cor="#8A9099";
  // tarefas por comentário, indexadas por caso: é o que pinta as listas
  D.tarefasPorCaso = new Map();
  tfsDaLista(tarefasAnd||[]).forEach(t=>{ if(!D.tarefasPorCaso.has(t.caso_id)) D.tarefasPorCaso.set(t.caso_id,[]);
                                D.tarefasPorCaso.get(t.caso_id).push(t); });
  // F130 · o "#CPF" do título é coisa do To Do; no CRM não aparece nunca
  // F236 · o bloco do e-Recursos gravado com as regras velhas se relê, e o caso acompanha a decisão (normalizarCrps)
  casos.forEach(k=>{ k.titulo = semCpfTitulo(k.titulo); normalizarCrps(k); });
  clientes.forEach(c=>{ if(c.campos && Array.isArray(c.campos.atendimento))
    c.campos.atendimento = notasSemRepeticao(c.campos.atendimento); });   // F173
  D.cliPorId = new Map(clientes.map(c=>[c.id,c]));
  camposBase.clear(); clientes.forEach(c=>camposBase.set(c.id, JSON.stringify(c.campos||{})));   // F852
  D.casoPorId = new Map(todosCasos.map(c=>[c.id,c]));
  D.colPorId = new Map(colaboradores.map(c=>[c.id,c]));
  D.casosDoCliente = new Map();
  casos.forEach(k=>{ if(!D.casosDoCliente.has(k.cliente_id)) D.casosDoCliente.set(k.cliente_id,[]);
                     D.casosDoCliente.get(k.cliente_id).push(k); });
  separarCardsViraram();   // F236 · o card cujo pré-caso virou caso não entra nos lembretes vivos
  D.atrDoCaso = new Map();
  atribuicoes.forEach(a=>{ if(!D.atrDoCaso.has(a.caso_id)) D.atrDoCaso.set(a.caso_id,[]);
                           D.atrDoCaso.get(a.caso_id).push(a.colaborador_id); });
  // índice de pesquisa por cliente
  clientes.forEach(reindexarCliente);
  retraduzirCrps(D.novid);   // F236 · o texto do andamento do e-Recursos segue o bloco relido
}

// ── estrutura de navegação ────────────────────────────────────────────────
const FASES = [
  ["prazo","🗓 Tarefas com Prazo"], ["escritorio","🙋 Escritório"], ["inss","🌻 INSS"],
  ["judicial","👪 Judicial"], ["conselho","🖥 Conselho de Recursos"],
  ["peticao_inicial","💡 Petições Iniciais"],
  ["aposentadoria_futura","🙏 Aposentadorias Futuras"],
];
const NOME_FASE = {escritorio:"Escritório", inss:"INSS", conselho:"CRPS", judicial:"Judicial",
  pagamento:"Pagamento", aposentadoria_futura:"Apos. Futura",
  peticao_inicial:"Petições Iniciais", outro:"Outros", encerrado:"Encerrado"};

// cores por lista, como no To Do (fundo suave + título na cor da lista)
const TEMA = {
  "meudia":            ["#5c6bc0", "#eef0fa"],
  "mencoes":           ["#b4530a", "#fdf3e7"],
  "planejado":         ["#1e6f50", "#e9f5ef"],
  "minhas":            ["#00668c", "#e7f4fa"],
  "importante":        ["#d64570", "#fdeef3"],
  "particulares":      ["#5c53c9", "#f0effa"],
  "insumos":           ["#1e6f50", "#e9f5ef"],
  "fase:prazo":        ["#5c53c9", "#eceafb"],
  "fase:escritorio":   ["#b4530a", "#fdf3e7"],
  "fase:inss":         ["#9a7b00", "#fdf9e2"],
  "fase:judicial":     ["#1e4fa3", "#e8f1fb"],
  "fase:conselho":     ["#00668c", "#e7f4fa"],
  "fase:aposentadoria_futura": ["#7a4dd8", "#f2ecfc"],
  "fase:peticao_inicial": ["#B08900", "#FBF6E3"],
  "claude":            ["#7a4dd8", "#f2ecfc"],
  "docmodelos":        ["#4a5568", "#f1f3f5"],
  "quadro":            ["#1e4fa3", "#f3f6fb"],
  "tabela":            ["#1e4fa3", "#f3f6fb"],
  "periciasaviso":     ["#7a4dd8", "#f2ecfc"],
  "sugestoesdia":      ["#1e6f50", "#e9f5ef"],
  "vendas":            ["#1e6f50", "#e9f5ef"],
  "parcerias":         ["#6d4c41", "#f4eeeb"],
  "marketing":         ["#d64570", "#fdeef3"],
  "recebimentos":      ["#1e6f50", "#e9f5ef"],
  "agenda":            ["#5c2e91", "#f1eafa"],
  "dashboard":         ["#1e4fa3", "#f3f6fb"],
  "novocliente":       ["#1e4fa3", "#f3f6fb"],
};
// fundos prontos: quatro papéis lisos e quatro com um degradê suave. Imagem
// muito carregada atrapalha a leitura da lista, então os prontos são calmos.
const FUNDOS_PRONTOS = [
  ["Padrão da lista", ""],
  ["Areia",   "#F5EFE3"], ["Menta",   "#E9F4EE"], ["Céu",     "#E8F0FA"],
  ["Lavanda", "#EFECF8"], ["Papel",   "#F4F4F2"], ["Argila",  "#F7EBE6"],
  ["Amanhecer", "linear-gradient(160deg,#FDF3E7 0%,#F6E7F2 100%)"],
  ["Sereno",    "linear-gradient(160deg,#E8F0FA 0%,#E9F4EE 100%)"],
];
function fundoDaLista(v){
  const p=(D.prefPorLista||new Map()).get(v);
  return (p && p.fundo) || null;
}
function aplicarTema(){
  // como no Microsoft To Do: cada lista pinta o fundo da área de trabalho
  // com a sua cor, bem clara. Quem passa o dia no sistema sabe em que lista
  // está pela cor, antes de ler o título — e é a familiaridade que a equipe
  // já tem. Os cartões continuam brancos, então o texto não perde contraste.
  const chave = buscaTxt?"dashboard":visao;
  const [cor, fundo] = TEMA[chave] || ["#234E9E", "#E8EAEE"];
  const meio = document.querySelector(".meio");
  const escolhido = fundoDaLista(chave);
  meio.style.backgroundImage = "";
  if(escolhido && /^(https?:|data:)/.test(escolhido)){       // imagem enviada
    meio.style.background = fundo;
    meio.style.backgroundImage = `${temaEscuro() ? "linear-gradient(rgb(19 20 23 / .7) 0 0)," : ""}url("${escolhido.replace(/["\\]/g,"")}")`;
    meio.style.backgroundSize = "cover";
    meio.style.backgroundPosition = "center";
    meio.style.backgroundAttachment = "local";
  } else {
    // padrão neutro (--fundo) para toda lista; só um fundo ESCOLHIDO pinta.
    // A cor por lista saiu do miolo — ela vive na pastilha do menu.
    // no tema escuro o fundo escolhido recebe um véu, e a letra clara continua legível
    meio.style.background = escolhido ? (temaEscuro() ? "linear-gradient(rgb(19 20 23 / .86) 0 0)," : "") + escolhido : "";
  }
  // título sempre azul-escuro (espec. 6.1); a cor da lista fica RESTRITA à
  // pastilha do item ativo do menu, via --cor-lista
  document.getElementById("titulo-lista").style.color = "";
  document.documentElement.style.setProperty("--cor-lista", cor);
}

function ativos(){ return D.casos.filter(k=>k.fase!=="encerrado"); }
// F236 · "DE QUEM É" TEM UMA REGRA SÓ, a do Atribuídas a mim: atribuído ao caso ou com
// tarefa aberta nele. Vale para o filtro por pessoa das listas e para as Novidades.
const ehDoColab = (k, col) => (D.atrDoCaso.get(k.id)||[]).includes(col) || (D.tarefasPorCaso.get(k.id)||[]).some(t=>t.colaborador_id===col);
// o cliente em atendimento (sem caso) é de quem abriu o pré-caso ou escreveu/recebeu a anotação
const doAtendimentoDe = (c, col) => ((c.campos||{}).precasos||[]).some(p=>p.quem===col)
  || ((c.campos||{}).atendimento||[]).some(n=>n.autor_id===col || n.atribuido===col || (n.atribuidos||[]).includes(col));
// F236 · QUEM RESPONDE PELO ITEM DA AGENDA: o que é do caso, os atribuídos; sem atribuído, o
// administrador. Antes, o item sem dono aparecia no Meu Dia de todos e não era de ninguém.
// 11.93 · a lista pessoal "☕ <Nome>" de um colaborador ativo é dele (decisão do Paulo, 31.10.2026: os casos do ☕ Marcos entram no Meu Dia e nos prazos dele)
// F615 · a lista "Marcos" do To Do, com ou sem emoji, é do colaborador ativo cujo nome começa por Marcos
function donoDaLista(k){ const m = k && (/^☕\s*(\S+)/.exec(listaDe(k)) || (listaMarcos(k) && [, "Marcos"])); if(!m) return null;
  const n = semAcento(m[1]).toLowerCase();
  return [...D.colPorId.values()].find(c=>c.ativo!==false && semAcento((c.nome||"").split(" ")[0]).toLowerCase()===n) || null; }
const donosDoCaso = k => { const a = (k && D.atrDoCaso.get(k.id))||[]; if(a.length) return a; const d = donoDaLista(k); return d ? [d.id] : [colAdmin().id]; };
function donosDoCliente(cliId){
  const a = [...new Set((D.casosDoCliente.get(cliId)||[]).filter(k=>k.fase!=="encerrado").flatMap(k=>D.atrDoCaso.get(k.id)||[]))];
  return a.length ? a : [colAdmin().id];
}
// o card de aposentadoria e o honorário vão ao advogado: o atribuído com cargo de advogado do caso
// (ou do caso mais recente do cliente); sem nenhum, o administrador
function advogadoDoCliente(cliId, k){
  // F245 · o advogado escolhido na ficha (abaixo do nome) vale primeiro
  const esc0 = ((D.cliPorId && D.cliPorId.get(cliId) || {}).campos || {}).advogado_id;
  if(esc0 && D.colPorId.get(esc0)) return [esc0];
  const ks = [k, ...(D.casosDoCliente.get(cliId)||[]).slice().sort((x,y)=>String(y.criado_em||"").localeCompare(String(x.criado_em||"")))].filter(Boolean);
  for(const x of ks){ const adv = (D.atrDoCaso.get(x.id)||[]).filter(id=>(D.colPorId.get(id)||{}).cargo==="advogado"); if(adv.length) return adv; }
  return [colAdmin().id];
}
// F236 · a lista pessoal do To Do (☕) vira caso na fase "outro" sem estar em lista nenhuma do
// escritório: não é agenda de ninguém (Tarefas com Prazo continua sendo)
const foraDoFluxo = k => k.fase==="outro" && listaDe(k)!=="🗓 Tarefas com Prazo" && !donoDaLista(k);
// F236 · o card de aposentadoria que virou caso (ou foi arquivado) não cobra mais nada: vale a marca
// do CRM e, enquanto o "Gerar o caso" não desliga o card, o caso aberto do mesmo benefício
function cardVivo(l){
  const crm = cardCrm(l), pc = crm.precaso_id && D.casoPorId.get(crm.precaso_id);
  if(crm.caso_id || ["caso","arquivado"].includes(crm.etapa) || (pc && !ehPreCaso(pc))) return false;
  const tit = dsa(l.titulo||"");
  return !(D.casosDoCliente.get(l.cliente_id)||[]).some(k=>k.fase!=="encerrado" && !ehPreCaso(k) && tit && dsa(k.beneficio||k.titulo||"")===tit);
}
// F236 · o próximo compromisso de cada caso, da mesma conta da agenda: é a data que a linha da lista
// mostra e a ordem "Data mais próxima" usa (vencido primeiro)
let _agPorCaso = null;
// F1544 · com o filtro por pessoa (col), a linha mostra o item dessa pessoa (dono nulo = de todos), e não o de um colega
function agendaPorCaso(col){
  if(col){ agendaPorCaso(); let m = _agPorCasoDe.get(col);
    if(!m){ _agPorCasoDe.set(col, m = new Map());
      for(const i of itensAgenda(null)){ if(!i.k || (i.antes && telasNovas()) || (i.donos && !i.donos.includes(col)) || (PZ_SO_TODO && !vencidaDoTodo(i))) continue;
        const a = m.get(i.k.id); if(!a || ((PZ_SO_TODO || telasNovas()) && i.data<a.data)) m.set(i.k.id, i); } }
    return m; }
  if(!_agPorCaso){
    _agPorCaso = new Map(); _agPorCasoDe = new Map();
    queueMicrotask(()=>{ _agPorCaso = null; });   // shortcut: vale a passada síncrona da tela; qualquer espera refaz a conta
    // F1486 · REGRA ÚNICA DA DATA (Paulo, 25.12.2026: a lista INSS dizia vencido o que o Planejado não tinha). Na transição a
    // data da linha é o item mais cedo que o Planejado mostra (vencidaDoTodo); o prazo real fora do To Do (exigência, recurso,
    // mandado de segurança, prazo fatal) fica em avisoPorCaso, com rótulo próprio e sem aparência de vencido
    _avPorCaso = new Map(); _donosPorCaso = new Map();
    const avisa = i => { const l = _avPorCaso.get(i.k.id); if(l) l.push(i); else _avPorCaso.set(i.k.id, [i]); };
    for(const i of itensAgenda(null)){ if(!i.k) continue;
      // F1544 · o dono conta só pelo que a linha pode mostrar: na transição, o item do To Do e o prazo real (a perícia de fevereiro,
      // de todos os atribuídos do caso, punha nas "minhas" do Paulo a linha da tarefa do Marcos)
      if(!PZ_SO_TODO || vencidaDoTodo(i) || i.prazo || i.fatal){ const dn = _donosPorCaso.get(i.k.id) || new Set(); (i.donos || [null]).forEach(d=>dn.add(d)); _donosPorCaso.set(i.k.id, dn); }
      if(PZ_SO_TODO && !vencidaDoTodo(i)){ if(i.prazo || i.fatal){ avisa(i); } continue; }
      if(telasNovas()){ if(i.antes) continue; if((i.prazo || i.fatal) && !i.tc) avisa(i); }   // F1558 · o aviso antecipado não é data do caso
      const a = _agPorCaso.get(i.k.id); if(!a || ((PZ_SO_TODO || telasNovas()) && i.data<a.data)) _agPorCaso.set(i.k.id, i); }
  }
  return _agPorCaso;
}
let _avPorCaso = new Map(), _donosPorCaso = new Map(), _agPorCasoDe = new Map();
// F1510 · O FILTRO POR PESSOA DAS LISTAS SEGUE O DONO DO QUE A LINHA COBRA (Paulo, 27.12.2026: passou a tarefa ao Marcos e o caso
// continuou nas "somente as minhas" porque ele seguia atribuído ao caso). Com item na agenda, é de quem o item cobra (dono nulo = de
// todos); sem item, vale a regra da F236 (ehDoColab)
const ehDaListaDe = (k, col) => { agendaPorCaso(); const d = _donosPorCaso.get(k.id); return d ? d.has(null) || d.has(col) : ehDoColab(k, col); };
const avisoPorCaso = () => (agendaPorCaso(), _avPorCaso);
const dataQueCobra = (ks, col) => ks.map(k=>(agendaPorCaso(col).get(k.id)||{}).data || (k.prazo && (!PZ_SO_TODO || prazoDoTodo(k)) ? k.prazo : "")).filter(Boolean).sort()[0] || "9999";
// chip de prazo estilo semáforo 🚦
function chipPrazo(prazo, motivo){
  if(!prazo) return "";
  const cls = prazo<hoje() ? "venc" : prazo===hoje() ? "hoje" : "ok";
  // F684 · data curta, como nas listas (o ano só quando não é o corrente) e sem o emoji, que virava quadradinho
  return `<span class="chip prazo ${cls}" title="${esc(motivo||fmt(prazo))}">${prazo===hoje()?"Hoje":prazo.slice(8,10)+"/"+prazo.slice(5,7)+(prazo.slice(0,4)===hoje().slice(0,4)?"":"/"+prazo.slice(2,4))}</span>`;
}
function diasAte(iso){ return Math.ceil((new Date(iso+"T12:00:00")-new Date(hoje()+"T12:00:00"))/864e5); }
function chipExig(k){
  if(!k.exigencia_prazo) return "";
  const d=diasAte(k.exigencia_prazo);
  return `<span class="chip exig-chip">exigência · ${d<0?`VENCIDA há ${-d}d`:d===0?"vence HOJE":`faltam ${d}d`}</span>`;
}
// preenche um modelo de mensagem com os dados do cliente/evento
function preencher(texto, cli, ev, prazoExig){
  const map={
    "{nome}": cli?cli.nome:"", "{primeiro_nome}": cli?cli.nome.split(" ")[0]:"",
    "{data}": ev?fmtTS(ev.data_hora):"", "{hora}": ev?horaSP(ev.data_hora):"",
    "{local}": ev?(ev.local||"(local a confirmar)"):"", "{prazo}": prazoExig?fmt(prazoExig):"",
  };
  return Object.entries(map).reduce((t,[k,v])=>t.split(k).join(v), texto);
}
function modeloPor(contexto){ return D.modelos.find(m=>m.contexto===contexto); }
// link "criar evento" do Google Agenda (sem precisar de conexão/conta Google no app)
function gcal(titulo, dataIso, horaIni, minutos, detalhes, local){
  const d1=new Date(dataIso+"T"+horaIni+":00");
  const d2=new Date(d1.getTime()+(minutos||60)*60000);
  const g=d=>d.toLocaleDateString("sv").replace(/-/g,"")+"T"+d.toTimeString().slice(0,8).replace(/:/g,"");
  const p=new URLSearchParams({action:"TEMPLATE", text:titulo, dates:g(d1)+"/"+g(d2),
    details:detalhes||"", location:local||"", ctz:"America/Sao_Paulo"});
  return "https://calendar.google.com/calendar/render?"+p;
}
// lista "efetiva" do caso: um mover pedido no app vale na hora,
// mesmo antes de o To Do acompanhar (escrever_todo faz o mover físico)
function listaDe(k){ return k.mover_para || k.origem_lista || "—"; }
// F857 · movido no CRM e ainda na lista antiga do To Do (a sincronização limpa o mover_para quando o To Do alcança)
const movidoNoCrm = k => emTransicaoTodo() && !!k.mover_para && k.mover_para!==k.origem_lista;
// F615 · a matéria é do CASO (casos.area): fora da previdenciária o caso é genérico, só anotações,
// sem DER, NB, espécie, CRPS, Meu INSS, Resumo do Caso, prazos do INSS nem trilha (decisão do Paulo, 15.11.2026)
const AREAS = {previdenciaria:"Previdenciária", civil:"Cível", trabalhista:"Trabalhista", familia:"Família", criminal:"Criminal", tributaria:"Tributária"};
const areaDe = k => (k && AREAS[k.area] && k.area) || "previdenciaria";
const ehPrev = k => areaDe(k)==="previdenciaria";
const LISTA_MARCOS = "☕ Marcos";   // F1590 · a lista onde nasce o caso não previdenciário (dono: Dr. Marcos)
// F1592 · espécie fora do previdenciário (ex.: "Inventário Extrajudicial", escrita à mão, sem código do catálogo): o Criar caso
// pergunta Extrajudicial ou Judicial em vez de INSS; o texto com termo previdenciário segue previdenciário
// F1596 · as formas curtas do To Do ("Apos. por Idade", "Rural", "Espécie 94") e os nomes do catálogo são previdenciários; a
// expressão civil que repete um termo do INSS (pensão alimentícia, revisão de contrato, acidente de trânsito) sai antes do teste
const RE_PREV_ESP = /aposent|\bapos\b|auxilio|\baux\b|beneficio|pensao|\bbpc\b|\bloas\b|\binss\b|incapacidade|invalidez|maternidade|reclusao|\bcnis\b|\bctc\b|contribuic|previdenci|acidente|deficien|revis|restabelec|defeso|amparo|\bcrps\b|recurso ordinario|justificacao|^rural$|segurado especial|trabalhador rural|\bespecie \d{2}\b|\bb ?\d{2}\b/;
const RE_CIVIL_ESP = /pensao (de )?aliment\S*|revis\S* (de |do |da )?(aliment|contrat|alugue|clausul)\S*|acidente de (transito|veiculo)|contribuicao (de melhoria|sindical)/g;
const especiePrev = e => { const t = dsa(e).trim(); return [...ESPECIES, ...Object.values(SUBESPECIES).flat()].some(([c, n])=>dsa(c)===t || dsa(n)===t) || RE_PREV_ESP.test(t.replace(RE_CIVIL_ESP, "")); };
const especieNaoPrev = pc => !!pc && ((AREAS[pc.area] && pc.area!=="previdenciaria") || (!pc.cod && !!String(pc.especie||"").trim() && !especiePrev(pc.especie)));
const listaMarcos = k => !!k && semAcento(String(listaDe(k))).toLowerCase().replace(/[^a-z]/g, "")==="marcos";
// o caso da lista Marcos sem espécie ainda não disse a matéria: o cartão pede a escolha, e o banco não chuta
const areaAEscolher = k => ehPrev(k) && listaMarcos(k) && !k.especie && !k.beneficio;
// 🙋 ESCRITÓRIO NÃO É LISTA DE CASOS (08.99, pedido do Paulo). Quem está lá
// ainda não tem processo: é cliente em atendimento, atrás de documento. A
// lista passa a mostrar esses cadastros — a sincronização não cria mais caso
// para as tarefas dessa lista, e os casos antigos continuam aparecendo.
function clientesEmAtendimento(){
  return D.clientes.filter(c=>{
    const cp = c.campos||{};
    if(!(cp.atendimento||[]).length && !cp.especie && !(cp.docs_pedidos||[]).length
       && !(cp.precasos||[]).length) return false;
    return !(D.casosDoCliente.get(c.id)||[]).some(k=>k.fase!=="encerrado");
  }).sort((a,b)=>ultimaAnotacao(b).localeCompare(ultimaAnotacao(a)));
}
const ultimaAnotacao = c => ((c.campos||{}).atendimento||[])
  .map(n=>n.em||"").sort().slice(-1)[0] || "";

function casosDaFase(f){
  // Tarefas com Prazo é a LISTA FIXA do To Do (não "tudo que tem data") —
  // a agenda geral por data fica na visão Planejado.
  if(f==="prazo") return ativos().filter(k=>listaDe(k)==="🗓 Tarefas com Prazo");
  if(f==="marcos") return ativos().filter(listaMarcos);   // F660
  if(f==="movidos") return ativos().filter(movidoNoCrm);   // F857 · divergência com o To Do
  return ativos().filter(k=>k.fase===f);
}
// mover caso de lista, como o "Mover" do botão direito no To Do
const LISTAS_MOVER=[
  ["🗓 Tarefas com Prazo","outro"], ["🙋 Escritório","escritorio"], ["🌻 INSS","inss"],
  ["🖥 Conselho de Recursos","conselho"], ["👪 Judicial","judicial"],
  ["💡 Petições Iniciais","peticao_inicial"],
  ["🙏 Aposentadorias Futuras","aposentadoria_futura"], ["💵 Pagamentos","pagamento"],
  ["☕ Marcos","outro"],   // F857 · a lista Marcos também recebe tarefa movida
];
// F1494 · o seletor de lista da Fase atual e do Dar seguimento, na ordem pedida pelo Paulo (26.12.2026). Contribuições não é lista
// do To Do (lá os planos continuam em Aposentadorias Futuras): o caso vai a Aposentadorias Futuras e, sem plano, abre o plano de pagamento
const LISTA_CONTRIB = "💰 Contribuições";
const LISTAS_SELETOR = ["🙋 Escritório","🌻 INSS","🖥 Conselho de Recursos","👪 Judicial","☕ Marcos","🙏 Aposentadorias Futuras",
  "💡 Petições Iniciais",LISTA_CONTRIB,"💵 Pagamentos","🗓 Tarefas com Prazo"];
const listaReal = l => l===LISTA_CONTRIB ? "🙏 Aposentadorias Futuras" : l;
const temPlano = k => (D.qualidade||[]).some(q=>q.cliente_id===k.cliente_id && q.ativo!==false);
const listaNoSeletor = k => { const l = listaDe(k); return l==="🙏 Aposentadorias Futuras" && temPlano(k) ? LISTA_CONTRIB : l; };
// F1525 · o caso em formação sai do 🙋 Escritório pelo desfecho (decisão do Paulo, 10.12.2026): a lista escolhida abre a janela do Criar ou da Futura
const PRE_PARA = {"🌻 INSS":["caso","inss"], "🖥 Conselho de Recursos":["caso","conselho"], "👪 Judicial":["caso","judicial"], "💡 Petições Iniciais":["caso","judicial"],
  "🙏 Aposentadorias Futuras":["futuro",""], [LISTA_CONTRIB]:["futuro","sim"]};
function notaDaLista(k, l){   // o que a escolha faz no caso em formação; veto: o motivo de não poder
  if(!ehPreCaso(k)) return {};
  const d = PRE_PARA[l]; if(!d) return {veto:"depois de criar o caso"};
  if(!podeAtender()) return {veto:"cabe ao advogado"};
  if(d[0]==="futuro") return {nota:"encerra como Futura"};
  const pc = precasosDe(D.cliPorId.get(k.cliente_id)||{}).find(p=>p.id===((k.precaso||{}).id||k.id));
  return pc && pc.especie ? {nota:l==="👪 Judicial" ? "cria o caso, com número" : l==="💡 Petições Iniciais" ? "cria o caso, sem número" : "cria o caso"} : {veto:"defina a espécie antes"};
}
function escolherLista(k, l){
  const d = ehPreCaso(k) && PRE_PARA[l];
  return !d ? moverCaso(k.id, l) : d[0]==="futuro" ? futuraDoPc(k.cliente_id, k.id, d[1]) : moverPreCaso(k.cliente_id, k.id, "caso", {inicio:d[1]});
}
function menuLista(ev, casoId){
  ev.stopPropagation(); fecharMenuMover();
  const k=D.casoPorId.get(casoId); if(!k) return; const l0=listaNoSeletor(k), atual=l0==="—" ? LISTA_DA_FASE[k.fase] : l0, bt=ev.currentTarget;
  const m=document.createElement("div"); m.id="menu-mover"; m.setAttribute("role","menu"); m.setAttribute("aria-label","Mover o caso para");
  m.innerHTML=`<div class="mm-tit">Mover para</div>`+LISTAS_SELETOR.map(l=>{ const n = l===atual ? {} : notaDaLista(k, l), t = n.veto||n.nota;
    return `<div class="mm-it${l===atual?" atual":""}" role="menuitemradio" aria-checked="${l===atual}"${n.veto?` aria-disabled="true"`:""} tabindex="-1" data-l="${esc(l)}">${esc(l)}${l===atual?" ✓":""}${t?`<small class="mm-nota">${esc(t)}</small>`:""}</div>`; }).join("");
  document.body.appendChild(m);
  const r=bt && bt.getBoundingClientRect ? bt.getBoundingClientRect() : {left:ev.clientX, bottom:ev.clientY};
  m.style.left=Math.max(8, Math.min(r.left, innerWidth-(m.offsetWidth||240)-8))+"px";
  m.style.top=Math.max(8, Math.min(r.bottom+4, innerHeight-(m.offsetHeight||320)-8))+"px";
  const its=[...m.querySelectorAll(".mm-it")];
  its.forEach(it=>it.onclick=e=>{ e.stopPropagation(); if(it.getAttribute("aria-disabled")) return; fecharMenuMover(); if(it.dataset.l!==atual) escolherLista(k, it.dataset.l); });
  m.onkeydown=e=>{ const i=its.indexOf(e.target);
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){ e.preventDefault(); its[(i+(e.key==="ArrowDown"?1:-1)+its.length)%its.length].focus(); }
    else if(e.key==="Enter"||e.key===" "){ e.preventDefault(); e.target.click(); }
    else if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); fecharMenuMover(); bt && bt.focus && bt.focus(); } };
  (its.find(x=>x.classList.contains("atual"))||its[0]).focus();
  setTimeout(()=>document.addEventListener("click", fecharMenuMover, {once:true}));
}
// F982 · o número da lista segue a regra do To Do: caso aberto com tarefa no To Do, naquela lista. O que existe apenas no CRM
// (cliente em atendimento, pré-caso, caso sem tarefa no To Do, caso de outra lista) aparece no título do contador
const LISTA_DA_FASE = Object.fromEntries(LISTAS_MOVER.filter(([,f])=>f!=="outro").map(([l,f])=>[f,l]));
const casosNaListaDoTodo = lista => ativos().filter(k=>k.todo_task_id && listaDe(k)===lista);
function contagemDaLista(f){
  const ks = casosDaFase(f), at = f==="escritorio" ? clientesEmAtendimento().length : 0, lista = LISTA_DA_FASE[f];
  if(!lista || !emTransicaoTodo()) return {n: ks.length + at, tit: ""};   // F1560 · sem o To Do, a lista conta o que mostra
  const n = casosNaListaDoTodo(lista).length;
  const pre = ks.filter(ehPreCaso).length, sem = ks.filter(k=>!ehPreCaso(k) && !k.todo_task_id).length,
        outra = ks.filter(k=>k.todo_task_id && listaDe(k)!==lista).length;
  const so = [at && `${at} cliente(s) em atendimento`, pre && `${pre} pré-caso(s)`, sem && `${sem} caso(s) sem tarefa no To Do`,
    outra && `${outra} caso(s) desta fase em outra lista do To Do`].filter(Boolean);
  return {n, tit: `${n} no To Do${so.length ? `. A tela mostra também, apenas do CRM: ${so.join(", ")}` : ""}`};
}
function fecharMenuMover(){ const m=document.getElementById("menu-mover"); if(m) m.remove(); }
function menuMover(ev, cliId, linha){
  ev.preventDefault(); fecharMenuMover();
  const ks=(D.casosDoCliente.get(cliId)||[]).filter(k=>k.fase!=="encerrado");
  // E3.1f · a linha única do Meu Dia guarda as ações de apoio escondidas (.md-sec): o menu as oferece e clica a original
  const sec = linha ? [...linha.querySelectorAll(".md-sec > button:not(:disabled), .md-sec > .conf-bts > button")] : [];
  if(!ks.length && !sec.length) return;
  const m=document.createElement("div"); m.id="menu-mover";
  // o ☀️ saiu da linha (era mais um ícone competindo com o nome), mas o Meu
  // Dia continua: a ação mora aqui, no menu que o botão direito já abria
  const noDia = D.meudia.some(x=>x.colaborador_id===eu.id && ks.some(k=>k.id===x.caso_id));
  m.innerHTML = sec.map((b, i)=>`<div class="mm-it" data-msec="${i}">${esc((b.getAttribute("aria-label")||b.textContent.trim()||b.title||"").replace(/^\w/, c=>c.toUpperCase()))}${b.classList.contains("on")?" ✓":""}</div>`).join("")
    + (linha ? `<div class="mm-it" data-selecionar>${_sel.has(chaveSel(linha)) ? "☐ Tirar da seleção" : "☑ Selecionar"}</div>` : "")   // F443
    + (ks.length ? `<div class="mm-it destaque" data-dia="${ks[0].id}">${
      noDia?"☀️ Tirar do Meu Dia":"☀️ Adicionar ao Meu Dia"}</div>`
    : "") + ks.map(k=>
    // F1353 · Mover para… em submenu (Context Menu da BoardUI): o menu fica curto e a lista atual aparece ao lado
    `<div class="mm-it mm-sub" role="menuitem" aria-haspopup="menu" aria-expanded="false" tabindex="-1">${ks.length>1 ? `Mover ${esc(tituloCaso(k))}` : "Mover para…"}<span class="mm-dir" aria-hidden="true">›</span>
      <div class="mm-subm" role="menu">${LISTAS_MOVER.map(([l])=>{
      const l0 = listaDe(k), atual = (l0==="—" ? LISTA_DA_FASE[k.fase] : l0)===l, n = atual ? {} : notaDaLista(k, l), t = n.veto||n.nota;   // F1528 · a regra do selo
      return `<div class="mm-it ${atual?"atual":""}" role="menuitem"${n.veto?` aria-disabled="true"`:""} tabindex="-1" data-mv="${k.id}|${l}">${l}${atual?" ✓":""}${t?`<small class="mm-nota">${esc(t)}</small>`:""}</div>`;
    }).join("")}</div></div>`).join("");
  m.setAttribute("role","menu");
  m.querySelectorAll(":scope > .mm-it:not(.mm-sub)").forEach(it=>{ it.setAttribute("role","menuitem"); it.tabIndex = -1; });
  document.body.appendChild(m);
  // o submenu abre ao lado (à esquerda se faltar espaço) e sobe se passar do rodapé; no toque, abre no clique
  const abrirSub = it=>{ m.querySelectorAll(".mm-sub.on").forEach(o=>{ if(o!==it){ o.classList.remove("on"); o.setAttribute("aria-expanded","false"); } });
    it.classList.add("on"); it.setAttribute("aria-expanded","true");
    const sm = it.querySelector(".mm-subm"); sm.style.top = ""; it.classList.remove("mm-esq");
    const r = sm.getBoundingClientRect();
    if(r.right > innerWidth - 8) it.classList.add("mm-esq");
    if(r.bottom > innerHeight - 8) sm.style.top = Math.max(8 - it.getBoundingClientRect().top, innerHeight - 8 - r.bottom - 6) + "px";
    // F1528 · no celular o submenu aumenta o próprio menu, que volta para dentro da tela (a largura é medida a partir da margem)
    if(m.getBoundingClientRect().right > innerWidth - 8) m.style.left = "8px";
    const q = m.getBoundingClientRect();
    if(m.style.left==="8px") m.style.left = Math.max(8, innerWidth - 8 - q.width) + "px";
    if(q.bottom > innerHeight - 8) m.style.top = Math.max(8, innerHeight - 8 - q.height) + "px";
    return sm; };
  m.querySelectorAll(".mm-sub").forEach(it=>{
    it.onmouseenter = ()=>{ if(matchMedia("(hover:hover) and (min-width:521px)").matches) abrirSub(it); };   // no celular o submenu abre embaixo, só no toque
    it.onclick = e=>{ if(e.target.closest(".mm-subm")) return; e.stopPropagation(); abrirSub(it); };
  });
  // teclado: setas percorrem, → abre o submenu, ← volta, Enter escolhe, Esc fecha
  m.onkeydown = e=>{
    const sub = e.target.closest(".mm-subm"), nivel = sub || m;
    const its = [...nivel.querySelectorAll(":scope > .mm-it")], i = its.indexOf(e.target);
    if(e.key==="ArrowDown" || e.key==="ArrowUp"){ e.preventDefault(); its[(i + (e.key==="ArrowDown" ? 1 : -1) + its.length) % its.length].focus(); }
    else if(e.key==="ArrowRight" && e.target.classList.contains("mm-sub")){ e.preventDefault(); abrirSub(e.target).querySelector(".mm-it").focus(); }
    else if(e.key==="ArrowLeft" && sub){ e.preventDefault(); const pai = sub.closest(".mm-sub"); pai.classList.remove("on"); pai.setAttribute("aria-expanded","false"); pai.focus(); }
    else if(e.key==="Enter" || e.key===" "){ e.preventDefault(); e.target.click(); }
    else if(e.key==="Escape"){ e.preventDefault(); fecharMenuMover(); linha && linha.focus && linha.focus(); }
  };
  if(!ev.clientX && !ev.clientY) setTimeout(()=>{ const f = m.querySelector(".mm-it"); if(f) f.focus(); });
  const W=m.offsetWidth||240, H=m.offsetHeight||280;
  m.style.left=Math.min(ev.clientX, innerWidth-W-8)+"px";
  m.style.top =Math.min(ev.clientY, innerHeight-H-8)+"px";
  m.querySelectorAll("[data-mv]").forEach(it=>it.onclick=e=>{
    e.stopPropagation(); if(it.getAttribute("aria-disabled")) return; fecharMenuMover();
    const [kid,l]=it.dataset.mv.split("|"), k=D.casoPorId.get(kid); if(!it.classList.contains("atual")) escolherLista(k, l);
  });
  const bd = m.querySelector("[data-dia]");
  if(bd) bd.onclick=()=>{ fecharMenuMover(); alternarMeuDia(bd.dataset.dia); };
  m.querySelectorAll("[data-msec]").forEach(it=>it.onclick=e=>{ fecharMenuMover(); sec[+it.dataset.msec].click(); });
  const bs = m.querySelector("[data-selecionar]");
  if(bs) bs.onclick=()=>{ fecharMenuMover(); alternarSel(linha); };
  setTimeout(()=>document.addEventListener("click", fecharMenuMover, {once:true}));
}
// Meu Dia: liga e desliga. Saiu da linha da lista (era mais um ícone
// competindo com o nome) e vive no menu do botão direito, onde já mora o
// "Mover para…". A lista ☀️ Meu Dia continua a mesma.
async function alternarMeuDia(casoId){
  if(!casoId) return;
  const ja = D.meudia.find(m=>m.caso_id===casoId && m.colaborador_id===eu.id);
  try{
    if(ja){
      await api(`/rest/v1/meu_dia?id=eq.${ja.id}`,{method:"DELETE"});
      aviso("Retirado do seu Meu Dia");
    }else{
      await api(`/rest/v1/meu_dia`,{method:"POST",headers:{Prefer:"return=minimal"},
        body:JSON.stringify({colaborador_id:eu.id, caso_id:casoId, dia:hoje()})});
      // F1179 · Meu Dia = Concluir em hoje (Paulo, 10.12.2026): a ponte leva a data ao To Do, que mostra a tarefa no Meu Dia
      await api(`/rest/v1/casos?id=eq.${casoId}`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({prazo:hoje()})});
      const k=(D.casos||[]).find(x=>x.id===casoId); if(k) k.prazo=hoje();
      aviso("Adicionado ao seu Meu Dia ☀️");
    }
    D.meudia = await todas("meu_dia",`select=*&dia=eq.${hoje()}`);
    montarSidebar(); render();
  }catch(e){ aviso("Não foi possível mexer no Meu Dia"); }
}

// ── DE DIAS ANTERIORES (as "sugestões" do To Do) ──────────────────────────
// O Meu Dia do To Do esvazia à meia-noite, mas o que ficou por fazer volta
// como sugestão, para trazer ao dia com um clique. Como lá, vale o ÚLTIMO dia
// em que EU usei o Meu Dia (até sete atrás): caso ainda aberto e fora do de hoje.
let meuDiaAntes = {dia: null, linhas: []};
function carregarMeuDiaAntes(){
  if(meuDiaAntes.dia===hoje()) return;
  meuDiaAntes = {dia: hoje(), linhas: []};
  todas("meu_dia",`select=caso_id,dia&colaborador_id=eq.${eu.id}&caso_id=not.is.null&dia=lt.${hoje()}&dia=gte.${somaDias(hoje(),-7)}`)
    .then(r=>{ meuDiaAntes.linhas = r||[]; if(visao==="meudia" && !clienteAberto) render(); }).catch(()=>{});
}
function casosDeDiasAnteriores(col){
  if(col && col!==eu.id) return [];
  carregarMeuDiaAntes();
  const jaHoje = new Set(D.meudia.filter(m=>m.colaborador_id===eu.id).map(m=>m.caso_id));
  const ultimo = meuDiaAntes.linhas.reduce((u,m)=>m.dia>u?m.dia:u, "");
  const ids = new Set(meuDiaAntes.linhas.filter(m=>m.dia===ultimo).map(m=>m.caso_id).filter(id=>!jaHoje.has(id)));
  return ativos().filter(k=>ids.has(k.id));
}
function secaoDiasAnteriores(col){
  const ks = casosDeDiasAnteriores(col); if(!ks.length) return "";
  return `<section class="pl-grupo"><h3 class="secao dica-tit" title="Do último dia em que você usou o Meu Dia, ainda aberto.">De dias anteriores <span class="pl-n">${ks.length}</span></h3>`
    + `<p class="meio-sub" style="display:flex;align-items:center;gap:10px;padding:8px 16px;margin:0"><button class="btn-mini" onclick="trazerParaHoje()" title="Trazer todos para hoje"><span aria-hidden="true">Hoje</span><span class="sr-only">Trazer todos para hoje</span></button></p>`
    + grupoClientes(ks).map(([c,g])=>cartaoCliente(c,g)).join("") + `</section>`;
}
async function trazerParaHoje(){
  const ks = casosDeDiasAnteriores(null); if(!ks.length) return;
  try{
    // um a um: o índice único do dia devolve 409 para o que outra aba já trouxe, e esse se ignora
    const r = await Promise.allSettled(ks.map(k=>api(`/rest/v1/meu_dia`,{method:"POST",headers:{Prefer:"return=minimal"},
      body:JSON.stringify({colaborador_id:eu.id, caso_id:k.id, dia:hoje()})}).catch(e=>{ if(e.status!==409) throw e; })));
    D.meudia = await todas("meu_dia",`select=*&dia=eq.${hoje()}`);
    const ok = r.filter(x=>x.status==="fulfilled").length;
    if(ok<ks.length) aviso(ok ? `${ok} de ${ks.length} trazidos. Não foi possível trazer os outros` : "Não foi possível trazer para o Meu Dia");
    else aviso(`${ks.length} trazido${ks.length>1?"s":""} para o seu Meu Dia ☀️`);
  }catch(e){ aviso("Não foi possível trazer para o Meu Dia"); }
  montarSidebar(); render();
}

// grava antes de mudar a memória: falha não deixa a tela com o caso movido até o F5 (F1494 · também o Dar seguimento)
async function gravarMover(k, lista){
  lista = listaReal(lista);
  const fase=(LISTAS_MOVER.find(([l])=>l===lista)||[])[1];
  const limpaEtapa = fase && fase!==k.fase && k.etapa && !etapasAceitas(fase).includes(k.etapa);
  // F1494 · no 🗓 Tarefas com Prazo o caso guarda a lista de onde veio, como no prazo fatal (marcarTarefaComPrazo): a volta sabe o caminho
  const ronda = lista==="🗓 Tarefas com Prazo" && listaDe(k)!==lista ? {ronda:{...(k.ronda||{}), prazo_de:listaDe(k)}} : {};
  const campos = {mover_para:lista, ...(fase?{fase}:{}), ...(limpaEtapa?{etapa:null}:{}), ...ronda};
  await patchCaso(k.id, campos);
  Object.assign(k, campos);
}
async function moverCaso(casoId, lista){
  const k=D.casoPorId.get(casoId); if(!k || listaDe(k)===listaReal(lista)) return fecharMenuMover();
  const antes={mover_para:k.mover_para||null, fase:k.fase, etapa:k.etapa||null, ronda:k.ronda||{}}, de=listaDe(k), origem=k.origem_lista||null;
  try{ await gravarMover(k, lista); }
  catch(_){ fecharMenuMover(); return aviso("Não foi possível mover"); }
  fecharMenuMover();
  if(lista===LISTA_CONTRIB && !temPlano(k) && typeof verQualidade==="function") verQualidade(k.cliente_id);
  const pinta=()=>{ repintaExt(k); if(document.getElementById("pcli")) pcliMontar(); };
  pinta();
  // F1525 · Desfazer. Se a tarefa já mudou de lista no To Do nesse intervalo, a volta pede a lista antiga em vez de apenas retirar o pedido
  avisoDesfazer(`Movido para ${lista}`, async ()=>{
    try{ const [b] = await api(`/rest/v1/casos?select=origem_lista,todo_task_id&id=eq.${k.id}`) || [], foi = b && (b.origem_lista||null)!==origem;
      const v = foi && de!=="—" ? {...antes, mover_para:de} : antes;
      await patchCaso(k.id, v); Object.assign(k, foi ? b : {}, v); }
    catch(e){ return aviso("Não desfiz: tente de novo"); }
    pinta(); });
}

// ══════════════════════════════════════════════════════════════════════════
// F117 · A ETAPA ANDA SOZINHA (pedido do Paulo, 18.09). Protocolar o recurso
// sempre foi seguido de arrastar o caso de 🌻 INSS para 🖥 Conselho de
// Recursos na mão. O gesto que registra a providência agora move o caso.
// Três travas, porque mover caso alheio é pior do que não mover. Só anda para
// FRENTE na trilha, nunca mexe em caso encerrado ou em pagamento, e a faixa
// fica oito segundos com o DESFAZER, que é a regra da volta da F35.
// ══════════════════════════════════════════════════════════════════════════
const ORDEM_ETAPA = ["escritorio","inss","conselho","judicial","pagamento"];
// ══════════════════════════════════════════════════════════════════════════
// F119 · A ETAPA, o passo DENTRO da fase (pedido do Paulo, 18.09). A fase diz
// em que trilho o caso corre, 🌻 INSS ou 👪 Judicial. A etapa diz onde ele
// está nesse trilho, aguardando perícia, em exigência, aguardando sentença.
// É o estado que o escritório DECLARA, e não o que o sistema deduz do último
// comentário — é por isso que ele serve para falar com o cliente.
// ══════════════════════════════════════════════════════════════════════════
// espelho no conector do Claude: ETAPAS em crm/fase2/mcp/index.ts (acrescentou aqui, acrescente lá)
const ETAPAS_POR_FASE = {
  escritorio: ["em atendimento","reunindo documentos","análise de direito","aguardando o cliente"],
  inss:       ["requerimento protocolado","aguardando perícia","perícia realizada","em exigência",
               "aguardando análise","decidido"],
  conselho:   ["recurso protocolado","aguardando distribuição","em diligência","em pauta","julgado"],
  judicial:   ["ação distribuída","aguardando citação","contestação apresentada","perícia designada",
               "perícia realizada","aguardando sentença","sentença publicada","em recurso"],
  peticao_inicial: ["a redigir","redigida","a protocolar"],
  pagamento:  ["aguardando implantação","benefício implantado","aguardando RPV","RPV expedida","recebido"],
  aposentadoria_futura: ["monitorando","documentação em dia","pronto para protocolar"],
};
// F236 · a etapa é a da fase verdadeira: no 🗓 Tarefas com Prazo (fase "outro") o caso continua sendo o que é
const etapasDaFase = k => (k && !ehPrev(k)) ? [] : ETAPAS_POR_FASE[k && faseEfetiva(k)] || [];   // F615 · sem etapas fora da previdenciária
function escolherEtapa(casoId){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const lista = etapasDaFase(k);
  if(!lista.length) return aviso("Esta lista não tem etapas");
  caixa(`<h3 style="margin:0 0 4px">Etapa do caso <small class="meio-sub">· ${esc(tituloCaso(k))}</small></h3>
    <p class="meio-sub" style="margin:0 0 10px">Onde o caso está dentro de ${esc(TRAMITA[k.fase]||k.fase)}. É esta palavra que responde ao cliente quando ele pergunta como está o processo.</p>
    <div class="esp-lista">${lista.map(e=>`<button class="esp-it ${k.etapa===e?"on":""}" onclick="gravarEtapa('${casoId}',${JSON.stringify(e).replace(/"/g,"&quot;")})">${esc(e)}</button>`).join("")}</div>
    <div class="form-linha" style="margin-top:10px;align-items:center">
      <input id="et-livre" placeholder="outra etapa, à mão" style="flex:1;min-width:200px" value="${esc(lista.includes(k.etapa)?"":(k.etapa||""))}"
        onkeydown="if(event.key==='Enter')gravarEtapa('${casoId}',this.value)">
      <button class="btn-mini" onclick="gravarEtapa('${casoId}',document.getElementById('et-livre').value)">usar</button>
      <button class="btn-rap" onclick="gravarEtapa('${casoId}','')" title="tirar a etapa"><span aria-hidden="true">Limpar</span><span class="sr-only">tirar a etapa</span></button>
    </div>`);
}
async function gravarEtapa(casoId, etapa){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const nova = (etapa||"").trim() || null;
  if(nova === (k.etapa||null)) return fecharCaixa();
  k.etapa = nova;
  const trG = trilhaSegueEtapa(k, nova);   // F183
  try{ await patchCaso(casoId, {etapa:nova, ...(trG?{trilha:trG}:{})}); if(trG) k.trilha = trG; }
  catch(e){ return aviso("Não gravou. Tente de novo; se repetir, avise o administrador."); }
  fecharCaixa(); aviso(nova?`Etapa: ${nova} ✔`:"Etapa retirada", false);
  montarSidebar(); render(); if(clienteAberto) repintarFicha();
}
// a etapa que a própria providência declara, sem mover o caso de lista
async function marcarEtapa(casoId, etapa){
  const k = D.casoPorId.get(casoId); if(!k || !etapa || k.etapa===etapa) return false;
  const etapaAntes = k.etapa;
  k.etapa = etapa;
  const trM = trilhaSegueEtapa(k, etapa);   // F183
  // etapa e trilha na mesma gravação (como o gravarEtapa): ou as duas, ou nenhuma
  try{ await patchCaso(casoId, {etapa, ...(trM?{trilha:trM}:{})}); if(trM) k.trilha = trM; }
  catch(e){ k.etapa = etapaAntes; aviso("Não foi possível gravar a etapa do caso: "+msgErro(e)); return false; }
  return true;
}
async function andarEtapa(casoId, lista, motivo, etapa){
  const k = D.casoPorId.get(casoId); if(!k) return false;
  const fase = (LISTAS_MOVER.find(([l])=>l===lista)||[])[1];
  if(!fase || k.fase===fase) return etapa ? await marcarEtapa(casoId, etapa) : false;
  if(k.fase==="encerrado" || k.fase==="pagamento") return false;
  const de = ORDEM_ETAPA.indexOf(k.fase), para = ORDEM_ETAPA.indexOf(fase);
  if(de>=0 && para>=0 && para<de) return false;          // nunca volta sozinho
  const antes = {fase:k.fase, mover_para:k.mover_para||null, etapa:k.etapa||null};
  // F119 · etapa da fase antiga não faz sentido na nova
  const nova = etapa || null;
  k.fase = fase; k.mover_para = lista; k.etapa = nova;
  const trA = trilhaSegueEtapa(k, nova);   // F183 · na mesma gravação: ou tudo, ou nada
  try{ await patchCaso(casoId, {fase, mover_para:lista, etapa:nova, ...(trA?{trilha:trA}:{})}); if(trA) k.trilha = trA; }
  catch(e){ Object.assign(k, antes); return false; }
  montarSidebar(); render(); if(clienteAberto) repintarFicha();
  avisoDesfazer(`Caso movido para ${lista}${k.etapa?`, ${k.etapa}`:""} · ${motivo}`, async ()=>{
    Object.assign(k, antes);
    await patchCaso(casoId, antes);
    montarSidebar(); render(); if(clienteAberto) repintarFicha();
    aviso("O caso voltou para onde estava", false);
  });
  return true;
}

// ══════════════════════════════════════════════════════════════════════════
// F236 · A ETAPA PELOS FATOS OFICIAIS (teste dos clientes ativos, 17.10.2026).
// No banco, só 11 dos 628 casos abertos tinham etapa, e nenhuma acompanhava as
// coletas: "aguardando perícia" ficava depois do indeferimento e ia ao portal
// do cliente. Os fatos oficiais (situação, exigência e agendamento do PAT,
// movimentos do PJe/e-SAJ/eproc e do DataJud, eventos do e-Recursos) dizem em
// que etapa o caso parece estar, e a placa PROPÕE: "Sugestão: <etapa> (pelo
// <fato> de dd/mm) — Aceitar". A etapa continua sendo o que o escritório
// DECLARA (F119): nada grava sozinho; o clique grava pelo gravarEtapa ou pelo
// andarEtapa, com um andamento curto e o desfazer. A etapa que um fato mais
// novo contradiz aparece como "etapa desatualizada", e o portal não a publica
// (marca em casos.trilha.velha, gravada na coleta e ao abrir a ficha).
// ══════════════════════════════════════════════════════════════════════════
// a fase da etapa: no prazo fatal (fase "outro") vale a lista de onde o caso veio
function faseDaEtapa(k){
  if(!k) return null;
  const f = faseEfetiva(k);   // F236 · a mesma fase verdadeira dos prazos (lista de origem, depois os números do caso)
  return f && f!=="outro" ? f : null;
}
// no Judicial valem também as etapas da execução, que corre nos autos (a trilha já as tem)
const etapasAceitas = f => [...(ETAPAS_POR_FASE[f]||[]), ...(f==="judicial" ? ETAPAS_POR_FASE.pagamento : [])];
// a ordem das etapas; o mesmo grau = podem vir em qualquer ordem (a exigência antes ou depois da perícia)
const GRAU_ETAPA = {
  escritorio:{"em atendimento":0, "reunindo documentos":1, "análise de direito":1, "aguardando o cliente":1},
  inss:{"requerimento protocolado":0, "aguardando perícia":1, "perícia realizada":1, "em exigência":1, "aguardando análise":1, "decidido":2},
  conselho:{"recurso protocolado":0, "aguardando distribuição":1, "em diligência":2, "em pauta":2, "julgado":3},
  judicial:{"ação distribuída":0, "aguardando citação":1, "contestação apresentada":1, "perícia designada":1, "perícia realizada":2,
    "aguardando sentença":3, "sentença publicada":4, "em recurso":5, "aguardando implantação":6, "benefício implantado":7,
    "aguardando RPV":7, "RPV expedida":8, "recebido":9},
  peticao_inicial:{"a redigir":0, "redigida":1, "a protocolar":2},
  pagamento:{"aguardando implantação":0, "benefício implantado":1, "aguardando RPV":1, "RPV expedida":2, "recebido":3},
  aposentadoria_futura:{"monitorando":0, "documentação em dia":1, "pronto para protocolar":2}};
const grauEtapa = (f, e) => { const g = (GRAU_ETAPA[f]||{})[e]; return g==null ? -1 : g; };
const andsDoCaso = k => (D._andsFicha||[]).filter(a=>a && a.caso_id===k.id);
const dCurta = d => !d ? "" : d.slice(0,4)===hoje().slice(0,4) ? fmtBarra(d).slice(0,5) : fmtBarra(d);
const curto = t => t.length>48 ? t.slice(0,46).trim()+"…" : t;
// "pelo <fato> de dd/mm" (o fato da agenda já traz a data no texto)
const porDaProposta = p => p.comData ? p.por : `${p.por} de ${dCurta(p.data)}`;
// o movimento judicial que diz a etapa, do mais adiantado para o mais cedo (nao: o que anula a leitura)
const REGRAS_ETAPA_JUD = [
  {rx:/requisicao de pagamento de (pequeno valor|precatorio) (preparada|enviada|expedida|transmitida)|requisitorios? juntad/, etapa:"RPV expedida", passos:["RPV ou precatório expedido"], mover:"pagamento"},   // F1503
  {rx:/requisicao de pequeno valor|expedicao de (requisi|rpv|precat)|expedid[oa]s? (a |o )?(requisi|rpv|precat)|rpv expedid|precatorio expedid|requisitorio/,
   nao:/pagamento|pago|cancelad|levantad|deposit/, etapa:"RPV expedida", passos:["RPV ou precatório expedido"], mover:"pagamento"},
  {rx:/deposito\(?s?\)? realizado|levante-se|deposito (judicial )?(de|da|do) (rpv|requisi|precat)|comprovante de (deposito|pagamento|levantamento)|pagamento (de|da|do) (rpv|requisi|precat)|rpv paga|requisicao de (pagamento de )?pequeno valor paga|alvara|levantamento/, nao:/suspens|pedido de expedicao|intimacao perit|honorarios (do |de )?perit/,
   etapa:"recebido", passos:["RPV paga","Levantamento"], mover:"pagamento"},
  {rx:/homolog\w* (de |dos |os |o )?calculo|calculos? homologad/, etapa:"aguardando RPV", passos:["Cálculos homologados"]},
  {rx:/juntada de calculo|calculos? (da contadoria|do inss|de liquida)|(a|para a) contadoria|cumprimento de sentenca/, nao:/prazo|intima/, etapa:"aguardando RPV",
   passos:["Cálculos (contadoria ou INSS)"]},
  {rx:/beneficio implantado|implantacao (do beneficio )?(cumprida|comprovada|realizada|efetivada)|comprovante de implantacao/, etapa:"benefício implantado",
   passos:["Implantação do benefício"]},
  {rx:/transitad[oa] em julgado|transito em julgado/, etapa:"aguardando implantação", passos:["Trânsito em julgado"]},
  {rx:/conhecido o recurso|negado provimento|negar provimento|dado provimento|dar provimento|provido em parte|nao-provido|nao provido|acordao/, nao:/embargos|prazo|intima|respectivos termos/,
   etapa:"em recurso", passos:["Acórdão da Turma Recursal","Acórdão do TRF3","Acórdão do TJSP"]},
  {rx:/recurso inominado|apelacao|razoes recursais|interposicao de recurso|em grau de recurso|remessa (ao|para o) (tribunal|trf)|turma recursal|recebidos os autos/,
   nao:/prazo|intima|classe (retificad|evoluid|alterad)|recebidos os autos (d[oa]|pel[oa]|com) /, etapa:"em recurso", passos:["Recurso inominado","Apelação","Apelação ou remessa necessária"]},
  {rx:/contrarrazoes/, nao:/prazo|intima/, etapa:"em recurso", passos:["Contrarrazões"]},
  {rx:/julgad[oa]s? (parcialmente )?(procedente|improcedente)|(im)?procedente o pedido|julgo (parcialmente )?(im)?procedente|extinto o processo|extincao do processo|homologad[oa] (o |a )?(acordo|transacao|desistencia)|homologo o acordo|^(concedid|denegad)\S* .*seguranca|^seguranca (concedid|denegad)|sentenca (proferida|publicada|registrada)|^sentenca$|com resolucao do merito|^(im)?procedencia/,
   nao:/conclus|prazo|intima|embargos|ciencia/, etapa:"sentença publicada", passos:["Sentença"], g1:true},
  {rx:/conclusos? para (a )?sentenca|conclusos? para julgamento/, etapa:"aguardando sentença", passos:["Conclusos para sentença"], g2:"em recurso"},
  {rx:/laudo/, nao:/prazo|intima|esclarec|complement/, etapa:"perícia realizada", passos:["Laudo juntado"]},
  {rx:/pericia realizada|realizada (a )?pericia/, etapa:"perícia realizada", passos:["Perícia realizada"]},
  {rx:/intimacao perito|honorarios de perito|indicacao de assistente tecnico/, nao:/\bmle\b|levantamento/, etapa:"perícia designada", passos:["Nomeação do perito e quesitos"]},
  {rx:/designad[oa] (a )?pericia|pericia (medica |social |tecnica )?designada|designacao de pericia|nomead[oa] (o |a )?perit|nomeacao (do |de )?perit/,
   etapa:"perícia designada", passos:["Perícia médica designada","Perícia designada","Perícia técnica ou audiência","Nomeação do perito e quesitos"]},
  {rx:/replica/, nao:/prazo|intima/, etapa:"contestação apresentada", passos:["Réplica"]},
  {rx:/contestacao/, nao:/prazo|intima|decorrid|decurso|revelia/, etapa:"contestação apresentada", passos:["Citação e contestação"]},
  {rx:/citacao|cite-se/, nao:/decorrid|decurso/, etapa:"aguardando citação", passos:["Citação expedida"]},
  {rx:/distribuid[oa]|distribuicao/, nao:/redistribu|conclus/, etapa:"ação distribuída", passos:["Ação distribuída","Impetração"], g1:true, g2:"em recurso"},
];
function etapaDoMovimento(mov, g2){
  let melhor = null;
  for(const parte of String(mov||"").split(/\s+·\s+/)){
    const s = dsa(parte).trim(); if(!s || /^📎/.test(parte.trim())) continue;
    const i = REGRAS_ETAPA_JUD.findIndex(r => r.rx.test(s) && !(r.nao && r.nao.test(s)));
    if(i>=0 && (!melhor || i<melhor.i)) melhor = {i, r:REGRAS_ETAPA_JUD[i], parte:parte.trim()};
  }
  if(!melhor) return null;
  const r = melhor.r;
  if(g2 && r.g1 && !r.g2) return null;   // "julgado procedente" no 2º grau não é a sentença
  return g2 && r.g2 ? {etapa:r.g2, passos:[], mover:null, parte:melhor.parte} : {etapa:r.etapa, passos:r.passos, mover:r.mover||null, parte:melhor.parte};
}
// F236 · a anotação que diz que a exigência foi cumprida (o "✔ cumprida" grava "Exigência cumprida e protocolada em dd/mm/aaaa
// no INSS.") e a data da entrega: a escrita na nota ("protocolada em 15/10") ou o dia da anotação. A pergunta não é fato
const RX_EXIG_CUMPRIDA = /\bexig[êe]ncia\s+(?:foi\s+|já\s+)?(?:cumprida|respondida|atendida)\b|\bcumprimento\s+d[ae]\s+exig[êe]ncia\s+(?:protocolad|enviad|feit|realizad|registrad)|\bcumpri(?:mos|u)\s+a\s+exig[êe]ncia/i;
function entregaDaExigencia(a){
  const t = String((a && a.texto)||""), m0 = t.match(RX_EXIG_CUMPRIDA); if(!m0) return null;
  if(/^[^.!\n]*\?/.test(t.slice(m0.index))) return null;
  const dia = dataSP(a.criado_em); if(!dia) return null;
  const m = t.match(/(?:protocolad[ao]|entregue|cumprida|enviad[ao]|juntad[ao]|anexad[ao]|respondida)\s+(?:no INSS\s+)?em\s+(\d{2})[\/.](\d{2})(?:[\/.](\d{2,4}))?/i);
  if(m){ const ano = !m[3] ? dia.slice(0,4) : m[3].length===2 ? "20"+m[3] : m[3], iso = `${ano}-${m[2]}-${m[1]}`;
    if(/^\d{4}-\d{2}-\d{2}$/.test(iso) && iso<=dia) return iso; }
  return dia;
}
// os fatos do caso: {fase da trilha, etapa (ou null: só marca a trilha), passos da trilha, data, quando (ordem), por}
// F1466 · a data do ajuizamento conferida: o cadastro recebia a distribuição do recurso (2º grau) no lugar da ação. Vale a data mais antiga,
// entre o cadastro e o DataJud, que caia no ano do número do processo; sem nenhuma, falta a data. al = o que a tela avisa [curto, por extenso]
// F1498 · de quem é a perícia da agenda: "judicial", "inss" ou "" quando nada no caso diz. Estar depois do ajuizamento não prova que é do
// juízo: a prorrogação e o pedido novo correm no INSS ao lado da ação (Paulo, 26.12). A prova vem nesta ordem: o PAT, o texto da agenda,
// a nota que a marcou, o movimento do tribunal e as notas vizinhas
const RX_PER_JUD = /judicia[li]|\bjef\b|juizado|\bjuizo\b|\bvara\b|\bimesc\b|\bforum\b|tribunal|\bperit[oa]\b|\bjuiza?\b|quesito|nomei[oa]/, RX_PER_INSS = /\binss\b|\bsabi\b|prorroga|\b135\b|administrativ|\baps\b|agencia/,
  RX_VIZ_JUD = /quesitos|manifest\S* (sobre|quanto|acerca|d?ao?) .{0,12}laudo/, RX_VIZ_INSS = /prorroga|\b135\b|\bna agencia\b|beneficio (indeferid|negad)|solicit\S* (o |novo |um novo )?(beneficio|auxilio)|(beneficio|auxilio) solicitado|nao (foi )?(reconhec|constatad)/;
function origemDaPericia(k, e, ands, ajz){
  const dia = dataSP(e.data_hora), s = dsa(e.obs||"").trim(), br = fmtBarra(dia), doTrib = a => /^(pje|esaj|eproc)$/.test(a.origem||"");
  const qual = (t, J, I) => { const j = (J||RX_PER_JUD).test(t), i = (I||RX_PER_INSS).test(t); return j===i ? "" : j ? "judicial" : "inss"; };
  if(ands.some(a=>a.origem==="pat" && String(a.origem_id||"").startsWith("evento:") && String(a.origem_id).endsWith(":"+dia)) || telasPat(k).some(b=>(b.agendamentos||[]).some(g=>String(g.data||"").includes(br)))) return "inss";
  const aqui = qual(dsa(`${e.local||""} ${e.obs||""}`)); if(aqui) return aqui;
  if(!soDig(k.processo) || (ajz && dia<ajz)) return "inss";
  // F1503 · o aviso do juízo traz o nome do perito depois da hora: "Data da perícia: 09/12/2024 às 12h20min - Nome - Ortopedista"
  if(ands.some(a=>/^(todo|app)$/.test(a.origem||"") && new RegExp(`${br} as [\\dh:min]+ ?- [a-z ]{8,60} ?- [a-z]`).test(dsa(a.texto||"")))) return "judicial";
  // F1503 · antes de os autos chegarem ao juízo não há perito nomeado: a perícia desse intervalo é do INSS
  const vara = ands.filter(a=>doTrib(a) && /1º|^e-SAJ/.test(String(a.texto||"").slice(0,20)) && /recebidos os autos|conclus|despacho|perit|peric|citac/.test(dsa(a.texto||""))).map(a=>dataDoMovimento(a).slice(0,10)).filter(Boolean).sort()[0];
  if(vara && dia<vara && ands.some(a=>doTrib(a) && (dataDoMovimento(a).slice(0,10)||"9999")<=dia)) return "inss";   // a coleta que começa depois da perícia não prova nada
  const notas = ands.filter(a=>/^(todo|app)$/.test(a.origem||"") && !/^(etapa|🧭)/i.test(a.texto||"")).map(a=>({t:dsa(a.texto||""), n:diasEntreIso(dia, dataSP(a.criado_em)||dia)}));
  if(s.length>12) for(const {t} of notas){ const i = t.indexOf(s), q = i<0 ? "" : qual(t.slice(i, i+s.length+260)); if(q) return q; }
  for(const a of ands){ if(!doTrib(a)) continue; const t = dsa(a.texto||""), d = dataDoMovimento(a).slice(0,10), n = d ? diasEntreIso(dia, d) : 999;
    if(/peric|perit/.test(t) && t.includes(br) || n>=-150 && n<=0 && /pericia (agendada|designada|marcada)|nomeado perito/.test(t) || n>=0 && n<=75 && /pericia realizada|laudo (da pericia|medico|social)/.test(t)) return "judicial"; }
  return qual(notas.filter(x=>x.n>=-60 && x.n<=45).map(x=>x.t).join("\n"), RX_VIZ_JUD, RX_VIZ_INSS);
}
// F1503 · o ajuizamento é o da distribuição na 1ª instância. A remessa ao tribunal e a distribuição do recurso, que o cadastro às vezes traz, não são;
// o número do recurso (final 9999) dá lugar ao do processo de origem, e o número sem movimento algum, ao que tem andamento no caso
const RX_CRIMINAL = /antit[óo]xicos|sentido estrito|a[çc][ãa]o penal|auto de pris[ãa]o|inqu[ée]rito policial|execu[çc][ãa]o d[ae] pena|protetiva/i;
function ajuizamentoDe(k){
  const cad = k.fase==="inss" && k.der>String(k.ajuizado_em||"") && !numPrincipal(k) && !processosDoCaso(k).length ? "" /* F1503 · a ação anterior à DER, sem processo no caso, é de outro pedido */ : String(k.ajuizado_em||"").slice(0,10), ands = andsDoCaso(k).filter(a=>!a.excluir), mv = ands.map(a=>{ const m = a.origem==="pje" && RX_MOV_TRIB.exec(a.texto||""); return m && {s:dsa(m[2]), g2:/2º|turma|tribunal|recurs/i.test(m[1]||""), d:dataDoMovimento(a).slice(0,10), n:soDig((/\d{7}-?\d\d\.?\d{4}[\d.]*\s*$/.exec(m[2])||[""])[0])}; }).filter(Boolean);
  const ps = processosDoCaso(k).filter(p=>p.nosso && p.papel!=="cumprimento").map(p=>soDig(p.numero)).filter(n=>n.length===20), tem = n => mv.some(x=>x.n===n) || !!((datajudDe(k, n)||{}).ajuizado_em || (((datajudDe(k, n)||{}).instancias)||[]).length);
  let num = numPrincipal(k); if(num && RX_CRIMINAL.test((datajudDe(k, num)||{}).classe||"") && k.especie) return {d:"", al:["processo criminal", "o processo do cadastro é criminal: falta o número da ação do benefício"]};
  if(num.length===20 && !tem(num)) num = ps.find(tem) || num;
  if(/9999$/.test(num)) num = ps.filter(n=>!/9999$/.test(n)).sort((a,b)=>a.slice(9,13)<b.slice(9,13)?-1:1)[0] || (mv.find(x=>x.s.includes(num) && x.n && x.n!==num)||{}).n || num;
  const rec = /9999$/.test(num), ano = num.length===20 && !rec ? num.slice(9,13) : "", dj = (num && datajudDe(k, num)) || {}, d1 = mv.filter(x=>x.n===num && !x.g2 && /^distribuid[oa] /.test(x.s)).map(x=>x.d);
  const sobe = new Set(mv.filter(x=>x.g2 ? !/0000$/.test(num) && /^distribuid[oa] /.test(x.s) : /^remetidos os autos .*(tribunal|turma|recurs)|^remessa ao trf/.test(x.s)).map(x=>x.d));
  const of = [dj.ajuizado_em, ...(dj.instancias||[]).map(i=>i.ajuizado_em)].map(d=>String(d||"").slice(0,10)).filter(Boolean).concat(d1);
  const d = [cad, ...of].filter(x=>x && (!ano || x.slice(0,4)===ano) && (d1.includes(x) || !sobe.has(x) && !(rec && of.includes(x)))).sort()[0] || "";
  if(d && num.slice(13,16)==="826" && /^cumprimento/i.test(dj.classe||"")) return {d, cu:true, al:["cumprimento de sentença", "o processo do cadastro é o do cumprimento: falta o número da ação"]};
  if(d) return {d, al: d===cad || !cad ? null : [`cadastro: ${fmtBarra(cad)}`, `o cadastro diz ${fmtBarra(cad)}, conferir`]};
  // sem a distribuição, a data da petição inicial citada na anotação, no ano do processo
  const ini = ano && ands.filter(a=>/^(todo|app)$/.test(a.origem||"")).flatMap(a=>[...dsa(a.texto||"").matchAll(/\binicial (?:d[oae] (?:ms|acao|mandado de seguranca) )?de (\d\d)\/(\d\d)\/(\d{4})/g)].map(m=>`${m[3]}-${m[2]}-${m[1]}`)).filter(x=>x.slice(0,4)===ano).sort()[0];
  return ini ? {d:ini, al:["data da petição inicial", "é a data da petição inicial citada na anotação; falta a da distribuição"]}
    : {d:"", al: cad || num ? [`processo de ${ano||"ano ignorado"}`, `falta a data do ajuizamento${ano ? ` (processo de ${ano})` : ""}`] : null};
}
// F1499 · o INSS junta o dossiê (CNIS, histórico de créditos) no PJe com o tipo "Laudo Pericial": não é o laudo do perito
const soDossieInss = t => { const n = [...String(t).matchAll(/📎 laudo pericial \(([^)]*)/gi)].map(m=>m[1]); return !!n.length && n.every(x=>/cnis|dossi[êe]|benef[íi]cios|hist[óo]rico de cr[ée]ditos|dados cadastrais|quadro resumo/i.test(x)); };
// F1503 · os agendamentos escritos no PAT; o pedido de nova data feito até o dia marcado substitui o anterior (velho)
function agendaDoPat(ands){
  const br = (d,m,a) => `${a}-${m}-${d}`, l = ands.filter(a=>a.origem==="pat").map(a=>/^\S+ · Agendamento de (per[íi]cia|avalia[çc][ãa]o social) realizado com sucesso[\s\S]*?solicita[çc][ãa]o: (\d\d)\/(\d\d)\/(\d{4})[\s\S]*?agendada: (\d\d)\/(\d\d)\/(\d{4})/.exec(a.texto||""))
    .filter(Boolean).map(m=>({soc:/social/.test(m[1]), sol:br(m[2],m[3],m[4]), d:br(m[5],m[6],m[7])}));
  // a convocação do INSS: "COMPARECER NO DIA …, PARA REALIZAÇÃO DA PERÍCIA MÉDICA"
  for(const a of ands) if(a.origem==="pat") for(const m of dsa(a.texto||"").matchAll(/comparecer no dia (\d\d)\/(\d\d)\/(\d{4})(?:(?!comparecer no dia)[\s\S]){0,240}?para (?:a )?realizacao d[ae] (pericia|avaliacao social)/g)){
    const x = {soc:/social/.test(m[4]), sol:dataSP(a.criado_em), d:br(m[1],m[2],m[3])}; if(!l.some(y=>y.soc===x.soc && y.d===x.d)) l.push(x); }
  const disp = ands.filter(a=>a.origem==="pat" && /nao e necessario o comparecimento para (a )?realizacao d[ae] avaliacao social/.test(dsa(a.texto||""))).map(a=>dataSP(a.criado_em));   // o INSS dispensou a avaliação social
  return l.map((x,i)=>({...x, velho:x.soc && disp.some(d=>d>=x.sol && d<=x.d) || l.some((y,j)=>y!==x && y.soc===x.soc && y.d!==x.d && (y.sol>x.sol || y.sol===x.sol && j>i) && y.sol<=x.d)}));
}
// F1503 · o despacho de volta do tribunal diz o dia do trânsito: "o acórdão … transitou em julgado em 22/10/2026"
const transitoEscrito = (t, d, ajz) => { const m = /(?:acordao|sentenca|decisao|decisum)[^.;]{0,90}transit(?:ou|ad[oa]) em julgado (?:em|no dia|aos) (\d\d)[\/.](\d\d)[\/.](\d{4})/.exec(dsa(t||"")), x = m ? `${m[3]}-${m[2]}-${m[1]}` : ""; return x && x<=d && (!ajz || x>ajz) && diasEntreIso(x, d)<=180 ? x : ""; };
// F1503 · a agenda nasce do texto das notas: o trecho antes da data diz se ela é da perícia ou de outro compromisso (ligar, trocar a conclusão, nome de arquivo)
const obsDePericia = o => { const m = /^(\D{0,90}?)\d\d?[\/.]\d/.exec(dsa(o||"").trim()), s = m ? m[1] : ""; return !m || !(/verific|\bver\b|lembr|resultado|a partir|trocar|conclus|ligar|ligacao|pedida|prazo|solicit|\bexame|relatorio|laudo d|cessac|agendar\b|passar pel|neurolog|efetuad|reconhec|juntad|carencia|pronto|estava (agend|marcad)|inicialmente|confirma a|ouvidoria|estudo|parecer/.test(s)
  || /\.\s*(em|no dia)\s+$|\bpor (?!volta)[a-z ]+ em\s+$/.test(s) || /^.+ - .*[a-z].* - $/.test(s)); };
const ehRecursoPat = b => /^(TREC|RECESP)$/.test(b.siglaServico||"") || /recurso/i.test(b.nomeServico||"");
function fatosDaEtapa(k, ands){
  const fs = [], hj = hoje();
  const qSP = ts => `${dataSP(ts)}T${horaSP(ts)||"12:00"}`;
  const add = (fase, etapa, passos, data, quando, por, extra) => {
    if(data) fs.push({fase, etapa, passos:passos||[], data, quando:quando||`${data}T12:00`, por:por||"", ...(extra||{})}); };
  const meus = (ands||[]).filter(a => a && a.caso_id===k.id && !a.excluir && !corAlheio(k, a));   // F1231 · sem o de outro advogado
  // ── INSS: o requerimento, a situação e a decisão no PAT
  if(k.der && ((k.protocolos||[]).length || k.nb)) add("inss","requerimento protocolado",["Requerimento protocolado"],k.der,`${k.der}T00:00`,"pelo requerimento protocolado");
  const comAnalise = TRILHAS[ritoDe(k,"inss")].e.some(x => lerEtapaTrilha(x).n==="Em análise");
  for(const a of meus){
    if(a.origem!=="pat") continue;
    const oid = String(a.origem_id||""), t = String(a.texto||"");
    let sit = oid.startsWith("situacao:") ? oid.split(":").slice(2).join(":")
      : oid.startsWith("importado:") ? (t.match(/situa[çc][ãa]o:\s*([^.—]+?)\s*\./i)||[])[1] : null;
    if(sit){
      sit = sit.trim(); const s = dsa(sit), q = qSP(a.criado_em), por = `pela situação do PAT “${sit}”`;
      // F1466 · o andamento nasce no dia da coleta: a data do ato é a da tela do PAT (a última atualização da concluída, a última mensagem do
      // INSS na exigência). Sem ela, col marca que a data é a da coleta
      const b = Object.values(k.pat||{}).find(x=>x && soDig(x.protocolo)===soDig(oid.split(":")[1])), col = q.slice(0,10);
      if(b && ehRecursoPat(b)) continue;   // F1503 · o protocolo do recurso não é o requerimento do benefício
      const of = !b ? "" : /conclu|deferid/.test(s) ? (/^CONCLU/.test(b.status||"") ? String(b.dataUltimaAtualizacao||"").slice(0,10) : "")
        : /exig/.test(s) ? (b.comentarios||[]).filter(c=>c.incluidoPorServidor).map(c=>String(c.dataCriacao||"").slice(0,10)).filter(x=>x && x<=col).sort().pop() : "";
      const d = of && of<=col ? of : col, x = d===of ? {} : {col:true};
      if(/conclu|deferid/.test(s)){ const res = /indeferid/.test(s) ? "indeferido" : /deferid/.test(s) ? "deferido" : null;
        add("inss","decidido",["Decisão"],d,q,por,{resultado:res, ...x}); }
      else if(/cumprimento de exig/.test(s)) add("inss","aguardando análise",["Em exigência","Exigência cumprida"],d,q,por,x);
      else if(/exig/.test(s)) add("inss","em exigência",["Em exigência"],d,q,por,x);
      else if(/analise/.test(s)) add("inss", comAnalise ? "aguardando análise" : "requerimento protocolado", ["Requerimento protocolado","Em análise"], d, q, por, x);
      continue;
    }
    // a comunicação da decisão sem a situação "Concluída - …"
    const res = /^\d+$/.test(oid) && !/recurso|revisao/.test(dsa(t)) && dsa(t).match(/(nao foi reconhecido o direito)|foi reconhecido o direito ao beneficio|requerimento solicitado foi (indeferid|concedid)/);   // F1503 · a decisão escrita no despacho
    if(res){ const d = dataSP(a.criado_em); add("inss","decidido",["Decisão"],d,`${d}T00:00`,"pela comunicação de decisão no PAT",{resultado:res[1] || res[2]==="indeferid" ? "indeferido" : "deferido"}); continue; }
    const m = /^\d+$/.test(oid) && dsa(t).match(/^inss\s*·\s*(?:o\s+)?(?:requerimento|beneficio|pedido)?(?:\s+de\s+\w+)?\s*(indeferid|concedid|deferid)/);
    if(m){ const d = dataSP(a.criado_em); add("inss","decidido",["Decisão"],d,`${d}T00:00`,"pela comunicação de decisão no PAT",{resultado:m[1]==="indeferid" ? "indeferido" : "deferido"}); }
  }
  // F1503 · a data da carta de concessão ou de indeferimento escrita na anotação é a da decisão
  // (a 2ª via sai com o dia da impressão: vale a mais antiga)
  if(k.der){ const ct = [];
    for(const a of meus) if(/^(todo|app)$/.test(a.origem||"")) for(const m of dsa(a.texto||"").matchAll(/carta de (concess|indefer)(?:ao|imento)(?: de |(?:(?! e )[^.;\n]){0,60}?emitida (?:em )?)(\d\d)\/(\d\d)\/(\d{4})(?! a )/g)){
      const d = `${m[4]}-${m[3]}-${m[2]}`; if(d>=k.der && d<=dataSP(a.criado_em)) ct.push([d, m[1]==="concess" ? "deferido" : "indeferido"]); }
    const c = ct.sort((a,b)=>a[0]<b[0]?-1:1)[0]; if(c) add("inss","decidido",["Decisão"],c[0],`${c[0]}T00:00`,"pela carta do INSS citada na anotação",{resultado:c[1]}); }
  // F236 · a exigência cumprida (o "✔ cumprida" ou a anotação da equipe) é fato "aguardando análise" na data da entrega. Sem
  // ele, a situação "Em exigência" do PAT seguia como o fato mais novo: a placa acusava "etapa desatualizada", propunha voltar
  // a "em exigência" e o portal mostrava exigência a quem já tinha entregado. Com perícia marcada à frente, só marca a trilha
  const pericFut = (D.eventos||[]).some(e=>e.caso_id===k.id && !/cancel|realiz/.test(e.status||"") && dataSP(e.data_hora)>=hj && ehPericiaInss(e));
  for(const a of meus){
    if(/^(pje|crps)$/.test(a.origem||"") || /^(situacao|importado):/.test(String(a.origem_id||""))) continue;
    const ent = entregaDaExigencia(a);
    if(ent) add("inss", pericFut ? null : "aguardando análise", ["Em exigência","Exigência cumprida"], ent, qSP(a.criado_em), "pela exigência cumprida");
  }
  // a marca do "✔ cumprida" no caso vale também nas coletas, que leem só os andamentos do PAT, do PJe e do CRPS
  const exc = (k.ronda||{}).exig_cumprida;
  if(exc) add("inss", pericFut ? null : "aguardando análise", ["Em exigência","Exigência cumprida"], exc, `${exc}T23:59`, "pela exigência cumprida");
  // F236 · a petição inicial: o caso em Petições Iniciais está "a redigir" até alguém dizer outra coisa (F119: só a sugestão),
  // e a tarefa da inicial concluída dá o passo seguinte: a de quem redige leva a "redigida"; a de quem revisa, a "a protocolar"
  if(faseDaEtapa(k)==="peticao_inicial"){
    const d0 = dataSP(k.criado_em) || hj;
    add("peticao_inicial","a redigir",["A redigir"],d0,`${d0}T00:00`,"pela fase Petições Iniciais, com a inicial ainda por protocolar",{comData:true});
    for(const t of (D.tarefasFicha||[])){
      if(t.caso_id!==k.id || !t.concluida_em) continue;
      const an = meus.find(x=>x.id===t.andamento_id), s = dsa((an && an.texto)||"");
      if(!/\binicial\b/.test(s) || !/redi[gj]|minut|elabor|revis/.test(s)) continue;
      const q = qSP(t.concluida_em), rev = t.papel==="revisa";
      add("peticao_inicial", rev ? "a protocolar" : "redigida", [rev ? "Revisão" : "Redigida"], q.slice(0,10), q, rev ? "pela revisão da inicial concluída" : "pela redação da inicial concluída");
    }
  }
  const ato = String(k.exigencia_descricao||"").match(/ato de (\d{2})\.(\d{2})\.(\d{4})/);
  if(k.exigencia_prazo && ato) add("inss","em exigência",["Em exigência"],`${ato[3]}-${ato[2]}-${ato[1]}`,`${ato[3]}-${ato[2]}-${ato[1]}T00:00`,"pela exigência anotada no caso");
  if(faseDaEtapa(k)==="inss" && k.decisao_em && (!k.der || k.decisao_em>=k.der))
    add("inss","decidido",["Decisão"],k.decisao_em,`${k.decisao_em}T00:00`,"pela decisão registrada no caso",{resultado:k.resultado||null});
  // ── a agenda: perícia e avaliação social (INSS ou juízo) e a sessão de julgamento do CRPS
  const ajz = ajuizamentoDe(k).d, jud0 = ajz || "9999-12-31", agp = agendaDoPat(meus);
  for(const e of (D.eventos||[])){
    if(e.caso_id!==k.id || e.status==="cancelada") continue;
    const tipo = String(e.tipo||""), dia = dataSP(e.data_hora); if(!dia) continue;
    const marcada = dia>=hj && e.status!=="realizada", reg = e.criado_em ? qSP(e.criado_em) : `${dia}T00:00`;
    if(/julgamento|sess[ãa]o/i.test(tipo)){
      if(marcada) add("conselho","em pauta",["Pautado"],reg.slice(0,10),reg,`pela sessão de julgamento marcada para ${fmtBarra(dia)}`,{comData:true});
      continue; }
    if(!/per[íi]cia|avalia[çc][ãa]o social/i.test(tipo) || /pr[ée]-?per[íi]cia|atendimento/i.test(tipo) || /incorret/i.test(e.obs||"") || !obsDePericia(e.obs)) continue;
    const og = origemDaPericia(k, e, meus, ajz), jud = og ? og==="judicial" : !e.local && dia>=jud0;
    const soc = /social/i.test(tipo); if(agp.some(x=>x.velho && x.soc===soc && x.d===dia) && !agp.some(x=>!x.velho && x.soc===soc && x.d===dia)) continue;   // F1503 · a data foi trocada no PAT
    const feita = e.status==="realizada", oq = soc ? "avaliação social" : "perícia";
    const doPat = meus.some(a => a.origem==="pat" && String(a.origem_id||"").startsWith("evento:") && String(a.origem_id).endsWith(":"+dia));
    if(jud){
      // a perícia judicial marcada é o estado de agora: vale mais que a contestação juntada depois da designação
      if(marcada) add("judicial","perícia designada",["Perícia médica designada","Perícia designada","Perícia técnica ou audiência"],reg.slice(0,10),`${hj}T23:59`,`pela perícia ${og ? "judicial " : ""}marcada para ${fmtBarra(dia)}`,{comData:true});
      else { add("judicial",null,["Perícia médica designada","Perícia designada"],reg.slice(0,10),reg,"",e.criado_em ? {} : {col:true});   // F236 · a designação tem a data dela
        add("judicial","perícia realizada",feita?["Perícia realizada"]:[],dia,qSP(e.data_hora),`pela perícia ${og ? "judicial " : ""}de ${dCurta(dia)}${feita?"":", sem confirmação"}`,{comData:true}); }
    } else {
      const ag = soc ? ["Avaliação social agendada"] : ["Perícia agendada","Perícia médica agendada"];
      const fe = soc ? ["Avaliação social realizada"] : ["Perícia realizada","Perícia médica realizada"];
      if(marcada) add("inss","aguardando perícia",ag,reg.slice(0,10),reg,`pelo agendamento ${doPat?"no PAT ":""}de ${dCurta(reg.slice(0,10))}: ${oq} em ${fmtBarra(dia)}`,{comData:true});
      else { add("inss",null,ag,reg.slice(0,10),reg,"",e.criado_em ? {} : {col:true});   // F236 · o agendamento tem a data dele
        add("inss","perícia realizada",feita?fe:[],dia,qSP(e.data_hora),`pela ${oq} de ${dCurta(dia)}${feita?"":", sem confirmação de comparecimento"}`,{comData:true}); }
    }
  }
  // ── Conselho: o e-Recursos (pelo status cru, que não depende do rótulo da tradução)
  const blC = crpsDoCaso(k, meus), decC = blC.flatMap(b=>(b.eventos||[]).filter(decideOCaso).map(e=>isoCrps(e.data))).filter(Boolean).sort()[0] || "9999";
  for(const b of blC) for(const e of (b.eventos||[])){
    const iso = CRPS.dataParaISO(e.data)||"", d = iso.slice(0,10); if(!d) continue;
    const s = dsa(e.bruto||e.resumo||""), ef = (et, ps, por, x) => add("conselho", et, ps, d, iso.slice(0,16), por, x);
    if(/cumprimento de acord|acordao cumprido|analise de acord/.test(s)) ef(null,["Cumprimento pelo INSS"]);
    else if(/conhecer d|nao conhecer|provimento|decisao monocratica|^anular o acord|- acordao: /.test(s)) ef("julgado",["Acórdão da Junta","Acórdão da Câmara"],"pelo acórdão no e-Recursos");
    else if(/recurso especial/.test(s)) ef("recurso protocolado",["Recurso especial protocolado"],"pelo recurso especial protocolado no e-Recursos");
    else if(/interposicao de incidente/.test(s)) ef("recurso protocolado",[],"pelo incidente protocolado no e-SISREC");
    else if(/recurso ordinario/.test(s)) ef("recurso protocolado",["Recurso ordinário protocolado"],"pelo recurso ordinário protocolado no e-Recursos");
    else if(/contrarrazoes/.test(s)) ef(null,["Contrarrazões do INSS","Contrarrazões"]);
    else if(/diligencia|parecer do perito|providencias complementares/.test(s)) ef("em diligência",["Diligência ou parecer médico"],"pela diligência no e-Recursos");
    else if(/sessao de julgamento|inclusao em pauta|data\/hora da sessao/.test(s) && !/retirad|cancelad/.test(s)) ef("em pauta",["Pautado"],"pela pauta no e-Recursos");
    else if(/aguardando distribuicao|para crps\b|(\d{5,}|crps|caj) para (\d+\S*ca )?\d+\S* ?(jr|caj)\b/.test(s)) ef("aguardando distribuição",["Encaminhado à Junta","Encaminhado à Câmara"],"pelo e-Recursos");   // F236 · sem repetir a etapa
    else if(/distribuido ao conselheiro|redistribuido/.test(s)) ef(null,["Distribuído ao relator"]);
    // F322 · o e-Recursos registra o recurso como "Requerimento protocolado - Tarefa: <número>", sem dizer a espécie. F1502 · depois da primeira decisão são embargos ou recurso especial, e não o recurso ordinário
    else if(/^requerimento protocolado\s*-\s*tarefa/.test(s)) ef("recurso protocolado",d<=decC ? ["Recurso ordinário protocolado"] : [],"pelo recurso protocolado no e-Recursos");
  }
  if(k.ro_protocolado_em) add("conselho","recurso protocolado",["Recurso ordinário protocolado"],k.ro_protocolado_em,null,"pelo recurso ordinário protocolado");
  if(k.re_protocolado_em) add("conselho","recurso protocolado",["Recurso especial protocolado"],k.re_protocolado_em,null,"pelo recurso especial protocolado");
  // ── Judicial: PJe, e-SAJ e eproc (sem o processo de outro advogado) e o DataJud
  const naoNossos = new Set(processosDoCaso(k).filter(p=>!p.nosso || k.especie && RX_CRIMINAL.test((datajudDe(k, p.numero)||{}).classe||"")).map(p=>soDig(p.numero)));
  const lds = {}; for(const x of D.anexos||[]) if(x.caso_id===k.id && x.origem==="pje" && /^laudo pericial/i.test(x.nome||"")) (lds[dataDoAnexo(x)] ||= []).push(`📎 ${x.nome}`);   // F1502 · o movimento sem os nomes: vale o dos arquivos guardados
  const dossies = new Set(Object.keys(lds).filter(d=>soDossieInss(lds[d].join(" "))).concat(meus.filter(x=>x.origem==="pje" && soDossieInss(x.texto||"")).map(x=>dataDoMovimento(x).slice(0,10))));
  for(const a of meus){
    if(a.origem!=="pje" || /^prazo:/.test(String(a.origem_id||""))) continue;
    const tx = String(a.texto||""), m = tx.match(/^(PJe|e-SAJ TJSP|eproc TJSP)(?: \(([^)]*)\))?: ([\s\S]*?) — em (\d{2})\.(\d{2})\.(\d{4})(?: (\d{2}:\d{2}))? — ([\s\S]*)$/)
      || tx.match(/^(PJe|e-SAJ TJSP|eproc TJSP)(?: \(([^)]*)\))?: ([\s\S]*?)(?: — em (\d{2})\.(\d{2})\.(\d{4})(?: (\d{2}:\d{2}))?)? — ([\s\S]*)$/);
    if(!m) continue;
    // F1503 · o complemento do e-SAJ vinha antes da data, e o ato ficava com o dia da coleta; dele só vale a espécie da petição
    if(m[3].includes(" — ")){ const tp = /Tipo da Peti[çc][ãa]o: ([^—]*?)(?: Data:|$)/.exec(m[3]), pt = /Intima[çc][ãa]o Perito|Honor[áa]rios de Perito|HOMOLOGO os c[áa]lculos|requisit[óo]rios? juntados?|dep[óo]sito(?:\(s\)|s)? realizado|Levante-se/i.exec(/^(remetido|certid)/i.test(m[3]) ? "" : m[3]); m[3] = m[3].split(" — ")[0]+(pt ? ` (${pt[0]})` : tp && /^documento juntado/i.test(m[3]) ? ` (${tp[1].trim()})` : ""); }
    const num = soDig((m[8].match(/\d[\d.\-]{14,}\s*$/)||[""])[0]);
    if(num && naoNossos.has(num)) continue;
    const d = m[6] ? `${m[6]}-${m[5]}-${m[4]}` : dataSP(a.criado_em);
    const tj = transitoEscrito(tx, d, ajz); if(tj) add("judicial","aguardando implantação",["Trânsito em julgado"],tj,`${tj}T12:00`,"pelo trânsito em julgado escrito na decisão");
    if(/laudo pericial/i.test(m[3]) && (soDossieInss(m[3]) || (!/📎/.test(m[3]) && dossies.has(d)) || /CumSen/.test(m[8]))) continue;   // no cumprimento, o laudo não reabre a instrução
    if(/^recebidos os autos$/i.test(m[3].trim()) && !/2º/.test(m[2]||"") && (!meus.some(x=>x.origem==="pje" && dataDoMovimento(x).slice(0,10)<=d && /sentenca|julgad[oa]|procedente|extin|apelacao|recurso inominado|grau de recurso|recursal|remessa/.test(dsa(x.texto||""))) || fs.some(f=>f.fase==="judicial" && f.passos.includes("Trânsito em julgado") && f.data<=d) || meus.some(x=>/^transit(o|ado) em julgado/.test(dsa((RX_MOV_TRIB.exec(x.texto||"")||[])[2]||"")) && dataDoMovimento(x).slice(0,10)<=d && String(x.texto).slice(-20)===tx.slice(-20)) || ajz && Math.abs(diasEntreIso(ajz, d))<=3 || meus.some(x=>/: distribuido por /.test(dsa(x.texto||"")) && Math.abs(diasEntreIso(dataDoMovimento(x).slice(0,10), d))<=3 && String(x.texto).split(" — ").pop()===tx.split(" — ").pop()))) continue;   // o recebimento da inicial na vara
    const x = etapaDoMovimento(m[3], /2º|turma recursal|tribunal/i.test(m[2]||""));
    if(x && x.passos.includes("Trânsito em julgado") && /^e-SAJ/.test(m[1]) && /^cumprimento/i.test(m[8])) continue;   // F1503 · o trânsito do incidente de cumprimento não é o da ação
    if(x) add("judicial", x.etapa, x.passos, d, `${d}T${m[7]||"12:00"}`, `pelo movimento “${curto(x.parte)}” do ${m[1]}`, {mover:x.mover});
  }
  // F1503 · o despacho sem inteiro teor no CRM, que a nota diz ter nomeado o perito
  if(ajz && !fs.some(f=>f.fase==="judicial" && f.etapa==="perícia realizada")) for(const a of meus) if(/^(todo|app)$/.test(a.origem||"") && dataSP(a.criado_em)>=ajz && /nomeacao d[oa]s? perit|perit[oa] (foi )?nomead|nome(ou|ado|ada) (o |a )?perit/.test(dsa(a.texto||"")))
    add("judicial","perícia designada",["Nomeação do perito e quesitos"],dataSP(a.criado_em),qSP(a.criado_em),"pela nomeação do perito, na anotação do escritório");
  // F1503 · o laudo que o portal não trouxe e a nota diz estar nos autos
  const pj = fs.filter(f=>f.fase==="judicial" && f.etapa==="perícia realizada").map(f=>f.data).sort().pop();
  if(pj && !fs.some(f=>f.fase==="judicial" && (f.passos.includes("Laudo juntado") || grauEtapa("judicial", f.etapa)>2))) for(const a of meus) if(/^(todo|app)$/.test(a.origem||"") && dataSP(a.criado_em)>pj && !/^\s*(🧭|✎|🔎)/u.test(a.texto||"") && /(manifest|impugn|esclareciment)[^.]{0,30}\blaudo|laudo (pericial |medico |social )?(foi )?(des)?favoravel|laudo lido|laudo d[ao] perit[ao]/.test(dsa(a.texto||"")))
    add("judicial","perícia realizada",["Laudo juntado"],dataSP(a.criado_em),qSP(a.criado_em),"pelo laudo, na anotação do escritório");
  const dj = k.datajud;
  if(dj && !naoNossos.has(soDig(dj.processo))){
    const insts = (dj.instancias||[]).length ? dj.instancias : [{grau:dj.grau, historico:dj.historico||dj.recentes||[]}];
    for(const it of insts) for(const h of (it.historico||[])){
      const d = String((h&&h.data)||"").slice(0,10); if(!d) continue;
      const x = etapaDoMovimento(`${h.nome||""}${h.complemento?` (${h.complemento})`:""}`, /G2|TR/.test(it.grau||""));
      if(x) add("judicial", x.etapa, x.passos, d, `${d}T00:00`, `pelo movimento “${curto(x.parte)}” do DataJud`, {mover:x.mover});
    }
  }
  // F1502 · o trânsito posterior à requisição é o do cumprimento extinto: não abre a espera pela implantação
  const trs = fs.filter(f=>f.fase==="judicial" && f.passos.includes("Trânsito em julgado")).map(f=>f.data).sort(), rpv = fs.filter(f=>/^(RPV expedida|recebido)$/.test(f.etapa||"") && f.data>trs[0]).map(f=>f.data).sort()[0];
  if(rpv) for(const f of fs) if(f.data>rpv && f.passos.includes("Trânsito em julgado")){ f.etapa = null; f.passos = []; }
  // F1503 · depois do trânsito em julgado não há perícia nesta ação: a data anotada é lembrete ou de outro processo
  if(trs[0] && !fs.some(f=>f.fase==="judicial" && f.passos.includes("Sentença") && f.data>trs[0])) for(const f of fs) if(f.fase==="judicial" && f.comData && f.data>trs[0]){ f.etapa = null; f.passos = []; }
  if(ajz) add("judicial","ação distribuída",["Ação distribuída","Impetração"],ajz,`${ajz}T00:00`,"pela data do ajuizamento");
  return fs;
}
// F1499 · o que se aguarda hoje (Paulo, 26.12): {t: a frase, q: a data ou o começo da espera, por: a fonte}. Vale o registro mais novo entre o ato
// oficial da fase do caso e a anotação do escritório que diz "aguardar ..."; a perícia e a sessão marcadas na agenda valem mais que os dois.
// Sem registro que prove a espera, devolve null e a tela não diz nada
const RX_AGUARDA = /(?:^|[.;:!?\n)]\s*|\be |\bsomente |\bapenas )(aguard(?:a|ar|ando|amos|e)(?:-se)?|conclusos?) ((?:(?:o|a|os|as|para|novo|nova) )*[^.;:\n()]*)/g,
  RX_OBJ_AGUARDA = /^(?:(?:o|a|os|as|para|novo|nova|proximo|proxima|data|dia|da|do|de|juizo|prazo) )*(peric|avaliacao social|laudo|agendamento|designacao|sentenca|julgamento|decisao|despacho|acordao|contrarraz|contesta|replica|citacao|manifestacao d|resposta d[oa] (inss|juiz|gerencia)|implanta|rpv|precatorio|pagamento d[ao] (rpv|precat|atras|benef)|calculo|homologa|analise|reanalise|resultado|conclusao d|distribui|redistribui|admissibilidade|remessa|transito|transmissao|pauta|inclusao em pauta|cumprimento|liminar|ato d)/;
// F1500 · o acordo na ação (Paulo, 26.12): a proposta do INSS, o aceite e a homologação. {t, q, por} ou null
const RX_ACEITE = /\baceitei (o|a proposta de) acordo|(proposta de )?acordo (do inss )?(foi )?aceit[ao]|(protocolei|apresentei|fiz|juntei) (a peticao de |o )?(aceite|aceitacao|concordancia)|aceit[ao]\w* (d?a |de )?proposta de acordo|concordancia com (a )?proposta de acordo/;
function acordoDoCaso(meus, at, g){
  const mv = meus.filter(a=>a.origem==="pje").map(a=>({t:dsa(a.texto||""), q:dataDoMovimento(a)})).filter(x=>x.q).sort((a,b)=>a.q<b.q?-1:1), por = "movimento do tribunal", dia = x => fmtBarra(x.q.slice(0,10));
  const hom = mv.filter(x=>/homologad\w* (a |o )?(transacao|acordo)/.test(x.t)).pop(), sent = g("sentença publicada");
  if(hom) return at && g(at.etapa)>sent ? null : {t:"Aguarda a implantação do benefício", q:`acordo homologado em ${dia(hom)}`, por};
  if(at && g(at.etapa)>=sent) return null;
  const prop = mv.filter(x=>/peticao de proposta de acordo|📎 proposta de acordo/.test(x.t)).pop(); if(!prop) return null;
  const notas = meus.filter(a=>/^(todo|app)$/.test(a.origem||"") && dataSP(a.criado_em)>=prop.q.slice(0,10)).map(a=>dsa(a.texto||""));
  if(notas.some(t=>/(recus|rejeit)\w* (a proposta|o acordo)|nao aceit\w+ (a proposta|o acordo)/.test(t))) return null;
  const dep = mv.filter(x=>x.q>prop.q), ac = dep.find(x=>/peticao/.test(x.t) && /(aceit|concord)\w* .{0,30}acordo/.test(x.t)) || (notas.some(t=>RX_ACEITE.test(t)) || dep.some(x=>/conclusos/.test(x.t))) && dep.find(x=>/juntada de peticao de (peticao intercorrente|manifestacao)/.test(x.t));
  const cl = dep.filter(x=>/conclusos/.test(x.t)).pop();
  if(!ac) return notas.some(t=>RX_ACEITE.test(t)) ? {t:"Aguarda a homologação do acordo", q:"", por:"anotação do escritório"} : {t:"Proposta de acordo do INSS a responder", q:`apresentada em ${dia(prop)}`, por};
  return cl && cl.q>=ac.q ? {t:"Conclusos para homologação do acordo", q:`desde ${dia(cl)}`, por} : {t:"Aguarda a homologação do acordo", q:`aceito em ${dia(ac)}`, por};
}
// F1503 · embargos de declaração ou agravo interno do processo, ainda sem julgamento; e a decisão do relator que nada mais aguarda
function incidentePendente(meus, at){
  const mv = meus.filter(a=>a.origem==="pje" && !/^prazo:/.test(String(a.origem_id||""))).map(a=>{ const m = RX_MOV_TRIB.exec(a.texto||""), g2 = m && /2º|turma|tribunal|recurs/i.test(m[1]||""); return m && {s:dsa(m[2]), g2, q:dataDoMovimento(a), ato:(atoDoTribunal(m[2], g2)||[])[0]}; }).filter(x=>x && x.q).sort((a,b)=>a.q<b.q?-1:1);
  // F1503 · os autos remetidos à instância superior ou à TNU
  const rm = mv.map(x=>({...x, o:(/^remetidos os autos \(em grau de recurso\) para .{0,30}?(turma nacional de uniformiz|superior tribunal de justica|supremo tribunal federal)/.exec(x.s)||[])[1]})).filter(x=>x.o).pop();
  if(rm && !mv.some(x=>x.q>rm.q && (/^(ac|mo|tr|ed)$/.test(x.ato||"") || /^recebidos os autos/.test(x.s)))) return {t:`Aguarda o julgamento ${/^turma/.test(rm.o) ? "na Turma Nacional de Uniformização" : /^superior/.test(rm.o) ? "no Superior Tribunal de Justiça" : "no Supremo Tribunal Federal"}`, q:`desde ${fmtBarra(rm.q.slice(0,10))}`, por:"movimento do tribunal"};
  const p = mv.filter(x=>/^juntada de peticao de (agravo (interno|regimental)|embargos de declaracao)|^(embargos de declaracao|agravo interno)[^—]* juntad|^peticao juntada — .*tipo da peticao: (embargos de declaracao|agravo interno)/.test(x.s)).pop();
  // F1503 · o recurso às instâncias superiores e o pedido de uniformização, até o exame de admissibilidade
  const sp = mv.map(x=>({...x, r:(/^juntada de peticao de (pedido de uniformizacao|recurso especial|recurso extraordinario|agravo em recurso (?:especial|extraordinario))|^juntada de peticao — .*tipo da peticao: (recurso especial|recurso extraordinario|agravo em recurso (?:especial|extraordinario))/.exec(x.s)||[]).slice(1).find(Boolean)})).filter(x=>x.r).pop();
  if(sp && !(p && p.q>sp.q) && !mv.some(x=>x.q>sp.q && (/^(ac|mo|tr|ed)$/.test(x.ato||"") || /admitid|inadmit|seguimento|reexame|retratacao|arquivad|suspens|sobrest/.test(x.s))) && (!at || at.etapa==="em recurso") && diasEntreIso(sp.q.slice(0,10), hoje())<=1100)
    return {t:/agravo/.test(sp.r) ? `Aguarda o julgamento do ${sp.r}` : `Aguarda a admissibilidade do ${sp.r}`.replace("uniformizacao", "uniformização").replace("extraordinario", "extraordinário"), q:`desde ${fmtBarra(sp.q.slice(0,10))}`, por:"movimento do tribunal"};
  const jul = d => mv.some(x=>x.q>d && /^(ed|ac|mo|tr|se)$/.test(x.ato||"")), dia = x => fmtBarra(x.q.slice(0,10)), por = "movimento do tribunal";
  const pauta = p && mv.filter(x=>x.q>p.q && x.g2 && /pauta/.test(x.s) && !/retirad/.test(x.s)).pop(); if(pauta) return null;
  if(p && !jul(p.q) && (p.g2 || !at || at.etapa!=="em recurso" || at.data<p.q.slice(0,10)) && (!at || !/^(aguardando implantação|benefício implantado|aguardando RPV|RPV expedida|recebido)$/.test(at.etapa)) && diasEntreIso(p.q.slice(0,10), hoje())<=1100) return {t:/agravo/.test(p.s) ? "Aguarda o julgamento do agravo interno" : "Aguarda o julgamento dos embargos de declaração", q:`desde ${dia(p)}`, por};
  const mo = mv.filter(x=>x.ato==="mo").pop();
  return mo && at && at.etapa==="em recurso" && at.data<mo.q.slice(0,10) && !mv.some(x=>x.q>mo.q && /^(ac|ed|tr)$/.test(x.ato||"")) ? {t:"Decisão monocrática proferida", q:`em ${dia(mo)}`, por} : null;
}
function aguardaDaNota(a){
  const cru = String(a.texto||""), t = dsa(cru); if(t.length!==cru.length || /^\s*(etapa:|🧭|✎|🔎|\[prazo)/i.test(cru)) return null;
  if(/acordo (foi )?homologado|verificar se (o beneficio )?(ja )?(foi implantad|implantou)/.test(t)) return "Aguarda a implantação do benefício";
  if(RX_ACEITE.test(t)) return "Aguarda a homologação do acordo";
  const u = [...t.matchAll(RX_AGUARDA)].filter(m=>RX_OBJ_AGUARDA.test(m[2]) && !/\b(hoje|amanha|ontem)\b/.test(m[2])).pop(); if(!u) return null;   // a última espera escrita na nota
  const i = u.index+u[0].length-u[2].length, frase = t.slice(0, u.index).split(/[.;\n]/).filter(x=>x.trim()).pop()||"", oq = /avaliacao social/.test(frase) ? " da avaliação social" : /pericia/.test(frase) ? " da perícia" : "";
  let c = cru.slice(i, i+u[2].length).replace(/\s+/g, " ").split(/,| e (?:avisar|depois|verificar|apresentar|cobrar|orientar|informar|ver)\b/)[0].trim();
  c = c.replace(/ que (já (apresent|protocol|fiz)|é |são |está ).*$/i, ""); if(/^o (agendamento|resultado)$/i.test(c)) c += oq;   // F1503 · "aguardar o agendamento": de quê, diz a frase anterior
  return `${u[1].startsWith("conclus") ? "Conclusos" : "Aguarda"} ${c.length>64 ? c.slice(0, c.lastIndexOf(" ", 62))+"…" : c}`;
}
// F1503 · o último ato de cada processo: {nº: {q: dia, arq: arquivado, s: o ato, cu: é cumprimento}}
function ultimosAtos(meus){
  const ul = {};
  for(const a of meus){ const m = a.origem==="pje" && !/^prazo:/.test(String(a.origem_id||"")) && RX_MOV_TRIB.exec(a.texto||""), q = m && dataDoMovimento(a).slice(0,10), s = m && dsa(m[2]);
    if(!q || /^(certidao|juntada de certidao|public|disponib|ato ordinatorio)/.test(s)) continue; const n = (s.match(/\d{7}-\d\d\.\d{4}[\d.]*/)||[""])[0]; if(!n && s.startsWith("📎")) continue;   // o documento avulso não é ato do processo
    const u = ul[n], arq = /^arquivad|^baixa definitiva|^remetidos os autos .{0,30}arquivo/.test(s);
    if(!u || q>u.q || q===u.q && arq) ul[n] = {q, arq, s, cu:/— (cumprimento|cumsen)[^—]*$/.test(s)}; }
  return ul;
}
function aguardaDoCaso(k, ands){
  if(!k || k.fase==="encerrado" || ehPreCaso(k)) return null;
  const fase = faseDaEtapa(k), hj = hoje(); if(!GRAU_ETAPA[fase] || fase==="escritorio" || fase==="aposentadoria_futura") return null;
  let tf = fase==="pagamento" ? "judicial" : fase, meus = (ands||[]).filter(a=>a && a.caso_id===k.id && !a.excluir && !corAlheio(k, a)), uls = ultimosAtos(meus);
  // F1503 · o cumprimento já arquivado não diz o que se aguarda no outro, ainda em curso
  if(Object.values(uls).some(x=>x.cu && !x.arq)) for(const n in uls) if(n && uls[n].cu && uls[n].arq){ meus = meus.filter(a=>!(a.origem==="pje" && String(a.texto).includes(n))); delete uls[n]; }
  const fsT = fatosDaEtapa(k, meus); if(tf==="conselho" && !fsT.some(f=>f.fase===tf) && fsT.some(f=>f.fase==="judicial")) tf = "judicial";   // F1503 · sem recurso no CRPS, vale a ação em curso
  const fs = fsT.filter(f=>f.fase===tf).sort((a,b)=>a.data<b.data ? -1 : a.data>b.data ? 1 : 0);
  const dDe = f => (f.por.match(/\d{2}\/\d{2}\/\d{4}/g)||[]).pop()||"", iso = d => d.split("/").reverse().join("-");
  const agp = tf==="inss" ? agendaDoPat(meus).filter(x=>!x.velho && x.d>=hj).sort((a,b)=>a.d<b.d?-1:1)[0] : null;
  const marc0 = fs.filter(f=>f.comData && /^(aguardando perícia|perícia designada|em pauta)$/.test(f.etapa||"") && iso(dDe(f))>=hj).sort((a,b)=>iso(dDe(a))<iso(dDe(b))?-1:1)[0], marc = agp && (!marc0 || agp.d<iso(dDe(marc0))) ? null : marc0;
  if(agp && !marc) return {t:agp.soc ? "Aguarda a avaliação social" : "Aguarda a perícia", q:`marcada para ${fmtBarra(agp.d)}`, por:"agendamento no PAT"};
  if(marc) return {t: marc.etapa==="em pauta" ? "Aguarda a sessão de julgamento" : /avalia/.test(marc.por) ? "Aguarda a avaliação social" : "Aguarda a perícia", q:`marcada para ${dDe(marc)}`, por:"agenda"};
  // a perícia futura escrita na nota, quando a agenda não a traz
  const notas = meus.filter(a=>/^(todo|app)$/.test(a.origem||"")).sort((a,b)=>String(b.criado_em).localeCompare(String(a.criado_em))), dias = d => diasEntreIso(d, hj);
  const pn = tf!=="conselho" && !notas.slice(0,6).some(a=>/pericia (judicial |medica )?(ainda )?nao foi (designada|agendada|marcada)/.test(dsa(a.texto||""))) && notas.filter(a=>!/^\s*etapa:/i.test(a.texto||"")).slice(0,6).flatMap(a=>[...dsa(a.texto).matchAll(/(pericia|avaliacao social)(?: (?:medica|judicial|social|agendada|marcada|designada|remarcada|no|inss))* (?:para |de |em )?(?:o )?(?:dia )?(\d\d)\/(\d\d)\/(\d{4})(?! as 00:00)/g)].map(m=>({n:m[1], d:`${m[4]}-${m[3]}-${m[2]}`}))).filter(x=>x.d>=hj).sort((a,b)=>a.d<b.d?-1:1)[0];
  if(pn) return {t:pn.n==="pericia" ? "Aguarda a perícia" : "Aguarda a avaliação social", q:`marcada para ${fmtBarra(pn.d)}`, por:"anotação do escritório"};
  // F1503 · o requerimento cancelado no PAT nada mais aguarda
  const cn = tf==="inss" && telasPat(k).filter(b=>!ehRecursoPat(b)).sort((a,b)=>String(a.dataCriacao||"")<String(b.dataCriacao||"")?-1:1).pop();
  if(cn && /^CANCEL/.test(cn.status||"") && cn.dataUltimaAtualizacao && !notas.some(a=>dataSP(a.criado_em)>cn.dataUltimaAtualizacao.slice(0,10) && aguardaDaNota(a))) return {t:"Requerimento cancelado", q:`em ${fmtBarra(cn.dataUltimaAtualizacao.slice(0,10))}`, por:"situação do PAT"};
  const g = e => grauEtapa(tf, e), ord = l => l.sort((a,b)=>a.data<b.data ? -1 : a.data>b.data ? 1 : a.quando<b.quando ? -1 : a.quando>b.quando ? 1 : g(a.etapa)-g(b.etapa)).pop(), fz = fs.filter(f=>f.etapa && f.data<=hj && f.por!=="pela data do ajuizamento"),
    at0 = fase!=="pagamento" ? ord(fz) : ord(fz.filter(f=>GRAU_ETAPA.pagamento[f.etapa]!=null)) || [ord(fz)].find(f=>f && f.etapa==="em recurso"),   // F1503 · em Pagamento, a ação ainda no tribunal aguarda o julgamento
    at = at0 && at0.por==="pela decisão registrada no caso" && fs.filter(f=>f.etapa==="decidido" && !f.col && f!==at0 && f.data<=at0.data).pop() || at0;   // o cadastro pode ter o dia da coleta
  const aco = tf==="judicial" && acordoDoCaso(meus, at, g); if(aco) return aco;
  // F1503 · o processo suspenso aguarda o julgamento do tema, até o levantamento ou ato posterior
  const sus = tf==="judicial" && suspensaoDosMovimentos(k); if(sus && sus.tipo!=="lev" && !meus.some(a=>a.origem==="pje" && dataDoMovimento(a).slice(0,10)>sus.data && /julgad|conhecid|provid|conclusos|pauta|arquivad|homologad|recebidos os autos|requisi/.test(dsa((RX_MOV_TRIB.exec(a.texto||"")||[])[2]||""))))
    return {t:sus.tema ? `Processo suspenso pelo Tema ${sus.tema}` : "Processo suspenso", q:`desde ${fmtBarra(sus.data)}`, por:"movimento do tribunal"};
  if(sus && sus.tipo==="lev" && at && at.etapa==="em recurso" && !at.passos.some(x=>/Acórdão/.test(x)) && sus.data>at.data) return {t:"Aguarda o julgamento do recurso", q:`suspensão levantada em ${fmtBarra(sus.data)}`, por:"movimento do tribunal"};
  const inc = tf==="judicial" && incidentePendente(meus, at); if(inc) return inc;
  // F1503 · o último ato de cada processo é o arquivamento: nada mais se aguarda do juízo
  if(tf==="judicial"){
    const us = Object.values(uls).sort((a,b)=>a.q<b.q?-1:1), u = us[us.length-1];
    if(u && us.every(x=>x.arq) && !(k.der && u.q<k.der) && !notas.some(a=>dataSP(a.criado_em)>u.q && (aguardaDaNota(a) || /(apresentei|protocolei|opus|interpus) (o |os |a |novos? )*(embargos|recurso|apelacao|agravo)/.test(dsa(a.texto||""))))) return {t:`Autos arquivados${/provisor/.test(u.s) ? " provisoriamente" : ""}`, q:`desde ${fmtBarra(u.q)}`, por:"movimento do tribunal"}; }
  // a nota posterior que conta o que se aguardava desfaz a espera
  const FEITO = {"perícia realizada":/negad|indefer|deferid|concedid|prorrogad|cessa|\bdcb\b|reconhec|favoravel|laudo|segunda pericia/, "aguardando implantação":/implantad|concedid|carta de concess|\bativo\b|\bdcb\b|arquivad|improceden/, "RPV expedida":/rpv (foi )?paga|levantad|recebid|deposit/},
    feito = (e, d) => FEITO[e] && meus.some(a=>/^(todo|app|zap_resumo)$/.test(a.origem||"") && !/^\s*(🧭|✎|🔎)/u.test(a.texto||"") && dataSP(a.criado_em)>d && FEITO[e].test(dsa(a.texto||"").replace(/^etapa:.*/, "").replace(/verificar se [^.;\n]*|conferir o resultado[^.;\n]*|(sem|nenhum|nao (ha|tem|consta)) (o )?beneficio \w+/g, "")));
  const deFora = tf==="judicial" && !processosDoCaso(k).some(p=>p.nosso);   // F1503 · sem processo neste caso, a ação de que a nota fala é de outro
  const decI = deFora && fase==="pagamento" && decisaoDoInss(k, meus);   // F1503 · a decisão do INSS posterior à nota encerra a espera que ela dizia
  const nota = notas.map(a=>({d:dataSP(a.criado_em), a})).filter(x=>dias(x.d)<=180).map(x=>({...x, t:aguardaDaNota(x.a)})).find(x=>x.t && !(deFora && /acao judicial|ajuizad/.test(dsa(x.a.texto||""))) && !(/implantação|do acordo/.test(x.t) && feito("aguardando implantação", x.d)) && !(decI && decI.data>=x.d));
  // F1503 · os embargos de declaração que a nota diz apresentados, sem decisão posterior no processo
  const en = tf==="judicial" && !(deFora && fase==="pagamento") && !(at && /^(em recurso|RPV expedida|recebido)$/.test(at.etapa)) && notas.filter(a=>dias(dataSP(a.criado_em))<=365 && !/^\s*(etapa:|🧭|✎|🔎)/iu.test(a.texto||"") && /(?:apresentei|protocolei|opus) (?:os |novos? )*embargos de declaracao/.test(dsa(a.texto||""))).map(a=>dataSP(a.criado_em)).sort().pop();
  if(en && !(at && at.data>en) && !notas.some(a=>dataSP(a.criado_em)>en && /(?:apresentei|protocolei|interpus) (?:o |a )?(?:recurso|peticao)?(?: de )? ?(?:apelacao|inominado|especial)/.test(dsa(a.texto||""))) && !meus.some(a=>a.origem==="pje" && dataDoMovimento(a).slice(0,10)>en && /decisao|julgad|acolhid|rejeitad|despacho/.test(dsa((RX_MOV_TRIB.exec(a.texto||"")||[])[2]||"").split(" — ")[0]) && !/^(public|disponib|juntada|expedi)/.test(dsa((RX_MOV_TRIB.exec(a.texto||"")||[])[2]||"")))) return {t:"Aguarda o julgamento dos embargos de declaração", q:`desde ${fmtBarra(en)}`, por:"anotação do escritório"};
  if(nota && (!at || nota.d>=at.data) && !(at && at.etapa==="aguardando sentença" && /^Aguarda (a |o )?(decisão|sentença|julgamento)( judicial| do juiz| do juízo)?$/i.test(nota.t))) return {t:nota.t, q:`em ${fmtBarra(nota.d)}`, por:"anotação do escritório"};
  // o benefício por incapacidade em curso aguarda a cessação ou a prorrogação
  const dcb = tf!=="inss" || (at && /exig/.test(at.etapa)) ? "" : String(k.dcb||"").slice(0,10)>=hj ? k.dcb.slice(0,10) : notas.slice(0,8).map(a=>(dsa(a.texto||"").match(/(?:\bdcb|\bcessa(?:cao)?|prorrogad[oa]|concedid[oa]|\bativo)(?: prevista)?(?: do beneficio)?:? (?:para |em |ate |de )?(?:o dia )?(\d\d\/\d\d\/\d{4})/)||[])[1]).filter(Boolean).map(iso).find(d=>d>=hj);
  if(dcb) return {t:"Benefício ativo", q:`cessa em ${fmtBarra(dcb)}`, por:dcb===String(k.dcb||"").slice(0,10) ? "DCB do cadastro" : "anotação do escritório"};
  // F1503 · o último movimento da vara são os autos conclusos; sem fato recente que diga a espera, vale também o cumprimento de sentença em curso
  if(tf==="judicial" && !(at && /^(RPV expedida|recebido)$/.test(at.etapa) && dias(at.data)<=365)){ const mv = meus.map(a=>{ const m = a.origem==="pje" && !/^prazo:/.test(String(a.origem_id||"")) && RX_MOV_TRIB.exec(a.texto||""); return m && {s:dsa(m[2]), g2:/2º|turma|tribunal|recurs/i.test(m[1]||""), q:dataDoMovimento(a), d:dataDoMovimento(a).slice(0,10)}; }).filter(x=>x && x.d && !/^(certidao|public|disponib)/.test(x.s)).sort((a,b)=>a.q<b.q?-1:a.q>b.q?1:/^conclusos/.test(a.s)-/^conclusos/.test(b.s)), u1 = mv[mv.length-1],
      u = mv.filter(x=>!/^(remetido ao dje|suspensao do prazo|decorrid|expedi[cd]|juntada de (peticao|certidao)|peticao juntada|📎)/u.test(x.s)).pop();
    if(u1 && dias(u1.d)<=365){ const c = u && !u.g2 && (!at || u.d>=at.data) && /^conclusos para (despacho|decisao)/.exec(u.s);
      if(c) return {t:`Conclusos para ${c[1]==="decisao" ? "decisão" : "despacho"}`, q:`desde ${fmtBarra(u.d)}`, por:"movimento do tribunal"};
      if((!at || dias(at.data)>365) && /cumprimento (provisorio )?de sentenca/.test(u1.s.split(" — ").pop())) return {t:"Cumprimento de sentença em curso", q:`último andamento em ${fmtBarra(u1.d)}`, por:"movimento do tribunal"}; } }
  // F1503 · sem movimento do tribunal no caso, o recurso que a nota diz apresentado
  if(tf==="judicial" && !(deFora && fase==="pagamento") && (!at || dias(at.data)>365)){ const r = notas.filter(a=>dias(dataSP(a.criado_em))<=365 && !/^\s*(etapa:|🧭|✎|🔎)/iu.test(a.texto||"")).map(a=>({d:dataSP(a.criado_em), m:/(?:apresentei|protocolei|interpus|opus) (?:o |os |a )?(embargos de declaracao|(?:recurso de )?apelacao|recurso inominado)|(apelacao|recurso inominado) (?:apresentad|protocolad)/.exec(dsa(a.texto||""))})).find(x=>x.m);
    if(r) return {t:/embargos/.test(r.m[0]) ? "Aguarda o julgamento dos embargos de declaração" : "Aguarda o julgamento do recurso", q:`desde ${fmtBarra(r.d)}`, por:"anotação do escritório"}; }
  // F1503 · a nota mais nova que apenas diz "em análise"
  const ea = tf==="inss" && notas.find(a=>/^\s*(ainda |continua |segue |permanece )?em analise\b/.test(dsa(a.texto||""))); if(ea && dias(dataSP(ea.criado_em))<=60 && !(at && at.data>dataSP(ea.criado_em)) && notas.indexOf(ea)<3) return {t:"Aguarda a análise do INSS", q:`em ${fmtBarra(dataSP(ea.criado_em))}`, por:"anotação do escritório"};
  // F1503 · o benefício que a nota diz solicitado, sem o protocolo no PAT
  const so = tf==="inss" && (!at || /^(perícia realizada|requerimento protocolado)$/.test(at.etapa)) && notas.filter(a=>!/^\s*(etapa:|🧭|✎|🔎|⇄)/iu.test(a.texto||"")).slice(0,3).find(a=>/^\s*(?:✔ )?(beneficio|aposentadoria|auxilio|pensao|bpc)( [a-z ]{0,30})? solicitad[oa]\b|^\s*(solicitei|requeri) (o |a )?(beneficio|aposentadoria|auxilio|pensao|bpc)/.test(dsa(a.texto||"")));
  const ds = so ? dataSP(so.criado_em) : "", prt = !!at && at.etapa==="requerimento protocolado", sd = so && !(at && (prt ? at.data>ds : at.data>=ds)) && dias(ds)<=180, sr = sd && notaDecisao(so.texto);
  if(sr) return {t:sr.neg ? "Benefício indeferido" : "Benefício concedido", q:`em ${fmtBarra(dataSP(so.criado_em))}`, por:"anotação do escritório"};
  if(sd && !prt) return {t:/(necessario|falta|precis\S*|devera|sera necessario) (o )?agenda(r|mento)\S* (d?a )?(a )?pericia/.test(dsa(so.texto)) ? "Aguarda o agendamento da perícia" : "Aguarda a análise do INSS", q:`desde ${fmtBarra(dataSP(so.criado_em))}`, por:"anotação do escritório"};
  // F1503 · as conferências do escritório dizem que o benefício ainda não foi implantado
  const NI = /(nao (foi|ha|consta)|nenhum|sem) .{0,20}(implantad|beneficio ativo)|nao implantad|nao esta ativo/, cf = (tf==="inss" || deFora) && (!at || dias(at.data)>365) && notas.filter(a=>!/^\s*(etapa:|🧭|✎|🔎|⇄)/iu.test(a.texto||""));
  if(cf && cf[0] && dias(dataSP(cf[0].criado_em))<=180 && NI.test(dsa(cf[0].texto||"")) && cf.filter(a=>/(nao|nenhum) .{0,30}implantad/.test(dsa(a.texto||""))).length>1) return {t:"Aguarda a implantação do benefício", q:`conferido em ${fmtBarra(dataSP(cf[0].criado_em))}`, por:"anotação do escritório"};
  // F1503 · o recurso ao CRPS de que a nota dá a data, no caso sem recurso registrado
  const rc = deFora && !at && notas.filter(a=>dias(dataSP(a.criado_em))<=180).map(a=>/recurso especial (?:foi )?protocolado em (\d\d)[.\/](\d\d)[.\/](\d{4})/.exec(dsa(a.texto||""))).find(Boolean);
  if(rc) return {t:"Aguarda o julgamento do recurso especial", q:`desde ${rc[1]}/${rc[2]}/${rc[3]}`, por:"anotação do escritório"};
  // F1503 · em Pagamento sem ação, o que se sabe é a concessão pelo INSS
  if(fase==="pagamento" && deFora && !at){ const d = decisaoDoInss(k, meus); return d && d.resultado==="deferido" && dias(d.data)<=365 ? {t:"Benefício concedido", q:`em ${fmtBarra(d.data)}`, por:"decisão do INSS"} : null; }
  if(!at || dias(at.data)>(at.etapa==="em recurso" || tf==="conselho" && at.etapa!=="julgado" ? 1100 : 365)) return null;
  if(!at.passos.includes("Laudo juntado") && !(fase==="judicial" && at.etapa==="aguardando implantação") && feito(at.etapa, at.data)) return null;
  if(tf==="inss" && at.etapa==="perícia realizada" && dias(at.data)>45) return null;
  // F1503 · o recurso protocolado depois da decisão da Junta ou da Câmara: a anotação ou o próprio registro dizem se são embargos
  if(tf==="conselho" && at.etapa==="julgado" && meus.some(a=>dataSP(a.criado_em)>=at.data && /^(todo|app|pat)$/.test(a.origem||"") && (t=>/camara|\bcaj\b/.test(t) && /anul(ou|ar) o acordao da junta/.test(t) && !/anular o acordao da junta[^.]{0,40}conhecer do recurso/.test(t))(dsa(a.texto||"")))) return {t:"Acórdão da Junta anulado: aguarda o novo julgamento", q:`desde ${fmtBarra(at.data)}`, por:"acórdão da Câmara"};
  if(tf==="conselho" && at.etapa==="julgado"){ const e = notas.filter(a=>dataSP(a.criado_em)>=at.data && !/^\s*(etapa:|🧭|✎|🔎)/iu.test(a.texto||"")).map(a=>({d:dataSP(a.criado_em), m:/(?:apresentei|protocolei|opus|interpus|fiz) (?:os |o |novos? )*(embargos|recurso especial)/.exec(dsa(a.texto||""))})).find(x=>x.m);
    if(e) return {t:e.m[1]==="embargos" ? "Aguarda o julgamento dos embargos de declaração" : "Aguarda o julgamento do recurso especial", q:`desde ${fmtBarra(e.d)}`, por:"anotação do escritório"}; }
  if(tf==="conselho" && at.etapa==="recurso protocolado"){
    const dec = fs.filter(f=>f.etapa==="julgado" && f.data<=at.data).pop(), ds = dec ? notas.filter(a=>dataSP(a.criado_em)>=dec.data).map(a=>dsa(a.texto||"")) : [],
      emb = ds.some(t=>/(apresentei|protocolei|fiz|opus|opusemos|interpus|apresentad[oa]s?|protocolad[oa]s?|opost[oa]s?) (?:os |novos? )*embargos|embargos (de declaracao )?(foram )?(apresentad|protocolad|opost)/.test(t)) && !ds.some(t=>/(apresentei|protocolei|interpus|fiz) (?:o )?recurso especial|recurso especial .{0,40}protocolad/.test(t));
    if(emb) return {t:"Aguarda o julgamento dos embargos de declaração", q:`desde ${fmtBarra(at.data)}`, por:at.por.replace(/^pel[oa] /, "")}; }
  if(tf==="judicial" && at.etapa==="recebido"){ const mv = meus.filter(a=>a.origem==="pje").map(a=>({s:dsa(a.texto||""), d:dataDoMovimento(a).slice(0,10)})).filter(x=>x.d), pd = mv.filter(x=>/pedido de expedicao de (mandado de levantamento|alvara)/.test(x.s)).map(x=>x.d).sort().pop();
    if(pd && !mv.some(x=>x.d>=pd && /(mandado de levantamento|alvara)/.test(x.s) && !/pedido de expedicao/.test(x.s))) return {t:"Aguarda a expedição do mandado de levantamento", q:`pedida em ${fmtBarra(pd)}`, por:"movimento do tribunal"}; }
  // F1503 · cumprida a diligência, o recurso volta ao relator
  const volta = tf==="conselho" && at.etapa==="em diligência" && fs.filter(f=>f.passos.includes("Distribuído ao relator") && f.quando>at.quando).pop();
  const rp = tf==="conselho" && at.etapa==="em pauta" && meus.filter(a=>a.origem==="crps" && /retirado de pauta/.test(dsa(a.texto||"")) && dataSP(a.criado_em)>=at.data).map(a=>dataSP(a.criado_em)).sort().pop();
  if(rp) return {t:"Aguarda a nova inclusão em pauta", q:`retirado de pauta em ${fmtBarra(rp)}`, por:"e-Recursos"};
  if(volta) return {t:"Aguarda o julgamento do recurso", q:`desde ${fmtBarra(volta.data)}`, por:"retorno da diligência no e-Recursos"};
  const pauta = tf==="judicial" && at.etapa==="em recurso" && !at.passos.some(x=>/Acórdão/.test(x)) && meus.map(a=>({a, d:/^pje$/.test(a.origem||"") && /pauta/i.test(a.texto||"") && !/retirad/i.test(a.texto) ? dataDoMovimento(a).slice(0,10) : ""})).filter(x=>x.d && x.d>=at.data).map(x=>x.d).sort().pop();
  const adi = pauta && meus.filter(a=>a.origem==="pje" && /sessao[^—]{0,20}adiado|julgamento adiado/.test(dsa(a.texto||""))).map(a=>dataDoMovimento(a).slice(0,10)).filter(d=>d>=pauta).sort().pop();
  if(adi) return {t:"Aguarda a nova sessão de julgamento", q:`adiado em ${fmtBarra(adi)}`, por:"movimento do tribunal"};   // F1503
  if(pauta) return {t:"Aguarda a sessão de julgamento", q:`pauta publicada em ${fmtBarra(pauta)}`, por:"movimento do tribunal"};
  const rito = TRILHAS[ritoDe(k, tf==="peticao_inicial" ? "escritorio" : tf)].e.map(x=>lerEtapaTrilha(x)), ms = tf==="judicial" && (ritoDe(k, "judicial")==="ms" || meus.some(a=>a.origem==="pje" && /\bMSCiv\b/.test(a.texto||""))), rv = tf==="inss" && telasPat(k).filter(b=>/^PENDENTE/.test(b.status||"") && !ehRecursoPat(b)), temPer = !ms && !(rv && rv.length && rv.every(b=>/revis/i.test(b.nomeServico||""))) && /^B?(31|32|36|87|91|92|94)/.test(k.especie||"") && rito.some(e=>!e.op && /perícia/i.test(e.n)), P = n => at.passos.some(x=>n.test(x)),
    jaPer = fs.some(f=>f.passos.some(x=>/per[ií]cia|laudo/i.test(x)) || f.etapa==="perícia realizada"), rel = fs.some(f=>f.passos.includes("Distribuído ao relator") && f.data>=(fs.filter(x=>x.etapa==="julgado" && x.data<=at.data).map(x=>x.data).sort().pop() || "")),   // F1503 · a coleta do PAT pode ser posterior à distribuição
    dRel = rel && tf==="conselho" && fs.filter(f=>f.passos.includes("Distribuído ao relator") && f.data<=at.data).map(f=>f.data).sort().pop();
  if(dRel && at.etapa==="recurso protocolado") return {t:"Aguarda o julgamento do recurso", q:`desde ${fmtBarra(dRel)}`, por:"distribuição ao relator no e-Recursos"};
  const res = at.resultado || (tf==="inss" && at.etapa==="decidido" && ((decisaoDoInss(k, meus)||{}).resultado || k.resultado || despachoDoInss(meus, at.data)));
  let t = {inss:{"requerimento protocolado": temPer && !jaPer ? "Aguarda o agendamento da perícia" : "Aguarda a análise do INSS", "aguardando análise": temPer && !jaPer ? "Aguarda o agendamento da perícia" : "Aguarda a análise do INSS",
      "perícia realizada":"Aguarda o resultado da perícia", "em exigência":"Exigência do INSS a cumprir", decidido: res==="deferido" ? "Benefício concedido" : res==="indeferido" ? "Benefício indeferido" : "Requerimento decidido"},
    conselho:{"recurso protocolado":rel ? "Aguarda o julgamento do recurso" : "Aguarda a distribuição do recurso", "aguardando distribuição":rel ? "Aguarda o julgamento do recurso" : "Aguarda a distribuição ao relator",
      "em diligência":"Aguarda o cumprimento da diligência", "em pauta":"Aguarda o acórdão", julgado:"Recurso julgado"},
    peticao_inicial:{"a redigir":"Aguarda a petição inicial", redigida:"Aguarda a revisão da inicial", "a protocolar":"Aguarda o ajuizamento"},
    judicial:{"ação distribuída": temPer && !jaPer ? "Aguarda a designação da perícia" : "Aguarda a citação do INSS", "aguardando citação":"Aguarda a contestação do INSS",
      "contestação apresentada": temPer && !jaPer ? "Aguarda a designação da perícia" : "Aguarda a sentença", "perícia designada":"Aguarda a data da perícia", "perícia realizada":P(/laudo/i) ? "Aguarda a sentença, com laudo juntado" : "Aguarda o laudo pericial",
      "aguardando sentença":"Conclusos para sentença", "sentença publicada":"Sentença proferida", "em recurso":P(/Acórdão/) ? "Acórdão proferido" : meus.some(a=>a.origem==="pje" && /\bRemNecCiv\b/.test(a.texto||"")) ? "Aguarda o julgamento da remessa necessária" : "Aguarda o julgamento do recurso",
      "aguardando implantação": fase==="pagamento" ? "Aguarda a implantação do benefício" : "Trânsito em julgado", "benefício implantado":"Aguarda os cálculos dos atrasados",
      "aguardando RPV":P(/homologados/) ? "Aguarda a expedição da RPV" : /classe|evolu/i.test(at.por) ? "Aguarda o cumprimento da decisão pelo INSS" : "Aguarda a definição dos cálculos", "RPV expedida":/requisitórios? juntad/i.test(at.por) ? "Aguarda o pagamento da RPV ou do precatório" : /precat/i.test(at.por) ? "Aguarda o pagamento do precatório" : "Aguarda o pagamento da RPV", recebido:"Valores liberados"}}[tf][at.etapa];
  if(!t) return null;
  // F1502 · no mandado de segurança não há citação nem perícia: aguarda-se a liminar e, decidida, a sentença
  if(ms && /^(ação distribuída|aguardando citação|contestação apresentada)$/.test(at.etapa)) t = meus.some(a=>a.origem==="pje" && /(liminar|tutela).{0,40}\b(in)?(deferid|concedid)|\b(in|nao )?(concedid|deferid)\w* .{0,40}(liminar|tutela)/.test(dsa(a.texto||""))) ? "Aguarda a sentença" : "Aguarda a decisão sobre a liminar";
  const lim = ms && t==="Aguarda a sentença" && meus.filter(a=>a.origem==="pje" && /\b(nao concedida a medida liminar|(in)?deferi\w+ .{0,30}(liminar|tutela)|(nao )?concedid\w+ .{0,40}(liminar|tutela))/.test(dsa(a.texto||""))).map(a=>dataDoMovimento(a).slice(0,10)).sort()[0];
  if(lim && lim>at.data) return {t, q:`liminar decidida em ${fmtBarra(lim)}`, por:"movimento do tribunal"};
  // F1503 · a segurança concedida aguarda o cumprimento; a sentença anulada, a volta dos autos. A publicação do acórdão não é o dia dele
  const jm = tf==="judicial" && /^(sentença publicada|em recurso)$/.test(at.etapa) ? meus.map(a=>{ const m = a.origem==="pje" && RX_MOV_TRIB.exec(a.texto||""), g2 = m && /2º|turma|tribunal|recurs/i.test(m[1]||""); return m && {s:dsa(m[2]), d:dataDoMovimento(a).slice(0,10), ato:(atoDoTribunal(m[2], g2)||[])[0]}; }).filter(x=>x && x.d) : [];
  if(ms && at.etapa==="sentença publicada" && jm.some(x=>x.ato==="se" && /\bconcedid\S* .{0,30}seguranca/.test(x.s)) && !telasPat(k).some(b=>/^CONCLU/.test(b.status||"")) && !notas.some(a=>dataSP(a.criado_em)>=at.data && /inss (ja )?cumpriu|implantad|beneficio (foi )?(concedid|deferid|indeferid)|ordem cumprida/.test(dsa(a.texto||"")))) t = "Aguarda o cumprimento da segurança pelo INSS";
  const ac = t==="Acórdão proferido" && jm.filter(x=>x.ato==="ac" && x.d<=at.data && diasEntreIso(x.d, at.data)<=60).sort((a,b)=>a.d<b.d?-1:1).pop();
  if(ac) return {t:/(anulad|desconstituid)\S* .{0,12}sentenca|sentenca (anulad|desconstituid)/.test(ac.s) ? "Sentença anulada: aguarda a volta dos autos à vara" : t, q:`em ${fmtBarra(ac.d)}`, por:"movimento do tribunal"};
  const tj = t==="Trânsito em julgado" && /julgado em (\d\d\/\d\d\/\d{4})/i.exec(at.por); if(tj) return {t, q:`em ${tj[1]}`, por:at.por.replace(/^pel[oa] /, "")};
  if(t==="Aguarda o resultado da perícia" && /avalia/.test(at.por)) t = "Aguarda o resultado da avaliação social";
  const pz = at.etapa==="em exigência" && k.exigencia_prazo;
  return {t, q: pz ? `prazo até ${fmtBarra(k.exigencia_prazo)}` : at.col ? "" : `${/^(Aguarda|Conclusos)/.test(t) ? "desde" : "em"} ${fmtBarra(at.data)}`, por:at.por.replace(/^pel[oa] /, "")};
}
// a etapa que os fatos propõem: o fato mais novo da fase do caso. velha = contradiz a etapa marcada;
// mover = a fase que o fato pede (RPV → Pagamento). Só propõe: quem grava é o "Aceitar"
function propostaDeEtapa(k, ands){
  if(!k || k.fase==="encerrado" || ehPreCaso(k)) return null;
  const fase = faseDaEtapa(k); if(!fase || !GRAU_ETAPA[fase]) return null;
  const tf = (fase==="judicial" || fase==="pagamento") ? "judicial" : fase;
  const aceitas = etapasAceitas(fase), g = e => grauEtapa(fase, e);
  const fs = fatosDaEtapa(k, ands).filter(f => f.etapa && f.fase===tf && aceitas.includes(f.etapa))
    .sort((a,b) => a.quando<b.quando ? -1 : a.quando>b.quando ? 1 : g(a.etapa)-g(b.etapa));
  if(!fs.length) return null;
  let ult = fs[fs.length-1];
  if(ult.etapa==="decidido" && !ult.resultado){ const r = fs.filter(f=>f.etapa==="decidido" && f.resultado).pop(); if(r) ult = {...ult, resultado:r.resultado}; }
  const atual = k.etapa || null;
  if(ult.etapa===atual) return null;
  const fora = !!atual && !aceitas.includes(atual);
  if(atual && !fora){
    const apoio = fs.filter(f=>f.etapa===atual).pop();
    if(!(g(ult.etapa) > g(atual) || (apoio && apoio.quando < ult.quando))) return null;   // a equipe marcou depois ou adiante
  }
  return {...ult, mover:ult.mover && ult.mover!==fase ? ult.mover : null, velha:!!atual, fora};
}
// o resultado do INSS é o que o INSS decidiu: PAT, comunicação ou nota da decisão ANTES do recurso ou da ação
const RX_NOTA_DECISAO = /^\s*(?:\[decisao\]\s*)?(?:o\s+)?(?:inss\s*[·:\-]?\s*)?(?:o\s+)?(?:beneficio|requerimento|pedido)?\s*(?:foi\s+)?(indeferid[oa]|negad[oa]|concedid[oa]|deferid[oa])\b/;
// F1503 · o PAT diz apenas "Concluído"; o resultado está no despacho do servidor
function despachoDoInss(ands, dia){
  const m = ands.filter(a=>a.origem==="pat" && /^INSS · /.test(a.texto||"") && diasEntreIso(...[dataSP(a.criado_em), dia].sort())<=10).map(a=>/beneficio (?:de |foi )?(?:[a-z -]{0,60} )?(indeferido|concedido|deferido)\b/.exec(dsa(a.texto))).find(Boolean);
  return m ? m[1]==="indeferido" ? "indeferido" : "deferido" : null; }
// F1503 · a mesma nota traz a resposta depois da inicial do colega ("(A): Benefício concedido"): cada trecho é lido em separado
function notaDecisao(texto){
  for(const tx of String(texto||"").split(/\([A-ZÀ-Ü]{1,3}\):|\s-\s(?=Benef[ií]cio (?:foi )?(?:conced|indefer|negad))/)){ const m = dsa(tx).match(RX_NOTA_DECISAO); if(m) return {m, tx, neg:/^(indef|negad)/.test(m[1])}; }
  return null; }
function decisaoDoInss(k, ands){
  ands = ands || andsDoCaso(k);
  const fs = fatosDaEtapa(k, ands);
  const cons = iniciosDasFases(k).conselho.d;   // F1503 · o recurso só vem depois da decisão
  const corte = fs.filter(f=>f.fase!=="inss" && f.fase!=="peticao_inicial").map(f=>f.data).filter(d=>!(k.fase==="inss" && k.der>d)).concat(cons>(k.der||"") ? cons : []).sort()[0] || "9999-12-31";   // F236
  const dec = fs.filter(f=>f.fase==="inss" && f.etapa==="decidido" && f.data<=corte).sort((a,b)=>a.quando<b.quando?-1:a.quando>b.quando?1:0);
  const cc = dec.filter(f=>/carta do INSS/.test(f.por)).pop(), r = dec.filter(f=>f.resultado && !(cc && f.por==="pela decisão registrada no caso")).pop();   // F1503 · a carta vale mais que o dia do cadastro
  if(r) return {data:r.data, resultado:r.resultado, ...(r.col ? {apr:true} : {})};   // apr · a data é a da coleta ou a da anotação, e não a da decisão
  const notas = ands.filter(a=>a && a.caso_id===k.id && (a.origem==="todo"||a.origem==="app") && dataSP(a.criado_em)<=corte && !(k.der && k.der<corte && dataSP(a.criado_em)<k.der))   // F1502 · a decisão anterior à DER é de outro pedido
    .sort((a,b)=>String(b.criado_em).localeCompare(String(a.criado_em)));
  // F1503 · concedido e depois prorrogado: a conclusão do pedido é a primeira concessão
  const con = k.der ? notas.filter(a=>(notaDecisao(a.texto)||{}).neg===false) : [], pri = con[con.length-1];
  if(con.length>1 && notas.some(a=>a.criado_em>=pri.criado_em && a.criado_em<con[0].criado_em && /prorroga/.test(dsa(a.texto)))) notas.splice(0, notas.indexOf(pri));
  for(const a of notas){ const nd = notaDecisao(a.texto), m = nd && nd.m;
    if(!m) continue;
    // F236 · a data escrita na nota ("indeferido em 09.10.2026") vale mais que o dia da anotação, se não for depois dele
    const dm = nd.tx.match(/\b(?:em|de)\s+(\d{2})[\/.](\d{2})[\/.](\d{4})\b(?! (?:a|at[ée]) )/), dn = dataSP(a.criado_em), dd = !dm && /^[^.;]{0,30}\bdia (\d\d?)\b(?![\/.]\d)/.exec(dsa(nd.tx).slice(m[0].length)),   // F1503 · "indeferido na quarta-feira, dia 11"
      de = dm ? `${dm[3]}-${dm[2]}-${dm[1]}` : dd && +dd[1]<=+dn.slice(8) ? `${dn.slice(0,8)}${dd[1].padStart(2,"0")}` : null;
    const of = de && de<=dn ? null : dec.filter(f=>!f.col && f.data<=dn && diasEntreIso(f.data, dn)<=10).pop();   // F1503 · a nota diz o resultado; o PAT, o dia
    if(of) return {data:of.data, resultado:/^(indef|negad)/.test(m[1]) ? "indeferido" : "deferido"};
    return {data: de && de<=dn ? de : dn, resultado:/^(indef|negad)/.test(m[1]) ? "indeferido" : "deferido", ...(de && de<=dn ? {} : {apr:true, nota:true})}; }
  if(dec.length) return {data:dec[dec.length-1].data, resultado:null};
  if(k.resultado && k.decisao_em && corte!=="9999-12-31" && k.decisao_em<corte && !fs.some(f=>f.fase==="judicial" && /cumprimento/i.test(f.por) && f.data>=corte && diasEntreIso(corte, f.data)<=60))   // F1503 · a ação que já nasce como cumprimento tem no cadastro a data da sentença
    return {data:k.decisao_em, resultado:k.resultado};
  return null;
}
// F236 · "Aceitar": a etapa é o que o escritório DECLARA (F119); o clique grava pelo gravarEtapa (ou pelo
// andarEtapa, quando o fato pede outra fase, como a RPV expedida), com o andamento curto e o desfazer
async function aceitarEtapaProposta(casoId){
  const k = D.casoPorId.get(casoId); if(!k) return;
  const p = propostaDeEtapa(k, andsDoCaso(k));
  if(!p) return aviso("A etapa já está de acordo com os fatos oficiais");
  const antes = {etapa:k.etapa||null, trilha:k.trilha||null, resultado:k.resultado||null, decisao_em:k.decisao_em||null};
  let volta = null, falha = "";
  if(p.mover){
    const lista = (LISTAS_MOVER.find(([,f])=>f===p.mover)||[])[0];
    if(!lista || !await andarEtapa(casoId, lista, porDaProposta(p), p.etapa))
      return aviso("O caso não foi movido — use o Mover para…");
    volta = _desfazer;   // o desfazer que o andarEtapa acabou de armar
  } else {
    await gravarEtapa(casoId, p.etapa);
    if((k.etapa||null)!==p.etapa) return;   // não gravou: o gravarEtapa já avisou
    // a decisão do INSS aceita leva o resultado e a data, como a janela Decisão
    if(p.etapa==="decidido" && p.fase==="inss"){
      const c = {};
      if(p.resultado && (!k.resultado || (k.decisao_em||"") < p.data)) c.resultado = p.resultado;
      if(!k.decisao_em || k.decisao_em < p.data) c.decisao_em = p.data;
      if(Object.keys(c).length) try{ await patchCaso(k.id, c); Object.assign(k, c); }
        catch(e){ falha = ". Não foi possível gravar o resultado e a data da decisão: "+msgErro(e); }
    }
  }
  let andId = null;
  try{
    const [a] = await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({caso_id:k.id, autor_id:eu.id, texto:`Etapa: ${rotuloProposta(p)} (${porDaProposta(p)})`, publico:false})}) || [];
    if(a){ andId = a.id; a.andamentos_lidos = [{colaborador_id:eu.id}];
      if(Array.isArray(D._andsFicha) && clienteAberto===k.cliente_id) D._andsFicha.unshift(a); }
  }catch(e){}
  const repinta = () => { montarSidebar(); render(); if(clienteAberto) (p.mover ? abrirFicha(clienteAberto) : repintarFicha()); };
  repinta();
  avisoDesfazer(`Etapa: ${rotuloProposta(p)} ✔ — registrado no caso${falha}`, async () => {
    if(volta) await volta();
    else { Object.assign(k, antes); await patchCaso(k.id, antes).catch(()=>{}); }
    if(andId){ await api(`/rest/v1/andamentos?id=eq.${andId}`,{method:"DELETE"}).catch(()=>{});
      if(Array.isArray(D._andsFicha)) D._andsFicha = D._andsFicha.filter(x=>x.id!==andId); }
    repinta(); aviso("A etapa voltou como estava", false);
  });
}
// a marca que o portal lê para não publicar a etapa desatualizada (casos.trilha.velha)
async function marcarEtapaVelha(k, quer){
  const t = {...trilhaDe(k)};
  if(quer) t.velha = {...quer, em:hoje()}; else delete t.velha;
  try{ await patchCaso(k.id, {trilha:t}); k.trilha = t; }catch(e){}
}
const _velhaVista = new Set();
function sincronizarEtapaVelha(k, p){
  const m = trilhaDe(k).velha || null;
  const quer = p && p.velha && !p.fora ? {etapa:k.etapa, proposta:p.etapa, data:p.data} : null;
  if(quer ? (m && m.etapa===quer.etapa && m.proposta===quer.proposta) : (!m || m.etapa!==k.etapa)) return;
  const ch = `${k.id}|${k.etapa}|${quer?quer.proposta:""}`;
  if(_velhaVista.has(ch)) return; _velhaVista.add(ch);
  setTimeout(() => marcarEtapaVelha(k, quer), 0);
}
// o aviso ao lado da etapa (placa do v10 e cartão do clássico): "Sugestão: <etapa> (pelo <fato> de dd/mm) Aceitar"
const rotuloProposta = p => `${p.mover?`${NOME_FASE[p.mover]||p.mover} · `:""}${p.etapa}${p.etapa==="decidido"&&p.resultado?` · ${p.resultado}`:""}`;
function sugestaoEtapa(k, p){
  return `<span class="lc-jan et-sug">Sugestão: <b>${esc(rotuloProposta(p))}</b> (${esc(porDaProposta(p))})
    <button class="et-aceitar" onclick="aceitarEtapaProposta('${k.id}')" title="grava esta etapa, registra no caso e pode ser desfeito">Aceitar</button></span>`;
}
function avisoEtapa(k){
  const p = propostaDeEtapa(k, andsDoCaso(k));
  if(k.etapa && !etapasAceitas(faseDaEtapa(k)).includes(k.etapa)){
    const cat = Object.values(ETAPAS_POR_FASE).some(l=>l.includes(k.etapa));
    return `<small class="lc-jan et-velha" title="${cat?"o portal do cliente não publica etapa de outra fase":"etapa escrita à mão: não vai ao portal do cliente"}">${cat?"etapa de outra fase":"etapa fora do catálogo"}</small>${
      p ? sugestaoEtapa(k, p) : `<button class="lc-jan et-aceitar" onclick="escolherEtapa('${k.id}')" title="escolher a etapa"><span aria-hidden="true">Escolher</span><span class="sr-only">escolher a etapa</span></button>`}`;
  }
  // F980 · a decisão atualiza sozinha uma vez por sessão; desfeita, volta a ser só a sugestão com a marca para o portal
  const chDec = `dec|${k.id}|${k.etapa}|${p ? p.etapa : ""}`;
  if(etapaPorDecisao(p) && !_velhaVista.has(chDec)){
    _velhaVista.add(chDec);
    setTimeout(async () => { const f = await aplicarDecisaoNaEtapa(k, p); avisarDecisoesNaEtapa(f ? [f] : []); }, 0);
  } else sincronizarEtapaVelha(k, p);
  if(!p) return "";
  return `${p.velha?`<small class="lc-jan et-velha" title="um fato oficial mais novo diz outra coisa; o portal do cliente não publica a etapa desatualizada">etapa desatualizada</small>`:""}${sugestaoEtapa(k, p)}`;
}
// F236 · a etapa gravada que os fatos desmentem: a proposta com o que a memória tem ou, fora da ficha (as listas não têm os
// andamentos), a marca que a coleta e a ficha gravam para o portal (casos.trilha.velha). Devolve a sugestão, ou null
function etapaDesmentida(k){
  if(!k || !k.etapa || k.fase==="encerrado" || ehPreCaso(k)) return null;
  if(!etapasAceitas(faseDaEtapa(k)).includes(k.etapa))
    return Object.values(ETAPAS_POR_FASE).some(l=>l.includes(k.etapa)) ? {sug:"", outra:true} : null;   // a escrita à mão fica como está
  const p = propostaDeEtapa(k, andsDoCaso(k)); if(p && p.velha) return {sug:rotuloProposta(p)};
  const m = trilhaDe(k).velha; return m && m.etapa===k.etapa ? {sug:m.proposta||""} : null;
}
const etapaEstaVelha = k => !!k.etapa && (!etapasAceitas(faseDaEtapa(k)).includes(k.etapa) || !!etapaDesmentida(k));
// F236 · o selo da etapa na linha das listas por fase: a desmentida diz "(desatualizada)", com a sugestão no title, como a placa
function seloEtapaLista(k){
  const d = etapaDesmentida(k);
  const c = COR_FASE[faseDaTrilha(k)], cor = c ? ` ag-etapa" style="--fc:${c.c};--ff:${c.f};--ft:${c.t}` : "";
  return `<span class="ag-tipo${d?" ag-velha":""}${cor}" title="${d ? `etapa do caso, desatualizada${d.sug ? `: os fatos dizem ${esc(d.sug)}` : ", de outra fase"} — abra o caso para aceitar a sugestão` : "etapa do caso"}">${esc(k.etapa)}${d ? " (desatualizada)" : ""}</span>`;
}
// F236 · o clássico também vê e muda a etapa, que é o que o cliente lê no portal
function linhaEtapaClassica(k){
  if(!etapasDaFase(k).length) return "";
  return `<dl class="fx-grade"><div class="fx" style="grid-column:1/-1"><dt title="onde o caso está dentro da fase; é o que o portal mostra ao cliente">Etapa</dt>
    <dd class="fx-etapa">${k.etapa?esc(k.etapa):`<span class="fx-vazio">a definir</span>`}<button class="lapis" title="mudar a etapa do caso" onclick="escolherEtapa('${k.id}')">✎</button>${avisoEtapa(k)}</dd></div></dl>`;
}
// F236 · depois de uma coleta: a etapa contrariada por um fato novo ganha a marca para o portal não a
// publicar. A etapa em si não muda: quem a declara é o escritório, pelo "Aceitar" da placa
async function marcarEtapasVelhas(ids){
  const alvos = [...new Set((ids||[]).filter(Boolean))].map(id=>D.casoPorId.get(id))
    .filter(k => k && k.etapa && k.fase!=="encerrado" && !ehPreCaso(k));
  if(!alvos.length) return 0;
  const ands = [];
  try{ for(let i=0; i<alvos.length; i+=60) ands.push(...await todas("andamentos",
      `select=id,caso_id,texto,origem,origem_id,criado_em&origem=in.(pat,pje,crps)&caso_id=in.(${alvos.slice(i,i+60).map(k=>k.id).join(",")})`)); }
  catch(e){ return 0; }
  let n = 0; const feitos = [];
  for(const k of alvos){
    const p = propostaDeEtapa(k, ands), m = trilhaDe(k).velha;
    if(etapaPorDecisao(p)){ const f = await aplicarDecisaoNaEtapa(k, p); if(f){ feitos.push(f); n++; continue; } }
    if(p && p.velha && !p.fora && !(m && m.etapa===k.etapa && m.proposta===p.etapa)){
      await marcarEtapaVelha(k, {etapa:k.etapa, proposta:p.etapa, data:p.data}); n++; }
  }
  avisarDecisoesNaEtapa(feitos);
  return n;
}
// F980 · a decisão nova (INSS decidido, acórdão do CRPS, sentença) atualiza a etapa sozinha, com o andamento curto e o
// Desfazer (pedido do Paulo de 01.12.2026: "CRPS em pauta" ficava com o acórdão de 26/11, "perícia designada" com a sentença).
// O resto continua só como sugestão (F119): apenas a decisão é fato que não admite outra leitura da etapa.
const ETAPA_DECISAO = new Set(["decidido","julgado","sentença publicada"]);
const etapaPorDecisao = p => !!(p && p.velha && !p.fora && !p.mover && ETAPA_DECISAO.has(p.etapa));
async function aplicarDecisaoNaEtapa(k, p){
  const antes = {etapa:k.etapa||null, trilha:k.trilha||null, resultado:k.resultado||null, decisao_em:k.decisao_em||null};
  const tr = {...(trilhaSegueEtapa(k, p.etapa) || trilhaDe(k))}; delete tr.velha;
  const c = {etapa:p.etapa, trilha:tr};
  if(p.etapa==="decidido" && p.fase==="inss"){   // como o Aceitar: a decisão do INSS leva o resultado e a data
    if(p.resultado && (!k.resultado || (k.decisao_em||"") < p.data)) c.resultado = p.resultado;
    if(!k.decisao_em || k.decisao_em < p.data) c.decisao_em = p.data;
  }
  try{ await patchCaso(k.id, c); Object.assign(k, c); }catch(e){ return null; }
  let andId = null;
  try{ const [a] = await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({caso_id:k.id, autor_id:eu.id, texto:`Etapa: ${rotuloProposta(p)} (${porDaProposta(p)}; atualizada pela decisão)`, publico:false})}) || [];
    if(a){ andId = a.id; if(Array.isArray(D._andsFicha) && clienteAberto===k.cliente_id) D._andsFicha.unshift(a); } }catch(e){}
  return {k, antes, andId};
}
function avisarDecisoesNaEtapa(feitos, tit = "Etapa atualizada pela decisão"){
  if(!feitos.length) return;
  // F1551 · nem fecha o campo ou o menu que a pessoa acabou de abrir na ficha
  if(_desfazer || (clienteAberto && fichaOcupada())) return setTimeout(()=>avisarDecisoesNaEtapa(feitos, tit), 3000);   // F1546 · a etapa automática espera: não toma o Desfazer de quem acabou de agir
  montarSidebar(); render(); if(clienteAberto) repintarFicha();
  const quem = feitos.length===1 ? `“${feitos[0].k.etapa}”` : `${feitos.length} casos`;
  avisoDesfazer(`${tit}: ${quem}`, async () => {
    for(const f of feitos){
      Object.assign(f.k, f.antes); await patchCaso(f.k.id, f.antes).catch(()=>{});
      if(f.andId){ await api(`/rest/v1/andamentos?id=eq.${f.andId}`,{method:"DELETE"}).catch(()=>{});
        if(Array.isArray(D._andsFicha)) D._andsFicha = D._andsFicha.filter(x=>x.id!==f.andId); }
    }
    montarSidebar(); render(); if(clienteAberto) repintarFicha(); aviso("A etapa voltou como estava", false);
  }, 20000);
}
// F980 · as etapas já marcadas como desatualizadas por decisão (coletas anteriores) se atualizam ao abrir o CRM
function etapasPelaDecisao(){
  return marcarEtapasVelhas(D.casos.filter(k => ETAPA_DECISAO.has((trilhaDe(k).velha||{}).proposta)).map(k=>k.id));
}
function casosDoPlanoPat(pl){
  const ids = [...(pl.atualizar||[]), ...(pl.eventos||[]), ...(pl.comentarios||[]), ...(pl.atualizacoes||[])].map(x=>x.caso_id);
  for(const n of (pl.novos||[])){ const k = D.casos.find(x=>(x.protocolos||[]).some(y=>digitos(y)===digitos(n.protocolo))); if(k) ids.push(k.id); }
  return ids;
}
// as marcas da trilha na tela: as gravadas, as cumpridas pelos fatos oficiais (v, não gravadas) e a atual pela etapa do caso
function passoDaEtapa(k, ets, ms){
  const et = k.etapa || null;
  const iA = ms.findIndex(m => m.s==="a" && !m.v);
  if(iA>=0 && (!et || !PUB_TRILHA[ets[iA].n] || PUB_TRILHA[ets[iA].n]===et)) return iA;
  if(!et) return -1;
  const cand = ets.map((e,i)=>i).filter(i => PUB_TRILHA[ets[i].n]===et || ets[i].n.toLowerCase()===et.toLowerCase());
  if(!cand.length) return iA;
  // o passo atual é o primeiro da etapa ainda por cumprir depois do último cumprido (apelação feita → acórdão do TRF3)
  let ult = -1; cand.forEach((i,j) => { if(ms[i].s==="f") ult = j; });
  if(ult<0) return cand[0];
  const seguinte = cand.slice(ult+1).find(i => !ms[i].s && !ets[i].op);
  return seguinte!=null ? seguinte : cand[ult];
}
function marcasDaTrilha(k, ver, faseAt, rito, ets){
  const virt = {};
  for(const f of fatosDaEtapa(k, andsDoCaso(k))) if(f.fase===ver) for(const n of (f.passos||[]))
    if(!virt[n] || !f.col && f.data < (virt[n].d||"9")) virt[n] = {s:"f", d:f.col ? "" : f.data, v:1, por:f.por||""};   // cumprida na data do primeiro fato
  // indeferido: a prorrogação, a DCB e a carta de concessão não houve
  if(ver==="inss" && (decisaoDoInss(k)||{}).resultado==="indeferido")
    for(const n of ["Pedido de prorrogação","DCB","Carta de concessão"]) virt[n] = {s:"n", v:1};
  const ms = ets.map(e => { const q = marcaTrilha(k, rito, e.n), v = virt[e.n]; return q ? (v && v.d ? {...q, d:v.d} : q) : v || {}; });   // F1502 · a marca à mão guarda o dia do clique: vale a data do ato
  if(ver!==faseAt) return ms.map(m => m.s==="a" ? {...m, s:"f"} : m);
  let at = passoDaEtapa(k, ets, ms);
  // F236 · o destaque não fica atrás de passo já cumprido de etapa mais adiantada (a perícia agendada "agora" com a decisão
  // tomada, a sentença "agora" com a RPV expedida): enquanto ninguém aceita a sugestão, ele vai ao cumprido mais adiantado
  const fz = faseDaEtapa(k)==="pagamento" ? "judicial" : faseDaEtapa(k), g0 = k.etapa ? grauEtapa(fz, k.etapa) : -1;
  if(at>=0 && g0>=0){ let j = -1; ms.forEach((m,i)=>{ const w = PUB_TRILHA[ets[i].n]; if(i>at && m.s==="f" && w && grauEtapa(fz, w) > g0) j = i; }); if(j>at) at = j; }
  return ms.map((m,i) => i===at ? {...m, s:"a"} : m.s==="a" ? {...m, s:"f"} : m);
}
// uma etapa só na tela: a placa, o "Agora:" da trilha e a aba da fase leem a etapa do caso
function etapaAgora(k){
  if(k.etapa) return k.etapa;
  const f = faseDaTrilha(k); if(!f) return "";
  const r = ritoDe(k, f), e = TRILHAS[r].e.map(lerEtapaTrilha).find(x => (marcaTrilha(k, r, x.n)||{}).s==="a");
  return e ? e.n : "";
}

// o número do ☀️ na barra, como o To Do mostra: o que está marcado para HOJE
// — os adicionados ao dia, os casos que vencem hoje e as tarefas de hoje.
// Vencidas não entram: têm contador próprio dentro da tela, e somá-las aqui
// faria o número nunca zerar (zerar é justamente a recompensa do dia).
// F83 · o que já VENCEU e ainda cobra alguém: caso com prazo passado, tarefa
// de andamento com "lembrar em" passado, tarefa particular vencida. É o
// número que pinta o contador do Meu Dia de vermelho (tema v10).
function quantosVencidos(){
  const hj = hoje();
  // F236 · da pessoa, não do escritório; 11.92 · DAD-06: com o Meu Dia sem o que vence, o menu também não conta as vencidas
  if(temaV10()) return 0;   // F1190 · o Meu Dia não tem vencidas: elas ficam no Planejado (Paulo, 10.12.2026)
  const tfVenc = k => (D.tarefasPorCaso.get(k.id)||[]).some(t=>!t.concluida_em && t.lembrar_em && t.lembrar_em<hj);
  const vencK = ativos().filter(k=>(k.prazo && k.prazo<hj) || tfVenc(k)).length;
  const tVenc = (D.tarefas||[]).filter(t=>!t.concluida && t.prazo && t.prazo<hj && !passadaPorMim(t)).length
    + docsPreCasoComData().filter(t=>t.prazo<hj).length;   // F93
  return vencK + tVenc;
}
function quantosNoMeuDia(){
  if(temaV10()){ const hj=hoje();
    // F236 · o que a tela da pessoa mostra: os itens dela de hoje e o que ELA pôs no dia
    // F1437 · as linhas da lista: o que vence hoje e os atendimentos de hoje (o caso posto no dia já ganha Concluir em hoje)
    return (mdMostraVence() ? itensAgenda(eu.id).filter(i=>i.data===hj && contaNoDia(i, hj) && !cienteHoje(i)).length : 0)
      + atendimentosHoje(eu.id).length; }
  const casosDia = (D.meudia||[]).filter(m=>m.caso_id)
    .map(m=>D.casoPorId.get(m.caso_id)).filter(Boolean);
  const tfHoje = k => (D.tarefasPorCaso.get(k.id)||[]).some(t=>t.lembrar_em===hoje());
  const hojeK = ativos().filter(k=>(k.prazo===hoje() || tfHoje(k)) && !casosDia.includes(k));
  const tHoje = (D.tarefas||[]).filter(t=>!t.concluida && t.prazo===hoje() && !passadaPorMim(t));
  const lembHoje = (D.lembretes||[]).filter(l=>l.ativo!==false && l.proximo_em && l.proximo_em<=hoje()).length;
  return casosDia.length + hojeK.length + tHoje.length + lembHoje;
}

// ── biblioteca de ícones SVG do menu (espec. 5.3) ─────────────────────────
// Emoji como ícone desalinhava e rendia diferente em cada máquina. Cada
// entrada é o MIOLO do svg (stroke 1.8, viewBox 24, currentColor); a chave é
// o emoji EXATO que os rótulos usam — assim os rótulos ("☀️ Meu Dia")
// continuam a fonte única de verdade e o rotu() troca só a apresentação.
const SVG_MENU = {
  "🔖":'<path d="M6.5 3.5h11v17L12 16.5l-5.5 4v-17Z"/>',   // F448 · visão salva
  "☀️":'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>',
  "📣":'<path d="M3 10v4l11 5V5L3 10Z"/><path d="M14 8.5c2.6.6 4.2 1.8 4.2 3.5s-1.6 2.9-4.2 3.5M7 15.5V19a1.5 1.5 0 0 0 3 0v-2.2"/>',
  "📥":'<path d="M3.5 13.5h5l1.5 2.5h4l1.5-2.5h5"/><path d="M5.5 5.5h13l2 8v5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-5l2-8Z"/>',
  "📅":'<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 2.8V6M16 2.8V6"/>',
  // Planejado tem o dia MARCADO; Calendário (📅) é a folha limpa. Recolhido,
  // o menu mostra só o ícone: dois calendários idênticos, um logo abaixo do
  // outro, obrigavam a esperar o balão do nome para saber onde clicar.
  "🗓️":'<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 2.8V6M16 2.8V6"/><rect x="7" y="12.5" width="4" height="4" rx="1" fill="currentColor" stroke="none"/>',
  "🗓":'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>',
  "👤":'<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.4 3.6-5.2 7-5.2s6.2 1.8 7 5.2"/>',
  "👥":'<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.7-3 3-4.6 6-4.6s5.3 1.6 6 4.6"/><circle cx="16.5" cy="9" r="2.6"/><path d="M15.8 14.3c2.6.1 4.6 1.6 5.2 4.2"/>',
  "⭐":'<path d="m12 3.3 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.5l5.9-.8L12 3.3Z"/>',
  "🛒":'<path d="M3 4h2.4l2.2 10.5h10.2L20 7.5H6.4"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="16.5" cy="19" r="1.4"/>',   // F1532
  "📋":'<rect x="5" y="4.5" width="14" height="16" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 13.5h6M9 17h4"/>',
  "🔁":'<path d="M17.5 6.5H8a4 4 0 0 0-4 4v.5M6.5 17.5H16a4 4 0 0 0 4-4V13"/><path d="m14.5 3.5 3 3-3 3M9.5 20.5l-3-3 3-3"/>',
  "🧹":'<rect x="3.5" y="4" width="17" height="4.5" rx="1"/><path d="M5.5 8.5V18a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8.5M10 12.5h4"/>',
  // Escritório é gente com a mão levantada (era a mesma maleta de 💼 Vendas)
  "🙋":'<circle cx="11" cy="7.5" r="3"/><path d="M4.5 20.5c.6-3.2 2.9-5 6.5-5s5.9 1.8 6.5 5"/><path d="M17.5 10.5V4.2M20 6.5l-2.5-2.3-2.5 2.3"/>',
  "🌻":'<path d="M4 9.5 12 4l8 5.5M5.5 9.5V19M18.5 9.5V19M9 12v7M15 12v7M3.5 19.5h17"/>',
  "🖥":'<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/>',
  "👪":'<path d="M12 3.5v17M8 20.5h8M12 6H6.5L3 12.5h7L6.5 6M12 6h5.5L21 12.5h-7L17.5 6M3 12.5a3.5 3.5 0 0 0 7 0M14 12.5a3.5 3.5 0 0 0 7 0"/>',
  // Petições Iniciais é a lâmpada da peça que começa (era o mesmo documento
  // de 📄 Modelos — as duas listas aparecem juntas no trilho recolhido)
  "💡":'<path d="M9.3 17.5h5.4M10 20.5h4M12 3.5a5.5 5.5 0 0 0-3.2 10c.5.4.8 1 .8 1.6h4.8c0-.6.3-1.2.8-1.6A5.5 5.5 0 0 0 12 3.5Z"/>',
  "🙏":'<path d="M6.5 3.5h11M6.5 20.5h11M8 3.5v3.2a4 4 0 0 0 1.6 3.2L12 12l-2.4 2.1A4 4 0 0 0 8 17.3v3.2M16 3.5v3.2a4 4 0 0 1-1.6 3.2L12 12l2.4 2.1a4 4 0 0 1 1.6 3.2v3.2"/>',
  "🤖":'<path d="M12 3.5c.4 4.6 3.4 7.6 8 8-4.6.4-7.6 3.4-8 8-.4-4.6-3.4-7.6-8-8 4.6-.4 7.6-3.4 8-8Z"/>',
  "📄":'<path d="M13.5 3.5H7A1.8 1.8 0 0 0 5.2 5.3v13.4A1.8 1.8 0 0 0 7 20.5h10a1.8 1.8 0 0 0 1.8-1.8V8.8l-5.3-5.3Z"/><path d="M13.5 3.5V9h5.3M9 13.5h6M9 17h4"/>',
  "📌":'<path d="M9 3.5h6l-.8 6.2 2.8 3.3H7l2.8-3.3L9 3.5ZM12 13v7.5"/>',
  "💼":'<rect x="3.5" y="8" width="17" height="12" rx="2"/><path d="M9 8V5.8A1.8 1.8 0 0 1 10.8 4h2.4A1.8 1.8 0 0 1 15 5.8V8M3.5 13h17"/>',
  "💬":'<path d="M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.4-1.1A8.5 8.5 0 1 0 12 3.5Z"/>',
  "🤝":'<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.7-3 3-4.6 6-4.6s5.3 1.6 6 4.6"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 15.3c1.8.7 3 2.1 3.5 4.2"/>',
  "💰":'<circle cx="12" cy="12" r="8.5"/><path d="M12 6.5v11M14.8 8.7c-.6-.9-1.6-1.3-2.8-1.3-1.7 0-2.9.9-2.9 2.2 0 3.1 5.8 1.5 5.8 4.6 0 1.3-1.2 2.2-2.9 2.2-1.3 0-2.4-.5-3-1.5"/>',
  "🩺":'<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M12 7.5v9M7.5 12h9"/>',
  "📊":'<rect x="3.5" y="3.5" width="7.2" height="7.2" rx="1.5"/><rect x="13.3" y="3.5" width="7.2" height="7.2" rx="1.5"/><rect x="3.5" y="13.3" width="7.2" height="7.2" rx="1.5"/><rect x="13.3" y="13.3" width="7.2" height="7.2" rx="1.5"/>',
  "⚙️":'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.7M12 18.5v2.7M2.8 12h2.7M18.5 12h2.7M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M18.5 5.5l-1.9 1.9M7.4 16.6l-1.9 1.9"/>',
  "➕":'<path d="M12 5v14M5 12h14"/>',
  "🔍":'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  // F1508 · ícone no lugar do emoji que restava no menu e no Calendário (vídeo dos 11 indícios; Paulo, 27.12): o leitor de tela
  // lia o nome do desenho. Mesmo traço e grade de 24 dos demais.
  "🔎":'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8.5 11h5"/>',
  "📇":'<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16.2c.5-1.7 1.7-2.6 3.2-2.6s2.7.9 3.2 2.6M14.5 10h3.5M14.5 13.5h3.5"/>',
  "☕":'<path d="M4.5 9h11v5.5a4.5 4.5 0 0 1-4.5 4.5h-2a4.5 4.5 0 0 1-4.5-4.5V9Z"/><path d="M15.5 10.5h1.2a2.3 2.3 0 0 1 0 4.6h-1.4M8 3.5v2.5M11.5 3.5v2.5"/>',
  "💵":'<rect x="2.5" y="6.5" width="19" height="11" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',
  "📖":'<path d="M12 6.5c-1.8-1.4-4.5-2-8.5-2v13.5c4 0 6.7.6 8.5 2 1.8-1.4 4.5-2 8.5-2V4.5c-4 0-6.7.6-8.5 2Z"/><path d="M12 6.5v13.5"/>',
  "▦":'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 9.5v10"/>',
  "🔑":'<circle cx="8" cy="15" r="4"/><path d="m11 12 8.5-8.5M16.5 6.5l2.5 2.5M14.5 8.5l2 2"/>',
  "🔀":'<path d="M3.5 7h3.8c1.6 0 3 .8 3.9 2.1l2.6 3.8c.9 1.3 2.3 2.1 3.9 2.1h2.8M3.5 17h3.8c1.6 0 3-.8 3.9-2.1M13.8 9.1c.9-1.3 2.3-2.1 3.9-2.1h2.8M18 4.5 20.5 7 18 9.5M18 14.5l2.5 2.5-2.5 2.5"/>',
  "🎂":'<path d="M4.5 20.5v-7a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7M3 20.5h18M4.5 15.5c1.2 1 2.5 1 3.75 0s2.5-1 3.75 0 2.5 1 3.75 0 2.5-1 3.75 0M12 11.5V8M12 5.5c-.8-.8-.8-1.6 0-2.5.8.9.8 1.7 0 2.5Z"/>',
  "⚠":'<path d="M10.3 4.2 2.9 17.5a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z"/><path d="M12 9.5v4.5M12 17.2h.01"/>',
  "🧓":'<circle cx="11" cy="6.5" r="3"/><path d="M5.5 20.5c.4-4.4 2.4-7 5.5-7s5.1 2.6 5.5 7M17.5 13v7.5M17.5 13a1.8 1.8 0 0 1 3 0"/>',
  "⏳":'<path d="M6.5 3.5h11M6.5 20.5h11M8 3.5v3.2a4 4 0 0 0 1.6 3.2L12 12l-2.4 2.1A4 4 0 0 0 8 17.3v3.2M16 3.5v3.2a4 4 0 0 1-1.6 3.2L12 12l2.4 2.1a4 4 0 0 1 1.6 3.2v3.2"/>',
  "⏰":'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M4 5.5 6.5 3M20 5.5 17.5 3"/>',
};
const svgIc = (emoji, t=17) => SVG_MENU[emoji]
  ? `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${SVG_MENU[emoji]}</svg>`
  : null;

// título da lista (espec. 6.1): sempre azul-escuro, com o ícone SVG da lista
// à esquerda — a cor por lista fica só na pastilha do menu. O rótulo com
// emoji continua a fonte de verdade; aqui muda só a apresentação.
// F276 · a frase que explica a tela, embaixo do título, vira a dica do título (no passar do mouse): a tela abre só com o
// que se usa. Quando o subtítulo traz controles (o "Agrupar por" do Quadro), eles ficam e só a frase sai
function subtituloComoDica(){
  const sub = document.getElementById("sub-lista"), h = document.getElementById("titulo-lista"); if(!sub || !h) return;
  const ajustar = () => {
    const frase = !sub.children.length && sub.textContent.trim();
    sub.classList.toggle("sub-dica", !!frase); h.title = frase || ""; h.classList.toggle("dica-tit", !!frase);
    sub.querySelectorAll(":scope > span > .meio-sub").forEach(x=>{ h.title = x.textContent.trim(); h.classList.add("dica-tit"); x.hidden = true; });
  };
  new MutationObserver(ajustar).observe(sub, {childList:true, characterData:true, subtree:true}); ajustar();
}
// a mesma regra nas seções das telas do meio (as Configurações, sobretudo): o parágrafo de explicação logo abaixo de um título vira a dica
// dele. Fica à vista o que é conteúdo: o aviso de lista vazia ("Nenhum…", "Sem…", "Caixa vazia"), o que tem botão ou
// campo, a frase curta e o que está nas caixas de decisão (#modal), onde a explicação ajuda a escolher
const RX_VAZIO = /^(nenhum|nenhuma|sem |caixa vazia|ainda não)/i;
function frasesComoDica(raiz){
  // só nas telas do meio (Configurações e as visões): na ficha, o parágrafo abaixo do título costuma ser o dado do caso
  for(const x of (raiz||document).querySelectorAll("#conteudo-meio :is(h2,h3,h4,.secao) + p.meio-sub:not(.sub-dica)")){
    const h = x.previousElementSibling, t = x.textContent.trim().replace(/\s+/g, " ");
    if(x.closest("#modal") || t.length < 36 || RX_VAZIO.test(t) || x.querySelector("button,input,select,textarea,a,label")) continue;
    h.title = h.title ? `${h.title}\n${t}` : t; h.classList.add("dica-tit"); x.classList.add("sub-dica");
  }
}
function vigiarFrases(){
  let fila = 0;
  new MutationObserver(()=>{ if(!fila) fila = requestAnimationFrame(()=>{ fila = 0; frasesComoDica(); }); })
    .observe(document.body, {childList:true, subtree:true});
  frasesComoDica();
}
function iniciarDicas(){ subtituloComoDica(); vigiarFrases(); }
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", iniciarDicas); else iniciarDicas();
function tituloLista(rot){
  const h = document.getElementById("titulo-lista");
  // F144 · o que a agenda do v10 põe no topo sai ao trocar de tela
  const tx = document.getElementById("topo-extra"); if(tx) tx.innerHTML = "";
  const me = document.querySelector(".meio"); if(me) me.classList.remove("ag-v10","zap-v","lista-opc");
  document.getElementById("app")?.classList.remove("zap-conv-aberta");
  const i = rot.indexOf(" ");
  const ic = i>0 ? svgIc(rot.slice(0,i), 19) : null;
  if(ic) h.innerHTML = `<span class="ic${rot.startsWith("⭐") ? " ic-imp" : ""}" aria-hidden="true">${ic}</span><span class="h1-txt">${esc(rot.slice(i+1))}</span>`;
  else h.textContent = rot;
  // F1475 · no celular o título longo ("Aposentadorias futuras", "Extensões e Manuais") desce de corpo para caber inteiro na linha
  h.classList.toggle("tit-longo", rot.replace(/^\S+\s/, "").length > 16);
}

// F827 · o menu conta o mesmo que a aba Novas (pintarListaZap): minhas ou que cubro, abertas, com não lida, fora da IA
function contaZapResumo(zs){ return (zs||[]).filter(z=>z.status!=="resolvida" && !comIaZap(z) && z.nao_lidas>0
    && (z.atendente_id===eu.id || cobrindoZap(z))).length; }
// F1070 · os números do Microsoft To Do, gravados pela sincronização (config_app todo_contagem) e pela rotina do
// computador do escritório (todo_meu_dia, todo_atribuicoes). null = sem o número do To Do: vale o do CRM.
function todoCfg(ch){ try{ return JSON.parse(D.config.get(ch)||"null"); }catch(e){ return null; } }
function contTodo(id){
  if(!emTransicaoTodo()) return null;   // AGD-04 · depois da transição o menu conta o CRM
  if(telasNovas() && ["meudia","minhas","planejado"].includes(id)) return null;   // F1574 · estas três telas já contam o CRM
  if(id==="meudia"){ const m=todoCfg("todo_meu_dia"); return m && m.dia===hoje() && Array.isArray(m.ids) ? m.ids.length : null; }
  if(id==="minhas") return D.atrTodo ? new Set(D.atrTodo.map(x=>x.todo_task_id)).size : null;
  const c = todoCfg("todo_contagem"); if(!c) return null;
  if(id==="importante" || id==="planejado") return c[id] ?? null;
  if(id.startsWith("lista:")) return c.listas && id.slice(6) in c.listas ? c.listas[id.slice(6)] : null;
  const f = id.startsWith("fase:") ? id.slice(5) : null;
  const l = f==="prazo" ? "🗓 Tarefas com Prazo" : f==="marcos" ? "☕ Marcos" : LISTA_DA_FASE[f];
  return l && c.listas && l in c.listas ? c.listas[l] : null;
}
// o número do To Do e, se o CRM contar outro, o aviso ≠ com os dois no título
function contadorTodo(id, nCrm){
  const t = contTodo(id);
  if(t==null) return nCrm ? `<span class="cont">${nCrm}</span>` : "";
  // F1424 · o Importante e o Meu Dia (F1437) contam as linhas da própria tela; o número do To Do fica no título
  if(id==="importante" || id==="meudia") return nCrm ? `<span class="cont" title="${esc(`${nCrm} na lista · ${t} no Microsoft To Do`)}">${nCrm}</span>` : "";
  // Importante e Atribuídas a mim contam outra coisa no CRM (estrela do CRM, casos): o número dele vai ao título, sem ≠
  const proprio = {importante:"com estrela do CRM", minhas:"casos atribuídos no CRM"}[id];
  const dif = !proprio && (nCrm||0)!==t ? `<span class="div-todo" title="${esc(`Divergência. To Do: ${t} · CRM: ${nCrm||0}`)}">≠</span>` : "";
  return `<span class="cont" title="${esc(`${t} no Microsoft To Do${proprio ? ` · ${nCrm||0} ${proprio}` : ""}`)}">${t}</span>${dif}`;
}
// F1328 · as 8 telas do colaborador à vista no menu; as demais ficam em "Mais visões"
const MENU_COLAB_VISTA = ["meudia","importante","clientes","novidades","planejado","agendaq","whatsapp"];
// F1480 · os mesmos quatro grupos para todos os perfis; o que o perfil não tem simplesmente não aparece.
// Os itens já montados acima só mudam de lugar (contador, título e clique seguem os mesmos).
const MENU_GRUPOS = [
  ["Meu trabalho", ["meudia","importante","minhas","particulares","insumos","novidades"]],
  ["Agenda e atendimento", ["agendaq","planejado","whatsapp","clientes","contatos"]],
  ["Listas do escritório", ["fase:prazo","fase:escritorio","fase:inss","fase:conselho","fase:judicial","fase:peticao_inicial","fase:aposentadoria_futura","contribuicoes","fase:marcos","fase:pagamento"]],
  ["", ["extensoes"]],
];
function agruparMenu(){
  const nav = document.getElementById("grupo-dinamicas").closest("nav") || document;
  const itens = new Map();
  nav.querySelectorAll(".lista-item[data-v]").forEach(el=>{ if(!itens.has(el.dataset.v)) itens.set(el.dataset.v, el); });
  const din = document.getElementById("grupo-dinamicas");
  din.classList.add("agrupado");
  din.innerHTML = MENU_GRUPOS.map(([tit, ids])=>{
    const els = ids.map(id=>itens.get(id)).filter(Boolean);
    return els.length ? `<div class="grupo-sub"${tit==="Listas do escritório"?' id="grupo-listas-esc"':""}>${tit?`<h3>${tit}</h3>`:""}${els.map(e=>e.outerHTML).join("")}</div>` : "";
  }).join("");
  MENU_GRUPOS.forEach(([,ids])=>ids.forEach(id=>{ const e=itens.get(id); if(e && e.isConnected && !din.contains(e)) e.remove(); }));
  // o que sobrar nas Listas do escritório (Checagem manual, Movidos no CRM) entra no fim das listas
  const fases = document.getElementById("grupo-fases"), resto = fases.innerHTML.trim();
  const gL = document.getElementById("grupo-listas-esc");
  if(resto && gL) gL.insertAdjacentHTML("beforeend", resto);
  fases.innerHTML = ""; fases.parentElement.hidden = true;
  const mc = document.getElementById("grupo-mais-colab"); if(mc) mc.remove();   // colaborador: tudo à vista, sem "Mais"
  // titular: o "Mais visões" segue com as telas de gestão; recontar o que ficou nele
  const b = document.getElementById("btn-mais-visoes");
  if(b){ const n = b.parentElement.querySelectorAll(".mais-lista .lista-item").length;
    if(!n) b.parentElement.innerHTML = "";
    else if(b.getAttribute("aria-expanded")==="false"){ b.querySelector(".txt").textContent = `Mais ${n} visões`; b.setAttribute("aria-label", `Mais ${n} visões`); } }
}
function montarSidebar(){
  document.getElementById("grupo-fases").parentElement.hidden = false;   // F1480 · o agrupamento do v10 esconde; o clássico mostra
  const din = [
    ["meudia","☀️ Meu Dia", quantosNoMeuDia()],
    // F999 · logo abaixo do Meu Dia (pedido do Paulo, 02.12.2026)
    ["importante","⭐ Importante", importanteContagem()],   // F1424 · a mesma conta das linhas da tela
    ["novidades","📣 Novidades", novidades().length],
    // F124 · o mesmo que a tela mostra: caso, tarefa e lembrete com data
    ["planejado","🗓️ Planejado", quantosNoPlanejado()],
    // F151 · a ocupação da próxima quarta ("9/14"), quando a agenda está ligada
    ["agendaq","📅 Agenda", contadorAgenda()],
    ["minhas",ltRotMinhas(), ativos().filter(k=>(D.atrDoCaso.get(k.id)||[]).includes(eu.id)
        || (D.tarefasPorCaso.get(k.id)||[]).some(t=>t.colaborador_id===eu.id)).length],
    ["particulares","📋 Minhas Tarefas", "🔒"],
    ["insumos","🛒 Insumos", contaInsumos()||null],   // F1532
    ["acervo","🧹 Cuidar do acervo", quantosNoAcervo()],
    ["extensoes","📖 Manuais", null],   // F1019 · downloads e manuais (docs/crm/extensoes.json); F1478 · as extensões moram dentro dos Manuais (Paulo, 25.12)
  ];
  // rótulo = "☀️ Meu Dia" -> ícone + texto separados (o texto some no menu recolhido)
  // ícone e texto em CÉLULAS SEPARADAS. Recolhido, só o ícone fica — e ele
  // precisa poder crescer sozinho. Aberto, a célula de largura fixa alinha
  // todos os rótulos na mesma coluna: emoji não têm a mesma largura, e sem
  // isso "Menções" e "Calendário" começavam em pontos diferentes.
  const rotu = rot => { const i=rot.indexOf(" ");
    const em=rot.slice(0,i);
    return `<span class="rotulo"><span class="ic" aria-hidden="true">${svgIc(em)||em}</span>`
         + `<span class="txt">${esc(rot.slice(i+1))}</span></span>`; };
  // o nome sem o emoji: é ele que o leitor de tela anuncia e que a etiqueta
  // do menu recolhido mostra
  const soTexto = rot => esc(rot.slice(rot.indexOf(" ")+1));
  // contador só quando há o que contar: uma coluna de zeros não informa nada,
  // e faz o número que importa (Menções 3) se perder no meio deles
  const nVenc = quantosVencidos();   // F83 · vencidas pintam o contador do Meu Dia
  document.getElementById("grupo-dinamicas").innerHTML = din.map(([id,rot,n])=>
    `<div class="lista-item" role="button" tabindex="0" data-v="${id}" aria-label="${soTexto(rot)}">${rotu(rot)}`+
    (n==="🔒"?`<span class="priv">só você</span>`
      :id==="minhas" && telasNovas() ? ltNumMenu()
      // Meu Dia com vencidas e nada de hoje: o contador mostra as vencidas (em
      // vermelho no tema v10), porque prazo passado é o que mais cobra alguém
      :(id==="meudia"&&nVenc)?`<span class="cont venc" title="${nVenc} vencida${nVenc>1?"s":""}">${n||nVenc}</span>`
      :n?`<span class="cont">${n}</span>`:"")+`</div>`).join("");
  if(visaoColab()){
    // F131 · ordem do Paulo: Minhas Tarefas e Organizacional entram nas
    // Listas do escritório, antes das fases; Visões some inteira
    // F220 · as listas e as fases dependem do cargo (listasDoColab)
    const pode = listasDoColab();
    const maisColab = [];
    const fasesColab = ["prazo","escritorio","inss","conselho","judicial","peticao_inicial","aposentadoria_futura","marcos"].filter(f=>pode.includes("fase:"+f));
    // F187 · o WhatsApp mora em Visões (que some para o colaborador): aqui ele
    // entra nas listas, porque é onde o atendente trabalha
    document.getElementById("grupo-dinamicas").innerHTML = [...din, ["whatsapp","💬 WhatsApp", (D.zapResumo||0) || null],
        ["clientes","👥 Clientes", (D.clientes||[]).filter(c=>c.nome && ehClienteDaLista(c)).length],
        ["contatos","📇 Contatos", (D.clientes||[]).filter(ehContato).length||null]]   // F250 · a lista de todos os clientes (nível 0)
      .filter(([id])=>pode.includes(id) && !["particulares","rotinas","insumos"].includes(id))
      // F1328 · lote G4 (NAV-07/16, VIS-31; Paulo, 15.12): até 8 telas à vista; Clientes e Importante sempre; o resto vai ao "Mais"
      .filter(([id])=>{ const v=MENU_COLAB_VISTA.includes(id) || (id==="minhas" && telasNovas()); if(!v) maisColab.push(id); return v; })
      .map(([id,rot,n])=>`<div class="lista-item" role="button" tabindex="0" data-v="${id}" aria-label="${soTexto(rot)}">${rotu(rot)}${
        id==="minhas" && telasNovas() ? ltNumMenu() : (id==="meudia"&&nVenc)?`<span class="cont venc" title="${nVenc} vencida${nVenc>1?"s":""} · ${n||0} hoje">${n?`${nVenc} · ${n}`:nVenc}</span>`:n?`<span class="cont">${n}</span>`:""}</div>`).join("");   // F236 · vencidas · hoje, como a tela
    document.getElementById("grupo-fases").innerHTML =
      din.filter(([id])=>["particulares","rotinas","insumos"].includes(id) && (id!=="insumos" || pode.includes(id)) && !(soLeitura() && !pode.includes(id))).map(([id,rot,n])=>
        `<div class="lista-item" role="button" tabindex="0" data-v="${id}" aria-label="${soTexto(rot)}">${rotu(rot)}${n==="🔒"?`<span class="priv">só você</span>`:n?`<span class="cont">${n}</span>`:""}</div>`).join("")
      + fasesColab.map(f=>{ const rot=(FASES.find(x=>x[0]===f)||[f, f==="marcos" ? "☕ Marcos" : "🙏 Aposentadorias futuras"])[1];
          const cl = f==="aposentadoria_futura" ? {n:cardsApos().length, tit:""} : contagemDaLista(f), n = cl.n;
          return `<div class="lista-item" role="button" tabindex="0" data-v="fase:${f}" aria-label="${soTexto(rot)}">${rotu(rot)}${n?`<span class="cont"${cl.tit?` title="${esc(cl.tit)}"`:""}>${n}</span>`:""}</div>`
            + (f==="aposentadoria_futura" ? itemContrib(rotu) : ""); }).join("");
    document.getElementById("grupo-visoes").innerHTML = "";
    document.getElementById("grupo-visoes").parentElement.style.display = "none";
    window._maisColab = [...din, ["whatsapp","💬 WhatsApp",null],
        ["contatos","📇 Contatos", (D.clientes||[]).filter(ehContato).length||null]].filter(([id])=>maisColab.includes(id));
  } else {
  document.getElementById("grupo-visoes").parentElement.style.display = "";
  document.getElementById("grupo-fases").innerHTML = ordemDasFases().map(([f,rot])=>{   // F867 · Tarefas com Prazo volta ao menu (Paulo, 29.11.2026); segue também no Planejado
    const {n, tit} = contagemDaLista(f);
    return `<div class="lista-item" role="button" tabindex="0" data-v="fase:${f}" aria-label="${soTexto(rot)}">${rotu(rot)}${contTodo("fase:"+f)!=null ? contadorTodo("fase:"+f, n) : n?`<span class="cont"${tit?` title="${esc(tit)}"`:""}>${n}</span>`:""}</div>`
      + (f==="aposentadoria_futura" ? itemContrib(rotu) : "");
  }).join("")
  // F68 · os casos de acompanhamento MANUAL têm a lista própria de checagem
  + (m=>`<div class="lista-item" role="button" tabindex="0" data-v="checagem" aria-label="Checagem manual">${
      rotu("🔎 Checagem manual")}${m?`<span class="cont">${m}</span>`:""}</div>`)(
      ativos().filter(k=>k.acompanhamento==="manual").length);
  // F1070 · Pagamentos e Marcos também na barra antiga (as mesmas listas do To Do nos dois temas)
  document.getElementById("grupo-fases").innerHTML += [["pagamento","💵 Pagamentos"],["marcos","☕ Marcos"]].map(([f,rot])=>
    `<div class="lista-item" role="button" tabindex="0" data-v="fase:${f}" aria-label="${soTexto(rot)}">${rotu(rot)}${contadorTodo("fase:"+f, casosDaFase(f).length)}</div>`).join("");
  // F857 · relatório de divergência: só aparece quando há caso movido no CRM que o To Do ainda não acompanhou
  { const nm = casosDaFase("movidos").length;
    if(nm) document.getElementById("grupo-fases").innerHTML += `<div class="lista-item" role="button" tabindex="0" data-v="fase:movidos" aria-label="Movidos no CRM">${
      rotu("🔀 Movidos no CRM")}<span class="cont">${nm}</span></div>`; }
  document.getElementById("grupo-visoes").innerHTML = [
    // ⚖️ F48 — o coração do escritório: o número é o que exige ação, clientes
    // cuja análise mais recente diz que o direito JÁ chegou
    // a lista de todos os clientes (F250) também na visão do titular, e não só na do colaborador
    ["clientes","👥 Clientes", (D.clientes||[]).filter(c=>c.nome && ehClienteDaLista(c)).length],
    ["contatos","📇 Contatos", (D.clientes||[]).filter(ehContato).length||null],   // F586
    ["claude","🤖 Claude", D.sugestoes.length],
    ["docmodelos","📄 Modelos", D.docModelos.length],
    ["quadro","📌 Quadro", null],
    ["tabela","▦ Tabela", null],
    ["periciasaviso","🩺 Avisos de perícia", periciasDoAviso().length||null],   // F549
    ["sugestoesdia","💡 Sugestões do dia", null],   // F574
    // F132 · os Quadros 1, 2 e 3 saíram do menu: o "Agrupar por" do 📌 Quadro faz o mesmo numa tela só (F255)
    ["vendas","💼 Vendas", D.leads.filter(l=>!["fechado","perdido"].includes(l.etapa)).length],
    // o número que aparece é o que exige ação: não lida ou sem dono
    ["whatsapp","💬 WhatsApp", (D.zapResumo||0) || null],
    ["parcerias","🤝 Parcerias", ativos().filter(k=>k.parceria).length||null],
    ["marketing","📣 Marketing", null],
    // F236 · o número de 💰 Recebimentos é o dinheiro vencido (antes contava os casos da fase Pagamentos)
    ["recebimentos","💰 Honorários", (D.pagamentos||[]).filter(p=>p.status==="aberto" && p.vencimento && p.vencimento<hoje() && !pgSemValor(p) && !valorSuspeito(p) && natPgto(p)!=="exito").length || null],
    ["dashboard","📊 Dashboard", null],
    ["patinss","📥 Importar do INSS", null],
    ...(souAdmin() ? [["portais","🔑 Portais", null], ["config","⚙️ Configurações", null]] : []),
  ].map(([id,rot,n])=>`<div class="lista-item" role="button" tabindex="0" data-v="${id}" aria-label="${soTexto(rot)}">${rotu(rot)}${n?`<span class="cont">${n}</span>`:""}</div>`).join("");
  }
  // F144 · a barra do visual novo, como no mock do Paulo (27.09.2026): HOJE
  // com as quatro telas do dia, as seis listas do escritório e duas visões à
  // mostra; todo o resto mora em "Mais N visões", que abre no clique
  const gm = document.getElementById("grupo-mais");
  gm.innerHTML = "";
  if(temaV10() && !visaoColab()){
    const item = (id,rot,n,extra="") => `<div class="lista-item" role="button" tabindex="0" data-v="${id}" aria-label="${soTexto(rot)}">${rotu(rot)}${
      extra || contadorTodo(id, n)}</div>`;   // F1070
    const nMd = quantosNoMeuDia();
    const dd = Object.fromEntries(din.map(x=>[x[0],x]));
    document.getElementById("grupo-dinamicas").innerHTML =
      item("meudia","☀️ Meu Dia",nMd, false   // F1437 · o número é o da lista; o do To Do saiu
          ? `<span class="cont" title="${esc(`${contTodo("meudia")} no Meu Dia do To Do · ${nMd} de hoje no CRM`)}">${contTodo("meudia")}</span>${nVenc?`<span class="div-todo" title="${nVenc} vencida${nVenc>1?"s":""} pelo prazo">${nVenc}</span>`:""}`
          : nVenc?`<span class="cont venc" title="${nVenc} vencida${nVenc>1?"s":""} · ${nMd} hoje">${nVenc}${nMd?` · ${nMd}`:""}</span>`:"")
      + item("importante",dd.importante[1],dd.importante[2])
      // F236 · as Novidades saem do "Mais": é por elas que os prazos e as perícias entram no escritório
      + ((ns, np)=>item("novidades","📣 Novidades", ns.length, np ? `<span class="cont venc" title="${np} pede${np>1?"m":""} ação (perícia, audiência ou julgamento a agendar) · ${ns.length} ao todo">${np} · ${ns.length}</span>` : ""))(novidades(), novidades().filter(a=>novPede(a)).length)   // F236 · o que pede ação à frente do total
      + item("planejado","🗓️ Planejado",dd.planejado[2])
      + item("agendaq","📅 Agenda",dd.agendaq[2])
      + item("minhas",ltRotMinhas(),telasNovas() ? 0 : dd.minhas[2],telasNovas() ? ltNumMenu() : "")
      + item("insumos","🛒 Insumos",dd.insumos[2]);   // F1532
    const visiveis = ["prazo","escritorio","inss","conselho","judicial","peticao_inicial","aposentadoria_futura"];
    const rotV = {};   // F236 · os nomes das listas são os mesmos para todos (os da barra do colaborador)
    const nFase = f => f==="aposentadoria_futura" ? cardsApos().length : contagemDaLista(f).n;   // F218, F982
    document.getElementById("grupo-fases").innerHTML = ordemDasFases().filter(([f])=>visiveis.includes(f))
      .map(([f,rot])=>item("fase:"+f, rotV[f]||rot, nFase(f)) + (f==="aposentadoria_futura" ? itemContrib(rotu) : "")).join("");   // F602
    // F1070 · as listas do To Do que faltavam no menu, com o número dele: Pagamentos, Marcos e Tarefas (esta abre as Minhas Tarefas)
    document.getElementById("grupo-fases").innerHTML += item("fase:pagamento","💵 Pagamentos",casosDaFase("pagamento").length)
      + item("fase:marcos","☕ Marcos",casosDaFase("marcos").length)
      + (contTodo("lista:Tarefas")!=null ? item("particulares","📋 Minhas Tarefas",null,contadorTodo("lista:Tarefas",contTodo("lista:Tarefas"))) : "");
    // o que já estava montado em Visões vai inteiro para o "Mais", menos as duas da vista
    const vis = document.getElementById("grupo-visoes");
    const tmp = document.createElement("div"); tmp.innerHTML = vis.innerHTML;
    const tira = id => { const el=tmp.querySelector(`[data-v="${id}"]`); if(el) el.remove(); return el; };
    tira("clientes"); tira("direito"); tira("agenda");
    // F236 · o Importar fica à vista de quem aplica, com o número de coletas esperando
    vis.innerHTML = item("clientes","👥 Clientes",(D.clientes||[]).filter(c=>c.nome && ehClienteDaLista(c)).length)   // à vista do titular, e não no "Mais"
      ;   // F1328 · Análise de Direito foi ao "Mais" (8 telas à vista)   // F420 · o Importar saiu da vista e perdeu o contador: as coletas entram sozinhas e o que pede escolha vai às Novidades
    const mais = ["particulares","acervo","extensoes"].map(id=>{ const x=dd[id];
        return item(id,x[1],x[2]==="🔒"?null:x[2], x[2]==="🔒"?`<span class="priv">só você</span>`:""); }).join("")
      + item("checagem","🔎 Checagem manual",ativos().filter(k=>k.acompanhamento==="manual").length)
      + tmp.innerHTML;
    montarMais(gm, mais);
    document.getElementById("busca").placeholder = "Nome, CPF, processo";
  } else if(visaoColab() && (window._maisColab||[]).length){
    // o grupo Visões some para o colaborador: o "Mais" entra logo abaixo das telas dele
    const alvo = document.createElement("div"); alvo.id="grupo-mais-colab";
    document.getElementById("grupo-dinamicas").appendChild(alvo);
    montarMais(alvo, window._maisColab.map(([id,rot,n])=>`<div class="lista-item" role="button" tabindex="0" data-v="${id}" aria-label="${soTexto(rot)}">${rotu(rot)}${
      n==="🔒"?`<span class="priv">só você</span>`:n?`<span class="cont">${n}</span>`:""}</div>`).join(""));
  }
  function montarMais(gm, mais){
    const nMais = (mais.match(/class="lista-item"/g)||[]).length;
    const dentro = mais.includes(`data-v="${visao}"`);
    const aberto = dentro || ler("crm_mais_visoes")==="1";
    gm.innerHTML = `<button class="mais-visoes" id="btn-mais-visoes" aria-expanded="${aberto}" aria-label="${aberto?"Menos visões":`Mais ${nMais} visões`}"><span class="txt">${
      aberto?"Menos visões":`Mais ${nMais} visões`}</span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${aberto?"m6 15 6-6 6 6":"m6 9 6 6 6-6"}"/></svg></button>`
      + `<div class="mais-lista"${aberto?"":" hidden"}>${mais}</div>`;
    document.getElementById("btn-mais-visoes").onclick=()=>{ guardar("crm_mais_visoes", aberto?"0":"1"); montarSidebar(); };
  }
  if(temaV10()) agruparMenu();   // F1480 · grupos do menu iguais para todos (Paulo aprovou o print, 25.12)
  if(temaV10()) montarConta();   // também na visão do colaborador (nível 0 e 1), senão o menu da conta não abre
  const bVer=document.getElementById("btn-vercomo");
  if(bVer){ bVer.style.display = souAdmin() ? "" : "none"; bVer.classList.toggle("on", visaoColab());
    bVer.textContent = visaoColab() ? "Voltar" : "Ver como colaborador"; }
  const bNv=document.getElementById("btn-niveis"); if(bNv){ bNv.style.display = souAdmin() ? "" : "none";   // F249
    if(!emTransicaoTodo()) bNv.title = "o nível de cada colaborador e a onda dos recursos"; }
  aplicarNivel();
  document.getElementById("u-papel").textContent = visaoColab() && souAdmin() ? "visão do colaborador"
    : (eu.papel === "admin" ? "administrador" : eu.setor || "equipe");
  const bSom=document.getElementById("btn-som");
  const sinoSvg = on => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 10a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10ZM10 19a2 2 0 0 0 4 0"/>${on?"":'<path d="M4.5 4.5 19.5 19.5"/>'}</svg>`;
  bSom.innerHTML = sinoSvg(somLigado());
  bSom.onclick=()=>{
    guardar("crm_som", somLigado()?"off":"on");
    bSom.innerHTML = sinoSvg(somLigado());
    if(somLigado()) plim();
    aviso(somLigado()?"Som ligado":"Som desligado", false);
  };
  // o cadastro já com ficha continua de onde parou; sem ficha, recomeça limpo
  document.getElementById("btn-novo-cli").onclick=()=>{ if(!_ncl.id) _ncl = {etapa:1, id:null}; irNovoCliente(); };
  { const vs = visoesSalvas(), g = document.getElementById("grupo-salvas");
    if(g){ g.parentElement.hidden = !vs.length;
      g.innerHTML = vs.map(v=>`<div class="lista-item${_salvaAtiva===v.id && visao===v.visao ? " salva-on" : ""}" role="button" tabindex="0" data-v="salva:${v.id}" data-salva="${v.id}" aria-label="${esc(v.nome)}"><span class="rotulo"><span class="ic" aria-hidden="true">${svgIc("🔖")}</span><span class="txt">${esc(v.nome)}</span></span></div>`).join(""); } }
  document.querySelectorAll(".lista-item").forEach(el=>{
    el.onclick=()=>{
      if(el.dataset.salva) return abrirVisaoSalva(el.dataset.salva);
      _salvaAtiva = null;
      document.querySelectorAll(".lista-item").forEach(i=>i.classList.remove("ativa"));
      el.classList.add("ativa");
      visao = el.dataset.v; zag.fora = false; limparBusca(); esconderEtiqueta();
      if(visao==="novocliente" && !_ncl.id) _ncl = {etapa:1, id:null};   // F222 · o nome de uma pesquisa antiga não vale aqui
      fecharMenuCel(); fecharFicha(false); render(); pintarAgendaZap();   // F377 · como o irPara: na Agenda o painel some
    };
    el.onmouseenter=()=>etiquetaMenu(el);
    el.onmouseleave=esconderEtiqueta;
  });
  // quando o To Do falou com o banco pela última vez (carimbo do migrar.py
  // no fim de cada rodada). E3 · o banco dispara a rodada a cada 10 min das
  // 07h00 às 20h50: nesse horário, mais de 25 min sem carimbo é âmbar (o
  // disparo parou, a rodada falhou ou o token do Graph venceu).
  const st = document.getElementById("sync-todo");
  if(st && !emTransicaoTodo()) st.innerHTML = "";   // F1560 · a sincronização parou de propósito
  else if(st){
    const t = cfgApp("todo_sync_em");
    // F47 · disparo manual ao lado do carimbo — some enquanto roda
    // F130 · o disparo e o 🩺 usam o gh_token, que só o admin lê
    const btnSync = !souAdmin() ? "" : (syncRodando
      ? `<span class="txt" style="color:var(--p-azul-21)">sincronizando…</span>`
      : `<button class="btn-mini" id="btn-sync-todo" onclick="sincronizarToDoAgora()"
          title="dispara agora a sincronização To Do → CRM (a mesma que roda sozinha a cada 10 minutos; leva ~2 min)">agora</button>`)
      + ` <button class="btn-mini" onclick="saudeSync()"
          title="as últimas rodadas da sincronização no GitHub: quais deram certo, quais falharam e em qual passo">🩺</button>`;
    if(!t) st.innerHTML = btnSync;
    else{
      const min = Math.max(0, Math.round((Date.now()-new Date(t))/60000));
      const rel = min<1 ? "agora" : min<60 ? `há ${min} min`
        : min<1440 ? `há ${Math.round(min/60)} h` : `em ${fmt(dataSP(t))}`;
      const disparo = problemaDisparo();
      st.innerHTML = `<span title="última sincronização completa To Do → CRM: ${esc(fmtTS(t))} às ${esc(horaSP(t))}" style="display:inline-flex;align-items:center;gap:6px">${svgIc("🔁",13)} To Do ${rel}</span>${disparo?` <span title="${esc(disparo)}">⚠</span>`:""} ${btnSync}`;
      st.style.color = syncAtrasada(min) || disparo ? "var(--p-laranja-66)" : "";
    }
  }
  const at = document.querySelector(`.lista-item[data-v="${ehAbaPlan(visao) ? "planejado" : visao}"]`);   // F378 · as abas acendem o Planejado
  // são 26 destinos: recolhido, o trilho não cabe na tela e rola. Sem isto,
  // abrir uma lista do fim deixava o menu mostrando um trecho onde nada está
  // aceso — parecia que nenhuma lista estava selecionada.
  const atS = document.querySelector(".lista-item.salva-on");   // F448 · aberta pela visão salva, acende ela
  if(atS){ atS.classList.add("ativa"); atS.scrollIntoView({block:"nearest"}); }
  else if(at){ at.classList.add("ativa"); at.scrollIntoView({block:"nearest"}); }
  ligarArrasteListas();
}

