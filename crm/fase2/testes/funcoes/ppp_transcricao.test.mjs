// F1580 · leitura do PPP digitalizado: transcrição validada, texto para o lerPppTexto e conferência obrigatória
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const m = await import("../../ppp_transcricao/index.ts");

const C = (valor, estado = "lido", pagina = 1) => ({ valor: estado === "lido" ? valor : null, pagina, estado });
const periodo = (o) => Object.fromEntries(m.PERIODO.map((k) => [k, o[k] || C(null, "em branco")]));
export const FICTICIO = {
  cadastro: { empresa: C("Empresa Teste Ltda"), cnpj: C("00.000.000/0001-00"), admissao: C("01/02/2004"), emissao: C("10/10/2026"), representante_legal: C("Representante Teste"), observacoes: C(null, "em branco") },
  periodos: [periodo({ inicio: C("01/02/2004"), fim: C("31/12/2010"), setor: C("Produção"), cargo: C("Operador"), gfip: C(null, "cortado"),
    agente: C("Ruído"), intensidade: C("85,40 dB(A)"), tecnica: C("NHO-01"), epi_eficaz: C("S"), ca: C("12345"),
    responsavel: C("Responsável Teste"), conselho: C("CREA 0000000"), responsavel_periodo: C("01/02/2004 a 31/12/2010") })],
  observacao: "margem direita da página 1 cortada", falta_pagina: "",
};

test("a leitura não chama a API de IA, e as regras citam todos os campos", () => {
  const src = fs.readFileSync(new URL("../../ppp_transcricao/index.ts", import.meta.url), "utf8");
  assert.ok(!/ANTHROPIC_API_KEY|x-api-key|v1\/messages|claude-[a-z]+-\d/.test(src));
  for (const k of [...m.CADASTRO, ...m.PERIODO]) assert.ok(m.REGRAS.includes(k), k);
});

test("validar aceita a transcrição completa e não guarda valor do que não foi lido", () => {
  const d = m.validar({ ...FICTICIO, periodos: [{ ...FICTICIO.periodos[0], gfip: { valor: "04", pagina: 1, estado: "cortado" } }] });
  assert.equal(d.periodos[0].intensidade.valor, "85,40 dB(A)");
  assert.equal(d.periodos[0].gfip.valor, null);
  assert.deepEqual(m.validar({ cadastro: FICTICIO.cadastro, periodos: [], falta_pagina: "" }).periodos, []);
});

test("a leitura diz sempre se falta página, e o texto do PPP leva o aviso até alguém confirmar que está completo", () => {
  assert.throws(() => m.validar({ ...FICTICIO, falta_pagina: undefined }), /falta_pagina/);
  const d = m.validar({ ...FICTICIO, falta_pagina: " página 2\n de 3 " });
  assert.equal(d.falta_pagina, "página 2 de 3");
  assert.match(m.montar(d), /Falta página: página 2 de 3$/m);
  assert.doesNotMatch(m.montar(d, { completo: { ok: true } }), /Falta página/);
  assert.doesNotMatch(m.montar(FICTICIO), /Falta página/);
});

test("as Observações do PPP entram no texto, sem mexer na leitura dos riscos", () => {
  const t = m.montar({ ...FICTICIO, cadastro: { ...FICTICIO.cadastro, observacoes: C("Exposição habitual\ne permanente") } });
  assert.match(t, /^Observações: Exposição habitual e permanente$/m);
  assert.equal(ctx.lerPppTexto(t).riscos.length, 1);
  assert.match(m.REGRAS, /Se o arquivo reúne PPPs diferentes/); assert.match(m.REGRAS, /assinatura manuscrita/);
});

test("F1594 · o arquivo com vários PPPs é separado pelas páginas de cada um, conferidas com o total do PDF", () => {
  assert.deepEqual(m.validarPartes([{ empresa: "Empresa Teste S/A", emissao: "10/10/2026", paginas: [1, 2] }, { empresa: "Outra Teste", paginas: [4, 3] }, { empresa: "Outra Teste", paginas: [5] }], 5),
    [{ nome: "PPP Empresa Teste S.A (emissão 10.10.2026).pdf", paginas: [1, 2] }, { nome: "PPP Outra Teste.pdf", paginas: [4, 3] }, { nome: "PPP Outra Teste 2.pdf", paginas: [5] }]);
  const p = (paginas) => () => m.validarPartes([{ empresa: "A", paginas: [1] }, { empresa: "B", paginas }], 5);
  for (const x of [[], [6], [0], [2, 2], ["2"], undefined]) assert.throws(p(x), /o arquivo tem 5/);
  assert.throws(() => m.validarPartes([{ empresa: "A", paginas: [1] }], 5), /2 a 30/);
  assert.match(m.REGRAS, /devolva apenas anexo_id e partes/);
});

test("validar recusa campo ausente, estado desconhecido e lido sem valor", () => {
  const p = FICTICIO.periodos[0], { cbo: _, ...semCbo } = p;
  assert.throws(() => m.validar({ falta_pagina: "", cadastro: FICTICIO.cadastro, periodos: [semCbo] }), /periodos\.0\.cbo/);
  assert.throws(() => m.validar({ falta_pagina: "", cadastro: FICTICIO.cadastro, periodos: [{ ...p, ca: { valor: "1", pagina: 1, estado: "ok" } }] }), /periodos\.0\.ca/);
  assert.throws(() => m.validar({ falta_pagina: "", cadastro: { ...FICTICIO.cadastro, cnpj: { valor: " ", pagina: 1, estado: "lido" } }, periodos: [] }), /sem valor/);
  assert.throws(() => m.validar({ falta_pagina: "", cadastro: FICTICIO.cadastro }), /periodos/);
  assert.throws(() => m.validar({ cadastro: FICTICIO.cadastro, periodos: FICTICIO.periodos }), /falta_pagina/);
});

// o texto montado passa pelo lerPppTexto do CRM sem perder a casa decimal
const ctx = { console };
vm.createContext(ctx);
const src = fs.readFileSync(new URL("../../src/js/19-ficha.js", import.meta.url), "utf8");
const fn = (nome) => src.slice(src.indexOf(`function ${nome}(`), src.indexOf("\n}\n", src.indexOf(`function ${nome}(`)) + 2);
vm.runInContext(`const linhasDoTexto = t => String(t).split(/\\n/).map(l=>l.trim()).filter(Boolean);\n${fn("lerPppTexto")}\nthis.lerPppTexto = lerPppTexto;`, ctx);

test("montar gera o texto que o lerPppTexto lê, com 85,40 dB e o responsável", () => {
  const t = m.montar(FICTICIO);
  assert.match(t, /transcrito pela IA, a conferir/);
  const p = ctx.lerPppTexto(t);
  assert.equal(p.empresa, "Empresa Teste Ltda");
  assert.equal(p.riscos.length, 1);
  assert.equal(p.riscos[0].db, 85.4);
  assert.equal(p.riscos[0].nen, true);
  assert.equal(p.riscos[0].ini, "01/02/2004");
  assert.equal(p.riscos[0].fim, "31/12/2010");
  assert.equal(p.riscos[0].epi, "S");
  assert.equal(p.resp, "sim");
  assert.match(t, /GFIP: \?/, "o campo cortado não é deduzido");
});

test("a correção da conferência vale no texto e o conferido muda o aviso", () => {
  const t = m.montar(FICTICIO, { "periodos.0.intensidade": { ok: true, ia: "85,40 dB(A)", valor: "86,10 dB(A)" } }, true);
  assert.match(t, /conferido\)/);
  assert.equal(ctx.lerPppTexto(t).riscos[0].db, 86.1);
});

test("concluir exige as datas, a intensidade e a técnica de cada período", () => {
  assert.deepEqual(m.pendentes(FICTICIO, {}), ["periodos.0.datas", "periodos.0.intensidade", "periodos.0.tecnica"]);
  assert.deepEqual(m.pendentes(FICTICIO, { "periodos.0.datas": { ok: true }, "periodos.0.intensidade": { ok: true }, "periodos.0.tecnica": { ok: true } }), []);
});

test("o nome do agente como o PPP o escreve chega ao dossiê: ruído por extenso, ergonômico e ausência de agente", () => {
  const com = (agente, intensidade = "Lavg: 88,7 dB(A)") => { const d = structuredClone(FICTICIO), p = d.periodos[0]; p.agente.valor = agente; p.intensidade.valor = intensidade; return ctx.lerPppTexto(m.montar(d)).riscos; };
  assert.equal(com("Ruído Contínuo ou Intermitente")[0].db, 88.7);
  assert.equal(com("Nível de pressão sonora")[0].db, 88.7);
  assert.equal(com("Ruído", "Não informada")[0].db, null);
  for (const [ag, tipo] of [["Postura inadequada", "E"], ["Risco de queda", "M"], ["Eletricidade", "F"], ["Óleo de corte", "Q"], ["Vírus e bactérias", "B"]]) assert.equal(com(ag, "")[0].tipo, tipo, ag);
  for (const ag of ["Ausência de agente nocivo", "Não há", "Inexistente"]) assert.equal(com(ag, "").length, 0, ag);
});

test("F1591 · o PPP eletrônico: o código do fator é o do documento e a unidade não se repete", () => {
  const d = structuredClone(FICTICIO), p = d.periodos[0]; p.agente.valor = "02.01.001 - Ruído"; p.intensidade.valor = "93.69 decibel (A) (dB(A))";
  const t = m.montar(d), r = ctx.lerPppTexto(t).riscos[0];
  assert.deepEqual([r.codigo, r.fator, r.db], ["02.01.001", "Ruído", 93.69]);
  assert.doesNotMatch(t, /decibel decibel/);
});
