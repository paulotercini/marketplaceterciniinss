// cd crm/fase2/ponte && npm test
// Sem rede, sem WhatsApp, sem banco: só a tradução do que o Baileys entrega.
const t = require("node:test");
const a = require("node:assert");
const N = require("../normalizar");

t.test("variantes do celular: com e sem o 9; o fixo fica como está", () => {
  a.deepEqual(N.variantesFone("(00) 9000-0004"), ["550090000004", "5500990000004"]);
  a.deepEqual(N.variantesFone("00990000004"), ["5500990000004", "550090000004"]);
  a.deepEqual(N.variantesFone("0030000005"), ["550030000005"]);
});

t.test("F593 · DDD + número sem o 55, ou com o 0 de discagem: o envio tenta com o 55", () => {
  a.deepEqual(N.variantesFone("1090000007"), ["551090000007", "5510990000007"]);
  a.deepEqual(N.variantesFone("0 (10) 9000-0007"), ["551090000007", "5510990000007"]);
  a.deepEqual(N.variantesFone("010990000007"), ["5510990000007", "551090000007"]);
});

t.test("ligação: número do jid, do mapa do @lid, e nada fora do toque inicial", () => {
  a.equal(N.foneDaLigacao({ status: "offer", from: "5500990000004@s.whatsapp.net" }), "5500990000004");
  a.equal(N.foneDaLigacao({ status: "offer", from: "5500990000004:12@s.whatsapp.net" }), "5500990000004");
  const mapa = new Map([["1199@lid", "5500900000006@s.whatsapp.net"]]);
  a.equal(N.foneDaLigacao({ status: "offer", from: "1199:3@lid" }, mapa), "5500900000006");
  a.equal(N.foneDaLigacao({ status: "offer", from: "7777@lid" }, mapa), "");
  a.equal(N.foneDaLigacao({ status: "ringing", from: "5500990000004@s.whatsapp.net" }), "");
  a.equal(N.foneDaLigacao({ status: "offer", isGroup: true, from: "5500990000004@s.whatsapp.net" }), "");
});

const msg = (conteudo, extra = {}) => ({
  key: { remoteJid: "5500900000001@s.whatsapp.net", id: "WA1", fromMe: false },
  pushName: "Cliente Teste", messageTimestamp: 1785000000,
  message: conteudo, ...extra,
});

t.test("telefone: formatos diferentes, mesma pessoa", () => {
  a.equal(N.chaveFone("+55 (00) 90000-0001"), "00000001");
  a.equal(N.chaveFone("5500900000001"), "00000001");
  a.equal(N.chaveFone("00900000001"), "00000001");
  a.equal(N.jidParaFone("5500900000001@s.whatsapp.net"), "5500900000001");
  a.equal(N.jidParaFone("5500900000001:12@s.whatsapp.net"), "5500900000001");
});

t.test("contato com id de privacidade (@lid): vale o número de verdade", () => {
  a.equal(N.foneDaMensagem(msg({ conversation: "oi" }, { key: { remoteJid: "100000000000001@lid", senderPn: "5500900000001@s.whatsapp.net", id: "WA2" } })), "5500900000001");
  a.equal(N.foneDaMensagem(msg({ conversation: "oi" })), "5500900000001");
  a.equal(N.foneDaMensagem(msg({ conversation: "oi" }, { key: { remoteJid: "100000000000001@lid", id: "WA3" } })), "100000000000001");
});

t.test("o que sai do escritório numa conversa @lid: o número vem do mapa aprendido", () => {
  const mapa = new Map();
  const entra = msg({ conversation: "oi" }, { key: { remoteJid: "2222@lid", senderPn: "5500900000001@s.whatsapp.net", id: "E1" } });
  const sai = msg({ conversation: "bom dia" }, { key: { remoteJid: "2222@lid", senderPn: "5500900000007@s.whatsapp.net", fromMe: true, id: "S1" } });
  a.equal(N.foneDaMensagem(sai, mapa), "");                 // sem mapa: não se sabe de quem é
  a.equal(N.foneDaMensagem(entra, mapa), "5500900000001");  // o cliente ensina o mapa
  a.equal(N.foneDaMensagem(sai, mapa), "5500900000001");    // nunca o nosso próprio número
  a.equal(N.foneDaMensagem(msg({ conversation: "x" }, { key: { remoteJid: "5500900000008@s.whatsapp.net", fromMe: true, id: "S2" } })), "5500900000008");
});

t.test("Baileys 7: o número vem em key.remoteJidAlt, também no que sai do escritório", () => {
  const mapa = new Map();
  const sai = msg({ conversation: "bom dia" }, { key: { remoteJid: "3333@lid", remoteJidAlt: "5500900000009@s.whatsapp.net", fromMe: true, id: "S7" } });
  a.equal(N.foneDaMensagem(sai, mapa), "5500900000009");
  a.equal(mapa.get("3333@lid"), "5500900000009@s.whatsapp.net");
  const h = { key: { remoteJid: "4444@lid", remoteJidAlt: "5500900000000@s.whatsapp.net", id: "H7", fromMe: true },
    messageTimestamp: 1785000000, message: { conversation: "x" } };
  const g = N.agruparHistorico([], [h], new Set([N.chaveFone("5500900000000")]));
  a.equal(g.get("5500900000000").length, 1);
});

t.test("histórico: só cliente entra, @lid acha o número, ordem por data", () => {
  const h = (jid, ts, extra = {}) => ({ key: { remoteJid: jid, id: "H" + ts, fromMe: false, ...extra },
    messageTimestamp: ts, message: { conversation: "msg " + ts } });
  const chats = [{ id: "2222@lid", pnJid: "5500900000000@s.whatsapp.net" }];
  const msgs = [
    h("5500900000001@s.whatsapp.net", 1785000300),
    h("5500900000001@s.whatsapp.net", 1785000100, { fromMe: true }),
    h("2222@lid", 1785000200, { fromMe: true, senderPn: "5500900000007@s.whatsapp.net" }),
    h("5500900000012@s.whatsapp.net", 1785000400),
    h("1203630@g.us", 1785000500),
    h("3333@lid", 1785000600),
  ];
  const g = N.agruparHistorico(chats, msgs, new Set(["00000001", "00000000"]));
  a.deepEqual([...g.keys()].sort(), ["5500900000000", "5500900000001"]);
  a.deepEqual(g.get("5500900000001").map(m => m.messageTimestamp), [1785000100, 1785000300]);
  a.equal(g.get("5500900000000").length, 1);
});

t.test("citação e reação do cliente, e a chave para citar ou reagir", () => {
  const citando = msg({ extendedTextMessage: { text: "isso mesmo", contextInfo: { stanzaId: "ORIG1" } } });
  a.equal(N.citacaoDe(citando), "ORIG1");
  a.equal(N.citacaoDe(msg({ conversation: "oi" })), null);
  a.equal(N.encaminhadaDe(msg({ extendedTextMessage: { text: "x", contextInfo: { isForwarded: true, forwardingScore: 5 } } })), 5);
  a.equal(N.encaminhadaDe(msg({ imageMessage: { contextInfo: { isForwarded: true } } })), 1);
  a.equal(N.encaminhadaDe(msg({ conversation: "oi" })), null);
  const reage = { key: { remoteJid: "5500900000001@s.whatsapp.net", id: "R1" }, message: { reactionMessage: { key: { id: "ORIG1" }, text: "👍" } } };
  a.deepEqual(N.reacaoDe(reage), { id: "ORIG1", emoji: "👍" });
  a.deepEqual(N.reacaoDe({ key: {}, message: { reactionMessage: { key: { id: "ORIG1" }, text: "" } } }), { id: "ORIG1", emoji: "" });
  a.equal(N.reacaoDe(msg({ conversation: "oi" })), null);
  a.deepEqual(N.chaveDaMensagem("x@s.whatsapp.net", { externo_id: "E", direcao: "entrada" }), { remoteJid: "x@s.whatsapp.net", id: "E", fromMe: false });
  a.equal(N.chaveDaMensagem("x", { externo_id: "E", direcao: "saida" }).fromMe, true);
});

t.test("texto simples e texto com citação", () => {
  a.equal(N.textoDaMensagem(msg({ conversation: "Doutor, saiu a perícia?" })),
          "Doutor, saiu a perícia?");
  a.equal(N.textoDaMensagem(msg({ extendedTextMessage: { text: "respondendo isso" } })),
          "respondendo isso");
});

t.test("legenda de foto é texto, não se perde", () => {
  const m = msg({ imageMessage: { mimetype: "image/jpeg", caption: "segue o laudo" } });
  a.equal(N.tipoDaMensagem(m), "imagem");
  a.equal(N.textoDaMensagem(m), "segue o laudo");
});

t.test("documento sem legenda usa o nome do arquivo", () => {
  const m = msg({ documentMessage: { mimetype: "application/pdf", fileName: "CNIS.pdf" } });
  a.equal(N.tipoDaMensagem(m), "documento");
  a.equal(N.textoDaMensagem(m), "CNIS.pdf");
});

t.test("áudio e figurinha são reconhecidos", () => {
  a.equal(N.tipoDaMensagem(msg({ audioMessage: { mimetype: "audio/ogg" } })), "audio");
  a.equal(N.tipoDaMensagem(msg({ stickerMessage: {} })), "figurinha");
});

t.test("mensagem some-depois vem embrulhada e mesmo assim é lida", () => {
  const m = msg({ viewOnceMessageV2: { message: { imageMessage: { caption: "olha" } } } });
  a.equal(N.tipoDaMensagem(m), "imagem");
  a.equal(N.textoDaMensagem(m), "olha");
});

t.test("mensagem temporária (ephemeral) idem", () => {
  const m = msg({ ephemeralMessage: { message: { conversation: "some em 24h" } } });
  a.equal(N.textoDaMensagem(m), "some em 24h");
  a.equal(N.deveIgnorar(m), false);
});

t.test("o que NÃO pode virar linha na tela", () => {
  a.equal(N.deveIgnorar(msg({ protocolMessage: { type: 0 } })), true, "apagamento");
  a.equal(N.deveIgnorar(msg({ reactionMessage: { text: "👍" } })), true, "reação");
  a.equal(N.deveIgnorar(msg({ senderKeyDistributionMessage: {} })), true, "chave");
  a.equal(N.deveIgnorar({ key: { remoteJid: "x@g.us" }, message: { conversation: "oi" } }),
          true, "grupo");
  a.equal(N.deveIgnorar({ key: { remoteJid: "status@broadcast" },
                          message: { conversation: "meu status" } }), true, "status");
  a.equal(N.deveIgnorar({ key: { remoteJid: "5500900000001@s.whatsapp.net" } }), true, "vazia");
});

t.test("mensagem de gente passa", () => {
  a.equal(N.deveIgnorar(msg({ conversation: "oi" })), false);
});

t.test("nome de arquivo não quebra o Storage", () => {
  // ": " vira UM traço só, não dois: nome de arquivo com buraco duplo é feio
  a.equal(N.nomeSeguro("laudo do médico: 12/03.pdf"), "laudo_do_medico_12_03.pdf");
  a.equal(N.nomeSeguro("Agendamento_Perícia_Médica.pdf"), "Agendamento_Pericia_Medica.pdf");
  a.equal(N.nomeSeguro("", "audio", "audio/ogg; codecs=opus"), "audio.ogg");
  a.equal(N.nomeSeguro(null, "imagem", "image/jpeg"), "imagem.jpeg");
  a.ok(N.nomeSeguro("x".repeat(200)).length <= 80);
});

t.test("o relógio é o do WhatsApp, em segundos", () => {
  a.equal(N.quandoWa(msg({ conversation: "oi" })), new Date(1785000000000).toISOString());
  // algumas versões entregam Long, não número
  a.equal(N.quandoWa({ messageTimestamp: { toNumber: () => 1785000000 } }),
          new Date(1785000000000).toISOString());
  a.equal(N.quandoWa({}), null);
});

t.test("recente: o lote da reconexão entra só com o que chegou nos últimos dias", () => {
  const agora = Date.parse("2026-10-20T12:00:00Z");
  const m = s => ({ messageTimestamp: Math.floor(Date.parse(s) / 1000) });
  a.strictEqual(N.recente(m("2026-10-20T11:59:00Z"), 3 * 864e5, agora), true);
  a.strictEqual(N.recente(m("2026-10-10T11:59:00Z"), 3 * 864e5, agora), false);
  a.strictEqual(N.recente({}, 3 * 864e5, agora), false);
});

t.test("F332: apagada e editada no WhatsApp", () => {
  const pm = p => ({ key: { remoteJid: "5500900000001@s.whatsapp.net" }, message: { protocolMessage: p } });
  a.deepEqual(N.alteracaoDe(pm({ type: 0, key: { id: "X1" } })), { id: "X1", apagada: true });
  a.deepEqual(N.alteracaoDe(pm({ type: 14, key: { id: "X2" }, editedMessage: { conversation: "corrigido" } })), { id: "X2", texto: "corrigido" });
  a.deepEqual(N.alteracaoDe({ message: { editedMessage: { message: { protocolMessage: { type: 14, key: { id: "X3" },
    editedMessage: { extendedTextMessage: { text: "novo" } } } } } } }), { id: "X3", texto: "novo" });
  a.equal(N.alteracaoDe(pm({ type: 3, key: { id: "X4" } })), null);
  const sec = t => ({ message: { secretEncryptedMessage: { targetMessageKey: { id: "X5" }, secretEncType: t, encPayload: "x", encIv: "y" } } });
  a.deepEqual(N.alteracaoDe(sec(2)), { id: "X5", editadaSemTexto: true });
  a.equal(N.alteracaoDe(sec(1)), null);
  // F1082 · com o segredo da original, a edição cifrada se abre (cifrada aqui como o celular cifra)
  { const crypto = require("crypto"), segredo = crypto.randomBytes(32), iv = crypto.randomBytes(12);
    const autor = "5500000000001@s.whatsapp.net", lid = "123@lid";
    const chave = Buffer.from(crypto.hkdfSync("sha256", segredo, Buffer.alloc(0), Buffer.from("X6" + autor + autor + "Message Edit"), 32));
    const c = crypto.createCipheriv("aes-256-gcm", chave, iv);
    const enc = Buffer.concat([c.update(Buffer.from("novo texto")), c.final(), c.getAuthTag()]);
    const m = { key: { id: "E1", remoteJid: lid, remoteJidAlt: autor },
      message: { secretEncryptedMessage: { targetMessageKey: { id: "X6" }, secretEncType: 2, encPayload: enc, encIv: iv } } };
    const dec = b => ({ conversation: b.toString() });
    a.equal(N.segredoDe({ message: { messageContextInfo: { messageSecret: segredo } } }), segredo.toString("base64"));
    a.deepEqual(N.alteracaoDe(m, undefined, id => id === "X6" ? segredo.toString("base64") : "", dec), { id: "X6", texto: "novo texto" });
    a.deepEqual(N.alteracaoDe(m, undefined, () => crypto.randomBytes(32).toString("base64"), dec), { id: "X6", editadaSemTexto: true }); }
  a.equal(N.textoDaMensagem(sec(2)), "");
  a.equal(N.tipoDaMensagem(sec(1)), null);
  a.equal(N.alteracaoDe({ message: { conversation: "oi" } }), null);
  // o messages.update do Baileys 6.7 desembrulha a edição: o id vem da chave do aviso
  a.deepEqual(N.alteracaoDe({ message: { editedMessage: { message: { conversation: "corrigido" } } } }, "X5"), { id: "X5", texto: "corrigido" });
  a.equal(N.alteracaoDe({ message: { conversation: "oi" } }), null);
});

t.test("F491: a mensagem de cliente que não abriu pede o histórico; grupo, enviada e outro stub não", () => {
  const { naoAbriu } = require("../normalizar");
  const k = (j, fromMe = false) => ({ remoteJid: j, fromMe, id: "X" });
  a.equal(naoAbriu({ key: k("5500900000011@s.whatsapp.net"), messageStubType: 2 }), true);
  a.equal(naoAbriu({ key: k("123@lid"), messageStubType: 2 }), true);
  a.equal(naoAbriu({ key: k("1203@g.us"), messageStubType: 2 }), false);
  a.equal(naoAbriu({ key: k("5500900000011@s.whatsapp.net", true), messageStubType: 2 }), false);
  a.equal(naoAbriu({ key: k("5500900000011@s.whatsapp.net"), messageStubType: 1 }), false);
  a.equal(naoAbriu({ key: k("5500900000011@s.whatsapp.net"), messageStubType: 2, message: { conversation: "oi" } }), false);
});

t.test("F555: o cartão de contato guarda o nome e o número", () => {
  const vc = (nome, tels) => `BEGIN:VCARD\nVERSION:3.0\nFN:${nome}\n${tels.join("\n")}\nEND:VCARD`;
  const um = vc("Cliente Teste", ["TEL;type=CELL;waid=5500000000011:+55 00 00000-0011"]);
  a.equal(N.textoDaMensagem({ message: { contactMessage: { displayName: "Cliente Teste", vcard: um } } }), "👤 Cliente Teste · 5500000000011");
  const sem = vc("Outro Teste", ["TEL;type=CELL:+55 (00) 0000-0012"]);
  a.deepEqual(N.numerosDoVcard(sem), ["550000000012"]);
  a.equal(N.textoDaMensagem({ message: { contactsArrayMessage: { contacts: [
    { displayName: "Cliente Teste", vcard: um }, { displayName: "Outro Teste", vcard: sem }] } } }),
    "👤 Cliente Teste · 5500000000011\n👤 Outro Teste · 550000000012");
  a.equal(N.textoDaMensagem({ message: { contactMessage: { displayName: "Sem Número", vcard: vc("Sem Número", []) } } }), "👤 Sem Número");
});

t.test("lista de transmissão: o número é o de quem escreveu, nunca o carimbo da lista", () => {
  const b = (key) => msg({ conversation: "oi" }, { key: { remoteJid: "1700000000@broadcast", id: "B1", ...key } });
  a.equal(N.foneDaMensagem(b({ participant: "5500900000001@s.whatsapp.net" })), "5500900000001");
  const mapa = new Map();
  a.equal(N.foneDaMensagem(b({ participant: "5555@lid", participantAlt: "5500900000002@s.whatsapp.net" }), mapa), "5500900000002");
  a.equal(mapa.get("5555@lid"), "5500900000002@s.whatsapp.net");
  a.equal(N.foneDaMensagem(b({ participant: "5500900000001@s.whatsapp.net", fromMe: true })), "");
  a.equal(N.foneDaMensagem(b({})), "");
  const h = { key: { remoteJid: "1700000000@broadcast", participant: "5500900000001@s.whatsapp.net", id: "HB", fromMe: false },
    messageTimestamp: 1785000000, message: { conversation: "x" } };
  const g = N.agruparHistorico([], [h], new Set(["00000001"]));
  a.deepEqual([...g.keys()], ["5500900000001"]);
});

t.test("F631: registro de chamada vira texto legível; tipo desconhecido diz que o CRM não exibe", () => {
  const m = c => ({ key: { remoteJid: "5500000000011@s.whatsapp.net", id: "X" }, message: c });
  a.equal(N.textoDaMensagem(m({ callLogMesssage: { callOutcome: 1 } })), "📞 Chamada de voz");
  a.equal(N.textoDaMensagem(m({ callLogMesssage: { isVideo: true } })), "📹 Chamada de vídeo");
  a.match(N.textoDaMensagem(m({ algoNovoMessage: { x: 1 } })), /CRM não exibe \(algoNovo\); veja no celular/);
});

t.test("F632: botões, modelo, lista e interativa viram corpo e opções legíveis", () => {
  const m = c => ({ key: { remoteJid: "5500000000012@s.whatsapp.net", id: "Y" }, message: c });
  const bt = m({ buttonsMessage: { contentText: "Seu pedido saiu", footerText: "Loja", buttons: [{ buttonText: { displayText: "Sim" } }, { buttonText: { displayText: "Não" } }] } });
  a.equal(N.tipoDaMensagem(bt), "texto");
  a.equal(N.textoDaMensagem(bt), "Seu pedido saiu\nLoja\nOpções: Sim · Não");
  a.equal(N.textoDaMensagem(m({ viewOnceMessage: { message: { templateMessage: { hydratedTemplate: {
    hydratedContentText: "Confirme o horário", hydratedButtons: [{ quickReplyButton: { displayText: "Confirmar" } }, { urlButton: { displayText: "Site" } }] } } } } })),
    "Confirme o horário\nOpções: Confirmar · Site");
  a.equal(N.textoDaMensagem(m({ templateMessage: { fourRowTemplate: { content: { text: "Olá" }, buttons: [{ quickReplyButton: { displayText: { text: "Ok" } } }] } } })), "Olá\nOpções: Ok");
  a.equal(N.textoDaMensagem(m({ listMessage: { description: "Escolha", buttonText: "Ver", sections: [{ rows: [{ title: "A" }, { title: "B" }] }] } })), "Escolha\nOpções: A · B");
  a.equal(N.textoDaMensagem(m({ deviceSentMessage: { message: { interactiveMessage: { body: { text: "Pague" }, nativeFlowMessage: { buttons: [{ name: "cta_url", buttonParamsJson: '{"display_text":"Abrir"}' }] } } } } })), "Pague\nOpções: Abrir");
  a.equal(N.textoDaMensagem(m({ interactiveResponseMessage: { body: { text: "Abrir" } } })), "Abrir");
  a.equal(N.textoDaMensagem(m({ buttonsResponseMessage: { selectedButtonId: "1", selectedDisplayText: "Sim" } })), "Sim");
  a.equal(N.tipoSemTraducao(bt), undefined);
});

t.test("F642: modelo e botões fora dos campos conhecidos ainda viram texto", () => {
  const m = x => ({ key: { remoteJid: "550000000001@s.whatsapp.net", id: "Z" }, message: x });
  a.equal(N.textoDaMensagem(m({ templateMessage: { interactiveMessageTemplate: { body: { text: "Seu boleto venceu" },
    nativeFlowMessage: { buttons: [{ buttonParamsJson: '{"display_text":"Pagar"}' }] } } } })), "Seu boleto venceu\nPagar");
  a.equal(N.textoDaMensagem(m({ buttonsMessage: { imageMessage: { caption: "Promoção" } } })), "Promoção");
  a.equal(N.textoDaMensagem(m({ buttonsMessage: {} })), "[mensagem com botões sem texto; veja no celular]");
});
