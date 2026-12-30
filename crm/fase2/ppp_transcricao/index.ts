// LEITURA DO PPP DIGITALIZADO · Edge Function `ppp_transcricao` (F1580, pedido do Paulo em 30.12.2026)
//
// A IA lê o PDF do PPP como documento (sem conversão) e devolve a transcrição campo a campo, com a página e o estado
// de cada campo ("lido", "ilegível", "cortado", "em branco"), sem deduzir, arredondar nem converter unidade. A
// transcrição nasce "a conferir"; a conferência campo a campo é do colaborador, no CRM, e "concluir" a encerra.
// Somente colaborador ativo; roda apenas pelo botão Ler PPP (nunca de forma automática).
//
// Pedido: POST { acao: "ler", anexo_id } → { id, paginas } · { acao: "concluir", id } → { ok } · Resposta de erro: { erro }

const env = (k: string) => (typeof Deno !== "undefined" ? Deno.env.get(k) : undefined) || "";
const URL_SB = env("SUPABASE_URL").replace(/\/$/, "");
const ANON = env("SUPABASE_ANON_KEY");
const CHAVE_IA = env("ANTHROPIC_API_KEY");
const MODELO = env("CASO_CLAUDE_MODELO") || "claude-sonnet-5-6";   // a mesma constante do caso_claude
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", ...cors } });

export const CADASTRO = ["empresa", "cnpj", "admissao", "emissao", "representante_legal"];
export const PERIODO = ["inicio", "fim", "setor", "cargo", "funcao", "cbo", "gfip", "atividades", "agente", "intensidade",
  "tecnica", "norma", "epc_eficaz", "epi_eficaz", "ca", "responsavel", "conselho", "responsavel_periodo"];
// a conferência individual de cada período: as datas (início e fim juntos), a intensidade e a técnica
export const INDIVIDUAIS = ["datas", "intensidade", "tecnica"];

const campo = { type: "object", additionalProperties: false, required: ["valor", "pagina", "estado"], properties: {
  valor: { type: ["string", "null"] }, pagina: { type: ["integer", "null"] },
  estado: { type: "string", enum: ["lido", "ilegível", "cortado", "em branco"] } } };
const obj = (ks: string[]) => ({ type: "object", additionalProperties: false, required: ks, properties: Object.fromEntries(ks.map((k) => [k, { $ref: "#/$defs/campo" }])) });
export const ESQUEMA = { type: "object", additionalProperties: false, required: ["cadastro", "periodos", "observacao"], $defs: { campo },
  properties: { cadastro: obj(CADASTRO), periodos: { type: "array", items: obj(PERIODO) }, observacao: { type: "string" } } };

export const SISTEMA = `Você transcreve um Perfil Profissiográfico Previdenciário (PPP) para a equipe de um escritório de advocacia previdenciária.
Transcreva, não interprete. Regras:
- Cada campo leva o valor exatamente como está escrito no PPP, a página em que aparece e o estado.
- Estado "lido": o valor está inteiro e legível. "ilegível": há texto, mas não se lê com segurança. "cortado": a digitalização cortou o campo (margem, dobra, página). "em branco": o campo existe e está vazio. Campo ilegível, cortado ou em branco leva valor null.
- Nunca deduza um valor de outro campo, nunca complete data, número ou código e nunca arredonde. "85,40 dB(A)" é "85,40 dB(A)", e não "85 dB"; "superior a 90 dB" é "superior a 90 dB", e não "90 dB". Não converta unidade.
- Um período de exposição por linha da seção 15 (fator de risco). Repita em cada período o setor, o cargo, a função, o CBO e o código GFIP da seção 13 que cobre aquelas datas, e o responsável pelos registros ambientais da seção 16 do mesmo período, com o conselho (CREA, CRM) e o período dele.
- intensidade: o número com a unidade escrita. tecnica: a técnica de medição escrita (dosimetria, NHO-01, NR-15). norma: a norma citada. epc_eficaz e epi_eficaz: "S" ou "N" como marcados. ca: os números de CA dos EPI, separados por vírgula.
- O PDF pode reunir fotos do mesmo PPP, com página fora de ordem, repetida ou partida em duas fotos. O período que aparece em mais de uma foto é transcrito uma única vez.
- Datas no formato dd/mm/aaaa, como estão. Sem período de exposição preenchido, devolva a lista vazia.
- observacao: uma ou duas frases sobre o que impediu a leitura, como página cortada ou digitalização ruim; vazia se nada impediu.`;

type Campo = { valor: string | null; pagina: number | null; estado: string };
type Dados = { cadastro: Record<string, Campo>; periodos: Record<string, Campo>[]; observacao?: string };
type Conf = Record<string, { ok?: boolean; ia?: string | null; valor?: string | null; por?: string; em?: string }>;

export function corpo(b64: string) {
  return {
    model: MODELO, max_tokens: 32000, fallbacks: "default", output_config: { effort: "medium", format: { type: "json_schema", schema: ESQUEMA } },
    system: SISTEMA,
    messages: [{ role: "user", content: [
      { type: "document", source: { type: "base64", media_type: "application/pdf", data: b64 } },
      { type: "text", text: "Transcreva este PPP conforme as regras." }] }],
  };
}

// a resposta da IA: o JSON do último bloco de texto, depois de conferir o motivo da parada
export function leitura(d: { stop_reason?: string; content?: { type: string; text?: string }[] }): Dados {
  if (d.stop_reason === "refusal") throw new Error("a IA recusou a leitura deste documento");
  if (d.stop_reason === "max_tokens") throw new Error("o PPP é longo demais para uma leitura; divida o PDF");
  if (d.stop_reason === "schema_enforcement_failed") throw new Error("a IA não devolveu a transcrição no formato; tente de novo");
  const t = (d.content || []).filter((c) => c.type === "text").pop()?.text || "";
  const o = JSON.parse(t);
  if (!o || !o.cadastro || !Array.isArray(o.periodos)) throw new Error("transcrição incompleta; tente de novo");
  return o;
}

// o valor que vale: o corrigido na conferência, ou o da IA
const val = (c: Campo | undefined, k: string, conf: Conf) => (k in conf && conf[k].valor !== undefined ? conf[k].valor : c?.estado === "lido" ? c.valor : null) || "";
const tipoDe = (ag: string) => /ru[íi]do|calor|frio|vibra|radia|press/i.test(ag) ? "F" : /biol|v[íi]rus|bact|fung|paras/i.test(ag) ? "B" : "Q";

// o texto no formato que lerPppTexto lê (dossiê, retificação do PPP, ler_documento e processo_inteiro)
export function montar(d: Dados, conf: Conf = {}, conferido = false) {
  const c = (k: string) => val(d.cadastro[k], `cadastro.${k}`, conf);
  const ls = [`Perfil Profissiográfico Previdenciário - PPP (transcrito pela IA, ${conferido ? "conferido" : "a conferir"})`,
    "1 - CNPJ do Domicílio Tributário", `${c("cnpj") || "--------"} ${c("empresa") || "Empresa não lida"} 0000-0/00`,
    `Admissão: ${c("admissao") || "?"} · Emissão: ${c("emissao") || "?"} · Representante legal: ${c("representante_legal") || "?"}`,
    "15 - EXPOSIÇÃO A FATORES DE RISCOS:"];
  const resp: string[] = [];
  d.periodos.forEach((p, i) => {
    const v = (k: string) => val(p[k], `periodos.${i}.${k}`, conf);
    const ag = v("agente") || "Agente não lido", it = v("intensidade"), n = /ru[íi]do/i.test(ag) && it.match(/\d+(?:[.,]\d+)?/);
    ls.push(`${tipoDe(ag)} 00.00.000 - ${ag} ${n ? `${n[0]} decibel ${it.replace(n[0], "").trim()}` : it} ${v("tecnica")} ${v("norma")} EPC ${v("epc_eficaz") || "?"} CA ${v("ca") || "?"} ${v("epi_eficaz") || "?"}`.replace(/\s+/g, " "),
      `${v("inicio") || "?"} a ${v("fim") || "?"}`,
      `Setor: ${v("setor") || "?"} · Cargo: ${v("cargo") || "?"} · Função: ${v("funcao") || "?"} · CBO: ${v("cbo") || "?"} · GFIP: ${v("gfip") || "?"}`);
    const r = [v("responsavel"), v("conselho"), v("responsavel_periodo")].filter(Boolean).join(" · ");
    if (r && !resp.includes(r)) resp.push(r);
  });
  ls.push("16 - RESPONSÁVEL PELOS REGISTROS AMBIENTAIS:", ...(resp.length ? resp : ["(em branco)"]));
  return ls.join("\n");
}

// a leitura passa do limite de espera do Supabase (150 s sem resposta dá 504): a resposta começa já, um espaço a cada 10 s a
// mantém aberta (o JSON aceita espaço antes) e o resultado ou { erro } vem no fim. waitUntil: fechar a tela não perde a leitura
export function emEspera(tarefa: Promise<unknown>, passo = 10000) {
  const fim = tarefa.catch((e) => ({ erro: String((e && e.message) || e).slice(0, 300) }));
  // deno-lint-ignore no-explicit-any
  (globalThis as any).EdgeRuntime?.waitUntil?.(fim);
  const enc = new TextEncoder();
  let t: ReturnType<typeof setInterval>;
  return new Response(new ReadableStream({
    start(c) {
      c.enqueue(enc.encode(" "));
      t = setInterval(() => c.enqueue(enc.encode(" ")), passo);
      fim.then((o) => { clearInterval(t); try { c.enqueue(enc.encode(JSON.stringify(o))); c.close(); } catch { /* a tela foi fechada */ } });
    },
    cancel() { clearInterval(t); },
  }), { headers: { "Content-Type": "application/json", ...cors } });
}

// o que falta confirmar um a um antes de concluir
export function pendentes(d: Dados, conf: Conf) {
  return d.periodos.flatMap((_, i) => INDIVIDUAIS.map((k) => `periodos.${i}.${k}`)).filter((k) => !conf[k]?.ok);
}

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
    try {
      if (m.acao === "concluir") {
        if (!uuid.test(String(m.id))) return json({ erro: "transcrição inválida" }, 400);
        const [t] = (await db(`ppp_transcricoes?select=id,dados,conferencia&id=eq.${m.id}`)) as { dados: Dados; conferencia: Conf }[];
        if (!t) return json({ erro: "transcrição não encontrada" }, 404);
        const falta = pendentes(t.dados, t.conferencia || {});
        if (falta.length) return json({ erro: `confirme antes: ${falta.join(", ")}` }, 400);
        await db(`ppp_transcricoes?id=eq.${m.id}`, { method: "PATCH", body: JSON.stringify({ estado: "conferido", conferido_por: eu[0].id,
          conferido_em: new Date().toISOString(), texto: montar(t.dados, t.conferencia || {}, true) }) });
        return json({ ok: true });
      }
      if (!uuid.test(String(m.anexo_id))) return json({ erro: "documento inválido" }, 400);
      if (!CHAVE_IA) return json({ erro: "falta o segredo ANTHROPIC_API_KEY na função" }, 500);
      const [a] = (await db(`anexos?select=id,caso_id,cliente_id,caminho,tipo,paginas&id=eq.${m.anexo_id}`)) as { id: string; caso_id: string | null; cliente_id: string | null; caminho: string; tipo: string; paginas: number | null }[];
      if (!a) return json({ erro: "documento não encontrado" }, 404);
      return emEspera((async () => {
        const f = await fetch(`${URL_SB}/storage/v1/object/anexos/${a.caminho.split("/").map(encodeURIComponent).join("/")}`, { headers: auth });
        if (!f.ok) throw new Error(`não abri o PDF (${f.status})`);
        const bytes = new Uint8Array(await f.arrayBuffer());
        if (bytes.length > 22 * 1024 * 1024) throw new Error("PDF acima de 22 MB; divida o arquivo");   // a API aceita 32 MB já em base64
        let b64 = ""; for (let i = 0; i < bytes.length; i += 0x8000) b64 += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST",
          headers: { "x-api-key": CHAVE_IA, "anthropic-version": "2023-06-01", "anthropic-beta": "server-side-fallback-2026-07-01", "content-type": "application/json" },
          body: JSON.stringify(corpo(btoa(b64))) });
        if (!r.ok) throw new Error(`IA: ${r.status} ${(await r.text()).slice(0, 300)}`);
        const dados = leitura(await r.json());
        const [t] = (await db("ppp_transcricoes?on_conflict=anexo_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" },
          body: JSON.stringify({ anexo_id: a.id, caso_id: a.caso_id, cliente_id: a.cliente_id, dados, texto: montar(dados), paginas: a.paginas,
            estado: "a conferir", conferencia: {}, conferido_por: null, conferido_em: null, analise: null, criado_por: eu[0].id, criado_em: new Date().toISOString() }) })) as { id: string }[];
        return { id: t.id, paginas: a.paginas };
      })());
    } catch (e) { return json({ erro: String(e).slice(0, 300) }, 500); }
  });
}
