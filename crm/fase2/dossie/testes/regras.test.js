// DOSSIÊ · nomes de pasta/arquivo, o PDF nos três formatos do INSS, a janela do extrato e o filtro de recursos
const test = require('node:test');
const assert = require('node:assert');
const R = require('../regras.js');

const PDF = Uint8Array.from('%PDF-1.5 corpo', c => c.charCodeAt(0));

test('comoPdf: bytes crus, base64 em JSON, base64 solto; JSON de erro vira null', () => {
  assert.deepEqual(R.comoPdf(PDF), PDF);
  const b64 = Buffer.from(PDF).toString('base64');
  const enc = s => new TextEncoder().encode(s);
  assert.deepEqual([...R.comoPdf(enc(JSON.stringify(b64)))], [...PDF]);   // consolidadorservices/pap
  assert.deepEqual([...R.comoPdf(enc(b64))], [...PDF]);
  assert.equal(R.comoPdf(enc('{"erro":"DEVE_RESOLVER_DESAFIO_CAPTCHA"}')), null);
  assert.equal(R.comoPdf(enc(JSON.stringify(Buffer.from('<html>').toString('base64')))), null);
  assert.equal(R.comoPdf(new Uint8Array()), null);
});

test('b64 ida e volta, inclusive acima do bloco de 32 KB', () => {
  const grande = new Uint8Array(100000).map((_, i) => i % 256);
  assert.deepEqual(Buffer.from(R.b64(grande), 'base64'), Buffer.from(grande));
});

test('nomes: pasta legível no Windows, caminho ASCII no Storage', () => {
  assert.equal(R.pastaCliente('João da Silva', '12345678901'), 'Dossie/João da Silva 12345678901');
  assert.equal(R.nomeSeguro('Carta: NB 123/456?'), 'Carta NB 123 456');
  assert.equal(R.slug('Cartas de concessão'), 'Cartas-de-concessao');
  assert.equal(R.slug('2025-07-02 123 Aposentadoria por Idade.pdf'), '2025-07-02-123-Aposentadoria-por-Idade.pdf');
});

test('jwt: lê sub e nome com acento; lixo vira null', () => {
  const p = Buffer.from(JSON.stringify({ sub: '12345678901', name: 'JOSÉ' })).toString('base64url');
  assert.deepEqual(R.jwt(`x.${p}.y`), { sub: '12345678901', name: 'JOSÉ' });
  assert.equal(R.jwt('não é jwt'), null);
});

test('extrato de pagamento: 12 competências terminando no mês corrente', () => {
  assert.deepEqual(R.janela12Meses(new Date(2026, 9, 7)), ['01-11-2025', '31-10-2026']);
  assert.deepEqual(R.janela12Meses(new Date(2026, 1, 10)), ['01-03-2025', '28-02-2026']);
});

test('recursos: NUP pelo formato; com o CPF na lista, só os do cliente', () => {
  const lista = [{ proc: '44233.123456/2024-11', cpf: '111.111.111-11' },
                 { proc: '44233.654321/2024-22', cpf: '222.222.222-22' }];
  assert.deepEqual(R.nupsDaLista(lista, '22222222222'), { nups: ['44233654321202422'], filtrouPorCpf: true });
  assert.equal(R.nupsDaLista(lista, '99999999999').nups.length, 2);
  assert.equal(R.nupsDaLista(lista, '99999999999').filtrouPorCpf, false);
});

test('mensagemDoPortal: a frase do INSS no lugar do PDF; nada quando não há', () => {
  const enc = s => new TextEncoder().encode(s);
  assert.equal(R.mensagemDoPortal(enc('{"mensagem":"Carta de concessão não encontrada"}')), 'Carta de concessão não encontrada');
  assert.equal(R.mensagemDoPortal(enc('{"result":"Benefício não possui laudo"}')), 'Benefício não possui laudo');
  assert.equal(R.mensagemDoPortal(enc('"JVBERi0="')), '');
  assert.equal(R.mensagemDoPortal(enc('%PDF-1.5')), '');
  assert.equal(R.mensagemDoPortal(enc('{"codigo":1}')), '');
});

test('comoPdf: base64 dentro de objeto e com prefixo data: (Emprega Brasil)', () => {
  const b64 = Buffer.from(PDF).toString('base64');
  const enc = s => new TextEncoder().encode(s);
  assert.deepEqual([...R.comoPdf(enc(JSON.stringify({ nome: 'ctps.pdf', arquivo: b64 })))], [...PDF]);
  assert.deepEqual([...R.comoPdf(enc(JSON.stringify('data:application/pdf;base64,' + b64)))], [...PDF]);
  assert.equal(R.comoPdf(enc('{"mensagem":"Não há registros"}')), null);
});

test('HC: exame de imagem/método entra, exame de sangue fica de fora', () => {
  for (const n of ['RADIOGRAFIA SIMPLES - TORAX', 'ULTRA-SONOGRAFIA - JOELHO DIREITO', 'TOMOGRAFIA COMPUTADORIZADA DE CRANIO',
                   'RESSONÂNCIA MAGNÉTICA COLUNA LOMBAR', 'ELETRONEUROMIOGRAFIA', 'DENSITOMETRIA ÓSSEA', 'ECOCARDIOGRAMA'])
    assert.ok(R.ehExameDeImagem(n), n);
  for (const n of ['GLICOSIMETRIA', 'HEMOGRAMA COMPLETO', 'CREATININA', 'TIPAGEM ABO/RH', 'SOROLOGIA PARA HEPATITES',
                   'TP (TEMPO DE PROTROMBINA)', 'COOMBS DIRETO (POLIESPECIFICO)'])
    assert.ok(!R.ehExameDeImagem(n), n);
});

// o CLAUDE.md é como o CRM (e as outras sessões) ficam sabendo o que esta
// extensão entrega: subir a versão sem atualizar a seção quebra aqui
test('CLAUDE.md descreve esta versão da extensão', () => {
  const fs = require('node:fs'), path = require('node:path');
  const versao = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8')).version;
  const md = fs.readFileSync(path.join(__dirname, '..', '..', '..', '..', 'CLAUDE.md'), 'utf8');
  assert.ok(md.includes(`dossie-versao: ${versao}`), `CLAUDE.md ainda fala da versão antiga — atualize a seção "Dossiê do cliente" para ${versao}`);
  assert.ok(md.includes(`(versão **${versao}**)`), 'o número visível da versão no CLAUDE.md não bate com o manifest');
});

test('seguro-desemprego: JSON do MTE vira texto legível com parcelas e datas', () => {
  // o cabeçalho é o que a lista do MTE devolve (medido em 11.10.2026); o detalhe traz as parcelas
  const t = R.textoSeguroDesemprego([{ numeroRequerimento: 123, modalidade: { codigo: 0, descricao: 'Trabalhador Formal' },
    dataRequerimento: '2024-03-10', tipoInscricao: { codigo: 1, descricao: 'CNPJ' }, inscricao: 12345678000199,
    razaoSocial: 'EMPRESA X', dataAdmissao: '2020-01-02', dataDispensa: '2024-02-28',
    detalhe: { situacao: { descricao: 'DEFERIDO' },
      vinculos: [{ nomeEmpresa: 'EMPRESA X', dataAdmissao: '2020-01-02', dataDemissao: '2024-02-28' }],
      parcelas: [{ numero: 1, dataProgramada: '2024-04-10', dataPagamento: '2024-04-12', valorPagamento: '1412.00', situacaoParcela: 'Paga', tipoParcela: 'NORMAL' },
                 { numero: 2, dataProgramada: '2024-05-10', dataPagamento: '2024-05-12', valorPagamento: '1412.00', situacaoParcela: 'Paga', tipoParcela: 'NORMAL' }] } }]);
  assert.match(t, /Requerimento 123 · modalidade Trabalhador Formal · situação DEFERIDO/);
  assert.match(t, /Data do requerimento: 10\/03\/2024/);
  assert.match(t, /Empregador: EMPRESA X \(CNPJ 12345678000199\) · admissão 02\/01\/2020 · dispensa 28\/02\/2024/);
  assert.match(t, /Vínculo: EMPRESA X · admissão 02\/01\/2020 · demissão 28\/02\/2024/);
  assert.match(t, /Parcela 1: programada 10\/04\/2024 · paga em 12\/04\/2024 · R\$ 1412.00 · Paga/);
  assert.match(t, /Última parcela paga em 12\/05\/2024/);
  assert.match(t, /dados brutos/);
});

test('cadastro do CNIS: campos com o nome das colunas do CRM', () => {
  const { cadastro: c, texto } = R.cadastroDoCnis({ filiadoTO: { nit: 12345678901, nitFormatado: '123.45678.90-1', nome: 'MARIA APARECIDA DA SILVA',
    nomeMae: 'ANA DA SILVA', sexo: 'FEMININO', dataNascimento: '1960-01-01', dataUltimaAtualizacao: '2020-12-29', cpf: 1234567890,
    listaIdentidadeTO: [{ numero: '123456789', uf: 'SP', orgaoEmissorIdentidade: 'SSP' }],
    listaCtpsTO: [{ numero: '23652', serie: '334', uf: 'SP' }], numeroTitulo: '000000000000',
    enderecoPrincipalTO: { logradouro: 'Rua das Flores 10', bairro: 'Centro', cep: 14000000, municipio: 'Monte Alto', siglaUf: 'SP' },
    municipioOrigem: 'Monte Alto', ufOrigem: 'SP', nacionalidade: 'Brasileira', grauInstrucao: 'Ensino fundamental' } });
  assert.equal(c.cpf, '01234567890');                       // o CNIS devolve número: volta o zero à esquerda
  assert.equal(c.dn, '1960-01-01'); assert.equal(c.sexo, 'F'); assert.equal(c.pis_nit, '123.45678.90-1');
  assert.equal(c.rg, '123456789'); assert.equal(c.rg_orgao, 'SSP/SP');
  assert.deepEqual(c.ctps, ['23652 334 SP']); assert.equal(c.cep, '14000000'); assert.equal(c.cidade, 'Monte Alto');
  assert.match(texto, /Nascimento: 01\/01\/1960/); assert.match(texto, /RG: 123456789 SSP\/SP/);
});

test('CadÚnico: família com renda per capita e integrantes, legível e no resumo', () => {
  const { familia, texto } = R.textoCadunico(
    { numeroFamiliar: 1234567890, nome: 'MARIA APARECIDA DA SILVA', tipoPerfil: { codigo: 1, nome: 'Responsável Familiar' },
      municipio: 'Monte Alto', uf: 'SP', dataCadastroFamilia: '2019-03-01', dataAtualizacaoFamilia: '2025-06-15',
      tipoEstadoCadastralFamilia: { codigo: 3, nome: 'Cadastrado' }, tipoCondicaoCadastroFamiliar: { codigo: 1, nome: 'Atualizado' },
      rendaFamiliarTotal: 1412, rendaFamiliarPorPessoa: 706, faixaRendaFamiliarTotal: 'Até 1 SM', faixaRendaFamiliarPorPessoa: 'Até 1/2 SM',
      quantidadeIntegrantes: 2, qtPessoasCalculoRenda: 2, familiaEmSituacaoDeRua: { codigo: 0, nome: 'Não' }, quantidadePendencias: 0 },
    { integranteFamiliaDTOs: [
      { identificador: 0, isResponsavelFamiliar: true, tipoRelacaoParentescoRF: { nome: 'Pessoa Responsável pela Unidade Familiar' },
        pessoaDadosCadastroDTO: { nomePessoa: 'MARIA APARECIDA DA SILVA', dataNascimentoPessoa: '1960-01-01', numeroCpfPessoa: 1234567890, numeroNisPisPasepPessoa: 12345678901, tipoEstadoCadastralMembro: { nome: 'Cadastrado' } } },
      { isResponsavelFamiliar: false, tipoRelacaoParentescoRF: { nome: 'Cônjuge ou companheiro(a)' },
        pessoaDadosCadastroDTO: { nomePessoa: 'JOSÉ DA SILVA', dataNascimentoPessoa: '1950-01-02', numeroCpfPessoa: 98765432100 } } ] }, [],
    { extrato: [{ tipoExtrato: { nome: 'BPC' }, nomeEspecie: 'BPC para Idoso', nomeBeneficiario: 'MARIA APARECIDA DA SILVA', numeroCompetencia: 202609, valorBeneficio: 1621 },
                { tipoExtrato: { nome: 'BPC' }, nomeEspecie: 'BPC para Idoso', nomeBeneficiario: 'MARIA APARECIDA DA SILVA', numeroCompetencia: 202504, valorBeneficio: 1518 }],
      tipos: { tarifaSocialEnergiaEletrica: { numeroCompetencia: 202609, valorDesconto: 42.94 } }, consignacoes: [],
      pendencias: { pendenciasOcorrenciasFamilia: [], pendenciasOcorrenciasPessoas: [] }, info: { familiaDespesaDTO: { valorDespesasEnergia: 120, valorDespesasAluguel: 0 } },
      rendas: { '0': { renda: { possuiAlgumaRemuneracao: true, competenciaReferencia: '2026-08',
        rendasBeneficios: { total: 1621, beneficios: [{ nb: 1234567890, especie: { descricao: 'AMPARO SOCIAL AO IDOSO' }, valor: 1621, dataInicioPagamento: '2025-02-28' }] } },
        trabalho: { remuneracaoTrabalhoMesAnteriorEntrevista: 0, valorAposentadoriaPensaoBpcLoas: 1621 } } } });
  assert.equal(familia.numero_familiar, '1234567890'); assert.equal(familia.renda_por_pessoa, 706); assert.equal(familia.integrantes, 2);
  assert.equal(familia.membros[0].cpf, '01234567890');       // CPF numérico volta com o zero
  assert.match(texto, /Renda por pessoa: R\$ 706,00 \(Até 1\/2 SM\) · 2 integrante\(s\), 2 no cálculo da renda/);
  assert.match(texto, /★ MARIA APARECIDA DA SILVA · Pessoa Responsável pela Unidade Familiar · nasc. 01\/01\/1960/);
  assert.equal(familia.beneficios_pagos[0].primeira_competencia, '202504'); assert.equal(familia.beneficios_pagos[0].meses, 2);
  assert.match(texto, /BPC · BPC para Idoso · MARIA APARECIDA DA SILVA · 04\/2025 a 09\/2026 \(2 mês\/meses\) · último R\$ 1.621,00/);
  assert.match(texto, /Tarifa Social de Energia Elétrica: desconto R\$ 42,94/);
  assert.match(texto, /Benefício INSS NB 1234567890 · AMPARO SOCIAL AO IDOSO · R\$ 1.621,00 · início 28\/02\/2025/);
  assert.match(texto, /DESPESAS DECLARADAS: energia R\$ 120,00/);
});

test('Portal da Transparência: pagamentos por integrante, agrupados por programa', () => {
  const { pessoas, texto } = R.textoTransparencia([{ nome: 'MARIA APARECIDA DA SILVA', cpf: '01234567890', nis: '12345678901' }, { nome: 'JOSÉ DA SILVA', cpf: '98765432100' }],
    { '01234567890': { programas: { bpc: [
        { dataMesCompetencia: '202609', valor: 1621, concedidoJudicialmente: 'Sim', beneficiario: { nomeRepresentanteLegal: 'ANA' }, municipio: { nomeIBGE: 'MONTE ALTO', uf: { sigla: 'SP' } } },
        { dataMesCompetencia: '202504', valor: 1518, concedidoJudicialmente: 'Sim', municipio: { nomeIBGE: 'MONTE ALTO', uf: { sigla: 'SP' } } }],
      novo_bolsa_familia: [{ dataMesReferencia: '202401', valorSaque: 600 }],
      auxilio_emergencial: [{ mesDisponibilizacao: '05/2020', valor: 600 }, { mesDisponibilizacao: '12/2020', valor: 300 }] } },
      '98765432100': { programas: {} } });
  assert.equal(pessoas[0].programas.length, 3);
  assert.match(texto, /Auxílio Emergencial: 05\/2020 a 12\/2020 · 2 pagamento\(s\)/);
  const bpc = pessoas[0].programas.find(p => p.programa === 'bpc');
  assert.equal(bpc.meses, 2); assert.equal(bpc.total, 3139); assert.equal(bpc.concedido_judicialmente, true); assert.equal(bpc.representante_legal, 'ANA');
  assert.match(texto, /BPC: 04\/2025 a 09\/2026 · 2 pagamento\(s\) · último R\$ 1.621,00 · total R\$ 3.139,00 · CONCEDIDO JUDICIALMENTE · representante legal: ANA · MONTE ALTO\/SP/);
  assert.match(texto, /JOSÉ DA SILVA[^\n]*\n  nenhum pagamento encontrado/);
});

test('mensagemDoPortal: a mensagem aninhada do CadÚnico', () => {
  const enc = s => new TextEncoder().encode(s);
  assert.equal(R.mensagemDoPortal(enc('{"detalhes":[{"mensagemErro":{"codigo":12,"descricao":"Usuário não é o responsável familiar"}}]}')), 'Usuário não é o responsável familiar');
  assert.equal(R.mensagemDoPortal(enc('{"mensagemErro":{"descricao":"Família sem comprovante"}}')), 'Família sem comprovante');
});

test('clienteDoRecurso: o cliente guardado só vale com o CPF na lista ou na sessão; sem correspondência, recusa', () => {
  const A = '11111111111', B = '22222222222', ADV = '33333333333';
  const lista = [{ nup: '44233123456202411', cpf: A }, { nup: '44233654321202422', cpf: B }];
  const guardado = { cpf: A, nome: 'Cliente Teste' };
  // login do advogado: a lista traz o CPF do cliente guardado
  assert.deepEqual(R.clienteDoRecurso(lista, guardado, { cpf: ADV }).nups, ['44233123456202411']);
  assert.equal(R.clienteDoRecurso(lista, guardado, { cpf: ADV }).cliente, guardado);
  // o guardado é a própria sessão, e a lista não repete o CPF: vale
  assert.equal(R.clienteDoRecurso([{ nup: '44233123456202411' }], guardado, { cpf: A }).cliente, guardado);
  // guardado é o cliente ANTERIOR e a sessão é de outra pessoa: vale a sessão, com o que é dela
  const r = R.clienteDoRecurso([lista[1]], guardado, { cpf: B, nome: 'Outra Pessoa' });
  assert.deepEqual([r.cliente, r.nups], [{ cpf: B, nome: 'Outra Pessoa' }, ['44233654321202422']]);
  // ninguém bate (lista curta, que antes passava): recusa, e não grava na ficha do anterior
  assert.equal(R.clienteDoRecurso([{ nup: '44233123456202411' }], guardado, { cpf: B }).cliente, null);
  assert.equal(R.clienteDoRecurso(lista, null, {}).cliente, null);
});

test('filaDePedidos: a pausa é esperada antes do pedido seguinte; três 401 seguidos param de pedir', async () => {
  const passos = [];
  let soltar;
  const pausa = ms => { passos.push('pausa ' + ms); return new Promise(ok => { soltar = ok; }); };
  const pedir = R.filaDePedidos(pausa);
  const r1 = await pedir(1500, async () => { passos.push('pedido 1'); return { status: 200 }; });
  assert.equal(r1.status, 200);                       // volta sem esperar a pausa: a gravação corre junto
  const p2 = pedir(2500, async () => { passos.push('pedido 2'); return { status: 200 }; });
  await new Promise(ok => setTimeout(ok, 5));
  assert.deepEqual(passos, ['pedido 1', 'pausa 1500']);   // o segundo só sai depois da pausa do primeiro
  soltar(); await p2;
  assert.deepEqual(passos, ['pedido 1', 'pausa 1500', 'pedido 2', 'pausa 2500']);

  const rapida = R.filaDePedidos(async () => {});
  let idas = 0;
  const com = st => rapida(0, async () => { idas++; return { status: st }; });
  await com(401); await com(401); await com(200);     // um 200 no meio zera a conta
  await com(401); await com(401); assert.ok(!rapida.caiu);
  await com(401); assert.equal(rapida.caiu, true);
  const depois = await com(200);
  assert.deepEqual([depois.status, depois.ok, idas], [401, false, 6]);   // nada mais vai ao portal
  // pedido fora da conta (documento do e-Recursos): 401 dele não derruba nem zera
  const doc = R.filaDePedidos(async () => {});
  await doc(0, async () => ({ status: 401 })); await doc(0, async () => ({ status: 401 }));
  for (let i = 0; i < 5; i++) await doc(0, async () => ({ status: i % 2 ? 200 : 401 }), false);
  assert.ok(!doc.caiu);
  await doc(0, async () => ({ status: 401 })); assert.equal(doc.caiu, true);
  // erro de rede não quebra a fila: a pausa vale assim mesmo
  const f = R.filaDePedidos(async () => {});
  await assert.rejects(f(0, async () => { throw new Error('rede'); }));
  assert.equal((await f(0, async () => ({ status: 200 }))).status, 200);
});

test('F639: Sem cadastro.txt só quando o portal nada tem', () => {
  const t = R.textoSemCadastro({ portal: 'cadunico', inexistentes: ['CadÚnico: o CPF não tem família cadastrada'] }, new Date('2026-11-17T16:00:00Z'));
  assert.match(t, /^SEM CADASTRO - CadUnico\nConsultado em 17\/11\/2026/);
  assert.match(t, /não tem família/);
  assert.strictEqual(R.textoSemCadastro({ portal: 'mte', inexistentes: ['x'], baixados: ['a'] }), '');
  assert.strictEqual(R.textoSemCadastro({ portal: 'mte', inexistentes: ['x'], falhas: ['y'] }), '');
  assert.strictEqual(R.textoSemCadastro({ portal: 'mte', inexistentes: ['x'], parcial: true }), '');
});

test('nome dos PDFs do INSS pelo conteúdo (laudo SABI com 2 perícias, laudo PMF, carta, extrato)', () => {
  const sabi = 'SABI | Laudo Médico | NB: | 6400000001 | Dt Exame: | 06/06/2023 | Benefício: | Auxílio - Doença | Cessação do Benefício: | 25/06/2023 | CID: | J159 | Resultado: | Existe incapacidade laborativa.'
    + ' | NB: | 6400000001 | Dt Exame: | 29/06/2023 | Benefício: | Auxílio - Doença | Cessação do | Benefício: | 30/11/2023 | CID: | J159 | Resultado: | Existe incapacidade laborativa.';
  assert.equal(R.nomeInss('laudo', '6400000001', sabi), '2023-06-29 Laudo B31 NB 6400000001 INCAPAZ DCB 2023-11-30 J15.9 (2 pericias)');
  const pmf = 'Protocolo PMF: | 1 | Espécie/NB: | --/7100000001 | CID Principal | F192 | Capacidade Laborativa | Não houve comprovação da incapacidade | MONTE ALTO - | SP, | 26 de Novembro de 2024.';
  assert.equal(R.nomeInss('laudo', '7100000001', pmf), '2024-11-26 Laudo NB 7100000001 CAPAZ F19.2');
  const carta = 'CONCEDIDO AUXILIO-DOENCA(31) | 645 REQUERIDO EM 19/09/2023 COM RENDA | INÍCIO DO PAGAMENTO A PARTIR DE 30/08/2023.';
  assert.equal(R.nomeInss('carta', '6400000002', carta), '2023-08-30 Carta B31 NB 6400000002 DER 2023-09-19 DIB 2023-08-30');
  const ext = 'EspÈcie: | 31 - AUX | SituaÆÂo: | CESSADO EM 28/10/2023 | Data de entrada do | requerimento: | 19/09/2023 | Data de inÌcio do | benefÌcio: | 30/08/2023';
  assert.equal(R.nomeInss('extrato', '6400000002', ext), '2023-08-30 Extrato B31 NB 6400000002 CESSADO DCB 2023-10-28');
  assert.equal(R.nomeInss('laudo', '1', 'texto sem perícia'), null);
});

test('nomeDoPedido: em análise e em exigência levam a marca; a decisão tira a marca e mantém a chave', () => {
  const t = { protocolo: '123', dataCriacao: '2025-08-18T22:50:37Z', nomeServico: 'Aposentadoria por Idade', status: 'PENDENTE' };
  const aberto = R.nomeDoPedido(t), fim = R.nomeDoPedido({ ...t, status: 'CONCLUIDA' });
  assert.equal(aberto.arquivo, '2025-08-18 123 EM ANALISE Aposentadoria por Idade');
  assert.equal(aberto.emAnalise, true); assert.equal(fim.emAnalise, false);
  assert.equal(fim.arquivo, '2025-08-18 123 Aposentadoria por Idade');
  assert.equal(aberto.chave, fim.chave);                    // mesmo caminho no CRM: não duplica
  assert.equal(aberto.antigo, fim.arquivo); assert.equal(fim.antigo, aberto.arquivo);
  assert.equal(R.nomeDoPedido({ ...t, status: 'CUMPRIMENTO_DE_EXIGENCIA' }).emAnalise, true);
  assert.equal(R.nomeDoPedido({ ...t, status: 'CANCELADA' }).emAnalise, false);
});

test('insistir: 5xx e queda de rede tentam de novo, com espera; 404 e o último erro voltam na hora', async () => {
  const roda = async seq => {
    const esperas = [];
    const r = await R.insistir(async () => { const x = seq.shift(); if (x instanceof Error) throw x; return { status: x }; },
      async ms => { esperas.push(ms); }).catch(e => ({ erro: e.message }));
    return [r, esperas];
  };
  assert.deepEqual(await roda([504, new Error('Failed to fetch'), 200]), [{ status: 200 }, [5000, 15000]]);
  assert.deepEqual(await roda([404]), [{ status: 404 }, []]);
  assert.deepEqual(await roda([503, 503, 503]), [{ status: 503 }, [5000, 15000]]);
  assert.deepEqual(await roda([new Error('a'), new Error('b'), new Error('c')]), [{ erro: 'c' }, [5000, 15000]]);
});

test('extrato de pagamento recente: o texto sai no formato que o CRM lê, e o captcha não vira "não existe"', () => {
  const fs = require('fs'), path = require('path');
  const src = fs.readFileSync(path.join(__dirname, '../../src/js/19-ficha.js'), 'utf8');
  const ler = new Function(`const soDig = s => String(s || '').replace(/\\D/g, '');
    ${src.match(/^const linhasDoTexto = .*$/m)[0]}
    ${src.match(/^function lerExtratoPagTexto[\s\S]*?^}/m)[0]}
    return lerExtratoPagTexto;`)();
  const c = (comp, pago) => ({ nb: 1234567890, dtCompetenciaCredito: comp, dtInicioPeriodo: '01/11/2026', valorLiquido: 3932.4, mr: 1234981.64,
    dib: '14/01/2019', dip: '15/01/2019', inCreditoPago: pago, dtInicioValidade: '02/12/2026', dtPgtoCredito: pago ? '03/12/2026' : undefined,
    meioPagamentoTO: { nome: 'CCF - CONTA-CORRENTE' }, especieBeneficioTO: { codigo: 42, nome: 'APOSENTADORIA' },
    rubricasCreditoTO: [{ codigoRubrica: 216, valorRubrica: 1049.15, rubricaTO: { nome: 'CONSIGNACAO' } }] });
  const x = R.textoCreditosRecentes({ creditosTO: [c(202612, false), c(202611, true)] });
  assert.equal(x.arquivo, 'Extrato de pagamento recente 2026-11 a 2026-12');
  assert.match(x.texto, /rubrica 216 CONSIGNACAO: R\$ 1\.049,15/);
  assert.deepEqual(ler(x.texto), [{ nb: '1234567890', especie: '42 - APOSENTADORIA', dib: '14/01/2019', dcb: '', dip: '15/01/2019', mr: '1.234.981,64',
    creditos: [{ comp: '11/2026', valor: '3.932,40', pago: true, previsao: '02/12/2026', pagoEm: '03/12/2026' },
      { comp: '12/2026', valor: '3.932,40', pago: false, previsao: '02/12/2026', pagoEm: '' }] }]);
  assert.equal(R.textoCreditosRecentes({}), null);
  assert.equal(R.pediuCaptcha('Confirme que você não é um robô.'), true);
  assert.equal(R.pediuCaptcha('O cidadão não possui deficiência'), false);
});

test('comoPdf: no JSON do CadÚnico vale o base64PDF, mesmo com o QR code maior', () => {
  const b = s => Buffer.from(s).toString('base64');
  const u8 = R.comoPdf(new TextEncoder().encode(JSON.stringify({ base64PDF: b('%PDF-1.4 x'), base64QRCode: b('PNG'.repeat(50)), integrantes: [] })));
  assert.equal(Buffer.from(u8).toString(), '%PDF-1.4 x');
});

test('CadÚnico novo: benefício do INSS da renda povoada, Bolsa Família sem valor, deficiência, endereço e mensagens', () => {
  const { familia, texto } = R.textoCadunico({ numeroFamiliar: 1 },
    { integranteFamiliaDTOs: [{ identificador: 7, pessoaDadosCadastroDTO: { nomePessoa: 'MARIA' } }] }, [],
    { extrato: [202601, 202602].map(c => ({ tipoExtrato: { codigo: 1, nome: 'PAB' }, siglaTipoBeneficio: 'CR', numeroCompetencia: c })),
      consignacoes: [{ descricaoSituacao: 'Encerrado', inicioDesconto: '202211', fimDesconto: '202410', totalParcelas: 24, valorParcela: 160 }],
      endereco: { nomeTipologradouro: 'RUA', nomeTituloLogradouro: '', nomeLogradouro: 'DAS FLORES', numeroLogradouro: '10', localidade: 'CENTRO', municipio: 'MONTE ALTO', uf: 'SP', cepLogradouro: '15910000' },
      domicilio: { quantidadeComodos: 4, possuiAguaCanalizada: { codigo: 1, nome: 'Sim' } },
      mensagens: [{ tituloMensagem: 'AVERIGUAÇÃO CADASTRAL', dataMensagem: '2024-02-02T10:00:00' }],
      pessoas: { 7: { pessoaDeficienciaDTO: { pessoaTemDeficiencia: { codigo: 1, nome: 'Sim' }, deficiencias: 'Física', cuidadosPermanentesTerceiros: '' }, pessoaEscolaridadeDTO: { cursoMaisElevadoQueFrequentou: { nome: 'Fundamental' } } } },
      rendas: { 7: { renda: { possuiAlgumaRemuneracao: true, rendasBeneficios: { total: 0, beneficios: null }, remuneracaoUltimoMes: { total: 1412 }, rendasOutrasFontes: { total: 0, beneficios: null },
        beneficios: [{ nb: 123, especie: { codigo: 31, descricao: 'AUXILIO' }, dataInicioPagamento: '2024-04-04', valorTotalRemuneracoesPovoadas: 5318.53 }] } } } });
  assert.match(texto, /Bolsa Família \(PAB\) · 01\/2026 a 02\/2026 \(2 mês\/meses\) · valor não informado pelo portal/);
  assert.match(texto, /Benefício INSS NB 123 · AUXILIO · R\$ 5\.318,53 no período de 12 meses · início 04\/04\/2024/);
  assert.match(texto, /Remuneração do último mês: R\$ 1\.412,00/);
  assert.match(texto, /MARIA · deficiência: SIM \(Física\) · escolaridade: Fundamental/);
  assert.match(texto, /Encerrado · 11\/2022 a 10\/2024 · 24 parcelas de R\$ 160,00/);
  assert.match(texto, /ENDEREÇO NO CADASTRO: RUA DAS FLORES 10, CENTRO, MONTE ALTO\/SP, CEP 15910000/);
  assert.match(texto, /02\/02\/2024 · AVERIGUAÇÃO CADASTRAL/);
  assert.equal(familia.renda_cnis[0].outras_fontes, false); assert.equal(familia.membros[0].deficiencia, true);
});
