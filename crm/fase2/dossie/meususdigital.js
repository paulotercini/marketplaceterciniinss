// DOSSIÊ · MEU SUS DIGITAL (meususdigital.saude.gov.br) — atendimentos, vacinas e
// medicamentos que a RNDS guarda do cidadão. O portal não tem PDF: grava um .txt.
//
// Mapeado em 10.12.2026 na sessão logada (a própria página faz estas chamadas):
//   localStorage _scp_user_data_conecte (cns) · _scp_token_<cns> (Authorization: Bearer)
//   GET ehr-search-gateway…/List?subject=Patient/<cns>&code=…BRClassificacaoLista|<tipo>  (o "|" vai codificado)
//   GET <referência do item>/$document → Bundle (Composition, Encounter, Condition, Procedure, Immunization, MedicationRequest…)
//   GET …/Organization/<CNES> · …/Practitioner/<CNS> · …/CodeSystem/$lookup?system=&code= → nomes
(() => {
  if (window !== window.top) return;
  const R = window.DOSSIE_REGRAS, D = window.DOSSIE;
  const BUSCA = 'https://ehr-search-gateway.saude.gov.br/api/fhir/r4/';
  const LISTA = 'http://www.saude.gov.br/fhir/r4/CodeSystem/BRClassificacaoLista|';

  window.dossieRodar = async () => {
    let user = {};
    try { user = JSON.parse(localStorage.getItem('_scp_user_data_conecte') || '{}'); } catch (e) {}
    const cns = String(user.cns || user.cnsCartao || '').replace(/\D/g, '');
    const token = () => localStorage.getItem('_scp_token_' + cns) || '';
    if (!cns || !token()) { D.faixa('não achei a sessão do Meu SUS Digital — entre com o gov.br e clique de novo', '#B3261E'); return { erro: 'sem sessão' }; }
    const st = await chrome.storage.local.get(['cliente']);
    const cpf = String(user.cpf || '').replace(/\D/g, '') || ((st.cliente && st.cliente.cpf) || '');
    if (cpf.length !== 11) { D.faixa('não achei o CPF do cidadão no Meu SUS Digital', '#B3261E'); return { erro: 'sem cpf' }; }
    const cliente = st.cliente && st.cliente.cpf === cpf ? st.cliente : { cpf, nome: user.nome || '' };

    const fila = R.filaDePedidos(D.pausa);
    const json = url => fila(600, async () => {
      const t = token();
      const r = await fetch(url, { headers: { Accept: 'application/json', Authorization: (/^Bearer /.test(t) ? '' : 'Bearer ') + t } });
      if (r.status === 401 || r.status === 403) throw new Error('a sessão do Meu SUS Digital venceu — entre de novo e clique em seguida');
      return r.ok ? r.json().catch(() => null) : null;
    });

    const itens = [], falhas = [], ok = [];
    for (const tipo of Object.keys(R.MEUSUS_TIPOS)) {
      const rotulo = R.MEUSUS_TIPOS[tipo];
      D.faixa(`Meu SUS: lista de ${rotulo.toLowerCase()}s…`);
      try {
        let url = `${BUSCA}List?subject=${encodeURIComponent('Patient/' + cns)}&code=${encodeURIComponent(LISTA + tipo)}`;
        const refs = [];
        for (let pag = 0; url && pag < 20; pag++) {                 // segue a paginação do Bundle, se houver
          const b = await json(url);
          if (!b) { if (!pag) falhas.push(`${rotulo}s: o portal não respondeu a lista`); break; }
          for (const e of b.entry || []) for (const it of (e.resource && e.resource.entry) || []) if (it.item && it.item.reference) refs.push(it.item.reference);
          url = ((b.link || []).find(l => l.relation === 'next') || {}).url || '';
        }
        let n = 0;
        for (const ref of [...new Set(refs)]) {
          D.faixa(`Meu SUS: ${rotulo.toLowerCase()} ${++n} de ${refs.length}…`);
          const doc = await json(ref.replace(/\/\$document$/, '') + '/$document');
          if (doc) itens.push(...R.meuSusItens(tipo, doc)); else falhas.push(`${rotulo}: documento ${n} não abriu`);
        }
      } catch (e) { falhas.push(`${rotulo}s: ${e.message || e}`); if (/venceu/.test(e.message)) break; }
    }

    // nomes das unidades, profissionais e códigos (CID, SIGTAP, vacina, CATMAT)
    D.faixa('Meu SUS: nomes de unidades, profissionais e códigos…');
    const nomes = {};
    const codigos = new Map();
    for (const i of itens) for (const c of [...(i.cids || []), ...(i.procedimentos || []), i.vacina, i.medicamento]) if (c && c.sistema && c.codigo) codigos.set(c.sistema + '|' + c.codigo, c);
    for (const [k, c] of codigos) {
      const r = await json(`${BUSCA}CodeSystem/$lookup?system=${encodeURIComponent(c.sistema)}&code=${encodeURIComponent(c.codigo)}`).catch(() => null);
      const d = r && (r.parameter || []).find(p => p.name === 'display');
      if (d && d.valueString) nomes[k] = d.valueString;
    }
    for (const n of new Set(itens.map(i => i.cnes).filter(Boolean))) {
      const o = await json(`${BUSCA}Organization/${encodeURIComponent(n)}`).catch(() => null);
      if (o && o.name) nomes['cnes:' + n] = o.name;
    }
    for (const n of new Set(itens.map(i => i.profissional).filter(Boolean))) {
      const p = await json(`${BUSCA}Practitioner/${encodeURIComponent(n)}`).catch(() => null);
      const nm = p && (p.name || [])[0];
      if (nm) nomes['cns:' + n] = nm.text || [].concat(nm.given || [], nm.family || []).join(' ');
    }

    const inexistentes = [];
    if (itens.length) {
      try {
        await D.salvar(cliente, 'Meu SUS', 'Meu SUS atendimentos vacinas e medicamentos', new TextEncoder().encode(R.textoMeuSus(itens, nomes)), 'text/plain');
        const conta = t => itens.filter(i => i.tipo === t).length;
        ok.push(`${conta('Atendimento')} atendimento(s), ${conta('Vacina')} vacina(s), ${conta('Medicamento')} medicamento(s)`);
      } catch (e) { falhas.push(`gravação: ${e.message || e}`); }
    } else if (!falhas.length) inexistentes.push('Meu SUS Digital: nenhum atendimento, vacina ou medicamento registrado na RNDS');

    const avisoCrm = await D.resumo(cliente, 'meusus', { baixados: ok, inexistentes, falhas });
    D.faixa(`Meu SUS Digital: ${ok[0] || '0 registro'}`
      + (inexistentes.length ? `\n• ${inexistentes.join('\n• ')}` : '')
      + (falhas.length ? `\n${falhas.length} falharam:\n• ${falhas.join('\n• ')}` : '') + avisoCrm,
      falhas.length ? '#9A6700' : '#1E6F50');
    return { ok: ok.length, falhas };
  };
})();
