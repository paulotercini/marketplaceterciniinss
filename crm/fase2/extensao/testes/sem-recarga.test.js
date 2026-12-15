// INT-08: a extensão com credenciais não se recarrega sozinha a partir do disco.
const test = require('node:test'); const assert = require('node:assert');
const fs = require('fs'); const path = require('path');
test('nenhum arquivo da extensão chama chrome.runtime.reload', () => {
  for (const f of fs.readdirSync(path.join(__dirname, '..')).filter(f => f.endsWith('.js')))
    assert.ok(!/runtime\.reload\s*\(/.test(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')), f);
});
