// DOSSIÊ · regras puras (testáveis no node): nome de pasta e de arquivo,
// leitura do crachá do gov.br e o reconhecimento do PDF na resposta.
//
// Os portais do INSS devolvem o mesmo PDF de três jeitos: os bytes crus
// (CNIS, declaração, carta), uma string base64 dentro de JSON (a cópia do
// processo, `consolidadorservices/pap`) ou um JSON de erro com status 200.
// `comoPdf` resolve os três: devolve os bytes do PDF ou null.
(function (raiz) {

  const semAcento = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');

  // nome que o Windows e o Storage aceitam: sem / \ : * ? " < > | e sem espaço sobrando
  const nomeSeguro = s => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, 120) || 'documento';

  // chave do Storage do Supabase: só ASCII, sem espaço
  const slug = s => semAcento(nomeSeguro(s)).replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-+/g, '-').replace(/^-|-$/g, '') || 'documento';

  const pastaCliente = (nome, cpf) => `Dossie/${nomeSeguro(`${nome || 'Cliente'} ${cpf || ''}`)}`;

  // payload do JWT (gov.br/Meu INSS): base64url, UTF-8
  function jwt(tok) {
    try {
      const b = String(tok || '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b + '='.repeat((4 - b.length % 4) % 4));
      return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    } catch (e) { return null; }
  }

  const ehPdf = u8 => u8 && u8.length > 4 && u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44 && u8[3] === 0x46;

  function comoPdf(buf) {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf || []);
    if (ehPdf(u8)) return u8;
    let t = new TextDecoder().decode(u8).trim();
    if (/^["{][\s\S]*["}]$/.test(t)) { try { t = JSON.parse(t); } catch (e) {} }
    // {arquivo: "<base64>"} e afins: base64PDF (CadÚnico, que manda junto o QR code) ou o campo de texto mais longo
    if (t && typeof t === 'object')
      t = t.base64PDF || Object.values(t).filter(v => typeof v === 'string').sort((a, b) => b.length - a.length)[0] || '';
    t = String(t).replace(/^data:[^,]*,/, '');
    if (!/^[A-Za-z0-9+/=\s]+$/.test(t)) return null;
    try {
      const bin = Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0));
      return ehPdf(bin) ? bin : null;
    } catch (e) { return null; }
  }

  // a frase que o INSS manda no lugar do PDF ({"mensagem": "..."}, {"result": "..."}…), curta
  function mensagemDoPortal(buf) {
    try {
      const j = JSON.parse(new TextDecoder().decode(buf instanceof Uint8Array ? buf : new Uint8Array(buf || [])));
      // o CadÚnico aninha: {detalhes:[{mensagemErro:{descricao}}]} ou {mensagemErro:{descricao}}
      const d0 = j && Array.isArray(j.detalhes) ? j.detalhes[0] : j;
      const fonte = (d0 && d0.mensagemErro && typeof d0.mensagemErro === 'object') ? d0.mensagemErro : d0;
      const m = typeof j === 'string' ? '' : ['mensagem', 'message', 'result', 'erro', 'error', 'descricao']
        .map(k => fonte && fonte[k]).find(v => typeof v === 'string' && v.trim());
      return m ? m.trim().slice(0, 140) : '';
    } catch (e) { return ''; }
  }

  // bytes → base64 em blocos (String.fromCharCode(...u8) estoura a pilha em PDF grande)
  function b64(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }

  // extrato de pagamento: os últimos 12 meses, do dia 1 de 11 meses atrás ao fim do mês corrente
  function janela12Meses(hoje) {
    const d = hoje || new Date();
    const ini = new Date(d.getFullYear(), d.getMonth() - 11, 1);
    const fim = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const f = x => `${String(x.getDate()).padStart(2, '0')}-${String(x.getMonth() + 1).padStart(2, '0')}-${x.getFullYear()}`;
    return [f(ini), f(fim)];
  }

  // o INSS pediu a confirmação "não sou um robô": o documento existe, falta a pessoa
  const pediuCaptcha = msg => /captcha|rob[oô]/i.test(msg || '');

  // Extrato de pagamento sem captcha: a tela abre com as competências recentes (hiscreServices/historicocreditos/recente).
  // Sai no formato do PDF, que o CRM já lê (lerExtratoPagTexto): NB, espécie, DIB, DIP, MR e uma linha por crédito
  function textoCreditosRecentes(j, agora = new Date()) {
    const cs = [].concat((j && j.creditosTO) || []).filter(c => c && c.nb && c.dtCompetenciaCredito);
    if (!cs.length) return null;
    const rs = v => 'R$ ' + Number(v || 0).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const comp = c => String(c.dtCompetenciaCredito).replace(/^(\d{4})(\d{2})$/, '$2/$1');
    const comps = cs.map(c => String(c.dtCompetenciaCredito)).sort(), iso = x => x.replace(/^(\d{4})(\d{2})$/, '$1-$2');
    const linhas = ['Histórico de Créditos', 'Somente as competências recentes que a tela do Meu INSS mostra sem captcha. Não substitui o PDF do INSS.',
      `Consultado em ${agora.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`];
    for (const nb of [...new Set(cs.map(c => String(c.nb)))]) {
      const meus = cs.filter(c => String(c.nb) === nb).sort((a, b) => a.dtCompetenciaCredito - b.dtCompetenciaCredito);
      const u = meus[meus.length - 1], e = u.especieBeneficioTO || {};
      linhas.push('', `NB: ${nb.padStart(10, '0')}`, `Espécie: ${[e.codigo, e.nome].filter(Boolean).join(' - ')}`);
      if (u.dib) linhas.push(`Data de Início do Benefício (DIB): ${u.dib}`);
      if (u.dip) linhas.push(`Data de Início do Pagamento (DIP): ${u.dip}`);
      if (u.mr) linhas.push(`MR: ${rs(u.mr)}`);
      for (const c of meus) {
        linhas.push([comp(c), c.dtInicioPeriodo, rs(c.valorLiquido), (c.meioPagamentoTO || {}).nome, c.inCreditoPago ? 'Pago' : 'Não Pago',
          c.dtInicioValidade, c.inCreditoPago && c.dtPgtoCredito].filter(Boolean).join(' '));
        for (const r of c.rubricasCreditoTO || []) linhas.push(`   rubrica ${r.codigoRubrica} ${(r.rubricaTO || {}).nome || ''}: ${rs(r.valorRubrica)}`);
      }
    }
    return { arquivo: `Extrato de pagamento recente ${iso(comps[0])} a ${iso(comps[comps.length - 1])}`, texto: linhas.join('\n') + '\n' };
  }

  // NUP do e-Recursos reconhecido pelo FORMATO (15 a 25 dígitos), como no crps.js
  // do CRM: nome de campo do INSS muda, formato não. Com `cpf`, fica só o item
  // que traz esse CPF em algum campo — quando a lista é do advogado, não do cliente.
  function nupsDaLista(lista, cpf) {
    const itens = (Array.isArray(lista) ? lista : []).filter(x => x && typeof x === 'object');
    const comCpf = cpf ? itens.filter(x => Object.values(x).some(v => String(v == null ? '' : v).replace(/\D/g, '') === cpf)) : [];
    const fora = new Set();
    for (const item of (comCpf.length ? comCpf : itens))
      for (const v of Object.values(item)) {
        const d = String(v == null ? '' : v).replace(/\D/g, '');
        if (d.length >= 15 && d.length <= 25) fora.add(d);
      }
    return { nups: [...fora], filtrouPorCpf: comCpf.length > 0 };
  }

  // De quem são os recursos da lista (auditoria de 14.11.2026: os documentos iam à
  // ficha do cliente ANTERIOR). O cliente guardado pelo Meu INSS só vale quando a
  // lista traz o CPF dele (login do advogado) ou quando ele é o próprio CPF da
  // sessão; fora disso vale a sessão, e só se a lista trouxer o CPF dela. Sem
  // correspondência nenhuma devolve `cliente: null`: é recusar, e não adivinhar.
  function clienteDoRecurso(lista, guardado, sessao) {
    const cpfS = String((sessao && sessao.cpf) || '').replace(/\D/g, '');
    if (guardado && guardado.cpf) {
      const l = nupsDaLista(lista, guardado.cpf);
      if (l.filtrouPorCpf || guardado.cpf === cpfS) return { cliente: guardado, ...l };
    }
    const l = nupsDaLista(lista, cpfS);
    return { cliente: l.filtrouPorCpf ? { cpf: cpfS, nome: (sessao && sessao.nome) || '' } : null, ...l };
  }

  // Uma chamada por vez ao portal, com folga: a pausa conta da RESPOSTA e é esperada
  // antes do pedido seguinte, e não logo depois deste. Assim ela corre junto com a
  // gravação do arquivo (Drive + CRM) em vez de se somar a ela; o intervalo que o
  // portal vê continua sendo, no mínimo, a pausa. Três 401 seguidos = a sessão caiu:
  // daí em diante nada mais é pedido ao portal (resposta 401 de mentira, sem rede).
  // `conta = false` tira o pedido dessa conta: onde o 401 pode ser recusa daquele
  // documento, e não da sessão (e-Recursos), só o pedido do recurso decide a queda.
  const SESSAO_CAIU = 'a sessão do portal caiu no meio (401): entre de novo e rode outra vez, os documentos do fim não vieram';
  function filaDePedidos(pausa, limite = 3) {
    let vez = null, seguidos = 0;
    const pedir = async (ms, buscar, conta = true) => {
      if (pedir.caiu) return { ok: false, status: 401, arrayBuffer: async () => new ArrayBuffer(0), json: async () => null, text: async () => '' };
      await vez;
      try {
        const r = await buscar();
        if (conta) seguidos = r && r.status === 401 ? seguidos + 1 : 0;
        if (seguidos >= limite) pedir.caiu = true;
        return r;
      } finally { vez = pausa(ms); }
    };
    return pedir;
  }

  // O INSS responde 502/503/504 (e 500 "sistema parceiro") por instantes: uma recusa só na lista
  // de pedidos deixava o cliente sem processo nenhum. Só para lista e cópia de processo (leitura).
  async function insistir(buscar, pausa, esperas = [5000, 15000]) {
    for (let i = 0; ; i++) {
      try {
        const r = await buscar();
        if (r.status < 500 || i >= esperas.length) return r;
      } catch (e) { if (i >= esperas.length) throw e; }
      await pausa(esperas[i]);
    }
  }

  // Pedido do Meu INSS → nome do arquivo. Aberto na regra do próprio portal: PENDENTE ("Em análise")
  // e CUMPRIMENTO_DE_EXIGENCIA ("Exigência"). `chave` é o nome sem a marca: o mesmo caminho no CRM antes
  // e depois da decisão; `antigo` é o nome da outra fase, que sai da pasta do Drive.
  function nomeDoPedido(t) {
    const emAnalise = ['PENDENTE', 'CUMPRIMENTO_DE_EXIGENCIA'].includes(t.status);
    const nome = marca => `${String(t.dataCriacao || '').slice(0, 10)} ${t.protocolo} ${marca}${t.nomeServico || t.siglaServico || ''}`;
    const chave = nome(''), marcado = nome('EM ANALISE ');
    return { emAnalise, chave, arquivo: emAnalise ? marcado : chave, antigo: emAnalise ? chave : marcado };
  }

  // HC Ribeirão: exame de imagem e de método (laudo), não exame de sangue/laboratório.
  // ponytail: lista por palavra; exame que não casar fica de fora — some aqui o nome que faltar
  const IMAGEM = /RADIOGRAF|\bRX\b|RAIO[\s-]?X|TOMOGRAF|RESSON[AÂ]NCIA|\bRNM\b|ULTRA[\s-]?SSON|ULTRA[\s-]?SON|ECOGRAF|ECOCARDIO|DOPPLER|DUPLEX|MAMOGRAF|DENSITOMETR|CINTILOGRAF|\bPET\b|ANGIO|ARTERIOGRAF|FLEBOGRAF|UROGRAF|FLUOROSCOP|ESOFAGOGRAF|ENEMA|ENDOSCOP|COLONOSCOP|BRONCOSCOP|NEUROMIOGRAF|ELETROCARDIO|ELETROENCEFALO|\bECG\b|\bEEG\b|HOLTER|\bMAPA\b|ERGOMETR|AUDIOMETR|IMITANCIOMETR|ESPIROMETR|POLISSONOGRAF|CAMPIMETR|RETINOGRAF|BIOPSIA|ANATOMO/i;
  const ehExameDeImagem = nome => IMAGEM.test(semAcento(nome || ''));

  // Seguro-desemprego: o JSON do portal vira texto que uma pessoa e o CRM leem.
  // Nome de campo do MTE pode mudar: cada linha pega o primeiro campo que
  // existir; o JSON cru vai embaixo para nada se perder.
  const dataBr = v => { const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v || '-'); };
  const campo = (o, ...ks) => { for (const k of ks) if (o && o[k] != null && o[k] !== '') return o[k]; return ''; };
  function textoSeguroDesemprego(lista) {
    const linhas = ['SEGURO-DESEMPREGO — requerimentos (Portal Emprega Brasil, MTE)', ''];
    // objeto {codigo, descricao} (modalidade, tipoInscricao, situação) → a descrição
    const rot = v => (v && typeof v === 'object') ? (v.descricao || v.nome || v.codigo || '') : (v == null ? '' : v);
    for (const r of lista) {
      const d = r.detalhe || {};
      linhas.push(`Requerimento ${campo(r, 'numeroRequerimento', 'numero', 'codigo') || '?'} · modalidade ${rot(campo(r, 'modalidade', 'tipo')) || '?'}`
        + `${rot(campo(d, 'situacao', 'situacaoRequerimento', 'status')) ? ` · situação ${rot(campo(d, 'situacao', 'situacaoRequerimento', 'status'))}` : ''}`);
      linhas.push(`  Data do requerimento: ${dataBr(campo(r, 'dataRequerimento', 'dataCadastro', 'data'))}`);
      if (campo(r, 'razaoSocial', 'dataAdmissao', 'dataDispensa'))
        linhas.push(`  Empregador: ${campo(r, 'razaoSocial') || '?'} (${rot(r.tipoInscricao) || ''} ${campo(r, 'inscricao', 'numeroInscricao') || ''}) · admissão ${dataBr(r.dataAdmissao)} · dispensa ${dataBr(campo(r, 'dataDispensa', 'dataDemissao'))}`);
      if (r.dataInicioSuspensao || r.dataFimSuspensao)
        linhas.push(`  Suspensão do contrato: ${dataBr(r.dataInicioSuspensao)} a ${dataBr(r.dataFimSuspensao)}`);
      // campos do detalhe como o MTE devolveu em 12.10.2026: vinculos[{nomeEmpresa, dataAdmissao,
      // dataDemissao}], parcelas[{numero, dataProgramada, dataPagamento, valorPagamento, situacaoParcela, tipoParcela}]
      const v = [].concat(campo(d, 'vinculos', 'vinculo') || campo(r, 'vinculos') || []);
      for (const x of v) linhas.push(`  Vínculo: ${campo(x, 'nomeEmpresa', 'nomeEmpregador', 'empregador', 'razaoSocial') || '?'} · admissão ${dataBr(campo(x, 'dataAdmissao', 'admissao'))} · demissão ${dataBr(campo(x, 'dataDemissao', 'dataDesligamento', 'dataDispensa', 'demissao'))}`);
      const p = [].concat(campo(d, 'parcelas') || campo(r, 'parcelas') || []);
      for (const x of p) linhas.push(`  Parcela ${campo(x, 'numero', 'numeroParcela', 'parcela') || '?'}: programada ${dataBr(campo(x, 'dataProgramada', 'dataLiberacao'))} · paga em ${dataBr(campo(x, 'dataPagamento', 'dataEmissao'))} · R$ ${campo(x, 'valorPagamento', 'valorProgramado', 'valorParcela', 'valor') || '-'} · ${rot(campo(x, 'situacaoParcela', 'situacao')) || ''}${x.tipoParcela && x.tipoParcela !== 'NORMAL' ? ` (${x.tipoParcela})` : ''}`);
      const ultima = p.map(x => campo(x, 'dataPagamento')).filter(Boolean).sort().pop();
      // a parcela recebida dentro da graça prova o desemprego e acresce 12 meses; o prazo segue
      // contado da última competência, não da parcela (IN 128, art. 184, §§ 2º e 5º)
      if (ultima) linhas.push(`  Última parcela paga em ${dataBr(ultima)} — recebida dentro do período de graça, prova o desemprego e acresce 12 meses (contados da última competência, IN 128 art. 184 §§2º e 5º)`);
      if (!p.length) linhas.push(r.detalhe_erro ? `  (parcelas: o portal não devolveu o detalhe — ${r.detalhe_erro})` : '  (sem parcelas informadas)');
      linhas.push('');
    }
    linhas.push('', '--- dados brutos do portal ---', JSON.stringify(lista, null, 2));
    return linhas.join('\n');
  }

  // Dados cadastrais do CNIS (extratocnisservices/dadoscompletos, 12.10.2026) → os
  // campos com o NOME DAS COLUNAS de `clientes` no CRM, para o cadastro da
  // etapa 2 e a identificação do cliente serem preenchidos sem redigitar.
  // Telefone e e-mail não vêm do CNIS. O endereço do CNIS traz número e
  // complemento dentro do logradouro: vai inteiro em `logradouro`.
  function cadastroDoCnis(j) {
    const f = (j && j.filiadoTO) || {};
    const d = v => { const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[1]}-${m[2]}-${m[3]}` : null; };
    const rg = ((f.listaIdentidadeTO || [])[0]) || {};
    const end = f.enderecoPrincipalTO || {};
    const sx = String(f.sexo || '').toUpperCase();
    const cad = {
      nome: f.nome || null,
      cpf: String(f.cpf || '').replace(/\D/g, '').padStart(11, '0') || null,
      dn: d(f.dataNascimento),
      nome_mae: f.nomeMae || null,
      sexo: sx.startsWith('F') ? 'F' : sx.startsWith('M') ? 'M' : null,
      pis_nit: f.nitFormatado || (f.nit ? String(f.nit) : null),
      rg: rg.numero ? String(rg.numero) : null,
      rg_orgao: [rg.orgaoEmissorIdentidade, rg.uf].filter(Boolean).join('/') || null,
      ctps: (f.listaCtpsTO || []).map(c => [c.numero, c.serie, c.uf].filter(Boolean).join(' ')).filter(Boolean),
      titulo_eleitor: f.numeroTitulo || (f.tituloEleitorTO && f.tituloEleitorTO.numero) || null,
      logradouro: end.logradouro || null,
      bairro: end.bairro || null,
      cep: end.cep ? String(end.cep).padStart(8, '0') : null,
      cidade: end.municipio || null,
      uf: end.siglaUf || end.uf || null,
      naturalidade: [f.municipioOrigem, f.ufOrigem].filter(Boolean).join('/') || null,
      nacionalidade: f.nacionalidade || null,
      grau_instrucao: f.grauInstrucao || null,
      atualizado_no_cnis_em: d(f.dataUltimaAtualizacao),
    };
    const br = v => v ? v.split('-').reverse().join('/') : '-';
    const texto = ['DADOS CADASTRAIS (CNIS / Meu INSS)', '',
      `Nome: ${cad.nome || '-'}`, `CPF: ${cad.cpf || '-'}`, `Nascimento: ${br(cad.dn)}`, `Nome da mãe: ${cad.nome_mae || '-'}`,
      `Sexo: ${cad.sexo || '-'}`, `NIT/PIS: ${cad.pis_nit || '-'}`, `RG: ${cad.rg || '-'} ${cad.rg_orgao || ''}`.trim(),
      `CTPS: ${cad.ctps.join('; ') || '-'}`, `Título de eleitor: ${cad.titulo_eleitor || '-'}`,
      `Endereço: ${cad.logradouro || '-'}${cad.bairro ? ', ' + cad.bairro : ''} — ${cad.cidade || '-'}/${cad.uf || '-'} CEP ${cad.cep || '-'}`,
      `Naturalidade: ${cad.naturalidade || '-'} · Nacionalidade: ${cad.nacionalidade || '-'} · Instrução: ${cad.grau_instrucao || '-'}`,
      `Última atualização no CNIS: ${br(cad.atualizado_no_cnis_em)}`,
      '', '--- dados brutos do portal ---', JSON.stringify(j, null, 2)].join('\n');
    return { cadastro: cad, texto };
  }

  // CadÚnico (perfil de pessoa/{cpf}/tipos-perfil + familia/{nf}/membros, 13.10.2026):
  // o .txt legível e o resumo da família que vai a clientes.dossie.cadunico.familia
  // — renda per capita, faixa, integrantes e estado cadastral são o que o BPC pede.
  function textoCadunico(perfil, membros, renda, extra) {
    const p = perfil || {}, nome = v => (v && typeof v === 'object') ? (v.nome || v.descricao || v.codigo || '') : (v == null ? '' : String(v));
    const dBr = v => { const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v || '-'); };
    const brl = v => (v == null || v === '') ? '-' : 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    const integrantes = ((membros && membros.integranteFamiliaDTOs) || []).map(i => {
      const d = i.pessoaDadosCadastroDTO || {};
      return { id: i.identificador != null ? String(i.identificador) : null, nome: d.nomePessoa || '', parentesco: nome(i.tipoRelacaoParentescoRF), nascimento: d.dataNascimentoPessoa || null,
        cpf: d.numeroCpfPessoa ? String(d.numeroCpfPessoa).padStart(11, '0') : null, nis: d.numeroNisPisPasepPessoa ? String(d.numeroNisPisPasepPessoa) : null,
        responsavel: !!i.isResponsavelFamiliar, obito: !!i.obito, estado: nome(d.tipoEstadoCadastralMembro) };
    });
    const familia = {
      numero_familiar: String(p.numeroFamiliar || ''), estado_cadastral: nome(p.tipoEstadoCadastralFamilia), condicao: nome(p.tipoCondicaoCadastroFamiliar),
      municipio: [p.municipio, p.uf].filter(Boolean).join('/'), cadastrada_em: p.dataCadastroFamilia || null, atualizada_em: p.dataAtualizacaoFamilia || null,
      renda_total: p.rendaFamiliarTotal ?? null, renda_por_pessoa: p.rendaFamiliarPorPessoa ?? null,
      faixa_renda_total: p.faixaRendaFamiliarTotal || null, faixa_renda_por_pessoa: p.faixaRendaFamiliarPorPessoa || null,
      integrantes: p.quantidadeIntegrantes ?? integrantes.length, pessoas_no_calculo_da_renda: p.qtPessoasCalculoRenda ?? null,
      situacao_de_rua: nome(p.familiaEmSituacaoDeRua) || null, pendencias: p.quantidadePendencias ?? null, membros: integrantes,
    };
    const linhas = [`CADÚNICO — família ${familia.numero_familiar} (Meu CadÚnico, consulta em ${new Date().toLocaleDateString('pt-BR')})`, '',
      `Titular da consulta: ${p.nome || '-'} · perfil ${nome(p.tipoPerfil) || '-'}`,
      `Estado cadastral: ${familia.estado_cadastral || '-'} · ${familia.condicao || ''} · ${familia.municipio}`,
      `Cadastrada em ${dBr(familia.cadastrada_em)} · última atualização ${dBr(familia.atualizada_em)}`,
      `Renda familiar total: ${brl(familia.renda_total)} (${familia.faixa_renda_total || '-'})`,
      `Renda por pessoa: ${brl(familia.renda_por_pessoa)} (${familia.faixa_renda_por_pessoa || '-'}) · ${familia.integrantes} integrante(s)${familia.pessoas_no_calculo_da_renda != null ? `, ${familia.pessoas_no_calculo_da_renda} no cálculo da renda` : ''}`,
      `Situação de rua: ${familia.situacao_de_rua || '-'} · pendências: ${familia.pendencias ?? '-'}`, '', 'INTEGRANTES'];
    for (const m of integrantes)
      linhas.push(`  ${m.responsavel ? '★ ' : ''}${m.nome} · ${m.parentesco || '-'} · nasc. ${dBr(m.nascimento)} · CPF ${m.cpf || '-'} · NIS ${m.nis || '-'} · ${m.estado || ''}${m.obito ? ' · ÓBITO' : ''}`);

    // ── o que mais o portal dá (extra, opcional): extrato de benefícios pagos
    // (Bolsa Família, BPC…), tarifa social, consignações, renda CNIS por
    // integrante (benefício do INSS com espécie e DIB, remuneração, SD),
    // trabalho e renda declarados, pendências e despesas (13.10.2026)
    const x = extra || {};
    const comp = c => { const s = String(c || ''); return /^\d{6}$/.test(s) ? `${s.slice(4)}/${s.slice(0, 4)}` : (s.match(/^(\d{4})-(\d{2})/) ? `${s.slice(5, 7)}/${s.slice(0, 4)}` : s || '-'); };
    const pagos = {};
    for (const e of [].concat(x.extrato || [])) {
      const k = `${nome(e.tipoExtrato) || '?'} · ${e.nomeEspecie || ''} · ${e.nomeBeneficiario || ''}`;
      const g = pagos[k] || (pagos[k] = { tipo: nome(e.tipoExtrato) || null, especie: e.nomeEspecie || null, beneficiario: e.nomeBeneficiario || null, competencias: [], valores: [] });
      g.competencias.push(String(e.numeroCompetencia || '')); g.valores.push(e.valorBeneficio);
    }
    familia.beneficios_pagos = Object.values(pagos).map(g => { const cs = g.competencias.filter(Boolean).sort(); return { tipo: g.tipo, especie: g.especie, beneficiario: g.beneficiario,
      primeira_competencia: cs[0] || null, ultima_competencia: cs[cs.length - 1] || null, meses: cs.length, valor_ultimo: g.valores.find(v => v != null) ?? null }; });
    const ts = x.tipos && x.tipos.tarifaSocialEnergiaEletrica;
    familia.tarifa_social_energia = ts ? { competencia: String(ts.numeroCompetencia || ''), desconto: ts.valorDesconto ?? null } : null;
    familia.consignacoes = [].concat(x.consignacoes || []).length;
    const temDef = d => !!d && (d.pessoaTemDeficiencia || {}).codigo === 1 || /^sim$/i.test(nome(d && d.pessoaTemDeficiencia));
    for (const m of integrantes) {
      const d = (x.pessoas || {})[m.id || ''], pd = d && d.pessoaDeficienciaDTO;
      if (!pd) continue;
      m.deficiencia = temDef(pd); m.deficiencias = nome(pd.deficiencias) || null; m.cuidados_de_terceiros = nome(pd.cuidadosPermanentesTerceiros) || null;
      m.escolaridade = nome((d.pessoaEscolaridadeDTO || {}).cursoMaisElevadoQueFrequentou) || null;
    }
    const en = x.endereco;
    familia.endereco = en && en.nomeLogradouro ? [[en.nomeTipologradouro, en.nomeTituloLogradouro, en.nomeLogradouro, en.numeroLogradouro].filter(Boolean).join(' '),
      en.localidade, [en.municipio, en.uf].filter(Boolean).join('/'), en.cepLogradouro && `CEP ${en.cepLogradouro}`].filter(Boolean).join(', ') : null;
    familia.mensagens = [].concat(x.mensagens || []).filter(m => m && m.tituloMensagem).map(m => ({ data: String(m.dataMensagem || '').slice(0, 10), titulo: m.tituloMensagem }));
    familia.pendencias_detalhe = x.pendencias ? { familia: [].concat(x.pendencias.pendenciasOcorrenciasFamilia || []).length, pessoas: [].concat(x.pendencias.pendenciasOcorrenciasPessoas || []).length } : null;
    const desp = x.info && x.info.familiaDespesaDTO;
    familia.despesas = desp ? Object.fromEntries(Object.entries(desp).map(([k, v]) => [k.replace(/^valorDespesas/, '').toLowerCase(), v])) : null;
    familia.renda_cnis = [];
    for (const m of integrantes) {
      const r = (x.rendas || {})[m.id || ''] || (x.rendas || {})[m.nis || ''] || null;
      if (!r) continue;
      const rb = (r.renda && r.renda.rendasBeneficios) || {};
      familia.renda_cnis.push({ nome: m.nome, possui_remuneracao: r.renda ? !!r.renda.possuiAlgumaRemuneracao : null, competencia_referencia: (r.renda && r.renda.competenciaReferencia) || null,
        beneficios_inss: [].concat(rb.beneficios || (r.renda && r.renda.beneficios) || []).map(b => ({ nb: b.nb ? String(b.nb) : null, especie: nome(b.especie), valor: b.valor ?? null, total_12_meses: b.valorTotalRemuneracoesPovoadas ?? null, dib: b.dataInicioPagamento || null })),
        total_beneficios: rb.total ?? null, remuneracao_ultimo_mes: r.renda && r.renda.remuneracaoUltimoMes ? (r.renda.remuneracaoUltimoMes.total ?? r.renda.remuneracaoUltimoMes.valor ?? r.renda.remuneracaoUltimoMes) : null,
        seguro_desemprego: !!(r.renda && r.renda.rendasSeguroDesemprego), outras_fontes: !!(r.renda && r.renda.rendasOutrasFontes && r.renda.rendasOutrasFontes.total !== 0),
        declarado: r.trabalho ? { trabalhou_semana_anterior: nome(r.trabalho.trabalhouSemanaAnteriorAEntrevista) || null, remuneracao_mes_anterior: r.trabalho.remuneracaoTrabalhoMesAnteriorEntrevista ?? null,
          aposentadoria_pensao_bpc: r.trabalho.valorAposentadoriaPensaoBpcLoas ?? null, seguro_desemprego: r.trabalho.valorSeguroDesemprego ?? null, pensao_alimenticia: r.trabalho.valorPensaoAlimenticia ?? null, outras: r.trabalho.outrasRendas ?? null } : null });
    }
    if (familia.beneficios_pagos.length) {
      linhas.push('', 'BENEFÍCIOS PAGOS (extrato do portal)');
      for (const b of familia.beneficios_pagos) linhas.push(`  ${[b.tipo === 'PAB' ? 'Bolsa Família (PAB)' : b.tipo, b.especie, b.beneficiario].filter(Boolean).join(' · ')} · ${comp(b.primeira_competencia)} a ${comp(b.ultima_competencia)} (${b.meses} mês/meses) · ${b.valor_ultimo == null ? 'valor não informado pelo portal' : `último ${brl(b.valor_ultimo)}`}`);
    } else if (x.extrato) linhas.push('', 'BENEFÍCIOS PAGOS (extrato do portal): nenhum no período consultado');
    if (familia.tarifa_social_energia) linhas.push(`  Tarifa Social de Energia Elétrica: desconto ${brl(familia.tarifa_social_energia.desconto)} (competência ${comp(familia.tarifa_social_energia.competencia)})`);
    if (x.consignacoes) linhas.push(`  Consignações no benefício: ${familia.consignacoes}`);
    for (const c of [].concat(x.consignacoes || [])) linhas.push(`    ${c.descricaoSituacao || '-'} · ${comp(c.inicioDesconto)} a ${comp(c.fimDesconto)} · ${c.totalParcelas ?? '?'} parcelas de ${brl(c.valorParcela)}`);
    if (familia.renda_cnis.length) {
      linhas.push('', 'RENDA POR INTEGRANTE (CNIS, via CadÚnico)');
      for (const r of familia.renda_cnis) {
        linhas.push(`  ${r.nome} · referência ${comp(r.competencia_referencia)} · ${r.possui_remuneracao ? 'tem remuneração/benefício' : 'sem remuneração'}`);
        for (const b of r.beneficios_inss) linhas.push(`    Benefício INSS NB ${b.nb || '?'} · ${b.especie || '?'} · ${b.valor == null && b.total_12_meses != null ? `${brl(b.total_12_meses)} no período de 12 meses` : brl(b.valor)} · início ${dBr(b.dib)}`);
        if (r.remuneracao_ultimo_mes != null && typeof r.remuneracao_ultimo_mes !== 'object') linhas.push(`    Remuneração do último mês: ${brl(r.remuneracao_ultimo_mes)}`);
        if (r.seguro_desemprego) linhas.push('    Tem seguro-desemprego no período');
        if (r.declarado) linhas.push(`    Declarado no CadÚnico: trabalho mês anterior ${brl(r.declarado.remuneracao_mes_anterior)} · aposentadoria/pensão/BPC ${brl(r.declarado.aposentadoria_pensao_bpc)} · SD ${brl(r.declarado.seguro_desemprego)} · pensão alimentícia ${brl(r.declarado.pensao_alimenticia)} · outras ${brl(r.declarado.outras)}`);
      }
    }
    const comDef = integrantes.filter(m => m.deficiencia !== undefined);
    if (comDef.length) {
      linhas.push('', 'DEFICIÊNCIA E ESCOLARIDADE (declaradas no CadÚnico)');
      for (const m of comDef) linhas.push(`  ${m.nome} · deficiência: ${m.deficiencia ? `SIM${m.deficiencias ? ` (${m.deficiencias})` : ''}${m.cuidados_de_terceiros ? ` · cuidados permanentes de terceiros: ${m.cuidados_de_terceiros}` : ''}` : 'não'} · escolaridade: ${m.escolaridade || '-'}`);
    }
    if (familia.endereco) linhas.push('', `ENDEREÇO NO CADASTRO: ${familia.endereco}`);
    if (x.domicilio) linhas.push('MORADIA: ' + Object.entries(x.domicilio).filter(([, v]) => v != null).map(([k, v]) => `${k.replace(/^tipo|Domicilio$/g, '').replace(/([A-Z])/g, ' $1').trim().toLowerCase()}: ${nome(v)}`).join(' · '));
    if (familia.mensagens.length) linhas.push('', 'MENSAGENS DO PORTAL (abra no site para ler)', ...familia.mensagens.map(m => `  ${dBr(m.data)} · ${m.titulo}`));
    if (familia.pendencias_detalhe) linhas.push('', `PENDÊNCIAS: ${familia.pendencias_detalhe.familia} da família, ${familia.pendencias_detalhe.pessoas} de pessoas`);
    if (familia.despesas) linhas.push('', 'DESPESAS DECLARADAS: ' + Object.entries(familia.despesas).map(([k, v]) => `${k} ${brl(v)}`).join(' · '));
    linhas.push('', '--- dados brutos do portal ---', JSON.stringify({ perfil, membros, renda, extra: x }, null, 2));
    return { familia, texto: linhas.join('\n') };
  }

  // Portal da Transparência (API de dados abertos, 13.10.2026): os pagamentos de
  // BPC, Bolsa Família (novo e antigo), Auxílio Brasil, Auxílio Emergencial,
  // Garantia-Safra e Seguro-Defeso de cada integrante da família → .txt + resumo.
  // `resultados` = { [cpfOuNis]: { pessoa, programas: { bpc: [...], novo_bolsa_familia: [...], … } } }
  const PROGRAMAS = { bpc: 'BPC', novo_bolsa_familia: 'Bolsa Família (novo, desde 03/2023)', bolsa_familia: 'Bolsa Família (até 2021)',
    auxilio_brasil: 'Auxílio Brasil (2021–2023)', auxilio_emergencial: 'Auxílio Emergencial', safra: 'Garantia-Safra', seguro_defeso: 'Seguro-Defeso' };
  function textoTransparencia(pessoas, resultados) {
    const brl = v => (v == null || v === '') ? '-' : 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    // competência: BPC/Bolsa mandam AAAAMM; o Auxílio Emergencial manda MM/AAAA (13.10.2026)
    const comp = v => { const s = String(v || '').replace(/\D/g, ''); if (s.length < 6) return v || '-';
      return Number(s.slice(0, 4)) >= 1990 ? `${s.slice(4, 6)}/${s.slice(0, 4)}` : `${s.slice(0, 2)}/${s.slice(2, 6)}`; };
    const linhas = [`PORTAL DA TRANSPARÊNCIA — benefícios pagos a cada integrante (consulta em ${new Date().toLocaleDateString('pt-BR')})`, ''];
    const resumo = [];
    for (const p of pessoas) {
      const chave = p.cpf || p.nis; const r = (resultados || {})[chave] || {};
      const prog = r.programas || {};
      const linhaPessoa = { nome: p.nome, cpf: p.cpf || null, nis: p.nis || null, erro: r.erro || null, programas: [] };
      linhas.push(`${p.nome || '?'} · CPF ${p.cpf || '-'} · NIS ${p.nis || '-'}${r.erro ? ` · ERRO: ${r.erro}` : ''}`);
      let algum = false;
      for (const [k, rot] of Object.entries(PROGRAMAS)) {
        const itens = [].concat(prog[k] || []);
        if (!itens.length) continue;
        algum = true;
        const comps = itens.map(i => String(i.dataMesCompetencia || i.dataMesReferencia || i.mesDisponibilizacao || '').replace(/\D/g, '')).filter(Boolean).sort();
        const valores = itens.map(i => i.valor ?? i.valorSaque).filter(v => v != null);
        const ult = itens.find(i => String(i.dataMesCompetencia || i.dataMesReferencia || i.mesDisponibilizacao || '').replace(/\D/g, '') === comps[comps.length - 1]) || itens[0];
        const judicial = itens.some(i => i.concedidoJudicialmente === true || /sim/i.test(String(i.concedidoJudicialmente || '')));
        // representante legal só quando é outra pessoa (o portal repete o próprio beneficiário)
        const rl0 = (ult.beneficiario && ult.beneficiario.nomeRepresentanteLegal) || null;
        const rl = rl0 && rl0.trim().toUpperCase() !== String(p.nome || '').trim().toUpperCase() ? rl0 : null;
        const item = { programa: k, rotulo: rot, meses: itens.length, primeira_competencia: comps[0] || null, ultima_competencia: comps[comps.length - 1] || null,
          valor_ultimo: ult.valor ?? ult.valorSaque ?? null, total: valores.reduce((a, b) => a + Number(b || 0), 0), concedido_judicialmente: judicial || null, representante_legal: rl,
          municipio: ult.municipio ? `${ult.municipio.nomeIBGE || ''}/${(ult.municipio.uf || {}).sigla || ''}` : null };
        linhaPessoa.programas.push(item);
        linhas.push(`  ${rot}: ${comp(item.primeira_competencia)} a ${comp(item.ultima_competencia)} · ${item.meses} pagamento(s) · último ${brl(item.valor_ultimo)} · total ${brl(item.total)}`
          + `${judicial ? ' · CONCEDIDO JUDICIALMENTE' : ''}${rl ? ` · representante legal: ${rl}` : ''}${item.municipio ? ` · ${item.municipio}` : ''}`);
      }
      if (!algum && !r.erro) linhas.push('  nenhum pagamento encontrado no Portal da Transparência');
      resumo.push(linhaPessoa);
      linhas.push('');
    }
    linhas.push('', '--- dados brutos do portal ---', JSON.stringify(resultados, null, 2));
    return { pessoas: resumo, texto: linhas.join('\n') };
  }

  // F639 · portal consultado sem nada a baixar: o texto do "Sem cadastro.txt" (vazio quando houve documento, falha ou rodada parcial)
  const FONTE_PORTAL = { meuinss: 'Meu INSS', mte: 'CTPS RAIS CAGED', recursos: 'e-Recursos', hc: 'HC Ribeirao', redesim: 'Redesim', cadunico: 'CadUnico', meusus: 'Meu SUS', transparencia: 'Portal da Transparencia' };
  function textoSemCadastro(m, agora = new Date()) {
    if (m.parcial || (m.baixados || []).length || (m.falhas || []).length || !(m.inexistentes || []).length) return '';
    return `SEM CADASTRO - ${FONTE_PORTAL[m.portal] || m.portal}\nConsultado em ${agora.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}\n`
      + 'Nenhum documento disponivel. O portal informou:\n- ' + m.inexistentes.join('\n- ') + '\n';
  }


  // ── Nome dos PDFs do INSS pelo conteúdo (laudo, carta, extrato) ─────────
  // Os PDFs do Meu INSS trazem o texto em Tj com WinAnsi; o extrato usa fonte
  // Type0 com CID = código − 29 (conferido em 08.12.2026). Acento pode vir
  // trocado: os padrões casam só o trecho ASCII. Falhou, devolve null e a
  // extensão mantém o nome antigo.
  async function textoPdf(u8) {
    const bin = Array.from(u8, c => String.fromCharCode(c)).join('');
    const toks = [];
    const re = /stream\r?\n([\s\S]*?)endstream/g; let m;
    while ((m = re.exec(bin))) {
      let t;
      try {
        const bytes = Uint8Array.from(m[1], c => c.charCodeAt(0));
        // lê pedaço a pedaço: o "\r\n" antes de endstream faz o fluxo acusar lixo no fim
        const rd = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
        t = '';
        try { for (let c; !(c = await rd.read()).done;) t += Array.from(c.value, x => String.fromCharCode(x)).join(''); } catch (e) { /* fim com lixo */ }
      } catch (e) { continue; }
      for (const x of t.matchAll(/\(((?:\\[\s\S]|[^\\)])*)\)\s*Tj/g)) {
        let v = x[1].replace(/\\([nrtfb]|[\s\S])/g, (_, c) => ({ n: '\n', r: '\r', t: '\t', f: '\f', b: '\b' }[c] || c));
        if (v.length % 2 === 0 && v.length && [...v].every((c, i) => i % 2 || c === '\0'))
          v = [...v].filter((_, i) => i % 2).map(c => String.fromCharCode(c.charCodeAt(0) + 29)).join('');
        if (v.trim()) toks.push(v.trim());
      }
    }
    return toks.join(' | ');
  }

  const dIso = d => d ? d.split('/').reverse().join('-') : '';
  const cidFmt = c => c ? c.replace(/^([A-Z]\d{2})(\d)$/, '$1.$2') : '';
  const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const ESP_SABI = [[/acidente/i, 94], [/doen/i, 31], [/invalidez/i, 32], [/amparo|deficiente/i, 87]];
  const D_ = '(\\d{2}/\\d{2}/\\d{4})';

  // uma perícia (bloco do laudo) → { data, esp, res, dcb, cid }
  function pericia(b) {
    const g = r => (b.match(r) || [])[1] || '';
    if (/Dt Exame:/.test(b)) {                                      // SABI (até 2024)
      const ben = g(/Benef\S*cio: \| ([^|]+)/);
      const esp = (ESP_SABI.find(([r]) => r.test(ben)) || [])[1] || '';
      const r = g(/Resultado: \| ([^|]+)/);
      return { data: dIso(g(new RegExp('Dt Exame: \\| ' + D_))), esp, cid: g(/CID: \| ([A-Z]\d{2,3})/),
        res: /n\S*o existe incapacidade/i.test(r) ? 'CAPAZ' : /existe incapacidade/i.test(r) ? 'INCAPAZ' : '',
        dcb: dIso(g(new RegExp('Cessa\\S* do ?(?: \\|)? Benef\\S*cio: \\| ' + D_))) };
    }
    const f = b.match(/(\d{1,2}) de ([A-Za-zÀ-ÿ]+) de (\d{4})\./);     // PMF: data no fecho
    const mes = f ? MESES.indexOf(f[2].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')) + 1 : 0;
    const cap = g(/Capacidade Laborativa \| ((?:N\S*o )?[Hh]ouve comprova\S* da incapacidade)/);
    return { data: mes ? `${f[3]}-${String(mes).padStart(2, '0')}-${f[1].padStart(2, '0')}` : '',
      esp: g(/Esp\S*cie\/NB: \| (\d{2})\//), cid: g(/CID Principal \| ([A-Z]\d{2,3})/),
      res: /^n/i.test(cap) ? 'CAPAZ' : cap ? 'INCAPAZ' : '',
      dcb: dIso(g(new RegExp('Data d[ae] Cessa\\S*[^|]*\\| ' + D_))) };
  }

  function nomeInss(tipo, nb, txt) {
    if (!txt) return null;
    const g = r => (txt.match(r) || [])[1] || '';
    if (tipo === 'laudo') {
      const blocos = txt.split(/(?=Dt Exame: \||Protocolo PMF: \|)/).filter(b => /^(Dt Exame|Protocolo PMF):/.test(b)).map(pericia).filter(p => p.data);
      if (!blocos.length) return null;
      blocos.sort((a, b) => a.data.localeCompare(b.data));
      const u = blocos[blocos.length - 1];
      const esp = u.esp || (blocos.find(p => p.esp) || {}).esp;
      return [u.data, 'Laudo', esp && `B${esp}`, `NB ${nb}`, u.res, u.dcb && `DCB ${u.dcb}`, cidFmt(u.cid),
        blocos.length > 1 && `(${blocos.length} pericias)`].filter(Boolean).join(' ');
    }
    if (tipo === 'carta') {
      const der = dIso(g(new RegExp('REQUERIDO EM ' + D_))), dib = dIso(g(new RegExp('A PARTIR DE ' + D_)));
      if (!der && !dib) return null;
      return [dib || der, 'Carta', g(/\((\d{2})\)/) && `B${g(/\((\d{2})\)/)}`, `NB ${nb}`, der && `DER ${der}`, dib && `DIB ${dib}`].filter(Boolean).join(' ');
    }
    if (tipo === 'extrato') {
      const esp = g(/Esp\S*cie: \| (\d{2}) -/), sit = g(/Situa\S*: \| ([A-Z]+)/);
      const der = dIso(g(new RegExp('requerimento: \\| ' + D_))), dib = dIso(g(new RegExp('cio do \\| benef\\S*cio: \\| ' + D_)));
      if (!esp && !sit) return null;
      return [dib || der, 'Extrato', esp && `B${esp}`, `NB ${nb}`, sit, sit === 'CESSADO' && g(new RegExp('CESSADO EM ' + D_)) && `DCB ${dIso(g(new RegExp('CESSADO EM ' + D_)))}`].filter(Boolean).join(' ');
    }
    return null;
  }


  // ── Meu SUS Digital (RNDS): os documentos FHIR viram itens e um .txt ──────
  // Mapeado em 10.12.2026: List?code=BRClassificacaoLista|<tipo> → Composition/$document.
  // Atendimento (RAC): Encounter + Condition (CID) + Procedure (SIGTAP);
  // vacina: Immunization (BRImunobiologico); medicamento: MedicationRequest + Medication (CATMAT).
  const MEUSUS_TIPOS = { clinicalCareRecord: 'Atendimento', immunizations: 'Vacina', prescriptions: 'Medicamento' };
  function meuSusItens(tipo, bundle) {
    const rs = ((bundle && bundle.entry) || []).map(e => e.resource).filter(Boolean);
    const por = t => rs.filter(r => r.resourceType === t);
    const cod = c => { const k = c && c.coding && c.coding[0]; return k ? { sistema: k.system || '', codigo: k.code || '' } : null; };
    const id = x => (x && x.identifier && x.identifier.value) || '';
    const comp = por('Composition')[0] || {};
    const base = { tipo: MEUSUS_TIPOS[tipo] || tipo, data: String(comp.date || '').slice(0, 10), cnes: id((comp.author || [])[0]) };
    if (tipo === 'immunizations') return por('Immunization').map(i => Object.assign({}, base, {
      data: String(i.occurrenceDateTime || base.data).slice(0, 10), vacina: cod(i.vaccineCode), lote: i.lotNumber || '',
      dose: ((i.protocolApplied || [])[0] || {}).doseNumberString || ((i.protocolApplied || [])[0] || {}).doseNumberPositiveInt || '',
      cnes: id(((i.performer || [])[0] || {}).actor) || base.cnes }));
    if (tipo === 'prescriptions') {
      const meds = Object.fromEntries(por('Medication').map(m => [m.id, m]));
      return por('MedicationRequest').map(q => {
        const m = meds[String((q.medicationReference || {}).reference || '').split('/').pop()] || {};
        return Object.assign({}, base, { data: String(q.authoredOn || base.data).slice(0, 10), medicamento: cod(m.code || q.medicationCodeableConcept),
          posologia: ((q.dosageInstruction || [])[0] || {}).text || '', cnes: id(q.requester) || base.cnes });
      });
    }
    const enc = por('Encounter')[0] || {};
    return [Object.assign({}, base, {
      data: String((enc.period || {}).start || base.data).slice(0, 10), fim: String((enc.period || {}).end || '').slice(0, 10),
      cnes: id(enc.serviceProvider) || base.cnes,
      profissional: id(((enc.participant || [])[0] || {}).individual).split('-')[0],   // lotação "CNS-CNES" (10.12.2026)
      cids: por('Condition').map(c => cod(c.code)).filter(Boolean),
      procedimentos: por('Procedure').map(p => cod(p.code)).filter(Boolean) })];
  }
  // nomes: { 'sistema|codigo': descrição, 'cnes:N': unidade, 'cns:N': profissional }
  function textoMeuSus(itens, nomes = {}, agora = new Date()) {
    const nome = c => c ? `${c.codigo}${nomes[c.sistema + '|' + c.codigo] ? ' ' + nomes[c.sistema + '|' + c.codigo] : ''}` : '';
    const br = d => d ? d.split('-').reverse().join('/') : 's/ data';
    const un = n => n ? (nomes['cnes:' + n] ? `${nomes['cnes:' + n]} (CNES ${n})` : `CNES ${n}`) : '';
    const linhas = [`MEU SUS DIGITAL - registros da RNDS`, `Consultado em ${agora.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`];
    for (const tipo of ['Atendimento', 'Vacina', 'Medicamento']) {
      const lista = itens.filter(i => i.tipo === tipo).sort((a, b) => (b.data || '').localeCompare(a.data || ''));
      linhas.push('', `== ${tipo.toUpperCase()}S (${lista.length}) ==`);
      for (const i of lista) {
        const p = [br(i.data) + (i.fim && i.fim !== i.data ? ` a ${br(i.fim)}` : '')];
        if (tipo === 'Atendimento') {
          if (i.cids.length) p.push('CID ' + i.cids.map(nome).join('; '));
          if (i.procedimentos.length) p.push('Procedimento ' + i.procedimentos.map(nome).join('; '));
          if (i.profissional) p.push('Profissional ' + (nomes['cns:' + i.profissional] || `CNS ${i.profissional}`));
        } else if (tipo === 'Vacina') {
          p.push(nome(i.vacina)); if (i.dose) p.push('dose ' + i.dose); if (i.lote) p.push('lote ' + i.lote);
        } else { p.push(nome(i.medicamento)); if (i.posologia) p.push(i.posologia); }
        if (un(i.cnes)) p.push(un(i.cnes));
        linhas.push('- ' + p.filter(Boolean).join(' | '));
      }
    }
    return linhas.join('\n') + '\n';
  }

  const API = { nomeSeguro, slug, pastaCliente, jwt, comoPdf, mensagemDoPortal, ehExameDeImagem, textoSeguroDesemprego, cadastroDoCnis, textoCadunico, textoTransparencia, b64, janela12Meses, nupsDaLista, clienteDoRecurso, filaDePedidos, insistir, nomeDoPedido, pediuCaptcha, textoCreditosRecentes, SESSAO_CAIU, FONTE_PORTAL, textoSemCadastro, textoPdf, nomeInss, MEUSUS_TIPOS, meuSusItens, textoMeuSus };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.DOSSIE_REGRAS = API;
})(typeof window !== 'undefined' ? window : globalThis);
