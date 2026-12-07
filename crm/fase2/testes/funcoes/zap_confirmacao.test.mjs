// node --experimental-strip-types testes/funcoes/zap_confirmacao.test.mjs
import assert from "node:assert/strict";
import { dataDoEnvio, datasDeHoje, textoConfirmacao, nomeDoTitulo, primeiroNome } from "../../zap_confirmacao/index.ts";

// 2026-11-11 é quarta-feira
assert.equal(dataDoEnvio("2026-11-11"), "2026-11-09", "quarta: segunda");
assert.equal(dataDoEnvio("2026-11-16"), "2026-11-13", "segunda: sexta");
assert.equal(dataDoEnvio("2026-11-17"), "2026-11-16", "terça: segunda (padrão)");
assert.equal(dataDoEnvio("2026-11-17", "sexta"), "2026-11-13");
assert.equal(dataDoEnvio("2026-11-17", "domingo"), "2026-11-15");
assert.deepEqual(datasDeHoje("2026-11-13"), ["2026-11-15", "2026-11-16"], "sexta: domingo e segunda");
assert.deepEqual(datasDeHoje("2026-11-16"), ["2026-11-17", "2026-11-18"], "segunda: terça e quarta");
assert.deepEqual(datasDeHoje("2026-11-13", "sexta"), ["2026-11-15", "2026-11-16", "2026-11-17"]);
assert.deepEqual(datasDeHoje("2026-11-14"), [], "sábado: nada (terça vai na segunda)");
assert.equal(nomeDoTitulo("001 - MARIA DA SILVA - Não confirmado"), "MARIA DA SILVA");
assert.equal(primeiroNome("MARIA DA SILVA"), "Maria");
const modelo = "Olá, {nome}. Seu atendimento está agendado para {dia}, {data}, às {hora}, com {advogado}. Responda SIM.{govbr}";
assert.equal(textoConfirmacao(modelo, "\n\nGov.", { nome: "joão souza", data: "2026-11-11", inicio: "09:30", tratamento: "o Dr. Paulo", profissional: "paulo" }),
  "Olá, João. Seu atendimento está agendado para quarta-feira, 11/11/2026, às 9h30, com o Dr. Paulo. Responda SIM.\n\nGov.");
assert.ok(!textoConfirmacao(modelo, "\n\nGov.", { nome: "a b", data: "2026-11-11", inicio: "14:00", tratamento: "o Dr. Marcos", profissional: "marcos" }).includes("Gov."), "Marcos sem gov.br");
// F1011 · a confirmação diz se é presencial (com endereço) ou por vídeo
{
  const m = "às {hora}{local}. Podemos confirmar a sua presença?";
  const b = { nome: "a", data: "2026-12-02", inicio: "16:15", tratamento: "o Dr. Paulo", profissional: "paulo" };
  assert.ok(textoConfirmacao(m, "", b).includes("presencial, no escritório na Rua Rui Barbosa, 663"), "sem modalidade: presencial");
  assert.ok(textoConfirmacao(m, "", { ...b, modalidade: "remoto" }).includes("às 16h15, por chamada de vídeo"), "remoto");
}
// 07.12.2026 · nenhum marcador {xxx} sai cru na mensagem ao cliente
{
  const t = textoConfirmacao("Olá, {nome}. Dia {data}, às {hora}{local}{desconhecido}. SIM?{govbr}", "", { nome: "a", data: "2026-12-09", inicio: "14:15", tratamento: "o Dr. Paulo", profissional: "paulo" });
  assert.ok(!/\{[a-z_]+\}/i.test(t), `marcador cru: ${t}`);
  assert.ok(t.includes("às 14h15, presencial"), t);
}
// F515 · o segredo do cabeçalho: exigência desligada passa; ligada, só o segredo igual
{
  const { conferirSegredo } = await import("../../zap_confirmacao/index.ts");
  assert.equal(conferirSegredo(null, "abc", false).ok, true);
  assert.equal(conferirSegredo("abc", "abc", true).ok, true);
  assert.equal(conferirSegredo("abx", "abc", true).ok, false);
}
console.log("zap_confirmacao: ok");
