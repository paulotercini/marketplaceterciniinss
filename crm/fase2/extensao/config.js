const $ = id => document.getElementById(id);

chrome.storage.local.get(['url', 'chave', 'quem']).then(c => {
  $('url').value = c.url || '';
  $('chave').value = c.chave || '';
  mostrarQuem(c.quem);
});

function mostrarQuem(quem) {
  $('quem').className = quem ? 'ok' : 'erro';
  $('quem').textContent = quem ? `✔ conectado como ${quem}` : 'ainda não entrou';
}

// cabeçalho HTTP só aceita ASCII: o que vier invisível junto do colado sai já aqui
const soAscii = s => String(s || '').replace(/[^!-~]/g, '');
$('salvar').onclick = async () => {
  await chrome.storage.local.set({
    url: soAscii($('url').value),
    chave: soAscii($('chave').value),
  });
  $('ok').textContent = '✔ guardado';
};

$('entrar').onclick = async () => {
  // salva o endereço junto: entrar sem ter guardado o Supabase é o erro óbvio
  await chrome.storage.local.set({ url: soAscii($('url').value), chave: soAscii($('chave').value) });
  $('quem').className = 'ok';
  $('quem').textContent = 'entrando…';
  const r = await chrome.runtime.sendMessage(
    { tipo: 'crm', acao: 'entrar', email: $('email').value, senha: $('senha').value });
  $('senha').value = '';                     // a senha não fica nem no formulário
  if (!r || r.erro) {
    $('quem').className = 'erro';
    $('quem').textContent = (r && r.erro) || 'sem resposta';
    return;
  }
  mostrarQuem(r.quem);
};

$('sair').onclick = async () => {
  await chrome.runtime.sendMessage({ tipo: 'crm', acao: 'sair' });
  mostrarQuem(null);
};

// F989 · senhas dos portais: só no chrome.storage.local desta máquina
const PORTAIS = [['pje', 'PJe (TRF3)'], ['eproc', 'eproc (TJSP)'], ['esaj', 'e-SAJ (TJSP)'], ['pat', 'INSS (PAT)']];
$('portais').innerHTML = PORTAIS.map(([f, n]) => `<label>${n}</label>
  <input id="u-${f}" placeholder="usuário (CPF)" autocomplete="off">
  <input id="s-${f}" type="password" placeholder="senha" autocomplete="new-password" style="margin-top:6px">
  <input id="t-${f}" type="password" placeholder="semente do autenticador (opcional)" autocomplete="off" style="margin-top:6px">`).join('');
chrome.storage.local.get(['portais_cred', 'auto_rodada']).then(c => {
  for (const [f] of PORTAIS) {
    const p = (c.portais_cred || {})[f] || {};
    $('u-' + f).value = p.usuario || '';
    $('s-' + f).value = p.senha || '';
    $('t-' + f).value = p.semente || '';
    if (p.recusada) $('s-' + f).style.borderColor = '#B3261E';      // recusada pelo portal: conferir
  }
  $('auto').checked = c.auto_rodada !== false;
});
// F989 · o backup da extensão Authenticator preenche as sementes de PAT (GERID), PJe (PDPJ) e eproc
$('backup').onchange = async e => {
  const { sementesDoBackup } = await import('./login.js');
  const s = sementesDoBackup(await e.target.files[0].text());
  const achou = Object.entries(s).filter(([, v]) => v);
  for (const [f, v] of achou) $('t-' + f).value = v;
  $('ok-portais').textContent = achou.length ? `✔ ${achou.length} semente(s) lida(s); confira e salve` : 'nenhuma conta GERID, PDPJ ou Eproc/TJSP no arquivo';
};
$('salvar-portais').onclick = async () => {
  // salvar de novo libera a senha que o portal tinha recusado
  const portais_cred = Object.fromEntries(PORTAIS.map(([f]) =>
    [f, { usuario: $('u-' + f).value.trim(), senha: $('s-' + f).value, semente: $('t-' + f).value.trim() }]).filter(([, p]) => p.senha));
  await chrome.storage.local.set({ portais_cred, auto_rodada: $('auto').checked });
  $('ok-portais').textContent = '✔ guardado neste computador';
};
