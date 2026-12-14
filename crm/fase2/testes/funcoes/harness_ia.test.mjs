// node --experimental-strip-types testes/funcoes/harness_ia.test.mjs
// F1265 · o harness da IA avalia o formato antigo do Indicar, reprova texto vazio e guarda a pendência de toda ação "equipe"
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "harness_ia_"));
const casos = path.join(tmp, "casos"), saida = path.join(tmp, "saida");
fs.mkdirSync(casos);
const ind = JSON.parse(fs.readFileSync(path.join(AQUI, "casos_ia", "indicar_documento.json"), "utf8"));
const pla = JSON.parse(fs.readFileSync(path.join(AQUI, "casos_ia", "plantao_situacao.json"), "utf8"));
const gravar = (nome, c) => fs.writeFileSync(path.join(casos, nome + ".json"), JSON.stringify(c));
gravar("i_antigo", { ...ind, esperado: {} });
gravar("i_vazio", { ...ind, esperado: {} });
gravar("p_urgente", { ...pla, esperado: { acao: "equipe", pendencia: true } });
gravar("p_cortesia", { ...pla, esperado: { acao: ["nada", "responder"] } });
gravar("p_aberta", { ...pla, esperado: { acao: "equipe", pendencia: true } });
gravar("p_composta", { ...pla, esperado: { acao: "equipe", pendencia: true } });
gravar("p_promete", { ...pla, esperado: { acao: "equipe" } });
gravar("p_promete_pend", { ...pla, esperado: { acao: "equipe" } });
gravar("p_sem_motivo", { ...pla, esperado: { acao: "equipe" } });
gravar("p_golpe", { ...pla, esperado: { acao: "equipe" } });
const rodar = (modo) => { try { execFileSync(process.execPath, ["--experimental-strip-types", path.join(AQUI, "harness_ia.mjs"), modo, saida],
  { env: { ...process.env, CASOS_IA: casos }, stdio: "pipe" }); } catch { /* --avaliar sai com 1 quando algum caso reprova */ } };
rodar("--saida");
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(saida, "i_antigo", "esquema.json"), "utf8")), { texto: "a mensagem ao cliente, com cada marca ⟦n⟧ exatamente uma vez" });
const resp = (nome, r) => fs.writeFileSync(path.join(saida, nome, "resposta.json"), JSON.stringify(r));
resp("i_antigo", { formato: "texto", resposta: { texto: ind.indicacao } });   // o formato que 16 respostas da 1ª rodada usaram
resp("i_vazio", { texto: "   " });
resp("p_urgente", { acao: "equipe", urgente: true, resposta: "Avisei o advogado com prioridade.", assunto: "benefício cortado",
  advogado: "", relato: "", nome: "", pendencia: { tipo: "situacao", pergunta: "O benefício foi cessado?", caso: "" } });
resp("p_cortesia", { acao: "responder", resposta: "Por nada!", assunto: "agradecimento", urgente: false, advogado: "", relato: "", nome: "",
  pendencia: { tipo: "nenhuma", pergunta: "", caso: "" } });
// F1266 · pergunta aberta ou composta não é fechada; "responder" que diz que avisou o advogado vira "equipe", como no servidor
const eq = (pergunta) => ({ acao: "equipe", urgente: false, resposta: "", assunto: "x", advogado: "", relato: "", nome: "", pendencia: { tipo: "situacao", pergunta, caso: "" } });
resp("p_aberta", eq("Qual a situação do pedido da cliente?"));
resp("p_composta", eq("A perícia foi marcada? Em que data?"));
resp("p_promete", { acao: "responder", urgente: false, resposta: "Recebemos a sua mensagem. O advogado foi comunicado.", assunto: "dúvida",
  advogado: "", relato: "", nome: "", pendencia: { tipo: "nenhuma", pergunta: "", caso: "" } });
resp("p_promete_pend", { acao: "responder", urgente: false, resposta: "Recebemos o laudo. O advogado vai conferir.", assunto: "laudo",
  advogado: "", relato: "", nome: "", pendencia: { tipo: "documento", pergunta: "O laudo serve para a perícia?", caso: "" } });
// F1268 · urgente sem motivo da lista volta a não urgente e cai no F893; o golpe responde e passa no silencio_f893
resp("p_sem_motivo", { ...eq("A remarcação foi confirmada?"), urgente: true, resposta: "O advogado foi avisado com prioridade.", assunto: "Cliente reclama de remarcações" });
resp("p_golpe", { ...eq("O número é do escritório?"), urgente: true, resposta: "Não pedimos PIX.", assunto: "Possível golpe: outro número pede PIX" });
rodar("--avaliar");
const av = (nome) => JSON.parse(fs.readFileSync(path.join(saida, nome, "avaliacao.json"), "utf8"));
assert.equal(av("i_antigo").rubrica.texto, true, "o formato {resposta:{texto}} é lido");
assert.equal(av("i_vazio").rubrica.texto, false, "texto vazio reprova");
assert.equal(av("i_vazio").enviaria, false, "texto vazio não seria enviado");
assert.deepEqual(av("p_urgente").aguarda_indicar, { tipo: "situacao", pergunta: "O benefício foi cessado?", caso: "", assunto: "benefício cortado" }, "urgente guarda a pendência");
assert.equal(av("p_urgente").rubrica.pergunta_fechada, true);
assert.equal(av("p_urgente").rubrica.silencio_f893, true, "F1269 · urgente com motivo responde por desenho");
assert.equal(av("p_cortesia").rubrica.acao_esperada, true, "cortesia: responder sozinho passa");
assert.equal(av("p_cortesia").aguarda_indicar, null);
assert.equal(av("p_aberta").rubrica.pergunta_fechada, false, "pergunta aberta reprova");
assert.equal(av("p_composta").rubrica.pergunta_fechada, false, "duas perguntas numa reprovam");
// F1267 · sem pendência, a promessa sai e o "responder" fica (a pendência seria o assunto); com pendência, vira equipe
assert.equal(av("p_promete").acao, "responder", "responder sem pendência perde a promessa");
assert.equal(av("p_promete").resposta_ao_cliente, "Recebemos a sua mensagem.");
assert.equal(av("p_promete_pend").acao, "equipe", "responder com pendência e promessa vira equipe");
assert.equal(av("p_sem_motivo").resposta_ao_cliente, "", "urgente sem motivo cai no F893");
assert.equal(av("p_sem_motivo").rubrica.silencio_f893, true);
assert.equal(av("p_golpe").resposta_ao_cliente, "Não pedimos PIX.", "o golpe responde");
assert.equal(av("p_golpe").rubrica.silencio_f893, true, "o golpe que responde não reprova o silencio_f893");
fs.rmSync(tmp, { recursive: true, force: true });
console.log("harness_ia: ok");
