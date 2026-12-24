// F1432 · semana padrão: o Code.gs de verdade (com os dublês do Google de agendagas.js) cria as vagas do modelo,
// sem dia fechado, sem horário fechado à mão e sem duplicar; cada advogado apenas na própria agenda.
const assert = require("assert");
const { criarAgenda } = require("./agendagas");
const g = criarAgenda({ "t-adm": { nome: "Paulo", papel: "admin" }, "t-mar": { nome: "Marcos", papel: "equipe" }, "t-rec": { nome: "Ingrid", papel: "equipe" } }, { aberta: true });
const ch = (token, acao, d) => g.chamar(JSON.stringify({ token, acao, ...d }));
const vagasMarcos = () => g.eventos.filter(e => /Livre/.test(e.summary) && ((e.extendedProperties || {}).private || {}).profissional === "marcos");
const modelo = { 1: [["11:00", "001"], ["14:00", "002"]], 2: [["11:00", "001"]], 3: [], 4: [], 5: [] };
assert(!ch("t-rec", "salvarModelo", { profissional: "marcos", modelo }).ok, "a recepção não salva a semana padrão");
assert(!ch("t-mar", "salvarModelo", { profissional: "amanda", modelo }).ok, "o Dr. Marcos não salva a da Dra. Amanda");
const r = ch("t-mar", "salvarModelo", { profissional: "marcos", modelo });
assert(r.ok && r.criadas > 0 && r.criadas === vagasMarcos().length, "o Dr. Marcos cria as vagas da própria semana: " + JSON.stringify(r));
assert(vagasMarcos().every(e => [1, 2].includes(new Date(e.start.dateTime).getUTCDay())), "apenas segunda e terça");
assert(vagasMarcos().every(e => (e.summary.startsWith("002") ? 30 : 45) === (new Date(e.end.dateTime) - new Date(e.start.dateTime)) / 60000), "duração pelo tipo");
const n = vagasMarcos().length;
assert(ch("t-mar", "salvarModelo", { profissional: "marcos", modelo }).criadas === 0 && vagasMarcos().length === n, "salvar de novo não duplica");
// horário fechado à mão não volta
const alvo = vagasMarcos()[0], d = alvo.start.dateTime.slice(0, 10);
const f = ch("t-mar", "fecharVagas", { profissional: "marcos", de: d, ate: d, ids: [alvo.id] });
assert(f.ok && f.fechadas === 1, "fecha uma vaga");
assert(ch("t-mar", "salvarModelo", { profissional: "marcos", modelo }).criadas === 0, "o horário fechado à mão não volta pela semana padrão");
// tirar a terça retira apenas as vagas livres da terça criadas pelo modelo
const sem = ch("t-mar", "salvarModelo", { profissional: "marcos", modelo: { 1: modelo[1] } });
assert(sem.retiradas > 0 && vagasMarcos().every(e => new Date(e.start.dateTime).getUTCDay() === 1), "tirar a terça retira as vagas da terça");
assert(JSON.stringify(sem.antes[2]) === JSON.stringify(modelo[2]), "devolve o modelo anterior para o Desfazer");
// a disponibilidade devolve o modelo ao CRM
const disp = ch("t-mar", "disponibilidade", { profissional: "marcos", dias: 3 });
assert(disp.ok && disp.meu === "marcos" && disp.podeMexer && disp.ajustes.modelo[1].length === 2, "o CRM recebe o modelo e a permissão");
// a leitura do campo da tela: "09:00 001, 9h45 002, 14:00" vira a lista do modelo
const src = require("fs").readFileSync(require("path").join(__dirname, "..", "..", "src", "js", "41-agenda.js"), "utf8");
const lerModelo = new Function(src.match(/function lerModelo\(t\)\{[^\n]+/)[0] + "; return lerModelo;")();
assert.deepStrictEqual(lerModelo("09:00 001, 9h45 002, 14:00"), [["09:00", "001"], ["09:45", "002"], ["14:00", "001"]], "lê o campo da semana padrão");
console.log("PASSOU  semana padrão (F1432)\n1/1 passaram");
