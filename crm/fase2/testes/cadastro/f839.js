// F839 · paleta única, camadas nomeadas e espaçamento em passos: a folha de estilo não declara cor literal fora da paleta
// (variáveis --p-* e de tema), camada sem nome nem espaçamento ímpar. Uso: node f839.js
const fs = require("fs"), path = require("path");
const css = ["base.css", "tema-v10.css"].map(f => { const t = fs.readFileSync(path.join(__dirname, "../../src/css", f), "utf8"); return t.slice(0, t.lastIndexOf("</style>")); }).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
const provas = [
  ["nenhuma cor literal fora da paleta", /(?<![\w-])(?!--)[a-z][a-z-]*\s*:[^;{}]*#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])(?=[^;{}]*[;}])/g],
  ["nenhuma camada sem nome", /z-index:\s*[1-9]\d*\s*[;}!]/g],
  ["nenhum espaçamento ímpar acima de 1px", /(?<![\w-])(?:gap|row-gap|column-gap|padding|margin)(?:-(?:top|right|bottom|left))?:(?:(?![;{}(]).)*?(?<![\d.\w-])\d*[13579]px(?<!(?<![\d.])1px)/g],
];
let falhas = 0;
// F1293b · regra acrescentada depois do </style></head> do tema-v10.css aparece como texto no topo do CRM
const fimTema = fs.readFileSync(path.join(__dirname, "../../src/css/tema-v10.css"), "utf8").trimEnd();
if (!fimTema.endsWith("</style>\n</head>")) falhas++;
console.log((fimTema.endsWith("</style>\n</head>") ? "PASSOU  " : "FALHOU  ") + "tema-v10.css termina em </style></head>");
for (const [nome, re] of provas) { const a = css.match(re) || []; if (a.length) falhas++;
  console.log((a.length ? "FALHOU  " : "PASSOU  ") + nome + (a.length ? `: ${a.length}, ex. ` + a.slice(0, 4).join(" | ").slice(0, 300) : "")); }
// F1335 · regra das pontas (pedido do Paulo, 16.12.2026): toda pílula (999px ou raio = altura ÷ 2) com preenchimento lateral entra no bloco --ponta-k
// (texto na ponta: escrito + 0,1073 × altura; ícone na ponta: (altura − ícone) / 2). Exceções: avatar quadrado na ponta e moldura de grupo.
{ const EXC = new Set(['html[data-tema="v10"] .v10-conta', "#ver-nivel-faixa"]);
  const limpo = css.replace(/\/\*[\s\S]*?\*\//g, ""), regras = [...limpo.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const sel = x => x.trim().replace(/\s+/g, " "), bloco = new Set();
  for (const [, s, b] of regras) if (/ponta-k/.test(b)) s.split(",").forEach(x => bloco.add(sel(x)));
  const fora = [];
  for (const [, s, b] of regras) {
    const alt = b.match(/(?:^|;)\s*height:\s*(\d+(?:\.\d+)?)px/), raio = b.match(/border-radius:\s*(\d+(?:\.\d+)?)px\s*(?:;|$)/);
    if (!/border-radius:\s*999px/.test(b) && !(alt && raio && +raio[1] >= +alt[1] / 2)) continue;   // 999px ou raio literal = altura ÷ 2
    const m = b.match(/padding:\s*([^;]+)/); if (!m || /calc/.test(m[1])) continue;
    const v = m[1].trim().split(/\s+/), h = v[1] || v[0]; if (/^0(px)?$/.test(h)) continue;
    s.split(",").map(sel).filter(x => !bloco.has(x) && !EXC.has(x)).forEach(x => fora.push(x));
  }
  if (fora.length) falhas++;
  console.log((fora.length ? "FALHOU  " : "PASSOU  ") + "toda pílula segue a regra das pontas (F1335)" + (fora.length ? ": " + fora.join(" | ") : ""));
}
process.exit(falhas ? 1 : 0);
