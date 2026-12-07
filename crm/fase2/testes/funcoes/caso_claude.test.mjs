import { test } from "node:test";
import assert from "node:assert/strict";
const m = await import("../../caso_claude/index.ts");

test("corpo liga o conector do CRM apenas com ferramentas de leitura", () => {
  const c = m.corpo("Resuma o processo.", [], "tok");
  assert.equal(c.mcp_servers[0].authorization_token, "tok");
  assert.match(c.mcp_servers[0].url, /\/functions\/v1\/mcp-crm$/);
  const t = c.tools[0];
  assert.equal(t.mcp_server_name, "crm");
  assert.deepEqual(t.default_config, { enabled: false });
  for (const n of ["registrar_anotacao", "criar_tarefa", "atualizar_caso", "entregar_pedido_crm"]) assert.ok(!t.configs[n], n);
  assert.ok(t.configs.ler_documento.enabled);
  assert.deepEqual(c.messages, [{ role: "user", content: "Resuma o processo." }]);
});

test("histórico alterna papéis e descarta pergunta sem resposta", () => {
  const c = m.corpo("e agora?", [
    { papel: "resposta", texto: "órfã" },
    { papel: "pergunta", texto: "p1" }, { papel: "resposta", texto: "r1" },
    { papel: "pergunta", texto: "sem resposta" },
  ], "tok");
  assert.deepEqual(c.messages.map((x) => x.role), ["user", "assistant", "user"]);
  assert.equal(c.messages[0].content, "p1");
  assert.equal(c.messages[2].content, "e agora?");
});

test("textoDa trata recusa, vazio e corte", () => {
  assert.throws(() => m.textoDa({ stop_reason: "refusal", content: [] }), /recusou/);
  assert.throws(() => m.textoDa({ stop_reason: "end_turn", content: [{ type: "mcp_tool_use" }] }), /não devolveu/);
  assert.match(m.textoDa({ stop_reason: "max_tokens", content: [{ type: "text", text: "abc" }] }), /cortada/);
  assert.equal(m.textoDa({ stop_reason: "end_turn", content: [{ type: "text", text: " ok " }] }), "ok");
});

test("rápido usa o modelo rápido com esforço baixo", () => {
  const c = m.corpo("p", [], "tok", true);
  assert.equal(c.model, "claude-haiku-5-5");
  assert.equal(c.output_config.effort, "low");
  assert.equal(m.corpo("p", [], "tok").model, "claude-opus-5-5");
});

test("rápido responde em uma linha, sem histórico e sem raciocínio estendido", () => {
  const c = m.corpo("p", [{ papel: "pergunta", texto: "a" }, { papel: "resposta", texto: "b" }], "tok", true);
  assert.equal(c.system, m.SISTEMA_RAPIDO);
  assert.match(c.system, /UMA linha/);
  assert.match(c.system, /Não sei/);
  assert.equal(c.thinking, undefined);
  assert.deepEqual(c.messages, [{ role: "user", content: "p" }]);
});

test("F1102 · resumo do caso: sistema próprio, sem histórico e sem raciocínio estendido", () => {
  const c = m.corpo("dados do caso", [{ papel: "pergunta", texto: "p1" }, { papel: "resposta", texto: "r1" }], "tok", false, true);
  assert.equal(c.system, m.SISTEMA_RESUMO);
  assert.match(c.system, /O caso trata de/);
  assert.deepEqual(c.messages, [{ role: "user", content: "dados do caso" }]);
  assert.equal(c.thinking, undefined);
  assert.equal(c.output_config.effort, "low");
});

test("a chave da pergunta rápida ignora acento, maiúscula e pontuação", () => {
  assert.equal(m.chaveDe("c1", "Quando foi a Sentença?"), m.chaveDe("c1", "quando foi a sentenca"));
  assert.notEqual(m.chaveDe("c1", "Quando foi a sentença?"), m.chaveDe("c2", "Quando foi a sentença?"));
});

test("F1102 · limpaResumo corta nota ao leitor e abre por 'O caso trata de'", () => {
  assert.equal(m.limpaResumo("Em 15/06 houve exigência.\n\nO caso trata de B94.\n\nEm 26/07 indeferiu.\n\n---\n\nO resumo ficou curto. Confira:"),
    "O caso trata de B94.\n\nEm 15/06 houve exigência.\n\nEm 26/07 indeferiu.");
});
test("F1114 · acoesDe aceita apenas ações válidas", () => {
  const id = "11111111-2222-3333-4444-555555555555";
  const r = m.acoesDe('```json\n{"acoes":[{"tipo":"campo","campo":"bairro","valor":"Centro"},{"tipo":"campo","campo":"cpf","valor":"x"},{"tipo":"processo_remover","caso_id":"'+id+'","numero":"5001234-56.2024.4.03.6314"},{"tipo":"apagar"}],"resumo":"ok"}\n```');
  assert.equal(r.acoes.length, 2);
  assert.equal(r.resumo, "ok");
});
