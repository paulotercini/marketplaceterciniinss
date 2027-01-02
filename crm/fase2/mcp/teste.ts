// deno run -A: MCP_TESTE=1 deno run -A crm/fase2/mcp/teste.ts
// Prova do MCP do CRM com um Supabase de mentira (dados fictícios).
// (MCP_TESTE=1 impede o index.ts de abrir o servidor ao ser importado)
import { atender } from "./index.ts";

const EU = "11111111-1111-1111-1111-111111111111", AUTH = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const CLI = "c0000000-0000-0000-0000-000000000001", CASO = "b0000000-0000-0000-0000-000000000001";
const ZAP = "d1000000-0000-0000-0000-000000000001", ZM = "d0000000-0000-0000-0000-000000000001";
const hj = new Date().toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
const T: Record<string, any[]> = {
  config_app: [{ chave: "todo_transicao_ate", valor: "2099-12-31" }],   // F1320: transição fixada no teste
  colaboradores: [{ id: EU, auth_id: AUTH, nome: "Paulo Tercini", inicial: "P", cargo: "advogado", ativo: true, papel: "admin" },
    { id: "22222222-2222-2222-2222-222222222222", auth_id: null, nome: "Amanda Ficta", inicial: "A", cargo: "assistente", ativo: true }],
  clientes: [{ id: CLI, nome: "Aurélia Ficta de Souza", cpf: "12345678909", dn: "14031962", telefone: "(16) 99999-0001",
    cidade: "Monte Alto", uf: "SP", campos: { civil: { origem: "indicação" }, pasta_drive: "https://drive.google.com/drive/folders/ficticia" }, criado_em: "2026-01-10T12:00:00Z" },
    { id: "c0000000-0000-0000-0000-000000000002", nome: "Bento Ficto Lima", cpf: "98765432100", campos: {}, criado_em: "2026-02-01T12:00:00Z" }],
  casos: [{ id: CASO, cliente_id: CLI, titulo: "Aposentadoria por idade rural", especie: "B41", fase: "inss",
    processo: null, nb: "1234567890", prazo: hj, todo_prazo: hj, der: "2026-03-01", lembrar_motivo: "cumprir exigência", etapa: null, resultado: null, decisao_em: null, protocolos: [],
    crps: [{ nup: "44000.000001/2026-01", eventos: [{ data: "2026-08-20", arquivos: [{ nome: "Acórdão 1ª JR", storage: "crps/ficticio/acordao.pdf", decide: true, resumo: { linhas: ["Recurso provido."], origem: "regras" } }] }] }] },
    { id: "b0000000-0000-0000-0000-000000000002", cliente_id: "c0000000-0000-0000-0000-000000000002", titulo: "BPC ao idoso", especie: "B88", fase: "inss", prazo: hj, todo_prazo: "2026-01-02", resultado: null, protocolos: [] }],
  anexos: [{ id: "e0000000-0000-0000-0000-000000000001", caso_id: CASO, cliente_id: CLI, nome: "rg.png", caminho: "fichas/rg.png", tipo: "image/png", tamanho: 4, criado_em: "2026-09-01T12:00:00Z" },
    // F1580 · PPP digitalizado (sem texto) lido pela rotina do Claude
    { id: "e0000000-0000-0000-0000-000000000002", caso_id: CASO, cliente_id: CLI, nome: "PPP Empresa Teste.pdf", caminho: "fichas/ppp.pdf", tipo: "application/pdf", tamanho: 300, criado_em: "2026-09-02T12:00:00Z" },
    { id: "e0000000-0000-0000-0000-000000000003", caso_id: CASO, cliente_id: CLI, nome: "Laudo digitalizado.pdf", caminho: "fichas/laudo.pdf", tipo: "application/pdf", tamanho: 300, criado_em: "2026-09-03T12:00:00Z" }],
  andamentos: [{ id: "a1", caso_id: CASO, autor_id: EU, origem: "app", excluir: false, criado_em: new Date().toISOString(), texto: "Pedir as notas de produtor de 2019." },
    { id: "a2", caso_id: CASO, autor_id: null, origem: "pat", excluir: false, criado_em: new Date().toISOString(), texto: "INSS: exigência emitida." },
    { id: "a3", caso_id: "b0000000-0000-0000-0000-000000000002", autor_id: null, origem: "pat", excluir: false, criado_em: "2026-09-15T12:00:00Z", texto: "INSS: benefício deferido em 12/09/2026." }],
  andamento_tarefas: [{ id: "f0000000-0000-0000-0000-000000000001", caso_id: CASO, andamento_id: "a1", colaborador_id: EU, lembrar_em: hj, natureza: "compromisso", papel: "executa", concluida_em: null }],
  eventos: [],
  analises_ia: [],
  zap_conversas: [{ id: ZAP, telefone: "5516999990001", chave: "99990001", nome_perfil: "Aurélia", cliente_id: CLI, lead_id: null,
    atendente_id: null, status: "aberta", nao_lidas: 1, ultima_em: "2026-10-01T13:00:00Z", ultimo_texto: "Chegou carta do INSS", bot_ativo: true }],
  zap_mensagens: [{ id: ZM, conversa_id: ZAP, direcao: "entrada", autor_id: null, por_bot: false, tipo: "texto", texto: "Chegou carta do INSS", status: "enviada", criado_em: "2026-10-01T13:00:00Z" },
    { id: "d0000000-0000-0000-0000-000000000002", conversa_id: ZAP, direcao: "interna", autor_id: EU, por_bot: false, tipo: "texto", texto: "ver exigência", status: "interna", criado_em: "2026-10-01T12:00:00Z" }],
  ppp_transcricoes: [{ id: "f1580000-0000-0000-0000-000000000001", anexo_id: "e0000000-0000-0000-0000-000000000002", estado: "a conferir",
    texto: "Perfil Profissiográfico Previdenciário - PPP (transcrito pela IA, a conferir)\nF 00.00.000 - Ruído 85,40 decibel dB(A) NHO-01 S\n01/02/2004 a 31/12/2010" }],
  credenciais: [{ id: "x", cliente_id: CLI, tipo: "meu_inss", valor: "SENHA-NAO-PODE-SAIR" }],
};
const pedidos: string[] = [];
const PDF = new TextEncoder().encode(`%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 100]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 80>>stream
BT /F1 12 Tf 10 50 Td (ACORDAM os membros da Junta em DAR PROVIMENTO ao recurso) Tj ET
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`);
const PDF_SEM_TEXTO = new TextEncoder().encode(`%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 100]>>endobj
trailer<</Root 1 0 R>>
%%EOF`);
const fake = Deno.serve({ port: 0, onListen() {} }, async (req) => {
  const u = new URL(req.url);
  pedidos.push(req.method + " " + u.pathname + u.search);
  if (u.pathname.startsWith("/storage/v1/object/authenticated/anexos/")) {
    const c = decodeURIComponent(u.pathname.split("/anexos/")[1]);
    if (c === "crps/ficticio/acordao.pdf") return new Response(PDF, { headers: { "content-type": "application/pdf" } });
    if (c === "fichas/ppp.pdf" || c === "fichas/laudo.pdf") return new Response(PDF_SEM_TEXTO, { headers: { "content-type": "application/pdf" } });
    if (c === "fichas/rg.png") return new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "content-type": "image/png" } });
    return new Response("no", { status: 404 });
  }
  if (u.pathname === "/functions/v1/ppp_transcricao") {   // F1586 · a função de verdade tem prova própria (funcoes/ppp_transcricao.test.mjs)
    const b = await req.json(); (globalThis as any).pppPedido = { ...b, token: req.headers.get("authorization") };
    return b.acao === "fila" ? Response.json({ na_fila: 1, regras: "Transcreva", ppps: [{ anexo_id: "e0000000-0000-0000-0000-000000000002", url: "https://exemplo.test/ppp.pdf" }] })
      : b.anexo_id.endsWith("3") ? Response.json({ erro: "este documento não está na fila" }, { status: 409 }) : Response.json({ id: "x" });
  }
  if (req.method === "PATCH") {
    const t = u.pathname.replace("/rest/v1/", ""), b = await req.json(), id = (u.searchParams.get("id") || "").replace("eq.", "");
    const rows = (T[t] || []).filter((r) => r.id === id); rows.forEach((r) => Object.assign(r, b));
    return Response.json(rows);
  }
  if (req.method === "DELETE" && u.searchParams.get("id")) {   // por id (o ↳ órfão do criar_tarefa que falhou)
    const t = u.pathname.replace("/rest/v1/", ""), id = (u.searchParams.get("id") || "").replace("eq.", "");
    const fora = (T[t] || []).filter((r) => r.id === id); T[t] = (T[t] || []).filter((r) => r.id !== id);
    return Response.json(fora);
  }
  if (req.method === "DELETE") {
    const t = u.pathname.replace("/rest/v1/", ""), cv = (u.searchParams.get("conversa_id") || "").replace("eq.", "");
    const fora = (T[t] || []).filter((r) => r.conversa_id === cv && r.status === "rascunho");
    T[t] = (T[t] || []).filter((r) => !fora.includes(r));
    return Response.json(fora);
  }
  if (req.method === "POST" && u.pathname.endsWith("/rpc/zap_gerencia_enviar")) {   // F1610 · as travas têm prova própria (zap_envio_automatico.sql)
    (T.gerencia ||= []).push(await req.json()); return Response.json((globalThis as any).gerencia || "desligado");
  }
  if (req.method === "POST" && u.pathname.endsWith("/rpc/zap_abrir")) {
    const b = await req.json(), id = crypto.randomUUID();
    T.zap_conversas.push({ id, telefone: b.p_telefone, chave: String(b.p_telefone).replace(/\D/g, "").slice(-8), nome_perfil: b.p_nome,
      cliente_id: null, lead_id: null, atendente_id: null, status: "aberta", nao_lidas: 0, ultima_em: null, ultimo_texto: null, bot_ativo: true });
    return Response.json(id);
  }
  if (req.method === "POST") {
    const t = u.pathname.replace("/rest/v1/", ""), b = await req.json();
    if (t === "andamento_tarefas" && (globalThis as any).falharTarefas) return Response.json({ code: "23514", message: "violates check constraint" }, { status: 400 });
    // como o PostgREST: no lote, todas as linhas com as mesmas chaves, senão 400 e nada grava
    if (Array.isArray(b) && new Set(b.map((r: any) => Object.keys(r).sort().join())).size > 1) return Response.json({ code: "PGRST102", message: "All object keys must match" }, { status: 400 });
    const novos = (Array.isArray(b) ? b : [b]).map((r: any) => ({ id: crypto.randomUUID(), ...r }));
    (T[t] ||= []).push(...novos);
    return Response.json(novos, { status: 201 });
  }
  if (u.pathname === "/auth/v1/user")
    return req.headers.get("authorization") === "Bearer tok-bom" ? Response.json({ id: AUTH }) : new Response("no", { status: 401 });
  const t = u.pathname.replace("/rest/v1/", "");
  let rows = T[t] || [];
  for (const [k, v] of u.searchParams) {
    const m = /^eq\.(.*)$/.exec(v); if (m && k in (rows[0] || {})) rows = rows.filter((r) => String(r[k]) === m[1]);
    if (v === "is.null" && rows.some((r) => k in r)) rows = rows.filter((r) => r[k] == null);
    const lk = /^like\.(\*?)(.*)\*$/.exec(v); if (lk) rows = rows.filter((r) => String(r[k] ?? "")[lk[1] ? "includes" : "startsWith"](lk[2]));
    const n = /^in\.\((.*)\)$/.exec(v); if (n && k in (rows[0] || {})) rows = rows.filter((r) => n[1].split(",").includes(String(r[k])));
  }
  return Response.json(rows);
});
const BASE = `http://localhost:${fake.addr.port}`;
const ok: [string, boolean][] = []; const conf = (n: string, v: unknown) => ok.push([n, !!v]);

const rpc = async (method: string, params: unknown, token = "tok-bom", id = 1) => {
  const r = await atender(new Request(`${BASE}/functions/v1/mcp-crm`, { method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", Authorization: `Bearer ${token}`, "mcp-protocol-version": "2025-06-18" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }) }), BASE, "anon");
  const t = await r.text();
  const linha = t.split("\n").find((l) => l.startsWith("data:"));
  return { status: r.status, headers: r.headers, corpo: linha ? JSON.parse(linha.slice(5)) : (t ? JSON.parse(t) : null) };
};

// sem token: 401 apontando para a descoberta
const sem = await atender(new Request(`${BASE}/functions/v1/mcp-crm`, { method: "POST", body: "{}" }), BASE, "anon");
await sem.text();
conf("sem token responde 401 com resource_metadata", sem.status === 401 && /resource_metadata=".*\/functions\/v1\/mcp-crm\/\.well-known\/oauth-protected-resource"/.test(sem.headers.get("www-authenticate") || ""));
const meta = await (await atender(new Request(`${BASE}/functions/v1/mcp-crm/.well-known/oauth-protected-resource`), BASE, "anon")).json();
conf("a descoberta aponta o servidor de autorização do Supabase", meta.authorization_servers[0] === `${BASE}/auth/v1` && meta.resource.endsWith("/functions/v1/mcp-crm"));
const semA = await atender(new Request(`${BASE}/functions/v1/mcp-crm/assistente`, { method: "POST", body: "{}" }), BASE, "anon"); await semA.text();
const metaA = await (await atender(new Request(`${BASE}/functions/v1/mcp-crm/assistente/.well-known/oauth-protected-resource`), BASE, "anon")).json();
conf("o endereço do assistente anuncia a si mesmo como recurso", /mcp-crm\/assistente\/\.well-known/.test(semA.headers.get("www-authenticate") || "") && metaA.resource.endsWith("/functions/v1/mcp-crm/assistente"));
const iniA = await atender(new Request(`${BASE}/functions/v1/mcp-crm/assistente`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", Authorization: "Bearer tok-bom", "mcp-protocol-version": "2025-06-18" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list", params: {} }) }), BASE, "anon");
conf("o endereço do assistente atende o MCP", iniA.status === 200 && (await iniA.text()).includes("buscar_clientes"));
conf("token inválido é recusado", (await rpc("tools/list", {}, "tok-ruim")).status === 401);

const ini = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "teste", version: "1" } });
conf("initialize responde com o nome do servidor", ini.corpo?.result?.serverInfo?.name === "crm-tercini");
const tl = await rpc("tools/list", {}, "tok-bom", 2);
const nomes = (tl.corpo?.result?.tools || []).map((t: any) => t.name).sort();
conf(`as trinta e três ferramentas (${nomes.join(",")})`, JSON.stringify(nomes) === JSON.stringify(["agenda", "analises_caso", "anotacoes_caso", "atualizar_caso", "buscar_clientes", "casos_com_decisao_sem_resultado", "casos_para_completar", "completar_cadastro", "concluir_tarefa", "conversas_whatsapp", "criar_tarefa", "descartar_rascunho_whatsapp", "documentos_caso", "documentos_drive", "encerrar_caso", "enviar_whatsapp", "equipe", "ficha_cliente", "gravar_ppp", "ler_conversa_whatsapp", "ler_documento", "novidades", "ppps_a_ler", "processo_inteiro", "rascunhar_whatsapp", "reagendar_tarefa", "registrar_analise", "registrar_anotacao", "retorno_whatsapp", "tarefas_caso", "tarefas_do_dia", "transferir_whatsapp", "whatsapp_para_anotacao"]));
const ESCREVE = ["atualizar_caso", "completar_cadastro", "concluir_tarefa", "criar_tarefa", "descartar_rascunho_whatsapp", "encerrar_caso", "enviar_whatsapp", "gravar_ppp", "rascunhar_whatsapp", "reagendar_tarefa", "registrar_analise", "registrar_anotacao", "retorno_whatsapp", "transferir_whatsapp", "whatsapp_para_anotacao"];
conf("leitura marcada só leitura e escrita marcada não destrutiva", (tl.corpo?.result?.tools || []).every((t: any) =>
  ESCREVE.includes(t.name) ? t.annotations?.readOnlyHint === false && t.annotations?.destructiveHint === false : t.annotations?.readOnlyHint));

const call = async (name: string, args: unknown) => {
  const r = await rpc("tools/call", { name, arguments: args }, "tok-bom", 3);
  return r.corpo?.result?.content?.[0]?.text || JSON.stringify(r.corpo);
};
const busca = await call("buscar_clientes", { texto: "12345678909" });
conf("buscar pelo CPF acha a cliente", busca.includes("Aurélia Ficta"));
const ficha = await call("ficha_cliente", { cliente_id: CLI });
conf("a ficha traz casos, origem e NB", ficha.includes("B41") && ficha.includes("indicação") && ficha.includes("1234567890"));
const notas = await call("anotacoes_caso", { caso_id: CASO });
conf("a linha do tempo traz o autor", notas.includes("Paulo Tercini") && notas.includes("notas de produtor"));
const ag = await call("agenda", {});
conf("a agenda traz a tarefa e a data do To Do de hoje, sem chamá-la de prazo fatal", ag.includes("compromisso") && ag.includes("Data do To Do (não é prazo fatal)") && !ag.includes("PRAZO FATAL") && ag.includes("notas de produtor"));
const agj = JSON.parse(ag);
conf("o Planejado do conector conta só a data confirmada pelo To Do, como a tela", agj.planejado.total === 1 && agj.planejado.itens[0].caso === "Aposentadoria por idade rural" && agj.fora_do_planejado.some((i: any) => i.tarefa_id));
T.config_app[0].valor = "2000-01-01";   // F1320: depois do último dia da transição vale a data do caso
const agDepois = JSON.parse(await call("agenda", {}));
conf("depois da transição o Planejado do conector conta a data do caso", agDepois.planejado.total > agj.planejado.total);
// F1560 · a tarefa sem anotação sai com o nome; o carimbo faz da data do caso prazo fatal; mais de 200 tarefas no período não cortam a lista
{ const kc = T.casos.find((k: any) => k.id === CASO), n0 = T.andamento_tarefas.length, a0 = T.andamentos.length, p0 = kc.prazo; kc.prazo = hj;
  const fichaR = JSON.parse(await call("ficha_cliente", { cliente_id: CLI })), kr = fichaR.casos.find((k: any) => k.id === CASO || k.caso_id === CASO) || fichaR.casos[0];
  conf("sem carimbo, a data do caso é retorno", (await call("agenda", {})).includes("Retorno ao caso (não é prazo fatal)") && "data_do_caso" in kr && !("data_do_todo" in kr) && !kr.prazo_fatal);
  T.andamentos.push({ id: "carimbo", caso_id: CASO, texto: `[PRAZO ${hj.split("-").reverse().join(".")}] Recorrer`, excluir: false, criado_em: `${hj}T12:00:00Z`, origem: "app" });
  for (let i = 0; i < 230; i++) T.andamento_tarefas.push({ id: `v${i}`, caso_id: CASO, andamento_id: null, colaborador_id: EU, lembrar_em: hj, natureza: "compromisso", papel: "faz", oque: `Verificar o caso ${i}`, concluida_em: null });
  const ag2 = await call("agenda", {}), dia2 = await call("tarefas_do_dia", {}), f2 = JSON.parse(await call("ficha_cliente", { cliente_id: CLI }));
  conf("com carimbo, a data do caso é PRAZO FATAL na agenda e na ficha", ag2.includes('"PRAZO FATAL"') && f2.casos.some((k: any) => k.prazo_fatal === hj.split("-").reverse().join("/")));
  conf("a tarefa sem anotação sai com o nome; a agenda que não cabe avisa o corte", ag2.includes("Verificar o caso 0") && /resposta cortada/.test(ag2) && dia2.includes("Verificar o caso 229"));
  T.andamento_tarefas.length = n0; T.andamentos.length = a0; kc.prazo = p0; }
T.config_app[0].valor = "2099-12-31";
const nov = await call("novidades", { dias: 3 });
conf("novidades traz o movimento do PAT", nov.includes("exigência emitida") && !nov.includes("notas de produtor"));
conf("nenhuma chamada tocou a tabela de credenciais", !pedidos.some((p) => p.includes("credenciais")) && !(busca + ficha + notas + ag + nov).includes("SENHA"));

// etapa 2 · escrita
const nAnd = () => T.andamentos.length, nTf = () => T.andamento_tarefas.length;
const r1 = await call("registrar_anotacao", { caso_id: CASO, texto: "Cliente trouxe as notas de produtor." });
const nova = T.andamentos.at(-1);
conf("registrar_anotacao grava com o autor logado e a marca mcp", r1.includes("Aurélia Ficta") && nova.autor_id === EU && nova.origem === "app" && /^mcp:/.test(nova.origem_id) && nova.texto === "Cliente trouxe as notas de produtor.");
{ // F1621 · na conta do colaborador, o comentário do Claude é do Claude; o fato ditado é de quem ditou
  const CL = "33333333-3333-3333-3333-333333333333", ult = () => T.andamentos.at(-1);
  T.colaboradores.push({ id: CL, auth_id: null, nome: "Claude", inicial: "C", cargo: "assistente", ativo: true, papel: "assistente_ia" });
  const tarefas = T.andamento_tarefas.length;
  for (const t of ["@Paulo (Claude): requeira a prorrogação.", "Rotina matinal (Claude): perícia amanhã.", "Claude, 02/01/2027: estudo pronto.", "@Paulo Claude: embargos prontos."]) {
    const r = await call("registrar_anotacao", { caso_id: CASO, texto: t });
    conf(`F1621 · "${t.slice(0, 24)}" sai em nome do Claude e fora do To Do`, ult().autor_id === CL && ult().ao_todo === false && r.includes("em nome de Claude"));
  }
  await call("registrar_anotacao", { caso_id: CASO, texto: "O laudo omite a limitação do ombro.", do_claude: true });
  conf("F1621 · do_claude atribui ao Claude o comentário sem assinatura", ult().autor_id === CL && ult().ao_todo === false);
  for (const t of ["Conversei com o cliente (Claude preparou o estudo).", "Claude, esposa do cliente, telefonou."]) {
    await call("registrar_anotacao", { caso_id: CASO, texto: t });
    conf(`F1621 · "${t.slice(0, 24)}" continua de quem ditou`, ult().autor_id === EU && ult().ao_todo === true);
  }
  const d = new Date(Date.now() + 864e5).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
  await call("criar_tarefa", { caso_id: CASO, o_que: "(Claude) Conferir o laudo", data: d });
  conf("F1621 · a tarefa assinada pelo Claude é atribuída por ele", ult().autor_id === CL && T.andamento_tarefas.at(-1).atribuido_por === CL && T.andamento_tarefas.at(-1).colaborador_id === EU);
  const camposAntes = T.clientes[1].campos;
  await call("registrar_anotacao", { cliente_id: T.clientes[1].id, texto: "Falta o CNIS.", do_claude: true });
  const nf = T.clientes[1].campos.atendimento.at(-1);
  conf("F1621 · na ficha sem caso também", nf.autor_id === CL && nf.quem === "Claude");
  T.clientes[1].campos = camposAntes; T.andamento_tarefas.length = tarefas; T.colaboradores.pop();
  T.andamentos.splice(T.andamentos.findIndex((a: any) => a.texto.startsWith("@Paulo (Claude): requeira")));
}
const amanha = new Date(Date.now() + 864e5).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
const a0 = nAnd(), t0 = nTf();
const r2 = await call("criar_tarefa", { caso_id: CASO, o_que: "Protocolar o cumprimento da exigência", data: amanha.split("-").reverse().join("/"), para: ["A"], revisor: "Paulo" });
const tfs = T.andamento_tarefas.slice(t0);
conf("criar_tarefa grava a anotação, a executora e o revisor", r2.includes("Amanda Ficta") && r2.includes("revisão de Paulo") && nAnd() === a0 + 1 && tfs.length === 2
  && tfs.every((t: any) => t.andamento_id === T.andamentos.at(-1).id && t.atribuido_por === EU && t.lembrar_em === amanha)
  && tfs.find((t: any) => t.papel === "revisa")?.colaborador_id === EU && tfs.find((t: any) => t.papel === "executa")?.colaborador_id !== EU);
conf("F1205 · anotação e tarefa ditadas ao conector vão ao To Do", nova.ao_todo === true && T.andamentos.at(-1).ao_todo === true);
{ // F1223 · a tarefa que substitui outra dá baixa na antiga, e a de dois atribuídos é um item só na agenda
  const rs = await call("criar_tarefa", { caso_id: CASO, o_que: "Protocolar o cumprimento, versão 2", data: amanha, para: ["A", "eu"], substitui: tfs[0].id });
  const novas = T.andamento_tarefas.slice(-2);
  conf("F1223 · criar_tarefa com substitui dá baixa em todas as linhas da antiga e avisa das demais abertas", rs.includes("recebeu baixa") && rs.includes("outra(s) tarefa(s)")
    && tfs.every((t: any) => t.concluida_em) && novas.every((t: any) => t.concluida_em == null) && /substituída pela de/.test(T.andamentos.at(-1).texto));
  const agJ = JSON.parse(await call("agenda", { quem: "todos", dias: 2 }));
  const item = agJ.fora_do_planejado.filter((i: any) => i.o_que === "Protocolar o cumprimento, versão 2");
  conf("F1223 · a tarefa de dois atribuídos aparece uma vez na agenda, com os dois nomes", item.length === 1 && item[0].quem.includes(", ") && item[0].tarefa_ids.length === 2);
  conf("F1223 · substituir tarefa que não está aberta não grava", /não está aberta/.test(await call("criar_tarefa", { caso_id: CASO, o_que: "Outra versão", data: amanha, substitui: tfs[0].id })));
}
{ // F1342 · + Tarefa no conector: a tarefa nasce como "↳" sob a anotação, com todo_sync e a estrela
  const notasJ = JSON.parse(await call("anotacoes_caso", { caso_id: CASO }));
  const mae = notasJ.find((n: any) => n.texto === "Cliente trouxe as notas de produtor.");
  const t0b = nTf();
  const rt = await call("criar_tarefa", { caso_id: CASO, o_que: "Conferir as notas de produtor", data: amanha, para: ["A"], anotacao_id: mae?.anotacao_id, importante: true });
  const f = T.andamentos.at(-1), novas = T.andamento_tarefas.slice(t0b);
  conf("F1342 · anotacoes_caso traz o anotacao_id", !!mae?.anotacao_id);
  conf("F1342 · criar_tarefa com anotacao_id grava o ↳ sob a anotação, fora do ao_todo, com a estrela", /em resposta à anotação/.test(rt) && f.texto === "↳ Conferir as notas de produtor"
    && f.responde_a === mae.anotacao_id && f.todo_sync === true && !f.ao_todo && novas.length === 1 && novas[0].andamento_id === f.id && novas[0].importante === true);
  const t0c = nTf();
  const rr = await call("criar_tarefa", { caso_id: CASO, o_que: "Revisar as notas de produtor", data: amanha, para: ["A"], revisor: "Paulo", importante: true });
  conf("F1342 · criar_tarefa com estrela e revisor grava as duas linhas (lote com as mesmas chaves)", /revisão de Paulo/.test(rr) && T.andamento_tarefas.slice(t0c).length === 2
    && T.andamento_tarefas.slice(t0c).every((x: any) => x.importante === true));
  const a9 = nAnd();
  const rx = await call("criar_tarefa", { caso_id: "b0000000-0000-0000-0000-000000000002", o_que: "Outro caso", data: amanha, anotacao_id: mae.anotacao_id });
  const ry = await call("criar_tarefa", { cliente_id: "c0000000-0000-0000-0000-000000000002", o_que: "Sem caso", data: amanha, anotacao_id: mae.anotacao_id });
  conf("F1342 · anotação de outro caso ou sem caso_id não grava", /não é deste caso/.test(rx) && /exige o caso_id/.test(ry) && nAnd() === a9);
  (globalThis as any).falharTarefas = true;
  const rf = await call("criar_tarefa", { caso_id: CASO, o_que: "Tarefa que falha", data: amanha, anotacao_id: mae.anotacao_id });
  (globalThis as any).falharTarefas = false;
  conf("F1342 · criar_tarefa em resposta que falha não deixa o ↳ órfão", /nada foi gravado/.test(rf) && nAnd() === a9);
}
const a1 = nAnd(), t1 = nTf();
const r3 = await call("criar_tarefa", { caso_id: CASO, o_que: "Algo atrasado", data: "2020-01-01" });
const r4 = await call("criar_tarefa", { caso_id: CASO, o_que: "Para ninguém", data: amanha, para: ["Zé"] });
const r5 = await call("registrar_anotacao", { caso_id: "b0000000-0000-0000-0000-000000000999", texto: "caso que não existe" });
conf("data passada, colaborador inexistente e caso inexistente não gravam nada", /já passou/.test(r3) && /Não achei/.test(r4) && /não encontrado/.test(r5) && nAnd() === a1 && nTf() === t1);
const B2 = "c0000000-0000-0000-0000-000000000002", a2 = nAnd();
const r6 = await call("registrar_anotacao", { cliente_id: B2, texto: "Não compareceu ao atendimento." });
const r7 = await call("criar_tarefa", { cliente_id: B2, o_que: "Ligar para remarcar", data: amanha, para: ["A"] });
const at = T.clientes[1].campos.atendimento;
conf("sem caso, anotação e tarefa entram na ficha como anotação rápida", /ficha de Bento/.test(r6) && /ficha de Bento/.test(r7) && nAnd() === a2
  && at[0].origem === "rapida" && at[0].autor_id === EU && at[0].texto === "Não compareceu ao atendimento."
  && at[1].pendente === true && at[1].lembrar_em === amanha && at[1].atribuidos.length === 1 && at[1].atribuidos[0] !== EU);
conf("sem caso_id nem cliente_id não grava", /Informe caso_id/.test(await call("registrar_anotacao", { texto: "sem destino" })));
T.casos.push({ id: "b0000000-0000-0000-0000-000000000003", cliente_id: B2, titulo: "Pré-caso", fase: "escritorio", pre_caso: true, precaso: { especie: "B41" }, encerrado_em: null, protocolos: [] });
const rEnc = await call("encerrar_caso", { caso_id: "b0000000-0000-0000-0000-000000000003", motivo: "Não compareceu ao atendimento" });
const pk = T.casos.at(-1);
conf("encerrar_caso tira o pré-caso do Escritório sem apagar e anota o motivo", /encerrado/.test(rEnc) && pk.fase === "encerrado" && pk.mover_para === "concluir"
  && pk.precaso.especie === "B41" && pk.precaso.arquivo.motivo === "Não compareceu ao atendimento" && /Pré-caso encerrado: Não compareceu/.test(T.andamentos.at(-1).texto));
conf("encerrar_caso não repete", /já está encerrado/.test(await call("encerrar_caso", { caso_id: "b0000000-0000-0000-0000-000000000003", motivo: "de novo" })));

// etapa 3 · fechar o ciclo e atualizar o caso
const TF = "f0000000-0000-0000-0000-000000000001";
// atendimentos do Google Agenda (Apps Script simulado): o lançado direto no Google ("002-Zila") entra, a vaga não
{
  const orig = globalThis.fetch;
  Deno.env.set("AGENDA_TOKEN_ROBO", "tok-robo");
  globalThis.fetch = ((u: any, o?: any) => {
    if (!String(u).includes("script.google.com")) return orig(u, o);
    const pr = JSON.parse(o.body).profissional;
    const eventos = pr === "marcos" ? [{ atendimento: true, vaga: false, profissional: "marcos", titulo: "002-Zila Ficta", tipo: "002", inicio: "11:00", telefone: "16999990001" },
      { atendimento: false, vaga: true, profissional: "marcos", titulo: "LIVRE 14:30-15:00", inicio: "14:30" }] : [];
    return Promise.resolve(new Response(JSON.stringify({ ok: true, dias: [{ data: hj, eventos }] })));
  }) as typeof fetch;
  const agG = await call("agenda", { quem: "todos", dias: 0 });
  conf("a agenda traz o atendimento lançado direto no Google, sem a vaga", agG.includes("Zila Ficta") && agG.includes("Google Agenda") && !agG.includes("LIVRE 14:30"));
  const agP = await call("agenda", { dias: 0 });
  conf("o Paulo não vê o atendimento do Marcos na própria agenda", !agP.includes("Zila Ficta"));
  globalThis.fetch = orig; Deno.env.delete("AGENDA_TOKEN_ROBO");
}
// F1374 · documentos_drive pelo leitor do Drive simulado: manda o CPF e o assunto como prioridade, devolve o texto
{
  const orig = globalThis.fetch;
  conf("documentos_drive sem os segredos avisa e não chama o Drive", /não está configurado/.test(await call("documentos_drive", { caso_id: CASO })));
  Deno.env.set("DRIVE_LEITOR_URL", "https://script.google.com/drive-teste"); Deno.env.set("DRIVE_LEITOR_TOKEN", "tok-drive");
  let pedidoDrive: any = null;
  globalThis.fetch = ((u: any, o?: any) => {
    if (!String(u).includes("drive-teste")) return orig(u, o);
    pedidoDrive = JSON.parse(o.body);
    return Promise.resolve(new Response(JSON.stringify({ pasta: "Cliente Teste #00000000000",
      documentos: [{ nome: "CNIS.pdf", modificado: "2026-12-01", texto: "Vínculo Empresa Ficta 01/1990 a 12/2000" }] })));
  }) as typeof fetch;
  const dr = await call("documentos_drive", { caso_id: CASO, assunto: "CNIS, ppp" });
  conf("documentos_drive lê a pasta do cliente pelo CPF, com o assunto como prioridade", dr.includes("CNIS.pdf") && dr.includes("Empresa Ficta")
    && dr.includes("01/12/2026") && pedidoDrive?.cpf === "12345678909" && pedidoDrive?.prioridade === "cnis|ppp" && pedidoDrive?.token === "tok-drive");
  globalThis.fetch = ((u: any, o?: any) => {
    if (!String(u).includes("drive-teste")) return orig(u, o);
    pedidoDrive = JSON.parse(o.body);
    return Promise.resolve(new Response(JSON.stringify(pedidoDrive.listar ? { pasta: "Cliente Teste #00000000000", arquivos: [{ id: "abcdefghij12", nome: "PPP.pdf", subpasta: "INSS", modificado: "2026-11-02" }] }
      : { pasta: "Cliente Teste #00000000000", documentos: [{ nome: "PPP.pdf", modificado: "2026-11-02", texto: "Ruído 92 dB" }] })));
  }) as typeof fetch;
  const ls = await call("documentos_drive", { cliente_id: CLI, listar: true });
  conf("documentos_drive lista a pasta com id e subpasta", ls.includes("id:abcdefghij12 · INSS/PPP.pdf · 02/11/2026") && pedidoDrive.listar === true);
  const um = await call("documentos_drive", { cliente_id: CLI, arquivos: ["abcdefghij12"] });
  conf("documentos_drive lê o arquivo escolhido pelo id", um.includes("Ruído 92 dB") && JSON.stringify(pedidoDrive.ids) === '["abcdefghij12"]');
  globalThis.fetch = orig; Deno.env.delete("DRIVE_LEITOR_URL"); Deno.env.delete("DRIVE_LEITOR_TOKEN");
}
const ag2 = await call("agenda", {});
{ const its = Object.values(JSON.parse(ag2)).flat().filter((i: any) => i?.tarefa_id);   // F1260 engolia as três chaves
  conf("a agenda diz o cliente, o caso e quem", its.length > 0 && its.every((i: any) => i.cliente && i.caso && i.quem) && !ag2.includes("undefined")); }
conf("a agenda traz o tarefa_id", ag2.includes(TF));
conf("tarefas_caso lista a tarefa aberta", (await call("tarefas_caso", { caso_id: CASO })).includes(TF));
const em3 = new Date(Date.now() + 3 * 864e5).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
const rr = await call("reagendar_tarefa", { tarefa_id: TF, nova_data: em3, motivo: "cliente viaja" });
conf("reagendar muda a data e anota a antiga e o motivo", T.andamento_tarefas[0].lembrar_em === em3 && T.andamentos.at(-1).texto.includes(`para ${em3.split("-").reverse().join("/")}`)
  && T.andamentos.at(-1).texto.includes("cliente viaja") && T.andamentos.at(-1).responde_a === "a1" && rr.includes("reagendada"));
const rc = await call("concluir_tarefa", { tarefa_id: TF, o_que_foi_feito: "Exigência cumprida", protocolo: "123.456.789" });
const caso = T.casos[0];
conf("concluir dá baixa, responde ao pedido e leva o protocolo à ficha", !!T.andamento_tarefas[0].concluida_em && T.andamentos.at(-1).texto === "✔ Exigência cumprida — Protocolo: 123456789"
  && T.andamentos.at(-1).responde_a === "a1" && caso.protocolos.includes("123456789") && rc.includes("protocolo 123456789"));
{ // F1560 · a tarefa sem anotação aparece pelo nome e conclui sem erro
  const antesT = T.andamento_tarefas.length, SEM = "99999999-9999-4999-8999-999999999999", de = pedidos.length;
  T.andamento_tarefas.push({ ...T.andamento_tarefas[0], id: SEM, andamento_id: null, oque: "Verificar o caso", concluida_em: null });
  conf("tarefas_caso dá o nome da tarefa sem anotação", (await call("tarefas_caso", { caso_id: CASO })).includes("Verificar o caso"));
  const r = await call("concluir_tarefa", { tarefa_id: SEM });
  conf("concluir a tarefa sem anotação não consulta id nulo", r.includes("concluída") && !pedidos.slice(de).some((p) => p.includes("id=eq.null")) && !!T.andamento_tarefas.at(-1).concluida_em);
  T.andamento_tarefas.length = antesT;
}
conf("concluir de novo é recusado", (await call("concluir_tarefa", { tarefa_id: TF })).includes("já estava concluída"));
const a2n = nAnd();
const ru = await call("atualizar_caso", { caso_id: CASO, etapa: "julgado" });
conf("etapa fora da fase é recusada sem gravar", ru.includes("não existe na fase inss") && caso.etapa === null && nAnd() === a2n);
const pend = await call("casos_com_decisao_sem_resultado", {});
conf("a lista de pendentes traz o caso com 'deferido' na anotação", pend.includes("Bento Ficto") && pend.includes("deferido em 12/09/2026"));
const ru2 = await call("atualizar_caso", { caso_id: CASO, etapa: "em exigência", resultado: "deferido", decisao_em: "10/09/2026", motivo: "carta de concessão" });
conf("atualizar grava e anota o antes e o depois", caso.etapa === "em exigência" && caso.resultado === "deferido" && caso.decisao_em === "2026-09-10"
  && /etapa: vazio → em exigência/.test(T.andamentos.at(-1).texto) && /data da decisão: vazio → 10\/09\/2026/.test(T.andamentos.at(-1).texto)
  && T.andamentos.at(-1).texto.includes("carta de concessão") && ru2.includes("valor anterior"));
conf("repetir os mesmos valores não grava nada", (await call("atualizar_caso", { caso_id: CASO, resultado: "deferido" })).includes("Nada a mudar"));

// etapa 4 · documentos
const ld = await call("documentos_caso", { caso_id: CASO });
conf("documentos_caso traz o anexo, a decisão do CRPS e a pasta do Drive", ld.includes("anexo:e0000000") && ld.includes("crps:crps/ficticio/acordao.pdf")
  && ld.includes("drive.google.com") && ld.includes("Recurso provido") && !ld.includes("fichas/rg.png"));
const lp = await call("ler_documento", { caso_id: CASO, documento: "crps:crps/ficticio/acordao.pdf" });
conf("ler_documento extrai o texto do PDF", lp.includes("DAR PROVIMENTO") && lp.includes("1 página"));
const li = await rpc("tools/call", { name: "ler_documento", arguments: { caso_id: CASO, documento: "anexo:e0000000-0000-0000-0000-000000000001" } }, "tok-bom", 5);
conf("imagem volta como imagem", li.corpo?.result?.content?.[0]?.type === "image" && li.corpo.result.content[0].mimeType === "image/png");
const lt = await call("ler_documento", { caso_id: CASO, documento: "anexo:e0000000-0000-0000-0000-000000000002" });
conf("PPP digitalizado volta pela transcrição, com o aviso de conferência", lt.includes("[transcrito pela IA, a conferir]") && lt.includes("85,40 decibel"));
const ls = await call("ler_documento", { caso_id: CASO, documento: "anexo:e0000000-0000-0000-0000-000000000003" });
conf("digitalizado sem transcrição segue recusado e indica a leitura automática", ls.includes("digitalizado, sem texto") && ls.includes("leitura automática"));
// F1586 · leitura automática do PPP, com o token de quem pediu
const fp = await call("ppps_a_ler", { limite: 5, ja_lidos: ["e0000000-0000-0000-0000-000000000002"] });
conf("ppps_a_ler traz a fila, o endereço do PDF e as regras", fp.includes("na_fila") && fp.includes("exemplo.test/ppp.pdf") && fp.includes("Transcreva")
  && (globalThis as any).pppPedido.limite === 5 && (globalThis as any).pppPedido.ja_lidos.length === 1 && (globalThis as any).pppPedido.token === "Bearer tok-bom");
const cp = { valor: "85,40 dB(A)", pagina: 1, estado: "lido" };
conf("gravar_ppp grava a leitura e veda nova leitura na mesma execução", (await call("gravar_ppp", { anexo_id: "e0000000-0000-0000-0000-000000000002", cadastro: {}, periodos: [{ intensidade: cp }], falta_pagina: "página 2 de 3" })).includes("Leitura gravada. Não leia este PPP de novo")
  && (globalThis as any).pppPedido.periodos[0].intensidade.valor === "85,40 dB(A)" && (globalThis as any).pppPedido.falta_pagina === "página 2 de 3");
conf("gravar_ppp devolve a recusa da função", (await call("gravar_ppp", { anexo_id: "e0000000-0000-0000-0000-000000000003", cadastro: {}, periodos: [] })).includes("Nada foi gravado: este documento"));
const pi = await call("processo_inteiro", { caso_id: CASO });
conf("processo_inteiro traz o índice com as folhas e o texto", pi.includes("ÍNDICE") && pi.includes("fl. 1") && pi.includes("DAR PROVIMENTO"));
conf("processo_inteiro inclui a transcrição do PPP digitalizado", pi.includes("[transcrito pela IA, a conferir]") && pi.includes("(digitalizado, sem texto)"));
conf("processo_inteiro filtra pelo número", (await call("processo_inteiro", { caso_id: CASO, processo: "99999999" })).includes("Nenhum PDF deste processo"));
conf("documento de outro caso é recusado", (await call("ler_documento", { caso_id: "b0000000-0000-0000-0000-000000000002", documento: "crps:crps/ficticio/acordao.pdf" })).includes("não pertence"));

// etapa 5 · comandos prontos
const pl = await rpc("prompts/list", {}, "tok-bom", 6);
const pn = (pl.corpo?.result?.prompts || []).map((x: any) => x.name).sort();
conf(`sete comandos prontos (${pn.join(",")})`, JSON.stringify(pn) === JSON.stringify(["agenda_da_equipe", "avaliacao_do_dia", "novidades_dos_portais", "preencher_resultados", "registrar_atendimento", "resumo_do_dia", "situacao_do_caso"]));
const pg = await rpc("prompts/get", { name: "situacao_do_caso", arguments: { cliente: "Aurélia" } }, "tok-bom", 7);
conf("o comando leva o argumento ao texto", String(pg.corpo?.result?.messages?.[0]?.content?.text || "").includes('"Aurélia"'));

// etapa 6 · WhatsApp
const lz = await call("conversas_whatsapp", {});
conf("conversas_whatsapp traz a conversa com o nome do cliente e o não-lidas", lz.includes(`conversa_id:${ZAP}`) && lz.includes("Aurélia Ficta de Souza") && lz.includes("1 não lida"));
const rz = await call("ler_conversa_whatsapp", { telefone: "(16) 99999-0001" });
conf("ler pelo telefone acha a conversa e separa cliente de nota interna", rz.includes("cliente: Chegou carta do INSS") && rz.includes("nota interna de Paulo Tercini") && rz.includes(`mensagem_id:${ZM}`));
const nz = T.zap_mensagens.length;
const dz = await call("rascunhar_whatsapp", { cliente_id: CLI, texto: "Bom dia! Pode mandar a foto da carta?" });
const novo = T.zap_mensagens.at(-1);
conf("o rascunho NÃO vai para a fila e não cala o bot", T.zap_mensagens.length === nz + 1 && novo.status === "rascunho" && novo.direcao === "saida"
  && novo.por_bot === true && novo.autor_id === EU && dz.includes("Nada foi enviado"));
conf("conversa inexistente não grava rascunho", (await call("rascunhar_whatsapp", { telefone: "11 0000-0000", texto: "oi" })).includes("não encontrada") && T.zap_mensagens.length === nz + 1);
// F1201 · o rascunho novo substitui o anterior; o descartar apaga; texto longo é recusado
await call("rascunhar_whatsapp", { cliente_id: CLI, texto: "Segunda versão." });
conf("o rascunho novo substitui o anterior", T.zap_mensagens.filter((m) => m.status === "rascunho").length === 1 && T.zap_mensagens.at(-1).texto === "Segunda versão.");
conf("texto acima de 400 caracteres é recusado", (await call("rascunhar_whatsapp", { cliente_id: CLI, texto: "a".repeat(401) })).includes("400 caracteres"));
conf("descartar apaga os rascunhos da conversa", (await call("descartar_rascunho_whatsapp", { cliente_id: CLI })).includes("1 rascunho") && !T.zap_mensagens.some((m) => m.status === "rascunho"));
// F1610 · a correção da gerência passa pela função do banco, que recusa enquanto o comando está desligado
conf("enviar_whatsapp desligado não envia", (await call("enviar_whatsapp", { cliente_id: CLI, texto: "A perícia é no dia 12." })).includes("Nada foi enviado: desligado") && T.zap_mensagens.length === nz);
(globalThis as any).gerencia = "enviada";
conf("enviar_whatsapp ligado envia uma mensagem à conversa certa", (await call("enviar_whatsapp", { cliente_id: CLI, texto: "A perícia é no dia 12." })).includes("Mensagem enviada") && T.gerencia.at(-1).p_conversa === ZAP);
conf("enviar_whatsapp recusa texto longo sem ir ao banco", (await call("enviar_whatsapp", { cliente_id: CLI, texto: "a".repeat(401) })).includes("Nada foi enviado") && T.gerencia.length === 2);
const CLI2 = "c0000000-0000-0000-0000-000000000002";
conf("cliente sem telefone e sem conversa não grava", (await call("rascunhar_whatsapp", { cliente_id: CLI2, texto: "oi" })).includes("não tem telefone") && T.zap_mensagens.length === nz);
T.clientes[1].telefone = "(16) 98888-0002";
const r8 = await call("rascunhar_whatsapp", { cliente_id: CLI2, texto: "Bom dia, falta o comprovante de endereço." });
conf("cliente que nunca escreveu: abre a conversa pelo telefone da ficha e deixa o rascunho", r8.includes("Nada foi enviado")
  && T.zap_conversas.some((c) => c.chave === "88880002") && T.zap_mensagens.at(-1).status === "rascunho");
const rt = await call("retorno_whatsapp", { conversa_id: ZAP, dia: "10/01/2030", hora: "08:30", nota: "ver a perícia" });
const ret = (T.zap_retornos || []).at(-1);
conf("retorno_whatsapp marca o retorno com dia, hora e nota", rt.includes("Retorno marcado para 10/01/2030 às 08:30")
  && ret && ret.conversa_id === ZAP && ret.quando === "2030-01-10T11:30:00.000Z" && ret.nota === "ver a perícia" && ret.criado_por === EU);
conf("retorno no passado é recusado", (await call("retorno_whatsapp", { conversa_id: ZAP, dia: "01/01/2020" })).includes("futuro"));
T.clientes[1].telefones = [{ numero: "16999990001", obs: "Aurélia (vizinha que cuida do benefício)", zap: false }];
conf("ler pelo cliente acha a conversa de quem tem o número na lista da ficha",
  (await call("ler_conversa_whatsapp", { cliente_id: CLI2 })).includes("Chegou carta do INSS"));
const az = await call("whatsapp_para_anotacao", { mensagem_id: ZM, caso_id: CASO });
conf("levar ao caso chama zap_virar_andamento com o autor", az.includes("Aposentadoria por idade rural")
  && T["rpc/zap_virar_andamento"]?.at(-1)?.p_mensagem === ZM && T["rpc/zap_virar_andamento"].at(-1).p_autor === EU);
conf("nenhuma ferramenta põe mensagem na fila de envio", !T.zap_mensagens.some((m) => m.status === "fila"));

// etapa 7 · completar o cadastro: só o que está em branco, divergência anotada
const fila0 = await call("casos_para_completar", {});
conf("a fila de lacunas traz os clientes com o que falta", fila0.includes("Bento Ficto") && fila0.includes("faltam:") && fila0.includes("nome da mãe"));
const cli0 = T.clientes[0];
const rc7 = await call("completar_cadastro", { cliente_id: CLI, fonte: "RG na pasta do Drive", nome_mae: "Maria Ficta",
  cidade: "Ribeirão Preto", uf: "sp", nascimento: "14/03/1962" });
conf("preenche o que está em branco e não troca o que já existe", cli0.nome_mae === "Maria Ficta" && cli0.cidade === "Monte Alto"
  && rc7.includes("nome da mãe: Maria Ficta") && rc7.includes("Divergência a conferir") && rc7.includes("cidade (no CRM: Monte Alto"));
conf("a divergência vira anotação importante com a fonte", T.andamentos.at(-1).texto.includes("Fonte: RG na pasta do Drive") && T.andamentos.at(-1).importante === true);
conf("nascimento e UF iguais não viram divergência", !rc7.includes("nascimento (no CRM") && !rc7.includes("UF (no CRM"));
const rep7 = await call("completar_cadastro", { cliente_id: CLI, fonte: "RG na pasta", nome_mae: "Maria Ficta" });
conf("repetir não grava nada", rep7.includes("Nada a mudar"));
await call("registrar_anotacao", { caso_id: CASO, texto: "🔎 Conferência de cadastro: nome da mãe preenchido pelo RG." });
conf("cliente conferido sai da fila por 90 dias", !(await call("casos_para_completar", {})).includes("Aurélia"));

conf("a escrita só toca andamentos, tarefas, casos, cadastro e rascunho do WhatsApp", pedidos.filter((p) => !p.startsWith("GET")).every((p) =>
  /^POST \/rest\/v1\/(andamentos|andamento_tarefas|zap_mensagens|rpc\/zap_virar_andamento|rpc\/zap_abrir|rpc\/zap_gerencia_enviar|zap_retornos)$/.test(p) || /^PATCH \/rest\/v1\/(andamento_tarefas|casos|clientes)\?id=eq\./.test(p)
  || /^DELETE \/rest\/v1\/zap_mensagens\?conversa_id=eq\.[0-9a-f-]+&status=eq\.rascunho$/.test(p)
  || p.startsWith("POST /functions/v1/ppp_transcricao")   // F1586 · a escrita do PPP é da função
  || /^DELETE \/rest\/v1\/andamentos\?id=eq\.[0-9a-f-]+$/.test(p)));   // F1342 · só o ↳ que o próprio criar_tarefa gravou, quando a tarefa falha

// a conta do assistente não conclui, não reagenda e não altera o caso
T.colaboradores[0].papel = "assistente_ia";
const tlr = await rpc("tools/list", {}, "tok-bom", 8);
const nr = (tlr.corpo?.result?.tools || []).map((t: any) => t.name);
conf("a conta do assistente fica sem concluir, reagendar e criar tarefa, e mantém anotar, atualizar, completar e a leitura do PPP", nr.length === 30 && nr.includes("enviar_whatsapp") && nr.includes("ppps_a_ler") && nr.includes("gravar_ppp")
  && !nr.includes("concluir_tarefa") && !nr.includes("reagendar_tarefa") && nr.includes("atualizar_caso") && nr.includes("completar_cadastro")
  && nr.includes("registrar_anotacao") && !nr.includes("criar_tarefa"));
{ const n0 = T.andamentos.length;
  await call("registrar_anotacao", { caso_id: CASO, texto: "@Paulo (Claude): nota de rotina de teste." });
  conf("F1541 · a nota da conta do assistente fica no CRM e não vai ao To Do", T.andamentos.length === n0 + 1 && T.andamentos.at(-1).ao_todo === false); }
const casoR = T.casos[0], nbAntes = casoR.nb;
const ra = await call("atualizar_caso", { caso_id: CASO, nb: "999.888.777-6", dcb: "30/11/2026", motivo: "carta de concessão" });
conf("o assistente só preenche: NB que já existe fica, DCB vazia entra", casoR.nb === nbAntes && casoR.dcb === "2026-11-30"
  && ra.includes("Não alterado, porque já estava preenchido") && ra.includes("NB (no CRM: " + nbAntes));
conf("DCB nova arma o lembrete automático da prorrogação, em dia útil, que o app calcula", casoR.dcb_prorrogar_em === null && casoR.dcb_prorrogacao_pedida === false);
// etapa 8 · datas por espécie, espécie, prorrogação e números
casoR.arquivados = { "mov:prot:777888999": { de: "outro" } };
const r8b = await call("atualizar_caso", { caso_id: CASO, dii: "02/05/2026", especie: "B42", dcb_prorrogacao_pedida: true,
  novos_protocolos: ["123.456.789", "555666777", "777888999"], novos_nups: ["44000.000002/2026-02"], novos_nbs: ["1234567890", "216.197.676-6"],
  motivo: "comunicação de decisão de 01/10/2026" });
conf("o assistente preenche DII e prorrogação, e a espécie preenchida vira divergência", casoR.dii === "2026-05-02" && casoR.dcb_prorrogacao_pedida === true
  && casoR.especie === "B41" && r8b.includes("espécie (no CRM: B41; informado: B42)"));
conf("protocolo, NUP e NB só são acrescentados, sem repetir", JSON.stringify(casoR.protocolos) === JSON.stringify(["123456789", "555666777"])
  && JSON.stringify(casoR.crps_nups) === JSON.stringify(["44000000002202602"]) && JSON.stringify(casoR.nbs) === JSON.stringify(["2161976766"]));
conf("o protocolo acrescentado leva a marca add:prot e o levado a outro caso não volta", !!casoR.arquivados["add:prot:555666777"]
  && !casoR.arquivados["add:prot:123456789"] && !!casoR.arquivados["mov:prot:777888999"] && r8b.includes("Não acrescentado: protocolo 777888999"));
conf("a anotação traz o que entrou e a fonte", /DII: vazio → 02\/05\/2026/.test(T.andamentos.at(-1).texto) && T.andamentos.at(-1).texto.includes("protocolo acrescentado: 555666777")
  && T.andamentos.at(-1).texto.includes("comunicação de decisão de 01/10/2026"));
const nPed = pedidos.length, protAntes = [...casoR.protocolos];
const r8c = await call("atualizar_caso", { caso_id: CASO, novos_nups: ["44000.0002/26"], dat: "01/01/2026" });
const r8d = await call("atualizar_caso", { caso_id: CASO, especie: "B99" });
conf("NUP com dígitos errados e espécie fora do catálogo não gravam nada", r8c.includes("dígitos inválido") && r8d.includes("não está no catálogo")
  && !casoR.dat && !pedidos.slice(nPed).some((p) => p.startsWith("PATCH")) && JSON.stringify(casoR.protocolos) === JSON.stringify(protAntes));
const fichaR = await call("ficha_cliente", { cliente_id: CLI });
conf("a ficha pede as datas por espécie e as mostra no formato do Brasil", fichaR.includes("02/05/2026") && fichaR.includes("30/11/2026")
  && pedidos.some((p) => p.includes("select=") && p.includes("dii") && p.includes("crps_nups") && p.includes("dcb_prorrogacao_pedida")));
const r8f = await call("atualizar_caso", { caso_id: CASO, etapa: "aguardando análise", motivo: "andamento do PAT de 10/10/2026" });
conf("o assistente avança a etapa na ordem da fase e anota a anterior", casoR.etapa === "aguardando análise"
  && T.andamentos.at(-1).texto.includes("etapa: em exigência → aguardando análise") && r8f.includes("atualizado"));
const r8g = await call("atualizar_caso", { caso_id: CASO, etapa: "requerimento protocolado" });
casoR.etapa = "aguardando o INSS ligar";
const r8h = await call("atualizar_caso", { caso_id: CASO, etapa: "decidido" });
conf("o assistente não volta a etapa nem troca a etapa escrita à mão", r8g.includes("etapa (no CRM: aguardando análise")
  && r8h.includes("etapa (no CRM: aguardando o INSS ligar") && casoR.etapa === "aguardando o INSS ligar");
T.colaboradores[0].papel = undefined;
casoR.subespecie = "B41.RURAL";
const r8e = await call("atualizar_caso", { caso_id: CASO, especie: "b42", dcb: "15/12/2026" });
conf("quem é gente troca a espécie, a subespécie de outra sai e a DCB nova religa a prorrogação", casoR.especie === "B42" && casoR.subespecie === null
  && casoR.dcb_prorrogacao_pedida === false && casoR.dcb_prorrogar_em === null && r8e.includes("prorrogação pedida: sim → não (DCB nova)"));
const nAg = pedidos.length;
await call("agenda", { quem: "todos", dias: 0, desde: "05/01/2026" });
conf("a agenda aceita desde para as vencidas", pedidos.slice(nAg).some((p) => p.includes("lembrar_em=gte.2026-01-05"))
  && (await call("agenda", { desde: "ontem" })).includes("inválida"));

// F571 · análises da IA
const TXT_AN = "Análise da viabilidade: a cliente cumpre a carência rural com as notas de 2019 a 2025.";
const an1 = await call("registrar_analise", { caso_id: CASO, titulo: "Viabilidade", texto: TXT_AN, projeto: "Projeto Cliente Teste", feita_em: "05/10/2026" });
conf("registrar_analise grava no caso com autor, data e hash", an1.includes("gravada no caso") && T.analises_ia.length === 1
  && T.analises_ia[0].cliente_id === CLI && T.analises_ia[0].autor_id === EU && T.analises_ia[0].feita_em === "2026-10-05" && T.analises_ia[0].hash.length === 64);
conf("o mesmo texto não duplica", (await call("registrar_analise", { caso_id: CASO, titulo: "Outra", texto: TXT_AN })).includes("já estava") && T.analises_ia.length === 1);
conf("sem caso nem cliente, data futura e caso de outro cliente não gravam",
  (await call("registrar_analise", { titulo: "x x", texto: TXT_AN + " b" })).includes("Informe")
  && (await call("registrar_analise", { cliente_id: CLI, titulo: "x x", texto: TXT_AN + " c", feita_em: "01/01/2099" })).includes("futura")
  && (await call("registrar_analise", { caso_id: CASO, cliente_id: "c0000000-0000-0000-0000-000000000002", titulo: "x x", texto: TXT_AN + " d" })).includes("não é desse")
  && T.analises_ia.length === 1);
const an2 = await call("analises_caso", { caso_id: CASO });
conf("analises_caso devolve o texto inteiro, o projeto e quem gravou", an2.includes("carência rural") && an2.includes("Projeto Cliente Teste") && an2.includes("Paulo Tercini") && an2.includes("05/10/2026"));

// F1372 · avaliação do dia
const dia = await call("tarefas_do_dia", {});
conf("tarefas_do_dia traz o caso com a tarefa de hoje, as anotações, o portal e o WhatsApp", dia.includes(CASO) && dia.includes("cumprir exigência")
  && dia.includes("ultimas_anotacoes") && dia.includes("portais_3_dias") && dia.includes("Chegou carta do INSS") && dia.includes("tarefa_id"));
const nA = T.andamentos.length;
await call("registrar_anotacao", { caso_id: CASO, texto: "Rotina: conferido, sem providência.", ao_todo: false });
await call("registrar_anotacao", { caso_id: CASO, texto: "Nota ditada pelo colaborador." });
conf("registrar_anotacao com ao_todo=false não vai ao To Do; sem o campo continua indo", T.andamentos[nA]?.ao_todo === false && T.andamentos[nA + 1]?.ao_todo === true);
const depois = new Date(Date.now() + 2 * 864e5).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" });
const nT = T.andamentos.length;
conf("criar_tarefa recusa 'hoje' ou 'urgente' com data futura", (await call("criar_tarefa", { caso_id: CASO, o_que: "URGENTE, hoje cedo: ligar ao cliente", data: depois })).includes("Nada foi gravado")
  && T.andamentos.length === nT);

// colaborador inativo não passa
T.colaboradores[0].ativo = false;
conf("colaborador inativo recebe 403", (await rpc("tools/list", {}, "tok-bom", 4)).status === 403);

for (const [n, v] of ok) console.log(`${v ? "PASSOU" : "FALHOU"}  ${n}`);
const f = ok.filter(([, v]) => !v).length;
console.log(`${ok.length - f}/${ok.length} passaram`);
await fake.shutdown();
Deno.exit(f ? 1 : 0);
