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
import { promptPlantao, esquemaPlantao, pendenciaDe, caiNoF893, ACOES, semPromessaSolta, semEspera, semFerias, ehGolpe, urgenteComMotivo, humanoHaPouco } from "../../zap_plantao/index.ts";
import { promptIndicar, guardarNumeros, devolverNumeros, transcricao, nomeComSexo, linhaDoCaso, primeiroNome,
  conferirIndicacao, colegasNaConversa, marcasErradas, avisosIndicacao, fatoDe, comSaudacao, saudacaoCerta, RX_CONSEQ } from "../../zap_assistente/index.ts";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const CASOS = process.env.CASOS_IA || path.join(AQUI, "casos_ia");   // CASOS_IA: casos reais fora do repositório
const [modo, dir] = process.argv.slice(2);
if (!["--saida", "--avaliar"].includes(modo) || !dir) {
  console.error("uso: harness_ia.mjs --saida <dir> | --avaliar <dir>"); process.exit(2);
}
const casos = fs.readdirSync(CASOS).filter((f) => f.endsWith(".json") && !f.startsWith("_")).sort()   // _lista.json não é caso
  .map((f) => ({ nome: f.replace(/\.json$/, ""), ...JSON.parse(fs.readFileSync(path.join(CASOS, f), "utf8")) }));

function montar(c) {
  if (c.tipo === "plantao") {
    const x = { ...c.contexto, perguntaPronta: true };
    return { prompt: promptPlantao(x), esquema: esquemaPlantao(true) };
  }
  const { sem } = guardarNumeros(c.indicacao);
  return { prompt: promptIndicar(nomeComSexo(c.cliente), (c.casos || []).map(linhaDoCaso), transcricao(c.mensagens || []), sem,
    { contato: c.contato || "", indicou: c.indicou || "" }),   // F1267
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
    ({ acao, r: resp } = semPromessaSolta(acao, resp, { ...c.contexto, perguntaPronta: true }));   // F1266 · F1267 · como o servidor
    ({ acao, r: resp } = semEspera(acao, resp));   // F1283
    resp = urgenteComMotivo(acao, resp, c.contexto?.mensagens || []);   // F1268 · como o servidor
    const sf = semFerias(String(resp.resposta || ""), String(resp.advogado || ""), c.contexto?.ferias);   // F1267 · F819 como o servidor
    resp = { ...resp, resposta: sf.texto, advogado: sf.advogado };
    const silencio = caiNoF893(acao, resp, c.contexto || {});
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
      silencio_f893: acao !== "equipe" || silencio || resp.urgente === true || ehGolpe({ ...resp, acao }, c.contexto?.mensagens || []),
    };
    // F1265 · com a pergunta pronta o servidor guarda a pendência de toda ação "equipe" (também a urgente, que responde)
    return { acao, advogado: resp.advogado, resposta_ao_cliente: silencio ? "" : String(resp.resposta || ""), aguarda_indicar: acao === "equipe" ? pend : null, rubrica };
  }
  const { nums } = guardarNumeros(c.indicacao);
  const bruto = String(resp.texto ?? resp.resposta?.texto ?? "");   // F1265 · aceita o formato antigo {resposta:{texto}}
  const marcas = marcasErradas(bruto, nums.length);
  const pronto = devolverNumeros(bruto, nums);
  const cfr = conferirIndicacao(pronto, c.indicacao, { nomes: [...String(c.cliente?.nome || "").split(/\s+/), ...String(c.contato || "").split(/\s+/), primeiroNome(c.indicou), ...colegasNaConversa(c.colegas || [], c.mensagens || [])].filter(Boolean), indicou: primeiroNome(c.indicou) });   // como o servidor (F1270: sem os colegas)
  const avisos = avisosIndicacao(c.campos, c.andamentos || [], agora);
  const fato = fatoDe(c.campos, agora);
  const texto = c.saudar ? comSaudacao(pronto, primeiroNome(c.cliente?.nome), agora) : saudacaoCerta(pronto, agora);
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
  process.exit(ruins ? 1 : 0);
}
