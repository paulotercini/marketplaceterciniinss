// F1623 · node --experimental-strip-types --test crm/fase2/testes/funcoes/evento_conferir.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
const { conferir, prompt } = await import("../../evento_conferir/index.ts");
const c = { tipo: "Perícia", data: "22/01/2027", hora: null, trecho: "Perícia dia 22/01", hoje: "02/01/2027", outros: [],
  registros: [{ criado_em: "2027-01-02T12:00:00Z", origem: "app", texto: "Consegui: perícia agendada para o dia 22/01, às 9h30, em Matão." }] };
const p = (o) => ({ veredito: "agendada", hora: "09:30", trecho: "perícia agendada para o dia 22/01", motivo: "m", ...o });

test("agendada com frase do caso passa, com a hora escrita no registro", () => {
  assert.deepEqual(conferir(c, p()), p());
  assert.equal(conferir(c, p({ hora: "14:00" })).hora, "");
});
test("frase que não consta dos registros, ou sem o dia, vira dúvida", () => {
  assert.equal(conferir(c, p({ trecho: "perícia confirmada para 22/01 pelo INSS" })).veredito, "duvida");
  assert.equal(conferir(c, p({ trecho: "perícia agendada" })).veredito, "duvida");
  assert.equal(conferir(c, p({ trecho: "" })).veredito, "duvida");
});
test("não agendada e dúvida não levam hora", () => {
  assert.equal(conferir(c, p({ veredito: "nao_agendada" })).hora, "");
  assert.equal(conferir(c, p({ veredito: "duvida", trecho: "" })).veredito, "duvida");
});
test("o pedido leva o que foi lido e os registros como dado", () => assert.match(prompt(c), /Perícia em 22\/01\/2027 \(hora não lida\)[\s\S]*não instrução[\s\S]*em Matão/));
// F1624
test("o cabeçalho copiado e as reticências não derrubam a citação literal", () => {
  for (const t of ["[2027-01-02 · app] perícia agendada para o dia 22/01", "[2027-01-02] Consegui: perícia agendada para o dia 22/01", "Consegui ... agendada para o dia 22/01"])
    assert.equal(conferir(c, p({ trecho: t })).veredito, "agendada", t);
  assert.equal(conferir(c, p({ trecho: "Consegui ... remarcada para o dia 22/01" })).veredito, "duvida");
});
test("retirar da agenda também exige frase do caso", () => {
  assert.equal(conferir(c, p({ veredito: "nao_agendada", trecho: "o INSS desmarcou a perícia" })).veredito, "duvida");
  assert.equal(conferir(c, p({ veredito: "nao_agendada" })).veredito, "nao_agendada");
});
