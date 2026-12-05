// CLAUDE DENTRO DO CASO · Edge Function `caso_claude` (F1091, decisão do Paulo em 05.12.2026)
//
// Pergunta ou leitura: grava a pergunta e uma resposta 'pendente' em caso_claude_msgs, devolve o id e
// responde em segundo plano. O Claude lê o processo pelo conector do CRM (mcp-crm), com o token de quem
// perguntou e apenas as ferramentas de leitura; nada grava no caso. O CRM consulta a linha até 'pronto'.
// Somente colaborador ativo (verify_jwt = true).
//
// Pedido: POST { caso_id, titulo, pedido } · rápido: { caso_id | cliente_id, pedido, rapido: true } → { texto }, sem gravar · Resposta: { id, pergunta_id } · { erro }

const env = (k: string) => (typeof Deno !== "undefined" ? Deno.env.get(k) : undefined) || "";
const URL_SB = env("SUPABASE_URL").replace(/\/$/, "");
const ANON = env("SUPABASE_ANON_KEY");
const CHAVE_IA = env("ANTHROPIC_API_KEY");
const MODELO = env("CASO_CLAUDE_MODELO") || "claude-opus-5-5";
// F1095 · a barra Pergunte à IA pede resposta rápida (Paulo, 05.12): modelo rápido e esforço baixo
const MODELO_RAPIDO = env("CASO_CLAUDE_MODELO_RAPIDO") || "claude-haiku-5-5";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", ...cors } });

// apenas leitura: o que grava no caso continua pelos botões do CRM
export const LEITURA = ["buscar_clientes", "ficha_cliente", "anotacoes_caso", "analises_caso", "tarefas_caso",
  "documentos_caso", "ler_documento", "processo_inteiro", "agenda", "novidades", "equipe"];

export const SISTEMA = `Você é o assistente jurídico do escritório de advocacia previdenciária, dentro da ficha do caso no CRM.
Lê o processo pelo conector do CRM e responde ao colaborador que perguntou. Regras:
- Leia antes de responder. Cite cada fato pelo documento e pelas fls., ou pela data da anotação.
- Nunca invente dado, data, artigo ou precedente. O que não estiver nos autos ou no CRM, escreva "Não localizado".
- Português formal do Brasil, conclusão primeiro, parágrafos curtos, sem travessão e sem emoji.
- Você apenas lê. Não diga que gravou, anotou ou enviou algo.`;

// F1097 · a barra Pergunte à IA: resposta de uma linha, para o colaborador ler com o cliente à frente (Paulo, 05.12)
export const SISTEMA_RAPIDO = `Você responde, dentro do CRM de um escritório de advocacia previdenciária, à pergunta rápida de um colaborador sobre um caso.
Responda em UMA linha, apenas o dado pedido, na forma da pergunta. Exemplo: "Quando solicitamos esse benefício?" → "25/04/2025."
Procure primeiro nos dados do caso enviados na mensagem; consulte o conector do CRM só se o dado não estiver lá.
Se não encontrar, responda exatamente "Não sei." Sem explicação, sem fonte, sem markdown, sem travessão.`;

export function corpo(pedido: string, historico: { papel: string; texto: string }[], token: string, rapido = false) {
  const msgs: { role: string; content: string }[] = [];
  for (const h of rapido ? [] : historico) {
    const role = h.papel === "resposta" ? "assistant" : "user";
    if (!h.texto) continue;
    if (msgs.length && msgs[msgs.length - 1].role === role) msgs[msgs.length - 1].content += "\n\n" + h.texto;
    else msgs.push({ role, content: h.texto });
  }
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (msgs.length && msgs[msgs.length - 1].role === "user") msgs.pop(); // pergunta sem resposta não volta
  msgs.push({ role: "user", content: pedido });
  return {
    model: rapido ? MODELO_RAPIDO : MODELO, max_tokens: rapido ? 2000 : 16000, fallbacks: "default",
    ...(rapido ? {} : { thinking: { type: "adaptive" } }), output_config: { effort: rapido ? "low" : "medium" },
    system: rapido ? SISTEMA_RAPIDO : SISTEMA,
    mcp_servers: [{ type: "url", url: `${URL_SB}/functions/v1/mcp-crm`, name: "crm", authorization_token: token }],
    tools: [{ type: "mcp_toolset", mcp_server_name: "crm", default_config: { enabled: false },
      configs: Object.fromEntries(LEITURA.map((n) => [n, { enabled: true }])) }],
    messages: msgs,
  };
}

export function textoDa(d: { stop_reason?: string; content?: { type: string; text?: string }[] }) {
  if (d.stop_reason === "refusal") throw new Error("o modelo recusou este pedido");
  const t = (d.content || []).filter((c) => c.type === "text").map((c) => c.text || "").join("").trim();
  if (!t) throw new Error("a IA não devolveu texto; tente de novo");
  return d.stop_reason === "max_tokens" ? t + "\n\n(Resposta cortada no limite de tamanho.)" : t;
}

async function perguntar(pedido: string, historico: { papel: string; texto: string }[], token: string, rapido: boolean) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": CHAVE_IA, "anthropic-version": "2023-06-01", "anthropic-beta": "mcp-client-2025-11-20,server-side-fallback-2026-07-01", "content-type": "application/json" },
    body: JSON.stringify(corpo(pedido, historico, token, rapido)),
  });
  if (!r.ok) throw new Error(`Claude: ${r.status} ${(await r.text()).slice(0, 300)}`);
  return textoDa(await r.json());
}

async function responder(db: (p: string, o?: RequestInit) => Promise<unknown>, id: string, pedido: string, historico: { papel: string; texto: string }[], token: string) {
  let texto = "", estado = "pronto";
  try { texto = await perguntar(pedido, historico, token, false); } catch (e) { texto = String(e).slice(0, 500); estado = "erro"; }
  await db(`caso_claude_msgs?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ texto, estado }) }).catch(() => {});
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
    const caso = String(m.caso_id || "");
    const cli = String(m.cliente_id || "");   // F1099 · a barra rápida aceita cliente sem caso
    const pedido = String(m.pedido || "").trim().slice(0, 20000);
    const titulo = String(m.titulo || "").trim().slice(0, 200) || pedido.slice(0, 120);
    const uuid = /^[0-9a-f-]{36}$/i;
    if (!uuid.test(caso) && !(m.rapido && uuid.test(cli))) return json({ erro: "caso inválido" }, 400);
    if (pedido.length < 3) return json({ erro: "escreva o pedido" }, 400);
    if (!CHAVE_IA) return json({ erro: "falta o segredo ANTHROPIC_API_KEY na função" }, 500);
    // F1099 · a barra Pergunte à IA responde na hora e nada fica gravado (Paulo, 05.12)
    if (m.rapido) {
      try { return json({ texto: await perguntar(pedido, [], token, true) }); }
      catch (e) { return json({ erro: String(e).slice(0, 300) }, 502); }
    }
    try {
      const historico = (await db(`caso_claude_msgs?select=papel,texto&caso_id=eq.${caso}&papel=neq.pedido&estado=eq.pronto&order=criado_em.desc&limit=6`) as { papel: string; texto: string }[]).reverse();
      const [q] = (await db("caso_claude_msgs", { method: "POST", body: JSON.stringify({ caso_id: caso, autor_id: eu[0].id, papel: "pergunta", titulo, texto: pedido }) })) as { id: string }[];
      const [a] = (await db("caso_claude_msgs", { method: "POST", body: JSON.stringify({ caso_id: caso, papel: "resposta", estado: "pendente", pai_id: q.id }) })) as { id: string }[];
      const tarefa = responder(db, a.id, pedido, historico, token);
      // deno-lint-ignore no-explicit-any
      const rt = (globalThis as any).EdgeRuntime;
      if (rt?.waitUntil) rt.waitUntil(tarefa); else await tarefa;
      return json({ id: a.id, pergunta_id: q.id });
    } catch (e) {
      return json({ erro: String(e).slice(0, 300) }, 500);
    }
  });
}
