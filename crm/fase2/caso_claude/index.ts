// CLAUDE DENTRO DO CASO · Edge Function `caso_claude` (F1091, decisão do Paulo em 05.12.2026)
//
// Pergunta ou leitura: grava a pergunta e uma resposta 'pendente' em caso_claude_msgs, devolve o id e
// responde em segundo plano. O Claude lê o processo pelo conector do CRM (mcp-crm), com o token de quem
// perguntou e apenas as ferramentas de leitura; nada grava no caso. O CRM consulta a linha até 'pronto'.
// Somente colaborador ativo (verify_jwt = true).
//
// Pedido: POST { caso_id, titulo, pedido } · rápido: { caso_id | cliente_id, pedido, rapido: true } → { texto }, sem gravar
// · resumo do caso (F1102): { caso_id, pedido, resumo: true } → { texto }; o CRM grava em casos.resumo · Resposta: { id, pergunta_id } · { erro }

const env = (k: string) => (typeof Deno !== "undefined" ? Deno.env.get(k) : undefined) || "";
const URL_SB = env("SUPABASE_URL").replace(/\/$/, "");
const ANON = env("SUPABASE_ANON_KEY");
const CHAVE_IA = env("ANTHROPIC_API_KEY");
const MODELO = env("CASO_CLAUDE_MODELO") || "claude-sonnet-5-6";
// F1095 · a barra Pergunte à IA pede resposta rápida (Paulo, 05.12): modelo rápido e esforço baixo
const MODELO_RAPIDO = env("CASO_CLAUDE_MODELO_RAPIDO") || "claude-sonnet-5-6";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", ...cors } });

// apenas leitura: o que grava no caso continua pelos botões do CRM
export const LEITURA = ["buscar_clientes", "ficha_cliente", "anotacoes_caso", "analises_caso", "tarefas_caso",
  "documentos_caso", "ler_documento", "processo_inteiro", "agenda", "novidades", "equipe",
  "conversas_whatsapp", "ler_conversa_whatsapp", "documentos_drive"];   // F1374 · WhatsApp e pasta do Drive (Paulo, 19.12)

export const SISTEMA = `Você é o assistente jurídico do escritório de advocacia previdenciária, dentro da ficha do caso no CRM.
Lê o processo pelo conector do CRM e responde ao colaborador que perguntou. Regras:
- Leia antes de responder. Cite cada fato pelo documento e pelas fls., ou pela data da anotação ou da mensagem.
- Fontes: ficha_cliente, anotacoes_caso e tarefas_caso; documentos_caso, ler_documento e processo_inteiro (peças do processo); ler_conversa_whatsapp com o cliente_id; agenda; documentos_drive (pasta do cliente no Google Drive: listar=true e depois arquivos=[ids] para ler por inteiro). Consulte as que o pedido exigir; em parecer, leia todas antes de concluir.
- Nunca invente dado, data, artigo ou precedente. O que não estiver nos autos ou no CRM, escreva "Não localizado".
- Português formal do Brasil, conclusão primeiro, parágrafos curtos, sem travessão e sem emoji.
- Você apenas lê. Não diga que gravou, anotou ou enviou algo.`;

// F1097 · a barra Pergunte à IA: resposta de uma linha, para o colaborador ler com o cliente à frente (Paulo, 05.12)
export const SISTEMA_RAPIDO = `Você responde, dentro do CRM de um escritório de advocacia previdenciária, à pergunta rápida de um colaborador sobre um caso.
Responda em UMA linha, apenas o dado pedido, na forma da pergunta. Exemplo: "Quando solicitamos esse benefício?" → "25/04/2025."
Procure primeiro nos dados do caso enviados na mensagem; consulte o conector do CRM só se o dado não estiver lá.
Se não encontrar, responda exatamente "Não sei." Sem explicação, sem fonte, sem markdown, sem travessão.`;

// F1102 · o resumo do caso em texto corrido (Paulo, 06.12.2026): parte do anterior e acrescenta o que há de novo
export const SISTEMA_RESUMO = `Você redige o resumo de um caso previdenciário para a equipe do escritório, a partir do resumo anterior e de tudo o que o CRM tem do caso (dados, andamentos do escritório, do INSS, do CRPS e do Judicial, prazos e tarefas), enviados na mensagem.
Regras (Paulo, 06.12: somente o essencial):
- Texto corrido e curto, aberto por "O caso trata de", com o benefício, o NB e a DER. Um parágrafo por fase (INSS, CRPS, Judicial), de uma a três frases; ao todo, até 700 caracteres.
- Apenas o que decide o caso: requerimento, decisão e motivo, recurso ou ação (número e juízo), perícia, resultado, implantação e pagamento, e a situação atual com a próxima data em aberto (prazo, perícia, atendimento).
- Fora do resumo: providência interna (digitalização, pedido de documento, e-mail, carga, cadastro), conversa com o cliente, contrarrazões e distribuição de rotina, nome de servidor, perito, conselheiro ou terceiro, telefone, e-mail e erro de cadastro.
- Parta do resumo anterior: mantenha o essencial dele, condense-o se for longo e acrescente apenas o que há de novo; corrija apenas o que os dados novos desmentirem.
- Datas em DD/MM/AAAA. Nunca invente dado; use apenas os dados enviados e, se faltar dado essencial, o conector do CRM.
- O primeiro parágrafo é o que abre por "O caso trata de"; os demais seguem a ordem cronológica.
- Português formal do Brasil, voz ativa, sem títulos, listas, markdown, travessão ou emoji. Não acrescente nota, ressalva ou comentário ao leitor. Devolva apenas o texto, com os parágrafos separados por linha em branco.`;

// a mesma pergunta escrita de outro jeito (maiúsculas, acento, pontuação) cai na mesma chave
// F1114 · Corrigir a ficha: o pedido em uma frase vira uma lista fechada de alterações, que o CRM confirma, aplica e desfaz
export const CAMPOS_FICHA = ["nome","dn","sexo","rg","rg_orgao","profissao","estado_civil","logradouro","numero","complemento","bairro","cidade","uf","cep","nome_mae","pis_nit","indicado_por"];
export const SISTEMA_CORRIGIR = `Você converte o pedido de correção da ficha de um cliente, feito por um colaborador do escritório, em alterações.
Responda SOMENTE um JSON, sem texto fora dele: {"acoes":[...],"resumo":"uma frase com o que muda"}.
Ações permitidas:
- {"tipo":"campo","campo":<um de ${CAMPOS_FICHA.join(", ")}>,"valor":"novo valor"} (data no formato DD/MM/AAAA, como na ficha);
- {"tipo":"processo_remover","caso_id":"...","numero":"..."} para tirar um processo judicial do caso;
- {"tipo":"processo_nao_nosso","caso_id":"...","numero":"..."} para manter o processo apenas em acompanhamento, como de outro advogado;
- {"tipo":"processo_mover","caso_id":"<caso de origem>","para_caso":"...","numero":"..."} para passar um processo judicial a outro caso do cliente;
- {"tipo":"numero_incluir","caso_id":"...","lista":"nbs"|"protocolos"|"crps_nups","numero":"só dígitos"} para registrar no caso um NB (nbs), um protocolo de requerimento do INSS (protocolos) ou o NUP de recurso administrativo ao CRPS (crps_nups);
- {"tipo":"numero_mover","caso_id":"<origem>","para_caso":"...","lista":"nbs"|"protocolos"|"crps_nups","numero":"..."} para passar esse número a outro caso;
- {"tipo":"andamento_mover","andamento_id":"...","caso_id":"<origem>","para_caso":"..."} para passar um andamento a outro caso.
Use somente ids e números que constem da ficha ou dos dados do CRM enviados. Quando o pedido disser que o processo "não é nosso" e pedir para tirar ou retirar, use processo_remover.
Localize você mesmo nos dados do CRM (casos, andamentos do INSS e do CRPS) o número, a data e o caso a que o pedido se refere: a DER identifica o requerimento, e o recurso administrativo é o NUP de 17 dígitos citado nos andamentos do CRPS ou do INSS. Nunca peça ao colaborador o que esses dados mostram.
Se o pedido não couber nessas ações ou os dados não trouxerem o número, devolva {"acoes":[],"resumo":"explique em uma frase o que falta"}.`;

export function acoesDe(t: string) {
  const j = JSON.parse((t.match(/\{[\s\S]*\}/) || ["{}"])[0]);
  const id = (x: unknown) => /^[0-9a-f-]{36}$/i.test(String(x)), num = (x: unknown, n = 10) => String(x || "").replace(/\D/g, "").length >= n;
  const acoes = (Array.isArray(j.acoes) ? j.acoes : []).filter((a: Record<string, unknown>) =>
    (a.tipo === "campo" && CAMPOS_FICHA.includes(String(a.campo)) && typeof a.valor === "string")
    || ((a.tipo === "processo_remover" || a.tipo === "processo_nao_nosso") && id(a.caso_id) && num(a.numero))
    || (a.tipo === "processo_mover" && id(a.caso_id) && id(a.para_caso) && num(a.numero))
    || ((a.tipo === "numero_incluir" || (a.tipo === "numero_mover" && id(a.para_caso))) && id(a.caso_id) && ["nbs", "protocolos", "crps_nups"].includes(String(a.lista)) && num(a.numero, 8))
    || (a.tipo === "andamento_mover" && id(a.andamento_id) && id(a.caso_id) && id(a.para_caso)));
  for (const a of acoes) if (a.lista) a.numero = String(a.numero).replace(/\D/g, "");
  return { acoes, resumo: String(j.resumo || "").slice(0, 300) };
}

export function chaveDe(dono: string, q: string) {
  return dono + ":" + q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function corpo(pedido: string, historico: { papel: string; texto: string }[], token: string, rapido = false, resumo = false, corrigir = false) {
  const msgs: { role: string; content: string }[] = [];
  for (const h of rapido || resumo ? [] : historico) {
    const role = h.papel === "resposta" ? "assistant" : "user";
    if (!h.texto) continue;
    if (msgs.length && msgs[msgs.length - 1].role === role) msgs[msgs.length - 1].content += "\n\n" + h.texto;
    else msgs.push({ role, content: h.texto });
  }
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (msgs.length && msgs[msgs.length - 1].role === "user") msgs.pop(); // pergunta sem resposta não volta
  msgs.push({ role: "user", content: pedido });
  return {
    model: rapido ? MODELO_RAPIDO : MODELO, max_tokens: rapido || resumo ? 4000 : 16000, fallbacks: "default",
    ...(rapido || resumo ? {} : { thinking: { type: "adaptive" } }), output_config: { effort: rapido || resumo ? "low" : "medium" },
    system: corrigir ? SISTEMA_CORRIGIR : rapido ? SISTEMA_RAPIDO : resumo ? SISTEMA_RESUMO : SISTEMA,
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

// F1102 · o resumo é só o texto: corta nota ao leitor depois de "---" e põe à frente o parágrafo "O caso trata de"
export function limpaResumo(t: string) {
  const ps = t.split(/\n\s*-{3,}\s*\n/)[0].split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const i = ps.findIndex((p) => /^O caso trata de/.test(p));
  if (i > 0) ps.unshift(...ps.splice(i, 1));
  return ps.join("\n\n");
}

async function perguntar(pedido: string, historico: { papel: string; texto: string }[], token: string, rapido: boolean, resumo = false, corrigir = false) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": CHAVE_IA, "anthropic-version": "2023-06-01", "anthropic-beta": "mcp-client-2025-11-20,server-side-fallback-2026-07-01", "content-type": "application/json" },
    body: JSON.stringify(corpo(pedido, historico, token, rapido, resumo || corrigir, corrigir)),
  });
  if (!r.ok) throw new Error(`Claude: ${r.status} ${(await r.text()).slice(0, 300)}`);
  const t = textoDa(await r.json());
  return resumo ? limpaResumo(t) : t;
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
    const cli = String(m.cliente_id || "");   // F1100 · a barra rápida aceita cliente sem caso
    const pedido = String(m.pedido || "").trim().slice(0, m.resumo ? 90000 : 20000);
    const titulo = String(m.titulo || "").trim().slice(0, 200) || pedido.slice(0, 120);
    const uuid = /^[0-9a-f-]{36}$/i;
    if (!uuid.test(caso) && !((m.rapido || m.corrigir) && uuid.test(cli))) return json({ erro: "caso inválido" }, 400);
    if (pedido.length < 3) return json({ erro: "escreva o pedido" }, 400);
    if (!CHAVE_IA) return json({ erro: "falta o segredo ANTHROPIC_API_KEY na função" }, 500);
    // F1100 · a barra Pergunte à IA responde na hora e nada fica gravado (Paulo, 05.12)
    // F1103 · a pergunta rápida fica no banco (ia_perguntas); a mesma, no mesmo caso ou cliente, em 24 h, reaproveita
    if (m.rapido) {
      const dono = uuid.test(caso) ? { caso_id: caso } : { cliente_id: cli };
      const chave = chaveDe(Object.values(dono)[0], String(m.pergunta || pedido));
      try {
        const desde = new Date(Date.now() - 864e5).toISOString();
        const [ja] = (await db(`ia_perguntas?select=resposta&chave=eq.${encodeURIComponent(chave)}&criado_em=gte.${desde}&order=criado_em.desc&limit=1`).catch(() => [])) as { resposta: string }[];
        if (ja) return json({ texto: ja.resposta, guardada: true });
        const texto = await perguntar(pedido, [], token, true, false);
        if (texto !== "Não sei.") await db("ia_perguntas", { method: "POST", body: JSON.stringify({ ...dono, autor_id: eu[0].id, chave, pergunta: String(m.pergunta || pedido).slice(0, 500), resposta: texto }) }).catch(() => {});
        return json({ texto });
      } catch (e) { return json({ erro: String(e).slice(0, 300) }, 502); }
    }
    if (m.corrigir) {
      try {
        // F1117 · a IA localiza NB, protocolo e NUP nos casos e andamentos do cliente, sem perguntar ao colaborador
        const ks = (await db(`casos?select=id,beneficio,titulo,fase,der,nb,nbs,protocolos,crps_nup,crps_nups,processo&cliente_id=eq.${cli}&excluido=is.null`)) as { id: string }[];
        const ands = ks.length ? await db(`andamentos?select=id,caso_id,origem,criado_em,texto&caso_id=in.(${ks.map((k) => k.id).join(",")})&excluir=is.false&origem=in.(pat,crps,pje)&order=criado_em.desc&limit=120`) as Record<string, string>[] : [];
        const dados = `\n\nDados do CRM (casos do cliente):\n${JSON.stringify(ks)}\n\nAndamentos (id, caso, data, texto):\n` +
          ands.map((a) => `${a.id} | ${a.caso_id} | ${String(a.criado_em).slice(0, 10)} | ${String(a.texto).replace(/\s+/g, " ").slice(0, 220)}`).join("\n");
        return json(acoesDe(await perguntar(pedido + dados, [], token, false, false, true)));
      }
      catch (e) { return json({ erro: String(e).slice(0, 300) }, 502); }
    }
    if (m.resumo) {
      try { return json({ texto: await perguntar(pedido, [], token, false, true) }); }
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
