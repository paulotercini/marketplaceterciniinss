// O banco simulado aceita qualquer coluna; o Supabase recusa. Este módulo põe no simulado as recusas do banco real
// (coluna ou tabela inexistente, campo obrigatório vazio, valor fora da lista, tipo errado), a partir do esquema.json
// (só metadados: nomes de colunas, tipos e listas de valores; nenhum dado).
const ESQ = require("./esquema.json");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function valorErrado(tipo, v) {
  if (v === null || v === undefined) return "";
  if (tipo === "uuid") return UUID.test(v) ? "" : "uuid inválido";
  if (tipo === "date") return /^\d{4}-\d{2}-\d{2}/.test(v) && !isNaN(new Date(String(v).slice(0, 10))) ? "" : "data inválida";
  if (tipo === "timestamptz") return isNaN(new Date(v)) ? "data e hora inválidas" : "";
  if (/^(int|numeric)/.test(tipo)) return v === "" || isNaN(Number(v)) || (/^int/.test(tipo) && !Number.isInteger(Number(v))) ? "número inválido" : "";
  if (tipo === "bool") return typeof v === "boolean" || /^(true|false)$/.test(v) ? "" : "lógico inválido";
  if (tipo === "time") return /^\d\d:\d\d/.test(v) ? "" : "hora inválida";
  return "";
}
function errosDaLinha(tab, linha, novo) {
  const t = ESQ[tab]; if (!t) return [`tabela ${tab} não existe`];
  const out = [];
  for (const [c, v] of Object.entries(linha)) {
    const tp = t.cols[c];
    if (!tp) { out.push(`${tab}.${c} não existe`); continue; }
    if (/[!*]$/.test(tp) && v === null) out.push(`${tab}.${c} não aceita vazio`);
    const e = valorErrado(tp.replace(/[!*]$/, ""), v); if (e) out.push(`${tab}.${c}: ${e} (${String(v).slice(0, 30)})`);
  }
  if (novo) for (const [c, tp] of Object.entries(t.cols)) if (/!$/.test(tp) && linha[c] === undefined) out.push(`${tab}.${c} obrigatório`);
  for (const [c, vals] of t.checks) if (linha[c] !== undefined && linha[c] !== null && !vals.includes(linha[c])) out.push(`${tab}.${c}: valor fora da lista (${linha[c]})`);
  return out;
}
// divide "a,b(c,d),e" nas vírgulas de fora dos parênteses
function topo(s) { const out = []; let n = 0, a = ""; for (const ch of s) { if (ch === "(") n++; if (ch === ")") n--; if (ch === "," && !n) { out.push(a); a = ""; } else a += ch; } if (a) out.push(a); return out; }
function errosDaConsulta(tab, params) {
  const t = ESQ[tab]; if (!t) return [`tabela ${tab} não existe`];
  const out = [], col = (tb, c) => { c = c.replace(/^[a-z_0-9]+:(?!:)/, "").replace(/(->|::).*$/, "").trim(); if (c && c !== "*" && ESQ[tb] && !ESQ[tb].cols[c]) out.push(`${tb}.${c} não existe`); };
  const sel = (tb, s) => topo(s).forEach(x => { const m = /^(?:[\w]+:)?(\w+)(?:!\w+)*\((.*)\)$/.exec(x.trim()); if (!m) return col(tb, x); if (ESQ[m[1]]) sel(m[1], m[2]); else if (!ESQ[tb].cols[m[1]]) out.push(`${m[1]} não existe`); });
  const log = s => topo(s.replace(/^\(|\)$/g, "")).forEach(x => { const m = /^(?:not\.)?(and|or)(\(.*\))$/.exec(x); if (m) log(m[2]); else col(tab, x.split(".")[0]); });
  for (const [k, v] of params) {
    if (k === "select") sel(tab, v); else if (k === "order") v.split(",").forEach(x => col(tab, x.split(".")[0]));
    else if (k === "on_conflict" || k === "columns") v.split(",").forEach(x => col(tab, x));
    else if (k === "or" || k === "and") log(v); else if (["limit", "offset"].includes(k)) continue;
    else { const [tb, c] = k.includes(".") ? k.split(".") : [tab, k]; col(tb, c);
      const tp = ((ESQ[tb] || { cols: {} }).cols[c] || "").replace(/[!*]$/, ""), m = /^(?:not\.)?(?:eq|neq|gt|gte|lt|lte)\.(.*)$/.exec(v); if (m && tp && !/->/.test(c)) { const e = valorErrado(tp, m[1]); if (e) out.push(`filtro ${tb}.${c}: ${e} (${m[1].slice(0, 30)})`); } }
  }
  return out;
}
// O que o banco real nega a quem não é administrador (políticas lidas em 29.12.2026): sem isso, o botão que o banco recusa passaria no teste
const CFG_SENSIVEL = /^(gh_token|crm_transicao|push_.*|zap_(?!comando$).*|todo_transicao_ate|trava_massa_liberada|graph_estado)$/;
const SO_ADMIN = { colaboradores: /POST|PATCH|DELETE/, clientes: /DELETE/, credencial_vis: /PATCH|DELETE/, andamentos_apagados: /POST|DELETE/, andamentos_editados: /POST|DELETE/, apagados: /POST|PATCH|DELETE/, config_app_log: /./, pericia_avisos: /POST|PATCH|DELETE/, sugestoes_equipe: /GET|PATCH|DELETE/, agenda_liberadas: /POST|PATCH|DELETE/ };
function negado(banco, metodo, tab, u, corpo, linhas) {
  const c = banco.quem; if (!c || c.papel === "admin") return "";
  if (SO_ADMIN[tab] && SO_ADMIN[tab].test(metodo)) return "só o administrador";
  if (metodo === "GET") return "";
  if (tab === "config_app") { const ks = [].concat(corpo || []).map(l => l.chave).concat((u.searchParams.get("chave") || "").replace(/^eq\./, "")).filter(Boolean); if (ks.some(k => CFG_SENSIVEL.test(k))) return "configuração do administrador"; }
  const mexe = metodo === "POST" ? [] : linhas();
  if (tab === "pagamentos" && c.cargo !== "advogado" && mexe.some(l => l.status !== "aberto" && !(l.status === "cancelado" && l.cancelado_por === c.id && !l.recebido_por))) return "honorário já recebido ou cancelado, só advogado";
  if (tab === "casos" && metodo === "DELETE" && mexe.some(l => !l.pre_caso && banco.tabela("andamentos").some(a => a.caso_id === l.id))) return "caso com andamento, só o administrador";
  if (tab === "tarefas" && mexe.some(l => l.particular_de && l.particular_de !== c.id && !(l.passada_por || []).includes(c.id))) return "tarefa particular de outro";
  if (tab === "zap_mensagens" && metodo === "DELETE" && mexe.some(l => !["rascunho", "agendada"].includes(l.status))) return "mensagem já enviada";
  return "";
}
// liga as recusas ao banco simulado; cada uma vai a banco.recusas. banco.falhar = true recusa toda gravação (500).
function comEsquema(banco) {
  // chaves primárias que não são id: o upsert do banco real reconhece a linha por elas
  banco.pk = { config_app: ["chave"], lista_pref: ["chave"], atribuicoes: ["caso_id", "colaborador_id"], andamentos_lidos: ["andamento_id", "colaborador_id"], caso_seguidores: ["caso_id", "colaborador_id"], colaborador_setores: ["colaborador_id", "setor_id"], meudia_horario: ["colaborador_id", "dia", "chave"], rotinas_feitas: ["rotina_id", "dia"], todo_notas_cliente: ["cliente_id", "chave"], zap_conversa_etiquetas: ["conversa_id", "etiqueta_id"], zap_silencio: ["colaborador_id", "conversa_id"] };
  // os valores que o banco preenche sozinho na inclusão (ativo, estado, criado_em)
  const nova = banco.novaLinha.bind(banco), agora = () => new Date().toISOString(), hojeSP = () => new Date().toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
  banco.novaLinha = (tab, corpo) => { const l = nova(tab, corpo);
    for (const [c, v] of Object.entries((ESQ[tab] || {}).def || {})) if (l[c] === undefined) l[c] = v === "$agora" ? agora() : v === "$hoje" ? hojeSP() : v === "$eu" ? "11111111-1111-1111-1111-111111111111" : JSON.parse(JSON.stringify(v));
    return l; };
  const velho = banco.responder.bind(banco); banco.recusas = []; banco.tentadas = 0;
  banco.responder = (metodo, url, cab, corpoTxt) => {
    const u = new URL(url), m = /^\/rest\/v1\/([a-z0-9_]+)$/.exec(u.pathname), grava = !/^(GET|HEAD)$/.test(metodo) && /^\/(rest|storage)\//.test(u.pathname) && !/\/sign\/|erros_tela/.test(u.pathname);
    if (grava) { banco.tentadas++; if (banco.falhar) return { status: 500, contentType: "application/json", body: '{"message":"falha simulada"}' }; }
    if (m) {
      const er = errosDaConsulta(m[1], [...u.searchParams]);
      if (/^(POST|PATCH)$/.test(metodo) && corpoTxt) { let c; try { c = JSON.parse(corpoTxt); } catch (e) { c = null; }
        for (const l of [].concat(c || [])) er.push(...errosDaLinha(m[1], l, metodo === "POST" && !/merge-duplicates/.test(cab.prefer || ""))); }
      if (banco.quem) { let c = null; try { c = JSON.parse(corpoTxt); } catch (e) {}
        const n = negado(banco, metodo, m[1], u, c, () => JSON.parse(velho("GET", url, {}, "").body || "[]"));
        if (n && metodo === "GET") return { status: 200, contentType: "application/json", body: "[]" };
        if (n) er.push(`permissão: ${n}`); }
      if (er.length) { banco.recusas.push({ metodo, tab: m[1], er: [...new Set(er)], url: u.search.slice(0, 200) });
        return { status: 400, contentType: "application/json", body: JSON.stringify({ code: "PGRST204", message: [...new Set(er)].join("; ") }) }; }
    }
    // o gatilho do banco carimba mudou_em em toda alteração e anota o que saiu em apagados: é o que a carga incremental lê
    if (m && ((ESQ[m[1]] || {}).cols || {}).mudou_em) {
      if (metodo === "PATCH" && corpoTxt) corpoTxt = JSON.stringify({ ...JSON.parse(corpoTxt), mudou_em: agora() });
      if (metodo === "DELETE") { const antes = [...banco.tabela(m[1])], r = velho(metodo, url, cab, corpoTxt), fica = new Set(banco.tabela(m[1]));
        for (const l of antes) if (!fica.has(l)) banco.tabela("apagados").push({ tabela: m[1], id: l.id, em: agora() }); return r; }
    }
    return velho(metodo, url, cab, corpoTxt);
  };
  return banco;
}
module.exports = { comEsquema, errosDaLinha, ESQ };
