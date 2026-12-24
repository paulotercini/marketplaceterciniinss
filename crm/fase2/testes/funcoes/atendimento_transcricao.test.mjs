// node --experimental-strip-types crm/fase2/testes/funcoes/atendimento_transcricao.test.mjs
import assert from "node:assert/strict";
const { falas, limparResumo, promptResumo, PADRAO, mascarar, contextoTexto, promptConferir, limparConferencia, PROMPT_CONFERIR, PROMPT_PERGUNTA, promptPergunta, limparResposta, falhaIA, motivoAtual } = await import("../../atendimento_transcricao/index.ts");

const w = (text, speaker_id, start, type = "word") => ({ text, speaker_id, start, end: start + 0.4, type });
const r = falas([
  w("Bom", "speaker_0", 0), w(" ", "speaker_0", 0.4, "spacing"), w("dia.", "speaker_0", 0.5),
  w(" ", "speaker_1", 0.9, "spacing"), w("(risos)", "speaker_1", 1, "audio_event"),
  w("Trabalhei", "speaker_1", 65), w(" ", "speaker_1", 65.4, "spacing"), w("na", "speaker_1", 65.5), w(" ", "speaker_1", 66, "spacing"), w("roça.", "speaker_1", 66.1),
  w(" ", "speaker_0", 130, "spacing"), w("Certo.", "speaker_0", 130.2),
]);
assert.equal(r.texto, "[00:00] Falante 1: Bom dia.\n[01:05] Falante 2: Trabalhei na roça.\n[02:10] Falante 1: Certo.");
assert.equal(r.falantes, 2);
assert.equal(r.minutos, 2);
// sem palavras, vale o texto solto; sem nada, vazio
assert.equal(falas([], " Olá ").texto, "Olá");
assert.equal(falas([]).texto, "");
// F537: o trecho seguinte da gravação interrompida conta o tempo do início
assert.equal(falas([w("Voltei.", "speaker_0", 5)], "", 600).texto, "[10:05] Falante 1: Voltei.");
assert.equal(r.segundos, 131);
// o resumo sai limpo: sem título, negrito, travessão nem linha em branco
assert.equal(limparResumo("Resumo do atendimento:\n\n**Tem 58 anos** — 14 de contribuição.\n\nDefinir retorno."), "Tem 58 anos, 14 de contribuição.\nDefinir retorno.");
assert.match(promptResumo("[00:00] Falante 1: Oi", "11/11/2026"), /11\/11\/2026[\s\S]*Falante 1/);
assert.match(PADRAO, /Definir retorno\./);
assert.doesNotMatch(PADRAO, /—/);
// o padrão vai inteiro: ordem das dez linhas, termos da casa e os dois exemplos
assert.match(PADRAO, /Exemplo 1, planejamento[\s\S]*Exemplo 2, incapacidade/);
assert.match(PADRAO, /perícia por Matão/);
assert.match(PADRAO, /contada do dia do atendimento/);
// linha em branco só fica junto de lista, e uma só
assert.equal(limparResumo("Tem 58 anos.\n\n\nSolicitei:\n- RG;\n- CTPS.\n\nVerificar em 15/12."), "Tem 58 anos.\nSolicitei:\n- RG;\n- CTPS.\n\nVerificar em 15/12.");
// F1162 · Conferir agora: números longos saem, datas ficam
assert.equal(mascarar("CPF 700.100.201-33, NB 6123456780, tel 16 99999-0000, DER 02/12/2026, retorno 15/12."),
  "CPF [número], NB [número], tel [número], DER 02/12/2026, retorno 15/12.");
const ctx = { idade: 61, sexo: "F", profissao: "diarista", casos: [{ beneficio: "Aux. Incapacidade Temporária", fase: "escritorio", der: "02/12/2026", documentos_do_beneficio: "RG\nRelatório médico" }],
  documentos: ["CNIS · CNIS completo.pdf"], anotacoes: ["Tem 61 anos. CPF 70010020133."] };
const ct = contextoTexto(ctx);
assert.match(ct, /^Cliente: 61 anos, F, diarista\./);
assert.match(ct, /Caso: beneficio: Aux\. Incapacidade Temporária; fase: escritorio; der: 02\/12\/2026\./);
assert.match(ct, /costuma pedir[\s\S]*Relatório médico/);
assert.match(ct, /já guardados no CRM:\n- CNIS · CNIS completo\.pdf/);
assert.doesNotMatch(ct, /70010020133/);
assert.match(contextoTexto({}), /já guardados no CRM: nenhum\./);
assert.match(promptConferir("[00:00] Falante 2: meu CPF é 700.100.201-33", ctx, "09/12/2026"), /09\/12\/2026, ainda em andamento[\s\S]*Dados do CRM[\s\S]*CPF é \[número\]/);
// a resposta vira lista: só rótulos válidos, sem marcador nem negrito, sem repetir, até 3
assert.deepEqual(limparConferencia("Pendências:\n- **Perguntar:** se já pediu no INSS.\n2) pedir: relatório do ortopedista — atual.\nComentário solto\nConferir: qualidade de segurado.\nPerguntar: se já pediu no INSS."),
  ["Perguntar: se já pediu no INSS.", "Pedir: relatório do ortopedista, atual.", "Conferir: qualidade de segurado."]);
assert.deepEqual(limparConferencia("Nada pendente até aqui."), []);
assert.equal(limparConferencia(Array.from({ length: 12 }, (_, i) => `Pedir: documento ${i}`).join("\n")).length, 3);
assert.match(PROMPT_CONFERIR, /no máximo 3/);
assert.match(PROMPT_CONFERIR, /deixe de fora/);
assert.match(PROMPT_CONFERIR, /Sem conclusão de direito/);
assert.doesNotMatch(PROMPT_CONFERIR, /—/);
// F1163 · a pergunta do quadro: leva a transcrição, o CRM, as trocas anteriores (até 4) e a pergunta, com números mascarados
const pp = promptPergunta("[00:00] Falante 2: parei em 2023", "Ela tem 15 anos de contribuição? CPF 70010020133", ctx, "09/12/2026",
  Array.from({ length: 6 }, (_, i) => ({ p: `pergunta ${i}`, r: `resposta ${i}` })));
assert.match(pp, /Dados do CRM[\s\S]*Transcrição até agora[\s\S]*parei em 2023[\s\S]*Perguntas anteriores[\s\S]*Pergunta do Dr\. Paulo: Ela tem 15 anos/);
assert.doesNotMatch(pp, /pergunta 1\b/); assert.match(pp, /pergunta 2[\s\S]*pergunta 5/);
assert.doesNotMatch(pp, /70010020133/);
assert.doesNotMatch(promptPergunta("x", "y", {}, "09/12/2026"), /Perguntas anteriores/);
assert.equal(limparResposta("**Sim.** — Última contribuição em 2023.\n\nConferir no CNIS."), "Sim., Última contribuição em 2023.\nConferir no CNIS.");
assert.match(PROMPT_PERGUNTA, /Não localizado na conversa nem no CRM/);
assert.doesNotMatch(PROMPT_PERGUNTA, /—/);
console.log("atendimento_transcricao: 6 grupos ok");

// F1403 · o corpo do erro da API vira motivo legível
const resp = (st, msg) => new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: msg } }), { status: st });
await falhaIA("conferir", resp(400, "Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits."));
assert.equal(motivoAtual(), "saldo da API da Anthropic esgotado; avise o Paulo");
await falhaIA("conferir", resp(400, "prompt is too long"));
assert.equal(motivoAtual(), "a IA recusou o pedido (400: prompt is too long)");
await falhaIA("conferir", resp(529, "Overloaded"));
assert.match(motivoAtual(), /sobrecarregada/);
await falhaIA("conferir", new Response("sem json", { status: 401 }));
assert.match(motivoAtual(), /chave da API/);
console.log("F1403 ok");
