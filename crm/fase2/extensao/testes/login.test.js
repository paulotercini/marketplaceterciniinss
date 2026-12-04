// F989 · as duas funções de página do login, numa página fingida.
const { test } = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');
const MOD = pathToFileURL(path.join(__dirname, '..', 'login.js')).href;

// campo mínimo: o que as funções leem de um <input>/<button>
function pagina(campos, captcha = false) {
  const form = { requestSubmit() { form.enviado = true; } };
  const els = campos.map(c => ({ type: 'text', id: '', name: '', placeholder: '', autocomplete: '', value: '', visivel: true, form,
    getAttribute: () => null, dispatchEvent() {}, click() { form.clicado = this.id; },
    getBoundingClientRect() { return this.visivel ? { width: 200, height: 30 } : { width: 0, height: 0 }; }, ...c }));
  const sel = s => /captcha/.test(s) ? (captcha ? [{ getBoundingClientRect: () => ({ width: 300, height: 80 }) }] : [])
    : /^input$/.test(s) ? els.filter(e => !e.botao) : els.filter(e => e.botao);
  form.querySelectorAll = sel;
  form.querySelector = s => /password/.test(s) ? els.find(e => e.type === 'password') : null;
  globalThis.document = { querySelectorAll: sel };
  globalThis.Event = class { constructor(t) { this.type = t; } };
  globalThis.window = { HTMLInputElement: { prototype: {} } };
  Object.defineProperty(window.HTMLInputElement.prototype, 'value', { configurable: true, set(v) { this.valor = v; } });
  return { form, els };
}
const ESAJ = [{ id: 'usernameForm' }, { id: 'passwordForm', type: 'password' }, { id: 'pbEntrar', type: 'submit', botao: true },
  { id: 'tokenInformado', visivel: false }];

test('tela de senha: o campo de código escondido do e-SAJ não conta', async () => {
  const { telaDeLogin } = await import(MOD);
  pagina(ESAJ);
  assert.deepStrictEqual(telaDeLogin(), { senha: true, codigo: false, captcha: false });
});
test('tela do segundo fator (Keycloak #otp) e captcha à vista', async () => {
  const { telaDeLogin } = await import(MOD);
  pagina([{ id: 'otp', name: 'otp' }]);
  assert.deepStrictEqual(telaDeLogin(), { senha: false, codigo: true, captcha: false });
  pagina(ESAJ, true);
  assert.strictEqual(telaDeLogin().captcha, true);
});
test('preenche usuário e senha e clica no Entrar; o código vai só no campo dele', async () => {
  const { preencherLogin } = await import(MOD);
  let p = pagina(ESAJ);
  assert.ok(preencherLogin({ usuario: '00000000000', senha: 's3nha' }));
  assert.deepStrictEqual([p.els[0].valor, p.els[1].valor, p.els[3].valor, p.form.clicado], ['00000000000', 's3nha', undefined, 'pbEntrar']);
  p = pagina([{ id: 'otp' }, { id: 'kc-login', type: 'submit', botao: true }]);
  assert.ok(preencherLogin({ codigo: '123456' }));
  assert.deepStrictEqual([p.els[0].valor, p.form.clicado], ['123456', 'kc-login']);
  pagina([{ id: 'busca' }]);
  assert.strictEqual(preencherLogin({ codigo: '123456' }), false);      // sem campo de código, não escreve em campo nenhum
});

test('eproc do TJSP: senha em campo de texto mascarado, com o type=password oculto', async () => {
  const { telaDeLogin, preencherLogin } = await import(MOD);
  const { form, els } = pagina([{ id: 'username', name: 'username' }, { name: 'password', type: 'password', autocomplete: 'one-time-code', visivel: false },
    { id: 'password', autocomplete: 'off' }, { id: 'kc-login', type: 'submit', botao: true }]);
  assert.deepStrictEqual(telaDeLogin(), { senha: true, codigo: false, captcha: false });
  assert.ok(preencherLogin({ usuario: '00000000000', senha: 's3nha' }));
  assert.deepStrictEqual(els.map(e => e.valor), ['00000000000', 's3nha', 's3nha', undefined]);
  assert.strictEqual(form.clicado, 'kc-login');
});

test('e-mail do e-SAJ: abre a mensagem certa e lê o código do corpo', async () => {
  const { abrirEmailEsaj, codigoNoEmailAberto } = await import(MOD);
  let clicada = null;
  const linha = rotulo => ({ getAttribute: () => rotulo, textContent: '', click() { clicada = rotulo; } });
  globalThis.document = { querySelectorAll: () => [linha('Banco código 111222'), linha('e-SAJ Portal e-SAJ - Validação de identificação Prezado(a)')],
    body: { innerText: 'Pedido 998877\nPara validarmos o acesso ao Portal e-SAJ com segurança, informe o código abaixo diretamente na tela.\n\n102133\n\nCaso você' } };
  assert.strictEqual(abrirEmailEsaj(), true);
  assert.match(clicada, /Validação de identificação/);
  assert.strictEqual(codigoNoEmailAberto(), '102133');
  globalThis.document = { querySelectorAll: () => [], body: { innerText: 'nada' } };
  assert.strictEqual(abrirEmailEsaj(), null);
  assert.strictEqual(codigoNoEmailAberto(), '');
});
test('TOTP confere com o vetor da RFC 6238 (SHA-1, T=59 s)', async () => {
  const { totp } = await import(MOD);
  assert.strictEqual(await totp('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 59000), '287082');
  assert.strictEqual(await totp('gezd gnbv gy3t qojq gezd gnbv gy3t qojq', 1111111109000), '081804');
});

test('backup do Authenticator: GERID vai ao PAT, PDPJ ao PJe e Eproc/TJSP ao eproc', async () => {
  const { sementesDoBackup } = await import(MOD);
  const txt = 'otpauth://totp/GERID:00000000000?secret=AAAA&issuer=GERID\notpauth://totp/Eproc%2FTNU:Fulano?secret=BBBB\n' +
    'otpauth://totp/Eproc%2FTJSP:Fulano?secret=CCCC\notpauth://totp/PDPJ:00000000000?secret=DDDD';
  assert.deepStrictEqual(sementesDoBackup(txt), { pat: 'AAAA', pje: 'DDDD', eproc: 'CCCC' });
  const json = JSON.stringify({ a: { issuer: 'PDPJ', account: 'x', secret: 'EEEE' } });
  assert.deepStrictEqual(sementesDoBackup(json), { pat: '', pje: 'EEEE', eproc: '' });
});
