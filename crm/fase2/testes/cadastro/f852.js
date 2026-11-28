// F852 · mesclarCampos: só as chaves que a tela mudou vão ao banco; o que outra pessoa gravou permanece.
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../../src/js/00-inicio.js"), "utf8");
const m = /function mesclarCampos\([\s\S]*?\n}\n/.exec(src);
if(!m){ console.log("FALHOU  mesclarCampos não encontrada"); process.exit(1); }
const mesclarCampos = new Function(m[0] + "return mesclarCampos;")();
const j = JSON.stringify; let ok = 0, tot = 0;
const conf = (nome, v) => { tot++; if(v) ok++; console.log((v ? "PASSOU  " : "FALHOU  ") + nome); };
conf("chave alterada por outra pessoa permanece", j(mesclarCampos({a:1,b:2}, {a:1,b:3}, {a:9,b:2})) === j({a:9,b:3}));
conf("chave nova de outra pessoa permanece", mesclarCampos({a:1}, {a:2}, {a:1,c:7}).c === 7);
conf("chave apagada nesta tela sai", !("d" in mesclarCampos({d:4}, {}, {d:4,c:1})));
conf("sem mudança nesta tela, vale o banco", j(mesclarCampos({a:[1]}, {a:[1]}, {a:[1,2]})) === j({a:[1,2]}));
console.log(`${ok}/${tot} passaram`); process.exit(ok === tot ? 0 : 1);
