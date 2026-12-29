// GESTÃO DO CASO, BOTÃO A BOTÃO (pedido do Paulo, 29.12.2026): cada comando do painel, no caso com dois NBs, processo do JEF, três
// protocolos e caso fundido. Quem grava tem de gravar, aparecer na tela, permanecer ao recarregar e voltar pelo Desfazer; quem
// abre janela tem de abri-la. Uso: ITENS=gestao-itens.js [PAPEL=…] [CELULAR=1] [FALHAR=1] node inventario.js
const { livre, oc, casos, cliDe, gestao, seConfirma, porFixo } = require("./inventario-itens").ajuda;
const NB1 = "6000000101", NB2 = "6000000202", PR = "00012345620264036314", PT = ["1000000011", "300000022", "90000044"];
const k = T => casos(T, 4)[0], dono = !process.env.PAPEL;
const prep = async T => {
  if (k(T).especie !== "B31") {
    Object.assign(k(T), { especie: "B31", nb: NB1, nbs: [NB2], protocolos: [...PT], der: "2025-09-10", decisao_em: "2026-08-18", processo: "0001234-56.2026.4.03.6314",
      processos: [{ numero: "0001234-56.2026.4.03.6314", nosso: true }, { numero: "5000777-11.2026.4.03.6314", nosso: true }], ronda: { datajud: {} }, dcb_prorrogacao_pedida: false });
    await T.p.reload(); await T.p.waitForFunction(() => typeof D !== "undefined" && D.cliPorId && D.cliPorId.size > 0); await T.espera(2500);
  }
  await T.caso(k(T)); await gestao(T);
};
const foto = T => [casos(T, 4).map(c => [c.id, c.fase, c.nb, c.nbs, c.protocolos, c.processo, (c.processos || []).map(p => p.numero || p), c.crps_nup, c.crps_nups, (c.trilha || {}).cartoes || {}, (c.trilha || {}).datas_cartao || [], (c.trilha || {}).datas_outras || [], c.acompanhamento, !!c.checado_em, c.der, c.dii, c.dcb,
  c.decisao_em, c.fixo && c.fixo.texto, c.especie, c.excluido, c.pre_caso, c.gratuidade, c.exigencia_prazo, c.importante]), T.tab("atribuicoes").map(a => a.caso_id + a.colaborador_id).sort()];
const grava = (nome, acoes) => livre({ nome, abrir: prep, ler: foto, acoes });
const fato = (campo, v) => async T => { await T.clicar(`.lapis[onclick*="'${campo}'"],[onclick*="editarFato"][onclick*="'${campo}'"]`); const i = T.p.locator(".fx-inp"); await i.fill(v); await i.press("Enter"); await T.espera(600); };
const numero = (f, d, v) => async T => { await T.clicar(`[onclick*="${f}("][onclick*="${d}"]`); if (v === undefined) return void await seConfirma(T); await T.por("#modal input", v); await T.p.locator("#modal .forte, #pcm-ok").first().click(); await T.espera(900); };
const leva = (f, d) => async T => { await T.clicar(`[onclick*="${f}("][onclick*="${d}"]`); await T.clicar("#modal .esp-it"); await seConfirma(T); await T.espera(1200); };
const botao = f => async T => { await T.clicar(oc(f)); await T.espera(500); };
const abre = (lista) => ({ nome: "Gestão · janelas e atalhos", abrir: prep, apos: {}, passos: Object.fromEntries(Object.entries(lista).map(([n, [sel, quer]]) => [n, async T => {
  await T.js(() => { const a = document.getElementById("aviso"); if (a) a.innerText = ""; }); await (/summary$/.test(sel) ? T.p.locator(sel).first().click() : T.clicar(sel)); await T.espera(700);
  const tx = await T.js(() => ["modal", "janela", "aviso", "aviso-extra", "aviso-copia", "menu-mover"].map(i => { const e = document.getElementById(i); return e && getComputedStyle(e).display !== "none" ? e.innerText : ""; }).join(" ") + [...document.querySelectorAll("dialog[open],details.tl-mais[open]")].map(e => e.innerText).join(" "));
  T.sim(quer.test(tx), "não abriu: " + tx.replace(/\s+/g, " ").slice(0, 120)); await T.js(() => { try { fecharCaixa(); } catch (e) {} try { fecharJanela(); } catch (e) {} try { fecharMenuMover(); } catch (e) {} document.querySelectorAll("details.tl-mais[open]").forEach(d => d.open = false); }); }])) });
module.exports = [
  grava("Gestão · datas do alto", { "DER": { faz: fato("der", "2025-11-09"), ve: "09/11/2025" }, "DII": { faz: fato("dii", "2025-09-01"), ve: "01/09/2025" }, "Decisão em": { faz: fato("decisao_em", "2026-08-20"), ve: "20/08/2026" } }),
  grava("Gestão · NB", { "corrigir o principal": { faz: fato("nb", "6000000199"), ok: T => k(T).nb === "6000000199" },
    ...(dono ? { "corrigir o segundo": { faz: numero("lcCorrigirNb", NB2, "6000000299"), ok: T => k(T).nbs[0] === "6000000299" }, "levar a outro caso": { faz: leva("lcMoverNb", NB2) }, "levar o principal": { faz: leva("lcMoverNb", NB1) }, "retirar": { faz: numero("lcTirarNb", NB2) }, "retirar o principal": { faz: numero("lcTirarNb", NB1), ok: T => k(T).nb === NB2 } } : {}),
    "acrescentar": { faz: async T => { await T.clicar(oc("lcNovoNb")); await T.por("#lc-nb-inp", "6000000303"); await T.clicar(oc("lcGuardarNb")); await T.espera(500); } } }),
  grava("Gestão · Judicial", { ...(dono ? { "corrigir": { faz: numero("corCorrigir", PR, "00012345620264036399"), ok: T => String(k(T).processo).endsWith("99") }, "levar a outro caso": { faz: leva("corMover", PR) }, "retirar": { faz: numero("corRetirar", PR) } } : {}),
    "acrescentar": { faz: async T => { await T.clicar(oc("lcNovoProc")); await T.por("#lc-proc-inp", "5000001-02.2026.4.03.6314"); await T.clicar(oc("lcGuardarProc")); await T.espera(800); } } }),
  grava("Gestão · E-SisREC", { "acrescentar": { faz: async T => { await T.clicar(oc("lcNovoNup")); await T.por("#lc-nup-inp", "44236.000001/2026-11"); await T.clicar(oc("lcGuardarNup")); await T.espera(800); } } }),
  grava("Gestão · Protocolos", { ...(dono ? { "corrigir": { faz: numero("corCorrigir", PT[1], "300000033") }, "levar a outro caso": { faz: leva("corMover", PT[1]) }, "retirar": { faz: numero("corRetirar", PT[1]) } } : {}),
    "acrescentar": { faz: async T => { await T.clicar(oc("novoProtocolo")); await T.por("#lc-prot-inp", "123456789"); await T.clicar(oc("guardarProtocolo")); await T.espera(800); } } }),
  grava("Gestão · Verificação", { "Manual": { faz: async T => { await T.clicar('[onclick*="mudarAcomp"][onclick*="manual"]'); await T.espera(400); } }, "Automática": { faz: async T => { await T.clicar('[onclick*="mudarAcomp"][onclick*="automatico"]'); await T.espera(400); } },
    "Verificado": { faz: botao("checarAcomp"), ve: "última:" } }),
  grava("Gestão · Cartões", Object.fromEntries([["INSS", "inss"], ["CRPS", "crps"], ["Judicial", "cnj"]].map(([r], i) => [r, { faz: async T => { await T.clicar(oc("alternarCartao"), i); await T.espera(400); }, ve: r + ": ligado" }]))),
  grava("Gestão · Exigência", { "Registrar": { faz: async T => { await T.clicar(oc("editarExigencia")); await T.janela({ prazo: T.dia(20), desc: "Exigência fictícia" }); await T.espera(400); }, ve: "Exigência fictícia" },
    "Cumprida": { antes: async T => { await T.clicar(oc("editarExigencia")); await T.janela({ prazo: T.dia(20), desc: "Exigência fictícia" }); await T.espera(400); }, faz: async T => { await T.clicar(oc("cumprirExigencia")); await seConfirma(T); await T.espera(600); }, ok: T => !k(T).exigencia_prazo } }),
  grava("Gestão · Atribuído a", { "trocar": { faz: async T => { await T.clicar(oc("passarCasoA") + ":not(.on)"); await T.espera(600); } } }),
  grava("Gestão · Comentário fixo", { "incluir": { faz: porFixo("Comentário fictício"), ve: "Comentário fictício" } }),
  grava("Gestão · Datas", { "No cartão": { faz: botao("lcDataCartao"), ve: "Tirar do cartão" }, "acrescentar": { faz: async T => { await T.clicar(oc("lcNovaData")); await T.por("#lc-dt-campo", "dcb"); await T.por("#lc-dt-valor", "2027-04-05"); await T.clicar(oc("lcGuardarData")); await T.espera(500); }, ve: "05/04/2027" } }),
  grava("Gestão · Ações", { ...(dono ? { "Excluir": { apos: false, faz: async T => { await T.clicar(oc("excluirCaso")); await T.confirma(); await T.espera(700); } } } : {}),
    "fundir": { faz: async T => { await T.clicar(oc("janelaFundir")); await T.clicar("#janela [name=fd]"); await T.clicar("#fd-ok"); await T.confirma(); await T.espera(1500); } },
    "não é caso": { des: false, apos: false, faz: async T => { await T.clicar(oc("naoEhCaso")); await T.confirma(); await T.espera(1500); } },
    "Encerrar": { faz: async T => { await T.clicar(oc("janelaEncerrar")); await T.clicar('[data-res="desistencia"]'); await T.por("#jan-motivo", { index: 1 }); await T.clicar("#hon-nao"); await T.espera(700); }, ok: T => k(T).fase === "encerrado" } }),
  ...(dono ? [grava("Gestão · Fundidos", { "Desfazer": { des: false, apos: false, antes: async T => { await T.clicar(oc("janelaFundir")); await T.clicar("#janela [name=fd]"); await T.clicar("#fd-ok"); await T.confirma(); await T.espera(1800); if (!await T.p.locator(oc("desfazerFusaoDe")).count()) await prep(T); },
    faz: async T => { await T.clicar(oc("desfazerFusaoDe")); await T.confirma(); await T.espera(1200); }, ok: T => casos(T, 4)[1].fase === "conselho" } }),
  grava("Gestão · Cliente e Dividir", { "Levar": { apos: false, des: false, faz: async T => { await T.clicar(oc("levarCaso")); await T.p.locator("#modal input").first().pressSequentially("Cliente Teste 7"); await T.espera(400); await T.clicar(oc("levarCasoOk")); await T.confirma(); await T.espera(900); } },
    "Dividir": { apos: false, faz: async T => { await T.clicar(oc("dividirCaso")); await T.por("#gs-titulo", "Caso Dividido"); await T.clicar(oc("dividirCasoOk")); await T.espera(900); }, des: false } })] : []),
  abre({ "Fase atual": [oc("menuLista"), /Mover para/], "espécie": [oc("escolherEspecie"), /B31/], "menu de três pontos": [".lc-menu > summary", /Suspender/],
    ...(dono ? { "Soltos": ['[onclick="corSoltos()"]', /Processos soltos/], "Excluídos": [oc("verExcluidos"), /exclu/i], "Juntar": [oc("juntarCadastro"), /junt/i], "Histórico do cadastro": [`[onclick*="verHistorico('cliente'"]`, /Histórico|altera/i] } : {}),
    "Arquivados": [`[onclick="corSoltos(true)"]`, /^\s*Arquivados/], "Histórico do caso": [`[onclick*="verHistorico('caso'"]`, /Histórico|altera/i],
    "copiar o NB": [`.lc-numeros [data-cop-msg^="NB"]`, /copiad/i], "copiar o processo": [`.lc-numeros [data-cop-msg^="Número do processo"]`, /copiad/i], "copiar o protocolo": [`.lc-gestao [data-cop-msg^="Protocolo"]`, /copiad/i] }),
  { nome: "Gestão · recolher e ficha completa", abrir: prep, apos: {}, passos: { "Ficha completa": async T => { await T.p.locator(".lc-ficha > summary").click(); await T.espera(300); T.sim(await T.p.locator(".lc-ficha[open]").count(), "não abriu"); },
    "recolher a Gestão": async T => { await T.clicar(".lc-gestao-bt"); T.sim(!await T.p.locator(".lc-gestao").isVisible().catch(() => false), "não recolheu"); await T.clicar(".lc-gestao-bt"); T.sim(await T.p.locator(".lc-gestao").isVisible(), "não abriu"); } } },
  { nome: "Gestão · atualização automática", abrir: prep, apos: {}, passos: {
    "não fecha o campo aberto": async T => { await T.clicar(`.lapis[onclick*="'der'"]`); await T.js(() => avisarDecisoesNaEtapa([{ k: D.casos[0], antes: {} }])); await T.espera(500); T.sim(await T.p.locator(".fx-inp").count(), "o campo da DER fechou"); },
    "não desloca a tela": async T => { await T.espera(1500); const y = () => document.querySelector(".lc-gestao").getBoundingClientRect().height + "|" + [...document.querySelectorAll("#tq-quadro,.tq,.caso-dir")].map(e => Math.round(e.getBoundingClientRect().height)).join(",");
      const [a, b] = await T.js(f => { const m = eval(f), a = m(); repintarFicha(); return [a, m()]; }, "(" + y + ")"); T.sim(a === b, `o redesenho mudou a altura: ${a} e ${b}`); } } },
];
