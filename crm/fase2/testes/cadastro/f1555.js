// F1555 · Atribuído a e Concluir em são os nomes únicos da pessoa e da data da tarefa em todas as telas (Paulo, 29.12.2026).
// Confere no código montado que os nomes antigos dos campos não voltaram. "Quando" segue na rotina (repetição) e "Prazo" no prazo fatal.
const fs = require("fs"), path = require("path");
const js = path.join(__dirname, "..", "..", "src", "js");
const cod = fs.readdirSync(js).map(f => fs.readFileSync(path.join(js, f), "utf8")).join("\n").replace(/^\s*\/\/.*$/gm, "");
const antigos = [/Atribuir a:?<\//, /Atribuída a[:<]/, /aria-label="Atribuir a/, />Quem faz</, /Quem faz:/, /<label>Atribuir a /, /<label>Reagendar /, /Lembrar em:</, /tj-rot">Quando</, /pcl-rot">Prazo:/, /escolha quem faz/i, /Quem cuida disso/];
let ruim = 0;
for (const rx of antigos) if (rx.test(cod)) { ruim++; console.log("✗ nome antigo na tela:", rx.source); }
for (const novo of ['>Atribuído a:</span>', '>Concluir em:</span>', '`Concluir em ${d}`']) if (!cod.includes(novo)) { ruim++; console.log("✗ falta o nome novo:", novo); }
console.log("=== F1555 · Atribuído a e Concluir em ===");
console.log(`${antigos.length + 3 - ruim}/${antigos.length + 3} passaram`);
process.exit(ruim ? 1 : 0);
