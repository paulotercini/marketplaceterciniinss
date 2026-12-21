const $ = id => document.getElementById(id);

// qual coletor serve para a aba aberta
const COLETORES = {
  'meu.inss.gov.br': { arquivo: 'meuinss.js', rotulo: 'Meu INSS: CNIS, declaração, cartas, extrato de pagamento, processos, laudos, PPP e CAT.' },
  'consultaprocessos.inss.gov.br': { arquivo: 'recursos.js', rotulo: 'e-Recursos: todos os documentos de cada recurso.' },
  'servicos.mte.gov.br': { arquivo: 'mte.js', rotulo: 'Emprega Brasil: CTPS completa (digital e outros vínculos), extrato RAIS e extrato CAGED.' },
  'appiris.hcrp.usp.br': { hc: true, rotulo: 'HC Ribeirão: exames de imagem (todo o período), internações e relatórios. A aba vai passar sozinha pelas três telas e abre, em segundo plano, o visualizador das imagens dos exames (JPEG).' },
  'cadunicocidadao.dataprev.gov.br': { arquivo: 'cadunico.js', rotulo: 'CadÚnico: ficha completa da família, comprovante de cadastro, membros e renda.' },
  'meususdigital.saude.gov.br': { arquivo: 'meususdigital.js', rotulo: 'Meu SUS Digital: atendimentos (data, unidade, profissional, CID), vacinas e medicamentos registrados na RNDS, em um .txt.' },
  'consultacnpj.redesim.gov.br': { redesim: true, rotulo: 'Redesim · Minhas Empresas: os CNPJs em que o CPF é sócio ou titular. Você clica em PESQUISAR (captcha); a lista é gravada sozinha.' },
};

(async () => {
  const [aba] = await chrome.tabs.query({ active: true, currentWindow: true });
  const host = aba && aba.url ? new URL(aba.url).host : '';
  const c = COLETORES[host];
  const st = await chrome.storage.local.get(['quem', 'ultima_rodada', 'rodada_andamento', 'rodada_desde']);
  // "Rodar tudo": percorre Meu INSS → e-Recursos → Emprega Brasil → HC → Redesim, cada um na sua aba.
  // "rodando" com mais de 3 h é rodada que morreu (service worker encerrado): libera o botão
  const viva = st.rodada_andamento && st.rodada_desde && (Date.now() - st.rodada_desde) < 3 * 3600000;
  if (viva) { $('tudo').disabled = true; $('tudo').textContent = `rodando: ${st.rodada_andamento}`; }
  else if (st.ultima_rodada) $('rodada').textContent = `última rodada ${new Date(st.ultima_rodada.em).toLocaleString('pt-BR')}:\n• ${st.ultima_rodada.relato.join('\n• ')}`;
  // sem login: BPC/Bolsa Família/auxílios pelo CPF ou NIS, via API do Portal da Transparência
  $('transp').onclick = async () => {
    const cpf = String($('cpf-transp').value || '').replace(/\D/g, '');
    if (cpf.length !== 11) { $('transp-res').className = 'meio erro'; $('transp-res').textContent = 'digite o CPF ou o NIS com 11 dígitos'; return; }
    $('transp').disabled = true; $('transp').textContent = 'consultando…'; $('transp-res').className = 'meio';
    const r = await chrome.runtime.sendMessage({ tipo: 'transparencia', cpf, pessoas: [] }).catch(e => ({ aviso: String(e.message || e) }));
    $('transp').disabled = false; $('transp').textContent = '🔎 Portal da Transparência (sem login)';
    $('transp-res').textContent = (r && (r.aviso || r.erro)) || 'sem resposta';
  };
  // F618 · os PDFs "Prévius" da pasta do cliente no Drive vão ao CRM
  $('prev-drive').onclick = async () => {
    $('prev-drive').disabled = true; $('transp-res').className = 'meio';
    const r = await chrome.runtime.sendMessage({ tipo: 'previus', cpf: $('cpf-transp').value }).catch(e => ({ aviso: String(e.message || e) }));
    $('prev-drive').disabled = false;
    $('transp-res').textContent = (r && (r.aviso || r.erro)) || 'sem resposta';
  };
  $('abrir').onclick = async () => {
    const r = await chrome.runtime.sendMessage({ tipo: 'abrir' }).catch(() => null);
    $('rodada').className = 'meio';
    $('rodada').textContent = r && !r.erro
      ? `${r.abertos} aba(s) aberta(s). Entre em cada portal (gov.br; HC com o login do paciente) e depois clique em Rodar.`
      : (r && r.erro) || 'a extensão não respondeu';
  };
  $('tudo').onclick = async () => {
    $('tudo').disabled = true; $('tudo').textContent = 'rodando — acompanhe nas abas dos portais';
    const r = await chrome.runtime.sendMessage({ tipo: 'tudo' }).catch(e => ({ erro: String(e.message || e) }));
    if (!r || r.erro) {                      // não fecha: o motivo tem de ficar na tela
      $('tudo').disabled = false; $('tudo').textContent = '🔁 Rodar todos os portais';
      $('rodada').className = 'meio erro';
      $('rodada').textContent = (r && r.erro) || 'a extensão não respondeu — recarregue-a (↻ em chrome://extensions) e tente de novo';
      return;
    }
    setTimeout(() => window.close(), 1200);
  };
  $('crm').textContent = st.quem ? `CRM: ${st.quem}` : 'CRM: não conectado.';
  chrome.runtime.sendNativeMessage('br.tercini.dossie', { acao: 'ping' }, r => {
    const linha = document.createElement('p');
    if (chrome.runtime.lastError || !r) {
      linha.className = 'erro';
      linha.textContent = 'Drive: programa não instalado; os arquivos vão para Downloads/Dossie. ';
      const b = document.createElement('a');
      b.href = '#'; b.textContent = 'Baixar o instalador';
      // a extensão não executa programas: baixa o .bat, e o usuário o abre (uma vez por computador)
      b.onclick = e => { e.preventDefault(); chrome.downloads.download({ saveAs: false, filename: 'instalar-dossie.bat',
        url: 'https://raw.githubusercontent.com/paulotercini/marketplaceterciniinss/main/docs/crm/instalar-dossie.bat' });
        linha.textContent = 'Abra o instalar-dossie.bat baixado (se o navegador avisar, escolha Manter) e depois recarregue a extensão.'; };
      linha.append(b);
    } else linha.textContent = r.existe ? `Drive: ${r.raiz}` : `Drive: ${r.raiz} não está acessível agora (o Google Drive está aberto?)`;
    $('crm').after(linha);
  });
  if (!c) {
    $('onde').innerHTML = 'Abra, já logado com o gov.br do cliente, o <b>Meu INSS</b>, o <b>e-Recursos</b>, o <b>Emprega Brasil</b>, o <b>HC Ribeirão</b>, a <b>Redesim</b> ou o <b>CadÚnico</b> e clique de novo.';
    $('onde').className = 'erro';
    return;
  }
  $('onde').textContent = c.rotulo;
  // 0.13.0 · no Meu INSS, a consulta do dia: um documento só, sem rodar a aba inteira
  if (c.arquivo === 'meuinss.js') {
    $('extrato').style.display = '';
    $('extrato').onclick = async () => {
      $('extrato').disabled = true; $('extrato').textContent = 'baixando o extrato — veja a faixa azul da página';
      await chrome.scripting.executeScript({ target: { tabId: aba.id }, files: ['regras.js', 'pagina.js', c.arquivo] });
      chrome.scripting.executeScript({ target: { tabId: aba.id }, func: () => window.dossieRodar({ so: 'extrato' }) });
      setTimeout(() => window.close(), 1200);
    };
  }
  $('baixar').disabled = false;
  $('baixar').onclick = async () => {
    $('baixar').disabled = true;
    $('baixar').textContent = 'baixando — acompanhe na faixa azul da página';
    // o HC anda por três páginas: quem conduz é o service worker, que sobrevive à troca de página
    if (c.hc) { await chrome.runtime.sendMessage({ tipo: 'hc', tabId: aba.id }); setTimeout(() => window.close(), 1200); return; }
    // Redesim: o gancho no fetch precisa do mundo da página; a gravação, do mundo da extensão
    if (c.redesim) {
      await chrome.scripting.executeScript({ target: { tabId: aba.id }, files: ['regras.js', 'pagina.js', 'redesim-ponte.js'] });
      await chrome.scripting.executeScript({ target: { tabId: aba.id }, world: 'MAIN', files: ['redesim.js'] });
      setTimeout(() => window.close(), 1200); return;
    }
    await chrome.scripting.executeScript({ target: { tabId: aba.id }, files: ['regras.js', 'pagina.js', c.arquivo] });
    // não espera: a rodada leva minutos e o popup fecha sozinho; o progresso fica na página
    chrome.scripting.executeScript({ target: { tabId: aba.id }, func: () => window.dossieRodar() });
    setTimeout(() => window.close(), 1200);
  };
})();
