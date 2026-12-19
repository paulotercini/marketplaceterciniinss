// LEITOR DO DRIVE para o Aprofundar do WhatsApp (zap_assistente)
// Implantar UMA vez, na conta dona da pasta Processos:
//   1. script.google.com > Novo projeto > colar este arquivo.
//   2. Serviços (+) > Drive API (v2, identificador "Drive").
//   3. Executar configurarToken() e copiar o token do registro.
//   4. Implantar > Nova implantação > App da Web > Executar como: eu; Quem pode acessar: qualquer pessoa.
//   5. No Supabase, segredos da função zap_assistente: DRIVE_LEITOR_URL (o /exec) e DRIVE_LEITOR_TOKEN.
// Pedido: POST { token, cpf, nome } · Resposta: { pasta, documentos: [{ nome, modificado, texto }] } ou { erro }
// F1375 · { listar: true } devolve a árvore inteira (id, nome, subpasta, data), sem texto; { ids: [...] } lê os
// arquivos escolhidos (apenas os da pasta do cliente), até 40 mil caracteres no total. Atualizar a implantação
// existente (Gerenciar implantações > editar > Nova versão) mantém o endereço /exec e os segredos.
// A pasta do cliente é a da extensão: "Nome #CPF"; sem CPF, nome exato. Lê os PDFs mais recentes de toda a árvore.

const MAX_DOCS = 6, MAX_TXT = 4000, VARRER = 300, TETO_TXT = 40000;

function configurarToken() {
  const t = Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty('TOKEN', t);
  Logger.log(t);
}

function doPost(e) {
  try {
    const p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const tk = PropertiesService.getScriptProperties().getProperty('TOKEN');
    if (!tk || p.token !== tk) return out_({ erro: 'token inválido' });
    const pasta = acharPasta_(String(p.cpf || '').replace(/\D/g, ''), String(p.nome || '').trim());
    if (!pasta) return out_({ pasta: null, documentos: [] });
    const arqs = [];
    varrer_(pasta, arqs, 0, '');
    if (p.listar) return out_({ pasta: pasta.getName(), arquivos: arqs.map(a => ({ id: a.f.getId(), nome: a.f.getName(), subpasta: a.sub,
      modificado: Utilities.formatDate(a.f.getLastUpdated(), 'America/Sao_Paulo', 'yyyy-MM-dd') })) });
    if (Array.isArray(p.ids) && p.ids.length) {
      const sel = arqs.map(a => a.f).filter(f => p.ids.indexOf(f.getId()) >= 0).slice(0, 10);
      const cada = Math.floor(TETO_TXT / Math.max(sel.length, 1));
      return out_({ pasta: pasta.getName(), documentos: sel.map(f => ({ id: f.getId(), nome: f.getName(),
        modificado: Utilities.formatDate(f.getLastUpdated(), 'America/Sao_Paulo', 'yyyy-MM-dd'), texto: texto_(f, cada) })) });
    }
    // F1014 · "prioridade" (ex.: cnis|rg|identidade) põe primeiro os PDFs cujo nome casa; depois, os mais recentes
    const pri = p.prioridade ? new RegExp(String(p.prioridade).slice(0, 200), 'i') : null;
    const fs = arqs.map(a => a.f), casa = f => (pri && pri.test(f.getName())) ? 1 : 0;
    fs.sort((a, b) => (casa(b) - casa(a)) || (b.getLastUpdated() - a.getLastUpdated()));
    const docs = fs.slice(0, MAX_DOCS).map(f => ({
      nome: f.getName(),
      modificado: Utilities.formatDate(f.getLastUpdated(), 'America/Sao_Paulo', 'yyyy-MM-dd'),
      texto: texto_(f, MAX_TXT),
    })).filter(d => d.texto);
    return out_({ pasta: pasta.getName(), documentos: docs });
  } catch (err) {
    return out_({ erro: String(err).slice(0, 300) });
  }
}

function acharPasta_(cpf, nome) {
  const q = cpf.length === 11 ? "title contains '#" + cpf + "'" : (nome ? "title = '" + nome.replace(/'/g, "\\'") + "'" : '');
  if (!q) return null;
  const it = DriveApp.searchFolders(q + ' and trashed = false');
  return it.hasNext() ? it.next() : null;
}

// shortcut: varre até VARRER PDFs e 5 níveis; pasta de cliente maior que isso perde os mais fundos
// cada item é { f: arquivo, sub: caminho da subpasta } para a listagem
function varrer_(pasta, acc, nivel, sub) {
  const fs = pasta.getFilesByType(MimeType.PDF);
  while (fs.hasNext() && acc.length < VARRER) acc.push({ f: fs.next(), sub: sub });
  if (nivel >= 5) return;
  const ps = pasta.getFolders();
  while (ps.hasNext() && acc.length < VARRER) { const q = ps.next(); varrer_(q, acc, nivel + 1, sub ? sub + '/' + q.getName() : q.getName()); }
}

// texto do PDF por conversão temporária em Google Docs (OCR); cache de 6 h por arquivo e data
function texto_(f, max) {
  const ch = 'tx2' + f.getId() + f.getLastUpdated().getTime(), cache = CacheService.getScriptCache();
  let t = cache.get(ch);
  if (t === null) {
    t = '';
    try {
      const doc = Drive.Files.copy({ title: 'tmp-leitor', mimeType: MimeType.GOOGLE_DOCS }, f.getId(), { ocr: true, ocrLanguage: 'pt' });
      t = DocumentApp.openById(doc.id).getBody().getText().replace(/\s+/g, ' ').trim().slice(0, TETO_TXT);
      Drive.Files.remove(doc.id);
    } catch (err) { t = ''; }
    cache.put(ch, t, 21600);
  }
  return t.slice(0, max);
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
