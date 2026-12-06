// F1102 · gera o Resumo do caso (texto corrido) de casos escolhidos, como o botão Gerar do CRM: mesmo pedido,
// mesmo SISTEMA_RESUMO da caso_claude, grava casos.resumo com autor "Claude". Uso: CASOS=id,id node resumo_lote.mjs
// O log é público: só ids e contagens.
const limpa = s => String(s || "").replace(/[^\x21-\x7e]|["']/g, ""); // segredo colado com aspas tipográficas
const SB = limpa(process.env.SUPABASE_URL).replace(/\/$/, ""), K = limpa(process.env.SUPABASE_SERVICE_KEY), ANON = limpa(process.env.SUPABASE_ANON_KEY);
const h = { apikey: K, Authorization: `Bearer ${K}`, "Content-Type": "application/json" };
const db = async (p, o = {}) => { const r = await fetch(`${SB}/rest/v1/${p}`, { ...o, headers: { ...h, ...(o.headers || {}) } }); if (!r.ok) throw new Error(`banco ${r.status}`); return r.status === 204 ? [] : r.json(); };
const br = d => d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : "";
const dia = a => { const m = String(a.origem_id || "").match(/:(\d{4}-\d{2}-\d{2})T/); return m ? m[1] : String(a.criado_em || "").slice(0, 10); };
const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
// a chave da IA fica na caso_claude: o lote entra como o colaborador Claude do CRM (link mágico, como o robo_coletas)
const aj = async (p, o = {}) => { const r = await fetch(`${SB}${p}`, { ...o, headers: { ...h, ...(o.headers || {}) } }); if (!r.ok) throw new Error(`auth ${r.status}`); return r.json(); };
const [cl] = await db("colaboradores?papel=eq.assistente_ia&ativo=eq.true&auth_id=not.is.null&select=auth_id&limit=1");
const { email } = await aj(`/auth/v1/admin/users/${cl.auth_id}`);
const link = await aj("/auth/v1/admin/generate_link", { method: "POST", body: JSON.stringify({ type: "magiclink", email }) });
const { access_token } = await aj("/auth/v1/verify", { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${ANON}` },
  body: JSON.stringify({ type: "magiclink", token_hash: link.hashed_token || link.properties?.hashed_token }) });
let ok = 0;
for (const id of (process.env.CASOS || "").split(",").map(s => s.trim()).filter(Boolean)) {
  try {
    const [k] = await db(`casos?id=eq.${id}&select=*`);
    const r = k.resumo || {};
    const anterior = r.narrativa ? r.texto : r.texto ? JSON.stringify({ texto: r.texto, beneficio: r.beneficio, der: r.der, periodos: r.periodos, objetos: r.objetos }) : "";
    const { resumo, ...dados } = k;
    const ficha = JSON.stringify(dados, (c, v) => v === null || v === "" || (Array.isArray(v) && !v.length) || /senha|token|segredo/i.test(c) ? undefined : v).slice(0, 8000);
    const ands = (await db(`andamentos?caso_id=eq.${id}&excluir=not.is.true&select=texto,origem,origem_id,criado_em`)).sort((a, b) => dia(a).localeCompare(dia(b)))
      .map(a => `${br(dia(a))} · ${a.origem === "app" || !a.origem ? "escritório" : a.origem} · ${String(a.texto || "").replace(/\s+/g, " ").slice(0, 1500)}`);
    while (ands.join("\n").length > 60000) ands.shift();
    const tq = await db(`andamento_tarefas?caso_id=eq.${id}&concluida_em=is.null&select=lembrar_em,natureza,titulo&order=lembrar_em`);
    const prazos = tq.map(t => `${br(t.lembrar_em)} · ${t.natureza === "fatal" ? "prazo fatal" : "tarefa"} · ${t.titulo || ""}`);
    const pedido = `Caso ${k.id} (cliente_id ${k.cliente_id}). Hoje é ${br(hoje)}.\nResumo anterior: ${anterior || "nenhum"}\nDados do caso no CRM: ${ficha}\nAndamentos do caso (data · origem · texto):\n${ands.join("\n") || "nenhum"}\nPrazos e tarefas em aberto:\n${prazos.join("\n") || "nenhum"}`;
    const x = await fetch(`${SB}/functions/v1/caso_claude`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ caso_id: k.id, pedido, resumo: true }) });
    const y = await x.json().catch(() => ({}));
    if (!x.ok || !y.texto) throw new Error(`IA ${x.status} ${String(y.erro || "").slice(0, 200)}`);
    const novo = { narrativa: true, texto: String(y.texto).trim(), em: new Date().toISOString(), autor: "Claude",
      versoes: [...(r.versoes || []), ...(r.texto ? [{ texto: r.texto, em: r.em, autor: r.autor }] : [])].slice(-10) };
    await db(`casos?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ resumo: novo }) });
    ok++; console.log(`ok ${id} · ${ands.length} andamentos · ${prazos.length} prazos · ${novo.texto.length} letras`);
  } catch (e) { console.log(`falhou ${id} · ${String(e.message || e).slice(0, 200)}`); }
}
console.log(`${ok} resumos gravados`);
if (!ok) process.exit(1);
