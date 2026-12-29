// O banco simulado aceita qualquer coluna; o Supabase recusa. Este módulo põe no simulado as recusas do banco real
// (coluna ou tabela inexistente, campo obrigatório vazio, valor fora da lista, tipo errado), a partir do esquema.json
// (só metadados: nomes de colunas, tipos e listas de valores; nenhum dado).
const ESQ = require("./esquema.json");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function valorErrado(tipo, v) {
  if (v === null || v === undefined) return "";
  if (tipo === "uuid") return UUID.test(v) ? "" : "uuid inválido";
  if (tipo === "date") return /^\d{4}-\d{2}-\d{2}/.test(v) && !isNaN(new Date(String(v).slice(0, 10))) ? "" : "data inválida";
  if (tipo === "timestamptz") return isNaN(new Date(v)) ? "data e hora inválidas" : "";
  if (/^(int|numeric)/.test(tipo)) return v === "" || isNaN(Number(v)) || (/^int/.test(tipo) && !Number.isInteger(Number(v))) ? "número inválido" : "";
  if (tipo === "bool") return typeof v === "boolean" || /^(true|false)$/.test(v) ? "" : "lógico inválido";
  if (tipo === "time") return /^\d\d:\d\d/.test(v) ? "" : "hora inválida";
  return "";
}
function errosDaLinha(tab, linha, novo) {
  const t = ESQ[tab]; if (!t) return [`tabela ${tab} não existe`];
  const out = [];
  for (const [c, v] of Object.entries(linha)) {
    const tp = t.cols[c];
    if (!tp) { out.push(`${tab}.${c} não existe`); continue; }
    if (/[!*]$/.test(tp) && v === null) out.push(`${tab}.${c} não aceita vazio`);
    const e = valorErrado(tp.replace(/[!*]$/, ""), v); if (e) out.push(`${tab}.${c}: ${e} (${String(v).slice(0, 30)})`);
  }
  if (novo) for (const [c, tp] of Object.entries(t.cols)) if (/!$/.test(tp) && linha[c] === undefined) out.push(`${tab}.${c} obrigatório`);
  for (const [c, vals] of t.checks) if (linha[c] !== undefined && linha[c] !== null && !vals.includes(linha[c])) out.push(`${tab}.${c}: valor fora da lista (${linha[c]})`);
  return out;
}
// divide "a,b(c,d),e" nas vírgulas de fora dos parênteses
function topo(s) { const out = []; let n = 0, a = ""; for (const ch of s) { if (ch === "(") n++; if (ch === ")") n--; if (ch === "," && !n) { out.push(a); a = ""; } else a += ch; } if (a) out.push(a); return out; }
function errosDaConsulta(tab, params) {
  const t = ESQ[tab]; if (!t) return [`tabela ${tab} não existe`];
  const out = [], col = (tb, c) => { c = c.replace(/^[a-z_0-9]+:(?!:)/, "").replace(/(->|::).*$/, "").trim(); if (c && c !== "*" && ESQ[tb] && !ESQ[tb].cols[c]) out.push(`${tb}.${c} não existe`); };
  const sel = (tb, s) => topo(s).forEach(x => { const m = /^(?:[\w]+:)?(\w+)(?:!\w+)*\((.*)\)$/.exec(x.trim()); if (!m) return col(tb, x); if (ESQ[m[1]]) sel(m[1], m[2]); else if (!ESQ[tb].cols[m[1]]) out.push(`${m[1]} não existe`); });
  const log = s => topo(s.replace(/^\(|\)$/g, "")).forEach(x => { const m = /^(?:not\.)?(and|or)(\(.*\))$/.exec(x); if (m) log(m[2]); else col(tab, x.split(".")[0]); });
  for (const [k, v] of params) {
    if (k === "select") sel(tab, v); else if (k === "order") v.split(",").forEach(x => col(tab, x.split(".")[0]));
    else if (k === "on_conflict" || k === "columns") v.split(",").forEach(x => col(tab, x));
    else if (k === "or" || k === "and") log(v); else if (["limit", "offset"].includes(k)) continue;
    else { const [tb, c] = k.includes(".") ? k.split(".") : [tab, k]; col(tb, c);
      const tp = ((ESQ[tb] || { cols: {} }).cols[c] || "").replace(/[!*]$/, ""), m = /^(?:not\.)?(?:eq|neq|gt|gte|lt|lte)\.(.*)$/.exec(v); if (m && tp && !/->/.test(c)) { const e = valorErrado(tp, m[1]); if (e) out.push(`filtro ${tb}.${c}: ${e} (${m[1].slice(0, 30)})`); } }
  }
  return out;
}
// liga as recusas ao banco simulado; cada uma vai a banco.recusas. banco.falhar = true recusa toda gravação (500).
function comEsquema(banco) {
  const velho = banco.responder.bind(banco); banco.recusas = []; banco.tentadas = 0;
  banco.responder = (metodo, url, cab, corpoTxt) => {
    const u = new URL(url), m = /^\/rest\/v1\/([a-z0-9_]+)$/.exec(u.pathname), grava = !/^(GET|HEAD)$/.test(metodo) && /^\/(rest|storage)\//.test(u.pathname) && !/\/sign\/|erros_tela/.test(u.pathname);
    if (grava) { banco.tentadas++; if (banco.falhar) return { status: 500, contentType: "application/json", body: '{"message":"falha simulada"}' }; }
    if (m) {
      const er = errosDaConsulta(m[1], [...u.searchParams]);
      if (/^(POST|PATCH)$/.test(metodo) && corpoTxt) { let c; try { c = JSON.parse(corpoTxt); } catch (e) { c = null; }
        for (const l of [].concat(c || [])) er.push(...errosDaLinha(m[1], l, metodo === "POST" && !/merge-duplicates/.test(cab.prefer || ""))); }
      if (er.length) { banco.recusas.push({ metodo, tab: m[1], er: [...new Set(er)], url: u.search.slice(0, 200) });
        return { status: 400, contentType: "application/json", body: JSON.stringify({ code: "PGRST204", message: [...new Set(er)].join("; ") }) }; }
    }
    return velho(metodo, url, cab, corpoTxt);
  };
  return banco;
}
module.exports = { comEsquema, errosDaLinha, ESQ };
