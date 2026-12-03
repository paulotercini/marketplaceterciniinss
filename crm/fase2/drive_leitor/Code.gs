// LEITOR DO DRIVE para o Aprofundar do WhatsApp (zap_assistente)
// Implantar UMA vez, na conta dona da pasta Processos:
//   1. script.google.com > Novo projeto > colar este arquivo.
//   2. Serviços (+) > Drive API (v2, identificador "Drive").
//   3. Executar configurarToken() e copiar o token do registro.
//   4. Implantar > Nova implantação > App da Web > Executar como: eu; Quem pode acessar: qualquer pessoa.
//   5. No Supabase, segredos da função zap_assistente: DRIVE_LEITOR_URL (o /exec) e DRIVE_LEITOR_TOKEN.
// Pedido: POST { token, cpf, nome } · Resposta: { pasta, documentos: [{ nome, modificado, texto }] } ou { erro }
// A pasta do cliente é a da extensão: "Nome #CPF"; sem CPF, nome exato. Lê os PDFs mais recentes de toda a árvore.

const MAX_DOCS = 6, MAX_TXT = 4000, VARRER = 60;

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
    varrer_(pasta, arqs, 0);
    // F1012 · "prioridade" (ex.: cnis|rg|identidade) põe primeiro os PDFs cujo nome casa; depois, os mais recentes
    const pri = p.prioridade ? new RegExp(String(p.prioridade).slice(0, 200), 'i') : null;
    const casa = f => (pri && pri.test(f.getName())) ? 1 : 0;
    arqs.sort((a, b) => (casa(b) - casa(a)) || (b.getLastUpdated() - a.getLastUpdated()));
    const docs = arqs.slice(0, MAX_DOCS).map(f => ({
      nome: f.getName(),
      modificado: Utilities.formatDate(f.getLastUpdated(), 'America/Sao_Paulo', 'yyyy-MM-dd'),
      texto: texto_(f),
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

// shortcut: varre até VARRER PDFs e 3 níveis; pasta de cliente maior que isso perde os mais fundos
function varrer_(pasta, acc, nivel) {
  const fs = pasta.getFilesByType(MimeType.PDF);
  while (fs.hasNext() && acc.length < VARRER) acc.push(fs.next());
  if (nivel >= 3) return;
  const sub = pasta.getFolders();
  while (sub.hasNext() && acc.length < VARRER) varrer_(sub.next(), acc, nivel + 1);
}

// texto do PDF por conversão temporária em Google Docs (OCR); cache de 6 h por arquivo e data
function texto_(f) {
  const ch = 'tx' + f.getId() + f.getLastUpdated().getTime(), cache = CacheService.getScriptCache();
  const c = cache.get(ch);
  if (c !== null) return c;
  let t = '';
  try {
    const doc = Drive.Files.copy({ title: 'tmp-leitor', mimeType: MimeType.GOOGLE_DOCS }, f.getId(), { ocr: true, ocrLanguage: 'pt' });
    t = DocumentApp.openById(doc.id).getBody().getText().replace(/\s+/g, ' ').trim().slice(0, MAX_TXT);
    Drive.Files.remove(doc.id);
  } catch (err) { t = ''; }
  cache.put(ch, t, 21600);
  return t;
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
