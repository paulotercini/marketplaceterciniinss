// F1414 · ESTRUTURA DA IDENTIFICAÇÃO (Paulo, 23.12.2026): botão legível, sem texto quebrado, cortado, sobreposto ou fora da tela,
// em notebook, monitor e celular, com nome, e-mail e endereço longos. Dados fictícios. Uso: node f1414.js (FOTOS=pasta)
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const { FIX, SESSAO } = require("./fixturas");
const { Banco, instalarBanco } = require("./banco-simulado");
const SUPA = "https://ficticio.supabase.co", FOTOS = process.env.FOTOS, ok = [], conf = (n, v) => { ok.push(!!v); console.log((v ? "PASSOU  " : "FALHOU  ") + n); };
const CLI = "c0000000-0000-4000-8000-000000000001", OUTRO = "c0000000-0000-4000-8000-000000000002", CASO = "a0000000-0000-4000-8000-000000000001", PRE = "a0000000-0000-4000-8000-000000000002", CRED = "90000000-0000-4000-8000-000000000001";
const montar = () => { const d = {};
  for(const t of ["tarefas", "eventos", "pagamentos", "meu_dia", "andamentos", "sugestoes", "mencoes", "leads", "checklist_modelo", "frases_prontas", "lembrar_motivos", "rotinas", "rotinas_execucoes", "aposentadorias", "lista_pref",
    "zap_conversas", "zap_mensagens", "inss_calendario", "andamento_tarefas", "lembretes", "anexos", "conversas", "coletas", "modelos_mensagem", "analises_direito", "apagados", "credencial_vis", "meudia_horario",
    "historico_edicoes", "qualidade_planos", "atribuicoes"]) d[t] = [];
  const cli = (id, nome, o) => ({ id, nome, cpf: "00000000000", telefone: "00000000011", campos: {}, criado_em: "2026-01-05T09:00:00-03:00", ...o });
  Object.assign(d, { colaboradores: FIX.colaboradores, documentos_beneficio: FIX.documentos_beneficio || [], modelos_documento: FIX.modelos_documento, config_app: FIX.config_app || [],
    clientes: [cli(CLI, "Cliente Teste Maria Aparecida dos Santos Albuquerque Cavalcanti", { dn: "01091972", sexo: "F", estado_civil: "casado", pis_nit: "000.00000.00-0", profissao: "costureira", nome_mae: "Mãe Teste", email: "cliente.teste.nome.muito.comprido@servidor-ficticio.example.com.br", logradouro: "Avenida Teste Governador Doutor Nome Comprido de Oliveira", numero: "10", bairro: "Jardim Residencial Teste das Palmeiras",
      cidade: "Monte Alto", uf: "SP", cep: "00000000", telefones: [{ numero: "00000000011", zap: true }, { numero: "00000000022", obs: "filha" }],
      campos: { registros: [{ texto: "Prefere ligação à tarde", quem: "10000000-0000-4000-8000-000000000001", em: "2026-12-01" }], notas_todo: [{ tipo: "email", texto: "anotação de teste vinda do To Do" }], representante: { nome: "Curadora Teste", cpf: "00000000000", qualidade: "curadora" }, parentes: [{ nome: "Parente Teste de Nome Bastante Comprido", relacao: "filho", telefone: "00000000033" }] } }), cli(OUTRO, "Cliente Teste Dois de Nome Comprido da Silva", { dn: "01012016", campos: { representante: { nome: "Curadora Teste", cpf: "00000000000", qualidade: "mãe" } } })],
    casos: [CASO, PRE].map((id, i) => ({ id, cliente_id: CLI, fase: i ? "escritorio" : "inss", pre_caso: !!i, especie: "B41", beneficio: "Aposentadoria por idade", titulo: "Aposentadoria por idade", criado_em: "2026-06-01T09:00:00-03:00", atualizado_em: "2026-12-01T09:00:00-03:00", campos: {} })),
    vinculos: [{ id: "70000000-0000-4000-8000-000000000001", cliente_id: CLI, ligado_a: OUTRO, relacao: "irmã" }],
    credenciais: [{ id: CRED, cliente_id: CLI, tipo: "meu_inss", valor: "Senha@Ficticia1" }] });
  return new Banco(d); };

const medir = () => { const raiz = document.querySelector('.painel[data-p="0"].ativo'), vis = e => e.offsetWidth > 0 && e.offsetHeight > 0 && getComputedStyle(e).visibility !== "hidden", R = e => e.getBoundingClientRect(), out = [];
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const cor = t => { const cv = medir.cv || (medir.cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true })); cv.clearRect(0, 0, 1, 1); cv.fillStyle = t; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
  const fundo = e => { for(; e; e = e.parentElement){ const c = cor(getComputedStyle(e).backgroundColor); if(c[3] > 200) return c; } return [255, 255, 255, 255]; };
  const nome = e => (e.id ? "#" + e.id : e.tagName.toLowerCase() + "." + [...e.classList].join(".")) + " «" + (e.textContent || e.placeholder || e.title || "").replace(/\s+/g, " ").trim().slice(0, 40) + "»";
  const linhas = e => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].filter(x => x.width > 1).map(x => Math.round((x.top + x.bottom) / 2 / 8))).size; };
  const bts = [...raiz.querySelectorAll("button,summary,select,input:not([type=hidden])")].filter(vis), larg = document.documentElement.clientWidth;
  for(const b of bts){ const r = R(b), g = getComputedStyle(b), tx = b.textContent.trim();
    if(b.tagName === "BUTTON" && tx){ const a = lum(cor(g.color)), f = lum(fundo(b)), k = (Math.max(a, f) + .05) / (Math.min(a, f) + .05); if(k < 4.5) out.push(["contraste " + k.toFixed(1), nome(b)]);
      const h = parseFloat(g.lineHeight) || parseFloat(g.fontSize) * 1.4, alto = r.height - parseFloat(g.paddingTop) - parseFloat(g.paddingBottom); if(![...b.children].some(c => getComputedStyle(c).display === "block") && linhas(b) > 1 && alto > h * 1.7) out.push(["quebra", nome(b)]); }
    if(b.scrollWidth > b.clientWidth + 2 && b.tagName === "BUTTON" && b.clientWidth) out.push(["cortado", nome(b)]);
    if(b.tagName === "INPUT" && b.placeholder){ const m = medir.cv || cor("red") && medir.cv; m.font = g.font; if(m.measureText(b.placeholder).width > b.clientWidth - parseFloat(g.paddingLeft) - parseFloat(g.paddingRight) + 1) out.push(["dica cortada", nome(b)]); }
    if(r.right > larg + 1 || r.left < -1) out.push(["fora da tela", nome(b)]);
    if(b.tagName === "BUTTON" && !b.closest(".cad-lap") && r.height < (larg < 700 ? 36 : 28)) out.push(["baixo " + Math.round(r.height), nome(b)]);
    const cx = b.closest("section,.cad-campo"); if(cx && r.right > R(cx).right + 1) out.push(["fora do cartão", nome(b)]); }
  for(let i = 0; i < bts.length; i++) for(let j = i + 1; j < bts.length; j++){ if(bts[i].closest(".anots") || bts[i].contains(bts[j]) || bts[j].contains(bts[i])) continue; const a = R(bts[i]), b = R(bts[j]);
    if(Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) out.push(["sobreposto", nome(bts[i]) + " / " + nome(bts[j])]); }
  for(const e of raiz.querySelectorAll("label,h3,.cad-v,.cad-cop,.chip")) if(vis(e)){ if(e.tagName === "LABEL" && linhas(e) > 1) out.push(["rótulo quebrado", nome(e)]); if(R(e).right > larg + 1) out.push(["texto fora", nome(e)]); }
  if(document.documentElement.scrollWidth > innerWidth) out.push(["rolagem lateral", ""]);
  return out.map(x => x.join(": ")); };

(async () => {
  const s = http.createServer((q, r) => { const a = path.join(__dirname, q.url.split("?")[0]); if(!fs.existsSync(a)){ r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(fs.readFileSync(a)); }).listen(0, "127.0.0.1");
  await new Promise(r => s.on("listening", r));
  const nav = await chromium.launch(), erros = [];
  for(const [nome, vp, cel] of [["notebook", { width: 1280, height: 2600 }, false], ["notebook 1366", { width: 1366, height: 2600 }, false], ["monitor", { width: 1920, height: 2200 }, false], ["cel", { width: 390, height: 4200 }, true]].filter(x => !process.env.VP || x[0] === process.env.VP)){
    const banco = montar(), C = (n, v) => conf(`${nome}: ${n}`, v), ctx = await nav.newContext({ viewport: vp, isMobile: cel, hasTouch: cel, deviceScaleFactor: FOTOS ? 2 : 1 });
    await ctx.addInitScript(([u, ss]) => { localStorage.setItem("crm_cfg", JSON.stringify({ url: u, key: "a".repeat(60) })); localStorage.setItem("crm_sessao", JSON.stringify(ss)); localStorage.setItem("crm_subcad", "identificacao");
      window._copias = []; Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { _copias.push(t); } } }); }, [SUPA, SESSAO]);
    await instalarBanco(ctx, { SUPA, SESSAO, banco });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com|google\.com\/s2/, r => r.abort());
    ctx.setDefaultTimeout(8000); const p = await ctx.newPage(); p.on("pageerror", e => erros.push(e.message));
    await p.goto(`http://127.0.0.1:${s.address().port}/app.html?tema=v10`); await p.waitForSelector("#app.logado", { timeout: 20000 }); await p.waitForFunction(id => typeof D !== "undefined" && D.cliPorId && D.cliPorId.get(id), CLI);
    await p.evaluate(async id => { celCad = "mais"; _atendCli.set("c:" + id, { k: "c:" + id, em: Date.now(), erro: null, fut: [{ id: "a", data: "2099-01-05", inicio: "10:00", profissional: "paulo", modalidade: "presencial" }], ant: [] }); await abrirFicha(id); abaAtiva = 0; subCad = "identificacao"; repintarFicha();
      document.querySelectorAll(".painel[data-p='0'].ativo details:not(.tl-mais)").forEach(d => { d.open = true; }); }, CLI); await p.waitForTimeout(600);
    if(FOTOS) await p.screenshot({ path: path.join(FOTOS, `${nome}.png`) });
    const r = await p.evaluate(`(${medir})()`.replace("(() =>", "(window.medir = () =>")); C(`Identificação sem defeito de estrutura (${r.length})${r.map(x => "\n      " + x).join("")}`, !r.length);
    await ctx.close();
  }
  conf("nenhum erro de JavaScript" + (erros.length ? ": " + erros[0] : ""), !erros.length);
  await nav.close(); s.close(); console.log(`${ok.filter(Boolean).length}/${ok.length}`); process.exit(ok.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
