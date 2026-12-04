// F989 · ENTRAR NOS PORTAIS A PEDIDO DO CRM (o Paulo, pelo celular).
//
// Muda a regra antiga do comum.js em UM ponto, por pedido dele (01.12.2026): a
// extensão passa a preencher o usuário e a senha DELE, guardados só nesta
// máquina, e o código do segundo fator que ele digita no CRM. O resto fica:
// captcha na tela de login encerra a tentativa (entrar à mão), o gov.br não é
// tocado, e o "Buscar" do PAT continua sendo um clique humano.
//
// As duas funções de página vão por chrome.scripting (`func:`): têm de ser
// AUTOSSUFICIENTES, sem nada de fora do corpo delas.
// Medido em 01.12.2026: PJe (sso.cloud.pje.jus.br) e eproc (sso.tjsp.jus.br) são
// Keycloak (#username, #password, #kc-login); o e-SAJ é o CAS (#usernameForm,
// #passwordForm, #pbEntrar) e pede o código em #tokenInformado, que já existe
// escondido na página, por isso só vale campo VISÍVEL.

// o que a tela de login mostra agora
export function telaDeLogin() {
  const visivel = e => { const r = e.getBoundingClientRect(); return !e.disabled && r.width > 0 && r.height > 0; };
  const RX_COD = /otp|totp|token|c[oó]digo|2fa|verifica|autentica/i;
  const rot = e => [e.id, e.name, e.placeholder, e.getAttribute('aria-label'), e.autocomplete].join(' ');
  const campos = [...document.querySelectorAll('input')].filter(e => !['hidden', 'submit', 'button', 'checkbox', 'radio'].includes(e.type) && visivel(e));
  // GERID (vídeo de 01.12.2026): "Código numérico" vem só no rótulo, fora dos atributos do campo
  const perto = e => e.type === 'password' ? '' : ((e.labels && [...e.labels].map(l => l.textContent).join(' ')) || ((e.parentElement || {}).textContent || '').slice(0, 80));
  const codigo = campos.some(e => e.autocomplete === 'one-time-code' || RX_COD.test(rot(e)) || RX_COD.test(perto(e)));
  // eproc do TJSP (02.12.2026): a senha visível é texto mascarado por CSS, id="password"; o type=password fica oculto
  const senha = campos.some(e => (e.type === 'password' || /^(password|senha|pwd)/i.test(e.id || e.name || '')) && !RX_COD.test(rot(e)));
  const captcha = [...document.querySelectorAll('iframe[src*="captcha"], .g-recaptcha, .h-captcha')]
    .some(e => { const r = e.getBoundingClientRect(); return r.width > 100 && r.height > 40; });
  return { senha, codigo: codigo && !senha, captcha };
}

// preenche e envia: { usuario, senha } na tela de senha, { codigo } na do segundo fator
export function preencherLogin(d) {
  const visivel = e => { const r = e.getBoundingClientRect(); return !e.disabled && r.width > 0 && r.height > 0; };
  const RX_COD = /otp|totp|token|c[oó]digo|2fa|verifica|autentica/i;
  const rot = e => [e.id, e.name, e.placeholder, e.getAttribute('aria-label'), e.autocomplete].join(' ');
  const campos = [...document.querySelectorAll('input')].filter(e => !['hidden', 'submit', 'button', 'checkbox', 'radio'].includes(e.type) && visivel(e));
  // os portais são React/JSF: mexer no .value não basta, o campo precisa do evento
  const escrever = (e, v) => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(e, v);
    for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true }));
  };
  const eCod = e => e.autocomplete === 'one-time-code' || RX_COD.test(rot(e));
  let alvo;
  if (d.codigo) {
    const perto = e => e.type === 'password' ? '' : ((e.labels && [...e.labels].map(l => l.textContent).join(' ')) || ((e.parentElement || {}).textContent || '').slice(0, 80));
    alvo = campos.find(eCod) || campos.find(e => RX_COD.test(perto(e)));
    if (!alvo) return false;
    escrever(alvo, d.codigo);
  } else {
    alvo = campos.find(e => e.type === 'password' && !eCod(e)) || campos.find(e => /^(password|senha|pwd)/i.test(e.id || e.name || '') && !eCod(e));
    if (!alvo) return false;
    const doForm = e => !alvo.form || e.form === alvo.form;
    const usuario = campos.find(e => e !== alvo && ['text', 'email', 'tel'].includes(e.type) && !eCod(e) && doForm(e));
    if (usuario) escrever(usuario, d.usuario);
    escrever(alvo, d.senha);
    const oculto = alvo.form && alvo.type !== 'password' && alvo.form.querySelector('input[type=password]');
    if (oculto) escrever(oculto, d.senha);           // caso a página copie apenas no keyup
  }
  const perto = alvo.form || document;
  const botao = [...perto.querySelectorAll('button, input[type=submit], input[type=button]')].filter(visivel)
    .find(b => b.type === 'submit' || /entrar|acessar|continuar|confirmar|validar|enviar|login/i.test(b.value || b.textContent || ''));
  if (botao) botao.click(); else if (alvo.form) alvo.form.requestSubmit();
  return true;
}

// O código do e-SAJ chega por e-mail (formato visto em 01.12.2026: assunto "Portal e-SAJ - Validação de
// identificação", código de 6 dígitos só no CORPO, depois de "informe o código abaixo"). A lista do Outlook
// não mostra o corpo: abre-se a mensagem mais recente e lê-se o painel de leitura.
// null = a lista não está na tela (e-mail deslogado); false = nenhuma mensagem do e-SAJ.
export function abrirEmailEsaj() {
  const linhas = [...document.querySelectorAll('[role="option"]')];
  if (!linhas.length) return null;
  const l = linhas.find(e => /e-?SAJ\s*-\s*Valida[cç][aã]o de identifica/i.test((e.getAttribute('aria-label') || '') + ' ' + (e.textContent || '')));
  if (l) l.click();
  return !!l;
}
export function codigoNoEmailAberto() {
  const m = (document.body.innerText || '').match(/acesso ao Portal e-SAJ[\s\S]{0,300}?\b(\d{6})\b/i);
  return m ? m[1] : '';
}

// F989 · código do autenticador (TOTP, RFC 6238: SHA-1, 30 s, 6 dígitos) a partir da semente em base32,
// para o portal cujo segundo fator é um aplicativo autenticador. A semente fica só nesta máquina.
export async function totp(semente, agora = Date.now()) {
  const bits = [...String(semente).toUpperCase().replace(/[^A-Z2-7]/g, '')]
    .map(c => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('');
  const chave = new Uint8Array((bits.match(/.{8}/g) || []).map(b => parseInt(b, 2)));
  const passo = new DataView(new ArrayBuffer(8));
  passo.setUint32(4, Math.floor(agora / 30000));
  const k = await crypto.subtle.importKey('raw', chave, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', k, passo.buffer));
  const o = h[19] & 15;
  return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, '0');
}

// PAT (vídeo de 01.12.2026): depois do GERID vem "LOGIN - PAT" com Abrangência e Papel e o botão Autorizo.
// Escolhe o papel da OAB (ENTIDADE_CONVENIADA_OAB) e a abrangência que vier com ele. 'clicou' | 'nada'.
export function consentirPat() {
  const sels = [...document.querySelectorAll('select')];
  const botao = [...document.querySelectorAll('button, input[type=submit]')]
    .find(b => /^\s*autorizo\s*$/i.test(b.value || b.textContent || ''));
  if (!botao || sels.length < 2) return 'nada';
  const marcar = (s, rx) => {
    const ops = [...s.options].filter(o => o.value && !/selecione/i.test(o.textContent));
    const o = ops.find(o => rx.test(o.textContent)) || ops[0];
    if (!o) return false;
    Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set.call(s, o.value);
    for (const t of ['input', 'change']) s.dispatchEvent(new Event(t, { bubbles: true }));
    return true;
  };
  const rot = s => (s.closest('div, label, td') || s).textContent + ' ' + s.id + ' ' + s.name;
  const papel = sels.find(s => /papel/i.test(rot(s))) || sels[1];
  const abr = sels.find(s => s !== papel && /abrang/i.test(rot(s))) || sels.find(s => s !== papel);
  if (!marcar(abr, /cnpj/i)) return 'nada';
  marcar(papel, /oab/i);       // a lista de papéis depende da abrangência escolhida
  setTimeout(() => { marcar(papel, /oab/i); botao.disabled || botao.click(); }, 800);
  return 'clicou';
}

// Sementes a partir do backup da extensão Authenticator do navegador (vídeo de 01.12.2026: contas
// "GERID", "PDPJ", "Eproc/TJSP"). Aceita as linhas otpauth:// e o arquivo .json sem senha.
export function sementesDoBackup(texto) {
  const contas = [];
  for (const m of String(texto).matchAll(/otpauth:\/\/totp\/([^?\s]*)\?([^\s"]+)/gi)) {
    const q = new URLSearchParams(m[2]);
    contas.push({ nome: decodeURIComponent(m[1]) + ' ' + (q.get('issuer') || ''), secret: q.get('secret') || '' });
  }
  try {
    const j = JSON.parse(texto);
    for (const c of Array.isArray(j) ? j : Object.values(j)) if (c && c.secret) contas.push({ nome: `${c.issuer || ''} ${c.account || ''}`, secret: c.secret });
  } catch (e) { /* texto de linhas otpauth */ }
  const achar = rx => (contas.find(c => rx.test(c.nome)) || {}).secret || '';
  return { pat: achar(/gerid/i), pje: achar(/pdpj|pje/i), eproc: achar(/eproc\W*tjsp/i) };
}
