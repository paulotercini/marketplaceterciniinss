// F1586 · o quadro do PPP por instância, com a matriz real: agente, limite, obstáculo e pedido de retificação (casos fictícios)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const base = new URL("../../", import.meta.url), ler = (p) => fs.readFileSync(new URL(p, base), "utf8");
const COLS = "id grupo agente periodo caracteristica ini fim inss crps catanduva recursais_sp tnu_stj_stf trf3 fundamento confirmacao providencia versao".split(" ");
const mig = fs.readdirSync(new URL("migracoes/", base)).filter((f) => /_matriz_\d{4}-\d{2}-\d{2}\.sql$/.test(f)).sort().pop();
const linhas = ler(`migracoes/${mig}`).split("\n").filter((l) => l.startsWith("  ('")).map((l) =>
  Object.fromEntries([...l.matchAll(/null|'((?:[^']|'')*)'/g)].map((m, i) => [COLS[i], m[0] === "null" ? null : m[1].replace(/''/g, "'")])));

const ctx = vm.createContext({ console, D: { anexos: [], colPorId: new Map(), casoPorId: new Map(), cliPorId: new Map() }, esc: (x) => String(x), soDig: (x) => String(x).replace(/\D/g, ""), hoje: () => "2026-12-30",
  semAcento: (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""), fmtBarra: (i) => i.split("-").reverse().join("/"),
  isoBr: (b) => { const m = String(b || "").match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : ""; }, LINHAS: linhas, lerPppTexto: () => ({ riscos: [], resp: "" }) });
vm.runInContext(ler("src/js/67-ppp-analise.js") + "\n;_ppaMz = {linhas:LINHAS, correcoes:[]}; this.cruzar = ppaCruzar; this.melhor = ppaMelhor; this.branco = pppEmBranco; this.ehPpp = ppaEhPpp; this.faixa = ppaRFaixa;", ctx);

const L = (v) => v ? { valor: v, pagina: 1, estado: "lido" } : { valor: null, pagina: 1, estado: "em branco" };
const BASE = { inicio: "01/01/2010", fim: "31/12/2012", agente: "Ruído", epi_eficaz: "N", responsavel: "Responsável Teste", responsavel_periodo: "01/01/1980 a 31/12/2025" };
const CAMPOS = "inicio fim cargo atividades agente intensidade tecnica norma epi_eficaz ca epi_requisitos responsavel conselho responsavel_periodo".split(" ");
function caso(o, extra = {}) {
  const p = { ...BASE, ...o }, tr = { id: "x", conferencia: {}, analise: extra.analise || {}, dados: { cadastro: { emissao: L("30/12/2025"), observacoes: L(extra.observacoes) },
    periodos: [Object.fromEntries(CAMPOS.map((k) => [k, typeof p[k] === "object" ? p[k] : L(p[k])]))] } };
  const r = ctx.cruzar(tr);
  return { ...r, melhor: ctx.melhor(tr, r.fr), faltas: r.faltas.map((x) => x[1]).join(" | "), avisos: r.avisos.join(" | ") };
}
const ids = (r) => r.fr.map((f) => f.id || f.cand.join("+") || "-").join();

test("a matriz da migração mais nova foi lida inteira", () => assert.ok(linhas.length >= 82 && linhas.every((l) => l.providencia)));

test("aceita em todas as instâncias não esconde o EPI eficaz nem a falta do responsável", () => {
  const quimico = { agente: "Chumbo", epi_eficaz: "S", ca: "123", inicio: "01/01/2000", fim: "31/12/2002" };
  assert.deepEqual([...caso(quimico).fr[0].obst], ["EP-02"]);
  assert.match(caso({ intensidade: "95 dB(A)", tecnica: "NHO-01, NEN", responsavel: null, responsavel_periodo: null }).melhor, /aceita pelo agente em todas as instâncias, com obstáculo: falta o responsável/);
  assert.match(caso({ intensidade: "NEN 95 dB(A)", tecnica: "NHO-01", epi_eficaz: "S", ca: "1" }).melhor, /aceita em todas as instâncias\.$/, "no ruído, o EPI não é obstáculo");
});

test("linha a escolher ou período sem linha não vira recusa", () => {
  assert.match(caso({ agente: "Xileno" }).melhor, /a pesquisar ou linha a escolher/);
  assert.match(caso({ agente: "Hidrocarbonetos" }).melhor, /a pesquisar ou linha a escolher/);
  assert.match(caso({ intensidade: "79 dB(A)", tecnica: "NHO-01" }).melhor, /nenhum período enquadra pelo agente\./);
  const m = caso({ inicio: "01/02/1985", fim: "31/12/1996", cargo: "Motorista de caminhão", intensidade: "78 dB(A)" });
  assert.match(m.avisos, /categoria profissional pelo cargo \(Motorista de caminhão\)/);
  assert.doesNotMatch(caso({ inicio: "01/02/1985", fim: "31/12/1996", intensidade: "85 dB(A)" }).avisos, /categoria/);
});

test("a linha vem do agente, e não de palavra solta", () => {
  for (const ag of ["Poeira de algodão", "Poeira de madeira", "Trabalho em altura", "Fator ergonômico", "Produtos de limpeza"]) assert.equal(ids(caso({ agente: ag })), "-", ag);
  for (const ag of ["Ausência de fator de risco", "Não há", "Inexistente"]) assert.match(caso({ agente: ag }).fr[0].nota, /não haver agente/, ag);
  assert.equal(ids(caso({ agente: "Sílica livre cristalina" })), "QU-09+QU-05");
  for (const ag of ["Micro-organismos", "Microrganismos", "Sangue e secreções", "Vírus"]) assert.match(ids(caso({ agente: ag })), /^BI-02/, ag);
  assert.equal(ids(caso({ agente: "Radiação não ionizante" })), "FI-07+FI-08");
  assert.equal(ids(caso({ agente: "Hidrocarbonetos", inicio: "01/01/1990", fim: "31/12/1996" })), "QU-01");
  assert.equal(caso({ agente: "Hidrocarbonetos", inicio: "01/01/1990", fim: "31/12/1996" }).fr[0].id, "", "a linha do químico é escolha de quem confere");
});

test("tensão e temperatura são conferidas antes da linha", () => {
  const e = (intensidade) => caso({ agente: "Eletricidade", intensidade, inicio: "01/01/1990", fim: "31/12/1996" });
  assert.match(e("127 V").fr[0].nota, /até 250 V/);
  assert.equal(ids(e("13.800 V")), "FI-01"); assert.equal(ids(e("13,8 kV")), "FI-01"); assert.equal(ids(e("380 volts")), "FI-01");
  assert.match(e(null).faltas, /tensão elétrica, em volts/);
  assert.match(caso({ agente: "Calor", intensidade: "24 °C", inicio: "01/01/1990", fim: "31/12/1996" }).fr[0].nota, /até 28 °C/);
});

test("a escolha vale para as demais frações do agente, e Nenhuma destas a afasta", () => {
  const o = { agente: "Benzeno", inicio: "01/01/2005", fim: "31/12/2021", epi_eficaz: "S", ca: "1" };
  assert.equal(ids(caso(o)), "QU-05+QU-11,QU-05+QU-11,QU-11+QU-06");
  const r = caso(o, { analise: { escolhas: { "0|2005-01-01": "QU-05" } } });
  assert.deepEqual([...r.fr.map((f) => f.id)], ["QU-05", "QU-05", ""]); assert.equal(r.fr[2].a, "2020-07-01");
  assert.ok(r.fr.every((f) => !f.obst.includes("EP-02")), "o EPI não afasta o cancerígeno");
  assert.equal(caso(o, { analise: { escolhas: { "0|2005-01-01": "QU-05", "0|2019-11-14": "-" } } }).fr[1].id, "");
});

test("o responsável é conferido pelas datas, e dispensado até 13/10/1996, salvo ruído", () => {
  const r = caso({ inicio: "01/01/2010", fim: "31/12/2018", intensidade: "NEN 95 dB(A)", tecnica: "NHO-01", responsavel_periodo: "01/01/2015 a 31/12/2020" });
  assert.deepEqual([...r.fr.map((f) => [f.b, f.obst.includes("PR-02")].join())], ["2014-12-31,true", "2018-12-31,false"]);
  assert.match(r.faltas, /Sem responsável pelos registros ambientais, de 01\/01\/2010 a 31\/12\/2014/);
  assert.equal(caso({ intensidade: "NEN 95 dB(A)", tecnica: "NHO-01", responsavel_periodo: "01/01/2009 a 31/12/2010; 01/01/2011 a atual" }).faltas, "");
  const sem = { responsavel: null, responsavel_periodo: null, inicio: "01/01/1990", fim: "13/10/1996" };
  assert.equal(caso({ ...sem, agente: "Chumbo" }).faltas, "");
  assert.match(caso({ ...sem, intensidade: "95 dB(A)" }).faltas, /Sem responsável/);
  const il = caso({ intensidade: "NEN 95 dB(A)", tecnica: "NHO-01", responsavel_periodo: { valor: null, pagina: 1, estado: "ilegível" } });
  assert.ok(!il.fr[0].obst.includes("PR-02")); assert.match(il.avisos, /conferir se o responsável/);
});

test("o NEN se pede apenas desde 01/01/2004; antes, o valor medido", () => {
  const r = caso({ inicio: "01/01/2000", fim: "31/12/2005" });
  assert.match(r.faltas, /valor medido do ruído, em dB\(A\), de 01\/01\/2000 a 31\/12\/2003/);
  assert.match(r.faltas, /NEN pela NHO-01, com a jornada e a norma de medição, de 01\/01\/2004/);
  const n = (intensidade) => caso({ intensidade, tecnica: "NHO-01" });
  assert.match(n("88 dB(A)").faltas, /NEN ou a jornada de 8 horas/);
  assert.equal(n("88 dB(A), jornada de 8 h").faltas, ""); assert.equal(n("NEN 88,4 dB(A) (8h)").faltas, "");
  assert.equal(ids(n("88 dB(A), jornada de 12 horas")), "RU-16");
});

test("níveis dos dois lados do limite ficam a conferir, e a jornada e a norma não são nível", () => {
  const f = (intensidade, o) => caso({ inicio: "01/01/1990", fim: "31/12/1996", intensidade, ...o });
  assert.match(f("78 a 96 dB(A)").fr[0].nota, /acima e abaixo do limite/); assert.match(f("78 a 96 dB(A)").faltas, /histograma/);
  assert.equal(ids(f("82 a 96 dB(A)")), "RU-01"); assert.match(f("70 a 79 dB(A)").fr[0].nota, /abaixo do limite/);
  assert.match(f("até 90 dB(A)").fr[0].nota, /acima e abaixo/);
  assert.equal(ids(caso({ intensidade: "NEN 88,4 dB(A) (8h)", tecnica: "NHO-01" })), "RU-05");
});

test("de 19/11 a 31/12/2003, a norma citada afasta a linha da medição sem norma", () => {
  const f = (tecnica) => caso({ inicio: "19/11/2003", fim: "31/12/2003", intensidade: "88 dB(A)", tecnica }).fr[0];
  assert.equal(f("Dosimetria").id, "RU-04"); assert.equal(f("NHO-01").id, ""); assert.match(f("NR-15, Anexo 1").nota, /sem linha na matriz/);
});

test("requisito do EPI negado, exposição eventual e data invertida são avisados", () => {
  const e = { agente: "Chumbo", epi_eficaz: "S", ca: "1" };
  assert.match(caso({ ...e, epi_requisitos: "uso ininterrupto S; troca N" }).avisos, /permite impugnar/);
  assert.doesNotMatch(caso({ ...e, epi_requisitos: "uso ininterrupto S; troca S" }).avisos, /permite impugnar/);
  assert.match(caso(e, { observacoes: "Exposição de modo intermitente" }).avisos, /Conferir a permanência/);
  assert.doesNotMatch(caso(e, { observacoes: "Exposição habitual e permanente, não ocasional nem intermitente" }).avisos, /permanência/);
  assert.match(caso({ inicio: "01/01/2023", fim: "31/12/2014" }).faltas, /anterior ao início/);
});

test("vibração sem medição entra na retificação, e a medida não", () => {
  assert.match(caso({ agente: "Vibração de corpo inteiro", intensidade: "Qualitativa" }).faltas, /Falta a medição da vibração/);
  assert.doesNotMatch(caso({ agente: "Vibração de corpo inteiro", intensidade: "1,2 m/s²" }).faltas, /vibração/);
});

test("F1591 · PPP eletrônico: o registro no conselho, com o nome em branco, identifica o responsável", () => {
  const e = { intensidade: "93.69 decibel (A) (dB(A))", tecnica: "NHO-01", responsavel: null };
  assert.doesNotMatch(caso({ ...e, conselho: "CREA - SP 0000000000" }).faltas, /responsável/i);
  assert.match(caso({ ...e, conselho: "CREA - SP 0000000000", responsavel_periodo: "01/01/2011 a 31/12/2012" }).faltas, /Sem responsável/);
  assert.match(caso({ ...e, conselho: null, responsavel_periodo: null }).faltas, /Sem responsável/);
  assert.doesNotMatch(caso({ ...e, conselho: { valor: null, pagina: 1, estado: "ilegível" }, responsavel_periodo: null }).faltas, /Sem responsável/);
});

test("F1593 · em branco é apenas o PPP sem período nem datas; o processo que cita o PPP não é PPP", () => {
  const T = "Perfil Profissiográfico Previdenciário - PPP\n";
  assert.equal(ctx.branco(T + "15.1 - Período 15.2 - Tipo\nData 01/01/2026"), true);
  assert.equal(ctx.branco(T + "01/06/1998 à 20/04/1999"), false, "digitalizado, com crase");
  assert.equal(ctx.branco(T + "01/06/1998\n".repeat(5)), false, "datas fora de ordem");
  const pdf = (nome, texto) => ctx.ehPpp({ nome, texto, tipo: "application/pdf" });
  assert.equal(pdf("Processo.pdf", "x".repeat(450) + T), false);
  assert.equal(pdf("Digitalização.pdf", T), true);
  assert.equal(pdf("PPP.pdf", ""), true);
});
test("F1593 · as páginas escolhidas do PDF que reúne mais de um PPP", () => {
  assert.deepEqual([...ctx.faixa("", 3)], [0, 1, 2]);
  assert.deepEqual([...ctx.faixa("1-2, 4", 5)], [0, 1, 3]);
  for (const t of ["0", "3-2", "2-9", "abc"]) assert.throws(() => ctx.faixa(t, 5), /páginas/);
});
