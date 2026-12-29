// Dados FICTÍCIOS e realistas da varredura: vários benefícios, tarefas e pessoas no mesmo cliente.
const path = require("path");
const CAD = path.join(__dirname, "..", "cadastro");
const { FIX, EU } = require(path.join(CAD, "fixturas"));
const dia = n => new Date(Date.now() + n * 864e5).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
const ts = n => new Date(Date.now() + n * 864e5).toISOString();
let seq = 0; const id = p => `${p}${String(++seq).padStart(7, "0")}-0000-4000-8000-000000000000`.slice(0, 36);

function montarDados() {
  const d = {};
  for (const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas",
    "lembrar_motivos", "rotinas", "rotinas_feitas", "aposentadorias", "lista_pref", "zap_conversas", "zap_mensagens", "inss_calendario", "andamento_tarefas",
    "lembretes", "vinculos", "anexos", "conversas", "coletas", "modelos_mensagem", "andamentos_lidos", "credencial_vis", "analises_direito", "apagados", "credenciais", "insumos"]) d[t] = [];
  const MARCOS = "22222222-2222-2222-2222-222222222222", AMANDA = "33333333-3333-3333-3333-333333333333";
  Object.assign(d, {
    colaboradores: [...FIX.colaboradores,
      { id: MARCOS, auth_id: null, nome: "Marcos Teste", inicial: "M", cor: "#3b8", papel: "colab", ativo: true, cargo: "advogado" },
      { id: AMANDA, auth_id: null, nome: "Amanda Teste", inicial: "A", cor: "#e6a700", papel: "colab", ativo: true, cargo: "advogado" }],
    clientes: JSON.parse(JSON.stringify(FIX.clientes)), casos: JSON.parse(JSON.stringify(FIX.casos)), atribuicoes: [...FIX.atribuicoes],
    documentos_beneficio: FIX.documentos_beneficio, modelos_documento: FIX.modelos_documento, config_app: FIX.config_app,
  });
  const fases = ["escritorio", "inss", "conselho", "judicial", "peticao_inicial", "prazo", "aposentadoria_futura"];
  const benef = ["Aposentadoria por idade", "Auxílio por incapacidade temporária", "BPC/LOAS", "Pensão por morte", "Aposentadoria especial", "Auxílio-acidente", "Salário-maternidade"];
  const pessoas = [EU, MARCOS, AMANDA];
  for (let i = 0; i < 7; i++) {
    const c = { id: id("c"), nome: `Cliente Teste ${i + 3}`, cpf: `7001006${String(i).padStart(4, "0")}`, dn: "01011960", telefone: `(16) 550000000${i}`,
      telefones: [{ numero: `5500000000${10 + i}`, obs: "principal", zap: true }], campos: {}, criado_em: ts(-200 + i) };
    d.clientes.push(c);
    // dois benefícios no mesmo cliente, com pessoas diferentes
    for (let j = 0; j < 2; j++) {
      const f = fases[(i + j) % fases.length];
      const k = { id: id("b"), cliente_id: c.id, titulo: benef[(i + j) % benef.length], beneficio: benef[(i + j) % benef.length], fase: f,
        protocolos: f === "inss" ? [`12345${i}${j}`] : [], processos: f === "judicial" ? [`000123${i}${j}-12.2026.4.03.6314`] : [], crps_nups: [], nbs: j ? [] : [`19${i}0000000`],
        marcadores: [], arquivados: {}, ronda: {}, importante: i % 3 === 0, urgente: false, criado_em: ts(-100 + i), prazo: dia(i - 2), der: "2026-03-01" };
      d.casos.push(k);
      d.atribuicoes.push({ caso_id: k.id, colaborador_id: pessoas[(i + j) % 3] });
      for (let t = 0; t < 3; t++) d.tarefas.push({ id: id("t"), cliente_id: c.id, caso_id: k.id, titulo: `Tarefa ${t + 1} do caso ${i}${j}`, prazo: dia(t * 3 - 2 + i),
        concluida: false, particular_de: null, colaborador_id: pessoas[(i + t) % 3], criado_em: ts(-10 + t) });
      d.andamentos.push({ id: id("a"), caso_id: k.id, autor_id: pessoas[i % 3], texto: `${new Date().toLocaleDateString("pt-BR")} (P): Anotação de teste ${i}${j}`, origem: "app", criado_em: ts(-1 - j) });
      d.pagamentos.push({ id: id("d"), caso_id: k.id, cliente_id: c.id, descricao: "Honorários · 1ª parcela", valor: 500, vencimento: dia(10 - i * 4), status: "aberto", pago_em: null, conferencias: [] });
      if (f === "inss") d.eventos.push({ id: id("e"), caso_id: k.id, cliente_id: c.id, tipo: "Perícia", status: "agendada", data_hora: ts(5 + i), local: "APS Fictícia", obs: "", criado_em: ts(-3) });
    }
    d.lembretes.push({ id: id("l"), cliente_id: c.id, tipo: "aposentadoria_futura", titulo: "Aposentadoria por idade", ativo: true, proximo_em: dia(30 + i), detalhes: {}, crm: {} });
    const conv = { id: id("d"), telefone: `5500000000${10 + i}`, chave: `000000${10 + i}`, nome_perfil: "Cliente Teste", cliente_id: c.id, atendente_id: null,
      status: "aberta", nao_lidas: i % 2, ultima_em: ts(-i / 10), ultimo_texto: "Bom dia, alguma novidade?" };
    d.zap_conversas.push(conv);
    d.zap_mensagens.push({ id: id("f"), seq: ++seq, conversa_id: conv.id, direcao: "entrada", tipo: "texto", texto: "Bom dia, alguma novidade?", status: "entregue", criado_em: ts(-i / 10) });
  }
  d.tarefas.push({ id: id("t"), cliente_id: null, caso_id: null, titulo: "Tarefa particular de teste", prazo: dia(0), concluida: false, particular_de: EU, colaborador_id: EU });
  d.meu_dia.push({ id: id("m"), colaborador_id: EU, caso_id: d.casos[1].id, dia: dia(0) });
  return d;
}

module.exports = { montarDados, dia, ts };
