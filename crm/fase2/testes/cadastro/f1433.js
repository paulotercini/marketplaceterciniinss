// F1433 · semana padrão: o Code.gs de verdade (com os dublês do Google de agendagas.js) cria as vagas do modelo,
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
// F1434 · compromisso: ocupa o horário, fecha as vagas livres que cobre e sai apenas pelo próprio CRM
const sp = e => new Date(new Date(e.start.dateTime).getTime() - 3 * 3600e3).toISOString();   // hora de Brasília
const v14 = vagasMarcos().find(e => sp(e).slice(11, 16) === "14:00");
const dc = sp(v14).slice(0, 10), hc = "14:00";
assert(!ch("t-rec", "compromisso", { profissional: "marcos", data: dc, inicio: hc, fim: "23:00" }).ok, "a recepção não marca compromisso do advogado");
assert(!ch("t-mar", "compromisso", { profissional: "marcos", data: dc, inicio: "15:00", fim: "14:00" }).ok, "fim antes do início é recusado");
const cp = ch("t-mar", "compromisso", { profissional: "marcos", data: dc, inicio: hc, fim: "23:00", texto: "Audiência" });
assert(cp.ok && cp.vagas.length >= 1 && !g.eventos.some(e => e.id === v14.id), "o compromisso fecha a vaga livre que cobre: " + JSON.stringify(cp));
const evc = g.eventos.find(e => e.id === cp.id);
assert(evc && evc.summary === "Compromisso: Audiência" && evc.extendedProperties.private.profissional === "marcos", "o compromisso fica na cor do advogado");
const atend = g.eventos.find(e => !/Livre|Compromisso/.test(e.summary)) || null;
if (atend) assert(!ch("t-mar", "compromisso", { profissional: "marcos", remover: atend.id }).ok, "remover não apaga evento que não é compromisso do CRM");
assert(ch("t-mar", "compromisso", { profissional: "marcos", remover: cp.id }).ok && !g.eventos.some(e => e.id === cp.id), "Desfazer apaga o compromisso");
// F1435 · histórico: cada mudança grava quem, o quê e quando; apenas o dono da agenda e o administrador o recebem
const hist = ch("t-mar", "disponibilidade", { profissional: "marcos", dias: 3 }).ajustes.historico;
assert(hist.length >= 4 && hist[0].quem === "Marcos" && hist[0].acao === "apagou compromisso" && hist.some(h => h.acao === "marcou compromisso" && h.motivo === "Audiência")
  && hist.some(h => h.acao === "salvou a semana padrão") && hist.some(h => h.acao === "fechou vagas"), "o histórico registra as mudanças: " + JSON.stringify(hist.slice(0, 3)));
assert(!hist.some(h => h.quem === "Semana padrão"), "a geração automática não enche o histórico");
assert(ch("t-rec", "disponibilidade", { profissional: "marcos", dias: 3 }).ajustes.historico.length === 0, "a recepção não recebe o histórico");
// a leitura do campo da tela: "09:00 001, 9h45 002, 14:00" vira a lista do modelo
const src = require("fs").readFileSync(require("path").join(__dirname, "..", "..", "src", "js", "41-agenda.js"), "utf8");
const lerModelo = new Function(src.match(/function lerModelo\(t\)\{[^\n]+/)[0] + "; return lerModelo;")();
assert.deepStrictEqual(lerModelo("09:00 001, 9h45 002, 14:00"), [["09:00", "001"], ["09:45", "002"], ["14:00", "001"]], "lê o campo da semana padrão");
console.log("PASSOU  semana padrão (F1433) compromisso (F1434) e histórico (F1435)\n1/1 passaram");
