// F1262 · NOME DO ARQUIVO PELO CONTEÚDO · Edge Function `zap_nome_doc` (Paulo, 14.12.2026)
//
// A foto ou o PDF que o cliente manda pelo WhatsApp vai à pasta dele no Drive (transcrever.py, F191).
// Esta função lê o arquivo e devolve o nome do documento ("Conta de luz", "RG", "Laudo médico"),
// para o arquivo sair como "2026-12-12 Conta de luz.pdf". Chamada só com a chave de serviço.
//
// Pedido: POST { midia_url, midia_mime? } · Resposta: { nome } · { erro }

const env = (k: string) => (typeof Deno !== "undefined" ? Deno.env.get(k) : undefined) || "";
const URL_SB = env("SUPABASE_URL").replace(/\/$/, "");
const SERVICO = env("SUPABASE_SERVICE_ROLE_KEY");
const CHAVE_IA = env("ANTHROPIC_API_KEY");
const MODELO = env("ZAP_NOME_DOC_MODELO") || "claude-sonnet-5-6";
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

const MIME_IMG = ["image/jpeg", "image/png", "image/gif", "image/webp"];
export const PROMPT = "O cliente de um escritório de advocacia previdenciária enviou este arquivo pelo WhatsApp. " +
  "Dê o nome do documento para o arquivo na pasta do cliente, em português, de 1 a 5 palavras, com a inicial maiúscula, " +
  "sem nome de pessoa, sem CPF, sem número e sem data. Exemplos: RG, CNH, CPF, Certidão de casamento, Carteira de trabalho, " +
  "Comprovante de endereço, Conta de luz, Conta de água, Comprovante de internet, Laudo médico, Atestado médico, Receita médica, " +
  "Exame de ressonância, Relatório médico, CNIS, Carta do INSS, Comunicação de decisão, Extrato de pagamento, Comprovante de PIX, " +
  "Print do Meu INSS, Print de conversa, Holerite, PPP, Procuração assinada, Contrato assinado, Foto pessoal. " +
  "Se não se lê ou não é documento, responda Foto ou Documento.";
const ESQ = { type: "object", properties: { nome: { type: "string" } }, required: ["nome"], additionalProperties: false };

function base64(u: Uint8Array) {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}

// o nome vira parte do arquivo no Windows: sem caractere proibido, sem dígito (CPF, NB), até 60 letras
export function limpar(n: unknown) {
  const s = String(n ?? "").replace(/[\\/:*?"<>|\d#]+/g, " ").replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "").slice(0, 60).trim();
  return s ? s[0].toUpperCase() + s.slice(1) : "";
}

if (typeof Deno !== "undefined") Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ erro: "use POST" }, 405);
  // a chave de quem chama (antiga JWT ou nova sb_secret) vale se ler zap_mensagens, que só o serviço lê
  const chave = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const ok = chave && (chave === SERVICO || (await fetch(`${URL_SB}/rest/v1/zap_mensagens?select=id&limit=1`,
    { headers: { apikey: chave, Authorization: `Bearer ${chave}` } }).then((r) => r.ok ? r.json() : []).catch(() => [])).length > 0);
  if (!ok) return json({ erro: "sem acesso" }, 401);
  try {
    const { midia_url, midia_mime } = await req.json();
    if (!midia_url || String(midia_url).includes("..")) return json({ erro: "midia_url" }, 400);
    const r = await fetch(`${URL_SB}/storage/v1/object/authenticated/anexos/${midia_url}`,
      { headers: { apikey: SERVICO, Authorization: `Bearer ${SERVICO}` } });
    if (!r.ok) return json({ erro: `arquivo ${r.status}` }, 404);
    const tipo = String(midia_mime || r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const u = new Uint8Array(await r.arrayBuffer());
    let bloco;
    if (MIME_IMG.includes(tipo) && u.length <= 4_500_000) bloco = { type: "image", source: { type: "base64", media_type: tipo, data: base64(u) } };
    else if (tipo === "application/pdf" && u.length <= 20_000_000) bloco = { type: "document", source: { type: "base64", media_type: tipo, data: base64(u) } };
    else return json({ nome: "" });
    const a = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": CHAVE_IA, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODELO, max_tokens: 2000,
        output_config: { effort: "low", format: { type: "json_schema", schema: ESQ } },
        messages: [{ role: "user", content: [bloco, { type: "text", text: PROMPT }] }],
      }),
    });
    if (!a.ok) return json({ erro: `Claude ${a.status}` }, 502);
    const d = await a.json();
    if (d.stop_reason === "schema_enforcement_failed") return json({ erro: "Claude: resposta fora do formato" }, 502);
    const txt = (d.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
    return json({ nome: limpar(JSON.parse(txt || "{}").nome) });
  } catch (e) {
    return json({ erro: String((e as Error).message || e) }, 500);
  }
});
