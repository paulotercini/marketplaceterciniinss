const test = require('node:test');
const assert = require('node:assert');
const R = require('../regras.js');

const S = 'http://www.saude.gov.br/fhir/r4/CodeSystem/';
test('Meu SUS: atendimento, vacina e medicamento viram o .txt', () => {
  const rac = { entry: [
    { resource: { resourceType: 'Composition', date: '2026-03-02T10:00:00Z', author: [{ identifier: { value: '0000001' } }] } },
    { resource: { resourceType: 'Encounter', period: { start: '2026-03-01T08:00:00-03:00', end: '2026-03-03T09:00:00-03:00' },
      serviceProvider: { identifier: { value: '0000001' } }, participant: [{ individual: { identifier: { value: '700000000000001-0000001' } } }] } },
    { resource: { resourceType: 'Condition', code: { coding: [{ system: S + 'BRCID10', code: 'Z760' }] } } },
    { resource: { resourceType: 'Procedure', code: { coding: [{ system: S + 'BRTabelaSUS', code: '0301010064' }] } } },
  ] };
  const vac = { entry: [{ resource: { resourceType: 'Composition', date: '2025-01-01' } },
    { resource: { resourceType: 'Immunization', occurrenceDateTime: '2025-05-10T00:00:00Z', vaccineCode: { coding: [{ system: S + 'BRImunobiologico', code: '86' }] },
      lotNumber: 'L1', protocolApplied: [{ doseNumberString: '1' }], performer: [{ actor: { identifier: { value: '0000002' } } }] } }] };
  const med = { entry: [{ resource: { resourceType: 'Composition', date: '2026-01-01' } },
    { resource: { resourceType: 'Medication', id: 'm1', code: { coding: [{ system: S + 'BRObmCATMAT', code: 'BR0001' }] } } },
    { resource: { resourceType: 'MedicationRequest', authoredOn: '2026-02-01', medicationReference: { reference: 'Medication/m1' },
      dosageInstruction: [{ text: '1 comprimido ao dia' }], requester: { identifier: { value: '0000003' } } } }] };
  const itens = [...R.meuSusItens('clinicalCareRecord', rac), ...R.meuSusItens('immunizations', vac), ...R.meuSusItens('prescriptions', med)];
  assert.strictEqual(itens.length, 3);
  const t = R.textoMeuSus(itens, { [S + 'BRCID10|Z760']: 'Problemas de saude', 'cnes:0000001': 'Hospital Teste', 'cns:700000000000001': 'Profissional Teste' });
  assert.match(t, /01\/03\/2026 a 03\/03\/2026 \| CID Z760 Problemas de saude \| Procedimento 0301010064 \| Profissional Profissional Teste \| Hospital Teste \(CNES 0000001\)/);
  assert.match(t, /10\/05\/2025 \| 86 \| dose 1 \| lote L1 \| CNES 0000002/);
  assert.match(t, /01\/02\/2026 \| BR0001 \| 1 comprimido ao dia \| CNES 0000003/);
  assert.strictEqual(R.FONTE_PORTAL.meusus, 'Meu SUS');
});
