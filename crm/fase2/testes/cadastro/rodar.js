// Corredor da suíte de tela.
//
// Cada prova desta pasta é um programa solto: sobe um servidor numa porta
// qualquer, abre o Chromium, finge o Supabase com `page.route` e sai com
// código 1 se alguma asserção falhou. Isso é ótimo para depurar uma prova
// isolada e péssimo para conferir as 59 antes de publicar — ninguém roda 59
// comandos na mão, e foi por isso que a suíte existiu semanas sem nunca ter
// rodado inteira.
//
//     node crm/fase2/testes/cadastro/rodar.js           # todas
//     node crm/fase2/testes/cadastro/rodar.js fluxo     # só as que casam
//     node crm/fase2/testes/cadastro/rodar.js -j1       # uma por vez
//
// A CÓPIA DO APP: cada prova serve `app.html` da PRÓPRIA pasta. O arquivo de
// trabalho é `crm/fase2/app.html`, então o corredor copia antes de começar —
// é o passo que garante que a suíte fala do app de agora, e não de uma cópia
// esquecida de duas semanas atrás. A cópia é descartável e está no .gitignore.
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const AQUI = __dirname;
// APP_HTML: rodar a suíte de uma cópia da pasta (fora do repositório, com um
// node_modules emprestado) sem perder o app de agora
const APP = process.env.APP_HTML || path.join(AQUI, "..", "..", "app.html");
const COPIA = path.join(AQUI, "app.html");

// não são provas: uma exporta as fixturas, a outra o PDF falso, e este
// arquivo é o próprio corredor
// F666 · o quadro de Prazos saiu do Caso: as provas que só conferiam o quadro ficam aposentadas
// f621.js aposentada pela F1003: o Responder saiu do cartão do Escritório (pedido do Paulo, 02.12.2026)
// f669.js aposentada pela F1099: a mini agenda e o Próximo passo saíram do caso (pedido do Paulo, 05.12.2026)
// f567.js aposentada pela F1102: o resumo do pedido virou texto corrido gerado pela IA (pedido do Paulo, 06.12.2026)
const APOSENTADAS = ["acao84.js","f241.js","f245.js","f247.js","f291.js","f333.js","f388.js","f504.js","f567.js","f621.js","f669.js","linha102.js","natureza87.js","prazo85.js","prazo168.js"];
const NAO_SAO_PROVAS = new Set([...APOSENTADAS, "req-harness.js", "fixturas.js", "fixt-pdf.js", "rodar.js", "agendagas.js", "acesso-colab.js", "f303-comum.js"]);

// teto por prova. As mais pesadas (desempenho.js pinta 7.000 tarefas) levam
// perto de um minuto; acima disso é travamento, não lentidão.
const TETO_MS = Number(process.env.TETO_MS || 180000);

const args = process.argv.slice(2);
const paralelas = Number((args.find(a => /^-j\d+$/.test(a)) || "").slice(2))
  || Number(process.env.PARALELAS) || Math.min(4, os.cpus().length);
const filtros = args.filter(a => !a.startsWith("-"));

// tempos.json: segundos de cada prova na CI. Serve para dividir a suíte entre as máquinas por tempo, e não por nome,
// e para começar pelas longas (a prova longa que fica para o fim segura a máquina sozinha). Prova nova vale 15 s.
let TEMPOS = {};
try { TEMPOS = JSON.parse(fs.readFileSync(path.join(AQUI, "tempos.json"), "utf8")); } catch (e) {}
const tempo = f => TEMPOS[f] || 15;

function provas() {
  const lista = fs.readdirSync(AQUI)
    .filter(f => f.endsWith(".js") && !NAO_SAO_PROVAS.has(f))
    .filter(f => !filtros.length || filtros.some(q => f.includes(q)))
    .sort((a, b) => tempo(b) - tempo(a) || a.localeCompare(b));
  // FATIA=i/n: a CI divide a suíte em n máquinas; cada prova, da mais longa à mais curta, vai à máquina menos carregada
  const m = /^(\d+)\/(\d+)$/.exec(process.env.FATIA || "");
  if (!m) return lista;
  const carga = Array(+m[2]).fill(0), minha = [];
  for (const f of lista) {
    const i = carga.indexOf(Math.min(...carga));
    carga[i] += tempo(f);
    if (i === +m[1] - 1) minha.push(f);
  }
  return minha;
}

function rodar(arquivo) {
  return new Promise(resolve => {
    const t0 = Date.now();
    const p = spawn(process.execPath, [path.join(AQUI, arquivo)],
      { cwd: AQUI, env: process.env });
    let saida = "";
    p.stdout.on("data", d => (saida += d));
    p.stderr.on("data", d => (saida += d));
    const relogio = setTimeout(() => { estourou = true; p.kill("SIGKILL"); }, TETO_MS);
    let estourou = false;
    p.on("close", codigo => {
      clearTimeout(relogio);
      resolve({ arquivo, ok: codigo === 0 && !estourou, estourou,
                seg: ((Date.now() - t0) / 1000).toFixed(1), saida });
    });
  });
}

// A última linha útil de cada prova é o placar dela ("7/7 passaram"). Puxar
// isso para o resumo evita que o verde do corredor esconda uma prova que
// passou por pouco.
function placar(saida) {
  const l = saida.split("\n").map(s => s.trim())
    .filter(s => /\d+\/\d+ passaram|pictograma|nenhum|PASSOU|FALHOU/.test(s));
  const m = saida.match(/(\d+\/\d+ passaram)/g);
  return m ? m[m.length - 1] : (l[l.length - 1] || "").slice(0, 60);
}

async function main() {
  if (!fs.existsSync(APP)) {
    console.error(`não achei ${APP} — o corredor roda a partir do repositório.`);
    process.exit(2);
  }
  fs.copyFileSync(APP, COPIA);
  const lista = provas();
  if (!lista.length) { console.error("nenhuma prova casou com o filtro."); process.exit(2); }

  const versao = (fs.readFileSync(APP, "utf8").match(/versão (\d+\.\d+)/) || [])[1] || "?";
  console.log(`suíte de tela · ${lista.length} prova(s) · app ${versao} · `
            + `${paralelas} em paralelo\n`);

  const fila = lista.slice();
  const feitos = [];
  await Promise.all(Array.from({ length: paralelas }, async () => {
    while (fila.length) {
      const r = await rodar(fila.shift());
      feitos.push(r);
      const selo = r.estourou ? "ESTOUROU" : r.ok ? "ok      " : "FALHOU  ";
      console.log(`${selo} ${r.arquivo.padEnd(22)} ${String(r.seg).padStart(5)}s  ${placar(r.saida)}`);
    }
  }));

  // F1438 · prova que falhou roda de novo, sozinha, uma vez: com a máquina livre, a que oscila por
  // carga (f1162, f1348, f403) passa e fica marcada como instável; a falha real falha duas vezes
  const instaveis = [];
  for (const r of feitos.filter(r => !r.ok && !r.estourou)) {
    const de_novo = await rodar(r.arquivo);
    console.log(`${de_novo.ok ? "ok (2ª) " : "FALHOU 2"} ${r.arquivo.padEnd(22)} ${String(de_novo.seg).padStart(5)}s  ${placar(de_novo.saida)}`);
    if (de_novo.ok) { instaveis.push(r.arquivo); Object.assign(r, { ok: true }); }
    else Object.assign(r, { saida: de_novo.saida });
  }
  if (process.env.GITHUB_ACTIONS) for (const a of instaveis) console.log(`::warning title=${a} (instável)::falhou na rodada paralela e passou sozinha`);
  const ruins = feitos.filter(r => !r.ok);
  for (const r of ruins) {
    console.log(`\n───── ${r.arquivo} ${r.estourou ? `(estourou o teto de ${TETO_MS / 1000}s)` : ""}`);
    console.log(r.saida.split("\n").slice(-30).join("\n").trimEnd());
  }
  // na CI, cada prova que falhou vira anotação do GitHub: o nome e a primeira
  // falha aparecem na página da rodada, sem baixar o log
  if (process.env.GITHUB_ACTIONS) for (const r of ruins) {
    const falha = (r.saida.split("\n").filter(l => /FALHOU|FALHA|Error|✘/.test(l)).slice(0, 3).join(" · ") || placar(r.saida)).trim().slice(0, 400);
    console.log(`::error title=${r.arquivo}${r.estourou ? " (estourou)" : ""}::${falha.replace(/%/g, "%25").replace(/\r?\n/g, " ")}`);
  }
  // TEMPOS_SAIDA=arquivo: grava os tempos desta rodada (para atualizar o tempos.json)
  if (process.env.TEMPOS_SAIDA) fs.writeFileSync(process.env.TEMPOS_SAIDA, JSON.stringify(Object.fromEntries(feitos.map(r => [r.arquivo, Math.round(+r.seg)]))));
  if (instaveis.length) console.log(`\ninstáveis (passaram na 2ª): ${instaveis.join(", ")}`);
  console.log(`\n${feitos.length - ruins.length}/${feitos.length} provas passaram`
            + (ruins.length ? `  —  ${ruins.map(r => r.arquivo).join(", ")}` : ""));
  process.exit(ruins.length ? 1 : 0);
}

main();
