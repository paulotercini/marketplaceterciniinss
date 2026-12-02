// A NOTIFICAÇÃO DO WHATSAPP NO CELULAR · Edge Function `zap_push` (F335)
//
// A mensagem nova do cliente chega aqui pelo pg_net do banco (zap_push_gatilho) e vira
// notificação (Web Push) nos aparelhos inscritos: o do atendente da conversa ou, sem
// atendente, todos, a mesma regra do aviso sonoro. A conversa de robô de outra empresa
// (automatica) não avisa. A chave do VAPID nasce aqui no primeiro uso e fica em push_chave,
// que só a service_role lê. verify_jwt = false porque quem chama é o banco: push_em marca a
// mensagem, e cada mensagem avisa uma vez só.
//
// Pedidos (POST):
//   { mensagem_id }   avisa a mensagem nova               → { enviados }
//   { preparar: true } devolve a chave pública            → { publica }
//   { teste: true }    com o token de quem pede, avisa os aparelhos dele → { enviados }
//   { mencao_id }      F396 · avisa quem foi citado                       → { enviados }
//   { resumo: true }   F396 · o resumo das 8h, uma notificação por pessoa → { enviados }
//   { lembretes: true } F452 · véspera às 8h, 2 h e 30 min antes da perícia, da audiência e da tarefa com hora → { enviados }
// importado só no uso: o teste do node lê as funções puras sem o pacote
const wp = async () => (await import("npm:web-push@3.6.7")).default;

const env = (k: string) => (typeof Deno !== "undefined" ? Deno.env.get(k) : undefined) || "";
const URL_SB = env("SUPABASE_URL").replace(/\/$/, "");
const SERVICO = env("SUPABASE_SERVICE_ROLE_KEY");
const ANON = env("SUPABASE_ANON_KEY");
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", ...cors } });

// shortcut: cópia do mascarar do zap_plantao (cada função registra o próprio Deno.serve); se crescer, vira _shared/
// F515 · o que vem depois de "senha" (do gov.br, do Meu INSS) também não sai: com ":", "=", "é" ou "eh" some a palavra
// seguinte; sem eles, só a que parece senha (dígito, símbolo ou maiúscula no meio), para "leve a senha do gov.br" ficar inteiro
const RX_SENHA = /\b(senhas?|password)\b((?:[\s,]+(?:d[oae]|n[oa]|meu|minha|gov(?:\.br)?|govbr|inss|nova|atual|acesso|app|aplicativo))*)(\s*[:=]\s*|\s+(?:é|eh|era)\s+|\s+)(\S+)/gi;
export const mascarar = (s: unknown) => String(s ?? "")
  .replace(RX_SENHA, (m, p, meio, sep, tok) => (sep.trim() || /\d|[@#$%&*!_+]|\p{Ll}\p{Lu}/u.test(tok) ? `${p}${meio}${sep}[senha]` : m))
  .replace(/\d[\d.\-/ ]{6,}\d/g, (m) => (m.replace(/\D/g, "").length >= 8 ? "[número]" : m));
const TIPO: Record<string, string> = { audio: "🎤 Áudio", imagem: "📷 Foto", video: "🎥 Vídeo", documento: "📄 Documento", figurinha: "Figurinha", localizacao: "📍 Localização", contato: "👤 Contato" };

type Msg = { id: string; conversa_id: string; tipo: string; texto: string | null; midia_url?: string | null };
type Conv = { id: string; atendente_id: string | null; automatica: boolean | null; nome_perfil: string | null; telefone: string | null; foto_url?: string | null; nao_lidas?: number | null };
type Insc = { id: string; colaborador_id: string; endpoint: string; p256dh: string; auth: string };

// o que aparece na tela do celular: quem escreveu e o começo da mensagem, sem número longo (CPF, NB, processo)
export function aviso(m: Msg, c: Conv, nomeCliente: string | null, icone?: string | null) {
  const quem = (nomeCliente || c.nome_perfil || c.telefone || "Cliente").trim();
  // F395 · o áudio mostra a transcrição; a que falhou ("[áudio não transcrito]") vale como vazia
  const bruto = m.tipo === "audio" && /^\[áudio não transcrito\]$/.test((m.texto || "").trim()) ? "" : m.texto || "";
  const txt = mascarar(bruto).replace(/\s+/g, " ").trim();
  const pre = m.tipo === "audio" && txt ? "🎤 " : "";
  const corpo = txt ? pre + (txt.length > 120 ? txt.slice(0, 117) + "…" : txt) : (TIPO[m.tipo] || "Mensagem nova");
  // F396 · a mesma conversa troca o aviso (tag) e diz quantas chegaram; Responder e Ouvir valem no Android e no computador
  const n = c.nao_lidas || 0;
  const actions = [{ action: "responder", title: "Responder" }, ...(m.tipo === "audio" && m.midia_url ? [{ action: "ouvir", title: "Ouvir" }] : [])];
  return { title: n > 1 ? `${quem} · ${n} mensagens` : quem, body: corpo, tag: "crm-zap-" + c.id, actions,
    data: { crm: "zap", conversa: c.id, mensagem: m.id }, ...(icone ? { icon: icone } : {}) };
}
// F396 · a menção: quem citou e o texto, sem número longo; a de conversa abre a conversa
export function avisoMencao(x: { id: string; texto: string; conversa_id: string | null }, de: string | null) {
  const t = mascarar(x.texto).replace(/\s+/g, " ").trim();
  return { title: de ? "Menção de " + de : "Menção para você", body: t.length > 140 ? t.slice(0, 137) + "…" : t, tag: "crm-men-" + x.id,
    data: x.conversa_id ? { crm: "zap", conversa: x.conversa_id } : { crm: "mencao" } };
}
// F452 · o lembrete antes do compromisso, sem número longo; o toque abre a ficha do cliente (cliqueNoAviso)
export function avisoLembrete(l: { titulo: string; corpo: string; tag: string; cliente_id?: string | null }) {
  const t = mascarar(l.corpo).replace(/\s+/g, " ").trim();
  return { title: l.titulo, body: t.length > 140 ? t.slice(0, 137) + "…" : t, tag: l.tag, data: { crm: "lembrete", cliente: l.cliente_id || null } };
}
// o atendente da conversa, e sem atendente todos (como o aviso sonoro do CRM, F191)
export function destinatarios(c: Conv, inscs: Insc[]) {
  return c.atendente_id ? inscs.filter((i) => i.colaborador_id === c.atendente_id) : inscs;
}

const sb = (caminho: string, init: RequestInit = {}) =>
  fetch(URL_SB + caminho, { ...init, headers: { apikey: SERVICO, Authorization: "Bearer " + SERVICO, "Content-Type": "application/json", ...(init.headers || {}) } });

async function chaves() {
  const r = await sb("/rest/v1/push_chave?select=publica,privada&id=eq.1");
  const [k] = r.ok ? await r.json() : [];
  if (k) return k as { publica: string; privada: string };
  const g = (await wp()).generateVAPIDKeys();
  const nova = { id: 1, publica: g.publicKey, privada: g.privateKey };
  const w = await sb("/rest/v1/push_chave?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(nova) });
  if (!w.ok) throw new Error("push_chave " + w.status);
  await sb("/rest/v1/config_app?on_conflict=chave", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ chave: "zap_push_publica", valor: g.publicKey }) });
  return chaves();   // relê: outro pedido pode ter gravado antes
}

async function enviar(inscs: Insc[], carga: unknown) {
  if (!inscs.length) return 0;
  const k = await chaves(), webpush = await wp();
  webpush.setVapidDetails("mailto:paulotercini@hotmail.com", k.publica, k.privada);
  let n = 0;
  await Promise.all(inscs.map(async (i) => {
    try {
      await webpush.sendNotification({ endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } }, JSON.stringify(carga), { TTL: 3600, urgency: "high" });
      n++;
      await sb(`/rest/v1/push_inscricoes?id=eq.${i.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ok_em: new Date().toISOString() }) });
    } catch (e) {
      // 404/410: o aparelho desinstalou ou desligou; a inscrição sai
      const st = (e as { statusCode?: number }).statusCode;
      if (st === 404 || st === 410) await sb(`/rest/v1/push_inscricoes?id=eq.${i.id}`, { method: "DELETE" });
    }
  }));
  return n;
}

async function quemPede(req: Request) {
  const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return null;
  const u = await fetch(URL_SB + "/auth/v1/user", { headers: { apikey: ANON || SERVICO, Authorization: "Bearer " + tok } });
  if (!u.ok) return null;
  const { id } = await u.json();
  const r = await sb(`/rest/v1/colaboradores?select=id&ativo=eq.true&auth_id=eq.${id}`);
  const [c] = r.ok ? await r.json() : [];
  return c ? c.id as string : null;
}

// F515 · sem JWT, a prova de origem é o segredo de funcoes_segredo que o banco manda no cabeçalho (zap_fn_cabecalho).
// A exigência nasce desligada (config_app.zap_fn_segredo = 'sim' liga): desligada, a chamada sem segredo passa e fica no log.
export function conferirSegredo(recebido: string | null, segredo: string | null, exigir: boolean) {
  const ok = !!segredo && !!recebido && recebido.length === segredo.length &&
    [...recebido].reduce((d, ch, i) => d | (ch.charCodeAt(0) ^ segredo.charCodeAt(i)), 0) === 0;
  return { ok: ok || !exigir, aviso: ok ? "" : exigir ? "recusada" : "aceita sem segredo" };
}
async function origemOk(req: Request) {
  const ler = async (c: string) => {
    try {
      const r = await fetch(`${URL_SB}/rest/v1/${c}`, { headers: { apikey: SERVICO, Authorization: `Bearer ${SERVICO}` } });
      return r.ok ? (await r.json())[0] : null;
    } catch { return null; }
  };
  const [s, e] = await Promise.all([ler("funcoes_segredo?select=segredo&id=eq.1"), ler("config_app?select=valor&chave=eq.zap_fn_segredo")]);
  const v = conferirSegredo(req.headers.get("x-crm-segredo"), s?.segredo ?? null, e?.valor === "sim");
  if (v.aviso) console.log(`F515 · chamada ${v.aviso} (x-crm-segredo)`);
  return v.ok;
}

if (typeof Deno !== "undefined") Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ erro: "use POST" }, 405);
  let p: { mensagem_id?: string; mencao_id?: string; resumo?: boolean; lembretes?: boolean; preparar?: boolean; teste?: boolean; portal?: string };
  try { p = await req.json(); } catch { return json({ erro: "pedido inválido" }, 400); }
  try {
    if (p.preparar) return json({ publica: (await chaves()).publica });
    if (p.teste) {
      const eu = await quemPede(req);
      if (!eu) return json({ erro: "sem permissão" }, 401);
      const r = await sb(`/rest/v1/push_inscricoes?select=*&colaborador_id=eq.${eu}`);
      const n = await enviar(r.ok ? await r.json() : [], { title: "WhatsApp · CRM", body: "Teste: o aviso chega neste aparelho.", tag: "crm-zap-teste", data: { crm: "zap" } });
      return json({ enviados: n });
    }
    // F989 · a extensão de coletas, logada como o colaborador, avisa o celular DELE de que um portal espera o código
    if (p.portal) {
      const eu = await quemPede(req);
      if (!eu) return json({ erro: "sem permissão" }, 401);
      const r = await sb(`/rest/v1/push_inscricoes?select=*&colaborador_id=eq.${eu}`);
      const n = await enviar(r.ok ? await r.json() : [], { title: "Portais · CRM", body: `${String(p.portal).slice(0, 40)} aguarda o código do token.`, tag: "crm-portais", data: { crm: "portais" } });
      return json({ enviados: n });
    }
    // F515 · preparar e teste vêm do navegador; daqui para baixo quem chama é o banco
    if (!(await origemOk(req))) return json({ erro: "origem não conferida" }, 401);
    if (p.resumo) {
      // o banco escolhe e marca o que vai no resumo (push_resumo_preparar); aqui só se envia
      const rr = await sb("/rest/v1/rpc/push_resumo_preparar", { method: "POST", body: "{}" });
      const linhas: { colaborador_id: string; titulo: string; corpo: string }[] = rr.ok ? await rr.json() : [];
      const ri = await sb("/rest/v1/push_inscricoes?select=*");
      const todas: Insc[] = ri.ok ? await ri.json() : [];
      let n = 0;
      for (const l of linhas) n += await enviar(todas.filter((i) => i.colaborador_id === l.colaborador_id),
        { title: l.titulo, body: l.corpo, tag: "crm-resumo", data: { crm: "zap" } });
      return json({ enviados: n });
    }
    if (p.lembretes) {
      // o banco escolhe e marca (push_lembretes_preparar); sai só para quem está no horário dos avisos (F399)
      const rl = await sb("/rest/v1/rpc/push_lembretes_preparar", { method: "POST", body: "{}" });
      const linhas: { colaborador_id: string; titulo: string; corpo: string; tag: string; cliente_id: string }[] = rl.ok ? await rl.json() : [];
      const ri = await sb("/rest/v1/rpc/push_inscricoes_agora");
      const agora: Insc[] = ri.ok ? await ri.json() : [];
      let n = 0;
      for (const l of linhas) n += await enviar(agora.filter((i) => i.colaborador_id === l.colaborador_id), avisoLembrete(l));
      return json({ enviados: n });
    }
    if (p.mencao_id) {
      if (!/^[0-9a-f-]{36}$/i.test(p.mencao_id)) return json({ erro: "mencao_id" }, 400);
      const r = await sb(`/rest/v1/mencoes?id=eq.${p.mencao_id}&push_em=is.null&select=id,de_id,para_id,texto,conversa_id`,
        { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ push_em: new Date().toISOString() }) });
      const [x] = r.ok ? await r.json() : [];
      if (!x) return json({ enviados: 0 });
      let de: string | null = null;
      if (x.de_id) {
        const rd = await sb(`/rest/v1/colaboradores?id=eq.${x.de_id}&select=nome`);
        de = rd.ok ? (((await rd.json())[0] || {}).nome || "").split(" ")[0] || null : null;
      }
      // F399 · só quem está no horário dos avisos dele (push_inscricoes_agora)
      const ri = await sb(`/rest/v1/rpc/push_inscricoes_agora?colaborador_id=eq.${x.para_id}`);
      return json({ enviados: await enviar(ri.ok ? await ri.json() : [], avisoMencao(x, de)) });
    }
    if (!/^[0-9a-f-]{36}$/i.test(p.mensagem_id || "")) return json({ erro: "mensagem_id" }, 400);
    // pega a mensagem uma vez só (push_em), e só a do cliente dos últimos 10 minutos
    const desde = new Date(Date.now() - 10 * 60000).toISOString();
    const r = await sb(`/rest/v1/zap_mensagens?id=eq.${p.mensagem_id}&push_em=is.null&direcao=eq.entrada&momento=gte.${desde}&select=id,conversa_id,tipo,texto,midia_url`,
      { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ push_em: new Date().toISOString() }) });
    const [m] = r.ok ? await r.json() as Msg[] : [];
    if (!m) return json({ enviados: 0 });
    const rc = await sb(`/rest/v1/zap_conversas?id=eq.${m.conversa_id}&select=id,atendente_id,automatica,nome_perfil,telefone,cliente_id,foto_url,nao_lidas`);
    const [c] = rc.ok ? await rc.json() : [];
    if (!c || c.automatica) return json({ enviados: 0 });
    let nome: string | null = null;
    if (c.cliente_id) {
      const rn = await sb(`/rest/v1/clientes?id=eq.${c.cliente_id}&select=nome`);
      nome = rn.ok ? ((await rn.json())[0] || {}).nome || null : null;
    }
    // F389 · a foto de quem escreve vira o ícone do aviso (link assinado de 7 dias; sem foto, o ícone do CRM)
    let icone: string | null = null;
    if (c.foto_url) try {
      const rf = await sb(`/storage/v1/object/sign/anexos/${c.foto_url}`, { method: "POST", body: JSON.stringify({ expiresIn: 7 * 86400 }) });
      const su = rf.ok ? (await rf.json()).signedURL : null;
      if (su) icone = URL_SB + "/storage/v1" + su;
    } catch { /* sem a foto, o aviso sai com o ícone do CRM */ }
    const ri = await sb("/rest/v1/rpc/push_inscricoes_agora");
    // F409 · quem silenciou a conversa não recebe até a hora marcada
    const rs = await sb(`/rest/v1/zap_silencio?conversa_id=eq.${c.id}&ate=gt.${new Date().toISOString()}&select=colaborador_id`);
    const calados = new Set((rs.ok ? await rs.json() : []).map((x: { colaborador_id: string }) => x.colaborador_id));
    const n = await enviar(destinatarios(c, ri.ok ? await ri.json() : []).filter((i) => !calados.has(i.colaborador_id)), aviso(m, c, nome, icone));
    return json({ enviados: n });
  } catch (e) {
    return json({ erro: String((e as Error).message || e) }, 500);
  }
});
