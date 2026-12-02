// A PONTE DOS COLETORES COM O CRM, e a prova de vida.
//
// Regra que vale para a extensão inteira: ela COLETA e ENTREGA. Não decide
// nada. O que vira caso, o que atualiza, o que é possível duplicado — tudo
// isso continua no CRM, onde já está testado. Aqui só se junta o que os
// portais respondem e se grava numa fila; o CRM lê essa fila e mostra o plano
// antes de tocar em qualquer ficha.
//
// A EXTENSÃO NÃO PASSA POR CIMA DE NADA. Não gera nem reaproveita token de
// reCAPTCHA, não faz login no gov.br, não clica em "Buscar" por você.
// F988 · exceção pedida pelo Paulo (01.12.2026): nos portais de senha própria
// (PJe, eproc, e-SAJ, PAT) ela preenche a senha DELE, guardada só nesta máquina,
// e o código que ele digita no CRM (login.js). Captcha encerra a tentativa.
//
// Quem conversa com o CRM é o service worker (crm-api.js): é lá que ficam o
// crachá e as permissões de domínio. Aqui ficou o pedido — e a resposta ao
// "você está aí?" do popup.
//
// Tudo pendurado no `window` com guarda: este arquivo é injetado de novo a
// cada clique no botão, e `const CRM` declarado duas vezes derruba o arquivo.

window.CRM = window.CRM || {
  async pedir(msg) {
    const r = await chrome.runtime.sendMessage(msg);
    if (!r) throw new Error('a extensão não respondeu — recarregue a página (F5)');
    if (r.erro) throw new Error(r.erro);
    return r;
  },
  enviar: (fonte, dados) => CRM.pedir({ tipo: 'crm', acao: 'enviar', fonte, dados }).then(() => true),
  // devolve { nups, fichas }: o número de fichas lidas é o que distingue
  // "não há recurso cadastrado" de "não estou enxergando o banco"
  nupsDoCrm: () => CRM.pedir({ tipo: 'crm', acao: 'nups' }),
  // devolve { numeros, fichas }: os números do TJSP nas fichas abertas
  processosTjsp: () => CRM.pedir({ tipo: 'crm', acao: 'processos-tjsp' }),
  // devolve { favoritos }: os links de processo do e-SAJ nas pastas "X a Y" dos favoritos
  favoritosEsaj: () => CRM.pedir({ tipo: 'crm', acao: 'favoritos-esaj' }),

  // F184 · baixa (nesta sessão logada) e guarda no CRM as peças e os
  // documentos (tudo menos expediente — docs-regras.js); marca `caminho`
  // em cada um que ficou guardado. Um por vez, com
  // pausa: o portal é do tribunal, e derrubar a sessão custa a coleta inteira.
  // `baixar(doc)` → Response, para o portal que precisa de cabeçalho próprio.
  // Falha num documento não derruba a coleta: o andamento vai sem ele.
  // Opcionais: `falhas` (lista do chamador, recebe { id, nome, motivo, status }
  // de cada documento que não ficou guardado), `pararEm` (N recusas seguidas do
  // portal encerram o laço e marcam `falhas.parou` com o status) e
  // `pausaDesdeDownload` (a pausa conta do fim do download, com o upload dentro).
  async guardarDocs(origem, processo, docs, { todos = false, baixar, pausaMs = 600, existentes = null,
                                              falhas = null, pararEm = 0, pausaDesdeDownload = false } = {}) {
    const R = window.DOCS_REGRAS;
    const dormir = ms => new Promise(res => setTimeout(res, ms));
    // nenhum documento some calado: fica no console e, se pedida, na lista
    const faltou = (d, motivo, status) => {
      console.warn('[CRM] documento não guardado:', d.nome, motivo);
      if (falhas) falhas.push({ id: d.id, nome: d.nome, motivo, status });
    };
    let n = 0, seguidas = 0;
    for (const d of docs || []) {
      if (!d || (!d.url && !baixar) || (!todos && !R.vaiBaixar(d.nome))) continue;
      const caminho = R.caminhoDoc(origem, processo, d);
      // a pausa vale para todo pedido ao portal, também o que falhou: sem ela,
      // depois de uma recusa o documento seguinte saía na hora
      let tocou = false, espera = null;
      try {
        // `existentes` (a pasta listada de uma vez) poupa uma ida ao banco por documento
        const jaTem = existentes ? existentes.has(caminho) : (await CRM.pedir({ tipo: 'crm', acao: 'doc-existe', caminho })).existe;
        if (!jaTem) {
          tocou = true;
          let r = null;
          try {
            r = baixar ? await baixar(d)
              : await fetch(new URL(d.url, location.href), { credentials: 'include' });
          } catch (e) { console.warn('[CRM] o portal não respondeu:', d.nome, e); }
          if (pausaDesdeDownload) espera = dormir(pausaMs);
          if (!r || !r.ok) {
            const st = r ? r.status : 0;
            faltou(d, r ? `o portal recusou (${st})` : 'o portal não respondeu', st);
            // 409 é "não há documento" (PDF assíncrono do PAT), não recusa do portal
            if (st !== 409 && pararEm && ++seguidas >= pararEm) { if (falhas) falhas.parou = st || 'sem resposta'; break; }
            continue;
          }
          seguidas = 0;
          let buf = new Uint8Array(await r.arrayBuffer());
          let ctype = r.headers.get('content-type');
          let tipoDoc = R.tipoDoConteudo(buf, ctype);
          // a página do visualizador (eproc, e-SAJ) embrulha o documento: segue
          // até ele, no máximo dois andares
          for (let andar = 0, base = r.url || location.href; tipoDoc === 'text/html' && andar < 2; andar++) {
            const miolo = R.enderecoDoMiolo(new TextDecoder().decode(buf));
            if (!miolo) break;
            const r2 = await fetch(new URL(miolo, base), { credentials: 'include' });
            if (!r2.ok) { tipoDoc = null; break; }
            base = r2.url; buf = new Uint8Array(await r2.arrayBuffer());
            ctype = r2.headers.get('content-type');
            tipoDoc = R.tipoDoConteudo(buf, ctype);
          }
          if (!tipoDoc) { faltou(d, 'o portal não devolveu documento (login ou erro)'); continue; }
          // HTML em outro charset (o eproc é ISO-8859-1) vai ao bucket em UTF-8
          if (tipoDoc === 'text/html') {
            const cs = R.charsetDoHtml(buf, ctype);
            let jaUtf8 = true;
            try { new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { jaUtf8 = false; }
            if (!jaUtf8 && !/^utf-?8$/.test(cs)) {
              let html = new TextDecoder(cs).decode(buf);
              html = html.replace(/<meta[^>]*charset[^>]*>/gi, '').replace(/<head[^>]*>/i, m => m + '<meta charset="utf-8">');
              if (!/charset="utf-8"/.test(html)) html = '<meta charset="utf-8">' + html;
              buf = new TextEncoder().encode(html);
            }
          }
          // sobe DIRETO ao Storage (sem o teto de 64 MiB da mensagem interna)
          const { url, chave, token } = await CRM.pedir({ tipo: 'crm', acao: 'acesso-storage' });
          // queda de rede ou 5xx do Storage: repete só o upload (2 s e 5 s), com o
          // mesmo `buf`. Perder o que já desceu custa reabrir o processo no portal
          let up = null, erroRede = null;
          for (const ms of [0, 2000, 5000]) {
            if (ms) await dormir(ms);
            try {
              up = await fetch(`${url}/storage/v1/object/anexos/${caminho}`, { method: 'POST', body: buf,
                headers: { apikey: chave, Authorization: 'Bearer ' + token, 'Content-Type': tipoDoc, 'x-upsert': 'false' } });
              erroRede = null;
            } catch (e) { up = null; erroRede = e; }
            if (up && up.status < 500) break;
          }
          if (!up) throw erroRede;
          if (!up.ok) {
            const t = await up.text();
            if (!(up.status === 409 || /already exists|Duplicate/i.test(t))) {
              // grande demais ou recusado: segue para o próximo
              faltou(d, `o Storage recusou (${up.status}, ${Math.round(buf.length / 1048576)} MB): ${t.slice(0, 120)}`, up.status);
              continue;
            }
          }
        }
        d.caminho = caminho; n++;
      } catch (e) { faltou(d, String((e && e.message) || e)); }
      finally { if (tocou) await (espera || dormir(pausaMs)); }
    }
    return n;
  },
};

// PROVA DE VIDA. O console do navegador nem sempre mostra o que a extensão
// escreve — e sem essa resposta, "a extensão não roda nesta página" e "roda,
// mas não vi a busca" ficam indistinguíveis. O popup pergunta; quem responde
// é este trecho, e só existe resposta se o arquivo estiver mesmo rodando ali.
if (!window.__crmProvaDeVida) {
  window.__crmProvaDeVida = true;
  chrome.runtime.onMessage.addListener((msg, _remetente, responder) => {
    if (!msg || msg.tipo !== 'vivo') return;
    responder({ ok: true, onde: location.href, coletor: !!window.__crmColetorNoAr });
    return true;
  });
}
