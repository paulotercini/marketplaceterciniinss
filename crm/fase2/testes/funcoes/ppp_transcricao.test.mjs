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

test("F1596 · sem a segunda leitura, concluir exige cada página", () => {
  assert.deepEqual(m.pendentes(FICTICIO, {}), ["pagina.1"]);
  assert.deepEqual(m.pendentes(FICTICIO, { "pagina.1": { ok: true } }), []);
});

test("F1596 · duas leituras iguais, com grafia diferente, não divergem", () => {
  const b = structuredClone(FICTICIO), p = b.periodos[0];
  p.intensidade.valor = "85.40 db (a)"; p.setor.valor = "PRODUCAO"; p.tecnica.valor = "NHO 01"; b.cadastro.cnpj.valor = "00000000000100"; p.gfip = C(null, "ilegível");
  const c = m.comparar(FICTICIO, b);
  assert.deepEqual(c.divergencias, []);
  assert.deepEqual(m.pendentes(c.dados, {}, c.divergencias), []);
});

test("F1596 · diverge a casa decimal, o sinal, o não lido e a negação, com o valor da segunda leitura", () => {
  const dif = (k, x, y) => { const a = structuredClone(FICTICIO), b = structuredClone(FICTICIO); a.periodos[0][k] = x; b.periodos[0][k] = y; return m.comparar(a, b).divergencias; };
  assert.deepEqual(dif("intensidade", C("85,4 dB"), C("854 dB")), [{ k: "periodos.0.intensidade", b: "854 dB" }]);
  assert.equal(dif("intensidade", C("-5 °C"), C("5 °C")).length, 1);
  assert.deepEqual(dif("tecnica", C("NHO-01"), C(null, "ilegível")), [{ k: "periodos.0.tecnica", b: "" }]);
  assert.equal(dif("epi_requisitos", C("proteção coletiva S; troca N"), C("prot. coletiva S; troca S")).length, 1);
  assert.equal(dif("epi_requisitos", C("proteção coletiva S; troca N"), C("coletiva: S; periodicidade da troca: N")).length, 0);
  assert.equal(dif("atividades", C("Opera a prensa hidráulica e abastece a linha de produção"), C("Opera prensa hidráulica e abastece a linha de produção.")).length, 0);
});

test("F1600 · a letra do tipo, o nome repetido, SIM por S e a norma já escrita na técnica não são divergência", () => {
  const dif = (x, y) => { const a = structuredClone(FICTICIO), b = structuredClone(FICTICIO); Object.assign(a.periodos[0], x); Object.assign(b.periodos[0], y); return m.comparar(a, b).divergencias.map((d) => d.k.split(".")[2]); };
  const t = (tecnica, norma) => ({ tecnica: C(tecnica), norma: norma ? C(norma) : C(null, "ausente") });
  assert.deepEqual(dif({ agente: C("F - 02.01.001 - Ruído Ruido"), epi_eficaz: C("SIM") }, { agente: C("02.01.001 - Ruído"), epi_eficaz: C("S") }), []);
  assert.deepEqual(dif({ agente: C("F - 02.01.014 - Trabalhos com calor da NR-15 Trabalhos com calor da NR-15.") }, { agente: C("02.01.014 - Trabalhos com calor da NR-15") }), []);
  assert.deepEqual(dif({ agente: C("02.01.014 - Calor") }, { agente: C("02.01.001 - Calor") }), ["agente"]);
  assert.match(m.montar({ ...FICTICIO, periodos: [{ ...FICTICIO.periodos[0], agente: C("NA - 09.01.001 - Ausência de agente nocivo") }] }), /Sem agente nocivo - Ausência/);
  assert.deepEqual(dif(t("NHO 01 Fundacentro"), t("NHO 01 Fundacentro", "NHO 01 Fundacentro")), []);
  assert.deepEqual(dif(t("NHO-01 NR-15 - Anexo 01", "NR-15 - Anexo 01"), t("NHO-01 NR-15 - Anexo 01", "NHO-01 NR-15 - Anexo 01")), []);
  // a norma que apenas uma leitura viu, a outra norma, a resposta oposta e o agente diverso continuam a decidir
  assert.deepEqual(dif(t("Avaliação quantitativa"), t("Avaliação quantitativa", "NR-15")), ["norma"]);
  assert.deepEqual(dif(t("Dosimetria NHO-01", "NR-15 - Anexo 1"), t("Dosimetria NHO-01", "NR-15 - Anexo 11")), ["norma"]);
  assert.deepEqual(dif({ epi_eficaz: C("S") }, { epi_eficaz: C("NA") }), ["epi_eficaz"]);
  assert.deepEqual(dif({ epi_eficaz: C("S") }, { epi_eficaz: C("Não") }), ["epi_eficaz"]);
  assert.deepEqual(dif({ agente: C("Ruído") }, { agente: C("Ruído de impacto") }), ["agente"]);
  assert.equal(m.semTipo("NA - 09.01.001 - Ausência de agente nocivo"), "09.01.001 - Ausência de agente nocivo"); assert.equal(m.semTipo("Frio"), "Frio");
});

test("F1596 · as linhas se alinham pela data e pelo agente, em qualquer ordem, e a que falta em uma leitura é decidida", () => {
  const l = (inicio, fim, agente, intensidade) => periodo({ inicio: C(inicio), fim: C(fim), agente: C(agente), intensidade: C(intensidade) });
  const A = [l("01/01/2005", "31/12/2005", "Ruído", "88 dB"), l("01/01/2005", "31/12/2005", "Calor", "27 °C"), l("01/01/2006", "31/12/2006", "Ruído", "88 dB")];
  const B = [A[1], l("01/01/2006", "31/12/2006", "Ruído", "83 dB"), A[0], l("01/01/2006", "31/12/2006", "Calor", "28 °C")];
  const c = m.comparar({ ...FICTICIO, periodos: A }, { ...FICTICIO, periodos: B, falta_pagina: "página 2" });
  assert.deepEqual(c.divergencias, [{ k: "periodos.2.intensidade", b: "83 dB" }, { k: "periodos.3.linha", so: 2 }]);
  assert.equal(c.dados.periodos.length, 4); assert.equal(c.dados.falta_pagina, "página 2");
  assert.deepEqual(m.comparar({ ...FICTICIO, periodos: A }, { ...FICTICIO, periodos: A.slice(1) }).divergencias, [{ k: "periodos.0.linha", so: 1 }]);
  // a linha excluída sai, e a correção da seguinte acompanha a nova posição
  const e = m.semExcluidas({ ...FICTICIO, periodos: A }, { "periodos.0.linha": { ok: true, excluir: true }, "periodos.2.intensidade": { ok: true, valor: "83 dB" }, "cadastro.cnpj": { ok: true } }, [{ k: "periodos.0.linha", so: 1 }, { k: "periodos.2.intensidade", b: "83 dB" }]);
  assert.equal(e.dados.periodos.length, 2);
  assert.deepEqual(Object.keys(e.conferencia), ["periodos.1.intensidade", "cadastro.cnpj"]);
  assert.deepEqual(e.divergencias, [{ k: "periodos.1.intensidade", b: "83 dB" }]);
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

test("F1598 · rodadas simultâneas recebem PPPs diferentes, e a reserva vencida volta à fila", async () => {
  const fila = Array.from({ length: 7 }, (_, i) => ({ id: `p${i}` })), dono = new Set();
  const pegar = async (ids) => { await null; return ids.filter((i) => !dono.has(i) && dono.add(i)); };
  const r = await Promise.all([1, 2, 3].map(() => m.reservar(fila, 3, pegar)));
  assert.deepEqual(r.flat().map((a) => a.id).sort(), fila.map((a) => a.id));
  assert.ok(r[0].length === 3 && r[1].length === 3);
  const t = Date.parse("2026-12-30T17:00:00Z"), h = (min) => new Date(t + min * 60e3).toISOString();
  assert.equal(m.livre({ id: "a", ppp_lendo_em: h(-59) }, t), false);
  assert.ok(m.livre({ id: "a", ppp_lendo_em: h(-61) }, t) && m.livre({ id: "a", ppp_lendo_em: null }, t));
});

test("F1598 · cinco cliques seguidos iniciam uma rodada; o pedido já entregue ou antigo não impede outra", () => {
  const t = Date.parse("2026-12-30T17:00:00Z"), h = (s) => new Date(t + s * 1e3).toISOString();
  const cliques = [0, 2, 5, 8, 10].map((s) => ({ em: h(s), ppp_lendo_em: null }));
  assert.equal(cliques.filter((_, i) => !m.rodadaVindo(cliques.slice(0, i + 1), Date.parse(cliques[i].em))).length, 1);
  assert.equal(m.rodadaVindo([{ em: h(-60), ppp_lendo_em: h(-20) }], t), false);
  assert.equal(m.rodadaVindo([{ em: h(-200), ppp_lendo_em: null }], t), false);
});
