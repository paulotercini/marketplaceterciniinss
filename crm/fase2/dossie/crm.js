// CÓPIA de ../extensao/crm-api.js (linhas 1-105: config, login, crachá). O Chrome não carrega
// arquivo de fora da pasta da extensão. Mudou lá? Copie de novo.
//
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

// uma renovação por vez: o refresh_token é de uso único, e duas gravações em
// paralelo (Drive + CRM, Transparência + HC) pediam duas e a segunda derrubava o login
let renovando = null;
export function cracha() {
  if (acesso && acesso.ate > Date.now() + 60000) return Promise.resolve(acesso.token);
  return renovando || (renovando = renovar().finally(() => { renovando = null; }));
}
async function renovar() {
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

// ── DOSSIÊ ───────────────────────────────────────────────────────────────
// O PDF sobe ao bucket privado "anexos" e vira uma linha em `anexos` presa ao
// CLIENTE (achado pelo CPF), com origem 'dossie' — é o que o põe na ficha.
// Cliente que não está no CRM: o arquivo fica só na pasta local.
const clientePorCpf = new Map();

async function idDoCliente(cpf) {
  if (clientePorCpf.has(cpf)) return clientePorCpf.get(cpf);
  const { url } = await config();
  const r = await fetchTeimoso(`${url}/rest/v1/clientes?select=id&cpf=eq.${cpf}&limit=1`, { headers: await cabecalhos() });
  if (!r.ok) throw new Error(`CRM recusou a busca do cliente (${r.status})`);
  const id = ((await r.json())[0] || {}).id || null;
  // a ficha criada no meio da rodada não fica "fora do CRM" até a extensão reiniciar
  if (id) clientePorCpf.set(cpf, id);
  return id;
}

// nome e CPF/NIS dos integrantes que a ficha já conhece (para a consulta sem
// login na Transparência: o colaborador digita só o CPF do cliente)
export async function clienteDoCpf(cpf) {
  const st = await chrome.storage.local.get(['refresh', 'url']);
  if (!st.refresh || !st.url) return null;
  const { url } = await config();
  const r = await fetchTeimoso(`${url}/rest/v1/clientes?select=id,nome,dossie&cpf=eq.${cpf}&limit=1`, { headers: await cabecalhos() });
  if (!r.ok) return null;
  const c = (await r.json())[0];
  if (!c) return null;
  const fam = c.dossie && c.dossie.cadunico && c.dossie.cadunico.familia;
  return { id: c.id, nome: c.nome, membros: (fam && fam.membros) || [] };
}

// devolve 'ok' | 'sem login' | 'cliente fora do CRM'
export async function guardarNoCrm({ cpf, caminho, nome, bytes, mime = 'application/pdf', origem = 'dossie', emAnalise }) {
  const st = await chrome.storage.local.get(['refresh', 'url']);
  if (!st.refresh || !st.url) return 'sem login';
  const clienteId = await idDoCliente(cpf);
  if (!clienteId) return 'cliente fora do CRM';
  const { url } = await config();
  const cab = await cabecalhos();
  // x-upsert: rodar o dossiê de novo substitui o PDF (o CNIS muda de um mês para outro)
  const up = await fetchTeimoso(`${url}/storage/v1/object/anexos/${caminho}`, { method: 'POST', body: bytes,
    headers: { apikey: cab.apikey, Authorization: cab.Authorization, 'Content-Type': mime, 'x-upsert': 'true' } });
  if (!up.ok) {
    // banco sem a policy de update (schema_dossie.sql): o PDF que já está lá fica como está
    const t = await up.text().catch(() => '');
    const jaExiste = up.status === 409 || /already exists|Duplicate/i.test(t)
      || (up.status === 400 && (await fetchTeimoso(`${url}/storage/v1/object/info/authenticated/anexos/${caminho}`, { headers: cab })).ok);
    if (!jaExiste) throw new Error(`upload recusado (${up.status})`);
  }
  // o Prévius volta sem texto (texto nulo): o CRM o lê de novo ao abrir a ficha (F618)
  // e também o processo em análise, que muda a cada rodada até a decisão
  const prev = origem === 'previus' || emAnalise === true;
  const ln = await fetchTeimoso(`${url}/rest/v1/anexos?on_conflict=caminho`, { method: 'POST',
    headers: Object.assign({}, cab, { Prefer: `resolution=${prev ? 'merge' : 'ignore'}-duplicates,return=minimal` }),
    body: JSON.stringify(Object.assign({ cliente_id: clienteId, nome, caminho, tipo: mime, tamanho: bytes.length, origem }, prev ? { texto: null } : {})) });
  if (!ln.ok) throw new Error(`anexo recusado (${ln.status})`);
  // processo decidido: a linha que ainda diz EM ANALISE ganha o nome novo e é lida de novo
  if (emAnalise === false) {
    const p = await fetchTeimoso(`${url}/rest/v1/anexos?caminho=eq.${encodeURIComponent(caminho)}&nome=like.${encodeURIComponent('* EM ANALISE *')}`, { method: 'PATCH',
      headers: Object.assign({}, cab, { Prefer: 'return=minimal' }), body: JSON.stringify({ nome, tamanho: bytes.length, texto: null }) });
    if (!p.ok) throw new Error(`anexo recusado (${p.status})`);
  }
  return 'ok';
}

// o resumo da rodada de UM portal entra em clientes.dossie (schema_dossie.sql),
// sem apagar o dos outros portais: lê o que há, troca só a chave do portal
// um resumo por vez: o lê-e-regrava de dois portais ao mesmo tempo (a Transparência
// corre em segundo plano) perdia a chave de um deles
let filaResumo = Promise.resolve();
export function guardarResumo(m) {
  const vez = filaResumo.then(() => gravarResumo(m));
  filaResumo = vez.catch(() => {});
  return vez;
}
async function gravarResumo({ cpf, portal, resumo }) {
  const st = await chrome.storage.local.get(['refresh', 'url']);
  if (!st.refresh || !st.url) return 'sem login';
  const clienteId = await idDoCliente(cpf);
  if (!clienteId) return 'cliente fora do CRM';
  const { url } = await config();
  const cab = await cabecalhos();
  const r = await fetchTeimoso(`${url}/rest/v1/clientes?select=dossie&id=eq.${clienteId}`, { headers: cab });
  if (!r.ok) throw new Error(r.status === 400 ? 'rode o schema_dossie.sql no Supabase' : `CRM recusou a leitura (${r.status})`);
  const atual = (((await r.json())[0] || {}).dossie) || {};
  const p = await fetchTeimoso(`${url}/rest/v1/clientes?id=eq.${clienteId}`, { method: 'PATCH',
    headers: Object.assign({}, cab, { Prefer: 'return=minimal' }),
    body: JSON.stringify({ dossie: Object.assign({}, atual, { [portal]: Object.assign({ em: new Date().toISOString() }, resumo) }) }) });
  if (!p.ok) throw new Error(`resumo recusado (${p.status})`);
  // Meu INSS: os dados cadastrais do CNIS completam a Identificação — SÓ os
  // campos vazios, como o CRM já faz ao ler o PDF do CNIS (F29); o que foi
  // digitado à mão não é tocado. Banco sem as colunas (schema_f9_cadastro.sql):
  // o PATCH dá 400 e o dado fica em dossie.meuinss.cadastro mesmo assim.
  if (resumo.cadastro) {
    const n = await completarCadastro(url, cab, clienteId, resumo.cadastro).catch(() => 0);
    return n ? `ok · cadastro: ${n} campo(s) preenchido(s)` : 'ok';
  }
  return 'ok';
}

const CAMPOS_CADASTRO = ['dn', 'nome_mae', 'sexo', 'pis_nit', 'rg', 'rg_orgao', 'logradouro', 'bairro', 'cidade', 'uf', 'cep'];
async function completarCadastro(url, cab, clienteId, cad) {
  const r = await fetchTeimoso(`${url}/rest/v1/clientes?select=${CAMPOS_CADASTRO.join(',')}&id=eq.${clienteId}`, { headers: cab });
  if (!r.ok) return 0;
  const atual = (await r.json())[0] || {};
  const novo = {};
  for (const k of CAMPOS_CADASTRO) if (!atual[k] && cad[k]) novo[k] = cad[k];
  if (!Object.keys(novo).length) return 0;
  const p = await fetchTeimoso(`${url}/rest/v1/clientes?id=eq.${clienteId}`, { method: 'PATCH',
    headers: Object.assign({}, cab, { Prefer: 'return=minimal' }), body: JSON.stringify(novo) });
  return p.ok ? Object.keys(novo).length : 0;
}
