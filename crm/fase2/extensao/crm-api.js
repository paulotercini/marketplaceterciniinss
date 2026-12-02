// TUDO O QUE FALA COM O CRM MORA AQUI, e roda no service worker da extensão.
//
// Duas razões, e as duas custaram uma rodada de erro:
//
// 1. O BANCO NÃO DEIXA LER NADA COM A CHAVE ANÔNIMA. A tabela `casos` tem RLS
//    com política só para quem entrou (`to authenticated`). Com a chave
//    anônima o PostgREST responde 200 com lista VAZIA — não um erro. Foi por
//    isso que a extensão anunciou "nenhuma ficha tem número de recurso" com o
//    escritório inteiro cadastrado: ela não estava vendo nada, e nada e vazio
//    são indistinguíveis daquele lado. A extensão precisa entrar como você.
//
// 2. Requisição a outro domínio pertence ao service worker, não à página do
//    portal: aqui valem as host_permissions da extensão e nenhuma política de
//    segurança do site atrapalha.
//
// A SENHA NUNCA É GUARDADA. O login acontece uma vez, na tela de configuração;
// daqui em diante vive só o refresh_token, que o Supabase troca a cada uso e
// que você pode revogar quando quiser.

// endereço e chave vão em CABEÇALHO HTTP, que só aceita ASCII: um espaço
// invisível ou um "…" colado junto da chave derrubava o fetch inteiro com
// "String contains non ISO-8859-1 code point". Tudo que não é ASCII visível
// cai fora aqui — a chave e o endereço legítimos nunca têm nada disso.
export const soAscii = s => String(s || '').replace(/[^!-~]/g, '');

export async function config() {
  const c = await chrome.storage.local.get(['url', 'chave']);
  const url = soAscii(c.url).replace(/\/$/, ''), chave = soAscii(c.chave);
  if (!url || !chave) throw new Error('Configure o endereço do CRM na extensão (⚙)');
  return { url, chave };
}

let acesso = null;          // { token, ate } — vale ~1h; uma renovação por rodada basta

// login de verdade, feito uma única vez na tela de configuração
export async function entrar(email, senha) {
  const { url, chave } = await config();
  const r = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: chave, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: String(email || '').trim(), password: senha || '' }),
  });
  const j = await r.json().catch(() => ({}));
  // 401 "Invalid API key" é a CHAVE do Supabase errada, não a senha — medido
  // em 15.09: senha errada é 400 invalid_credentials; chave errada é 401
  if (!r.ok) throw new Error(
    /api key/i.test(j.message || j.msg || '') || r.status === 401
      ? 'a chave do Supabase não confere — cole de novo em ⚙ (é a "chave anônima" das Configurações do CRM)'
    : r.status === 400 ? 'e-mail ou senha não conferem'
    : j.error_description || j.msg || `falha no login (${r.status})`);
  const quem = (j.user && j.user.email) || String(email || '').trim();
  await chrome.storage.local.set({ refresh: j.refresh_token, quem });
  acesso = { token: j.access_token, ate: Date.now() + (j.expires_in || 3600) * 1000 };
  return quem;
}

export async function sair() {
  acesso = null;
  await chrome.storage.local.remove(['refresh', 'quem']);
}

export async function cracha() {
  if (acesso && acesso.ate > Date.now() + 60000) return acesso.token;
  const { url, chave } = await config();
  const refresh = soAscii((await chrome.storage.local.get(['refresh'])).refresh);
  if (!refresh) throw new Error('entre no CRM pela extensão (⚙) — sem isso o banco não devolve nada');
  const r = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: chave, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refresh }),
  });
  if (!r.ok) {
    acesso = null;
    // só apaga o crachá quando o servidor DIZ que ele não vale; queda de rede
    // não pode custar o login
    if (r.status === 400 || r.status === 401) await chrome.storage.local.remove(['refresh']);
    throw new Error(r.status === 400 || r.status === 401
      ? 'a sessão do CRM venceu — entre de novo em ⚙ configurar'
      : `não consegui renovar a sessão do CRM (${r.status})`);
  }
  const j = await r.json();
  if (j.refresh_token) await chrome.storage.local.set({ refresh: j.refresh_token });
  acesso = { token: j.access_token, ate: Date.now() + (j.expires_in || 3600) * 1000 };
  return j.access_token;
}

async function cabecalhos() {
  const { chave } = await config();
  return { apikey: chave, Authorization: 'Bearer ' + await cracha(),
           'Content-Type': 'application/json' };
}

// "JWT issued at future" (PGRST303): o relógio do autenticador do Supabase
// corre segundos À FRENTE do relógio do banco, e o crachá recém-renovado
// nasce "no futuro". Passa sozinho — esperar alguns segundos resolve. Sem
// esta paciência, uma coleta inteira do PJe era jogada fora por causa disso.
async function fetchTeimoso(url, opts) {
  for (let tent = 0; ; tent++) {
    const r = await fetch(url, opts);
    if (r.status !== 401 || tent >= 2) return r;
    const texto = await r.clone().text();
    if (!/PGRST303|issued at future/i.test(texto)) return r;
    await new Promise(res => setTimeout(res, 4000 * (tent + 1)));
  }
}

// uma coleta = uma linha na fila. O CRM decide o que fazer com ela.
// [03.10.2026] a coleta é o produto de minutos de leitura do portal: queda
// de rede ou 5xx na entrega não pode jogá-la fora — três tentativas, com
// pausa. Recusa de verdade (4xx) continua sendo erro na hora.
export async function enviar(fonte, dados) {
  const { url } = await config();
  const corpo = JSON.stringify({ fonte, dados });
  for (let tent = 0; ; tent++) {
    let r;
    try {
      r = await fetchTeimoso(`${url}/rest/v1/coletas`, {
        method: 'POST', headers: { ...await cabecalhos(), Prefer: 'return=minimal' }, body: corpo });
    } catch (e) {
      if (tent >= 2) throw new Error(`não consegui entregar ao CRM (${e.message || e})`);
      await new Promise(res => setTimeout(res, 5000 * (tent + 1))); continue;
    }
    if (r.ok) return true;
    if (r.status < 500 || tent >= 2) throw new Error(`o CRM recusou (${r.status}): ${(await r.text()).slice(0, 120)}`);
    await new Promise(res => setTimeout(res, 5000 * (tent + 1)));
  }
}

// O PostgREST corta a resposta em 1.000 linhas SEM avisar, e o `limit=5000`
// não muda isso: o que passava do corte sumia da rodada. Página a página, em
// ordem fixa, até a página vazia (vale também se o teto do banco for menor).
async function lerTudo(caminho, cab) {
  const { url } = await config();
  const fora = [];
  for (;;) {
    const r = await fetchTeimoso(`${url}/rest/v1/${caminho}&order=id&limit=1000&offset=${fora.length}`, { headers: cab });
    if (!r.ok) throw new Error(String(r.status));
    const l = await r.json();
    if (!Array.isArray(l) || !l.length) return fora;
    fora.push(...l);
  }
}

// Os processos que o CRM quer que sejam consultados no e-Recursos.
//
// A LISTA A CONSULTAR é `crps_nups` (o número que a ficha guarda); `crps` é o
// RESULTADO da última consulta. Pedir o resultado — como esta função fazia —
// devolvia vazio justamente na primeira vez, que é quando a extensão serve.
// Devolve TAMBÉM quantas fichas foram lidas. Sem esse número, "nenhum recurso
// cadastrado" e "não estou enxergando nada" viram a mesma frase — e foi
// exatamente aí que a extensão passou duas rodadas dizendo a coisa errada com
// toda a convicção.
export async function nups() {
  const cab = await cabecalhos();
  // `arquivados` diz quais recursos o escritório marcou 🗄 no CRM — é o que
  // permite ao coletor pular os que não movimentam mais. Banco antigo sem a
  // coluna não derruba a coleta: repete a consulta sem ela.
  let linhas;
  try { linhas = await lerTudo('casos?select=crps_nups,crps_nup,arquivados&encerrado_em=is.null', cab); }
  catch (e) {
    try { linhas = await lerTudo('casos?select=crps_nups,crps_nup&encerrado_em=is.null', cab); }
    catch (e2) { throw new Error(`não consegui ler os recursos do CRM (${e2.message})`); }
  }
  const nupsDe = l => [...(Array.isArray(l.crps_nups) ? l.crps_nups : []), l.crps_nup]
    .map(n => String(n == null ? '' : n).replace(/\D/g, '')).filter(d => d.length >= 15 && d.length <= 25);
  const fora = new Set(), arq = new Set();
  for (const l of linhas)
    for (const d of nupsDe(l)) {
      fora.add(d);
      if ((l.arquivados || {})['crps:' + d]) arq.add(d);
    }
  // recurso de caso ENCERRADO que o coletor ainda acha no portal era tratado
  // como novo para sempre: vai como arquivado, salvo se também está em caso
  // aberto. Falhar aqui não derruba a coleta
  try {
    for (const l of await lerTudo('casos?select=crps_nups,crps_nup&encerrado_em=not.is.null&or=(crps_nup.not.is.null,crps_nups.neq.[])', cab))
      for (const d of nupsDe(l)) if (!fora.has(d)) arq.add(d);
  } catch (e) { console.warn('[CRM] recursos de casos encerrados:', e.message); }
  return { nups: [...fora], arquivados: [...arq], fichas: linhas.length };
}

// Os processos do TJSP que o CRM conhece — a lista-mãe do coletor do e-SAJ.
//
// A consulta por OAB do e-SAJ só devolve os processos em que a OAB está
// cadastrada na parte (68 de um acervo bem maior, medido em 15.09.2026); o
// acervo de verdade está nas fichas: `casos.processo` e `casos.processos[]`,
// todo número com ".8.26." no meio (justiça estadual, TJSP). Só ficha aberta
// (encerrado_em nulo) — caso encerrado não precisa de movimento.
// 1.24 · o assunto do caso diz se é previdenciário; sem assunto ainda, vale
// como se fosse. Falência, execução, cobrança, ação contra banco ficam de fora
export const previdenciario = b => !b || /apos|aux|esp[eé]cie|revis|cnis|bpc|loas|pens[aã]o|rural|incapac|acidente|reclus|matern|sal[aá]rio|benef|recurso|apura|inss|previd|defici/i.test(b);
export async function processosTjsp() {
  let linhas;
  try { linhas = await lerTudo('casos?select=processo,processos,beneficio&encerrado_em=is.null', await cabecalhos()); }
  catch (e) { throw new Error(`não consegui ler os processos do CRM (${e.message})`); }
  const fora = new Set(), comDocs = new Set();
  const pega = (v, prev) => { const m = String(v || '').match(/\d{7}-\d{2}\.\d{4}\.8\.26\.\d{4}/); if (m) { fora.add(m[0]); if (prev) comDocs.add(m[0]); } };
  for (const l of linhas) {
    const prev = previdenciario(l.beneficio);
    pega(l.processo, prev);
    for (const p of (Array.isArray(l.processos) ? l.processos : [])) pega(p && (p.numero || p), prev);
  }
  // numeros: as movimentações de todo caso aberto; comDocs: só os previdenciários baixam peças
  return { numeros: [...fora], comDocs: [...comDocs], fichas: linhas.length };
}

// o que o popup mostra no "testar conexão": responde de uma vez quem está
// logado, quanto o banco devolve e quanto disso tem número de recurso
export async function diagnostico() {
  const { quem } = await chrome.storage.local.get(['quem']);
  const { nups: lista, fichas } = await nups();
  return { quem: quem || null, fichas, recursos: lista.length };
}

// ── F184 · os DOCUMENTOS dos andamentos, no bucket privado "anexos" ────────
// O caminho é determinístico (docs-regras.js): perguntar se o arquivo já está
// lá é o que poupa baixar de novo a mesma sentença a cada coleta.
export async function docExiste(caminho) {
  const { url } = await config();
  const r = await fetchTeimoso(`${url}/storage/v1/object/info/authenticated/anexos/${caminho}`,
    { headers: await cabecalhos() });
  return r.ok;
}

// sobe o arquivo (vem em base64 do content script: mensagem entre partes da
// extensão só leva JSON). Já existir não é erro — é a mesma sentença de antes.
export async function guardarDoc(caminho, tipo, b64) {
  const { url } = await config();
  const bin = Uint8Array.from(atob(b64 || ''), c => c.charCodeAt(0));
  if (!bin.length) throw new Error('documento vazio');
  const r = await fetchTeimoso(`${url}/storage/v1/object/anexos/${caminho}`, {
    method: 'POST',
    headers: { ...await cabecalhos(), 'Content-Type': tipo || 'application/octet-stream', 'x-upsert': 'false' },
    body: bin,
  });
  if (r.ok) return { caminho, bytes: bin.length };
  const t = await r.text();
  if (r.status === 409 || /already exists|Duplicate/i.test(t)) return { caminho, bytes: bin.length };
  throw new Error(`o CRM recusou o documento (${r.status}): ${t.slice(0, 120)}`);
}

// F186 · o crachá para o content script subir o arquivo DIRETO ao Storage:
// a mensagem entre partes da extensão tem teto de 64 MiB (e o base64 ainda
// soma um terço), e um "Documentos Diversos" escaneado do e-SAJ passou disso.
// O crachá vai só para o mundo isolado da extensão, não para a página.
export async function acessoStorage() {
  const { url, chave } = await config();
  return { url, chave, token: await cracha() };
}

// F186 · o que já está guardado numa pasta do bucket, de uma vez: perguntar
// documento por documento eram 1.400 idas ao banco numa rodada do e-SAJ
export async function docsExistentes(prefixo) {
  const { url } = await config();
  const nomes = [];
  for (let offset = 0; ; offset += 1000) {
    const r = await fetchTeimoso(`${url}/storage/v1/object/list/anexos`, { method: 'POST',
      headers: await cabecalhos(), body: JSON.stringify({ prefix: prefixo, limit: 1000, offset }) });
    if (!r.ok) throw new Error(`não consegui listar ${prefixo} (${r.status})`);
    const lista = await r.json();
    for (const o of lista) if (o && o.name && o.id) nomes.push(prefixo + o.name);
    if (lista.length < 1000) return { nomes };
  }
}

// F190 · o processo MOVIMENTOU desde a última cronologia entregue? O acervo
// dá o último movimento (data + texto); a cronologia já entregue, os itens.
// Quem nunca foi completado movimentou. Mesmo dia: conta como novo se o
// texto não está entre os daquele dia (o acervo não dá hora comparável).
export function movimentou(mov, itens) {
  if (!itens) return true;
  if (!mov) return false;
  const topo = itens.reduce((m, i) => (i.data > m ? i.data : m), '');
  if (mov.data !== topo) return mov.data > topo;
  const t = String(mov.texto || '').trim().toLowerCase();
  return !itens.some(i => i.data === topo && (i.textos || []).some(x => String(x).trim().toLowerCase() === t));
}

// F385 · a mesma regra do PJE_REGRAS.chegouAoInicio (o módulo do worker não o carrega)
const chegouAoInicio = (itens = []) => {
  const k = itens.findIndex(i => (i.textos || []).some(t => /distribu[ií]d|recebido pelo distribuidor|autuad|redistribu/i.test(t)));
  return itens.some(i => (i.docs || []).some(d => /peti[cç][aã]o inicial/i.test(d.nome || ''))) || (k >= 0 && k < itens.length - 1);
};
// F187 · os processos do PJe para completar: o endereço dos "Autos Digitais"
// (id + ca) sai das últimas coletas do acervo, e só entra processo que tem
// caso aberto no CRM — sem caso, os documentos não teriam onde morar.
// F190 · e só o que movimentou desde a última vez: reabrir os 182 toda rodada
// levava horas, caía no meio e recomeçava do primeiro
export async function acervoPje() {
  const { url } = await config();
  const cab = await cabecalhos();
  const r = await fetchTeimoso(`${url}/rest/v1/coletas?select=dados&fonte=eq.pje&dados->>sistema=is.null&order=criado_em.desc&limit=40`, { headers: cab });
  if (!r.ok) throw new Error(`não consegui ler as coletas do PJe (${r.status})`);
  let casos;
  try { casos = await lerTudo('casos?select=processo,processos&encerrado_em=is.null', cab); }
  catch (e) { throw new Error(`não consegui ler os casos (${e.message})`); }
  const dig = v => String(v == null ? '' : v).replace(/\D/g, '');
  const doCrm = new Set();
  for (const k of casos) {
    if (dig(k.processo)) doCrm.add(dig(k.processo));
    for (const p of (Array.isArray(k.processos) ? k.processos : [])) if (dig(p && (p.numero || p))) doCrm.add(dig(p.numero || p));
  }
  // a última cronologia entregue de cada processo; F597: a entrega passou a ser
  // por processo, por isso a janela cresceu de 100 para 500 coletas
  const rp = await fetchTeimoso(`${url}/rest/v1/coletas?select=dados&fonte=eq.pje-processo&order=criado_em.desc&limit=500`, { headers: cab });
  if (!rp.ok) throw new Error(`não consegui ler as cronologias entregues (${rp.status})`);
  // por host:número — o mesmo número existe no 1º e no 2º grau, e a cronologia
  // de um grau dava o outro por completado. Entrega antiga sem host reabre uma vez
  const feitos = new Map(), inicioVisto = new Set();
  for (const c of await rp.json()) {
    const d = c.dados || {};
    for (const p of (Array.isArray(d.lote) ? d.lote : [d])) {
      const k = p && p.numero && (p.host || d.host || '') + ':' + dig(p.numero);
      if (k && !feitos.has(k)) feitos.set(k, p.itens || []);
      // F597 · a rolagem curta não chega ao início: vale o início lido em qualquer entrega
      if (k && chegouAoInicio(p.itens || [])) inicioVisto.add(k);
    }
  }
  // documento que FALHOU traz o processo de volta, até 3 tentativas por
  // documento. Só o `falhou`: a peça que não se baixa de propósito (processo
  // arquivado) contava como pendente e reabria o processo por 3 rodadas. A
  // tentativa é gasta em gastarTentativas, depois de o processo ser lido e entregue
  const tent = (await chrome.storage.local.get('pje_tentativas')).pje_tentativas || {};
  const pendentes = itens => (itens || []).flatMap(i => i.docs || []).filter(d => d.falhou && !d.caminho && d.id && (tent[d.id] || 0) < 3);
  const vistos = new Map();
  for (const c of await r.json()) {
    const d = c.dados || {};
    if (d.sistema || !/pje[12]g\.trf3\.jus\.br/.test(d.host || '')) continue;      // só o PJe do TRF3
    for (const p of (d.processos || [])) {
      const num = dig(p.numero), chave = d.host + ':' + num;
      if (!p.id || !p.ca || !doCrm.has(num) || vistos.has(chave)) continue;
      const ja = feitos.get(chave), faltam = pendentes(ja), viuInicio = inicioVisto.has(chave);
      // F385 · a cronologia nascida no PJe (número 5…) que não chegou ao primeiro
      // movimento volta, até 3 vezes: faltam a inicial e a distribuição
      // F590 · com o host: o 1º e o 2º grau gastavam as tentativas um do outro (a chave antiga, sem host, ainda vale para quem já esgotou)
      const ini = 'inicio2:' + chave   // 1.33.2 · a rolagem nova ganha 3 tentativas novas
        , nIni = tent[ini] ?? tent['inicio2:' + num] ?? 0
        , cortada = !!ja && /^5/.test(num)
        && !viuInicio && nIni < 3
        , mov = movimentou(p.movimento, ja);
      if (!mov && !faltam.length && !cortada) continue;
      // F590 · o processo que não abre ou que o CRM recusa sai da fila na 3ª falha, até movimentar de novo
      const falha = 'falha:' + chave + ':' + ((p.movimento && p.movimento.data) || '');
      if ((tent[falha] || 0) >= 3) continue;
      vistos.set(chave, { numero: p.numero, host: d.host,
        url: `https://${d.host}/pje/Processo/ConsultaProcesso/Detalhe/listProcessoCompletoAdvogado.seam?id=${p.id}&ca=${p.ca}`,
        pend: faltam.map(x => x.id), ini: cortada ? ini : null, falha,
        // o início já foi lido antes (ou já se desistiu dele): o coletor pode encurtar a espera do fim da rolagem
        curto: /^5/.test(num) && (viuInicio || nIni >= 3),
        prio: mov && ja ? 0 : !ja ? 1 : 2, data: (p.movimento && p.movimento.data) || '' });
    }
  }
  return ordemAcervo([...vistos.values()]);
}
// F597 · o que movimentou vem primeiro (o mais recente antes), depois o nunca lido, por último a nova tentativa
export const ordemAcervo = ps => ps.sort((a, b) => a.prio - b.prio || String(b.data).localeCompare(String(a.data)));
// soma uma tentativa para os documentos pendentes e o "início" de cada processo
// que o completar leu e entregou (entrar na fila não gasta: a rodada pode parar antes)
export async function gastarTentativas(ps) {
  const tent = (await chrome.storage.local.get('pje_tentativas')).pje_tentativas || {};
  for (const p of ps || []) for (const k of [...(p.pend || []), p.ini].filter(Boolean)) tent[k] = (tent[k] || 0) + 1;
  await chrome.storage.local.set({ pje_tentativas: tent });
}

// F989 · a fila do "entrar nos portais" (tabela portais_pedidos): o CRM pede a
// rodada e responde o código do segundo fator; a extensão lê e dá o resultado
export async function pedidos(consulta = '', metodo = 'GET', corpo = null) {
  const { url } = await config();
  const r = await fetchTeimoso(`${url}/rest/v1/portais_pedidos${consulta}`, { method: metodo,
    headers: { ...await cabecalhos(), Prefer: 'return=representation' }, body: corpo ? JSON.stringify(corpo) : undefined });
  if (!r.ok) throw new Error(`fila dos portais (${r.status})`);
  return r.json();
}

// F989 · aviso no celular do Paulo (push do CRM) quando um portal espera o código do token
export async function avisarCelular(portal) {
  const { url } = await config();
  await fetch(`${url}/functions/v1/zap_push`, { method: 'POST', headers: await cabecalhos(), body: JSON.stringify({ portal }) });
}
