// Dados FICTÍCIOS e realistas da varredura: vários benefícios, tarefas e pessoas no mesmo cliente.
const path = require("path");
const CAD = path.join(__dirname, "..", "cadastro");
const { FIX, EU } = require(path.join(CAD, "fixturas"));
const dia = n => new Date(Date.now() + n * 864e5).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
const ts = n => new Date(Date.now() + n * 864e5).toISOString();
let seq = 0; const id = p => `${p}${String(++seq).padStart(7, "0")}-0000-4000-8000-000000000000`;   // prefixo hexadecimal: o banco real recusa outro

function montarDados() {
  seq = 0;   // os mesmos ids a cada reinício: a ficha e os botões com id voltam a ser encontrados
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
  const fases = ["escritorio", "inss", "conselho", "judicial", "peticao_inicial", "pagamento", "encerrado"];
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
      for (let t = 0; t < 3; t++) d.tarefas.push({ id: id("0"), cliente_id: c.id, caso_id: k.id, titulo: `Tarefa ${t + 1} do caso ${i}${j}`, prazo: dia(t * 3 - 2 + i),
        concluida: false, particular_de: null, criado_em: ts(-10 + t), anotacoes: [], anotacoes_todo: [], passada_por: [], importante: t === 0 });
      const and = id("a");
      d.andamentos.push({ id: and, caso_id: k.id, autor_id: pessoas[i % 3], texto: `${new Date().toLocaleDateString("pt-BR")} (P): Anotação de teste ${i}${j}`, origem: "app", criado_em: ts(-1 - j) });
      d.pagamentos.push({ id: id("d"), caso_id: k.id, cliente_id: c.id, descricao: "Honorários · 1ª parcela", valor: 500, vencimento: dia(10 - i * 4), status: "aberto", pago_em: null, conferencias: [] });
      if (f === "inss") d.eventos.push({ id: id("e"), caso_id: k.id, tipo: ["Perícia", "Audiência", "Avaliação social"][i % 3], status: "agendada", data_hora: ts(5 + i), local: "APS Fictícia", obs: "" });
      // tarefas do CRM por anotação: compromisso, lembrete e prazo fatal, uma delas em revisão e outra concluída
      ["compromisso", "lembrete", "fatal"].forEach((nat, t) => d.andamento_tarefas.push({ id: id("0"), andamento_id: and, caso_id: k.id, colaborador_id: pessoas[(i + t) % 3], atribuido_por: EU,
        lembrar_em: dia(t * 2 - 2 + i), lembrar_hora: t ? null : "10:00", titulo: `Providência ${t + 1} do caso ${i}${j}`, natureza: nat, papel: t === 1 ? "revisa" : "executa", etapas: [], importante: t === 0,
        criado_em: ts(-4), concluida_em: i === 6 && t === 2 ? ts(-1) : null }));
      d.anexos.push({ id: id("6"), caso_id: k.id, cliente_id: c.id, autor_id: EU, nome: `Laudo ${i}${j}.pdf`, caminho: `${k.id}/laudo.pdf`, tipo: "laudo", tamanho: 12345, criado_em: ts(-2), andamento_id: null, oculto: false });
      if (f === "encerrado") { k.encerrado_em = ts(-5); k.resultado = "procedente"; }
    }
    d.lembretes.push({ id: id("1"), cliente_id: c.id, tipo: "aposentadoria_futura", titulo: "Aposentadoria por idade", ativo: true, proximo_em: dia(30 + i), detalhes: {}, crm: {} });
    const conv = { id: id("d"), telefone: `5500000000${10 + i}`, chave: `000000${10 + i}`, nome_perfil: "Cliente Teste", cliente_id: c.id, atendente_id: null,
      status: "aberta", nao_lidas: i % 2, ultima_em: ts(-i / 10), ultimo_texto: "Bom dia, alguma novidade?" };
    d.zap_conversas.push(conv);
    d.zap_mensagens.push({ id: id("f"), seq: ++seq, conversa_id: conv.id, direcao: "entrada", tipo: "texto", texto: "Bom dia, alguma novidade?", status: "entregue", criado_em: ts(-i / 10) });
  }
  [["Tarefa particular de teste", 0, EU], ["Tarefa vencida de teste", -4, EU], ["Tarefa futura de teste", 9, EU], ["Tarefa sem data de teste", null, EU], ["Tarefa passada por colega", 1, EU]].forEach(([titulo, n, de], i) =>
    d.tarefas.push({ id: id("0"), cliente_id: null, caso_id: null, titulo, prazo: n === null ? null : dia(n), concluida: false, particular_de: de, criado_em: ts(-3), importante: i === 1, anotacoes: [], anotacoes_todo: [],
      lista: i === 2 ? "Escritório" : null, passada_por: i === 4 ? [MARCOS] : [] }));
  d.meu_dia.push({ id: id("2"), colaborador_id: EU, caso_id: d.casos[1].id, dia: dia(0) });
  const [c1, c2, c3] = d.clientes.slice(-7);
  d.vinculos.push({ id: id("7"), cliente_id: c1.id, ligado_a: c2.id, relacao: "filho" });
  d.credenciais.push({ id: id("7"), cliente_id: c1.id, tipo: "meu_inss", valor: "SenhaFicticia1", criado_em: ts(-20) }, { id: id("7"), cliente_id: c2.id, tipo: "meu_inss", valor: "SenhaFicticia2", criado_em: ts(-20) });
  ["novo", "atendimento", "viabilidade", "proposta", "fechado", "perdido"].forEach((etapa, i) => d.leads.push({ id: id("8"), nome: `Prospecto Teste ${i + 1}`, telefone: `55000000002${i}`, beneficio_interesse: "BPC/LOAS",
    origem: "indicação", etapa, obs: "", responsavel_id: pessoas[i % 3], cliente_id: null, criado_em: ts(-i - 1), atualizado_em: ts(-1), contatos: 1 }));
  [["Papel A4", "ok"], ["Toner", "falta"], ["Café", "ok"]].forEach(([nome, situacao], i) => d.insumos.push({ id: id("9"), nome, local: "Cozinha", quantidade: "2", responsavel_id: pessoas[i], situacao, tarefa_id: null,
    faltou_em: situacao === "falta" ? ts(-1) : null, faltou_por: situacao === "falta" ? EU : null, excluido_em: null, criado_em: ts(-30) }));
  d.modelos_mensagem.push({ id: id("9"), titulo: "Saudação", texto: "Bom dia, {nome}.", contexto: "geral", atalho: "bd", setor_id: null, excluido: false });
  d.frases_prontas.push({ id: id("9"), texto: "Aguardando documentos.", categoria: null });
  d.rotinas.push({ id: id("9"), titulo: "Conferir correio", detalhe: "", responsavel_id: EU, dias_semana: [1, 2, 3, 4, 5], dia_mes: null, ativo: true, criada_em: ts(-40) });
  d.aposentadorias.push({ id: id("9"), cliente_id: c3.id, data: dia(200), especie: "Aposentadoria por idade", observacao: "", autor_id: EU, criado_em: ts(-9), lembrar_em: dia(100) });
  d.qualidade_planos = [{ id: id("9"), cliente_id: c2.id, modalidade: "mensal", codigo: "1406", valor: 176.32, dia: 15, inicio: dia(-90), fim: null, meses: [], aviso_zap: false, ativo: true, criado_por: EU, criado_em: ts(-90), finalidade: "qualidade", caso_id: null }];
  d.agenda_2027 = [{ id: id("9"), cliente_id: c1.id, nome: c1.nome, telefone: c1.telefone, obs: "", estado: "aguardando", origem: "crm", criado_por: EU, criado_em: ts(-2), atualizado_em: ts(-2) }];
  d.agenda_espera = [{ id: id("9"), cliente_id: c2.id, nome: c2.nome, telefone: c2.telefone, tipo: "002", profs: [], dias: [], periodos: [], estado: "aguardando", ofertas: [], criado_por: EU, criado_em: ts(-2), atualizado_em: ts(-2) }];
  d.zap_setores = [{ id: id("9"), nome: "Atendimento", cor: "#888", ordem: 1, ativo: true }];
  d.zap_etiquetas = [{ id: id("9"), texto: "Urgente", cor: "#c00", ordem: 1 }];
  return d;
}

// PAPEL=recepcao ou PAPEL=advogado: quem entra é um colaborador como os do escritório (papel "colaborador", nível 3, onda 1)
function comPapel(d, papel) {
  if (!papel) return null;
  const eu = d.colaboradores.find(c => c.id === EU), chefe = "44444444-4444-4444-4444-444444444444";
  d.colaboradores = d.colaboradores.map(c => c.id === EU ? { ...c, nome: "Sofia Teste", inicial: "S", papel: "colaborador", cargo: papel === "recepcao" ? "recepcao" : "advogado", gestor_zap: false, so_leitura: false } : c.papel === "colab" ? { ...c, papel: "colaborador" } : c);
  d.colaboradores.push({ ...eu, id: chefe, auth_id: null, atende_zap: false });
  d.config_app = [...d.config_app.filter(c => c.chave !== "crm_transicao"), { chave: "crm_transicao", valor: JSON.stringify({ v: 2, ligada: true, onda: 1, niveis: Object.fromEntries(d.colaboradores.map(c => [c.id, c.id === chefe ? 4 : 3])) }) }];
  return d.colaboradores.find(c => c.id === EU);
}
module.exports = { comPapel, montarDados, dia, ts };
