// LEITURA DO PPP · Edge Function `ppp_transcricao` (F1580; F1586, sem a API, pedido do Paulo em 30.12.2026)
//
// Quem lê o PPP é a rotina agendada do Claude, pela assinatura do escritório: esta função não chama IA. Ela entrega a fila
// (view ppp_fila) com o endereço temporário de cada PDF e as regras, e grava a transcrição campo a campo, com a página e o
// estado de cada campo. F1596 · cada PPP é lido duas vezes, em execuções diferentes, e quem lê não sabe se é a primeira ou a segunda
// vez: o que as duas leituras têm igual vale como conferido, e o colaborador decide, no CRM, apenas o que diverge.
// Somente colaborador ativo. As ferramentas ppps_a_ler e gravar_ppp do conector mcp-crm chegam aqui.
//
// Pedido: POST { acao: "fila", limite } → { na_fila, regras, ppps } · { acao: "gravar", anexo_id, cadastro, periodos, observacao, falta_pagina } → { id }
//   { acao: "gravar", anexo_id, nao_lido: "motivo" } → { ok } · { acao: "concluir", id } → { ok }
//   { acao: "gravar", anexo_id, partes: [{ empresa, emissao, paginas }] } → { separados } (F1594: o arquivo com vários PPPs vira um PDF por PPP, no alto da fila)
//   { acao: "agora", anexo_id } → { iniciada } · { acao: "segunda", id } → { iniciada } · Resposta de erro: { erro }

// "agora": o botão Ler agora inicia a tarefa agendada na hora, pela chave dela (segredos PPP_ROTINA_URL e PPP_ROTINA_TOKEN). A chave
// apenas inicia aquela tarefa e consome a assinatura. O corpo vai vazio: a tarefa do projeto recusa texto adicional (F1591), e o pedido já está no alto da fila.
const env = (k: string) => (typeof Deno !== "undefined" ? Deno.env.get(k) : undefined) || "";
const URL_SB = env("SUPABASE_URL").replace(/\/$/, "");
const ANON = env("SUPABASE_ANON_KEY");
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", ...cors } });

export const CADASTRO = ["empresa", "cnpj", "admissao", "emissao", "representante_legal", "observacoes"];
export const PERIODO = ["inicio", "fim", "setor", "cargo", "funcao", "cbo", "gfip", "atividades", "agente", "intensidade",
  "tecnica", "norma", "epc_eficaz", "epi_eficaz", "ca", "epi_requisitos", "responsavel", "conselho", "responsavel_periodo"];

const ESTADOS = ["lido", "ilegível", "cortado", "em branco"];

export const REGRAS = `Você transcreve um Perfil Profissiográfico Previdenciário (PPP) para a equipe de um escritório de advocacia previdenciária.
Transcreva, não interprete. Regras:
- Cada campo leva o valor exatamente como está escrito no PPP, a página em que aparece e o estado.
- Estado "lido": o valor está inteiro e legível. "ilegível": há texto, mas não se lê com segurança. "cortado": a digitalização cortou o campo (margem, dobra, página). "em branco": o campo existe e está vazio. Campo ilegível, cortado ou em branco leva valor null.
- Nunca deduza um valor de outro campo, nunca complete data, número ou código e nunca arredonde. "85,40 dB(A)" é "85,40 dB(A)", e não "85 dB"; "superior a 90 dB" é "superior a 90 dB", e não "90 dB". Não converta unidade.
- Um período de exposição por linha da seção 15 (fator de risco). Repita em cada período o setor, o cargo, a função, o CBO e o código GFIP da seção 13 que cobre aquelas datas, e o responsável pelos registros ambientais da seção 16 do mesmo período, com o conselho (CREA, CRM) e o período dele. Se mais de um responsável cobre o período, escreva todos, na mesma ordem nos três campos, separados por ponto e vírgula.
- intensidade: o número com a unidade escrita. tecnica: a técnica de medição escrita (dosimetria, NHO-01, NR-15). norma: a norma citada. epc_eficaz e epi_eficaz: "S" ou "N" como marcados. ca: os números de CA dos EPI, separados por vírgula. epi_requisitos: o campo 15.9, "Atendimento aos requisitos das NR-06 e NR-09", com cada item resumido e a resposta marcada, como "proteção coletiva S; funcionamento S; validade do CA S; troca N; higienização S".
- observacoes: o campo Observações do próprio PPP, ao fim do formulário. É diferente de observacao, que trata da qualidade da leitura.
- Se o arquivo reúne PPPs diferentes (outra empresa, outra admissão ou outra data de emissão), não transcreva nenhum: devolva apenas anexo_id e partes, um item por PPP, com empresa, emissao (dd/mm/aaaa, ou vazio) e paginas, a lista dos números das páginas do arquivo na ordem daquele PPP. Percorra o arquivo inteiro antes: nenhuma página de PPP fica fora, e a que não é de PPP não entra. O CRM gera um PDF para cada um, no alto da fila. Folhas ou versões do mesmo PPP, com a mesma empresa, admissão e emissão, são um só PPP.
- O PDF pode reunir fotos do mesmo PPP, com página fora de ordem, repetida ou partida em duas fotos. O período que aparece em mais de uma foto é transcrito uma única vez.
- Datas no formato dd/mm/aaaa, como estão. Sem período de exposição preenchido, devolva a lista vazia.
- cadastro tem os campos ${CADASTRO.join(", ")}. Cada período tem os campos ${PERIODO.join(", ")}. Todo campo é { valor, pagina, estado }, e nenhum pode faltar.
- falta_pagina: confira se o PPP está inteiro. Compare a numeração impressa ("página 1 de 3") com as páginas do arquivo e veja se há as seções 1 a 12 (dados administrativos), 13 (lotação), 14 (profissiografia), 15 (exposição), 16 (responsável pelos registros) e, no fim, a data de emissão e o representante legal, conforme o modelo do formulário. Veja também se uma tabela termina no fim de uma página sem continuar na seguinte. Se falta página, escreva em uma frase curta o que falta e por quê, sem nome de pessoa, como "página 2 de 3" ou "a página das seções 15 e 16; o arquivo termina na seção 14". Seção presente e em branco, ou campo cortado, não é página faltante. O PPP eletrônico não traz assinatura manuscrita, e isso também não é página faltante. PPP inteiro: texto vazio. O campo é obrigatório.
- observacao: uma ou duas frases sobre o que impediu a leitura, como página cortada ou digitalização ruim; vazia se nada impediu.`;

type Campo = { valor: string | null; pagina: number | null; estado: string };
type Dados = { cadastro: Record<string, Campo>; periodos: Record<string, Campo>[]; observacao?: string; falta_pagina?: string };
type Conf = Record<string, { ok?: boolean; ia?: string | null; valor?: string | null; por?: string; em?: string; excluir?: boolean }>;
// k: o campo que diverge, com o valor da segunda leitura em b; ou a linha (periodos.N.linha) que apenas a leitura "so" encontrou
type Div = { k: string; b?: string; so?: 1 | 2 };

// a transcrição que chega de fora: todos os campos, com o estado válido; o que não foi lido não leva valor
// F1602 · a letra do campo 15.2 (tipo) não faz parte do nome do agente: "NA - 09.01.001 - Ausência" é ausência de agente
export const semTipo = (v: string) => v.replace(/^(?:NA|[FQBEMA])\s*[-–]\s*(?=\S)/, "");
export function validar(o: { cadastro?: unknown; periodos?: unknown; observacao?: unknown; falta_pagina?: unknown }): Dados {
  const grupo = (g: unknown, ks: string[], onde: string) => Object.fromEntries(ks.map((k) => {
    const c = (g as Record<string, Campo> | null)?.[k];
    if (!c || typeof c !== "object" || !ESTADOS.includes(c.estado)) throw new Error(`${onde}.${k}: falta o campo ou o estado (${ESTADOS.join(", ")})`);
    const v = c.valor == null ? "" : String(c.valor).trim();
    if (c.estado === "lido" && !v) throw new Error(`${onde}.${k}: estado "lido" sem valor`);
    return [k, { valor: c.estado === "lido" ? (k === "agente" ? semTipo(v) : v).slice(0, 4000) : null, pagina: Number.isInteger(c.pagina) ? c.pagina : null, estado: c.estado }];
  }));
  if (!Array.isArray(o.periodos)) throw new Error("periodos: falta a lista");
  if (typeof o.falta_pagina !== "string") throw new Error("falta_pagina: diga o que falta, ou texto vazio se o PPP está inteiro");
  return { cadastro: grupo(o.cadastro, CADASTRO, "cadastro"), periodos: o.periodos.map((p, i) => grupo(p, PERIODO, `periodos.${i}`)), observacao: String(o.observacao || "").slice(0, 1000),
    falta_pagina: o.falta_pagina.replace(/\s+/g, " ").trim().slice(0, 300) };
}

// o valor que vale: o corrigido na conferência, ou o da IA
const val = (c: Campo | undefined, k: string, conf: Conf) => (k in conf && conf[k].valor !== undefined ? conf[k].valor : c?.estado === "lido" ? c.valor : null) || "";
// ergonômico (E) e acidente (M) não são agente do Anexo IV: o dossiê e a contagem não os tratam como tempo especial
const SEM_AGENTE = /^\s*(aus[êe]ncia|inexist|nenhum|n[ãa]o (h[áa](?![a-zà-ú])|houve|existe|se aplica|identific)|sem (exposi|agente|fator|risco)|n\/?a\s*$)/i;
const tipoDe = (ag: string) => /ru[íi]do|calor|\bfrio|vibra|radia|press[ãa]o|eletric|tens[ãa]o|umid/i.test(ag) ? "F" : /biol|v[íi]rus|bact|fung|paras/i.test(ag) ? "B" : /ergon|postur|esfor[çc]o|levantamento|repetitiv/i.test(ag) ? "E" : /acident|queda|altura/i.test(ag) ? "M" : "Q";

// o texto no formato que lerPppTexto lê (dossiê, retificação do PPP, ler_documento e processo_inteiro)
export function montar(d: Dados, conf: Conf = {}, conferido = false) {
  const c = (k: string) => val(d.cadastro[k], `cadastro.${k}`, conf);
  const ls = [`Perfil Profissiográfico Previdenciário - PPP (transcrito pela IA, ${conferido ? "conferido" : "a conferir"})`,
    "1 - CNPJ do Domicílio Tributário", `${c("cnpj") || "--------"} ${c("empresa") || "Empresa não lida"} 0000-0/00`,
    `Admissão: ${c("admissao") || "?"} · Emissão: ${c("emissao") || "?"} · Representante legal: ${c("representante_legal") || "?"}${d.falta_pagina && !conf.completo?.ok ? ` · Falta página: ${d.falta_pagina}` : ""}`,
    "15 - EXPOSIÇÃO A FATORES DE RISCOS:"];
  const resp: string[] = [];
  d.periodos.forEach((p, i) => {
    const v = (k: string) => val(p[k], `periodos.${i}.${k}`, conf);
    const [, cod = "00.00.000", ag] = semTipo(v("agente") || "Agente não lido").match(/^(?:(\d{2}\.\d{2}\.\d{3})\s*-\s*)?(.*)$/s)!, it = v("intensidade"), n = /ru[íi]do|press[ãa]o sonora/i.test(ag) && it.match(/\d+(?:[.,]\d+)?/);
    // "não há", "ausência": a linha não leva o código do fator, e o dossiê não conta o período como especial
    ls.push(`${SEM_AGENTE.test(ag) ? "Sem agente nocivo" : `${tipoDe(ag)} ${cod}`} - ${ag} ${n ? `${n[0]} decibel ${it.replace(n[0], "").replace(/^\s*decib[eé](?:l|is)/i, "").trim()}` : it} ${v("tecnica")} ${v("norma")} EPC ${v("epc_eficaz") || "?"} CA ${v("ca") || "?"} ${v("epi_eficaz") || "?"}`.replace(/\s+/g, " "),
      `${v("inicio") || "?"} a ${v("fim") || "?"}`,
      `Setor: ${v("setor") || "?"} · Cargo: ${v("cargo") || "?"} · Função: ${v("funcao") || "?"} · CBO: ${v("cbo") || "?"} · GFIP: ${v("gfip") || "?"}`);
    const r = [v("responsavel"), v("conselho"), v("responsavel_periodo")].filter(Boolean).join(" · ");
    if (r && !resp.includes(r)) resp.push(r);
  });
  ls.push("16 - RESPONSÁVEL PELOS REGISTROS AMBIENTAIS:", ...(resp.length ? resp : ["(em branco)"]), ...(c("observacoes") ? [`Observações: ${c("observacoes").replace(/\s+/g, " ")}`] : []));
  return ls.join("\n");
}

// F1594 · o arquivo com vários PPPs: as páginas de cada um, conferidas com o total do PDF
type Parte = { nome: string; paginas: number[] };
export function validarPartes(ps: unknown, total: number): Parte[] {
  if (!Array.isArray(ps) || ps.length < 2 || ps.length > 30) throw new Error("partes: informe de 2 a 30 PPPs");
  const nomes = new Set<string>();
  return ps.map((p, i) => {
    const pg = p?.paginas;
    if (!Array.isArray(pg) || !pg.length || new Set(pg).size !== pg.length || pg.some((n) => !Number.isInteger(n) || n < 1 || n > total)) throw new Error(`partes.${i}: páginas inválidas; o arquivo tem ${total}`);
    const limpo = (v: unknown) => String(v || "").replace(/\//g, ".").replace(/[\\:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
    const base = `PPP ${limpo(p.empresa) || `${i + 1}`}${limpo(p.emissao) ? ` (emissão ${limpo(p.emissao)})` : ""}`;
    let nome = base; for (let n = 2; nomes.has(nome); n++) nome = `${base} ${n}`;
    nomes.add(nome); return { nome: `${nome}.pdf`, paginas: pg };
  });
}

// F1596 · a comparação das duas leituras: ignora acento, maiúscula, espaço e pontuação, mas não a casa decimal nem o sinal
const igualar = (k: string, c: Campo | undefined) => {
  const t = (k === "agente" ? semTipo(c?.valor || "") : c?.valor || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/^ep[ci]_eficaz$/.test(k) && /^\s*(s|sim|n|nao)\s*$/.test(t)) return t.trim()[0];
  if (k === "agente") return t.replace(/\b(\w+)(?:\W+\1\b)+/g, "$1").replace(/[^a-z0-9]/g, "");   // "Ruído Ruido" é o nome repetido no formulário
  if (k === "cnpj") return t.replace(/\D/g, "");
  if (k === "epi_requisitos") return (t.match(/\b(s|n|sim|nao)\b/g) || []).map((x) => x[0]).join("");   // os itens são resumidos por quem lê: valem as respostas
  return t.replace(/(\d)\s*[.,]\s*(?=\d)/g, "$1.").replace(/(^|\s)-(?=\d)/g, "$1~").replace(/[^a-z0-9.~<>≤≥]|\.(?!\d)|(?<!\d)\./g, "");
};
const palavras = (c: Campo) => new Set((c.valor || "").toLowerCase().match(/[\p{L}\d]+/gu) || []);
const igual = (k: string, a: Campo, b: Campo) => {
  if (igualar(k, a) === igualar(k, b)) return true;
  if (k === "agente") { // o mesmo código do eSocial, com a descrição repetida ou incompleta em uma das leituras
    const x = igualar(k, a), y = igualar(k, b), cod = (c: Campo) => semTipo(c.valor || "").match(/^\d{2}\.\d{2}\.\d{3}\b/)?.[0];
    return !!cod(a) && cod(a) === cod(b) && (x.startsWith(y) || y.startsWith(x));
  }
  if (k !== "atividades") return false;
  const x = palavras(a), y = palavras(b);   // a descrição longa não entra no quadro: basta que 8 em cada 10 palavras coincidam
  return 2 * [...x].filter((w) => y.has(w)).length >= 0.8 * (x.size + y.size);
};
// a norma escrita dentro da técnica: uma leitura a repete no campo da norma, e a outra não. O quadro lê os dois campos juntos
const normas = (p: Record<string, Campo>) => [...new Set(`${p.tecnica?.valor || ""} ${p.norma?.valor || ""}`.toLowerCase().replace(/\b(nr|nho)\W*0*(?=\d)/g, "$1").match(/\b(?:nr|nho)\d*/g) || [])].sort().join();
const mesmaNorma = (x: Record<string, Campo>, y: Record<string, Campo>) => {
  const t = (c: Campo) => ` ${(c?.valor || "").toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim()} `.replace(/^ +$/, ""), a = t(x.norma), b = t(y.norma);
  return (a.includes(b) || b.includes(a)) && igualar("tecnica", x.tecnica) === igualar("tecnica", y.tecnica) && !!normas(x) && normas(x) === normas(y);
};
export function comparar(a: Dados, b: Dados): { dados: Dados; divergencias: Div[] } {
  const dif = (g: string, ks: string[], x: Record<string, Campo>, y: Record<string, Campo>) => ks.filter((k) => !igual(k, x[k], y[k]) && !(k === "norma" && mesmaNorma(x, y))).map((k): Div => ({ k: `${g}.${k}`, b: y[k].valor || "" }));
  const divergencias = dif("cadastro", CADASTRO, a.cadastro, b.cadastro);
  // cada linha com a sua par: mesma data de início ou de fim, e ao menos dois dos quatro dados iguais; as mais parecidas primeiro
  const pares = a.periodos.flatMap((x, i) => b.periodos.map((y, j) => {
    const e = ["inicio", "fim", "agente", "intensidade"].map((k) => igual(k, x[k], y[k]));
    return { i, j, n: e[0] || e[1] ? e.filter(Boolean).length : 0 };
  })).filter((p) => p.n >= 2).sort((p, q) => q.n - p.n || Math.abs(p.i - p.j) - Math.abs(q.i - q.j));
  const de = new Map<number, number>(), usadas = new Set<number>();
  for (const p of pares) if (!de.has(p.i) && !usadas.has(p.j)) { de.set(p.i, p.j); usadas.add(p.j); }
  a.periodos.forEach((x, i) => divergencias.push(...(de.has(i) ? dif(`periodos.${i}`, PERIODO, x, b.periodos[de.get(i)!]) : [{ k: `periodos.${i}.linha`, so: 1 as const }])));
  const novas = b.periodos.filter((_, j) => !usadas.has(j));
  novas.forEach((_, n) => divergencias.push({ k: `periodos.${a.periodos.length + n}.linha`, so: 2 }));
  return { dados: { ...a, periodos: [...a.periodos, ...novas], falta_pagina: a.falta_pagina || b.falta_pagina }, divergencias };
}

// a linha que o colaborador excluiu sai da transcrição, e as chaves das seguintes acompanham a nova posição
export function semExcluidas(d: Dados, conf: Conf, div: Div[] | null) {
  const ficam = d.periodos.map((_, i) => i).filter((i) => !conf[`periodos.${i}.linha`]?.excluir);
  const nova = (k: string) => { const m = k.match(/^periodos\.(\d+)\.(.+)$/); if (!m) return k; const n = ficam.indexOf(+m[1]); return n < 0 ? null : `periodos.${n}.${m[2]}`; };
  return { dados: { ...d, periodos: ficam.map((i) => d.periodos[i]) }, conferencia: Object.fromEntries(Object.entries(conf).flatMap(([k, v]) => { const n = nova(k); return n ? [[n, v]] : []; })) as Conf,
    divergencias: div && div.flatMap((x) => { const n = nova(x.k); return n ? [{ ...x, k: n }] : []; }) };
}

// o que falta antes de concluir: as divergências entre as duas leituras; sem a segunda leitura, cada página
export function pendentes(d: Dados, conf: Conf, div: Div[] | null = null) {
  const ks = div ? div.map((x) => x.k) : [...new Set([d.cadastro, ...d.periodos].flatMap((g) => Object.values(g).map((c) => c.pagina)))].filter(Boolean).map((p) => `pagina.${p}`);
  return ks.filter((k) => !conf[k]?.ok);
}

// F1598 · o PPP entregue a uma rodada fica reservado para ela; a rodada interrompida o devolve quando o endereço do PDF vence
type Fila = { id: string; ppp_lendo_em?: string | null };
export const livre = (a: Fila, agora: number) => !a.ppp_lendo_em || Date.parse(a.ppp_lendo_em) < agora - 3600e3;
// reserva até n PPPs. Quem perde um documento para outra rodada passa aos seguintes
export async function reservar<T extends Fila>(fila: T[], n: number, pegar: (ids: string[]) => Promise<string[]>) {
  const meus: T[] = [];
  for (let i = 0; i < fila.length && meus.length < n;) {
    const lote = fila.slice(i, i + n - meus.length); i += lote.length;
    const ids = new Set(await pegar(lote.map((a) => a.id)));
    meus.push(...lote.filter((a) => ids.has(a.id)));
  }
  return meus;
}
// o pedido feito há menos de 3 minutos, antes deste e ainda sem rodada, já iniciou a rodada que lerá os dois
export const rodadaVindo = (pedidos: { em: string; ppp_lendo_em?: string | null }[], meu: number) =>
  pedidos.some((p) => Date.parse(p.em) < meu && Date.parse(p.em) > meu - 180e3 && livre({ id: "", ppp_lendo_em: p.ppp_lendo_em }, meu));

if (typeof Deno !== "undefined") {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const auth = { apikey: ANON, Authorization: `Bearer ${token}` };
    const u = await fetch(`${URL_SB}/auth/v1/user`, { headers: auth });
    if (!u.ok) return json({ erro: "sessão vencida, entre de novo no CRM" }, 401);
    const user = await u.json();
    const db = async (p: string, o: RequestInit = {}) => {
      const r = await fetch(`${URL_SB}/rest/v1/${p}`, { ...o, headers: { ...auth, "Content-Type": "application/json", Prefer: "return=representation", ...(o.headers || {}) } });
      if (!r.ok) throw new Error(`banco: ${r.status} ${(await r.text()).slice(0, 200)}`);
      return r.status === 204 ? [] : r.json();
    };
    const eu = (await db(`colaboradores?select=id,ativo&auth_id=eq.${user.id}`).catch(() => [])) as { id: string; ativo: boolean }[];
    if (!eu[0] || eu[0].ativo === false) return json({ erro: "só colaborador ativo do escritório" }, 403);
    const m = await req.json().catch(() => ({}));
    const uuid = /^[0-9a-f-]{36}$/i;
    const iniciar = async () => {
      const url = env("PPP_ROTINA_URL"), chave = env("PPP_ROTINA_TOKEN");
      if (!url || !chave) return false;
      const r = await fetch(url, { method: "POST", signal: AbortSignal.timeout(20000), headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json",
        "anthropic-version": "2023-06-01", "anthropic-beta": "experimental-cc-routine-2026-04-01" }, body: "{}" }).catch(() => null);
      if (!r?.ok) console.error("tarefa de leitura não iniciada", r?.status);
      return !!r?.ok;
    };
    // vários cliques seguidos iniciam uma única rodada
    const iniciarUma = async (meu: number) => {
      const [p, s] = await Promise.all([db("ppp_fila?select=em:ppp_pedido_em,ppp_lendo_em&ppp_pedido_em=not.is.null"),
        db("ppp_segunda_fila?select=em:segunda_pedida_em,ppp_lendo_em&segunda_pedida_em=not.is.null")]) as { em: string; ppp_lendo_em: string | null }[][];
      return rodadaVindo([...p, ...s], meu) || await iniciar();
    };
    try {
      if (m.acao === "concluir") {
        if (!uuid.test(String(m.id))) return json({ erro: "transcrição inválida" }, 400);
        const [t] = (await db(`ppp_transcricoes?select=id,dados,conferencia,divergencias&id=eq.${m.id}`)) as { dados: Dados; conferencia: Conf; divergencias: Div[] | null }[];
        if (!t) return json({ erro: "transcrição não encontrada" }, 404);
        const falta = pendentes(t.dados, t.conferencia || {}, t.divergencias);
        if (falta.length) return json({ erro: `confirme antes: ${falta.join(", ")}` }, 400);
        const f = semExcluidas(t.dados, t.conferencia || {}, t.divergencias);
        await db(`ppp_transcricoes?id=eq.${m.id}`, { method: "PATCH", body: JSON.stringify({ ...f, estado: "conferido", conferido_por: eu[0].id,
          conferido_em: new Date().toISOString(), texto: montar(f.dados, f.conferencia, true) }) });
        return json({ ok: true });
      }
      if (m.acao === "fila") {
        const n = Math.min(Math.max(Number(m.limite) || 10, 1), 20), lidos = new Set(Array.isArray(m.ja_lidos) ? m.ja_lidos : []);
        type Item = Fila & { nome: string; caminho: string; tamanho: number | null; paginas: number | null; ppp_pedido_em?: string | null };
        const [prim, seg] = await Promise.all([db("ppp_fila?select=id,nome,caminho,tamanho,paginas,ppp_pedido_em,ppp_lendo_em&order=ppp_pedido_em.desc.nullslast,criado_em.desc"),
          db("ppp_segunda_fila?select=id,nome,caminho,tamanho,paginas,ppp_lendo_em&order=segunda_pedida_em.desc.nullslast,criado_em")]) as [Item[], Item[]];
        // o pedido na hora, depois as segundas leituras, que liberam o PPP para uso, e por fim os ainda não lidos. A resposta não diz qual é qual
        const fila = [...prim.filter((a) => a.ppp_pedido_em), ...seg, ...prim.filter((a) => !a.ppp_pedido_em)]
          .filter((a) => livre(a, Date.now()) && !lidos.has(a.id));
        const meus = await reservar(fila, n, async (ids) => ((await db(`anexos?select=id&id=in.(${ids.join(",")})&or=(ppp_lendo_em.is.null,ppp_lendo_em.lt.${new Date(Date.now() - 3600e3).toISOString()})`,
          { method: "PATCH", body: JSON.stringify({ ppp_lendo_em: new Date().toISOString() }) })) as { id: string }[]).map((x) => x.id));
        const ppps = await Promise.all(meus.map(async (a) => {
          // o PDF sai do Storage com o acesso de quem pediu, por um endereço que vence em 1 hora
          const r = await fetch(`${URL_SB}/storage/v1/object/sign/anexos/${a.caminho.split("/").map(encodeURIComponent).join("/")}`, { method: "POST",
            headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 3600 }) });
          const u = r.ok ? (await r.json()).signedURL : null;
          return { anexo_id: a.id, nome: a.nome, paginas: a.paginas, tamanho: a.tamanho, url: u ? `${URL_SB}/storage/v1${u}` : null, erro: u ? undefined : `arquivo indisponível (${r.status})` };
        }));
        return json({ na_fila: fila.length, regras: REGRAS, ppps });
      }
      if (m.acao === "agora") {
        if (!uuid.test(String(m.anexo_id))) return json({ erro: "documento inválido" }, 400);
        // a hora do pedido é a do servidor, a mesma de criado_em da leitura, e não a do computador de quem clicou
        const meu = Date.now();
        await db(`anexos?id=eq.${m.anexo_id}`, { method: "PATCH", body: JSON.stringify({ ppp_pedido_em: new Date(meu).toISOString(), ppp_nao_lido: null, ppp_lendo_em: null }) });
        const [a] = (await db(`ppp_fila?select=id&id=eq.${m.anexo_id}`)) as { id: string }[];
        if (!a) return json({ erro: "este documento não está na fila de leitura" }, 409);
        return json({ iniciada: await iniciarUma(meu) });
      }
      if (m.acao === "segunda") {
        if (!uuid.test(String(m.id))) return json({ erro: "transcrição inválida" }, 400);
        const meu = Date.now(), t = (await db(`ppp_transcricoes?id=eq.${m.id}&estado=eq.a%20conferir&segunda=is.null`, { method: "PATCH", body: JSON.stringify({ segunda_pedida_em: new Date(meu).toISOString() }) })) as { anexo_id: string }[];
        if (!t.length) return json({ erro: "este PPP já tem a segunda leitura ou já foi conferido" }, 409);
        const [x] = (await db(`anexos?select=id,ppp_lendo_em&id=eq.${t[0].anexo_id}`)) as Fila[];
        return json({ iniciada: !!x && !livre(x, meu) || await iniciarUma(meu) }); // reservado: uma rodada já o lê
      }
      if (m.acao !== "gravar") return json({ erro: "ação desconhecida" }, 400);
      if (!uuid.test(String(m.anexo_id))) return json({ erro: "documento inválido" }, 400);
      // fora da fila não grava: o PPP já lido e conferido não se perde sem que alguém peça outra leitura no CRM
      const [a] = (await db(`ppp_fila?select=id,caso_id,cliente_id,paginas,ppp_pedido_em&id=eq.${m.anexo_id}`)) as { id: string; caso_id: string | null; cliente_id: string | null; paginas: number | null; ppp_pedido_em: string | null }[];
      if (!a) {
        const [s] = (await db(`ppp_segunda_fila?select=transcricao_id&id=eq.${m.anexo_id}`)) as { transcricao_id: string }[];
        if (!s) return json({ erro: "este documento não está na fila de leitura (já lido ou não encontrado)" }, 409);
        let v: Record<string, unknown>;
        if (m.nao_lido || m.partes) v = { segunda: { nao_lido: m.partes ? "o arquivo reúne mais de um PPP" : String(m.nao_lido).slice(0, 200) } };
        else {
          let segunda: Dados;
          try { segunda = validar(m); } catch (e) { return json({ erro: (e as Error).message }, 400); }
          const [t] = (await db(`ppp_transcricoes?select=dados,conferencia&id=eq.${s.transcricao_id}`)) as { dados: Dados; conferencia: Conf }[];
          const c = comparar(t.dados, segunda), conf = t.conferencia || {}, ok = !pendentes(c.dados, conf, c.divergencias).length;
          v = { ...c, segunda, texto: montar(c.dados, conf, ok), ...(ok ? { estado: "conferido", conferido_por: null, conferido_em: new Date().toISOString() } : {}) };
        }
        const g = (await db(`ppp_transcricoes?id=eq.${s.transcricao_id}&segunda=is.null&estado=eq.a%20conferir`, { method: "PATCH", body: JSON.stringify(v) })) as unknown[];
        return g.length ? json({ id: s.transcricao_id }) : json({ erro: "este documento não está na fila de leitura (já lido)" }, 409);
      }
      if (m.nao_lido) {
        await db(`anexos?id=eq.${a.id}`, { method: "PATCH", body: JSON.stringify({ ppp_nao_lido: String(m.nao_lido).slice(0, 200), ppp_pedido_em: null, ppp_lendo_em: null }) });
        return json({ ok: true });
      }
      if (m.partes) {
        const [o] = (await db(`anexos?select=caminho&id=eq.${a.id}`)) as { caminho: string }[];
        const arq = (c: string) => `${URL_SB}/storage/v1/object/anexos/${c.split("/").map(encodeURIComponent).join("/")}`;
        const r = await fetch(arq(o.caminho), { headers: auth });
        if (!r.ok) return json({ erro: `arquivo indisponível (${r.status})` }, 502);
        const { PDFDocument } = await import("npm:pdf-lib@1.17.1");
        const orig = await PDFDocument.load(await r.arrayBuffer()).catch(() => null);
        if (!orig) { // PDF protegido: resta separar pela tela
          await db(`anexos?id=eq.${a.id}`, { method: "PATCH", body: JSON.stringify({ ppp_nao_lido: "mais de um PPP no arquivo, que é protegido e não pôde ser separado", ppp_pedido_em: null, ppp_lendo_em: null }) });
          return json({ erro: "PDF protegido: retirado da fila, para a equipe separar" }, 422);
        }
        let partes: Parte[];
        try { partes = validarPartes(m.partes, orig.getPageCount()); } catch (e) { return json({ erro: (e as Error).message }, 400); }
        // a marca vem antes: duas execuções ao mesmo tempo não separam o mesmo arquivo duas vezes
        const dono = (await db(`anexos?id=eq.${a.id}&ppp_nao_lido=is.null`, { method: "PATCH", body: JSON.stringify({ ppp_nao_lido: `separado em ${partes.length} PPPs`, ppp_pedido_em: null, ppp_lendo_em: null }) })) as unknown[];
        if (!dono.length) return json({ erro: "este documento não está na fila de leitura (já separado)" }, 409);
        const feitos: string[] = [];
        try {
          const linhas = [];
          for (const [i, p] of partes.entries()) {
            const d = await PDFDocument.create();
            for (const pg of await d.copyPages(orig, p.paginas.map((n) => n - 1))) d.addPage(pg);
            const bytes = await d.save(), caminho = `${a.cliente_id}/${a.id}-${crypto.randomUUID()}-ppp-${i + 1}.pdf`;
            const s = await fetch(arq(caminho), { method: "POST", headers: { ...auth, "Content-Type": "application/pdf" }, body: bytes as BodyInit });
            if (!s.ok) throw new Error(`envio do PDF: ${s.status}`);
            feitos.push(caminho);
            linhas.push({ caso_id: a.caso_id, cliente_id: a.cliente_id, autor_id: eu[0].id, nome: p.nome, caminho, tipo: "application/pdf", tamanho: bytes.length, paginas: p.paginas.length, ppp_pedido_em: new Date().toISOString() });
          }
          const nv = (await db("anexos", { method: "POST", body: JSON.stringify(linhas) })) as unknown[];
          return json({ separados: nv.length });
        } catch (e) { // nada pela metade: os PDFs saem e o arquivo volta à fila
          for (const c of feitos) await fetch(arq(c), { method: "DELETE", headers: auth }).catch(() => null);
          await db(`anexos?id=eq.${a.id}`, { method: "PATCH", body: JSON.stringify({ ppp_nao_lido: null, ppp_pedido_em: new Date().toISOString(), ppp_lendo_em: null }) });
          throw e;
        }
      }
      let dados: Dados;
      try { dados = validar(m); } catch (e) { return json({ erro: (e as Error).message }, 400); }
      const [t] = (await db("ppp_transcricoes?on_conflict=anexo_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify({ anexo_id: a.id, caso_id: a.caso_id, cliente_id: a.cliente_id, dados, texto: montar(dados), paginas: a.paginas,
          estado: "a conferir", conferencia: {}, conferido_por: null, conferido_em: null, analise: null, segunda: null, divergencias: null, segunda_pedida_em: a.ppp_pedido_em && new Date().toISOString(), criado_por: eu[0].id, criado_em: new Date().toISOString() }) })) as { id: string }[];
      await db(`anexos?id=eq.${a.id}`, { method: "PATCH", body: JSON.stringify({ ppp_lendo_em: null }) }); // livre para a segunda leitura, em outra rodada
      // o PPP pedido na hora recebe já a segunda leitura, em outra execução; ela começa uma só vez, depois do último pedido
      if (a.ppp_pedido_em && !((await db("ppp_fila?select=id&ppp_pedido_em=not.is.null&limit=1")) as unknown[]).length) await iniciar();
      return json({ id: t.id });
    } catch (e) { return json({ erro: String(e).slice(0, 300) }, 500); }
  });
}
