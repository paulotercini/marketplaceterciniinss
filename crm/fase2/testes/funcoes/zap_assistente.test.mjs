// node --experimental-strip-types testes/funcoes/zap_assistente.test.mjs
import assert from "node:assert/strict";
import { promptIndicar, mascarar, transcricao, pedidosAbertos, promptRascunho, primeiroNome, guardarNumeros, devolverNumeros, promptCorrigir, promptOutra, promptAprofundar, eHonorario, quemEscreve, linhaAnd, ESQUEMA_APROF, RX_DOC_DECISIVO, linhaDoc, providenciaDe, preferencias, INSTRUCAO_INICIATIVA, ESQUEMA_INIC, hojeDe, nadaARetomar, segredoConfere, comSaudacao, abrirIndicacao, advogadoDaIndicacao } from "../../zap_assistente/index.ts";

assert.equal(mascarar("meu CPF 123.456.789-09 e NB 1234567890"), "meu CPF [número] e NB [número]");
assert.equal(mascarar("crédito em 01/12/2026, período 27/09/2026 31/10/2026"), "crédito em 01/12/2026, período 27/09/2026 31/10/2026");
assert.equal(mascarar("dia 12/03 às 9h, 3 filhos"), "dia 12/03 às 9h, 3 filhos", "data curta e número pequeno ficam");
const t = transcricao([
  { direcao: "entrada", por_bot: false, tipo: "texto", texto: "oi, telefone 16 99999-0000", criado_em: "2026-10-25T10:00:00Z" },
  { direcao: "interna", por_bot: false, tipo: "texto", texto: "nota da equipe", criado_em: "2026-10-25T10:01:00Z" },
  { direcao: "saida", por_bot: true, tipo: "texto", texto: "menu", criado_em: "2026-10-25T10:02:00Z" },
  { direcao: "entrada", por_bot: false, tipo: "audio", texto: null, criado_em: "2026-10-25T10:03:00Z" },
]);
assert.ok(!t.includes("nota da equipe"), "nota interna não vai ao modelo");
assert.ok(t.includes("Cliente: oi, telefone [número]") && t.includes("Robô: menu") && t.includes("[audio]"));
assert.deepEqual(pedidosAbertos([{ caso_id: "k1", itens: [{ nome: "RG", entregue: null }, { nome: "CNIS", entregue: "2026-10-01" }] }]), ["RG (caso k1)"]);
assert.equal(primeiroNome("Maria da Silva"), "Maria");
assert.ok(promptRascunho("Maria", [], "x").includes("Não prometa resultado"));
assert.ok(promptRascunho("Maria", [], "x", "Assine como equipe.").includes("Instruções do escritório (seguem as proibições acima):\nAssine como equipe."));
assert.ok(!promptRascunho("Maria", [], "x", "  ").includes("Instruções do escritório"));
// F479 · os números não passam pelo modelo e voltam iguais
const g = guardarNumeros("o atendimento é dia 12/11 às 9h30, valor R$ 100,00, protocolo 1700000000000");
assert.ok(!/\d{3,}/.test(g.sem.replace(/⟦\d+⟧/g, "")), "nenhum número fica no texto que vai ao modelo");
assert.equal(devolverNumeros(g.sem, g.nums), "o atendimento é dia 12/11 às 9h30, valor R$ 100,00, protocolo 1700000000000");
assert.ok(promptCorrigir("x", "Maria").includes("Não acrescente informação") && promptCorrigir("x", "", true).includes("nota interna"));
assert.equal(mascarar("a senha é Abc@1234"), "a senha é [senha]", "F515 · a senha não vai ao modelo");
// F563 · Outra e Aprofundar
const q = quemEscreve("Amanda", "advogado");
assert.ok(q.includes("Amanda") && q.includes("primeira pessoa do singular"));
const o = promptOutra("Maria", [], "x", q, "Seu processo está em análise.", "mais curta");
assert.ok(o.includes("<anterior>") && o.includes("não a repita") && o.includes("mais curta") && o.includes("Não prometa resultado"));
assert.ok(!promptOutra("Maria", [], "x", q).includes("<anterior>"), "sem anterior, sem o bloco");
const a = promptAprofundar("Maria", { casos: ["B31 · fase inss"], anotacoes: [], andamentos: ["andamento do PAT de 05/11/2026: exigência, CPF 123.456.789-09"], eventos: [], agenda: ["13/11 9h · Paulo"], prazos: [] }, "x", q);
assert.ok(a.includes("<andamentos_dos_portais>") && a.includes("[número]") && !a.includes("123.456"), "o CPF dos dados sai mascarado");
assert.ok(a.includes("<anotacoes_do_escritorio>\nnada registrado") && a.includes("13/11 9h · Paulo") && a.includes('"bases"'));
assert.equal(linhaAnd({ origem: "pat", criado_em: "2026-11-05T10:00:00Z", texto: "Em  análise\n" }), "andamento do PAT de 05/11/2026: Em análise");
assert.deepEqual(ESQUEMA_APROF.required, ["texto", "bases", "pendencias", "providencia"]);
// F580 · a providência sugerida
{
  const h = new Date("2026-11-13T12:00:00Z"), ids = ["c1", "c2"];
  assert.deepEqual(providenciaDe({ tipo: "prazo", rotulo: " Recurso  ao CRPS ", data: "05/12/2026", caso: 2 }, ids, h),
    { tipo: "prazo", rotulo: "Recurso ao CRPS", data: "2026-12-05", caso_id: "c2" });
  assert.equal(providenciaDe({ tipo: "nenhuma", rotulo: "", data: "", caso: 1 }, ids, h), null);
  assert.equal(providenciaDe({ tipo: "prazo", rotulo: "x", data: "01/11/2026", caso: 1 }, ids, h), null, "data passada");
  assert.equal(providenciaDe({ tipo: "prazo", rotulo: "x", data: "31/02/2027", caso: 1 }, ids, h), null, "data inexistente");
  assert.equal(providenciaDe({ tipo: "lembrete", rotulo: "x", data: "05/12/2026", caso: 3 }, ids, h), null, "caso fora da lista");
  assert.equal(providenciaDe({ tipo: "tarefa", rotulo: "x", data: "05/12/2029", caso: 1 }, ids, h), null, "mais de 2 anos");
  assert.match(promptAprofundar("Ana", { casos: ["caso 1: B31"], anotacoes: [], andamentos: [], eventos: [], agenda: [], prazos: [] }, "c", "q"), /providencia/);
  assert.match(promptAprofundar("Ana", { casos: [], anotacoes: [], andamentos: [], eventos: [], agenda: [], prazos: [] }, "c", "q"), /retoma o pendente que a última ou a penúltima anotação/);
  assert.match(promptAprofundar("Ana", { casos: [], anotacoes: [], andamentos: [], eventos: [], agenda: [], prazos: [], honorarios: ["parcela 2: R$ 500,00, vencido em 01/12/2026"] }, "c", "q"), /honorarios_vencidos[\s\S]*R\$ 500,00/);
}
// F578 · continuidade e fontes datadas
assert.ok(o.includes("Continue a conversa") && a.includes("dd/mm/aaaa"));
// F579 · documento decisivo lido pelo texto e o que falta declarado
assert.ok(RX_DOC_DECISIVO.test("Comunicação de decisão") && RX_DOC_DECISIVO.test("Laudo pericial") && !RX_DOC_DECISIVO.test("RG"));
assert.equal(linhaDoc({ nome: "Laudo pericial", criado_em: "2026-11-05T10:00:00Z", texto: "Conclusão: incapaz." }), "Laudo pericial, de 05/11/2026:\nConclusão: incapaz.");
const a2 = promptAprofundar("Maria", { casos: [], anotacoes: [], andamentos: [], eventos: [], agenda: [], prazos: [], documentos: ["Laudo pericial, de 05/11/2026:\nCPF 123.456.789-09 incapaz"] }, "x", q);
assert.ok(a2.includes("<documentos_decisivos>") && !a2.includes("123.456") && a2.includes("pendencias"));
// F582 · preferências da equipe: editada mostra o par, descartada só a sugestão, usada fica de fora, números mascarados
assert.equal(preferencias([]), "");
assert.equal(preferencias({ message: "erro" }), "");
const pf = preferencias([{ acao: "editada", sugestao: "Olá, tudo bem? Vou verificar.", enviado: "Bom dia. Vou verificar o protocolo 123456789." },
  { acao: "descartada", sugestao: "Prezado cliente, aguarde." }, { acao: "usada", sugestao: "Não entra" }]);
assert.ok(pf.includes("<preferencias_da_equipe>") && pf.includes("A equipe enviou") && pf.includes("Descartada") && !pf.includes("Não entra") && !pf.includes("123456789"));
console.log("zap_assistente: ok");

// F581: mensagem encaminhada pelo cliente vem marcada para a IA
assert.match(transcricao([{ direcao: "entrada", por_bot: false, tipo: "texto", texto: "Seu benefício foi liberado", encaminhada: 2, criado_em: "2026-11-13T12:00:00Z" }]), /Cliente: \[encaminhada\] Seu benefício/);
console.log("F582 assistente ok");
// F890 · cliente citado por terceiro e documentos do Drive
{
  const { nomesCitados, linhaDrive, promptAprofundar: pa } = await import("../../zap_assistente/index.ts");
  assert.deepEqual(nomesCitados(["Bom dia, a Fulana já recebeu?", "Obrigada Doutora"], "Beltrana Teste"), ["Fulana"]);
  assert.deepEqual(nomesCitados(["sou a Beltrana"], "Beltrana Teste"), [], "o nome do próprio contato não conta");
  const l = linhaDrive({ nome: "historico-creditos.pdf", modificado: "2026-11-29", texto: "crédito previsto 01/12/2026" });
  assert.ok(l.includes("do Drive, de 29/11/2026") && l.includes("01/12/2026"));
  const p = pa("", { casos: [], anotacoes: [], andamentos: [], eventos: [], agenda: [], prazos: [], drive: [l], citado: "Fulana" }, "x", "q");
  assert.ok(p.includes("<documentos_recentes_do_drive>") && p.includes("terceiro") && p.includes("antes de dizer que algo falta"));
}
console.log("F890 ok");

// F892 · indicação do advogado: a assistente transmite só o indicado, na voz dela, sem assinatura
const pi = promptIndicar("Maria", [], "x", "perícia remarcada ⟦1⟧");
assert.ok(pi.includes("<indicacao>") && pi.includes("Não acrescente informação") && pi.includes("sem assinatura") && pi.includes("⟦1⟧") && pi.includes("Não prometa resultado"));

// F1014 · campos da Identificação lidos do Drive: só valor bem formado passa
{
  const { limparIdent, promptIdentificacao } = await import("../../zap_assistente/index.ts");
  assert.deepEqual(limparIdent({ dn: "1970-05-02", sexo: "F", uf: "sp", cep: "15.910-000", pis_nit: "123.45678.90-1", rg: "", cidade: " Monte Alto " }),
    { dn: "1970-05-02", sexo: "F", uf: "SP", cep: "15910000", pis_nit: "12345678901", cidade: "Monte Alto" });
  assert.deepEqual(limparIdent({ dn: "02/05/1970", sexo: "feminino", cep: "123", pis_nit: "1" }), {});
  assert.ok(promptIdentificacao("Cliente Teste", "x").includes("Não deduza nem invente"));
}
// F1017 · Anotar pelo WhatsApp: áudio pelo texto transcrito, arquivo pelo nome, nota interna fora, número mascarado
{
  const { linhasAnotar, promptAnotar } = await import("../../zap_assistente/index.ts");
  const l = linhasAnotar([
    { direcao: "entrada", por_bot: false, tipo: "audio", texto: "vou levar o laudo", criado_em: "2026-12-03T10:00:00Z" },
    { direcao: "entrada", por_bot: false, tipo: "documento", texto: null, midia_nome: "laudo.pdf", criado_em: "2026-12-03T10:01:00Z" },
    { direcao: "interna", por_bot: false, tipo: "texto", texto: "nota", criado_em: "2026-12-03T10:02:00Z" },
    { direcao: "saida", por_bot: false, tipo: "texto", texto: "CPF 123.456.789-09", criado_em: "2026-12-03T10:03:00Z" },
  ]);
  assert.ok(l.includes("Cliente: [áudio] vou levar o laudo") && l.includes("[documento laudo.pdf]") && !l.includes("nota") && l.includes("[número]"));
  const p = promptAnotar("Maria", [{ id: "k1", beneficio: "B41", fase: "inss" }], l, "2026-12-03");
  assert.ok(p.includes("k1: B41") && p.includes("Hoje é 2026-12-03") && p.includes("Nunca prazo processual"));
}

// F1063d · iniciativa da rotina das 05:00
assert.ok(nadaARetomar("nada a retomar") && nadaARetomar(" Nada a retomar. ") && !nadaARetomar("Bom dia! Conseguiu o relatório?"));
// F1064 · a iniciativa decide "retomar" primeiro, com a data de hoje e sem expressão relativa de tempo
assert.equal(hojeDe("2027-01-12"), "12/01/2027, terça-feira");
assert.match(INSTRUCAO_INICIATIVA("2027-01-12", "pedir laudo"), /Hoje é 12\/01\/2027, terça-feira.*motivo: pedir laudo/s);
assert.match(INSTRUCAO_INICIATIVA("2026-12-05", ""), /recurso, petição/);
assert.match(INSTRUCAO_INICIATIVA("2026-12-05", ""), /nunca apelido/);
assert.match(INSTRUCAO_INICIATIVA("2026-12-05", ""), /aguardar até.*Na dúvida entre um pendente do cliente e nada, true/s); // F1065
assert.match(INSTRUCAO_INICIATIVA("2026-12-05", ""), /nunca por "você"; sem ponto de exclamação/); // F1065b
assert.match(INSTRUCAO_INICIATIVA("2026-12-07", "", "caso 2"), /no caso 2.*outro caso do cliente não encerra.*mídia não baixada/s); // F1065c
assert.deepEqual(ESQUEMA_INIC.required.slice(0, 2), ["retomar", "pendente_do_cliente"]);
assert.equal(Object.keys(ESQUEMA_INIC.properties)[0], "retomar");
const pIni = promptAprofundar("Ana", { casos: [], anotacoes: [], andamentos: [], eventos: [], agenda: [], prazos: [] }, "x", "", "", "", INSTRUCAO_INICIATIVA("2027-01-12", ""));
assert.ok(pIni.includes("Decida primeiro") && !pIni.includes("Escreva a melhor próxima mensagem"));
assert.ok(segredoConfere("abc", "abc") && !segredoConfere("abd", "abc") && !segredoConfere("", "") && !segredoConfere("ab", "abc"));
// F1065d · a anotação longa do atendimento chega inteira (a lista de documentos pedidos fica no fim)
{ const longa = "x".repeat(1500) + " DOCUMENTOS PEDIDOS: prontuário"; assert.ok(promptAprofundar("Ana", { casos: [], anotacoes: [longa], andamentos: [], eventos: [], agenda: [], prazos: [] }, "x", "").includes("DOCUMENTOS PEDIDOS: prontuário")); }
// F1065e · item de cadastro importado como pagamento não vira cobrança
assert.ok(!eHonorario({ descricao: "64 anos de idade - completa 65 anos em 18/09/2026.", valor: "65.00" }));
assert.ok(!eHonorario({ descricao: "Esposa Cliente Teste #00000000000", valor: null }));
assert.ok(!eHonorario({ descricao: "64 anos de idade.", valor: "640.00" }));
assert.ok(eHonorario({ descricao: "Saldo dos honorários", valor: "50.00" }) && eHonorario({ descricao: "2ª parcela", valor: "810.00" }));
console.log("F1063 iniciativa ok");
// F1167 · saudação do Pedir à IA pelo horário de Brasília
assert.equal(comSaudacao("Olá, Maria! Precisamos do comprovante de endereço.", "MARIA", new Date("2026-12-10T12:00:00Z")), "Bom dia, Maria. Precisamos do comprovante de endereço.");
assert.equal(comSaudacao("precisamos do RG.", "Ana", new Date("2026-12-10T17:00:00Z")), "Boa tarde, Ana. Precisamos do RG.");
assert.equal(comSaudacao("Precisamos do RG.", "Ana", new Date("2026-12-10T23:30:00Z")), "Boa noite, Ana. Precisamos do RG.");
{
  const { ultimaFalaCliente, promptAprofundar: pa } = await import("../../zap_assistente/index.ts");
  const conv = "2026-12-01 10:00 Cliente: oi\n2026-12-01 10:05 Escritório: bom dia\n2026-12-10 13:27 Cliente: boa tarde\n2026-12-10 13:28 Cliente: Caso eu parasse de trabalhar,\nafetaria o valor?";
  assert.equal(ultimaFalaCliente(conv), "boa tarde\nCaso eu parasse de trabalhar,\nafetaria o valor?");
  assert.equal(ultimaFalaCliente("2026-12-01 10:05 Escritório: bom dia"), "");
  const p = pa("Ana", { casos: [], anotacoes: [], andamentos: [], eventos: [], agenda: [], prazos: [] }, conv, "q");
  assert.match(p, /<ultima_fala_do_cliente>\nboa tarde[\s\S]*abre respondendo diretamente/);
  assert.ok(!pa("Ana", { casos: [], anotacoes: [], andamentos: [], eventos: [], agenda: [], prazos: [] }, conv, "q", "", "", "INIC").includes("<ultima_fala_do_cliente>"), "iniciativa não usa");
  console.log("ok F1191 última fala do cliente");
}
{
  // F1523 · saudação da hora em toda mensagem do Indicar; nome só do próprio cliente; não se repete no mesmo período
  const h = new Date("2026-12-11T18:00:00Z"), ab = (t, cli = "ANA SILVA", ct = "", ms = []) => abrirIndicacao(t, cli, ct, ms, h);
  assert.equal(ab("Bom dia, Ana! O modelo está pronto."), "Boa tarde, Ana. O modelo está pronto.");
  assert.equal(ab("Bom dia, o Dr. Paulo solicitou o documento."), "Boa tarde, Ana. O Dr. Paulo solicitou o documento.");
  assert.equal(ab("O Dr. Paulo solicitou o documento.", "ANA SILVA", "Filha Teste"), "Boa tarde. O Dr. Paulo solicitou o documento.");
  assert.equal(ab("Dona Ana, o documento chegou."), "Boa tarde. Dona Ana, o documento chegou.");
  const s = (texto, criado_em, status = "lida") => [{ direcao: "saida", texto, criado_em, status }];
  assert.equal(ab("O modelo está pronto.", "Ana", "", s("Boa tarde, Ana!", "2026-12-11T17:00:00Z")), "O modelo está pronto.");
  assert.ok(ab("X.", "Ana", "", s("Bom dia, Ana!", "2026-12-11T12:00:00Z")).startsWith("Boa tarde"), "outro período");
  assert.ok(ab("X.", "Ana", "", s("Boa tarde, Ana!", "2026-12-10T17:00:00Z")).startsWith("Boa tarde"), "outro dia");
  assert.ok(ab("X.", "Ana", "", s("Boa tarde, Ana!", "2026-12-11T17:00:00Z", "rascunho")).startsWith("Boa tarde"), "rascunho não conta");
  assert.equal(advogadoDaIndicacao({ nome: "Amanda", cargo: "advogado" }, "paulo"), "a Dra. Amanda");
  assert.equal(advogadoDaIndicacao({ nome: "Fulana", cargo: "recepcao" }, "marcos"), "o Dr. Marcos");
  assert.equal(advogadoDaIndicacao({ nome: "Fulana", cargo: "recepcao" }, "Golpista"), "");
  const p = promptIndicar("Ana", [], "", "x");
  // F1265 · o horário de funcionamento saiu do Indicar (contradizia a indicação); fica o endereço, só quando a indicação não o traz
  assert.ok(!p.includes("das 7h às 17h") && p.includes("Rua Rui Barbosa, 663") && p.includes("400 caracteres"));
  console.log("ok F1201 saudação e horário");
}
