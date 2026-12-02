// F150 · O PROGRAMA GUARDADO NO NAVEGADOR (service worker do CRM).
// Guarda SÓ o programa (a própria página, mesma origem). Os dados do banco
// vêm do Supabase, que é outra origem, e este arquivo nem os enxerga.
// Estratégia: abre com a cópia guardada, na hora, e busca a versão do site
// em segundo plano; se mudou, guarda a nova e avisa a página, que oferece
// recarregar. Sem cópia guardada (primeira vez), vai à rede normalmente.
const CAIXA = "crm-programa-v1";
self.addEventListener("install", e => { self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(self.clients.claim()); });
async function guardarPrograma(caixa, href) {
  const r = await fetch(href);
  if (r.ok) {
    await caixa.put(href, r.clone());
    for (const k of await caixa.keys())
      if (/\/app\.[0-9a-f]{12}\.js$/.test(k.url) && k.url !== href) await caixa.delete(k);
  }
  return r;
}
// F503 · o número da versão escrito na página ("versão 13.29"), para o aviso comparar
function versaoDe(t) { const m = /versão (\d+)\.(\d+)/.exec(t || ""); return m ? m[1] + "." + m[2] : ""; }
function compararVersao(a, b) {
  if (!a || !b) return 0;
  const [x1, y1] = a.split(".").map(Number), [x2, y2] = b.split(".").map(Number);
  return x1 - x2 || y1 - y2;
}
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // F381 · o programa separado na publicação (app.<hash>.js): o nome muda com o conteúdo,
  // então a cópia guardada vale para sempre, abre sem rede e fica só a da versão atual
  if (/\/app\.[0-9a-f]{12}\.js$/.test(url.pathname)) {
    e.respondWith((async () => {
      const caixa = await caches.open(CAIXA);
      return (await caixa.match(req)) || guardarPrograma(caixa, req.url);
    })());
    return;
  }
  if (req.mode !== "navigate") return;
  e.respondWith((async () => {
    const caixa = await caches.open(CAIXA);
    const chave = new Request(url.origin + url.pathname);
    const guardada = await caixa.match(chave);
    // o texto da cópia guardada é lido ANTES de ela ir para a página: depois
    // de entregue, o corpo já foi consumido e não dá mais para comparar
    const velhaP = guardada ? guardada.clone().text() : Promise.resolve(null);
    const daRede = fetch(req, { cache: "no-cache" }).then(async r => {
      if (r && r.ok) {
        const nova = await r.clone().text();
        const velha = await velhaP;
        // a página nova só vai à caixa com o programa dela: senão abriria sem ele
        const prog = nova.match(/app\.[0-9a-f]{12}\.js/);
        if (prog && !(await caixa.match(new URL(prog[0], url).href))) {
          const j = await guardarPrograma(caixa, new URL(prog[0], url).href);
          if (!j.ok) return r;
        }
        // F503 · a cópia vinda de um servidor ainda com a versão anterior não substitui a guardada
        if (velha !== null && compararVersao(versaoDe(nova), versaoDe(velha)) < 0) return r;
        await caixa.put(chave, r.clone());
        if (velha !== null && velha !== nova) {
          const cls = await self.clients.matchAll({ type: "window" });
          const aviso = { crm: "nova-versao", versao: versaoDe(nova), prog: prog ? prog[0] : "" };
          cls.forEach(c => c.postMessage(aviso));
        }
      }
      return r;
    });
    if (guardada) { e.waitUntil(daRede.catch(() => {})); return guardada; }
    return daRede;
  })());
});

// Os botões do aviso de lembrete (o "concluir" e o "adiar" do To Do). Quem
// grava é a página aberta, que tem a sessão: aqui só se repassa o clique.
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const d = e.notification.data || {};
  e.waitUntil((async () => {
    const cls = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    // F335 · o aviso do WhatsApp abre a conversa: na janela aberta, ou numa nova com ?zap=
    // F396 · Responder põe o cursor no campo; Ouvir toca o áudio do aviso; a menção abre as Menções
    if (d.crm === "zap" || d.crm === "mencao" || d.crm === "portais") {   // F989 · o aviso do código abre a tela Portais
      const q = { ...d, acao: e.action || "" };
      if (cls[0]) { cls[0].postMessage(q); return cls[0].focus(); }
      if (d.crm === "mencao") return self.clients.openWindow("./?mencoes=1");
      if (d.crm === "portais") return self.clients.openWindow("./?portais=1");
      return self.clients.openWindow(d.conversa ? "./?zap=" + d.conversa + (q.acao ? "&acao=" + q.acao + "&m=" + (d.mensagem || "") : "") : "./");
    }
    if (cls[0]) {
      cls[0].postMessage({ crm: "lembrete", acao: e.action || "abrir", ...d });
      if (!e.action) return cls[0].focus();
    } else if (!e.action) return self.clients.openWindow("./");
  })());
});

// F335 · a notificação do WhatsApp que o banco manda (Edge Function zap_push), também com o CRM fechado
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || "WhatsApp · CRM", {
    body: d.body || "", tag: d.tag || "crm-zap", renotify: true,
    icon: d.icon || "icone-192.png", badge: "icone-192.png", actions: d.actions || [], data: d.data || { crm: "zap" } }));
});
