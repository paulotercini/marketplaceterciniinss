// Os registros do inventário (inventario.js). abrir() leva à tela; cada passo age pela tela e confere o banco;
// apos[passo] confere a tela depois de recarregar.
const oc = f => `[onclick*="${/[(']/.test(f) ? f : f + "("}"]`;
const lapis = f => `[onclick*="${f}"] .cad-lap,[onclick*="${f}"] .cad-preencher,[onclick*="${f}"] label`;   // o clique no valor copia; o lápis edita
const cliDe = (T, n = 3) => T.tab("clientes").find(c => c.nome === `Cliente Teste ${n}`).id;
const casoDe = (T, fase, n) => T.tab("casos").find(k => k.fase === fase && (!n || k.cliente_id === cliDe(T, n)) && /Cliente Teste/.test((T.tab("clientes").find(c => c.id === k.cliente_id) || {}).nome));
// tabela com linha própria: editar pela janela, excluir e desfazer, com a tela recarregada
function padrao({ nome, abrir, tab, criar, criado, campo, editar, campos, novo, excluir, some, confirma, gravar }) {
  const col = campo, passos = {}, apos = {}, acha = (T, v) => T.tab(tab).find(l => String(l[col]).includes(v));
  if (criar) { passos.criar = async T => { await criar(T); T.sim(acha(T, criado)); await T.espera(200); }; apos.criar = T => T.ve(criado); }
  passos.editar = async T => { await T.clicar(oc(editar)); await (gravar || T.janela)(campos, T); T.sim(acha(T, novo)); await T.ve(novo); };
  apos.editar = T => T.ve(novo);
  passos["desfazer a edição"] = async T => { const antes = T.tab(tab).map(l => l[col]).join("|"); await T.clicar(oc(editar)); await (gravar || T.janela)({ ...campos, [Object.keys(campos)[0]]: Object.values(campos)[0] + " B" }, T); T.sim(T.tab(tab).map(l => l[col]).join("|") !== antes); await T.desfazer(); T.sim(T.tab(tab).map(l => l[col]).join("|") === antes, "o Desfazer não repôs o valor"); };
  const n = T => T.tab(tab).filter(some || (() => true)).length;
  passos.excluir = async T => { const q = n(T); await T.clicar(oc(excluir)); if (confirma) await T.confirma(); T.sim(n(T) === q - 1); };
  passos["desfazer a exclusão"] = async T => { const q = n(T); await T.clicar(oc(excluir)); if (confirma) await T.confirma(); T.sim(n(T) === q - 1); await T.desfazer(); T.sim(n(T) === q, "o Desfazer não devolveu o registro"); };
  return { nome, abrir, passos, apos, repor: "excluir" };
}
// registro sem linha própria (campo, lista dentro da ficha ou do caso): ler() fotografa o que o banco guarda; cada ação tem de
// mudar a foto, aparecer na tela (ve) ou sumir dela (nao), permanecer ao recarregar e, com des, voltar à foto anterior
const difere = (a, b) => { let i = 0; while (a[i] === b[i] && i < a.length) i++; i = Math.max(0, i - 50); return `${a.slice(i, i + 110)} ≠ ${b.slice(i, i + 110)}`; };
function livre({ nome, abrir, ler, acoes }) {
  const passos = {}, apos = {}, foto = T => JSON.stringify(ler(T) ?? null);
  const confere = async (T, a) => { for (const t of [].concat(a.ve || [])) await T.ve(t); for (const t of [].concat(a.nao || [])) await T.ve(t, false); };
  for (const [n, a] of Object.entries(acoes)) {
    passos[n] = async T => { if (a.antes) await a.antes(T); const era = foto(T); T.falha(); await a.faz(T); T.sim(foto(T) !== era); if (a.ok) T.sim(a.ok(T), "o banco guardou outra coisa: " + foto(T).slice(0, 120)); await confere(T, a); };
    if (a.apos !== false) apos[n] = T => confere(T, a);   // apos:false: o registro saiu de onde abrir() o procura
    if (a.des !== false) passos["desfazer " + n] = async T => { if (a.antes) await a.antes(T); const era = foto(T); await a.faz(T); T.sim(foto(T) !== era); await T.desfazer(); for (let i = 0; i < 20 && foto(T) !== era; i++) await T.espera(200); T.sim(foto(T) === era, `o Desfazer não repôs: ${difere(foto(T), era)}`); };
  }
  return { nome, abrir, passos, apos, repor: "sempre", falhaNoMeio: true };
}
const cli = (T, n = 3) => T.tab("clientes").find(c => c.id === cliDe(T, n)), casos = (T, n = 3) => T.tab("casos").filter(k => k.cliente_id === cliDe(T, n)), k0 = (T, n = 3) => casos(T, n)[0];
const naFicha = T => T.ficha(cli0(T).id), noCaso = n => T => T.caso(k0(T, n));
const cli0 = T => T.tab("clientes").find(c => c.id === T.id0 ) || (T.id0 = cliDe(T), cli0(T));   // o nome muda no teste
const porRep = async T => { await T.clicar(oc("editarRepresentante")); await T.por("#rep-nome", "Representante Fictício"); await T.por("#rep-qual", "mãe"); await T.clicar(oc("guardarRepresentante")); await T.espera(300); };
const porPar = async T => { await T.por("#cad-par-nome", "Parente Fictício"); await T.por("#cad-par-rel", "irmã"); await T.clicar(oc("novoParente")); };
const porObs = async T => { await T.por("#ra-texto", "Observação fictícia"); await T.clicar(oc("novoRegistroAvulso")); };
const porPasta = async T => { await T.clicar(oc("editarPasta")); await T.por("#pd-url", "https://drive.google.com/drive/folders/ficticia"); await T.clicar(oc("salvarPasta")); };
// abre a Gestão do caso, onde moram os números, as datas e as ações
const pelo3p = async (T, sel) => { await T.clicar(`details.tl-mais:has(${sel}) > summary`); await T.clicar(sel); };   // o ⋯ da linha e a opção
const gestao = async T => { T.idCaso = await T.js(() => casoSel); if (!await T.p.locator(oc("lcNovoNb")).count()) await T.clicar(oc("lcAbrir")); };
const porData = async T => { await T.clicar(oc("lcNovaData")); await T.por("#lc-dt-campo", "__outra"); await T.por("#lc-dt-nome", "Data fictícia"); await T.por("#lc-dt-valor", "2026-04-05"); await T.clicar(oc("lcGuardarData")); await T.espera(300); };
const porFixo = tx => async T => { await T.clicar(oc("lcEditarFixo")); await T.por("#lc-fx-texto", tx); await T.clicar(oc("lcGuardarFixo")); await T.espera(300); };
const porExig = async T => { await T.clicar("#and-texto"); await T.clicar(".esc-mais-bt"); await T.clicar("#sug-abrir"); await T.clicar('[data-acao="exigencia"]'); await T.por("#ex-prazo", T.dia(20)); await T.por("#ex-desc", "Exigência fictícia"); await T.clicar(oc("novaExigencia")); await T.espera(500); };
// sem gravação anterior vale o padrão do código: a fotografia parte dele
const casoN = (T, n) => k0(T, n).id || k0(T, n);
const cfgDe = (T, c) => (T.tab("config_app").find(x => x.chave === c) || {}).valor || null;
const abreCfg = (c, padrao) => async T => { await T.tela("config"); if (!cfgDe(T, c)) { const valor = await T.js(padrao); T.tab("config_app").push({ chave: c, valor }); await T.js(([c, v]) => { D.config.set(c, v); }, [c, valor]); } };
const verLemb = async T => { await T.ficha(cliDe(T, 5)); await T.js(i => verAposFuturas(i), cliDe(T, 5)); await T.espera(500); };
const abrePlano = async T => { await T.clicar(oc("verQualidade")); await T.espera(300); };
const abreSug = async T => { if (await T.p.locator("#nf-texto").isVisible()) return; await T.clicar("#and-texto"); if (!await T.p.locator("#sug-abrir").isVisible()) await T.clicar(".esc-mais-bt"); await T.clicar("#sug-abrir"); };
const abreFrases = async T => { await noCaso(3)(T); await abreSug(T); await T.clicar(oc("lbEditar")); await T.espera(300); };
const abreTarefa = async T => { await T.clicar('.cartao[data-tarefa]'); await T.p.waitForSelector("#pcli [data-pc]"); };
const mudaUltimo = async (T, sel, v) => { const l = T.p.locator(sel).last(); await l.scrollIntoViewIfNeeded(); await l.fill(v); await l.dispatchEvent("change"); await l.blur().catch(() => {}); await T.espera(500); };
const seConfirma = async T => { if (await T.p.locator("dialog.confirmar[open]").count()) await T.confirma(); };
// o período é o último dia com vagas da faixa, sempre dia de atendimento
const periodo = (bt, hs) => async T => { const d = await T.js(() => vagaDia); for (const c of ["#vg-de", "#vg-ate"]) await T.por(c, d); if (hs) await T.por("#vg-hs", hs); await T.clicar(bt); await seConfirma(T); await T.espera(900); };
const abreAgenda = async T => { await T.tela("agendaq"); await T.p.waitForSelector("[data-aqvaga]"); };
const abreVagas = async T => { await abreAgenda(T); await T.js(() => { window.vagaDia = window.vagaDia || [...document.querySelectorAll("[data-aqdia]")].filter(b => /vagas?$/.test(b.innerText.trim())&&!/Sem/.test(b.innerText)).pop().dataset.aqdia; abrirVagasAgenda(); }); await T.espera(400); };
const agTudo = T => [T.agenda.eventos.map(e => `${+new Date((e.start || {}).dateTime || (e.start || {}).date)} ${e.summary}`).sort(), Object.values(JSON.parse(T.agenda.props.AJUSTES)).map(a => a.folgas || [])];
const marcaAtend = async T => { await T.p.locator("#modal").getByText("Cliente Teste 3").first().click(); await T.espera(300); if (await T.p.locator("#aq-corrigir").isVisible()) await T.clicar("#aq-corrigir"); await T.por("#aq-tel", "16900000001");
  for (const q of ["#aq-seg2", "#aq-seguir", '[data-aqacomp="nao"]', "#aq-seg4", "#aq-seg5", "#aq-o1", "#aq-o2", "#aq-gravar"]) if (await T.p.locator(q).isVisible()) { await T.p.click(q); await T.espera(400); }
  if (process.env.VER) console.log(await T.js(() => document.getElementById("modal").innerText.slice(0, 700))); };
const abreZap = (n, mais) => async T => { await T.tela("whatsapp"); await T.p.locator("[data-zc]").first().click(); await T.espera(400); const as = T.p.locator("button", { hasText: /^Assumir/ }).filter({ visible: true }); if (await as.count()) { await as.first().click(); await T.espera(500); } await T.p.waitForSelector("#zap-txt"); await T.espera(400); if (mais) await mais(T); };
const comRetorno = async T => { await T.por("#zr-nota", "Retorno fictício"); await T.clicar("#zr-ok"); await T.espera(600); await T.js(() => novoRetorno()); await T.espera(300); };
const comAtend = async T => { await T.clicar("[data-aqvaga]"); await T.por("#aq-busca", "Cliente Teste 3"); await T.espera(500); await marcaAtend(T); await T.js(() => fecharCaixa()); await T.espera(400); };
const acaoAtend = async (T, a) => { await T.p.locator("[data-aqev]", { hasText: /Cliente Teste|Pessoa Corrigida/ }).first().click(); await T.espera(400); await T.clicar(`[data-aqop="${a}"]`); };
const noMenu = async T => { if (process.env.CELULAR) { await T.js(() => document.getElementById("app").classList.add("menu-aberto")); await T.espera(300); } };   // no celular o menu lateral abre em Listas
module.exports = [
  padrao({ nome: "Rotina do escritório", abrir: T => T.tela("rotinas"), tab: "rotinas", campo: "titulo", criado: "Regar as plantas", novo: "Conferir o correio cedo",
    criar: async T => { await T.por("#rt-titulo", "Regar as plantas"); await T.clicar(oc("novaRotina")); }, editar: "editarRotina", campos: { titulo: "Conferir o correio cedo" }, excluir: "apagarRotina", some: r => r.ativo !== false }),
  padrao({ nome: "Modelo de documento", abrir: T => T.tela("docmodelos"), tab: "modelos_documento", campo: "titulo", criado: "Modelo novo", novo: "Modelo revisto",
    criar: async T => { await T.por("#nd-titulo", "Modelo novo"); await T.clicar(oc("novoModeloDoc")); }, editar: "editarModeloDoc", campos: { t: "Modelo revisto" },
    gravar: async (c, T) => { await T.por('[id^="tit-doc-"]', c.t); await T.clicar(oc("salvarModeloDoc")); }, excluir: "excluirModeloDoc" }),
  padrao({ nome: "Prospecto de Vendas", abrir: T => T.tela("vendas"), tab: "leads", campo: "nome", criado: "Prospecto Novo", novo: "Prospecto Corrigido",
    criar: async T => { await T.por("#nl-nome", "Prospecto Novo"); await T.clicar(oc("novoLead")); }, editar: "editarLead", campos: { nome: "Prospecto Corrigido" }, excluir: "excluirLead" }),
  padrao({ nome: "Lista de espera", abrir: T => T.tela("agendaq"), tab: "agenda_espera", campo: "nome", criado: "Pessoa da Espera", novo: "Pessoa Corrigida",
    criar: async T => { await T.clicar(oc("incluirEspera")); await T.por("#esp-nome", "Pessoa da Espera"); await T.por("#esp-tel", "16999990001"); await T.clicar("#esp-salvar"); },
    editar: "editarNaLista('agenda_espera'", campos: { nome: "Pessoa Corrigida" }, excluir: "retirarEspera", some: e => e.estado !== "retirado" }),
  padrao({ nome: "Atendimento 2027", abrir: T => T.tela("agendaq"), tab: "agenda_2027", campo: "nome", criado: "Pessoa de 2027", novo: "Pessoa Corrigida 27",
    criar: async T => { await T.clicar(oc("incluir2027")); await T.por("#a27-nome", "Pessoa de 2027"); await T.por("#a27-tel", "16999990002"); await T.clicar("#a27-salvar"); },
    editar: "editarNaLista('agenda_2027'", campos: { nome: "Pessoa Corrigida 27" }, excluir: "'retirado'", some: e => e.estado !== "retirado" }),
  // ── cadastro do cliente
  livre({ nome: "Telefone do cliente", abrir: naFicha, ler: T => cli(T).telefones, acoes: {
    criar: { faz: async T => { await T.por("#cad-tel-novo", "16999990011"); await T.clicar(oc("novoTelefone")); }, ve: "99999-0011" },
    editar: { faz: async T => { await T.clicar(oc("editarTelefone")); await T.por("#et-num", "16999990022"); await T.clicar("#et-ok"); }, ve: "99999-0022" },
    excluir: { antes: async T => { await T.por("#cad-tel-novo", "16999990011"); await T.clicar(oc("novoTelefone")); await T.espera(400); }, faz: async T => { await T.clicar(oc("removerTelefone"), 1); await T.espera(300); }, nao: "99999-0011" } } }),
  ...[["nome", "Cliente Teste Trocado"], ["dn", "1961-02-03", "03.02.1961"], ["cpf", "52998224725", "529.982.247-25"]].map(([c, v, ve]) => livre({ nome: `Campo ${c} do cliente`, abrir: naFicha, ler: T => cli0(T)[c], acoes: {
    editar: { faz: async T => { await T.clicar(lapis(`editarCampo('${c}'`)); await T.por("#ed-campo", v); await T.clicar(oc("salvarCampo")); await T.espera(300); }, ve: ve || v } } })),
  ...[["profissao", "Costureira"], ["nome_mae", "Mãe Fictícia"], ["pis_nit", "12056789012"]].map(([c, v]) => livre({ nome: `Campo ${c} do cliente`, abrir: naFicha, ler: T => [cli(T).campos, cli(T)[c]], acoes: {
    editar: { faz: async T => { await T.clicar(lapis(`editarCad('${c}'`)); await T.por("#cad-ed", v); await T.clicar(oc("guardarCad")); await T.espera(300); }, ok: T => JSON.stringify(cli(T)).includes(v) } } })),
  livre({ nome: "Endereço do cliente", abrir: naFicha, ler: T => [cli(T).campos, cli(T).endereco], acoes: {
    editar: { faz: async T => { await T.clicar(lapis("editarEndereco(")); await T.por("#end-logradouro", "Rua Fictícia"); await T.por("#end-numero", "10"); await T.por("#end-cidade", "Monte Alto"); await T.por("#end-uf", "SP"); await T.clicar(oc("guardarEndereco")); await T.espera(300); }, ve: "Rua Fictícia" } } }),
  livre({ nome: "Representante legal", abrir: naFicha, ler: T => cli(T).campos.representante, acoes: {
    criar: { faz: porRep, ve: "Representante Fictício" },
    excluir: { antes: async T => { await porRep(T); await T.espera(300); }, faz: async T => { await T.clicar(lapis("editarRepresentante(")); await T.clicar(`[onclick*="guardarRepresentante"][onclick*="true"]`); await T.espera(300); }, nao: "Representante Fictício" } } }),
  livre({ nome: "Parente ou amigo", abrir: naFicha, ler: T => cli(T).campos.parentes, acoes: {
    criar: { des: false, faz: porPar, ve: "Parente Fictício" },
    editar: { antes: porPar, faz: async T => { await T.clicar(oc("editarParente")); await T.janela({ nome: "Parente Corrigido" }); }, ve: "Parente Corrigido" },
    excluir: { antes: porPar, faz: T => T.clicar(oc("tirarParente")), nao: "Parente Fictício" } } }),
  livre({ nome: "Vínculo com outro cliente", abrir: naFicha, ler: T => T.tab("vinculos"), acoes: {
    editar: { faz: async T => { await T.clicar(oc("editarVinculo")); await T.janela({ relacao: "sobrinho" }); }, ve: "sobrinho" },
    excluir: { faz: T => T.clicar(oc("removerVinculo")), nao: "filho" } } }),
  livre({ nome: "Observação do cliente", abrir: naFicha, ler: T => cli(T).campos.registros, acoes: {
    criar: { des: false, faz: porObs, ve: "Observação fictícia" },
    editar: { antes: porObs, faz: async T => { await T.clicar(oc("editarRegistroAvulso")); await T.janela({ texto: "Observação corrigida" }); }, ve: "Observação corrigida" },
    excluir: { antes: porObs, faz: async T => { await T.clicar(oc("apagarRegistroAvulso")); if (await T.p.locator("dialog.confirmar").count()) await T.confirma(); }, nao: "Observação fictícia" } } }),
  livre({ nome: "Senha do Meu INSS", abrir: naFicha, ler: T => T.tab("credenciais").map(c => [c.cliente_id, c.valor]).sort(), acoes: {
    editar: { faz: async T => { await T.clicar(oc("trocarSenha")); await T.janela({ senha: "NovaFicticia9" }); }, ok: T => T.tab("credenciais").some(c => c.valor === "NovaFicticia9") },
    excluir: { faz: async T => { await T.clicar(oc("trocarSenha")); await T.janela({ excluir: true }); }, ok: T => !T.tab("credenciais").some(c => c.valor === "SenhaFicticia1") } } }),
  livre({ nome: "Pasta do Drive", abrir: naFicha, ler: T => cli(T).campos.pasta_drive, acoes: {
    editar: { faz: porPasta, ok: T => /ficticia/.test(cli(T).campos.pasta_drive) },
    excluir: { antes: async T => { await porPasta(T); await T.espera(300); }, faz: async T => { await T.clicar(oc("editarPasta")); await T.por("#pd-url", ""); await T.clicar(oc("salvarPasta")); }, ok: T => !cli(T).campos.pasta_drive } } }),
  // ── caso
  livre({ nome: "Caso", abrir: async T => { await noCaso(3)(T); await gestao(T); }, ler: T => T.tab("casos").filter(k => !(k.titulo === "Caso Dividido" && JSON.stringify(k).includes("exclui"))).map(k => [k.id, k.excluido || null, k.cliente_id, k.fase, k.resultado || null, JSON.stringify(k.trilha || {}), JSON.stringify(k.ronda || {}).replace(/"etapa_auto[^,}]*/g, "")]), acoes: {
    excluir: { apos: false, faz: async T => { await T.clicar(oc("excluirCaso")); await T.confirma(); await T.espera(500); }, ok: T => JSON.stringify(T.tab("casos").find(k => k.id === T.idCaso)).includes("exclui") },
    suspender: { faz: async T => { await T.clicar(oc("suspenderCaso")); await T.por("#su-tema", "1234"); await T.clicar(oc("gravarSuspensao")); }, ve: "Suspens" },
    dividir: { faz: async T => { await T.clicar(oc("dividirCaso")); await T.por("#gs-titulo", "Caso Dividido"); await T.clicar(oc("dividirCasoOk")); await T.espera(900); }, ok: T => T.tab("casos").some(k => k.titulo === "Caso Dividido") },
    "levar a outro cliente": { faz: async T => { await T.clicar(oc("levarCaso")); await T.p.locator("#modal input").first().pressSequentially("Cliente Teste 7"); await T.espera(400); await T.clicar(oc("levarCasoOk")); await T.confirma(); await T.espera(900); }, ok: T => T.tab("casos").find(k => k.id === T.idCaso).cliente_id === cliDe(T, 7) },
    encerrar: { faz: async T => { await T.clicar(oc("janelaEncerrar")); await T.clicar('[data-res="desistencia"]'); await T.por("#jan-motivo", { index: 1 }); await T.clicar("#hon-nao"); await T.espera(700); }, ok: T => T.tab("casos").find(k => k.id === T.idCaso).fase === "encerrado" },
    "trocar a etapa": { faz: async T => { await T.clicar(oc("menuLista")); await T.p.locator("#menu-mover .mm-it:not(.atual):not([aria-disabled])").nth(1).click(); await T.espera(700); } } } }),
  livre({ nome: "Caso novo", abrir: T => T.ficha(cliDe(T), 7), ler: T => T.tab("casos").length, acoes: {
    criar: { des: false, faz: async T => { await T.por("#nk-ben", "Revisão fictícia"); await T.clicar(oc("novoCaso")); await T.espera(700); }, ve: "Revisão fictícia", apos: false } } }),
  livre({ nome: "Caso encerrado", abrir: async T => { await T.caso(casos(T, 8)[1]); await gestao(T); }, ler: T => T.tab("casos").map(k => k.fase), acoes: {
    reabrir: { des: false, faz: async T => { await T.clicar(oc("reabrirCaso")); await T.confirma(); await T.espera(500); } } } }),
  livre({ nome: "Fusão de casos", abrir: async T => { await noCaso(3)(T); await gestao(T); }, ler: T => [T.tab("andamentos").filter(a => !/^[⇄↺]/.test(a.texto)).map(a => [a.id, a.caso_id]), casos(T).map(k => k.fase)], acoes: {
    fundir: { faz: async T => { await T.clicar(oc("janelaFundir")); await T.clicar("#janela [name=fd]"); await T.clicar("#fd-ok"); await T.confirma(); await T.espera(1500); } } } }),
  livre({ nome: "Advogado responsável", abrir: async T => { await naFicha(T); if (process.env.CELULAR) await T.js(() => celCadIr("principal")); }, ler: T => T.tab("clientes").map(c => [c.responsavel_id, c.advogado_id, c.campos]), acoes: {
    editar: { faz: async T => { await T.clicar(oc("escolherAdvogado")); await T.clicar(oc("gravarAdvogado") + ":not(.on)"); await T.espera(400); } } } }),
  livre({ nome: "Atribuição do caso", abrir: async T => { await noCaso(3)(T); await gestao(T); }, ler: T => T.tab("atribuicoes").filter(a => a.caso_id === k0(T).id).map(a => a.colaborador_id), acoes: {
    editar: { faz: async T => { await T.clicar(oc("passarCasoA") + ':not(.on)'); await T.espera(400); } } } }),
  livre({ nome: "Outra data do caso", abrir: async T => { await noCaso(3)(T); await gestao(T); }, ler: T => (k0(T).trilha || {}).datas_outras, acoes: {
    criar: { faz: porData, ve: "Data fictícia" },
    editar: { antes: porData, faz: async T => { await T.clicar('[data-outra],[onclick*="lcEditarDataOutra"],[onclick*="DataOutra("]:not([onclick*="Apagar"])'); await T.espera(200); await T.janela({ data: "2026-05-06" }); } },
    excluir: { antes: porData, faz: T => T.clicar(oc("lcApagarDataOutra")), nao: "Data fictícia" } } }),
  livre({ nome: "Comentário fixo do caso", abrir: noCaso(3), ler: T => k0(T).fixo && k0(T).fixo.texto, acoes: {
    criar: { faz: porFixo("Comentário fictício"), ve: "Comentário fictício" },
    editar: { antes: porFixo("Comentário fictício"), faz: porFixo("Comentário corrigido"), ve: "Comentário corrigido" },
    excluir: { antes: porFixo("Comentário fictício"), faz: porFixo(""), nao: "Comentário fictício" } } }),
  livre({ nome: "NB do caso", abrir: async T => { await noCaso(3)(T); await gestao(T); }, ler: T => [k0(T).nb, k0(T).nbs], acoes: {
    criar: { faz: async T => { await T.clicar(oc("lcNovoNb")); await T.por("#lc-nb-inp", "6000000303"); await T.clicar(oc("lcGuardarNb")); }, ok: T => /6000000303/.test(JSON.stringify([k0(T).nb, k0(T).nbs])) } } }),
  livre({ nome: "Exigência", abrir: async T => { await T.caso(casos(T)[1]); }, ler: T => [casos(T)[1].exigencia_prazo, casos(T)[1].exigencia_descricao], acoes: {
    criar: { des: false, faz: porExig, ve: "Exigência fictícia" },
    editar: { antes: porExig, faz: async T => { await T.clicar(oc("editarExigencia")); await T.janela({ desc: "Exigência corrigida" }); }, ok: T => casos(T)[1].exigencia_descricao === "Exigência corrigida", ve: "Exigência até" },
    excluir: { antes: porExig, faz: async T => { await T.clicar(oc("editarExigencia")); await T.janela({ excluir: true }); }, ok: T => !casos(T)[1].exigencia_prazo } } }),
  // ── anotação, documento, perícia e honorário
  livre({ nome: "Anotação do caso", abrir: noCaso(3), ler: T => T.tab("andamentos").filter(a => !a.excluir).map(a => a.caso_id + a.texto).sort(), acoes: {
    criar: { des: false, faz: async T => { await T.por("#and-texto", "Anotação nova fictícia"); await T.clicar(oc("novoAndamento")); await T.espera(700); }, ve: "Anotação nova fictícia" },
    editar: { faz: async T => { await pelo3p(T, '[data-a="editar"]'); await T.por("#ed-and", "Anotação corrigida"); await T.clicar("#ed-and-ok"); await T.espera(300); }, ve: "Anotação corrigida" },
    excluir: { faz: async T => { await pelo3p(T, '[data-a="apagar"]'); await T.confirma(); }, nao: "Anotação de teste 00" },
    "mover para outro caso": { faz: async T => { await T.clicar(oc("moverAndamento")); await T.clicar(oc("levarAndamento")); await T.espera(600); } } } }),
  livre({ nome: "Documento do cliente", abrir: noCaso(3), ler: T => T.tab("anexos").map(a => [a.id, a.nome, a.caso_id]).sort(), acoes: {
    renomear: { faz: async T => { await T.clicar(oc("renomearArq")); await T.por("#gs-nome", "Laudo Renomeado.pdf"); await T.clicar(oc("renomearArqOk")); }, ok: T => T.tab("anexos").some(a => a.nome === "Laudo Renomeado.pdf") },
    mover: { faz: async T => { await T.clicar(oc("moverArq")); await T.clicar(oc("moverArqOk")); } },
    excluir: { faz: async T => { await T.clicar(oc("apagarAnexo")); await T.confirma(); }, nao: "Laudo 00.pdf" } } }),
  livre({ nome: "Perícia", abrir: async T => { await T.ficha(cliDe(T), 3); }, ler: T => T.tab("eventos").map(e => [e.tipo, e.status, String(e.data_hora).length && Math.floor(+new Date(e.data_hora) / 6e4), e.local]), acoes: {
    criar: { des: false, faz: async T => { await T.por("#ne-data", T.dia(20)); await T.por("#ne-local", "Local fictício"); await T.clicar(oc("novoEvento")); await T.espera(400); }, ve: "Local fictício" },
    editar: { faz: async T => { await T.clicar(oc("editarEvento")); await T.por("#ed-local", "Rua Corrigida, 1"); await T.clicar(oc("salvarEdicaoEvento")); await T.espera(300); }, ve: "Rua Corrigida, 1" },
    excluir: { faz: async T => { await T.clicar(oc("cancelarEvento")); await T.confirma(); }, ok: T => T.tab("eventos").some(e => e.status === "cancelada") } } }),
  livre({ nome: "Honorário", abrir: async T => { await T.ficha(cliDe(T), 4); await T.js(() => document.querySelectorAll("details.em-ordem").forEach(d => d.open = true)); }, ler: T => T.tab("pagamentos").map(e => [e.valor, e.status, e.vencimento]), acoes: {
    criar: { des: false, faz: async T => { await T.por("#np-valor", "777"); await T.por("#np-data", T.dia(20)); await T.por("#np-desc", "Honorário fictício"); await T.p.check('input[name="np-sit"]:not([value="recebido"])'); await T.clicar(oc("novoPgto")); await T.espera(400); }, ve: "777" },
    editar: { faz: async T => { await T.clicar(oc("editarPgto")); await T.por("#ed-valor", "654"); await T.clicar(oc("salvarEdicaoPgto")); }, ve: "654" },
    excluir: { faz: async T => { await T.clicar(oc("cancelarPgto")); await T.por("#cc-motivo", "Lançado em duplicidade"); await T.clicar(oc("confirmarCancelPgto")); }, ve: "Lançado em duplicidade" } } }),
  livre({ nome: "Cliente", abrir: async T => { await noCaso(3)(T); await gestao(T); }, ler: T => T.tab("clientes").map(c => [c.id, c.excluido || null, c.campos]), acoes: {
    excluir: { apos: false, faz: async T => { await T.clicar(oc("excluirCliente")); await T.confirma(); await T.espera(500); } } } }),
  // ── lembretes, aposentadoria provável, plano de contribuição
  livre({ nome: "Lembrete", abrir: verLemb, ler: T => T.tab("lembretes").filter(l => l.ativo !== false).map(l => [l.titulo, l.intervalo_meses, l.proximo_em]), acoes: {
    criar: { des: false, faz: async T => { await T.por("#lb-titulo", "Lembrete fictício"); await T.por("#lb-prox", T.dia(15)); await T.clicar(oc("criarLembrete")); await T.espera(300); }, ok: T => T.tab("lembretes").some(l => l.titulo === "Lembrete fictício"), apos: false },
    editar: { faz: async T => { await T.clicar(oc("editarLembrete")); await T.janela({ titulo: "Lembrete corrigido", int: "6" }); }, ok: T => T.tab("lembretes").some(l => l.titulo === "Lembrete corrigido" && l.intervalo_meses === 6) },
    excluir: { faz: T => T.clicar(oc("desligarLembrete")) } } }),
  livre({ nome: "Aposentadoria provável", abrir: verLemb, ler: T => T.tab("aposentadorias").map(a => [a.data, a.especie, a.lembrar_em]), acoes: {
    criar: { des: false, faz: async T => { await T.clicar(oc("novaAposCad")); await T.por("#ac-nome", "Aposentadoria fictícia"); await T.por("#ac-data", T.dia(300)); await T.clicar(oc("salvarAposCad")); await T.espera(300); }, ve: "Aposentadoria fictícia" },
    editar: { faz: async T => { await T.clicar(oc("editarApos")); await T.janela({ especie: "Aposentadoria corrigida" }); }, ve: "Aposentadoria corrigida" },
    excluir: { faz: T => T.clicar(oc("apagarApos")) } } }),
  livre({ nome: "Plano de contribuição", abrir: T => T.ficha(cliDe(T, 4)), ler: T => T.tab("qualidade_planos").filter(q => q.ativo).map(q => [q.cliente_id, q.valor, q.pagar_ate]), acoes: {
    criar: { des: false, faz: async T => { await T.clicar(oc("formQualidade") + "[title='outro plano']"); await T.por("#mq-valor", "321"); await T.por("#mq-ate", T.dia(20)); await T.clicar(oc("salvarQualidade")); await T.espera(300); }, ok: T => T.tab("qualidade_planos").some(q => +q.valor === 321) },
    editar: { faz: async T => { await abrePlano(T); await T.clicar("#modal " + oc("formQualidade")); await T.por("#mq-valor", "432"); await T.por("#mq-ate", T.dia(20)); await T.clicar(oc("salvarQualidade")); await T.espera(300); }, ok: T => T.tab("qualidade_planos").some(q => +q.valor === 432) },
    encerrar: { faz: async T => { await abrePlano(T); await T.clicar(oc("encerrarQualidade")); await T.confirma(); } } } }),
  // ── insumo, sugestão de texto, frase
  livre({ nome: "Insumo", abrir: T => T.tela("insumos"), ler: T => T.tab("insumos").filter(i => !i.excluido_em).map(i => [i.nome, i.quantidade, i.situacao]), acoes: {
    criar: { des: false, faz: async T => { await T.por("#ins-novo", "Clipes fictícios"); await T.clicar("#ins-add"); await T.espera(500); }, ve: "Clipes fictícios" },
    editar: { faz: async T => { await T.clicar("[data-ins-ed]"); await T.janela({ nome: "Item corrigido" }); }, ve: "Item corrigido" },
    excluir: { faz: async T => { await T.clicar("[data-ins-ed]"); await T.janela({ excluir: true }); } },
    "marcar falta": { faz: async T => { await T.clicar("[data-ins-falta]"); await T.espera(400); } } } }),
  livre({ nome: "Frase pronta", abrir: abreFrases, ler: T => T.tab("frases_prontas").map(f => f.texto).sort(), acoes: {
    criar: { des: false, faz: async T => { await T.clicar(oc("lbEditar") + ":visible"); await abreSug(T); await T.por("#nf-texto", "Frase fictícia"); await T.p.press("#nf-texto", "Enter"); await T.espera(600); await abreSug(T); }, ve: "Frase fictícia", apos: false },
    editar: { faz: async T => { await T.clicar(oc("editarFrase")); await T.janela({ texto: "Frase corrigida" }); }, ve: "Frase corrigida" },
    excluir: { faz: async T => { await T.clicar(oc("excluirFrase")); if (await T.p.locator("dialog.confirmar[open]").count()) await T.confirma(); } } } }),
  // ── tarefa pessoal
  livre({ nome: "Tarefa pessoal", abrir: T => T.tela("particulares"), ler: T => T.tab("tarefas").filter(t => !t.excluida_em && !t.excluido).map(t => [t.id, t.titulo, t.prazo, !!t.concluida, t.lista || null, t.repete || t.repeticao || null]), acoes: {
    criar: { des: false, faz: async T => { await T.por("#nt-titulo", "Tarefa fictícia nova"); await T.p.press("#nt-titulo", "Enter"); await T.espera(400); }, ve: "Tarefa fictícia nova", apos: false },
    editar: { faz: async T => { await abreTarefa(T); await T.clicar('#pcli [data-pc="renomear"]'); await T.espera(200); const i = T.p.locator("#modal input,#pcli input,#modal textarea,#pcli textarea").first(); await i.fill("Tarefa corrigida"); if (await T.p.locator("#pcm-ok").isVisible()) await T.p.click("#pcm-ok"); else await i.press("Enter"); await T.espera(400); }, ve: "Tarefa corrigida" },
    reagendar: { faz: async T => { await abreTarefa(T); await T.clicar('#pcli [data-pc="dia"]'); await T.espera(400); } },
    concluir: { faz: async T => { await abreTarefa(T); await T.clicar('#pcli [data-pc="concluir"]'); await T.espera(400); } },
    excluir: { faz: async T => { await abreTarefa(T); await T.clicar('#pcli [data-pc="excluir"]'); if (await T.p.locator("dialog.confirmar[open]").count()) await T.confirma(); await T.espera(300); } } } }),
  // ── configurações
  livre({ nome: "Modelo de mensagem", abrir: T => T.tela("config"), ler: T => T.tab("modelos_mensagem").filter(m => !m.excluido).map(m => [m.titulo, m.texto]), acoes: {
    criar: { des: false, faz: async T => { await T.clicar(oc("novoModeloMsg")); await T.espera(300); }, ve: "Novo modelo" },
    editar: { faz: async T => { await T.por('[data-mid] [data-c="titulo"]', "Saudação corrigida"); await T.p.locator('[data-mid] [data-c="titulo"]').first().blur(); await T.espera(400); }, ve: "Saudação corrigida" },
    excluir: { faz: async T => { await T.clicar(oc("excluirModeloMsg")); await T.confirma(); } } } }),
  livre({ nome: "Regra da etapa", abrir: abreCfg("regras_etapa", () => JSON.stringify(regrasEtapa())), ler: T => cfgDe(T, "regras_etapa"), acoes: {
    criar: { des: false, faz: async T => { await T.clicar(oc("novaRegra")); await mudaUltimo(T, '[data-r="tarefa"]', "Providência da regra"); }, ve: "Providência da regra" },
    editar: { faz: async T => { await mudaUltimo(T, '[data-r="dias"]', "9"); } },
    excluir: { faz: async T => { await T.clicar(oc("cfgApagarRegra")); if (await T.p.locator("dialog.confirmar[open]").count()) await T.confirma(); await T.espera(300); } } } }),
  livre({ nome: "Modelo de etapas", abrir: abreCfg("modelos_etapas", () => JSON.stringify(modelosEtapas())), ler: T => cfgDe(T, "modelos_etapas"), acoes: {
    criar: { des: false, faz: async T => { await T.clicar(oc("novoModeloEtapa")); await mudaUltimo(T, '[data-m="nome"]', "Modelo fictício"); await mudaUltimo(T, '[data-m="etapas"]', "Primeira\nSegunda"); }, ve: "Modelo fictício" },
    editar: { faz: async T => { await mudaUltimo(T, '[data-m="nome"]', "Modelo corrigido"); }, ve: "Modelo corrigido" },
    excluir: { faz: async T => { await T.clicar(oc("cfgApagarModelo")); if (await T.p.locator("dialog.confirmar[open]").count()) await T.confirma(); await T.espera(300); } } } }),
  livre({ nome: "Expediente do advogado", abrir: T => T.tela("config"), ler: T => (T.tab("config_app").find(c => c.chave === "expedientes") || {}).valor || null, acoes: {
    editar: { faz: async T => { await mudaUltimo(T, '[data-exp-ini="paulo"]', "08:30"); }, ve: "08:30" } } }),
  livre({ nome: "Duração da agenda", abrir: T => T.tela("config"), ler: T => cfgDe(T, "dur_tarefas"), acoes: {
    editar: { faz: async T => { await mudaUltimo(T, '[data-dur="conferir"]', "37"); }, ve: "37" } } }),
  livre({ nome: "Setor do WhatsApp", abrir: T => T.tela("config"), ler: T => T.tab("zap_setores").map(x => [x.nome, x.ativo]), acoes: {
    criar: { des: false, faz: async T => { await T.por("#cf-setor-novo", "Setor fictício"); await T.clicar("#cf-setor-criar"); await T.espera(400); }, ve: "Setor fictício" },
    editar: { faz: async T => { await mudaUltimo(T, "[data-stnome]", "Setor corrigido"); }, ve: "Setor corrigido" },
    desativar: { faz: async T => { await T.clicar("[data-stativo]"); await T.espera(300); } } } }),
  livre({ nome: "Colaborador", abrir: T => T.tela("config"), ler: T => T.tab("colaboradores").map(c => [c.nome, c.papel, c.cargo, c.assinatura || null, !!c.gestor_zap]), acoes: {
    "trocar o cargo": { faz: async T => { await T.p.locator("[data-cargo]").first().selectOption({ index: 2 }); await T.espera(400); } },
    "trocar o papel": { faz: async T => { await T.p.locator("[data-papel]").first().selectOption("gestor"); await T.espera(400); } } } }),
  // ── agenda
  livre({ nome: "Atendimento marcado", abrir: abreAgenda, ler: agTudo, acoes: {
    criar: { des: false, faz: async T => { await T.clicar("[data-aqvaga]"); await T.por("#aq-busca", "Cliente Teste 3"); await T.espera(500); await marcaAtend(T); }, apos: false } } }),
  livre({ nome: "Dia da agenda", abrir: abreAgenda, ler: agTudo, acoes: {
    fechar: { faz: async T => { await T.clicar('[data-aqmodo="fechar"]'); await T.espera(900); }, apos: false } } }),
  livre({ nome: "Vagas por período", abrir: abreVagas, ler: agTudo, acoes: {
    abrir: { faz: periodo("#vg-abrir", "10:30"), apos: false }, fechar: { faz: periodo("#vg-fechar"), apos: false },
    bloquear: { faz: periodo("#vg-bloq"), apos: false }, reabrir: { antes: async T => { await periodo("#vg-bloq")(T); await abreVagas(T); }, faz: periodo("#vg-desbloq"), apos: false } } }),
  livre({ nome: "Situação no Atendimento 2027", abrir: abreAgenda, ler: T => T.tab("agenda_2027").map(e => e.estado), acoes: {
    contatado: { faz: async T => { await T.clicar(oc("mudar2027") + "[onclick*=contatado]"); await T.espera(400); }, apos: false } } }),
  // ── WhatsApp
  livre({ nome: "Etiqueta da conversa", abrir: abreZap(null, async T => { await T.js(() => editarEtiquetas()); await T.espera(300); }), ler: T => [T.tab("zap_etiquetas").map(e => [e.texto, e.cor]), T.tab("zap_conversa_etiquetas").length], acoes: {
    criar: { des: false, faz: async T => { await T.clicar(oc("editarEtiqueta()")); await T.janela({ texto: "Etiqueta fictícia" }); }, ve: "Etiqueta fictícia" },
    editar: { faz: async T => { await T.clicar(oc("editarEtiqueta('")); await T.janela({ texto: "Etiqueta corrigida" }); }, ve: "Etiqueta corrigida" },
    excluir: { faz: async T => { await T.clicar(oc("editarEtiqueta('")); await T.janela({ excluir: true }); } },
    "pôr e tirar": { des: false, faz: async T => { await T.clicar("[data-ze]"); await T.espera(300); } } } }),
  livre({ nome: "Retorno da conversa", abrir: abreZap(null, async T => { await T.js(() => novoRetorno()); await T.espera(300); }), ler: T => T.tab("zap_retornos").map(r => [r.nota, r.quando, r.feito || r.feito_em || null]), acoes: {
    criar: { des: false, faz: async T => { await T.por("#zr-nota", "Retorno fictício"); await T.clicar("#zr-ok"); await T.espera(600); } },
    editar: { des: false, antes: comRetorno, faz: async T => { await T.por("#zr-nota", "Retorno corrigido"); await T.clicar("#zr-ok"); await T.espera(600); }, ok: T => T.tab("zap_retornos").some(r => r.nota === "Retorno corrigido") },
    encerrar: { des: false, antes: comRetorno, faz: async T => { await T.clicar("#zr-feito"); await T.espera(600); } } } }),
  livre({ nome: "Nota interna do WhatsApp", abrir: abreZap(), ler: T => T.tab("zap_mensagens").map(m => [m.texto || m.corpo, m.status]).filter(m => /fictícia|corrigida/.test(m[0])), acoes: {
    criar: { des: false, faz: async T => { await T.js(() => { if (!zapNota) alternarNota(); }); await T.por("#zap-txt", "Nota fictícia"); await T.p.press("#zap-txt", "Enter"); await T.espera(900); }, ve: "Nota fictícia", apos: false } } }),
  livre({ nome: "Conversa silenciada", abrir: abreZap(), ler: T => T.tab("zap_silencio").map(x => x.ate), acoes: {
    silenciar: { des: false, faz: async T => { await T.js(() => silenciarZap()); await T.clicar("#modal [data-ate]"); await T.espera(400); } } } }),
  livre({ nome: "Cliente da conversa", abrir: abreZap(), ler: T => T.tab("zap_conversas").map(x => x.cliente_id || null), acoes: {
    trocar: { faz: async T => { await T.js(() => document.querySelector('.zap-topo [onclick*="vincularConversa"]').click()); await T.clicar("#modal .zv-item.on"); await T.por("#zv-busca", "Cliente Teste 7"); await T.clicar("#zv-res .zv-item"); await T.clicar("#zv-ok"); await T.espera(800); } },
    desvincular: { faz: async T => { await T.js(() => vincularConversa()); await T.clicar("#modal .zv-item.on"); await T.clicar("#zv-ok"); await T.espera(800); } } } }),
  livre({ nome: "Quem fala na conversa", abrir: abreZap(), ler: T => T.tab("zap_conversas").map(x => [x.contato_nome || null, x.contato_relacao || null]), acoes: {
    editar: { faz: async T => { await T.js(() => quemConversa()); await T.por("#zq-nome", "Filha Fictícia"); await T.clicar("#zq-ok"); await T.espera(600); } } } }),
  livre({ nome: "Conversa fixada", abrir: abreZap(), ler: T => T.tab("zap_conversas").map(x => !!x.fixada), acoes: {
    fixar: { des: false, faz: async T => { await T.js(() => alternarFixar()); await T.espera(600); } } } }),
  // ── parceria, sugestão, visão
  livre({ nome: "Parceria do cliente", abrir: naFicha, ler: T => [(cli0(T).campos || {}).parceria || null, casos(T).map(k => k.parceria || null)], acoes: {
    criar: { faz: async T => { await T.p.locator("select.parc-sel").first().selectOption("__outro"); await T.espera(300); await T.janela({ nome: "Parceiro Fictício" }); await T.espera(400); } } } }),
  livre({ nome: "Sugestão da equipe", abrir: T => T.tela("minhas"), ler: T => T.tab("sugestoes_equipe").map(x => [x.texto, x.situacao || x.estado || null]), acoes: {
    criar: { des: false, faz: async T => { await T.clicar("#fab-sug"); await T.por("#sug-texto", "Sugestão fictícia"); await T.clicar(oc("salvarSugestao")); await T.espera(500); } } } }),
  // ── tarefa da anotação (várias por caso)
  livre({ nome: "Tarefa do caso", abrir: noCaso(3), ler: T => T.tab("andamento_tarefas").map(t => [t.id, t.lembrar_em, !!t.concluida_em, t.colaborador_id, !!t.importante]), acoes: {
    reagendar: { faz: async T => { await T.clicar('[data-a="reagendar"]'); await T.clicar('.an-reag [data-a="data"]', 2); await T.espera(700); } },
    atribuir: { faz: async T => { await T.clicar('[data-a="quem"]'); await T.clicar('.an-quem [data-a="para"]', 1); await T.espera(700); } },
    concluir: { faz: async T => { await T.clicar('.an-tq [data-a="concluir"]'); await T.espera(400); if (await T.p.locator('#pcm-ok').count()) await T.p.click('#pcm-ok'); await T.espera(700); } },
    "marcar importante": { des: false, faz: async T => { await T.clicar('[data-a="tq-imp"]'); await T.espera(700); } } } }),
  livre({ nome: "Análise de direito", abrir: async T => { if (!T.tab("analises_direito").length) { T.tab("analises_direito").push({ id: "a1000000-0000-4000-8000-000000000001", cliente_id: cliDe(T), data_analise: T.dia(-3), contexto: "Análise de teste", detalhes: {}, criado_em: new Date().toISOString() }); await T.p.reload(); await T.p.waitForTimeout(2500); } await T.ficha(cliDe(T)); await T.js(i => abrirAnaliseDoCaso(i, D.analises[0].id), cliDe(T)); await T.espera(500); await T.js(() => document.querySelectorAll("details").forEach(d => d.open = true)); }, ler: T => T.tab("analises_direito").map(a => [a.data_analise, a.contexto]), acoes: {
    editar: { faz: async T => { await T.clicar(oc("editarAnalise")); await T.janela({ contexto: "Análise corrigida" }); } },
    excluir: { faz: async T => { await T.clicar(oc("apagarAnalise")); await seConfirma(T); await T.espera(300); }, apos: false } } }),
  { nome: "Visão salva", abrir: T => T.tela("planejado"), passos: {
    "criar, abrir, excluir e desfazer": async T => { await T.js(() => salvarVisao()); await T.por("#vs-nome", "Visão fictícia"); await T.clicar(oc("gravarVisao")); await T.ve("Visão fictícia"); await noMenu(T); await T.clicar("[data-salva]");
      await T.js(() => excluirVisaoSalva(visoesSalvas()[0].id)); T.sim(await T.p.locator("[data-salva]").count() === 0, "a visão continua no menu"); await T.desfazer(); T.sim(await T.p.locator("[data-salva]").count() === 1, "a visão não voltou"); } } },
  { nome: "Nome da visão salva", abrir: T => T.tela("planejado"), passos: {
    "renomear e desfazer": async T => { await T.js(() => salvarVisao()); await T.por("#vs-nome", "Visão A"); await T.clicar(oc("gravarVisao")); await noMenu(T); await T.clicar("[data-salva]"); await T.clicar(oc("renomearVisaoSalva")); await T.janela({ nome: "Visão B" }); await T.ve("Visão B"); await T.desfazer(); await T.ve("Visão A"); } } },
  livre({ nome: "Atendimento da agenda", abrir: abreAgenda, ler: agTudo, acoes: {
    cancelar: { antes: comAtend, faz: async T => { await acaoAtend(T, "cancelar"); await seConfirma(T); await T.espera(900); }, apos: false },
    remarcar: { antes: comAtend, faz: async T => { await acaoAtend(T, "remarcar"); await T.clicar("[data-aqdata]:not([disabled])", 1); await T.clicar("[data-aqhora]"); await T.clicar("#aq-seg5"); await T.espera(900); }, apos: false },
    editar: { antes: comAtend, faz: async T => { await acaoAtend(T, "editar"); await T.por("#aq-ed-nome", "Pessoa Corrigida"); await T.clicar("#aq-ed-salvar"); await T.espera(900); }, apos: false } } }),
  livre({ nome: "Cadastro repetido", abrir: naFicha, ler: T => T.tab("casos").map(k => k.cliente_id), acoes: {
    juntar: { faz: async T => { await T.js(i => juntarCadastro(i), cliDe(T)); await T.por("#gs-busca", "Cliente Teste 4"); await T.p.locator("#gs-busca").dispatchEvent("input"); await T.clicar(oc("juntarCadastroOk")); await T.confirma(); await T.espera(1200); }, apos: false } } }),
  // ── números do caso, pré-caso, PPP e calendário do escritório
  livre({ nome: "Número do caso", abrir: noCaso(3), ler: T => { const k = T.tab("casos").find(x => x.id === casoN(T, 3)); return [k.crps_nup, k.crps_nups, k.protocolos, k.processo, k.processos, k.nb, k.nbs]; }, acoes: {
    "acrescentar NB": { faz: async T => { await T.js(i => lcNovoNb(i), casoN(T, 3)); await T.por("#lc-nb-inp", "1234567890"); await T.clicar(oc("lcGuardarNb")); await T.espera(700); }, apos: false },
    "acrescentar protocolo": { faz: async T => { await T.js(i => novoProtocolo(i), casoN(T, 3)); await T.por("#lc-prot-inp", "123456789"); await T.clicar(oc("guardarProtocolo")); await T.espera(700); }, apos: false },
    "acrescentar recurso": { faz: async T => { await T.js(i => lcNovoNup(i), casoN(T, 3)); await T.por("#lc-nup-inp", "44236.000001/2026-11"); await T.clicar(oc("lcGuardarNup")); await T.espera(700); }, apos: false },
    "acrescentar processo": { faz: async T => { await T.js(i => lcNovoProc(i), casoN(T, 3)); await T.por("#lc-proc-inp", "5000001-02.2026.4.03.6314"); await T.clicar(oc("lcGuardarProc")); await T.espera(700); }, apos: false } } }),
  livre({ nome: "Anotação apagada", abrir: async T => { T.tab("andamentos_apagados").push({ id: "a2000000-0000-4000-8000-000000000001", andamento_id: "a2000000-0000-4000-8000-000000000002", caso_id: casoN(T, 3), autor_id: T.tab("colaboradores")[0].id, texto: "Anotação apagada fictícia", criado_em: new Date().toISOString(), tarefas: [], apagado_em: new Date().toISOString(), apagado_por: T.tab("colaboradores")[0].id }); await noCaso(3)(T); await T.js(i => verApagadas(i), casoN(T, 3)); },
    ler: T => T.tab("andamentos").map(a => a.texto), acoes: { restaurar: { des: false, faz: async T => { await T.clicar(oc("restaurarApagada")); await T.espera(700); }, apos: false } } }),
  livre({ nome: "Pré-caso", abrir: naFicha, ler: T => T.tab("casos").filter(k => k.pre_caso && k.fase !== "encerrado").map(k => k.cliente_id), acoes: {
    criar: { des: false, faz: async T => { await T.js(i => novoPreCaso(i), cliDe(T)); await T.espera(900); }, apos: false },
    tirar: { des: true, antes: async T => { await T.js(i => novoPreCaso(i), cliDe(T)); await T.espera(900); }, faz: async T => { await T.js(i => { tirarPreCaso(i, precasosDe(D.cliPorId.get(i)).slice(-1)[0].id); }, cliDe(T)); await T.confirma(); await T.espera(1200); }, apos: false } } }),
  livre({ nome: "Feriado e recesso", abrir: T => T.tela("config"), ler: T => ["feriados_extra", "escritorio_fechado_desde", "escritorio_fechado_ate"].map(c => cfgDe(T, c)), acoes: {
    "gravar feriado": { faz: async T => { await T.por("#cf-feriados", "15/08/2027"); await T.p.locator("#cf-feriados").blur(); await T.espera(700); }, apos: false },
    "gravar recesso": { faz: async T => { await T.por("#cf-recesso-de", "2027-12-20"); await T.p.locator("#cf-recesso-de").blur(); await T.espera(700); }, apos: false } } }),
  // ── o que faltava do plano de autonomia: textos fixos, férias, Reenviar ao To Do
  livre({ nome: "Instruções da IA", abrir: T => T.tela("config"), ler: T => cfgDe(T, "zap_ia_txt_plantao"), acoes: {
    gravar: { faz: async T => { await T.js(() => { const e = document.getElementById("cf-ia-txt-plantao"); for (let d = e; d; d = d.parentElement) if (d.tagName === "DETAILS") d.open = true; }); await T.por("#cf-ia-txt-plantao", "Texto fictício"); await T.p.locator("#cf-ia-txt-plantao").blur(); await T.espera(700); }, apos: false } } }),
  livre({ nome: "Férias no WhatsApp", abrir: T => T.tela("whatsapp"), ler: T => T.banco.escritas.filter(x => /^rpc:zap_(minhas_ferias|meu_offline)$/.test(x.t)).map(x => x.t), acoes: {
    "sair e voltar": { des: false, faz: async T => { await T.clicar(oc("estadoZap")); await T.js(() => { document.getElementById("zof-fer").click(); }); await T.por("#zof-ate", T.dia(15)); await T.clicar("#zof-off"); await T.espera(500);
      if (!process.env.FALHAR && !await T.js(() => !!eu.zap_ferias_ate)) throw new Error("as férias não ficaram gravadas"); if (process.env.FALHAR) return; await T.clicar(oc("estadoZap")); await T.clicar("#zof-on"); await T.espera(500); if (await T.js(() => !!eu.zap_offline_desde)) throw new Error("não voltou ao Online"); }, apos: false } } }),
  livre({ nome: "Anotação no To Do", abrir: async T => { for (const a of T.tab("andamentos")) a.todo_sync = true; for (const k of T.tab("casos")) k.todo_task_id = k.todo_task_id || "tarefa-ficticia"; await T.js(() => D.casoPorId.forEach(k => { k.todo_task_id = k.todo_task_id || "tarefa-ficticia"; })); await noCaso(3)(T); }, ler: T => T.tab("andamentos").map(a => [a.id, !!a.ao_todo, !!a.todo_sync]), acoes: {
    reenviar: { des: false, faz: async T => { await pelo3p(T, '[onclick*="reenviarTodo"]'); await T.confirma(); await T.espera(400); }, ok: T => T.tab("andamentos").some(a => a.ao_todo && !a.todo_sync) } } }),
];
Object.assign(module.exports, { ajuda: { livre, oc, casos, cliDe, gestao, seConfirma, porFixo } });
