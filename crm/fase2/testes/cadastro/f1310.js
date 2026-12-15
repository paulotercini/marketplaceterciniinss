// F1310 · a caixa de Menções guarda pessoa, perícia e prazo; o alerta automático do WhatsApp sai do contador
const fs = require("fs"), assert = require("assert");
const src = fs.readFileSync(__dirname + "/../../src/js/07-ficha.js", "utf8");
const def = src.match(/const mencaoAutomatica = [^\n]+/)[0];
const mencaoAutomatica = eval(def.replace(/^const mencaoAutomatica = /, "").replace(/;$/, ""));
const casos = [
  [{conversa_id:"c", texto:"Mensagem do cliente sem resposta"}, true],
  [{conversa_id:"c", texto:"💡 Sugestão de resposta"}, true],
  [{conversa_id:null, texto:"⚠ WhatsApp: a ponte está surda"}, true],
  [{conversa_id:"c", texto:"💬 Ingrid transferiu para você"}, false],
  [{andamento_id:"a", conversa_id:"c", texto:"@Paulo veja"}, false],
  [{texto:"🩺 Compareceu? Registre no caso"}, false],
  [{texto:"⚠ CRM: tarefa agendada do prazo"}, false],
  [{texto:"Cliente novo na recepção: Cliente Teste"}, false],
];
for (const [m, esp] of casos) assert.strictEqual(mencaoAutomatica(m), esp, m.texto);
console.log("PASSOU  classificação das Menções (" + casos.length + " casos)");
