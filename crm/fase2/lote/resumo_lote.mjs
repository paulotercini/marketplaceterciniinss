// F1102 · gera o Resumo do caso (texto corrido) de casos escolhidos, como o botão Gerar do CRM: mesmo pedido,
// mesmo SISTEMA_RESUMO da caso_claude, grava casos.resumo com autor "Claude". Uso: CASOS=id,id node --experimental-strip-types resumo_lote.mjs
// O log é público: só ids e contagens.
import { corpo, textoDa } from "../caso_claude/index.ts";
const limpa = s => String(s || "").replace(/[^\x21-\x7e]|["']/g, ""); // segredo colado com aspas tipográficas
const SB = limpa(process.env.SUPABASE_URL).replace(/\/$/, ""), K = limpa(process.env.SUPABASE_SERVICE_KEY), IA = limpa(process.env.ANTHROPIC_API_KEY);
console.log(`chaves: banco ${K.length}, IA ${IA.length} (${IA.slice(0, 7)})`);
const h = { apikey: K, Authorization: `Bearer ${K}`, "Content-Type": "application/json" };
const db = async (p, o = {}) => { const r = await fetch(`${SB}/rest/v1/${p}`, { ...o, headers: { ...h, ...(o.headers || {}) } }); if (!r.ok) throw new Error(`banco ${r.status}`); return r.status === 204 ? [] : r.json(); };
const br = d => d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : "";
const dia = a => { const m = String(a.origem_id || "").match(/:(\d{4}-\d{2}-\d{2})T/); return m ? m[1] : String(a.criado_em || "").slice(0, 10); };
const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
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
    const { mcp_servers, tools, ...b } = corpo(pedido, [], "", false, true); // sem conector: os dados já vão no pedido
    const x = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": IA, "anthropic-version": "2023-06-01", "anthropic-beta": "server-side-fallback-2026-07-01", "content-type": "application/json" }, body: JSON.stringify(b) });
    if (!x.ok) throw new Error(`IA ${x.status} ${(await x.text()).slice(0, 200)}`);
    const novo = { narrativa: true, texto: textoDa(await x.json()).trim(), em: new Date().toISOString(), autor: "Claude",
      versoes: [...(r.versoes || []), ...(r.texto ? [{ texto: r.texto, em: r.em, autor: r.autor }] : [])].slice(-10) };
    await db(`casos?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ resumo: novo }) });
    ok++; console.log(`ok ${id} · ${ands.length} andamentos · ${prazos.length} prazos · ${novo.texto.length} letras`);
  } catch (e) { console.log(`falhou ${id} · ${String(e.message || e).slice(0, 200)}`); }
}
console.log(`${ok} resumos gravados`);
if (!ok) process.exit(1);
