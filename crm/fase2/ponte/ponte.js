#!/usr/bin/env node
// A ponte entre o WhatsApp do escritório e o CRM.
//
// Fica ligada numa máquina só (VPS, ou um computador que não desliga), com a
// sessão do WhatsApp lida por QR code uma vez. Daí em diante:
//
//   WhatsApp -> zap_mensagens (direcao 'entrada')
//   zap_mensagens com status 'fila' -> WhatsApp
//
// Não expõe porta nenhuma: só fala de dentro para fora, com o Supabase. Por
// isso não precisa de domínio, certificado nem firewall aberto.
//
// A chave que ela usa é a service_role — o crachá de faxineiro do banco, que
// entra em tudo. Ela vive AQUI e não pode aparecer no navegador nem no git.
//
// Uso:  cp .env.exemplo .env  &&  editar  &&  npm install  &&  node ponte.js

const fs = require("fs");
const path = require("path");
const N = require("./normalizar");

// ── configuração ──────────────────────────────────────────────────────────
for (const linha of (fs.existsSync(path.join(__dirname, ".env"))
    ? fs.readFileSync(path.join(__dirname, ".env"), "utf8").split("\n") : [])) {
  const m = linha.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const BASE = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const CHAVE = process.env.SUPABASE_SERVICE_KEY || "";
const PASTA = process.env.PASTA_SESSAO || path.join(__dirname, "sessao");
const BALDE = process.env.BUCKET || "anexos";
const INTERVALO = Number(process.env.INTERVALO_FILA || 2000);
if (!BASE || !CHAVE) {
  console.error("faltam SUPABASE_URL e SUPABASE_SERVICE_KEY (veja .env.exemplo)");
  process.exit(1);
}

const agora = () => new Date().toISOString();
const log = (...a) => console.log(new Date().toLocaleString("pt-BR",
  { timeZone: "America/Sao_Paulo" }), "·", ...a);
const espera = ms => new Promise(r => setTimeout(r, ms));
// F514 · o log fica no servidor e sai em diagnóstico: do telefone, só os 4 últimos dígitos, e nenhum texto de mensagem
const fim4 = t => "…" + N.soDigitos(String(t || "").split("@")[0].split(":")[0]).slice(-4);
const resumo = l => `[${l.tipo}${l.texto ? ", " + l.texto.length + " letras" : ""}]`;

// ── Supabase por REST: sem SDK, sem dependência a mais ────────────────────
async function sb(caminho, opts = {}) {
  const r = await fetch(BASE + caminho, {
    ...opts,
    headers: {
      apikey: CHAVE, Authorization: `Bearer ${CHAVE}`,
      "Content-Type": "application/json", ...(opts.headers || {}),
    },
  });
  if (!r.ok) throw new Error(`${opts.method || "GET"} ${caminho} -> ${r.status} ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
const rpc = (nome, args) =>
  sb(`/rest/v1/rpc/${nome}`, { method: "POST", body: JSON.stringify(args) });

async function anotar(chave, valor) {
  await sb("/rest/v1/config_app", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ chave, valor: String(valor), atualizado: agora() }),
  }).catch(e => log("não consegui anotar", chave, e.message));
}

async function baixarDoBalde(caminho) {
  const r = await fetch(`${BASE}/storage/v1/object/${BALDE}/${caminho}`, {
    headers: { apikey: CHAVE, Authorization: `Bearer ${CHAVE}` },
  });
  if (!r.ok) throw new Error(`storage ${r.status} ao ler ${caminho}`);
  return Buffer.from(await r.arrayBuffer());
}

async function subirMidia(buffer, caminho, mime) {
  const r = await fetch(`${BASE}/storage/v1/object/${BALDE}/${caminho}`, {
    method: "POST",
    headers: { apikey: CHAVE, Authorization: `Bearer ${CHAVE}`,
               "Content-Type": mime || "application/octet-stream", "x-upsert": "true" },
    body: buffer,
  });
  if (!r.ok) throw new Error(`storage ${r.status} ${await r.text()}`);
  return caminho;
}

// ── WhatsApp ──────────────────────────────────────────────────────────────
let sock = null, ligado = false, recuperando = false;

function fecharSocket(s) {
  if (!s) return;
  try { s.ev.removeAllListeners(); } catch {}
  try { s.end(undefined); } catch {}
}
// F349 · as chaves e o creds se gravam no disco sem esperar; sair no meio perdia a última
// gravação, e a ponte subia com chaves velhas (Bad MAC, o celular pedindo reenvio de tudo).
// Toda gravação fica na lista, e sair espera por ela (até 10 s).
const gravando = new Set();
let salvarCreds = null;
function seguirGravacao(p) {
  const q = Promise.resolve(p).catch(e => log("✗ gravar chaves:", e.message));
  gravando.add(q); q.finally(() => gravando.delete(q));
  return p;
}
async function esperarGravacoes(teto = 10000) {
  if (salvarCreds) seguirGravacao(salvarCreds());
  let fim; const prazo = new Promise(r => { fim = setTimeout(r, teto); });
  await Promise.race([Promise.allSettled([...gravando]), prazo]);
  clearTimeout(fim);
}
// Sob o pm2, recomeçar é sair: ele sobe a ponte de novo em 10 s (restart_delay
// no ecosystem.config.js), com uma conexão só e a memória limpa
async function reiniciar(motivo, manterStatus) {
  log("reiniciando a ponte:", motivo);
  ligado = false;
  if (!manterStatus) await anotar("zap_status", "reconectando").catch(() => {});
  fecharSocket(sock);
  await esperarGravacoes();
  process.exit(1);
}

// O aparelho do cliente que não consegue abrir uma mensagem ("Aguardando
// mensagem") pede para a gente reenviá-la; o Baileys reenvia o que getMessage
// devolver. Sem isso a mensagem fica presa para sempre no celular dele.
const enviadas = new Map();          // ponytail: só na memória, os pedidos de reenvio chegam em segundos
function lembrar(r) {
  if (!r || !r.key || !r.message) return;
  enviadas.set(r.key.id, r.message);
  if (enviadas.size > 500) enviadas.delete(enviadas.keys().next().value);
}
// F347 · o reenvio do Baileys refaz a mensagem sem o atributo "edit" do envelope, e sem ele o
// aparelho de quem recebe ignora o apagar e a edição. Por isso o pedido de reenvio de uma
// alteração não volta pelo Baileys: a ponte manda a alteração de novo, inteira, até 2 vezes.
const refazer = new Map();             // id da alteração enviada → { jid, conteudo, vez, agendada }
function lembrarAlteracao(r, jid, conteudo, vez = 0) {
  if (!r || !r.key || !r.key.id) return;
  refazer.set(r.key.id, { jid, conteudo, vez });
  if (refazer.size > 200) refazer.delete(refazer.keys().next().value);
}
function refazerAlteracao(id, s = sock, pausa = Number(process.env.PAUSA_REENVIO ?? 3000)) {
  const a = refazer.get(id);
  if (!a || a.agendada || a.vez >= 2) return;
  a.agendada = true;                   // o aparelho pede 3 ou 4 vezes seguidas: manda uma só
  setTimeout(async () => {
    try {
      lembrarAlteracao(await s.sendMessage(a.jid, a.conteudo), a.jid, a.conteudo, a.vez + 1);
      log("✎ alteração reenviada", id);
    } catch (e) { log("✗ reenviar alteração:", e.message); }
  }, pausa).unref?.();
}
async function mensagemParaReenvio(key) {
  log("↻ o aparelho pediu reenvio", key.id, enviadas.has(key.id) ? "(na memória)" : "(do banco)");
  if (refazer.has(key.id)) { refazerAlteracao(key.id); return undefined; }
  if (enviadas.has(key.id)) return enviadas.get(key.id);
  // reiniciou no meio: o texto ainda está no banco (mídia não dá para remontar)
  const [m] = await sb(`/rest/v1/zap_mensagens?select=texto,tipo&externo_id=eq.${encodeURIComponent(key.id)}`).catch(() => []);
  return m && m.tipo === "texto" && m.texto ? { conversation: m.texto } : undefined;
}

async function conectar() {
  const baileys = require("@whiskeysockets/baileys");
  const makeWASocket = baileys.default || baileys.makeWASocket;
  const { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, fetchLatestWaWebVersion,
          downloadMediaMessage, makeCacheableSignalKeyStore } = baileys;
  const pino = require("pino");

  const { state, saveCreds } = await useMultiFileAuthState(PASTA);
  salvarCreds = saveCreds;
  const chaves = { ...state.keys, set: d => seguirGravacao(state.keys.set(d)) };
  // 30/11: o WhatsApp recusou (405, em série) a versão que o repositório do Baileys
  // anuncia; a do próprio WhatsApp Web (sw.js) vem primeiro, e só na falha a do Baileys
  const web = await fetchLatestWaWebVersion().catch(() => ({}));
  const { version } = web.isLatest ? web
    : await fetchLatestBaileysVersion().catch(() => ({ version: undefined }));
  log("versão do WhatsApp Web:", (version || []).join(".") || "padrão do Baileys");
  sock = makeWASocket({
    // F345 · as chaves de criptografia em cache na memória, como o Baileys recomenda:
    // gravadas arquivo por arquivo a cada mensagem, o reinício perdia gravações e o
    // celular do cliente não abria a edição e o apagar ("Aguardando mensagem", Bad MAC)
    version, auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(chaves, pino({ level: "silent" })) },
    logger: pino({ level: "silent" }),
    // aparecer como um navegador comum é o comportamento normal de quem usa
    // o WhatsApp Web; nada aqui manda mensagem sozinho
    browser: ["CRM Tercini", "Desktop", "121.0.0"],  // Desktop: o WhatsApp manda o histórico inteiro, não só os meses recentes
    markOnlineOnConnect: false,      // não rouba as notificações do celular
    // o histórico vem uma vez, ao ler o QR; importarHistorico guarda só o de cliente
    syncFullHistory: true,
    getMessage: mensagemParaReenvio,
  });

  sock.ev.on("creds.update", () => seguirGravacao(saveCreds()));
  // F998 · o WhatsApp passou a mandar os status (stories) dos contatos como <status>
  // de topo, que o Baileys não confirma: 50 min depois o servidor derruba a conexão
  // ("Stream Errored (ack)", código 500). Confirmar o recebimento evita a queda
  // (Baileys, issue 2858; o mesmo que o whatsmeow faz).
  sock.ws.on("CB:status", node => { sock.sendMessageAck(node).catch(e => log("✗ ack do status:", e.message)); });

  sock.ev.on("connection.update", async u => {
    const { connection, lastDisconnect, qr } = u;
    if (qr) {
      // o QR também vai para o banco, para poder ser lido de dentro do CRM
      // por quem não tem acesso ao servidor
      await anotar("zap_qr", qr);
      await anotar("zap_status", "esperando leitura do QR");
      try { require("qrcode-terminal").generate(qr, { small: true }); }
      catch { log("QR (instale qrcode-terminal para ver aqui):", qr.slice(0, 40) + "…"); }
    }
    if (connection === "open") {
      ligado = true;
      await anotar("zap_qr", "");
      await anotar("zap_status", "ligado");
      log("WhatsApp conectado como", (sock.user && sock.user.id) || "?");
      if (process.argv.includes("--recuperar-midia") && !recuperando) {
        recuperando = true;
        recuperarMidias().catch(e => log("recuperar mídia:", e.message));
      }
    }
    if (connection === "close") {
      ligado = false;
      const cod = lastDisconnect && lastDisconnect.error
        && lastDisconnect.error.output && lastDisconnect.error.output.statusCode;
      const deslogado = cod === DisconnectReason.loggedOut;
      // o código vai junto para o CRM: queda em série com o mesmo código
      // (440 = outra conexão usa a sessão) se diagnostica sem entrar no servidor
      await anotar("zap_status", deslogado ? "desconectado — precisa ler o QR de novo"
                                           : `reconectando (código ${cod || "?"})`);
      const motivo = lastDisconnect && lastDisconnect.error && lastDisconnect.error.data
        && (lastDisconnect.error.data.content || [])[0];   // qual confirmação o servidor cobrou
      if (motivo && motivo.tag) log("motivo da queda:", motivo.tag, JSON.stringify(motivo.attrs || {}).replace(/"id":"[^"]*"/, '"id":"…"'));
      log("caiu", cod || "", deslogado ? "(sessão encerrada no celular)" : "— reconectando");
      if (deslogado) {
        // sessão morta: apagar as credenciais, senão ele tenta para sempre
        fs.rmSync(PASTA, { recursive: true, force: true });
      }
      // Duas conexões com a mesma sessão embaralham a criptografia ("Bad MAC"
      // em massa, mensagem que chega e não se lê). Por isso a velha é fechada
      // antes, e com o pm2 o programa recomeça do zero, que é o mais limpo.
      fecharSocket(sock);
      if (process.env.pm_id !== undefined) return reiniciar(deslogado ? "sessão encerrada" : "conexão caiu", true);
      await espera(deslogado ? 2000 : 4000);
      conectar().catch(e => log("falhou ao reconectar:", e.message));
    }
  });

  sock.ev.on("messaging-history.set", h => receberHistorico(h, downloadMediaMessage));

  // os contatos trazem o par @lid / número: é o que permite responder a ligação
  const aprenderLids = cs => { for (const c of cs || []) {
    if (c.lid && String(c.id || "").endsWith("@s.whatsapp.net")) lidParaFone.set(c.lid, c.id);
    const pn = c.phoneNumber || c.jid;   // Baileys 7: phoneNumber; no 6 era jid
    if (pn && String(c.id || "").endsWith("@lid")) lidParaFone.set(c.id, pn);
  } };
  sock.ev.on("contacts.upsert", aprenderLids);
  sock.ev.on("contacts.update", aprenderLids);
  // Baileys 7 avisa cada par @lid / número que aprende
  sock.ev.on("lid-mapping.update", m => { for (const x of [].concat(m || [])) if (x && x.lid && x.pn) lidParaFone.set(x.lid, x.pn); });

  // F194 · o escritório não atende ligação: quem liga recebe uma mensagem
  // pedindo para escrever ou mandar áudio (o banco decide, uma a cada 6 h)
  // o aviso cru da chamada traz o número de verdade (caller_pn) ao lado do @lid;
  // o Baileys 6 não o repassa ao evento "call", então ele é lido aqui
  sock.ws.on("CB:call", node => {
    const info = Array.isArray(node && node.content) ? node.content[0] : null;
    const at = (info && info.attrs) || {};
    const lid = String(at["call-creator"] || at.from || "").replace(/:\d+@/, "@");
    const pn = at.caller_pn || at["caller-pn"] || at.caller_jid;
    if (lid.endsWith("@lid") && pn) lidParaFone.set(lid, String(pn).replace(/:\d+@/, "@"));
    else if (info && info.tag === "offer") log("ligação: campos do aviso", Object.keys(at).join(","));
  });
  sock.ev.on("call", async chamadas => {
    for (const c of chamadas) {
      let fone = N.foneDaLigacao(c, lidParaFone);
      if (c.status === "offer" && !fone) { await espera(1000); fone = N.foneDaLigacao(c, lidParaFone); }
      if (c.status === "offer" && !fone) { log("ligação de número escondido:", fim4(c.from)); continue; }
      if (!fone || N.chaveFone(fone).length < 8) continue;
      const r = await rpc("zap_ligacao", { p_telefone: fone, p_nome: null, p_video: !!c.isVideo })
        .catch(e => "erro: " + e.message);
      log("📞 ligação de", fim4(fone), "→", r);
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    // 'append' é o que chegou enquanto a ponte reconectava (ela recomeça a cada
    // ~50 min): o recente entra; o antigo é histórico, que vem por outro caminho
    for (const m of messages) {
      if (type !== "notify" && !N.recente(m, RECENTE_MS)) continue;
      await guardarComInsistencia(m, downloadMediaMessage);
    }
  });

  // recibos: entregue e lida, para a tela mostrar o mesmo que o celular
  sock.ev.on("messages.update", async atualizacoes => {
    for (const u of atualizacoes) {
      // F332 · o Baileys também avisa a mensagem apagada (message nulo, stub 1) e a editada por aqui
      const up = u.update || {};
      if (u.key && u.key.id && (up.message === null && up.messageStubType === 1)) await guardarAlteracao({ id: u.key.id, apagada: true }).catch(() => {});
      else if (u.key && u.key.id && up.message && up.message.editedMessage) {
        const alt = N.alteracaoDe({ message: up.message }, u.key.id);
        if (alt) await guardarAlteracao(alt).catch(() => {});
      }
      const st = u.update && u.update.status;
      if (!st || !u.key || !u.key.id) continue;
      const novo = st >= 4 ? "lida" : st >= 3 ? "entregue" : null;
      if (!novo) continue;
      await sb(`/rest/v1/zap_mensagens?externo_id=eq.${encodeURIComponent(u.key.id)}`
               + `&status=in.(enviada,entregue)`,
        { method: "PATCH", headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ status: novo }) }).catch(() => {});
    }
  });
}

// ── nada se perde ─────────────────────────────────────────────────────────
// Banco lento ou fora do ar não pode custar a mensagem: tenta de novo com
// espera crescente e, se ainda falhar, guarda a mensagem crua num arquivo do
// servidor, que é reprocessado a cada 5 minutos (gravar() não duplica).
const RECENTE_MS = 3 * 864e5;
const FILA_LOCAL = process.env.PONTE_FILA || path.join(__dirname, "pendentes.jsonl");   // PONTE_FILA: só nos testes, que rodam em paralelo
// sem o baileys instalado (a integração contínua só roda os testes), a fila vai em JSON simples; na ponte ele sempre existe
const bufferJson = () => { try { return require("@whiskeysockets/baileys").BufferJSON; } catch { return {}; } };
async function guardarComInsistencia(m, baixar, esperas = [2000, 10000, 30000]) {
  for (let i = 0; ; i++) {
    try { await entrou(m, baixar); return true; }
    catch (e) {
      if (i >= esperas.length) {
        log("não gravou depois de", i + 1, "tentativas; guardada no servidor:", e.message);
        fs.appendFileSync(FILA_LOCAL, JSON.stringify(m, bufferJson().replacer) + "\n");
        return false;
      }
      log(`erro ao guardar mensagem (tentativa ${i + 1}):`, e.message);
      await espera(esperas[i]);
    }
  }
}
let reprocessando = false;
async function reprocessarPendentes(baixar) {
  const lote = FILA_LOCAL + ".lote";
  if (!ligado || reprocessando || (!fs.existsSync(FILA_LOCAL) && !fs.existsSync(lote))) return;
  reprocessando = true;
  try {
    // F514 · o lote que sobrou de uma queda no meio é retomado (o rename o cobria e as mensagens sumiam);
    // repetir é seguro, porque gravar() não dobra a mensagem já gravada
    if (fs.existsSync(FILA_LOCAL)) { fs.appendFileSync(lote, fs.readFileSync(FILA_LOCAL)); fs.unlinkSync(FILA_LOCAL); }
    const linhas = fs.readFileSync(lote, "utf8").split("\n").filter(Boolean);
    let ok = 0;
    for (const l of linhas) {
      let m; try { m = JSON.parse(l, bufferJson().reviver); } catch { log("fila do servidor: linha ilegível descartada"); continue; }
      if (await guardarComInsistencia(m, baixar, [])) ok++;   // o que falhar de novo volta para FILA_LOCAL
    }
    fs.unlinkSync(lote);
    if (linhas.length) log(`fila do servidor: ${ok} de ${linhas.length} mensagem(ns) gravada(s)`);
  } finally { reprocessando = false; }
}

// ── chegou mensagem ───────────────────────────────────────────────────────
// id de privacidade (@lid) -> telefone, aprendido no que o cliente manda; serve
// para achar a conversa quando quem escreve é o escritório
// F194: o mapa fica num arquivo, porque a ponte recomeça várias vezes ao dia e a
// ligação de quem esconde o número só se responde se o @lid já é conhecido
const LIDS = path.join(__dirname, "lids.json");
const lidParaFone = new Map((() => { try { return Object.entries(JSON.parse(fs.readFileSync(LIDS, "utf8"))); } catch { return []; } })());
let lidsGravados = lidParaFone.size;
// o onWhatsApp do Baileys 7 não devolve mais o @lid: vem do que já se aprendeu
const lidDoJid = jid => { for (const [lid, pn] of lidParaFone) if (pn === jid) return lid; return null; };
// F478: os dois endereços da conversa no celular (@lid e número); o @lid vem do mapa aprendido
// ou do lidMapping do Baileys 7, que pergunta ao WhatsApp quando não sabe
async function jidsDoFone(s, fone) {
  const [w] = await s.onWhatsApp(fone).catch(() => []);
  const pn = (w && w.jid) || `${fone}@s.whatsapp.net`;
  let lid = (w && w.lid) || lidDoJid(pn);
  const lm = s.signalRepository && s.signalRepository.lidMapping;
  if (!lid && lm && lm.getLIDForPN) lid = await Promise.resolve(lm.getLIDForPN(pn)).catch(() => null);
  if (lid) lidParaFone.set(lid, pn);
  return [...new Set([lid, pn].filter(Boolean))];
}
// F495 · para onde mandar: o onWhatsApp às vezes nega o número que tem conversa no celular
// (caso de 09.11.2026); tenta com e sem o nono dígito e, por fim, o @lid já conhecido do número
async function enderecoDe(s, telefone) {
  const fones = N.variantesFone(telefone);
  for (const fone of fones) {
    const [w] = await s.onWhatsApp(fone).catch(() => []);
    if (w && w.exists) return { exists: true, jid: w.jid };
  }
  const lm = s.signalRepository && s.signalRepository.lidMapping;
  for (const fone of fones) {
    const pn = `${fone}@s.whatsapp.net`;
    let lid = lidDoJid(pn);
    if (!lid && lm && lm.getLIDForPN) lid = await Promise.resolve(lm.getLIDForPN(pn)).catch(() => null);
    if (lid) { log("endereço pelo @lid:", fim4(fone)); return { exists: true, jid: lid }; }
  }
  return null;
}
setInterval(() => {
  if (lidParaFone.size === lidsGravados) return;
  try { fs.writeFileSync(LIDS, JSON.stringify(Object.fromEntries(lidParaFone))); lidsGravados = lidParaFone.size; }
  catch (e) { log("lids:", e.message); }
}, 60000).unref();

// F491 · a mensagem que não abriu está no celular: a conversa entra na fila do histórico pedido,
// uma vez por número a cada 10 minutos.
// F514 · o pedido vai ao banco na hora, com a data 3 minutos adiante (o WhatsApp tenta reenviar antes):
// na memória ele se perdia a cada reinício da ponte. Falhando o banco, quem chamou insiste.
const buscaMarcada = new Map();
async function buscarDepois(fone) {
  const k = N.chaveFone(fone);
  if (Date.now() - (buscaMarcada.get(k) || 0) < 600000) return;
  const conversa = await rpc("zap_abrir", { p_telefone: fone, p_nome: null });
  await sb(`/rest/v1/zap_conversas?id=eq.${conversa}`, { method: "PATCH", headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ historico_pedido: new Date(Date.now() + 180000).toISOString(), historico_feito: null, historico_resultado: null }) });
  buscaMarcada.set(k, Date.now());
  log("histórico pedido sozinho: mensagem que não abriu de", fim4(fone));
}
// F514 · quantas mensagens não abriram hoje (config_app.zap_nao_abriu = "AAAA-MM-DD|N"), para medir o defeito
let naoAbriram = null;
async function contarNaoAbriu() {
  const dia = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  if (!naoAbriram) {
    const l = ((await sb("/rest/v1/config_app?chave=eq.zap_nao_abriu&select=valor").catch(() => null)) || [])[0];
    const [d, n] = String((l && l.valor) || "").split("|");
    naoAbriram = { dia: d, n: Number(n) || 0 };
  }
  naoAbriram = { dia, n: (naoAbriram.dia === dia ? naoAbriram.n : 0) + 1 };
  await anotar("zap_nao_abriu", `${dia}|${naoAbriram.n}`);
}

// F1082 · segredo (messageSecret) de cada mensagem recebida, para abrir a edição cifrada que chegar
// depois. Arquivo do servidor (não o banco), com as 5.000 mais recentes.
const SEGREDOS = process.env.PONTE_SEGREDOS || path.join(__dirname, "segredos.json");
const segredos = new Map((() => { try { return Object.entries(JSON.parse(fs.readFileSync(SEGREDOS, "utf8"))); } catch { return []; } })());
let segredosMudou = false;
setInterval(() => {
  if (!segredosMudou) return;
  while (segredos.size > 5000) segredos.delete(segredos.keys().next().value);
  try { fs.writeFileSync(SEGREDOS, JSON.stringify(Object.fromEntries(segredos))); segredosMudou = false; }
  catch (e) { log("segredos:", e.message); }
}, 60000).unref();
const decodificarMensagem = b => require("@whiskeysockets/baileys").proto.Message.decode(b);

async function entrou(m, baixar) {
  const reacao = N.reacaoDe(m);
  if (reacao) return guardarReacao(m, reacao);
  const seg = N.segredoDe(m);
  if (seg && m.key && m.key.id && !segredos.has(m.key.id)) { segredos.set(m.key.id, seg); segredosMudou = true; }
  const alt = N.alteracaoDe(m, undefined, id => segredos.get(id), decodificarMensagem);
  if (alt) return guardarAlteracao(alt);
  // F478: o número sai antes do descarte, para o @lid da mensagem que não abriu (sem conteúdo) ficar no mapa
  const fone = N.foneDaMensagem(m, lidParaFone);
  if (N.deveIgnorar(m)) {
    if (m && m.key && !m.message && m.messageStubType) log("mensagem que não abriu de", fim4(fone || m.key.remoteJid), "(stub", m.messageStubType + ")");
    if (N.naoAbriu(m) && N.chaveFone(fone).length >= 8) await buscarDepois(fone);
    // F505 · o @lid ainda fora do mapa (caso de 10.11.2026): o lidMapping do Baileys 7 dá o número
    else if (N.naoAbriu(m) && String(m.key.remoteJid).endsWith("@lid")) {
      const lm = sock && sock.signalRepository && sock.signalRepository.lidMapping;
      const pn = lm && lm.getPNForLID ? await Promise.resolve(lm.getPNForLID(m.key.remoteJid)).catch(() => null) : null;
      if (pn) { lidParaFone.set(m.key.remoteJid, String(pn).replace(/:\d+@/, "@")); }
      const f = pn ? N.chaveFone(String(pn).split("@")[0].split(":")[0]) : "";
      if (f.length >= 8) await buscarDepois(String(pn).split("@")[0].split(":")[0]);
      else log("✗ mensagem que não abriu sem número conhecido:", fim4(m.key.remoteJid));
    }
    if (N.naoAbriu(m)) await contarNaoAbriu();
    return;
  }
  if (N.chaveFone(fone).length < 8) { log("✗ mensagem sem número conhecido, não gravada:", fim4(m.key.remoteJid)); return; }
  const semTraducao = N.tipoSemTraducao(m);
  if (semTraducao) log("mensagem de tipo sem tradução, gravada como aviso:", semTraducao);
  if (m.key.fromMe) {
    // o que o escritório responde pelo celular também entra na conversa. O que
    // saiu pela fila do CRM já está gravado: a pausa deixa a fila gravar o
    // externo_id antes, e gravar() não duplica mensagem já conhecida
    await espera(4000);
    const conversa = await rpc("zap_abrir", { p_telefone: fone, p_nome: null });
    const linha = await gravar(m, baixar, conversa, "saida", "enviada");
    if (!linha.repetida) log("→ (celular)", fim4(fone), resumo(linha));
    return;
  }
  const conversa = await rpc("zap_abrir", { p_telefone: fone, p_nome: m.pushName || null });
  const linha = await gravar(m, baixar, conversa, "entrada", "entregue");
  guardarFoto(conversa, String(m.key.remoteJid).endsWith("@broadcast") ? m.key.participant : m.key.remoteJid);
  log("←", fim4(fone), resumo(linha));
}

// Reação (do cliente ou dada pelo celular do escritório) a uma mensagem que o
// CRM conhece: uma por lado, a nova substitui a antiga; emoji vazio = retirada
async function guardarReacao(m, reacao) {
  const [alvo] = await sb(`/rest/v1/zap_mensagens?externo_id=eq.${encodeURIComponent(reacao.id)}&select=id`);
  if (!alvo) return;                               // mensagem antiga, fora do CRM
  await sb("/rest/v1/zap_reacoes?on_conflict=mensagem_id,de", {
    method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ mensagem_id: alvo.id, de: m.key.fromMe ? "escritorio" : "cliente",
                           emoji: reacao.emoji, status: "enviada" }),
  });
}

// F332 · apagada ou editada no WhatsApp: a linha fica, com a marca e o texto de antes
// (a equipe continua vendo o que foi escrito). Só a mensagem que o CRM conhece.
async function guardarAlteracao(alt) {
  const [alvo] = await sb(`/rest/v1/zap_mensagens?externo_id=eq.${encodeURIComponent(alt.id)}&select=id,texto,texto_antes`);
  if (!alvo) return;
  const agora = new Date().toISOString();
  const corpo = alt.apagada ? { apagada_em: agora } : alt.editadaSemTexto ? { editada_em: agora }
    : { texto: alt.texto, editada_em: agora, texto_antes: alvo.texto_antes ?? alvo.texto };
  await sb(`/rest/v1/zap_mensagens?id=eq.${alvo.id}`, { method: "PATCH",
    headers: { Prefer: "return=minimal" }, body: JSON.stringify(corpo) });
}

// Uma mensagem do WhatsApp vira uma linha de zap_mensagens, com a mídia no
// Storage. Serve à mensagem que chega agora e ao histórico.
async function gravar(m, baixar, conversa, direcao, status, extra) {
  const tipo = N.tipoDaMensagem(m);
  const linha = {
    conversa_id: conversa, externo_id: m.key.id, direcao,
    tipo, texto: N.textoDaMensagem(m) || null, status,
    quando_wa: N.quandoWa(m), ...extra,
  };

  // já gravada? Não baixa a mídia de novo; só refaz a que tinha falhado
  // (é assim que o --recuperar-midia devolve o áudio às mensagens antigas)
  const [ja] = await sb(`/rest/v1/zap_mensagens?externo_id=eq.${encodeURIComponent(m.key.id)}&select=id,texto,midia_url`);
  if (ja) {
    // F632 · a mensagem gravada antes como "[mensagem que o CRM não exibe …]" ganha o texto quando o histórico a reenvia
    if (/^\[mensagem (que o CRM não exibe|de tipo) /.test(ja.texto || "") && linha.texto && !linha.texto.startsWith("[mensagem"))
      await sb(`/rest/v1/zap_mensagens?id=eq.${ja.id}`, { method: "PATCH",
        headers: { Prefer: "return=minimal" }, body: JSON.stringify({ texto: linha.texto }) });
    if (MIDIA.includes(tipo) && !ja.midia_url && (ja.texto || "").includes(SEM_MIDIA)) {
      const md = await baixarMidia(m, baixar, conversa, tipo).catch(e => { log("mídia ainda indisponível:", e.message); return null; });
      if (md) {
        // texto vazio de novo: o áudio volta para a fila da transcrição
        const texto = (ja.texto || "").replace(SEM_MIDIA, "").trim() || null;
        await sb(`/rest/v1/zap_mensagens?id=eq.${ja.id}`, {
          method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ...md, texto }) });
        recuperadas++;
      }
    }
    return { ...linha, repetida: true };
  }

  const enc = N.encaminhadaDe(m);
  if (enc) linha.encaminhada = enc;

  // respondeu citando: guarda o id do WhatsApp e, se a citada está no CRM, liga as duas
  const citada = N.citacaoDe(m);
  if (citada) {
    linha.responde_externo = citada;
    const [orig] = await sb(`/rest/v1/zap_mensagens?externo_id=eq.${encodeURIComponent(citada)}&select=id`).catch(() => []);
    if (orig) linha.responde_a = orig.id;
  }

  if (MIDIA.includes(tipo)) {
    try { Object.assign(linha, await baixarMidia(m, baixar, conversa, tipo)); }
    catch (e) {
      log("não consegui baixar a mídia:", e.message);
      linha.texto = ((linha.texto || "") + " " + SEM_MIDIA).trim();
    }
  }

  await sb("/rest/v1/zap_mensagens", {
    method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify(linha),
  }).catch(e => {
    // 23505 = mensagem repetida; reprocessar não pode virar linha dobrada
    if (!String(e.message).includes("23505")) throw e;
  });
  return linha;
}

const MIDIA = ["imagem", "audio", "video", "documento", "figurinha"];
const SEM_MIDIA = "[mídia não baixada]";
let recuperadas = 0;

// Download que não responde trancava a fila do histórico inteira (23/10: 1 de
// 19 conversas gravadas depois do QR). Passado o prazo, a mídia fica marcada
// para o --recuperar-midia e a fila segue.
const PRAZO_MIDIA = Number(process.env.PRAZO_MIDIA || 60000);
const comPrazo = p => Promise.race([p, espera(PRAZO_MIDIA).then(() => {
  throw new Error(`download sem resposta em ${PRAZO_MIDIA / 1000} s`); })]);

async function baixarMidia(m, baixar, conversa, tipo) {
  let buf;
  try { buf = await comPrazo(baixar(m, "buffer", {}, { reuploadRequest: sock.updateMediaMessage })); }
  catch (e) {
    // link vencido: o WhatsApp responde 403, e o Baileys só pede ao celular
    // que reenvie em 404/410. Pede aqui e tenta de novo, uma vez.
    if (!/status code 403/.test(e.message)) throw e;
    m = await comPrazo(sock.updateMediaMessage(m));
    buf = await comPrazo(baixar(m, "buffer", {}, { reuploadRequest: sock.updateMediaMessage }));
  }
  const c = N.miolo(m);
  const orig = (c.documentMessage && c.documentMessage.fileName) || "";
  const mime = (c[Object.keys(c).find(k => c[k] && c[k].mimetype)] || {}).mimetype;
  const nome = N.nomeSeguro(orig, tipo, mime);
  return {
    midia_url: await subirMidia(buf, `zap/${conversa}/${m.key.id}-${nome}`, mime),
    midia_nome: orig || nome,          // na tela, o nome como o cliente mandou
    midia_mime: mime || null,
  };
}

// ── histórico: as conversas antigas, gravadas na ficha de cada cliente ────
// O WhatsApp manda o histórico uma vez, logo depois de ler o QR, em lotes.
// Só entra conversa de número que é cliente (N.agruparHistorico). Mensagem
// repetida não dobra (externo_id é único). Um lote por vez: dois zap_abrir
// do mesmo número ao mesmo tempo brigariam pela mesma conversa.
let filaHistorico = Promise.resolve();
function receberHistorico({ chats, messages, syncType }, baixar) {
  for (const c of chats || []) if (String(c.id).endsWith("@lid") && c.pnJid) lidParaFone.set(c.id, c.pnJid);
  // o lote pedido (recuperar mídia, F286) quem grava é quem pediu: importarHistorico
  // zeraria o não-lido da conversa, que pode ter mensagem nova sem resposta
  const pedido = syncType === sobPedido();
  filaHistorico = filaHistorico.then(() => pedido ? null : importarHistorico(chats, messages, baixar))
    .catch(e => log("histórico:", e.message))
    .then(() => { if (esperandoPagina && syncType === sobPedido()) esperandoPagina(messages); });
}

// ── --recuperar-midia: pede de novo ao celular as conversas dos clientes ──
// A mídia antiga vem com link vencido. Para cada conversa com mídia faltando,
// pede ao celular as mensagens de novo (de 50 em 50, da mais nova para a mais
// antiga) até passar da mídia mais antiga que falhou. Cada mensagem que volta
// passa por gravar(), que refaz só a mídia que faltava.
// lido na hora: os testes carregam este arquivo sem a biblioteca do WhatsApp instalada
let _sobPedido;
const sobPedido = () => _sobPedido ??= require("@whiskeysockets/baileys").proto.HistorySync.HistorySyncType.ON_DEMAND;
let esperandoPagina = null;
const pagina = (s, chave, ts) => new Promise(resolve => {
  const t = setTimeout(() => { esperandoPagina = null; resolve(null); }, 30000);
  esperandoPagina = msgs => { clearTimeout(t); esperandoPagina = null; resolve(msgs); };
  s.fetchMessageHistory(50, chave, ts).catch(e => { log("pedido de histórico:", e.message); });
});
async function recuperarMidias(s = sock) {
  const falhas = await sb("/rest/v1/zap_mensagens?select=conversa_id,quando_wa"
    + `&texto=like.*${encodeURIComponent(SEM_MIDIA)}*&order=quando_wa`);
  const ate = new Map();               // conversa -> data da mídia mais antiga que falhou
  for (const f of falhas) if (!ate.has(f.conversa_id)) ate.set(f.conversa_id, f.quando_wa);
  log(`recuperar mídia: ${falhas.length} mídia(s) em ${ate.size} conversa(s)`);
  const antes = recuperadas;
  for (const [conversa, limite] of ate) {
    const [c] = await sb(`/rest/v1/zap_conversas?id=eq.${conversa}&select=telefone`);
    let [ancora] = await sb(`/rest/v1/zap_mensagens?conversa_id=eq.${conversa}&externo_id=not.is.null`
      + "&select=externo_id,direcao,quando_wa&order=quando_wa.desc&limit=1");
    // o celular guarda a conversa pelo id de privacidade (@lid) ou pelo número:
    // pergunta pelos dois, e fica com o que ele responder
    let jids = await jidsDoFone(s, N.variantesFone(c.telefone)[0]);
    for (let volta = 0; ancora && volta < 40; volta++) {
      let msgs = null;
      for (const jid of jids) {
        msgs = await pagina(s, { remoteJid: jid, id: ancora.externo_id, fromMe: ancora.direcao === "saida" }, Date.parse(ancora.quando_wa));
        if (msgs && msgs.length) { jids = [jid]; break; }
      }
      if (!msgs || !msgs.length) { if (volta === 0) log("recuperar mídia: o celular não respondeu pela conversa de", fim4(c.telefone)); break; }
      for (const m of msgs) await gravarDoCelular(m, conversa);
      const velha = msgs.reduce((a, b) => ((N.quandoWa(a) || "") < (N.quandoWa(b) || "") ? a : b));
      if (!N.quandoWa(velha) || N.quandoWa(velha) <= limite) break;
      ancora = { externo_id: velha.key.id, direcao: velha.key.fromMe ? "saida" : "entrada", quando_wa: N.quandoWa(velha) };
    }
    log(`recuperar mídia: conversa de ${fim4(c.telefone)} conferida (${recuperadas - antes} recuperada(s) até aqui)`);
  }
  log(`recuperar mídia: fim — ${recuperadas - antes} mídia(s) recuperada(s)`);
}
// a mensagem que o celular devolve a pedido: gravar() não dobra a que já existe
async function gravarDoCelular(m, conversa) {
  if (N.deveIgnorar(m) || N.reacaoDe(m)) return false;
  try {
    const l = await gravar(m, (...a) => require("@whiskeysockets/baileys").downloadMediaMessage(...a), conversa,
      m.key.fromMe ? "saida" : "entrada", m.key.fromMe ? "enviada" : "entregue",
      // F478: trazida do celular; passados 10 minutos, o banco a trata como histórico (sem robô, IA nem aviso)
      { bot_ia: "celular" });
    return !l.repetida;
  } catch (e) { log("não gravei uma mensagem pedida ao celular:", e.message); return false; }
}

// ── F286 · o histórico antigo pedido ao celular ──────────────────────────
// A conversa de cliente nasce com historico_pedido (o banco marca), e o ⋯ da
// conversa pede de novo. A ponte pede ao celular, de 50 em 50, as mensagens
// anteriores à mais antiga que o CRM tem, até o celular não ter mais.
// o gatilho zap_historico_primeira (f474) relê este texto: não mude sem mudar lá
const SEM_PARTIDA = "sem mensagem de partida: pede de novo na primeira mensagem";
let buscandoHistorico = false;
async function buscarHistoricosPedidos(s = sock) {
  if (!ligado || !s || buscandoHistorico || recuperando) return;
  buscandoHistorico = true;
  try {
    // F514: só o pedido cuja hora chegou; o da mensagem que não abriu nasce 3 minutos adiante
    const fila = await sb(`/rest/v1/zap_conversas?historico_pedido=lte.${agora()}&historico_feito=is.null`
      + "&select=id,telefone&order=historico_pedido&limit=3");
    for (const c of fila) {
      let resultado;
      try {
        const n = await historicoDaConversa(s, c);
        resultado = n < 0 ? SEM_PARTIDA
          : n ? `${n} mensagem(ns) trazida(s) do celular` : "o celular não tem mensagem que falte no CRM";
      } catch (e) { resultado = "erro: " + String(e.message).slice(0, 80); }
      log(`histórico pedido: ${fim4(c.telefone)} — ${resultado}`);
      await sb(`/rest/v1/zap_conversas?id=eq.${c.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ historico_feito: agora(), historico_resultado: resultado }) })
        .catch(e => log("✗ histórico pedido: não gravei o resultado, a conversa volta à fila:", e.message));
    }
  } finally { buscandoHistorico = false; }
}
async function historicoDaConversa(s, c) {
  let [ancora] = await sb(`/rest/v1/zap_mensagens?conversa_id=eq.${c.id}&externo_id=not.is.null`
    + "&quando_wa=not.is.null&select=externo_id,direcao,quando_wa&order=quando_wa.asc&limit=1");
  // sem mensagem gravada (conversa aberta pela ficha): pede as anteriores a agora,
  // sem id de partida; se o celular não responder, o banco pede de novo na primeira mensagem
  const semPartida = !ancora;
  if (semPartida) ancora = { externo_id: "", direcao: "entrada", quando_wa: agora() };
  let jids = await jidsDoFone(s, N.variantesFone(c.telefone)[0]);
  let n = 0;
  // F478: primeiro as mais novas, de cada endereço: a mensagem que a ponte não abriu é mais
  // nova que todas do CRM, e o pedido abaixo só traz as anteriores à mais antiga
  if (!semPartida) for (const jid of jids) {
    const msgs = ((await pagina(s, { remoteJid: jid, id: "", fromMe: false }, Date.now())) || [])
      .filter(m => String(m.key.remoteJid) === jid);
    for (const m of msgs) if (await gravarDoCelular(m, c.id)) n++;
  }
  for (let volta = 0; volta < 40; volta++) {
    let msgs = null;
    for (const jid of jids) {
      msgs = await pagina(s, { remoteJid: jid, id: ancora.externo_id, fromMe: ancora.direcao === "saida" }, Date.parse(ancora.quando_wa));
      msgs = (msgs || []).filter(m => jids.includes(String(m.key.remoteJid)));
      if (msgs.length) { jids = [String(msgs[0].key.remoteJid)]; break; }
    }
    if (!msgs.length) break;
    for (const m of msgs) if (await gravarDoCelular(m, c.id)) n++;
    const velha = msgs.reduce((a, b) => ((N.quandoWa(a) || "") < (N.quandoWa(b) || "") ? a : b));
    if (!N.quandoWa(velha) || N.quandoWa(velha) >= ancora.quando_wa) break;
    ancora = { externo_id: velha.key.id, direcao: velha.key.fromMe ? "saida" : "entrada", quando_wa: N.quandoWa(velha) };
  }
  return semPartida && !n ? -1 : n;
}

async function importarHistorico(chats, messages, baixar) {
  // o principal e os da lista da ficha (o da filha, o segundo WhatsApp)
  // o PostgREST entrega no máximo 1000 linhas por vez: vem em páginas
  const clientes = [];
  for (let ini = 0; ; ini += 1000) {
    const lote = await sb(`/rest/v1/clientes?select=telefone,telefones&order=id&offset=${ini}&limit=1000`);
    clientes.push(...lote);
    if (lote.length < 1000) break;
  }
  const nums = clientes.flatMap(c => [c.telefone, ...(Array.isArray(c.telefones) ? c.telefones.map(t => t && t.numero) : [])]);
  const chaves = new Set(nums.map(N.chaveFone).filter(k => k.length === 8));
  const grupos = N.agruparHistorico(chats, messages, chaves);
  if (!grupos.size) return;
  log(`histórico: ${messages.length} mensagem(ns) no lote, ${grupos.size} conversa(s) de cliente`);
  for (const [fone, msgs] of grupos) {
    const nome = (msgs.find(m => !m.key.fromMe && m.pushName) || {}).pushName || null;
    const conversa = await rpc("zap_abrir", { p_telefone: fone, p_nome: nome });
    let n = 0;
    for (const m of msgs) {
      try {
        await gravar(m, baixar, conversa, m.key.fromMe ? "saida" : "entrada", m.key.fromMe ? "enviada" : "entregue");
        n++;
      } catch (e) { log("histórico: não gravei uma mensagem de", fim4(fone), "-", e.message); }
    }
    // histórico não é novidade: nada fica "não lido" e a prévia volta para a
    // mensagem mais recente (o lote antigo pode chegar depois de uma nova).
    // ponytail: zera também o não-lido de mensagem nova que chegou durante a importação; só acontece logo após ler o QR
    const [ult] = await sb(`/rest/v1/zap_mensagens?conversa_id=eq.${conversa}&direcao=neq.interna`
      + "&select=texto,tipo,quando_wa,criado_em&order=quando_wa.desc.nullslast&limit=1");
    await sb(`/rest/v1/zap_conversas?id=eq.${conversa}`, {
      method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ nao_lidas: 0, ...(ult ? { ultima_em: ult.quando_wa || ult.criado_em,
        ultimo_texto: (ult.texto || `[${ult.tipo}]`).slice(0, 200) } : {}) }),
    });
    log(`histórico: ${n} mensagem(ns) gravada(s) na conversa de ${fim4(fone)}`);
  }
}

// O tipo importa: foto tem de chegar como FOTO, não como arquivo para baixar.
// Documento leva o nome original, senão o cliente recebe "arquivo.bin" e não
// sabe que é a lista de documentos que ele pediu.
// WebM -> OGG/Opus com o ffmpeg que vem no pacote ffmpeg-static (sem instalar nada no Windows).
// F475: mono, 48 kHz e tempo a partir de zero; o WhatsApp do iPhone recusa a voz em estéreo
// ou com o carimbo negativo do WebM do Chrome ("Não foi possível baixar o áudio").
function paraOgg(buf) {
  return new Promise((ok, falha) => {
    const p = require("child_process").spawn(require("ffmpeg-static"),
      ["-loglevel", "error", "-i", "pipe:0", "-vn", "-ac", "1", "-ar", "48000", "-c:a", "libopus", "-b:a", "48k",
       "-avoid_negative_ts", "make_zero", "-f", "ogg", "pipe:1"]);
    const partes = [], erro = [];
    p.stdout.on("data", d => partes.push(d));
    p.stderr.on("data", d => erro.push(d));
    p.on("error", falha);
    p.on("close", c => c === 0 ? ok(Buffer.concat(partes)) : falha(new Error("ffmpeg: " + Buffer.concat(erro).toString().slice(0, 200))));
    p.stdin.end(buf);
  });
}

// F188 · como no SMBot, o cliente vê quem respondeu: "*Dr. Paulo Tercini:*"
// e uma linha em branco antes do texto. Robô e aviso automático não assinam.
const assinaturas = new Map();
async function assinaturaDe(msg) {
  if (!msg.autor_id || msg.por_bot || msg.aviso_chave) return null;
  if (!assinaturas.has(msg.autor_id)) {
    const [c] = await sb(`/rest/v1/colaboradores?select=nome,assinatura_zap&id=eq.${msg.autor_id}`).catch(() => []);
    assinaturas.set(msg.autor_id, c ? (c.assinatura_zap || c.nome || "").trim() || null : null);
    setTimeout(() => assinaturas.delete(msg.autor_id), 600000).unref?.();   // muda na Configuração: vale em 10 min
  }
  return assinaturas.get(msg.autor_id);
}
const assinar = (texto, quem) => quem && texto ? `*${quem}:*\n\n${texto}` : texto;

async function conteudoDaMensagem(msg) {
  const quem = await assinaturaDe(msg);
  if (!msg.midia_url) return { text: assinar(msg.texto || "", quem) };
  const buf = await baixarDoBalde(msg.midia_url);
  const legenda = assinar((msg.texto || "").trim(), quem) || undefined;
  const mime = msg.midia_mime || "application/octet-stream";
  switch (msg.tipo) {
    case "imagem": return { image: buf, caption: legenda };
    case "video":  return { video: buf, caption: legenda };
    // ptt=true faz aparecer como áudio de voz, e não como arquivo de música.
    // O áudio gravado no CRM vem em WebM (é o que o Chrome grava) e o WhatsApp
    // só toca mensagem de voz em OGG/Opus: converte antes de mandar
    case "audio":
      if (/webm/i.test(mime)) return { audio: await paraOgg(buf), mimetype: "audio/ogg; codecs=opus", ptt: true };
      return { audio: buf, mimetype: mime, ptt: true };
    default:       return { document: buf, mimetype: mime,
                            fileName: msg.midia_nome || "arquivo", caption: legenda };
  }
}

// ── fila de saída ─────────────────────────────────────────────────────────
// O CRM não fala com o WhatsApp: ele escreve na tabela e vai embora. Se a
// ponte estiver caída, a mensagem espera em vez de sumir.
let ultimoRelogio = 0;

// reação da equipe (👍 numa mensagem): vai para o WhatsApp como reação de verdade
async function reagir(r, s = sock) {
  try {
    const [m] = await sb(`/rest/v1/zap_mensagens?id=eq.${r.mensagem_id}&select=externo_id,direcao,conversa_id`);
    const [c] = m ? await sb(`/rest/v1/zap_conversas?id=eq.${m.conversa_id}&select=telefone`) : [];
    if (!m || !m.externo_id || !c) throw new Error("mensagem sem id no WhatsApp");
    const achado = await enderecoDe(s, c.telefone);
    if (!achado || !achado.exists) throw new Error("número não tem WhatsApp");
    lembrar(await s.sendMessage(achado.jid, { react: { text: r.emoji, key: N.chaveDaMensagem(achado.jid, m) } }));
    await sb(`/rest/v1/zap_reacoes?id=eq.${r.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ status: "enviada" }) });
  } catch (e) {
    log("✗ reação:", e.message);
    await sb(`/rest/v1/zap_reacoes?id=eq.${r.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ status: "erro" }) }).catch(() => {});
  }
}

// F343 · apagar para todos e editar a mensagem que o escritório enviou: o CRM
// grava o pedido em `alterar` e a ponte o cumpre. O prazo (apagar ~2 dias,
// editar 15 minutos) é do WhatsApp; fora dele, o pedido vira erro.
async function alterarEnviada(msg, s = sock) {
  const a = msg.alterar || {};
  const gravarNaLinha = corpo => sb(`/rest/v1/zap_mensagens?id=eq.${msg.id}`, { method: "PATCH",
    headers: { Prefer: "return=minimal" }, body: JSON.stringify(corpo) });
  try {
    if (!msg.externo_id || msg.direcao !== "saida") throw new Error("mensagem sem id no WhatsApp");
    const [c] = await sb(`/rest/v1/zap_conversas?id=eq.${msg.conversa_id}&select=telefone`);
    const achado = c ? await enderecoDe(s, c.telefone) : null;
    if (!achado || !achado.exists) throw new Error("número não tem WhatsApp");
    const key = N.chaveDaMensagem(achado.jid, msg);
    const feita = { ...a, status: "feita", feita_em: agora() };
    if (a.acao === "apagar") {
      const conteudo = { delete: key };
      lembrarAlteracao(await s.sendMessage(achado.jid, conteudo), achado.jid, conteudo);
      await gravarNaLinha({ apagada_em: agora(), alterar: feita });
    } else if (a.acao === "editar" && a.texto) {
      // a original saiu assinada ("*Dr. Paulo Tercini:*"): a edição troca o texto inteiro, então assina de novo
      const conteudo = { text: assinar(a.texto, await assinaturaDe(msg)), edit: key };
      lembrarAlteracao(await s.sendMessage(achado.jid, conteudo), achado.jid, conteudo);
      await gravarNaLinha({ texto: a.texto, texto_antes: msg.texto_antes ?? msg.texto, editada_em: agora(), alterar: feita });
    } else throw new Error("pedido inválido");
    log("✎", a.acao, msg.externo_id);
  } catch (e) {
    log("✗ alterar:", e.message);
    await gravarNaLinha({ alterar: { ...a, status: "erro", erro: String(e.message).slice(0, 300) } }).catch(() => {});
  }
}

async function rodarFila() {
  for (;;) {
    try {
      if (ligado) {
        // ordem pelo contador, não pelo relógio: duas mensagens gravadas no
        // mesmo instante sairiam em ordem sorteada
        // a cada ~30 s: agendadas que venceram entram na fila, retornos avisam
        if (Date.now() - ultimoRelogio > 30000) {
          ultimoRelogio = Date.now();
          const n = await rpc("zap_relogio", {}).catch(e => { log("relógio:", e.message); return 0; });
          if (n) log(`${n} mensagem(ns) agendada(s) liberada(s)`);
          // F514 · só este laço envia, uma mensagem por vez: o que está "enviando" aqui ficou de uma queda
          // no meio do envio. Vai a erro, à vista de quem atende, e não volta à fila (podia sair duas vezes)
          const presas = await sb("/rest/v1/zap_mensagens?status=eq.enviando&select=id", {
            method: "PATCH", headers: { Prefer: "return=representation" },
            body: JSON.stringify({ status: "erro", erro: "a ponte parou no meio do envio: confira no celular antes de reenviar" }),
          }).catch(e => { log("presas no envio:", e.message); return null; });
          if (presas && presas.length) log(`${presas.length} mensagem(ns) presa(s) no envio marcada(s) com erro`);
        }
        const fila = await sb("/rest/v1/zap_mensagens?status=eq.fila"
          + "&select=id,conversa_id,texto,tipo,midia_url,midia_nome,midia_mime,tentativas,responde_a,autor_id,por_bot,aviso_chave"
          + "&order=seq&limit=5");
        for (const msg of fila || []) await enviar(msg);
        const reacoes = await sb("/rest/v1/zap_reacoes?status=eq.fila&de=eq.escritorio&select=id,mensagem_id,emoji&limit=5");
        for (const r of reacoes || []) await reagir(r);
        const alteracoes = await sb("/rest/v1/zap_mensagens?alterar->>status=eq.fila"
          + "&select=id,conversa_id,externo_id,direcao,texto,texto_antes,alterar,autor_id,por_bot,aviso_chave&limit=5");
        for (const m of alteracoes || []) await alterarEnviada(m);
      }
    } catch (e) { log("fila:", e.message); }
    await espera(INTERVALO);
  }
}

// F514 · depois que o WhatsApp aceitou a mensagem, nada a devolve à fila (sairia duas vezes): insiste em gravar
// e, sem conseguir, deixa "enviando" para a varredura do rodarFila levar a erro
async function confirmarEnvio(msg, r) {
  lembrar(r);
  const corpo = { status: "enviada", erro: null, enviada_em: agora(), externo_id: (r && r.key && r.key.id) || null };
  for (let i = 0; i < 3; i++) {
    try {
      await sb(`/rest/v1/zap_mensagens?id=eq.${msg.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(corpo) });
      return true;
    } catch (e) {
      log(`✗ enviada, mas não gravei (tentativa ${i + 1}):`, e.message);
      // o eco do próprio celular gravou antes com este id (ele é único): a linha do CRM fica sem ele
      if (/23505/.test(e.message)) corpo.externo_id = null;
      await espera(Number(process.env.PAUSA_REENVIO ?? 3000));
    }
  }
  return false;
}
const TETO_ENVIO = Number(process.env.TETO_ENVIO || 90000);

// `s` é o socket; vem por parâmetro para o teste poder entrar com um de mentira
async function enviar(msg, s = sock) {
  // marca antes de mandar: se a ponte cair no meio, ninguém reenvia sozinho
  const pego = await sb(`/rest/v1/zap_mensagens?id=eq.${msg.id}&status=eq.fila`, {
    method: "PATCH", headers: { Prefer: "return=representation" },
    body: JSON.stringify({ status: "enviando" }),
  });
  if (!pego || !pego.length) return;              // outro processo pegou antes

  let enviado, fone, jid;
  try {
    const [c] = await sb(`/rest/v1/zap_conversas?id=eq.${msg.conversa_id}&select=telefone`);
    if (!c) throw new Error("conversa sem telefone");
    // deixar o WhatsApp dizer qual é o endereço certo resolve o nono dígito:
    // o número com e sem o nono dígito podem ser a mesma pessoa, e só ele sabe
    const achado = await enderecoDe(s, c.telefone);
    if (!achado || !achado.exists) throw new Error("número não tem WhatsApp");

    await s.sendPresenceUpdate("composing", achado.jid);
    // um respiro humano entre uma mensagem e outra
    await espera(Number(process.env.PAUSA_ENVIO ?? (700 + Math.floor(Math.random() * 1500))));
    // resposta citando uma mensagem: o WhatsApp precisa da chave da original
    let opcoes;
    if (msg.responde_a) {
      const [orig] = await sb(`/rest/v1/zap_mensagens?id=eq.${msg.responde_a}&select=externo_id,direcao,texto`);
      if (orig && orig.externo_id)
        opcoes = { quoted: { key: N.chaveDaMensagem(achado.jid, orig), message: { conversation: orig.texto || "" } } };
    }
    // F514 · sem retorno no teto, a mensagem pode ter saído: vai a erro (não à fila) e, se o retorno
    // ainda vier, a linha é confirmada
    const envio = s.sendMessage(achado.jid, await conteudoDaMensagem(msg), opcoes);
    let teto;
    try {
      enviado = await Promise.race([envio, new Promise((_, nao) => { teto = setTimeout(() => nao(Object.assign(
        new Error(`o WhatsApp não confirmou o envio em ${TETO_ENVIO / 1000} s: confira no celular antes de reenviar`), { semRetorno: true })), TETO_ENVIO); })]);
    } catch (e) {
      if (e.semRetorno) envio.then(r => confirmarEnvio(msg, r)).catch(() => {});
      throw e;
    } finally { clearTimeout(teto); }
    fone = c.telefone; jid = achado.jid;
  } catch (e) {
    const n = (msg.tentativas || 0) + 1, fim = e.semRetorno || n >= 3;
    await sb(`/rest/v1/zap_mensagens?id=eq.${msg.id}`, {
      method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ tentativas: n, erro: String(e.message).slice(0, 300),
                             // três tentativas e para: mensagem que não vai
                             // tem de aparecer em vermelho para alguém resolver
                             status: fim ? "erro" : "fila" }),
    }).catch(e2 => log("✗ não gravei a falha do envio (a varredura a leva a erro):", e2.message));
    log("✗ falhou:", e.message, fim ? "(desisti)" : `(tentativa ${n})`);
    return;
  }
  // daqui em diante a mensagem já saiu: falha de presença ou de banco não a devolve à fila
  await Promise.resolve(s.sendPresenceUpdate("paused", jid)).catch(() => {});
  // F1209 · resposta automática (IA ou robô) não lê a conversa no celular: ela continua não lida para o advogado (Paulo, 12.12.2026)
  if (msg.por_bot && enviado?.key)
    await Promise.resolve(s.chatModify({ markRead: false, lastMessages: [{ key: enviado.key, messageTimestamp: enviado.messageTimestamp }] }, jid))
      .catch(e => log("✗ não marquei como não lida:", e.message));
  if (await confirmarEnvio(msg, enviado)) log("→", fim4(fone), `[${msg.tipo || "texto"}]`);
}

// ── foto de perfil ────────────────────────────────────────────────────────
// A URL que o WhatsApp devolve expira em horas, então a foto é copiada para o
// nosso balde uma vez. Nem todo mundo tem foto, e quem não tem não pode virar
// erro no meio do fluxo de mensagens.
async function guardarFoto(conversaId, jid, s = sock) {
  try {
    const [c] = await sb(`/rest/v1/zap_conversas?id=eq.${conversaId}&select=foto_url`);
    if (c && c.foto_url) return;                 // já temos
    const url = await s.profilePictureUrl(jid, "image").catch(() => null);
    if (!url) return;
    const r = await fetch(url);
    if (!r.ok) return;
    const caminho = `zap/perfil/${conversaId}.jpg`;
    await subirMidia(Buffer.from(await r.arrayBuffer()), caminho, "image/jpeg");
    await sb(`/rest/v1/zap_conversas?id=eq.${conversaId}`, {
      method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ foto_url: caminho }),
    });
  } catch (e) { /* foto é enfeite: não pode atrapalhar a mensagem */ }
}

// ── F193 · foto do cliente novo ───────────────────────────────────────────
// Cadastrou o cliente (ou mudou o telefone)? O banco põe um pedido em
// zap_pedidos_foto; a ponte pergunta ao WhatsApp, devagar (um a cada 3 s, para
// não parecer robô), e grava a foto em clientes.foto_url. Só vem foto que o
// contato deixa ver (privacidade dele no WhatsApp).
async function buscarFotosPedidas(s = sock) {
  if (!ligado || !s) return;
  const fila = await sb("/rest/v1/zap_pedidos_foto?feito_em=is.null&select=id,cliente_id,telefone&order=pedido_em&limit=5").catch(() => []);
  for (const p of fila) {
    let resultado = "sem whatsapp";
    try {
      let achado = null;
      for (const fone of N.variantesFone(p.telefone)) {
        [achado] = await s.onWhatsApp(fone);
        if (achado && achado.exists) break;
      }
      if (achado && achado.exists) {
        const url = await s.profilePictureUrl(achado.jid, "image").catch(() => null);
        resultado = "sem foto";
        if (url) {
          const r = await fetch(url);
          if (r.ok) {
            const caminho = `zap/perfil/cli-${p.cliente_id}.jpg`;
            await subirMidia(Buffer.from(await r.arrayBuffer()), caminho, "image/jpeg");
            await sb(`/rest/v1/clientes?id=eq.${p.cliente_id}`, { method: "PATCH",
              headers: { Prefer: "return=minimal" }, body: JSON.stringify({ foto_url: caminho }) });
            resultado = "ok";
          }
        }
      }
    } catch (e) { resultado = "erro: " + String(e.message).slice(0, 80); }
    await sb(`/rest/v1/zap_pedidos_foto?id=eq.${p.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ feito_em: agora(), resultado }) }).catch(() => {});
    await espera(3000);
  }
}

// ── avisos automáticos ────────────────────────────────────────────────────
// Quem lembra o cliente da perícia é o banco (zap_gerar_avisos); a ponte só
// bate na porta de hora em hora. A função é idempotente e recusa fora do
// expediente, então chamar demais não manda mensagem demais — e é melhor
// depender de um processo que já fica ligado do que de um agendador a mais.
async function rodarAvisos() {
  for (;;) {
    try {
      const n = await rpc("zap_gerar_avisos", {});
      if (n) log(`${n} aviso(s) programado(s) para os clientes`);
    } catch (e) { log("avisos:", e.message); }
    await espera(Number(process.env.INTERVALO_AVISOS || 3600000));
  }
}

// ── sinal de vida ─────────────────────────────────────────────────────────
// Sem isso, ninguém no escritório sabe a diferença entre "ninguém escreveu"
// e "a ponte morreu às 3 da manhã".
async function baterPonto() {
  for (let i = 0; ; i++) {
    if (i % 3 === 0) {
      await anotar("zap_visto_em", agora());
      if (!ligado) await anotar("zap_status", "desligado");
    }
    await ouvirComando().catch(e => log("comando:", e.message));
    await espera(10000);
  }
}

// ── comandos do CRM ──────────────────────────────────────────────────────
// O botão "Corrigir conexão" do CRM grava zap_comando = "reconectar|<quando>"
// ou "novo_qr|<quando>". A ponte lê a cada 10 s, apaga o pedido e obedece.
async function ouvirComando() {
  const [c] = await sb("/rest/v1/config_app?select=valor&chave=eq.zap_comando");
  const pedido = String((c && c.valor) || "").split("|")[0];
  if (!pedido) return;
  await anotar("zap_comando", "");
  if (pedido === "reconectar") return reiniciar("pedido do CRM");
  if (pedido === "novo_qr") {
    // desfaz o aparelho no celular e apaga a sessão: ao subir, vem QR novo
    try { if (sock && ligado) await Promise.race([sock.logout(), espera(8000)]); } catch {}
    fecharSocket(sock);
    fs.rmSync(PASTA, { recursive: true, force: true });
    return reiniciar("novo QR pedido pelo CRM");
  }
}

// ── vigia ─────────────────────────────────────────────────────────────────
// A conexão pode morrer calada: "conectada", sem cair, e sem receber nada
// (aconteceu em 05/10, das 17h16 às 21h34). A cada 2 minutos a ponte pergunta
// ao WhatsApp pelo próprio número; duas perguntas sem resposta, ela recomeça.
async function vigiar() {
  let falhas = 0;
  for (;;) {
    await espera(120000);
    if (!ligado || !sock || !sock.user) { falhas = 0; continue; }
    try {
      const eu = N.jidParaFone(sock.user.id);
      await Promise.race([sock.onWhatsApp(eu), espera(30000).then(() => { throw new Error("sem resposta"); })]);
      falhas = 0;
    } catch (e) {
      falhas++;
      log(`vigia: o WhatsApp não respondeu (${falhas}/2):`, e.message);
      if (falhas >= 2) {
        if (process.env.pm_id !== undefined) return reiniciar("conexão muda");
        fecharSocket(sock); falhas = 0;
        conectar().catch(err => log("falhou ao reconectar:", err.message));
      }
    }
  }
}

if (require.main === module) {
  log("subindo a ponte…");
  conectar().catch(e => { console.error(e); process.exit(1); });
  rodarFila();
  rodarAvisos();
  baterPonto();
  vigiar();
  setInterval(() => buscarFotosPedidas().catch(e => log("fotos:", e.message)), 30000);
  setInterval(() => buscarHistoricosPedidos().catch(e => log("histórico pedido:", e.message)), 30000);
  setInterval(() => reprocessarPendentes(require("@whiskeysockets/baileys").downloadMediaMessage)
    .catch(e => log("fila do servidor:", e.message)), 300000);
  const tchau = async s => { log("saindo por", s); await anotar("zap_status", "parada"); fecharSocket(sock); await esperarGravacoes(); process.exit(0); };
  process.on("SIGINT", () => tchau("SIGINT"));
  process.on("SIGTERM", () => tchau("SIGTERM"));
  // o Baileys às vezes rejeita uma promessa do socket que já morreu (retry de
  // mensagem depois de a sessão cair): isso não pode derrubar a ponte inteira
  process.on("unhandledRejection", e => log("erro solto (seguindo):", (e && e.message) || e));
}

module.exports = { sb, rpc, enviar, alterarEnviada, mensagemParaReenvio, entrou, gravar, buscarHistoricosPedidos,
                   _ligado: v => { ligado = v; }, _pagina: msgs => esperandoPagina && esperandoPagina(msgs), conteudoDaMensagem, paraOgg, assinar, guardarComInsistencia, reprocessarPendentes, rodarFila, fim4, FILA_LOCAL,
                   _usarSocket: s => { sock = s; }, seguirGravacao, esperarGravacoes };   // _usarSocket: só os testes
