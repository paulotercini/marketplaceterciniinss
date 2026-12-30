// F1580 · leitura do PPP digitalizado: pedido à IA, resposta, texto para o lerPppTexto e conferência obrigatória
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const m = await import("../../ppp_transcricao/index.ts");

const C = (valor, estado = "lido", pagina = 1) => ({ valor: estado === "lido" ? valor : null, pagina, estado });
const periodo = (o) => Object.fromEntries(m.PERIODO.map((k) => [k, o[k] || C(null, "em branco")]));
export const FICTICIO = {
  cadastro: { empresa: C("Empresa Teste Ltda"), cnpj: C("00.000.000/0001-00"), admissao: C("01/02/2004"), emissao: C("10/10/2026"), representante_legal: C("Representante Teste") },
  periodos: [periodo({ inicio: C("01/02/2004"), fim: C("31/12/2010"), setor: C("Produção"), cargo: C("Operador"), gfip: C(null, "cortado"),
    agente: C("Ruído"), intensidade: C("85,40 dB(A)"), tecnica: C("NHO-01"), epi_eficaz: C("S"), ca: C("12345"),
    responsavel: C("Responsável Teste"), conselho: C("CREA 0000000"), responsavel_periodo: C("01/02/2004 a 31/12/2010") })],
  observacao: "margem direita da página 1 cortada",
};

test("o PDF vai como documento, com a saída presa ao esquema e a mesma constante de modelo", () => {
  const c = m.corpo("QUJD");
  assert.equal(c.messages[0].content[0].type, "document");
  assert.equal(c.messages[0].content[0].source.media_type, "application/pdf");
  assert.equal(c.output_config.format.type, "json_schema");
  assert.equal(c.model, "claude-sonnet-5-6");
  assert.ok(!("thinking" in c) || c.thinking.type !== "disabled");
  const src = fs.readFileSync(new URL("../../ppp_transcricao/index.ts", import.meta.url), "utf8");
  assert.equal((src.match(/claude-[a-z]+-\d/g) || []).length, 1, "um único nome de modelo, o mesmo do caso_claude");
});

test("o esquema não usa palavra que a API recusa e fecha cada objeto", () => {
  const s = JSON.stringify(m.ESQUEMA);
  assert.ok(!/nullable|minimum|maxLength/.test(s));
  const fechar = (o) => { if (o && typeof o === "object") { if (o.type === "object") assert.equal(o.additionalProperties, false); Object.values(o).forEach(fechar); } };
  fechar(m.ESQUEMA);
  assert.deepEqual(m.ESQUEMA.$defs.campo.properties.estado.enum, ["lido", "ilegível", "cortado", "em branco"]);
});

test("leitura confere o motivo da parada antes de ler o JSON", () => {
  assert.throws(() => m.leitura({ stop_reason: "refusal", content: [] }), /recusou/);
  assert.throws(() => m.leitura({ stop_reason: "schema_enforcement_failed", content: [] }), /formato/);
  assert.throws(() => m.leitura({ stop_reason: "max_tokens", content: [] }), /longo/);
  const d = m.leitura({ stop_reason: "end_turn", content: [{ type: "thinking", thinking: "" }, { type: "text", text: JSON.stringify(FICTICIO) }] });
  assert.equal(d.periodos[0].intensidade.valor, "85,40 dB(A)");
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

test("a leitura longa mantém a resposta aberta e entrega o JSON ou o erro no fim", async () => {
  // a tarefa só termina depois de três espaços recebidos: a prova não depende da velocidade da máquina
  const ler = async (falha) => {
    let fim; const tarefa = new Promise((ok, no) => { fim = () => (falha ? no(new Error("PDF acima")) : ok({ id: "x" })); });
    const r = m.emEspera(tarefa, 5).body.getReader(), dec = new TextDecoder(); let t = "";
    for (let n = 1; ; n++) { const { done, value } = await r.read(); if (done) return t; t += dec.decode(value); if (n === 3) fim(); }
  };
  const a = await ler(false);
  assert.ok(/^ {3,}\{/.test(a), "espaços antes do JSON");
  assert.deepEqual(JSON.parse(a), { id: "x" });
  assert.deepEqual(JSON.parse(await ler(true)), { erro: "PDF acima" });
});
});
