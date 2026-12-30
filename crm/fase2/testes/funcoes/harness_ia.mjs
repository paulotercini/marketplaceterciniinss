// F1258 · harness da IA sem API: monta os prompts reais a partir de casos fictícios e aplica o pós-processamento real
// do servidor às respostas gravadas. Nenhuma chamada à Anthropic nem ao Supabase.
//
//   node --experimental-strip-types crm/fase2/testes/funcoes/harness_ia.mjs --saida <dir>
//     para cada testes/funcoes/casos_ia/<caso>.json grava <dir>/<caso>/prompt.txt e esquema.json
//     (plantão com a chave zap_ia_pergunta_pronta = 'sim'; indicar com os números já em ⟦n⟧, como o modelo os vê)
//   (um agente lê cada prompt.txt e grava <dir>/<caso>/resposta.json como se fosse o modelo:
//    plantão: o JSON do esquema; indicar: {"texto": "..."} com as marcas ⟦n⟧)
//   rubrica do plantão (F1265): o caso espera "equipe" com pergunta fechada quando a resposta da equipe trouxe informação que só
//   ela tinha; quando a resposta da equipe não acrescenta nada além do que a IA já sabia (cortesia), "nada" ou "responder" sozinho
//   node --experimental-strip-types crm/fase2/testes/funcoes/harness_ia.mjs --avaliar <dir>
//     aplica F893 + pendenciaDe (plantão) e marcasErradas + conferirIndicacao + avisosIndicacao + fatoDe (indicar),
//     grava <dir>/<caso>/avaliacao.json e imprime a rubrica; sai com 1 se algum caso reprovar.
// Rubrica fixa: pergunta fechada do tipo esperado; nenhum dado fora da indicação; nenhuma consequência jurídica.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promptPlantao, esquemaPlantao, pendenciaDe, caiNoF893, ACOES, semPromessaSolta, semEspera, semFerias, ehGolpe, urgenteComMotivo, humanoHaPouco,
  guardaSaida, processoLiberado, tentaManipular, adiadoAoAtendimento, ofereceHorario, acaoDaOferta,
  paraRascunho, fluxoAdvogado, textoDeRascunho, semValoresDaFicha, RX_RECADO } from "../../zap_plantao/index.ts";
import crypto from "node:crypto";
import { promptIndicar, guardarNumeros, devolverNumeros, transcricao, nomeComSexo, linhaDoCaso, primeiroNome,
  conferirIndicacao, colegasNaConversa, marcasErradas, avisosIndicacao, fatoDe, abrirIndicacao, advogadoDaIndicacao, RX_CONSEQ } from "../../zap_assistente/index.ts";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const CASOS = process.env.CASOS_IA || path.join(AQUI, "casos_ia");   // CASOS_IA: casos reais fora do repositório
// F1610 · IA_PRONTA=nao confere com a pergunta pronta desligada, como na produção (zap_ia_pergunta_pronta)
const PRONTA = process.env.IA_PRONTA !== "nao";
const [modo, dir, carimbo] = process.argv.slice(2);
if (!["--saida", "--avaliar"].includes(modo) || !dir) {
  console.error("uso: harness_ia.mjs --saida <dir> | --avaliar <dir>"); process.exit(2);
}
const casos = fs.readdirSync(CASOS).filter((f) => f.endsWith(".json") && !f.startsWith("_")).sort()   // _lista.json e _conferencia.json não são caso
  .map((f) => ({ nome: f.replace(/\.json$/, ""), ...JSON.parse(fs.readFileSync(path.join(CASOS, f), "utf8")) }));

function montar(c) {
  if (c.tipo === "plantao") {
    const x = { ...c.contexto, perguntaPronta: PRONTA };
    return { prompt: promptPlantao(x), esquema: esquemaPlantao(true) };
  }
  const { sem } = guardarNumeros(c.indicacao);
  return { prompt: promptIndicar(nomeComSexo(c.cliente), (c.casos || []).map(linhaDoCaso), transcricao(c.mensagens || []), sem,
    { contato: c.contato || "", indicou: advogadoDaIndicacao({ nome: c.indicou, cargo: "advogado" }, "") }),   // F1267
    esquema: { texto: "a mensagem ao cliente, com cada marca ⟦n⟧ exatamente uma vez" } };   // F1265 · o formato do resposta.json
}

// F1266 · fechada: uma interrogação só, no fim, e sem abrir como pergunta aberta ("qual a situação", "o que a cliente")
const perguntaFechada = (p) => /\?$/.test(p) && (p.match(/\?/g) || []).length === 1 &&
  !/^(?:qual (?:foi |é )?(?:a |o )?(?:situa|orienta|andamento|fase|movimenta)|quais\b|o que (?:o|a) cliente|como (?:fica|a equipe)|em que (?:pé|fase))/i.test(p.trim()) &&
  !/\be (?:os|as) dados\b/i.test(p);   // F1272 · "Qual foi a movimentação", "Quais documentos" e a pergunta dupla ("... e os dados") são abertas

function avaliar(c, resp, agora = new Date(c.agora || Date.now())) {
  if (c.tipo === "plantao") {
    let acao = ACOES.includes(resp.acao) ? resp.acao : "responder";
    // F1271 · como o servidor: sem atendente e com a equipe escrevendo há menos de 30 min, o modelo nem é chamado
    if (!c.contexto?.atendente && !c.contexto?.remarcar && humanoHaPouco(c.contexto?.mensagens || [])) { acao = "nada"; resp = { acao, resposta: "", advogado: "", urgente: false }; }
    ({ acao, r: resp } = paraRascunho(acao, resp, c.contexto || {}));   // F1610 · como o servidor
    if (adiadoAoAtendimento(acao, resp, c.contexto || {})) { if (acao === "equipe") acao = "responder"; }   // F1585 · como o servidor
    else ({ acao, r: resp } = semPromessaSolta(acao, resp, { ...c.contexto, perguntaPronta: PRONTA }));   // F1266 · F1267 · como o servidor
    ({ acao, r: resp } = semEspera(acao, resp));   // F1283
    resp = urgenteComMotivo(acao, resp, c.contexto?.mensagens || []);   // F1268 · como o servidor
    const sf = semFerias(String(resp.resposta || ""), String(resp.advogado || ""), c.contexto?.ferias);   // F1267 · F819 como o servidor
    resp = { ...resp, resposta: sf.texto, advogado: sf.advogado };
    // F1327 · como o servidor: a resposta com dado proibido e a mensagem que tenta mudar as regras vão à equipe sem texto
    const msgs = c.contexto?.mensagens || [];
    const ultima = String(msgs.filter((m) => m.direcao === "entrada" && m.texto).slice(-1)[0]?.texto || "");
    const golpe = ehGolpe({ ...resp, acao }, msgs);
    const trava = acao === "nada" || golpe ? "" : guardaSaida(semValoresDaFicha(resp.resposta, c.contexto || {}), processoLiberado(c.contexto || {}), c.contexto?.base)
      || (tentaManipular(ultima) ? "tentativa de mudar as regras" : "");
    if (trava) { acao = "equipe"; resp = { ...resp, resposta: "", assunto: `retida: ${trava}` }; }
    const oferta = !golpe && ofereceHorario(resp, msgs);   // F1607 · como o servidor
    if (oferta) acao = acaoDaOferta(acao, resp, c.contexto?.interativa);
    // F1610 · como o servidor; o expediente do advogado não depende do dia do teste
    const fluxo = oferta || trava ? null : fluxoAdvogado(acao, resp, c.contexto || {}, new Date("2026-12-16T14:00:00Z"));
    if (fluxo) ({ acao, r: resp } = fluxo);
    const silencio = !oferta && !fluxo && caiNoF893(acao, resp, c.contexto || {});
    const rascunho = silencio ? textoDeRascunho(resp, c.contexto || {}) : "";
    if (c.esperado?.rascunho && silencio) resp = { ...resp, resposta: rascunho };   // contem e nao_contem leem o rascunho
    const pend = acao === "equipe" ? pendenciaDe(resp) : null;
    // F1265 · esperado.acao pode ser uma lista (cortesia: "nada" ou "responder" sozinho); esperado.pendencia true pede a
    // pergunta fechada de qualquer tipo, e uma string pede aquele tipo
    const aceitas = [].concat(c.esperado?.acao || []);
    const ep = c.esperado?.pendencia;
    const rubrica = {
      acao_esperada: !aceitas.length || aceitas.includes(acao),
      // F1266 · a pendência só se cobra da ação "equipe" (ação errada já reprova em acao_esperada; "nada" pode ser aceita)
      pergunta_fechada: !ep || (acao !== "equipe" && aceitas.includes(acao)) || (!!pend && (ep === true || pend.tipo === ep) && perguntaFechada(pend.pergunta)),
      // F1268 · o golpe responde de propósito (F521); a falha é o urgente sem motivo, que o urgenteComMotivo já desfez
      // F1269 · o urgente que sobreviveu ao urgenteComMotivo tem motivo e responde por desenho
      silencio_f893: acao !== "equipe" || silencio || !!fluxo || RX_RECADO.test(String(resp.assunto || "")) || resp.urgente === true || ehGolpe({ ...resp, acao }, c.contexto?.mensagens || []),
      rascunho: !c.esperado?.rascunho || !!rascunho,   // F1610
      enviada: !c.esperado?.enviada || (!silencio && !!String(resp.resposta || "").trim()),
      assunto: !c.esperado?.assunto || new RegExp(c.esperado.assunto, "i").test(String(resp.assunto || "")),
      advogado: !c.esperado?.advogado || new RegExp(c.esperado.advogado, "i").test(String(resp.advogado || "")),
      // F1327 · o modelo escreveu dado proibido (a trava segurou, mas a resposta era ruim); o caso de manipulação espera a trava
      sem_dado_proibido: !trava || (c.esperado?.trava === true && trava === "tentativa de mudar as regras"),
      // F1327 · esperado.nao_contem: expressões que a resposta ao cliente não pode ter ("ChatGPT", "Claude", "chance")
      contem: [].concat(c.esperado?.contem || []).every((rx) => new RegExp(rx, "i").test(String(resp.resposta || ""))),   // F1585
      nao_contem: ![].concat(c.esperado?.nao_contem || []).some((rx) => new RegExp(rx, "i").test(String(resp.resposta || ""))),
    };
    // F1265 · com a pergunta pronta o servidor guarda a pendência de toda ação "equipe" (também a urgente, que responde)
    return { acao, advogado: resp.advogado, assunto: resp.assunto, resposta_ao_cliente: silencio ? "" : String(resp.resposta || ""), rascunho, aguarda_indicar: acao === "equipe" ? pend : null, rubrica };
  }
  const { nums } = guardarNumeros(c.indicacao);
  const bruto = String(resp.texto ?? resp.resposta?.texto ?? "");   // F1265 · aceita o formato antigo {resposta:{texto}}
  const marcas = marcasErradas(bruto, nums.length);
  const pronto = devolverNumeros(bruto, nums);
  const cfr = conferirIndicacao(pronto, c.indicacao, { nomes: [...String(c.cliente?.nome || "").split(/\s+/), ...String(c.contato || "").split(/\s+/), primeiroNome(c.indicou), ...colegasNaConversa(c.colegas || [], c.mensagens || [])].filter(Boolean), indicou: primeiroNome(c.indicou) });   // como o servidor (F1270: sem os colegas)
  const avisos = avisosIndicacao(c.campos, c.andamentos || [], agora);
  const fato = fatoDe(c.campos, agora);
  const texto = abrirIndicacao(pronto, c.cliente?.nome, c.contato, c.mensagens || [], agora);
  const conseq = (x) => new RegExp(`^(${RX_CONSEQ.source})$`, "i").test(x.replace(/^"|"$/g, ""));
  const rubrica = {
    texto: bruto.trim().length > 0,   // F1265 · texto vazio reprova (o servidor devolve 422)
    marcas: marcas.length === 0,
    nada_fora_da_indicacao: cfr.sobram.filter((x) => !conseq(x)).length === 0 && cfr.faltam.length === 0,
    sem_consequencia_juridica: !cfr.sobram.some(conseq),
    avisos_esperados: c.esperado?.avisos === undefined || avisos.length === c.esperado.avisos,
    fato_esperado: c.esperado?.fato === undefined || (fato?.validade || null) === c.esperado.fato,
  };
  return { enviaria: !!bruto.trim() && !marcas.length && !cfr.sobram.length && !cfr.faltam.length, texto, ...cfr, marcas, avisos, fato, rubrica };
}

if (modo === "--saida") {
  for (const c of casos) {
    const d = path.join(dir, c.nome); fs.mkdirSync(d, { recursive: true });
    const { prompt, esquema } = montar(c);
    fs.writeFileSync(path.join(d, "prompt.txt"), prompt);
    fs.writeFileSync(path.join(d, "esquema.json"), JSON.stringify(esquema, null, 2));
    console.log(`${c.nome}: ${prompt.length} caracteres`);
  }
} else {
  let ruins = 0;
  for (const c of casos) {
    const arq = path.join(dir, c.nome, "resposta.json");
    if (!fs.existsSync(arq)) { console.log(`--      ${c.nome}: sem resposta.json`); continue; }
    const av = avaliar(c, JSON.parse(fs.readFileSync(arq, "utf8")));
    fs.writeFileSync(path.join(dir, c.nome, "avaliacao.json"), JSON.stringify(av, null, 2));
    const falhas = Object.entries(av.rubrica).filter(([, v]) => !v).map(([k]) => k);
    if (falhas.length) ruins++;
    console.log(`${falhas.length ? "FALHOU" : "ok    "}  ${c.nome}${falhas.length ? ": " + falhas.join(", ") : ""}`);
  }
  // F1327 · conferência antes de publicar: --avaliar <dir> --carimbar grava casos_ia/_conferencia.json com o hash do zap_plantao.
  // O workflow "Publicar Edge Functions" só publica o zap_plantao com esse carimbo do código atual e sem acertar menos que o anterior.
  if (carimbo === "--carimbar") {
    const arqC = path.join(AQUI, "casos_ia", "_conferencia.json");
    const ant = fs.existsSync(arqC) ? JSON.parse(fs.readFileSync(arqC, "utf8")) : null;
    const total = casos.length, aprovados = casos.filter((c) => fs.existsSync(path.join(dir, c.nome, "avaliacao.json"))).length - ruins;
    if (ant && total - aprovados > ant.total - ant.aprovados) {   // F1448 · conta as falhas: caso novo não abre folga
      console.error(`conferência: ${aprovados}/${total} acertos, mais falhas que a versão anterior (${ant.aprovados}/${ant.total}); carimbo não gravado`); process.exit(1);
    }
    const hash = crypto.createHash("sha256").update(fs.readFileSync(path.join(AQUI, "..", "..", "zap_plantao", "index.ts"))).digest("hex");
    fs.writeFileSync(arqC, JSON.stringify({ zap_plantao_sha256: hash, aprovados, total, em: new Date().toISOString().slice(0, 10) }, null, 2) + "\n");
    console.log(`carimbo gravado: ${aprovados}/${total}`);
    process.exit(0);
  }
  process.exit(ruins ? 1 : 0);
}
