/**
 * Agenda de atendimentos presenciais (Paulo às quartas; Marcos e Amanda de segunda a sexta)
 * Escritório Paulo Roberto Tercini Filho
 * Web App: executar como o proprietário; acesso: qualquer pessoa (a autorização é feita por token).
 * Requer o serviço avançado Calendar (v3).
 */

const CONFIG = {
  TZ: 'America/Sao_Paulo',
  OFFSET: '-03:00',               // Brasil sem horário de verão desde 2019
  CALENDAR_ID: 'primary',
  JANELAS: [['08:00', '12:30'], ['13:30', '18:30']],
  DURACAO: { '001': 45, '002': 30 },
  PASSO_MIN: 15,
  PRAZO_ALERTA_DIAS: 15,
  REGEX_ATENDIMENTO: /^\s*(00[12])/,
  // F250 · a VAGA: o evento que o escritório deixa no Google Agenda só com o código ("001", "002" ou "001 livre").
  // É horário livre daquele tipo; agendar troca o título pelo nome do cliente no mesmo evento, e cancelar devolve.
  // aceita "001", "002", "001 livre", "001 - Livre (anote o telefone)", "001 - disponível", "002 vaga";
  // o título que já tem telefone anotado (8 dígitos ou mais) deixou de ser vaga
  REGEX_VAGA: /^\s*(00[12])\s*(?:[-–—:]?\s*\(?\s*(?:livre|dispon[ií]vel|vaga|aberto)\b(?:(?!\d{4}[\s.-]?\d{4}).)*)?\s*$/i,
  // F250f · o Marcos e a Amanda deixam o horário livre como "LIVRE 10:30-11:00" ou "LIVRE 09h30-10h00", sem o código:
  // é vaga sem tipo; o tipo vem do cliente na hora de agendar (001 primeiro atendimento, 002 cliente do escritório)
  REGEX_VAGA_LIVRE: /^\s*livre\b(?:(?!\d{4}[\s.-]?\d{4}).)*$/i,
  VERSAO: 'F1565 · dia fechado no CRM aparece fechado no Google',
  // Os três atendem na MESMA agenda (a do Paulo); a cor do evento diz de
  // quem ele é (colorId do Google: 9 = mirtilo/azul, 2 = sálvia/verde, o das vagas do Marcos,
  // 5 = banana/amarelo). Evento sem essas cores bloqueia todos.
  // dias: 0 domingo ... 6 sábado. limite/reservas: só o Paulo tem.
  PROFISSIONAIS: {
    paulo:  { nome: 'Paulo',  tratamento: 'o Dr. Paulo Roberto Tercini Filho', cor: '9',  tons: ['9', '7', '1'],  dias: [3],             limite: 14,   reservas: [['18:00', '18:30']], exibir: 6 },
    marcos: { nome: 'Marcos', tratamento: 'o Dr. Marcos',                      cor: '2',  tons: ['2', '10'], dias: [1, 2, 3, 4, 5], limite: null, reservas: [],                   exibir: 10 },
    amanda: { nome: 'Amanda', tratamento: 'a Dra. Amanda',                     cor: '5',  tons: ['5', '6'],  dias: [1, 2, 3, 4, 5], limite: null, reservas: [],                   exibir: 10 }
  },
  PADRAO: 'paulo',
  // F250h · o escritório marca à mão no Google os horários livres: só a vaga é oferecida, e o dia sem vaga não tem horário.
  // O cálculo antigo (os horários vagos de 15 em 15 minutos) volta para quem tiver soVagas: false nos AJUSTES.
  SO_VAGAS: true,
  // F-recesso · ordem do Paulo (03.12.2026): último atendimento em 23/12/2026; recesso de 24/12 a 03/01 (o fim vale pelo FIM_DO_RECESSO, F1452).
  // Todo dia a partir desta data fica bloqueado para os três (IA, Agendar, lista de espera e Agenda). Para reabrir, troque a data ou use ''.
  FECHADO_DESDE: '2026-12-24',
  // F1404 · nova ordem do Paulo (23.12.2026): o Dr. Marcos e a Dra. Amanda voltam a atender a partir desta data, pela equipe no CRM.
  // O robô do WhatsApp (IA, lista de espera, confirmação) também oferece (Paulo, 23.12.2026); REABERTO_ROBO: false volta a fechar só para ele.
  REABERTO: { marcos: '2027-01-04', amanda: '2027-01-04' },
  REABERTO_ROBO: true,
  // F1452 · ordem do Paulo (24.12.2026): o recesso termina em 03/01/2027; a partir desta data ninguém fica fechado pelo FECHADO_DESDE
  FIM_DO_RECESSO: '2027-01-04',
  // dia inteiro nestas agendas bloqueia o dia de quem está na lista
  CALENDARIOS_BLOQUEIO_DIA_INTEIRO: [
    { id: 'e83gr2c3gb344uo2nkll6geaac@group.calendar.google.com', quem: ['paulo'] },                    // Férias
    { id: 'ipt0crldsn7gg9s0gl9hn6l5b8@group.calendar.google.com', quem: ['paulo', 'marcos', 'amanda'] } // Feriado
  ]
};

/* ---------------------------- Entrada ---------------------------- */

function doGet(e) {
  // F250 · o diagnóstico sem token diz só a versão e CONTAGENS (nenhum título, nome ou horário sai daqui)
  if (e && e.parameter && e.parameter.diag) return json_(diagnostico_());
  return json_({ ok: true, servico: 'agenda-quarta', versao: CONFIG.VERSAO });
}
function diagnostico_() {
  const agora = new Date(), fim = new Date(agora.getTime() + 14 * 86400000);
  const r = Calendar.Events.list(CONFIG.CALENDAR_ID, { timeMin: agora.toISOString(), timeMax: fim.toISOString(), singleEvents: true, maxResults: 500 });
  const evs = (r.items || []).filter(ev => ev.status !== 'cancelled' && ev.start && ev.start.dateTime);
  const comCodigo = evs.filter(ev => CONFIG.REGEX_ATENDIMENTO.test(ev.summary || ''));
  return { ok: true, versao: CONFIG.VERSAO, proximos14dias: { eventos: evs.length, comCodigo001ou002: comCodigo.length,
    vagas: evs.filter(ehVaga_).length, vagasDisponivel: evs.filter(ev => ehVaga_(ev) && ev.transparency === 'transparent').length,
    vagasSemCorDeProfissional: evs.filter(ev => ehVaga_(ev) && donoDoEvento_(ev) === null).length,
    coresDosAtendimentos: comCodigo.reduce((o, ev) => { const k = (ehVaga_(ev) ? 'vaga ' : 'atend ') + (ev.colorId || 'sem cor'); o[k] = (o[k] || 0) + 1; return o; }, {}),
    vagasPorProfissional: Object.keys(CONFIG.PROFISSIONAIS).reduce((o, k) => { o[k] = evs.filter(ev => ehVaga_(ev) && contaPara_(ev, prof_(k))).length; return o; }, {}) } };
}

function doPost(e) {
  let out;
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const user = autenticar_(req.token);
    ordemF1452_();
    gerarDoDia_();
    switch (req.acao) {
      case 'disponibilidade':     out = disponibilidade_(user, req); break;
      case 'agendar':             out = agendar_(user, req); break;
      case 'confirmar':           out = confirmar_(user, req); break;
      case 'cancelar':            out = cancelar_(user, req); break;
      case 'remarcar':            out = remarcar_(user, req); break;
      case 'editar':              out = editar_(user, req); break;
      case 'agendamentosFuturos': out = agendamentosFuturos_(user, req); break;
      case 'historico':           out = historico_(user, req); break;
      case 'quemSouEu':           out = { ok: true, usuario: user.nome, papel: user.papel }; break;
      case 'definirDias':         out = definirDias_(user, req); break;
      case 'trocarDia':           out = trocarDia_(user, req); break;
      case 'desfazerAjuste':      out = desfazerAjuste_(user, req); break;
      case 'abrirVagas':          out = abrirVagas_(user, req); break;
      case 'fecharVagas':         out = fecharVagas_(user, req); break;
      case 'bloquearPeriodo':     out = bloquearPeriodo_(user, req); break;
      case 'desbloquearPeriodo':  out = desbloquearPeriodo_(user, req); break;
      case 'reabrir':             out = reabrir_(user, req); break;
      case 'salvarModelo':        out = salvarModelo_(user, req); break;
      case 'compromisso':         out = compromisso_(user, req); break;
      case 'modeloDoDia':         out = modeloDoDia_(user, req); break;
      default: throw erro_('ACAO_INVALIDA', 'Ação desconhecida.');
    }
    if (out && out.ok && ROTULO_AJUSTE_[req.acao]) registrarAjuste_(user, req);
    // F1565 · troca de dia de atendimento muda o que abre e fecha: o Google acompanha
    if (out && out.ok && ['definirDias', 'trocarDia', 'desfazerAjuste'].indexOf(req.acao) >= 0) { try { espelharTodos_(prof_(req.profissional)); } catch (e) {} }
  } catch (err) {
    out = { ok: false, codigo: err.codigo || 'ERRO', erro: String(err.message || err) };
  }
  return json_(out);
}

/* ---------------------------- Autenticação ---------------------------- */

function autenticar_(token) {
  const mapa = JSON.parse(PropertiesService.getScriptProperties().getProperty('TOKENS') || '{}');
  const u = token && mapa[token];
  if (!u) throw erro_('NAO_AUTORIZADO', 'Acesso não autorizado.');
  return u;
}

/** Executar manualmente no editor. Gera novos tokens para todos e revoga os anteriores. */
function configurarTokens() {
  const pessoas = [
    { nome: 'Paulo',  papel: 'admin' },
    { nome: 'Amanda', papel: 'equipe' },
    { nome: 'André',  papel: 'equipe' },
    { nome: 'Ingrid', papel: 'equipe' },
    { nome: 'Marcos', papel: 'equipe' }
  ];
  const mapa = {};
  pessoas.forEach(p => {
    const t = Utilities.getUuid();
    mapa[t] = p;
    Logger.log(p.nome + ': ' + t);
  });
  PropertiesService.getScriptProperties().setProperty('TOKENS', JSON.stringify(mapa));
}

/* Colaborador que entra ou sai, sem mexer no token dos demais: escreva o nome
   abaixo, salve e execute adicionarColaborador ou revogarColaborador. */
const COLABORADOR = { nome: '', papel: 'equipe' };   // papel: 'equipe' ou 'admin'

function tokens_() { return JSON.parse(PropertiesService.getScriptProperties().getProperty('TOKENS') || '{}'); }
function gravarTokens_(m) { PropertiesService.getScriptProperties().setProperty('TOKENS', JSON.stringify(m)); }
function nomeColaborador_() {
  const nome = String(COLABORADOR.nome || '').trim();
  if (!nome) throw new Error('Escreva o nome em COLABORADOR antes de executar.');
  return nome;
}

/** Cria o token só da pessoa nova. Os demais continuam valendo. */
function adicionarColaborador() {
  const nome = nomeColaborador_(), mapa = tokens_();
  if (Object.values(mapa).some(p => p.nome.toLowerCase() === nome.toLowerCase())) {
    throw new Error(nome + ' já tem token. Para trocar, execute revogarColaborador e depois adicionarColaborador.');
  }
  const t = Utilities.getUuid();
  mapa[t] = { nome, papel: COLABORADOR.papel === 'admin' ? 'admin' : 'equipe' };
  gravarTokens_(mapa);
  Logger.log(nome + ': ' + t);
}

/** Tira o acesso só dessa pessoa. */
function revogarColaborador() {
  const nome = nomeColaborador_(), mapa = tokens_();
  const antes = Object.keys(mapa).length;
  Object.keys(mapa).forEach(t => { if (mapa[t].nome.toLowerCase() === nome.toLowerCase()) delete mapa[t]; });
  if (Object.keys(mapa).length === antes) throw new Error(nome + ' não tem token.');
  gravarTokens_(mapa);
  Logger.log('Acesso de ' + nome + ' revogado.');
}

/** Quem tem acesso hoje, com o token (para reenviar a quem perdeu). */
function listarColaboradores() {
  const mapa = tokens_();
  Object.keys(mapa).forEach(t => Logger.log(mapa[t].nome + ' (' + mapa[t].papel + '): ' + t));
}

/* ---------------------------- Utilitários ---------------------------- */

function agora_() { return Utilities.formatDate(new Date(), CONFIG.TZ, 'dd/MM/yyyy HH:mm'); }
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function erro_(codigo, msg) { const e = new Error(msg); e.codigo = codigo; return e; }
function dt_(data, hm) { return new Date(data + 'T' + hm + ':00' + CONFIG.OFFSET); }
function hm_(d) { return Utilities.formatDate(d, CONFIG.TZ, 'HH:mm'); }
function ymd_(d) { return Utilities.formatDate(d, CONFIG.TZ, 'yyyy-MM-dd'); }
function diaSemana_(data) { return Number(Utilities.formatDate(dt_(data, '12:00'), CONFIG.TZ, 'u')) % 7; }
function sobrepoe_(a1, a2, b1, b2) { return a1 < b2 && b1 < a2; }
function ehVaga_(ev) { const t = (ev && ev.summary) || ''; return CONFIG.REGEX_VAGA.test(t) || CONFIG.REGEX_VAGA_LIVRE.test(t); }
function minutos_(ev) { return Math.round((new Date(ev.end.dateTime) - new Date(ev.start.dateTime)) / 60000); }
/** O tipo em que a vaga sem código aparece: 45 minutos ou mais, 001; menos, 002. Na hora de agendar, vale o do cliente. */
function tipoPelaDuracao_(ev) { return minutos_(ev) >= CONFIG.DURACAO['001'] ? '001' : '002'; }
function tipoDaVaga_(ev) { const m = ((ev && ev.summary) || '').match(CONFIG.REGEX_VAGA); return m ? m[1] : null; }
function ehAtendimento_(ev) { return CONFIG.REGEX_ATENDIMENTO.test((ev && ev.summary) || '') && !ehVaga_(ev); }
function recusado_(ev) { return (ev.attendees || []).some(a => a.self && a.responseStatus === 'declined'); }

/* Ajustes feitos pelo Paulo no CRM, guardados nas propriedades do script:
   dias da semana fixos de cada profissional e as trocas pontuais (folgas e
   dias extras). Valem sobre o CONFIG, sem precisar editar este arquivo. */
function ajustes_() { return JSON.parse(PropertiesService.getScriptProperties().getProperty('AJUSTES') || '{}'); }
function gravarAjustes_(a) { PropertiesService.getScriptProperties().setProperty('AJUSTES', JSON.stringify(a)); }

function prof_(id) {
  const chave = String(id || CONFIG.PADRAO).toLowerCase();
  const p = CONFIG.PROFISSIONAIS[chave];
  if (!p) throw erro_('PARAMETRO', 'Profissional desconhecido.');
  const aj = ajustes_()[chave] || {};
  return Object.assign({ id: chave }, p, {
    dias: Array.isArray(aj.dias) ? aj.dias : p.dias,
    soVagas: typeof aj.soVagas === 'boolean' ? aj.soVagas : CONFIG.SO_VAGAS,
    extras: aj.extras || [], folgas: aj.folgas || [], motivos: aj.motivos || {},
    modelo: aj.modelo || null, horasFechadas: aj.horasFechadas || {},
    // F1431 · reabertura gravada pelo botão Abrir a partir de, no lugar da constante REABERTO
    reabre: fimDoRecesso_('reabre' in aj ? aj.reabre : ((CONFIG.REABERTO || {})[chave] || ''))
  });
}
/** Atende nesta data? O dia fixo da semana, menos as folgas, mais os dias extras. */
function atendeNoDia_(prof, data) {
  if (prof.folgas.indexOf(data) >= 0) return false;
  return prof.extras.indexOf(data) >= 0 || prof.dias.indexOf(diaSemana_(data)) >= 0;
}
/** De quem é o evento, pela cor (ou pela marca gravada pelo CRM). null = de ninguém = bloqueia todos. */
function donoDoEvento_(ev) {
  const p = (ev.extendedProperties && ev.extendedProperties.private) || {};
  if (p.profissional && CONFIG.PROFISSIONAIS[p.profissional]) return p.profissional;
  const c = String(ev.colorId || '');
  const achado = Object.keys(CONFIG.PROFISSIONAIS).find(k => (CONFIG.PROFISSIONAIS[k].tons || [CONFIG.PROFISSIONAIS[k].cor]).indexOf(c) >= 0);
  return achado || null;
}

function proximosDias_(prof, n, desde) {
  const res = [];
  // F281 · desde: procurar a partir de uma data adiante (o cliente que quer janeiro); nunca antes de hoje
  const hojeYmd = ymd_(new Date());
  let d = dt_(desde && /^\d{4}-\d{2}-\d{2}$/.test(desde) && desde > hojeYmd ? desde : hojeYmd, '12:00');
  for (let i = 0; res.length < n && i < 400; i++) {
    const data = ymd_(d);
    if (atendeNoDia_(prof, data)) res.push(data);
    d = new Date(d.getTime() + 86400000);
  }
  return res;
}

/** F1452 · a reabertura nunca passa do fim do recesso: sem data ou com data posterior, vale o FIM_DO_RECESSO. */
function fimDoRecesso_(reabre) { const f = CONFIG.FIM_DO_RECESSO || ''; return f && (!reabre || reabre > f) ? f : reabre; }
function ehRobo_(user) { return !!user && /rob[oô]/i.test(String(user.nome || '')); }
function fechado_(data, prof, user) {
  if (!CONFIG.FECHADO_DESDE || String(data) < CONFIG.FECHADO_DESDE) return false;
  if (CONFIG.FIM_DO_RECESSO && String(data) >= CONFIG.FIM_DO_RECESSO) return false;
  const reabre = prof && (prof.reabre !== undefined ? prof.reabre : (CONFIG.REABERTO || {})[prof.id]);
  return !(reabre && String(data) >= reabre && user && (CONFIG.REABERTO_ROBO || !ehRobo_(user)));
}
function diaBloqueado_(data, prof, user) {
  if (fechado_(data, prof, user)) return true;
  const timeMin = dt_(data, '00:00').toISOString();
  const timeMax = dt_(data, '23:59').toISOString();
  return CONFIG.CALENDARIOS_BLOQUEIO_DIA_INTEIRO.some(c => {
    if (c.quem.indexOf(prof.id) < 0) return false;
    try {
      const r = Calendar.Events.list(c.id, { timeMin, timeMax, singleEvents: true, maxResults: 20 });
      return (r.items || []).some(ev => ev.status !== 'cancelled' && ev.start && ev.start.date);
    } catch (e) { return false; }
  });
}
/** O que ocupa o profissional: os eventos dele e os de ninguém (sem cor de profissional). */
/** Atendimento que conta no dia de quem: o da cor dele; sem cor, conta para o Paulo (dono da agenda). */
function contaPara_(ev, prof) { const d = donoDoEvento_(ev); return d === prof.id || (d === null && prof.id === CONFIG.PADRAO); }
function eventosDoProfissional_(evs, prof) {
  return evs.filter(ev => { const d = donoDoEvento_(ev);
    if (d !== null) return d === prof.id;
    // F250i · a agenda é do Paulo: o que não tem a cor de ninguém (o almoço, um compromisso dele) é só dele
    return prof.id === CONFIG.PADRAO; });
}

function eventosDoDia_(data) {
  const r = Calendar.Events.list(CONFIG.CALENDAR_ID, {
    timeMin: dt_(data, '00:00').toISOString(),
    timeMax: dt_(data, '23:59').toISOString(),
    singleEvents: true, orderBy: 'startTime', maxResults: 250
  });
  return (r.items || []).filter(ev =>
    ev.status !== 'cancelled' && ev.start && ev.start.dateTime &&
    (ev.transparency !== 'transparent' || ehVaga_(ev)) && !recusado_(ev));   // a vaga marcada como "Disponível" também vale
}

/** F250g · os eventos de todas as datas numa consulta só (com paginação), agrupados por dia. */
function eventosDoPeriodo_(datas) {
  const porDia = {}; datas.forEach(d => { porDia[d] = []; });
  if (!datas.length) return porDia;
  let token = null;
  do {
    const q = { timeMin: dt_(datas[0], '00:00').toISOString(), timeMax: dt_(datas[datas.length - 1], '23:59').toISOString(),
      singleEvents: true, orderBy: 'startTime', maxResults: 2500 };
    if (token) q.pageToken = token;
    const r = Calendar.Events.list(CONFIG.CALENDAR_ID, q);
    (r.items || []).forEach(ev => {
      if (ev.status === 'cancelled' || !ev.start || !ev.start.dateTime) return;
      if (ev.transparency === 'transparent' && !ehVaga_(ev)) return;
      if (recusado_(ev)) return;
      if ((((ev.extendedProperties || {}).private) || {}).fechada === '1') return;   // F1565 · vaga do dia fechado
      const d = ymd_(new Date(ev.start.dateTime)); if (porDia[d]) porDia[d].push(ev);
    });
    token = r.nextPageToken || null;
  } while (token);
  return porDia;
}
/** F250g · as datas bloqueadas (férias, feriado) do profissional no período, uma consulta por agenda de bloqueio. */
function bloqueadosDoPeriodo_(prof, datas, user) {
  const set = {};
  datas.forEach(d => { if (fechado_(d, prof, user)) set[d] = true; });
  if (!datas.length) return set;
  const timeMin = dt_(datas[0], '00:00').toISOString(), timeMax = dt_(datas[datas.length - 1], '23:59').toISOString();
  CONFIG.CALENDARIOS_BLOQUEIO_DIA_INTEIRO.forEach(c => {
    if (c.quem.indexOf(prof.id) < 0) return;
    try {
      const r = Calendar.Events.list(c.id, { timeMin, timeMax, singleEvents: true, maxResults: 250 });
      (r.items || []).forEach(ev => {
        if (ev.status === 'cancelled' || !ev.start || !ev.start.date) return;
        // o dia inteiro vai de start.date até a véspera de end.date
        datas.forEach(d => { if (d >= ev.start.date && d < (ev.end && ev.end.date > ev.start.date ? ev.end.date : ev.start.date + 'z')) set[d] = true; });
      });
    } catch (e) {}
  });
  return set;
}

function resumo_(ev) {
  const p = (ev.extendedProperties && ev.extendedProperties.private) || {};
  const ini = new Date(ev.start.dateTime), fim = new Date(ev.end.dateTime);
  const titulo = ev.summary || '(sem título)';
  const m = titulo.match(CONFIG.REGEX_ATENDIMENTO), vaga = ehVaga_(ev);
  return {
    id: ev.id, titulo, data: ymd_(ini), inicio: hm_(ini), fim: hm_(fim),
    atendimento: !!m && !vaga, vaga, tipo: m ? m[1] : (vaga ? tipoPelaDuracao_(ev) : null), tipoFixo: !!m, profissional: donoDoEvento_(ev) || ((m || vaga) ? CONFIG.PADRAO : null),
    confirmado: /(^|\s)confirmado\s*$/i.test(titulo) && !/n[ãa]o confirmado\s*$/i.test(titulo),
    origemCrm: p.origem === 'crm-agenda',
    clienteId: p.clienteId || null, nome: p.nome || null,
    telefone: p.telefone || telDaDescricao_(ev.description), agendadoPor: p.agendadoPor || null, agendadoEm: p.agendadoEm || null,
    // F406 · quem mexeu por último (confirmou, editou, remarcou) e, na vaga devolvida, quem a liberou
    alteradoPor: p.alteradoPor || null, alteradoEm: p.alteradoEm || null, alteracao: p.alteracao || null,
    liberadoPor: p.liberadoPor || null, liberadoEm: p.liberadoEm || null,
    // F1011 · presencial ou por vídeo; evento antigo ou lançado no Google: lido da descrição
    modalidade: modalidadeDe_(p, ev.description)
  };
}

/** O atendimento lançado direto no Google não tem a marca do CRM: o telefone vem da descrição ("Telefone: 16 99999-0000" ou só o número). */
function telDaDescricao_(descricao) {
  const m = String(descricao || '').match(/\(?\d{2}\)?[\s.-]?9?\d{4}[\s.-]?\d{4}/);
  const d = m ? m[0].replace(/\D/g, '') : '';
  return d.length >= 10 ? d : null;
}

function modalidadeDe_(p, descricao) {
  if (p.modalidade === 'remoto' || p.modalidade === 'presencial') return p.modalidade;
  return /modalidade:\s*remot|\bonline\b|v[íi]deo|remot/i.test(String(descricao || '')) ? 'remoto' : 'presencial';
}

function horariosLivres_(data, tipo, ocupados, user, agora, prof) {
  const dur = CONFIG.DURACAO[tipo] * 60000;
  const passo = CONFIG.PASSO_MIN * 60000;
  const bordas = new Set(ocupados.map(([, f]) => f.getTime()));
  CONFIG.JANELAS.forEach(([a]) => bordas.add(dt_(data, a).getTime()));
  const res = [];
  CONFIG.JANELAS.forEach(([a, b]) => {
    const ja = dt_(data, a).getTime(), jb = dt_(data, b).getTime();
    for (let t = ja; t + dur <= jb; t += passo) {
      const i = new Date(t), f = new Date(t + dur);
      if (i <= agora) continue;
      if (ocupados.some(([oi, of]) => sobrepoe_(i, f, oi, of))) continue;
      const reserva = prof.reservas.some(([ra, rb]) => sobrepoe_(i, f, dt_(data, ra), dt_(data, rb)));
      if (reserva && user.papel !== 'admin') continue;
      res.push({ inicio: hm_(i), fim: hm_(f), encaixado: bordas.has(t), reserva });
    }
  });
  return res;
}

function vagasLivres_(vagas, tipo, agora) {
  return vagas.filter(ev => (tipoDaVaga_(ev) || tipoPelaDuracao_(ev)) === tipo && new Date(ev.start.dateTime) > agora)
    .map(ev => ({ inicio: hm_(new Date(ev.start.dateTime)), fim: hm_(new Date(ev.end.dateTime)), encaixado: true, reserva: false,
                  vaga: true, eventoId: ev.id, tipo, tipoFixo: !!tipoDaVaga_(ev), profissional: donoDoEvento_(ev) || CONFIG.PADRAO }));
}

/* ---------------------------- Ações ---------------------------- */

function disponibilidade_(user, r) {
  const prof = prof_(r.profissional);
  const n = Math.min(Number(r.dias) || prof.exibir, 30);
  const agora = new Date();
  const programadas = proximosDias_(prof, n, String(r.desde || ''));
  // F560 · o atendimento agendado fora dos dias de atendimento (urgência, ou lançado direto no Google) também aparece,
  // para toda a equipe: lê todos os dias do período e mantém os programados e os que têm atendimento do profissional
  // shortcut: o dia fora do programa só entra se cair antes do último dia programado do período
  const todas = [];
  const desde = String(r.desde || ''), inicio = /^\d{4}-\d{2}-\d{2}$/.test(desde) && desde > ymd_(agora) ? desde : ymd_(agora);
  if (programadas.length) for (let d = dt_(inicio, '12:00'); ymd_(d) <= programadas[programadas.length - 1]; d = new Date(d.getTime() + 86400000)) todas.push(ymd_(d));
  const doPeriodo = eventosDoPeriodo_(todas);
  const datas = todas.filter(d => programadas.indexOf(d) >= 0 ||
    eventosDoProfissional_(doPeriodo[d] || [], prof).some(ev => ehAtendimento_(ev) && contaPara_(ev, prof)));
  const bloq = bloqueadosDoPeriodo_(prof, datas, user);
  const dias = datas.map(data => {
    const base = { data, diaSemana: diaSemana_(data), limite: prof.limite, foraDoPrograma: programadas.indexOf(data) < 0 };
    if (bloq[data] && !base.foraDoPrograma) {
      return Object.assign(base, { bloqueado: true, atendimentos: 0, lotado: true, eventos: [], livres: { '001': [], '002': [] } });
    }
    const evs = eventosDoProfissional_(doPeriodo[data] || [], prof);
    // a vaga não ocupa: é o horário que se oferece
    // a vaga é de quem tem a cor; sem cor, é do Paulo (dono da agenda), e a vaga de outro não ocupa nem se oferece
    const vagas = evs.filter(ev => ehVaga_(ev) && contaPara_(ev, prof));
    const ocupados = evs.filter(ev => !ehVaga_(ev)).map(ev => [new Date(ev.start.dateTime), new Date(ev.end.dateTime)]);
    const atend = evs.filter(ev => ehAtendimento_(ev) && contaPara_(ev, prof)).length;
    // a vaga marcada no Google é o horário que o escritório abriu, e vale mesmo acima do limite (28.10.2026: a 15ª vaga do Paulo aparecia e não aceitava)
    const lotado = !!prof.limite && atend >= prof.limite && !vagas.length;
    const livres = {};
    Object.keys(CONFIG.DURACAO).forEach(tipo => {
      // com vagas no dia, só elas valem; sem nenhuma, o horário livre é calculado como antes
      livres[tipo] = ((lotado && user.papel !== 'admin') || base.foraDoPrograma) ? []
        : (prof.soVagas || vagas.length) ? vagasLivres_(vagas, tipo, agora)
        : horariosLivres_(data, tipo, ocupados, user, agora, prof);
    });
    return Object.assign(base, { bloqueado: false, atendimentos: atend, lotado, eventos: evs.filter(ev => !ehVaga_(ev) || contaPara_(ev, prof)).map(resumo_), livres,
             reservas: prof.reservas.map(([a, b]) => ({ inicio: a, fim: b })),
             janelas: CONFIG.JANELAS.map(([a, b]) => ({ inicio: a, fim: b })) });
  });

  const primeira = dias.find(d => !d.bloqueado && (d.livres['001'].length || d.livres['002'].length));
  let alerta = null;
  if (!primeira) {
    alerta = 'Nenhuma vaga para ' + prof.nome + ' nos próximos ' + n + ' dias de atendimento.';
  } else {
    const dd = Math.round((dt_(primeira.data, '12:00') - dt_(ymd_(agora), '12:00')) / 86400000);
    if (dd > CONFIG.PRAZO_ALERTA_DIAS) {
      alerta = 'A primeira vaga de ' + prof.nome + ' está a ' + dd + ' dias, acima do prazo de ' + CONFIG.PRAZO_ALERTA_DIAS + ' dias. Avise o Paulo.';
    }
  }
  // F1566 · atendimento lançado no Google sem a cor do advogado, em dia em que o Paulo não atende, ia para a coluna do Paulo
  // e sumia da agenda de quem atende: o aviso sai em toda agenda, só com data e hora, até alguém escolher o advogado (Remarcar)
  const paulo = prof_(CONFIG.PADRAO), atendePaulo = d => paulo.extras.indexOf(d) >= 0 || paulo.dias.indexOf(diaSemana_(d)) >= 0;
  const semCor = todas.filter(d => !atendePaulo(d)).reduce((l, d) => l.concat((doPeriodo[d] || [])
    .filter(ev => ehAtendimento_(ev) && donoDoEvento_(ev) === null).map(ev => ({ id: ev.id, data: d, inicio: hm_(new Date(ev.start.dateTime)) }))), []);
  if (semCor.length) alerta = (alerta ? alerta + ' ' : '') + semCor.length + ' atendimento(s) lançado(s) no Google sem a cor do advogado: ' +
    semCor.map(x => x.data.slice(8, 10) + '/' + x.data.slice(5, 7) + ' às ' + x.inicio).join(', ') + '. Abra o dia na agenda do Paulo e use Remarcar para escolher o advogado.';
  const profissionais = Object.keys(CONFIG.PROFISSIONAIS).map(k => ({ id: k, nome: CONFIG.PROFISSIONAIS[k].nome,
    tratamento: CONFIG.PROFISSIONAIS[k].tratamento, cor: CONFIG.PROFISSIONAIS[k].cor, dias: CONFIG.PROFISSIONAIS[k].dias }));
  return { ok: true, usuario: user.nome, papel: user.papel, profissional: prof.id, profissionais, duracao: CONFIG.DURACAO, dias, alerta, semCor,
           ajustes: { dias: prof.dias, extras: prof.extras.filter(d => d >= ymd_(agora)), folgas: prof.folgas.filter(d => d >= ymd_(agora)),
             motivos: prof.motivos, reabre: prof.reabre, fechadoDesde: CONFIG.FECHADO_DESDE || '', modelo: prof.modelo,
             historico: podeMexer_(user, prof) ? historicoAjustes_(prof) : [] },
           podeMexer: podeMexer_(user, prof), meu: meuProfissional_(user) };
}

function agendar_(user, r) {
  const prof = prof_(r.profissional);
  const tipo = String(r.tipo || '');
  if (!CONFIG.DURACAO[tipo]) throw erro_('PARAMETRO', 'Tipo inválido. Use 001 ou 002.');
  const nome = String(r.nome || '').replace(/\s+/g, ' ').trim();
  if (nome.length < 5 || nome.indexOf(' ') < 0) throw erro_('PARAMETRO', 'Informe o nome completo do cliente.');
  const tel = String(r.telefone || '').replace(/\D/g, '');
  if (!/^\d{10,11}$/.test(tel)) throw erro_('PARAMETRO', 'Telefone inválido. Informe DDD e número.');
  if (tipo === '002' && !r.clienteId) throw erro_('PARAMETRO', 'O agendamento 002 exige cliente selecionado no cadastro do CRM.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(r.data)) || !/^\d{2}:\d{2}$/.test(String(r.inicio))) {
    throw erro_('PARAMETRO', 'Data ou horário em formato inválido.');
  }
  if (r.orientacoesConfirmadas !== true) {
    throw erro_('ORIENTACOES', 'Confirme que o cliente foi orientado sobre a senha do Meu INSS e sobre o agendamento individual.');
  }
  // F309 · horário livre, fora das vagas e dos dias de atendimento, nos casos específicos
  const livre = r.foraDaVaga === true && !r.eventoId;
  // F1176 · qualquer colaborador agenda fora das vagas (pedido do Paulo, 10.12.2026)
  if (!livre && !atendeNoDia_(prof, r.data)) throw erro_('PARAMETRO', prof.nome + ' não atende nesta data.');
  if (!livre && diaBloqueado_(r.data, prof, user)) throw erro_('DIA_BLOQUEADO', 'Data bloqueada por feriado ou férias.');

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw erro_('OCUPADO', 'Sistema ocupado. Tente novamente em alguns segundos.');
  try {
    const evs = eventosDoProfissional_(eventosDoDia_(r.data), prof);
    const atend = evs.filter(ev => ehAtendimento_(ev) && contaPara_(ev, prof)).length;
    if (prof.limite && atend >= prof.limite && user.papel !== 'admin' && !r.eventoId && !livre) {
      throw erro_('LOTADO', 'Limite de ' + prof.limite + ' atendimentos de ' + prof.nome + ' atingido neste dia.');
    }
    // F250 · na vaga, o horário é o do próprio evento, e ele só serve se ainda for vaga
    let vaga = null;
    if (r.eventoId) {
      vaga = Calendar.Events.get(CONFIG.CALENDAR_ID, String(r.eventoId));
      if (!vaga || vaga.status === 'cancelled' || !ehVaga_(vaga) || (tipoDaVaga_(vaga) && tipoDaVaga_(vaga) !== tipo) || !contaPara_(vaga, prof)) {
        throw erro_('HORARIO_INDISPONIVEL', 'Esta vaga acabou de ser preenchida. A agenda será atualizada.');
      }
    } else if (livre) {
      const a = dt_(r.data, r.inicio).getTime(), b = a + CONFIG.DURACAO[tipo] * 60000;
      // F309b · o que bate com outro atendimento pede confirmação; confirmado (sobrepor), o administrador agenda junto
      const bate = evs.find(ev => ev.id !== r.ignorar && ehAtendimento_(ev) && contaPara_(ev, prof) && new Date(ev.start.dateTime) < b && new Date(ev.end.dateTime) > a);
      if (bate && r.sobrepor !== true) {
        throw erro_('SOBREPOSICAO', 'Das ' + hm_(new Date(bate.start.dateTime)) + ' às ' + hm_(new Date(bate.end.dateTime)) + ' já há atendimento de ' + prof.nome + ' (' + bate.summary + ').');
      }
    } else {
      if (prof.soVagas) throw erro_('HORARIO_INDISPONIVEL', 'Escolha uma das vagas livres da agenda.');
      const ocupados = evs.filter(ev => !ehVaga_(ev)).map(ev => [new Date(ev.start.dateTime), new Date(ev.end.dateTime)]);
      const slot = horariosLivres_(r.data, tipo, ocupados, user, new Date(), prof).find(s => s.inicio === r.inicio);
      if (!slot) throw erro_('HORARIO_INDISPONIVEL', 'O horário acabou de ser ocupado. A agenda será atualizada.');
    }

    const ini = vaga ? new Date(vaga.start.dateTime) : dt_(r.data, r.inicio);
    const fim = vaga ? new Date(vaga.end.dateTime) : new Date(ini.getTime() + CONFIG.DURACAO[tipo] * 60000);
    const autorEm = r.autor ? (r.autorEm || '') : agora_();
    const modalidade = r.modalidade === 'remoto' ? 'remoto' : 'presencial';
    const descricao = [
      'Telefone: ' + tel,
      'Tipo: ' + (tipo === '001' ? 'Primeiro atendimento' : 'Cliente do escritório'),
      'Com: ' + prof.nome,
      'Modalidade: ' + (modalidade === 'remoto' ? 'remoto (por vídeo)' : 'presencial'),
      'Agendado por: ' + (r.autor || user.nome) + (autorEm ? ' em ' + autorEm : ''),
      r.autor ? 'Remarcado por: ' + user.nome + ' em ' + agora_() : '',
      'Orientações dadas: senha do Meu INSS atualizada; agendamento individual.',
      r.observacoes ? 'Observações: ' + String(r.observacoes).trim() : ''
    ].filter(Boolean).join('\n');

    const privado = { origem: 'crm-agenda', modalidade, tipo, nome, telefone: tel, profissional: prof.id,
      clienteId: r.clienteId ? String(r.clienteId) : '', agendadoPor: r.autor || user.nome, agendadoEm: autorEm,
      // na remarcação o autor da inclusão continua o mesmo, e quem remarcou fica como a alteração
      alteradoPor: r.autor ? user.nome : '', alteradoEm: r.autor ? agora_() : '', alteracao: r.autor ? 'remarcou' : '',
      liberadoPor: '', liberadoEm: '' };
    const ev = vaga
      // a vaga pode vir sem cor ou em outro tom: o atendimento marcado leva sempre a cor do profissional
      ? Calendar.Events.patch({ summary: tipo + ' - ' + nome + ' - Não confirmado', description: descricao, colorId: prof.cor,
          extendedProperties: { private: Object.assign(privado, { vaga: '1', tituloVaga: vaga.summary }) } }, CONFIG.CALENDAR_ID, vaga.id)
      : Calendar.Events.insert({
          summary: tipo + ' - ' + nome + ' - Não confirmado',
          description: descricao,
          colorId: prof.cor,
          start: { dateTime: ini.toISOString(), timeZone: CONFIG.TZ },
          end:   { dateTime: fim.toISOString(), timeZone: CONFIG.TZ },
          extendedProperties: { private: privado }
        }, CONFIG.CALENDAR_ID);
    return { ok: true, evento: resumo_(ev) };
  } finally {
    lock.releaseLock();
  }
}

function confirmar_(user, r) {
  const ev = Calendar.Events.get(CONFIG.CALENDAR_ID, String(r.eventId || ''));
  if (!ehAtendimento_(ev)) throw erro_('NAO_PERMITIDO', 'O evento não é um atendimento 001 ou 002.');
  const base = (ev.summary || '').replace(/\s*-\s*(n[ãa]o confirmado|confirmado)\s*$/i, '');
  const p = Object.assign({}, (ev.extendedProperties && ev.extendedProperties.private) || {}, { alteradoPor: user.nome, alteradoEm: agora_(), alteracao: 'confirmou' });
  const novo = Calendar.Events.patch({ summary: base + ' - Confirmado',
    description: String(ev.description || '').trim() + '\nConfirmado por: ' + user.nome + ' em ' + p.alteradoEm,
    extendedProperties: { private: p } }, CONFIG.CALENDAR_ID, ev.id);
  return { ok: true, evento: resumo_(novo) };
}

function cancelar_(user, r) {
  const ev = Calendar.Events.get(CONFIG.CALENDAR_ID, String(r.eventId || ''));
  const origemCrm = ((ev.extendedProperties && ev.extendedProperties.private) || {}).origem === 'crm-agenda';
  if (!(origemCrm || ehAtendimento_(ev))) {  // qualquer colaborador ativo cancela atendimento 001/002, inclusive o lançado à mão
    throw erro_('NAO_PERMITIDO', 'Somente agendamentos feitos pelo CRM podem ser cancelados por aqui.');
  }
  liberar_(ev, user, 'Cancelado');
  return { ok: true };
}

/** O atendimento que nasceu de uma vaga volta a ser vaga ("001" ou "002"); o outro é apagado. */
function liberar_(ev, user, como) {
  const p = (ev.extendedProperties && ev.extendedProperties.private) || {};
  if (p.vaga === '1') {
    // F406 · a vaga devolvida guarda quem a liberou e de quem era o atendimento
    const quem = (user && user.nome) || '', em = agora_();
    Calendar.Events.patch({ summary: p.tituloVaga || p.tipo || tipoDaVaga_(ev) || '001',
      description: quem ? (como || 'Liberada') + ' por: ' + quem + ' em ' + em + (p.nome ? ' (era ' + p.nome + ')' : '') : '',
      extendedProperties: { private: { origem: '', vaga: '', tituloVaga: '', nome: '', telefone: '', clienteId: '', agendadoPor: '', agendadoEm: '',
        alteradoPor: '', alteradoEm: '', alteracao: '', liberadoPor: quem, liberadoEm: quem ? em : '' } } },
      CONFIG.CALENDAR_ID, ev.id);
  } else {
    Calendar.Events.remove(CONFIG.CALENDAR_ID, ev.id);
  }
}

function editar_(user, r) {
  const ev = Calendar.Events.get(CONFIG.CALENDAR_ID, String(r.eventId || ''));
  if (!ehAtendimento_(ev)) throw erro_('NAO_PERMITIDO', 'Só se edita um atendimento 001 ou 002.');
  const nome = String(r.nome || '').replace(/\s+/g, ' ').trim();
  if (nome.length < 3) throw erro_('PARAMETRO', 'Informe o nome do cliente.');
  const tipo = (ev.summary.match(CONFIG.REGEX_ATENDIMENTO) || [])[1];
  const st = /(^|\s)confirmado\s*$/i.test(ev.summary) && !/n[ãa]o confirmado\s*$/i.test(ev.summary) ? 'Confirmado' : 'Não confirmado';
  const tel = String(r.telefone || '').replace(/\D/g, '');
  const p = Object.assign({}, (ev.extendedProperties && ev.extendedProperties.private) || {}, { nome, alteradoPor: user.nome, alteradoEm: agora_(), alteracao: 'editou' });
  if (tel) p.telefone = tel;
  const desc = String(ev.description || '').replace(/^Telefone: .*$/m, '').trim();
  const novo = Calendar.Events.patch({ summary: tipo + ' - ' + nome + ' - ' + st,
    description: (tel ? 'Telefone: ' + tel + '\n' : '') + desc + '\nEditado por: ' + user.nome + ' em ' + p.alteradoEm,
    extendedProperties: { private: p } }, CONFIG.CALENDAR_ID, ev.id);
  return { ok: true, evento: resumo_(novo) };
}

/** Grava o novo horário primeiro e só depois remove o antigo, para não perder a vaga. */
function remarcar_(user, r) {
  const antigo = Calendar.Events.get(CONFIG.CALENDAR_ID, String(r.eventId || ''));
  const p = (antigo.extendedProperties && antigo.extendedProperties.private) || {};
  if (p.origem !== 'crm-agenda' && user.papel !== 'admin') {
    throw erro_('NAO_PERMITIDO', 'Somente agendamentos feitos pelo CRM podem ser remarcados por aqui.');
  }
  const novo = agendar_(user, {
    profissional: r.profissional || donoDoEvento_(antigo) || CONFIG.PADRAO,
    tipo: p.tipo || r.tipo, nome: p.nome || r.nome, telefone: p.telefone || r.telefone,
    clienteId: p.clienteId || r.clienteId, data: r.data, inicio: r.inicio, eventoId: r.eventoId, foraDaVaga: r.foraDaVaga, sobrepor: r.sobrepor, ignorar: antigo.id,
    observacoes: r.observacoes, orientacoesConfirmadas: true,
    modalidade: r.modalidade || modalidadeDe_(p, antigo.description),
    autor: p.agendadoPor || '(lançado no Google)', autorEm: p.agendadoEm || ''
  });
  liberar_(antigo, user, 'Remarcado');
  return novo;
}

function agendamentosFuturos_(user, r) {
  const params = { timeMin: new Date().toISOString(), singleEvents: true, orderBy: 'startTime', maxResults: 20 };
  if (r.clienteId) params.privateExtendedProperty = 'clienteId=' + String(r.clienteId);
  else if (r.telefone) params.privateExtendedProperty = 'telefone=' + String(r.telefone).replace(/\D/g, '');
  else throw erro_('PARAMETRO', 'Informe clienteId ou telefone.');
  const items = (Calendar.Events.list(CONFIG.CALENDAR_ID, params).items || []).filter(ev => ev.status !== 'cancelled');
  return { ok: true, agendamentos: items.map(resumo_) };
}

/** F510 · os atendimentos que já passaram (até 5 anos), pelo nome ou pelo telefone, do mais recente ao mais antigo. */
function historico_(user, r) {
  const q = String(r.q || '').trim();
  if (q.replace(/\s/g, '').length < 2) throw erro_('PARAMETRO', 'Digite ao menos 2 letras.');
  const agora = new Date(), desde = new Date(agora.getTime() - 5 * 365 * 86400000);
  const items = (Calendar.Events.list(CONFIG.CALENDAR_ID, { q, timeMin: desde.toISOString(), timeMax: agora.toISOString(),
    singleEvents: true, orderBy: 'startTime', maxResults: 250 }).items || [])
    .filter(ev => ev.status !== 'cancelled' && ev.start && ev.start.dateTime && ehAtendimento_(ev));
  return { ok: true, atendimentos: items.reverse().slice(0, 40).map(resumo_) };
}

/* ---------------------------- Dias de atendimento (só o Paulo) ---------------------------- */

function soAdmin_(user) { if (user.papel !== 'admin') throw erro_('NAO_PERMITIDO', 'Só o Paulo muda os dias de atendimento.'); }
// F1431 · cada advogado abre e fecha a própria agenda; o Paulo (admin), as três (decisão do Paulo, 24.12.2026)
function semAcento_(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
function meuProfissional_(user) { const n = semAcento_(user && user.nome); return Object.keys(CONFIG.PROFISSIONAIS).find(k => semAcento_(CONFIG.PROFISSIONAIS[k].nome) === n) || null; }
function podeMexer_(user, prof) { return !!user && (user.papel === 'admin' || (!ehRobo_(user) && meuProfissional_(user) === prof.id)); }
function soDono_(user, prof) { if (!podeMexer_(user, prof)) throw erro_('NAO_PERMITIDO', 'Cada advogado muda apenas a própria agenda.'); }
function dataValida_(d) { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d || ''))) throw erro_('PARAMETRO', 'Data em formato inválido.'); return String(d); }
function atendimentosNaData_(prof, data) {
  return eventosDoDia_(data).filter(ev => ehAtendimento_(ev) && contaPara_(ev, prof)).length;
}

/** Dias fixos da semana (0 domingo ... 6 sábado). */
function definirDias_(user, r) {
  const prof = prof_(r.profissional);
  soDono_(user, prof);
  const dias = (r.dias || []).map(Number).filter(n => n >= 0 && n <= 6);
  if (!dias.length) throw erro_('PARAMETRO', 'Escolha ao menos um dia da semana.');
  const aj = ajustes_(); aj[prof.id] = Object.assign({}, aj[prof.id], { dias: Array.from(new Set(dias)).sort() });
  gravarAjustes_(aj);
  return { ok: true, dias: aj[prof.id].dias };
}

/** Troca pontual: deixa de atender em "de" e passa a atender em "para". */
function trocarDia_(user, r) {
  const prof = prof_(r.profissional);
  soDono_(user, prof);
  const de = r.de ? dataValida_(r.de) : null, para = r.para ? dataValida_(r.para) : null;
  if (!de && !para) throw erro_('PARAMETRO', 'Informe o dia que sai e o dia que entra.');
  const aj = ajustes_(); const a = Object.assign({ extras: [], folgas: [] }, aj[prof.id]);
  a.extras = a.extras || []; a.folgas = a.folgas || [];
  if (de) { a.extras = a.extras.filter(d => d !== de); if (atendeNoDia_(prof, de)) a.folgas.push(de); }
  if (para) { a.folgas = a.folgas.filter(d => d !== para); if (!atendeNoDia_(Object.assign({}, prof, { folgas: a.folgas, extras: a.extras }), para)) a.extras.push(para); }
  a.extras = Array.from(new Set(a.extras)).sort(); a.folgas = Array.from(new Set(a.folgas)).sort();
  aj[prof.id] = a; gravarAjustes_(aj);
  // quem já estava marcado no dia que saiu continua na agenda: o CRM avisa para remarcar
  return { ok: true, extras: a.extras, folgas: a.folgas, atendimentosNoDiaQueSai: de ? atendimentosNaData_(prof, de) : 0 };
}

function desfazerAjuste_(user, r) {
  const prof = prof_(r.profissional), data = dataValida_(r.data);
  soDono_(user, prof);
  const aj = ajustes_(); const a = aj[prof.id] || {};
  a.extras = (a.extras || []).filter(d => d !== data); a.folgas = (a.folgas || []).filter(d => d !== data);
  aj[prof.id] = a; gravarAjustes_(aj);
  return { ok: true, extras: a.extras, folgas: a.folgas };
}

/* F1243 · vagas e bloqueios por período (plano de autonomia do CRM, lote 3, 13.12.2026) */
function datasEntre_(de, ate) {
  de = dataValida_(de); ate = dataValida_(ate || de);
  if (ate < de) throw erro_('PARAMETRO', 'A data final vem antes da inicial.');
  const res = []; let d = dt_(de, '12:00');
  for (let i = 0; i < 93 && ymd_(d) <= ate; i++) { res.push(ymd_(d)); d = new Date(d.getTime() + 86400000); }
  if (res[res.length - 1] < ate) throw erro_('PARAMETRO', 'O período vai até 92 dias.');
  return res;
}
/** Cria a vaga ("001 - Livre" ou "002 - Livre") em cada horário de cada dia de atendimento do período, sem sobrepor evento do profissional. */
function abrirVagas_(user, r) {
  const prof = prof_(r.profissional), tipo = r.tipo === '002' ? '002' : '001';
  soDono_(user, prof);
  const hs = Array.from(new Set((r.horarios || []).filter(h => /^\d{2}:\d{2}$/.test(String(h))))).sort();
  // Desfazer do Fechar: recria as vagas exatas que saíram
  const pedidas = Array.isArray(r.vagas) ? r.vagas.filter(v => v && /^\d{4}-\d{2}-\d{2}$/.test(v.data) && /^\d{2}:\d{2}$/.test(v.inicio)) : null;
  if (!pedidas && !hs.length) throw erro_('PARAMETRO', 'Informe ao menos um horário.');
  const datas = pedidas ? Array.from(new Set(pedidas.map(v => v.data))).sort() : datasEntre_(r.de, r.ate).filter(d => atendeNoDia_(prof, d));
  const alvo = pedidas || [].concat.apply([], datas.map(d => hs.map(h => ({ data: d, inicio: h, tipo }))));
  if (alvo.length > 300) throw erro_('PARAMETRO', 'São mais de 300 vagas: divida o período.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const porDia = eventosDoPeriodo_(datas), bloq = bloqueadosDoPeriodo_(prof, datas, user), ids = [];
    let ocupadas = 0, bloqueadas = 0;
    alvo.forEach(v => {
      if (bloq[v.data]) { bloqueadas++; return; }
      const t = v.tipo === '002' ? '002' : '001', ini = dt_(v.data, v.inicio), fim = new Date(ini.getTime() + CONFIG.DURACAO[t] * 60000);
      if (eventosDoProfissional_(porDia[v.data] || [], prof).some(ev => sobrepoe_(ini, fim, new Date(ev.start.dateTime), new Date(ev.end.dateTime)))) { ocupadas++; return; }
      const ev = Calendar.Events.insert({ summary: t + ' - Livre', colorId: prof.cor,
        start: { dateTime: ini.toISOString(), timeZone: CONFIG.TZ }, end: { dateTime: fim.toISOString(), timeZone: CONFIG.TZ },
        extendedProperties: { private: { profissional: prof.id, abertaPor: user.nome, abertaEm: agora_(), modelo: r.gerador ? '1' : '' } } }, CONFIG.CALENDAR_ID);
      (porDia[v.data] = porDia[v.data] || []).push(ev); ids.push(ev.id);
    });
    if (pedidas && !r.gerador) { const aj = ajustes_(), a = Object.assign({}, aj[prof.id]), hf = Object.assign({}, a.horasFechadas);
      pedidas.forEach(v => { if (hf[v.data]) hf[v.data] = hf[v.data].filter(h => h !== v.inicio); });
      a.horasFechadas = hf; aj[prof.id] = a; gravarAjustes_(aj); }
    return { ok: true, criadas: ids.length, ids, ocupadas, bloqueadas, dias: datas.length };
  } finally { lock.releaseLock(); }
}
/** Retira as vagas livres do profissional no período (ou as de ids); devolve-as para o Desfazer recriar. */
function fecharVagas_(user, r) {
  const prof = prof_(r.profissional);
  soDono_(user, prof);
  const datas = datasEntre_(r.de, r.ate), so = Array.isArray(r.ids) ? r.ids : null;
  const porDia = eventosDoPeriodo_(datas), saiu = [];
  datas.forEach(d => (porDia[d] || []).forEach(ev => {
    if (!ehVaga_(ev) || !contaPara_(ev, prof) || (so && so.indexOf(ev.id) < 0)) return;
    Calendar.Events.remove(CONFIG.CALENDAR_ID, ev.id);
    saiu.push({ data: d, inicio: hm_(new Date(ev.start.dateTime)), tipo: tipoDaVaga_(ev) || tipoPelaDuracao_(ev) });
  }));
  // F1433 · o horário fechado à mão não volta pela semana padrão
  if (saiu.length) { const aj = ajustes_(), a = Object.assign({}, aj[prof.id]), hf = Object.assign({}, a.horasFechadas);
    saiu.forEach(v => { hf[v.data] = Array.from(new Set((hf[v.data] || []).concat(v.inicio))).sort(); });
    const hoje = ymd_(new Date()); Object.keys(hf).forEach(d => { if (d < hoje) delete hf[d]; });
    a.horasFechadas = hf; aj[prof.id] = a; gravarAjustes_(aj); }
  return { ok: true, fechadas: saiu.length, vagas: saiu };
}
/** Bloqueia os dias de atendimento do período (folgas), como o "Não atende em" de cada dia. */
function bloquearPeriodo_(user, r) {
  const prof = prof_(r.profissional), datas = datasEntre_(r.de, r.ate).filter(d => atendeNoDia_(prof, d));
  soDono_(user, prof);
  const aj = ajustes_(); const a = Object.assign({ extras: [], folgas: [] }, aj[prof.id]);
  a.extras = (a.extras || []).filter(d => datas.indexOf(d) < 0);
  a.folgas = Array.from(new Set((a.folgas || []).concat(datas))).sort();
  // F1431 · o motivo (férias, audiência...) aparece à equipe, nunca ao cliente
  const motivo = String(r.motivo || '').trim().slice(0, 60);
  a.motivos = Object.assign({}, a.motivos); datas.forEach(d => { if (motivo) a.motivos[d] = motivo; else delete a.motivos[d]; });
  aj[prof.id] = a; gravarAjustes_(aj);
  const evs = eventosDoPeriodo_(datas);
  // o atendimento marcado nunca sai: volta para o CRM escolher Manter ou Remarcar
  const afetados = [].concat.apply([], datas.map(d => (evs[d] || []).filter(ev => ehAtendimento_(ev) && contaPara_(ev, prof)).map(resumo_)));
  const google = espelharFechados_(prof_(prof.id), datas);
  return { ok: true, bloqueados: datas, folgas: a.folgas, atendimentos: afetados.length, afetados, google };
}
function desbloquearPeriodo_(user, r) {
  const prof = prof_(r.profissional), datas = Array.isArray(r.datas) ? r.datas : datasEntre_(r.de, r.ate);
  soDono_(user, prof);
  const aj = ajustes_(); const a = Object.assign({ extras: [], folgas: [] }, aj[prof.id]);
  a.folgas = (a.folgas || []).filter(d => datas.indexOf(d) < 0);
  a.motivos = Object.assign({}, a.motivos); datas.forEach(d => delete a.motivos[d]);
  aj[prof.id] = a; gravarAjustes_(aj);
  const google = espelharFechados_(prof_(prof.id), datas.slice().sort());
  return { ok: true, folgas: a.folgas, google };
}
/** F1431 · Abrir a partir de: reabre o profissional fechado pelo recesso (FECHADO_DESDE) sem publicar o script; data vazia volta a fechar. */
function reabrir_(user, r) {
  const prof = prof_(r.profissional);
  soDono_(user, prof);
  const data = r.data ? dataValida_(r.data) : '';
  const aj = ajustes_(); const antes = prof.reabre;
  aj[prof.id] = Object.assign({}, aj[prof.id], { reabre: data });
  gravarAjustes_(aj);
  const google = espelharTodos_(prof_(prof.id));
  return { ok: true, reabre: data, antes, google };
}

/* F1436 · histórico das mudanças da agenda (quem abriu, fechou ou marcou compromisso), as 60 últimas */
const ROTULO_AJUSTE_ = { definirDias: 'mudou os dias fixos', trocarDia: 'trocou um dia', desfazerAjuste: 'desfez uma troca',
  abrirVagas: 'abriu vagas', fecharVagas: 'fechou vagas', bloquearPeriodo: 'fechou', desbloquearPeriodo: 'reabriu',
  reabrir: 'mudou a reabertura do recesso', salvarModelo: 'salvou a semana padrão', compromisso: 'marcou compromisso' };
function registrarAjuste_(user, r) {
  try {
    const props = PropertiesService.getScriptProperties(), h = JSON.parse(props.getProperty('HISTORICO_AJUSTES') || '[]');
    const datas = Array.isArray(r.datas) ? r.datas.join(', ') : [r.de, r.ate, r.data, r.para].filter(Boolean).filter((d, i, l) => l.indexOf(d) === i).join(' a ');
    const acao = r.acao === 'compromisso' && r.remover ? 'apagou compromisso' : ROTULO_AJUSTE_[r.acao];
    h.unshift({ em: agora_(), quem: user.nome, prof: String(r.profissional || ''), acao, datas, motivo: String(r.motivo || r.texto || '').slice(0, 60) });
    props.setProperty('HISTORICO_AJUSTES', JSON.stringify(h.slice(0, 60)));
  } catch (e) {}   // o histórico nunca impede a mudança
}
function historicoAjustes_(prof) {
  return JSON.parse(PropertiesService.getScriptProperties().getProperty('HISTORICO_AJUSTES') || '[]').filter(x => x.prof === prof.id).slice(0, 20);
}

/** F1434 · compromisso do advogado (audiência, consulta médica): ocupa o horário na cor dele e fecha as vagas livres que cobre.
    Com remover, apaga apenas o compromisso criado por esta ação. */
function compromisso_(user, r) {
  const prof = prof_(r.profissional);
  soDono_(user, prof);
  if (r.remover) {
    const ev = Calendar.Events.get(CONFIG.CALENDAR_ID, String(r.remover)), p = (ev.extendedProperties && ev.extendedProperties.private) || {};
    if (p.compromisso !== '1' || p.profissional !== prof.id) throw erro_('NAO_PERMITIDO', 'Este evento não é um compromisso criado pelo CRM.');
    Calendar.Events.remove(CONFIG.CALENDAR_ID, ev.id);
    return { ok: true, removido: ev.id };
  }
  const data = dataValida_(r.data), ini = String(r.inicio || ''), fim = String(r.fim || '');
  if (!/^\d{2}:\d{2}$/.test(ini) || !/^\d{2}:\d{2}$/.test(fim) || fim <= ini) throw erro_('PARAMETRO', 'Informe o início e o fim do compromisso.');
  const a = dt_(data, ini), b = dt_(data, fim), texto = String(r.texto || '').trim().slice(0, 80);
  const ev = Calendar.Events.insert({ summary: 'Compromisso' + (texto ? ': ' + texto : ''), colorId: prof.cor,
    start: { dateTime: a.toISOString(), timeZone: CONFIG.TZ }, end: { dateTime: b.toISOString(), timeZone: CONFIG.TZ },
    extendedProperties: { private: { profissional: prof.id, compromisso: '1', abertaPor: user.nome, abertaEm: agora_() } } }, CONFIG.CALENDAR_ID);
  const cobre = (eventosDoPeriodo_([data])[data] || []).filter(v => ehVaga_(v) && contaPara_(v, prof) &&
    new Date(v.start.dateTime) < b && new Date(v.end.dateTime) > a).map(v => v.id);
  const f = cobre.length ? fecharVagas_(user, { profissional: prof.id, de: data, ate: data, ids: cobre }) : { vagas: [] };
  return { ok: true, id: ev.id, vagas: f.vagas };
}

/* F1433 · semana padrão: os horários de cada dia da semana viram vagas nas próximas semanas, sem tocar em atendimento */
const GERADOR_ = { nome: 'Semana padrão', papel: 'admin' };
const JANELA_MODELO_DIAS = 56, MAX_VAGAS_POR_RODADA = 80;
function normalizarModelo_(m) {
  const out = {};
  Object.keys(m || {}).forEach(k => { const d = Number(k); if (!(d >= 0 && d <= 6)) return;
    const hs = (m[k] || []).filter(x => Array.isArray(x) && /^\d{2}:\d{2}$/.test(String(x[0]))).map(x => [String(x[0]), x[1] === '002' ? '002' : '001']);
    const vistos = {}; out[d] = hs.filter(x => !vistos[x[0]] && (vistos[x[0]] = 1)).sort((a, b) => a[0] < b[0] ? -1 : 1); });
  return out;
}
/** As vagas que faltam no período, pelo modelo; o abrirVagas_ não cria sobre evento do profissional nem em dia fechado. */
function vagasDoModelo_(prof, datas) {
  if (!prof.modelo) return [];
  const agora = new Date();
  return [].concat.apply([], datas.filter(d => atendeNoDia_(prof, d)).map(d => (prof.modelo[diaSemana_(d)] || [])
    .filter(x => (prof.horasFechadas[d] || []).indexOf(x[0]) < 0 && dt_(d, x[0]) > agora)
    .map(x => ({ data: d, inicio: x[0], tipo: x[1] }))));
}
function gerarVagas_(prof, max) {
  const hoje = ymd_(new Date()), fim = ymd_(new Date(dt_(hoje, '12:00').getTime() + (JANELA_MODELO_DIAS - 1) * 86400000));
  const alvo = vagasDoModelo_(prof, datasEntre_(hoje, fim));
  if (!alvo.length) return { criadas: 0 };
  // shortcut: o abrirVagas_ relê o período inteiro a cada lote; dividir por semana se o tempo da chamada pesar
  return abrirVagas_(GERADOR_, { profissional: prof.id, vagas: alvo.slice(0, max || MAX_VAGAS_POR_RODADA), gerador: true });
}
/** Uma vez por dia, na primeira chamada, completa a janela de cada profissional que tem semana padrão. */
// F1565 · o dia fechado no CRM continuava "Livre" no Google e a equipe agendava por lá: a vaga do dia em que o CRM não atende
// vira "Fechado · ..." (marca fechada=1, título guardado) e volta a "Livre" quando o dia reabre. Nada é apagado.
const PREFIXO_FECHADO_ = 'Fechado · ', JANELA_ESPELHO_DIAS = 90;
function espelharFechados_(prof, datas) {
  if (!datas.length) return { fechadas: 0, reabertas: 0 };
  const bloq = bloqueadosDoPeriodo_(prof, datas, GERADOR_), aberto = d => atendeNoDia_(prof, d) && !bloq[d];
  const porDia = eventosDoPeriodo_(datas); let fechadas = 0, reabertas = 0;
  datas.filter(d => !aberto(d)).forEach(d => (porDia[d] || []).forEach(ev => {
    // shortcut: até 150 vagas por chamada; o resto fecha na rodada seguinte (cada patch custa uma chamada ao Google)
    if (!ehVaga_(ev) || !contaPara_(ev, prof) || fechadas >= 150) return;
    const p = Object.assign({}, (ev.extendedProperties || {}).private, { fechada: '1', tituloLivre: ev.summary || '' });
    Calendar.Events.patch({ summary: PREFIXO_FECHADO_ + (ev.summary || ''), extendedProperties: { private: p } }, CONFIG.CALENDAR_ID, ev.id); fechadas++;
  }));
  const marcadas = Calendar.Events.list(CONFIG.CALENDAR_ID, { timeMin: dt_(datas[0], '00:00').toISOString(),
    timeMax: dt_(datas[datas.length - 1], '23:59').toISOString(), singleEvents: true, maxResults: 2500, privateExtendedProperty: 'fechada=1' });
  (marcadas.items || []).forEach(ev => {
    const p = (ev.extendedProperties || {}).private || {}, d = ev.start && ev.start.dateTime ? ymd_(new Date(ev.start.dateTime)) : '';
    if (ev.status === 'cancelled' || !d || datas.indexOf(d) < 0 || !aberto(d)) return;
    if (donoDoEvento_(ev) !== prof.id && !(donoDoEvento_(ev) === null && prof.id === CONFIG.PADRAO)) return;
    const titulo = p.tituloLivre || String(ev.summary || '').replace(PREFIXO_FECHADO_, '');
    Calendar.Events.patch({ summary: titulo, extendedProperties: { private: Object.assign({}, p, { fechada: '', tituloLivre: '' }) } }, CONFIG.CALENDAR_ID, ev.id); reabertas++;
  });
  return { fechadas, reabertas };
}
function espelharTodos_(prof) {
  const hoje = ymd_(new Date());
  return espelharFechados_(prof, datasEntre_(hoje, ymd_(new Date(dt_(hoje, '12:00').getTime() + (JANELA_ESPELHO_DIAS - 1) * 86400000))));
}
function gerarDoDia_() {
  const props = PropertiesService.getScriptProperties(), hoje = ymd_(new Date());
  if (props.getProperty('MODELO_GERADO_EM') === hoje) return;
  props.setProperty('MODELO_GERADO_EM', hoje);
  Object.keys(CONFIG.PROFISSIONAIS).forEach(k => { try { gerarVagas_(prof_(k)); } catch (e) {} try { espelharTodos_(prof_(k)); } catch (e) {} });
}
/** Salva a semana padrão; retira as vagas livres que a semana padrão criou e saíram do modelo; cria as que faltam. */
function salvarModelo_(user, r) {
  const prof = prof_(r.profissional);
  soDono_(user, prof);
  const modelo = normalizarModelo_(r.modelo), antes = prof.modelo;
  const aj = ajustes_(); aj[prof.id] = Object.assign({}, aj[prof.id], { modelo });
  gravarAjustes_(aj);
  const novo = prof_(prof.id), hoje = ymd_(new Date());
  const datas = datasEntre_(hoje, ymd_(new Date(dt_(hoje, '12:00').getTime() + (JANELA_MODELO_DIAS - 1) * 86400000)));
  const porDia = eventosDoPeriodo_(datas); let retiradas = 0;
  datas.forEach(d => (porDia[d] || []).forEach(ev => {
    const p = (ev.extendedProperties && ev.extendedProperties.private) || {};
    if (p.modelo !== '1' || !ehVaga_(ev) || !contaPara_(ev, novo)) return;
    const h = hm_(new Date(ev.start.dateTime)), m = (modelo[diaSemana_(d)] || []).find(x => x[0] === h);
    if (m && atendeNoDia_(novo, d) && (tipoDaVaga_(ev) || tipoPelaDuracao_(ev)) === m[1]) return;
    Calendar.Events.remove(CONFIG.CALENDAR_ID, ev.id); retiradas++;
  }));
  const g = gerarVagas_(novo, 250);
  return { ok: true, modelo, antes, criadas: g.criadas || 0, retiradas };
}

/** F1452 · os horários e códigos para abrir um dia: a semana padrão do dia da semana; sem ela, o mesmo dia da semana mais recente,
 *  até 8 semanas antes, com vaga ou atendimento do profissional. Apenas lê: nada é criado. */
function modeloDoDia_(user, r) {
  const prof = prof_(r.profissional); soDono_(user, prof); dataValida_(r.data);
  const pad = (prof.modelo || {})[diaSemana_(r.data)] || [];
  if (pad.length) return { ok: true, horarios: pad, fonte: 'semana padrão' };
  for (let i = 1; i <= 8; i++) {
    const d = ymd_(new Date(dt_(r.data, '12:00').getTime() - 7 * i * 86400000));
    const hs = {}; eventosDoProfissional_(eventosDoDia_(d), prof).forEach(ev => {
      const t = ehVaga_(ev) ? (tipoDaVaga_(ev) || tipoPelaDuracao_(ev)) : ehAtendimento_(ev) ? ev.summary.match(CONFIG.REGEX_ATENDIMENTO)[1] : null;
      if (t) hs[hm_(new Date(ev.start.dateTime))] = t; });
    const lista = Object.keys(hs).sort().map(h => [h, hs[h]]);
    if (lista.length) return { ok: true, horarios: lista, fonte: d };
  }
  return { ok: true, horarios: [], fonte: '' };
}

/** F1452 · ordem do Paulo (24.12.2026), cumprida uma vez: ele atende em 06/01 e 20/01/2027, com os horários da última quarta com vagas,
 *  e não atende em 13/01/2027. Fica no histórico de Minha agenda e se desfaz pelos botões Reabrir e Fechar vagas. */
function ordemF1452_() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('ORDEM_F1452')) return;
  props.setProperty('ORDEM_F1452', agora_());
  const quem = { nome: 'Paulo (ordem de 24.12)', papel: 'admin' };
  try {
    bloquearPeriodo_(quem, { profissional: 'paulo', de: '2027-01-13', ate: '2027-01-13', motivo: 'Não atende' });
    registrarAjuste_(quem, { acao: 'bloquearPeriodo', profissional: 'paulo', de: '2027-01-13', ate: '2027-01-13', motivo: 'Não atende' });
    ['2027-01-06', '2027-01-20'].forEach(d => {
      const m = modeloDoDia_(quem, { profissional: 'paulo', data: d });
      if (!m.horarios.length) return;
      abrirVagas_(quem, { profissional: 'paulo', vagas: m.horarios.map(x => ({ data: d, inicio: x[0], tipo: x[1] })) });
      registrarAjuste_(quem, { acao: 'abrirVagas', profissional: 'paulo', de: d, ate: d });
    });
  } catch (e) { props.setProperty('ORDEM_F1452', 'falhou: ' + e.message); }
}

/* ---------------------------- Teste no editor ---------------------------- */

function testeDisponibilidade() {
  ['paulo', 'marcos', 'amanda'].forEach(p =>
    Logger.log(JSON.stringify(disponibilidade_({ nome: 'Teste', papel: 'admin' }, { profissional: p, dias: 3 }), null, 2)));
}
