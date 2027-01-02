// F1624 · frases difíceis da perícia, do leitor (To Do e ficha) ao veredito do Claude. Não usa a API nem o banco: o Claude
// responde pela assinatura (claude -p), com o mesmo prompt, esquema e conferência da Edge Function evento_conferir.
// node --experimental-strip-types crm/fase2/testes/pericia_frases.mjs [--leitor] [texto do nome]
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import os from "node:os";
import { execFile, execFileSync } from "node:child_process";
const AQUI = import.meta.dirname, RAIZ = path.join(AQUI, "..", "..", "..");
const { prompt, conferir, ESQUEMA, MODELO } = await import("../evento_conferir/index.ts");
const HOJE = "2027-01-02", so = process.argv.slice(2).filter((a) => a !== "--leitor")[0], soLeitor = process.argv.includes("--leitor");
const casos = JSON.parse(fs.readFileSync(path.join(AQUI, "pericia_frases.json"))).filter((c) => !so || c[0].includes(so));

// leitor do To Do
const py = JSON.parse(execFileSync("python3", ["-c", `
import sys, json, datetime; sys.path.insert(0, "crm"); import sync_todo as s
print(json.dumps([[[ [e["tipo"], e["data"], e["hora"], e["trecho"]] for e in s.eventos_de(t, datetime.date(2027, 1, 2))] for t in c[1]] for c in json.load(sys.stdin)]))`],
  { cwd: RAIZ, input: JSON.stringify(casos) }));
// leitor da ficha
const fonte = fs.readFileSync(path.join(RAIZ, "crm/fase2/src/js/33-ficha.js"), "utf8");
const corte = fonte.slice(fonte.indexOf("const EV_TIPO"), fonte.indexOf("// ── DCB: a data em que"));
async function ficha(t) {
  const fora = [], ctx = { D: { eventos: [], eventosConferir: [] }, hoje: () => HOJE, tipoEv: (x) => x, dataSP: (d) => d.slice(0, 10), fora,
    api: async (_, o) => { const e = JSON.parse(o.body); if (isNaN(new Date(e.data_hora))) throw 0; fora.push([e.tipo, e.data_hora.slice(0, 10), e.data_hora.slice(11, 16), e.obs]); return [e]; } };
  vm.createContext(ctx); await vm.runInContext(`${corte};extrairEvento`, ctx)(t, "k"); return fora;
}
const br = (d) => d.split("-").reverse().join("/");
const claude = (p) => new Promise((ok, no) => { const f = execFile("claude", ["-p", "--model", MODELO, "--effort", "medium", "--output-format", "json", "--tools", "", "--strict-mcp-config",
  "--setting-sources", "", "--disable-slash-commands", "--no-session-persistence", "--system-prompt", "Responda no esquema pedido.", "--json-schema", JSON.stringify(ESQUEMA)],
  { cwd: os.tmpdir(), timeout: 120000, maxBuffer: 1e7 }, (e, s) => { try { const d = JSON.parse(s); ok(d.structured_output || JSON.parse(d.result)); } catch { no(e || new Error(s.slice(0, 300))); } }); f.stdin.end(p); });

let falhas = 0;
async function um([nome, notas, espera], i) {
  const lidos = new Map();
  for (const [k, t] of notas.entries()) for (const [orig, l] of [["todo", py[i][k]], ["ficha", await ficha(t)]]) for (const [tipo, data, hora, trecho] of l) {
    const h = hora || "00:00", ch = `${tipo} ${data}`, a = lidos.get(ch);
    if (data >= HOJE) lidos.set(ch, { tipo, data, hora: a && a.hora !== "00:00" ? a.hora : h, trecho, de: [...new Set([...(a?.de || []), orig])] });
  }
  const regs = notas.map((t, k) => ({ criado_em: `2027-01-0${k + 1}T12:00:00Z`, origem: "app", texto: t })), fim = [], ditos = [];
  for (const e of lidos.values()) {
    if (soLeitor) { fim.push(`${e.tipo} ${e.data} ${e.hora}`); ditos.push(e.de.join("+")); continue; }
    const c = { tipo: e.tipo, data: br(e.data), hora: e.hora === "00:00" ? null : e.hora, trecho: e.trecho, hoje: br(HOJE), registros: regs, outros: [] };
    const p = await claude(prompt(c)), v = conferir(c, p);
    ditos.push(`${e.tipo} ${e.data} ${e.hora} [${e.de.join("+")}] ${v.veredito} ${v.hora}: ${v.motivo} «${p.veredito}: ${p.trecho}»`);
    if (v.veredito === "agendada") fim.push(`${e.tipo} ${e.data} ${v.hora || e.hora}`);
  }
  const falsos = fim.filter((x) => !espera.includes(x)), faltam = espera.filter((x) => !fim.includes(x)), bom = !faltam.length && !(falsos.length && !soLeitor);
  if (!bom) falhas++;
  console.log(`${bom ? "PASSOU" : "FALHOU"}  ${nome}${falsos.length ? ` · a mais: ${falsos}` : ""}${faltam.length ? ` · falta: ${faltam}` : ""}${bom ? "" : `\n        ${ditos.join("\n        ")}`}`);
}
const fila = casos.map((c, i) => [c, i]);
await Promise.all(Array.from({ length: 6 }, async () => { for (let x; (x = fila.shift());) await um(...x); }));
console.log(`${casos.length - falhas}/${casos.length} frases certas`);
process.exit(falhas ? 1 : 0);
