// F98 · o cadastro a partir do requerimento: a ficha nasce com o que o PAT
// trouxe (nome, CPF, nascimento, nome da mãe, celular) e o plano é refeito —
// o protocolo sai de "sem cliente" e entra em "casos novos", pronto para o
// Aplicar. Mesmas travas do cadastro comum: CPF válido e sem repetição.
async function cadastrarDoPat(protocolo){
  const n = planoPat && (planoPat.semCliente||[]).find(x=>x.protocolo===protocolo);
  if(!n) return aviso("Não achei esse requerimento no plano");
  if(!n.nome) return aviso("O PAT não trouxe o nome — cadastre pelo ＋ Novo Cliente");
  const cpf = digitosCpf(n.cpf)||null;
  if(cpf && !cpfValido(cpf)) return aviso(`CPF ${fmtCpf(cpf)} inválido no PAT — cadastre pelo ＋ Novo Cliente e confira`);
  if(cpf){
    let jaTem = D.clientes.find(c=>digitosCpf(c.cpf)===cpf);
    if(!jaTem){
      const achados = await api(`/rest/v1/clientes?select=*&cpf=eq.${cpf}`).catch(()=>[]);
      if(achados && achados.length){ jaTem=achados[0]; D.clientes.push(jaTem); D.cliPorId.set(jaTem.id, jaTem); }
    }
    if(jaTem){ aviso(`${jaTem.nome} já tem ficha com esse CPF — o plano foi refeito`, false);
      return refazerPlanoPat(); }
  }
  const campos={atendimento:[{em:new Date().toISOString(), quem:(eu.nome||"").split(" ")[0],
    texto:`Cadastrado a partir do requerimento ${protocolo} do INSS (importação do PAT)${n.quem_protocolou?` — protocolado por ${n.quem_protocolou}`:""}.`}]};
  let cli;
  try{
    [cli]=await api(`/rest/v1/clientes`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({nome:n.nome, cpf, dn:n.dn||null, nome_mae:n.nome_mae||null,
        telefone:n.telefone||null, campos})})||[];
  }catch(e){ return aviso("Não foi possível cadastrar: "+String(e.message||e).slice(0,100)); }
  if(!cli) return aviso("O banco não devolveu a ficha — tente de novo");
  D.clientes.push(cli); D.cliPorId.set(cli.id, cli);
  if(D.casosDoCliente && !D.casosDoCliente.has(cli.id)) D.casosDoCliente.set(cli.id, []);
  aviso(`✔ ${cli.nome} cadastrado — o requerimento ${protocolo} entrou em "casos novos"`, false);
  await refazerPlanoPat();
}
async function refazerPlanoPat(){
  if(!arquivoPat) return render();
  const id = planoPat && planoPat.coleta_id;
  planoPat = await montarPlanoPat(arquivoPat);
  if(id) planoPat.coleta_id = id;
  render();
}
function patIgnorados(){
  const v = cfgApp("pat_ignorar");
  if(Array.isArray(v)) return v;
  try{ return JSON.parse(v||"[]"); }catch(e){ return []; }
}
async function ignorarProtocolo(protocolo){
  const lista=[...new Set([...patIgnorados(), protocolo])];
  await guardarCfgApp("pat_ignorar", JSON.stringify(lista));
  if(planoPat){
    planoPat.possiveisDuplicados = planoPat.possiveisDuplicados.filter(x=>x.protocolo!==protocolo);
    planoPat.ignorados_de_vez = (planoPat.ignorados_de_vez||0)+1;
    if(planoPat.resumo){
      planoPat.resumo.possiveis_duplicados = planoPat.possiveisDuplicados.length;
      planoPat.resumo.provaveis = planoPat.possiveisDuplicados.filter(x=>x.provavel).length;
    }
  }
  aviso("🚫 Este protocolo não pergunta mais — desfaz-se no “limpar ignorados”", false);
  render();
}
async function limparIgnoradosPat(){
  await guardarCfgApp("pat_ignorar","[]");
  aviso("Lista de ignorados limpa — voltam a aparecer na próxima conferência", false);
  render();
}

// F236 · a última leitura de cada portal, aplicada ou não: em vermelho a que passou de um dia útil
let ultimasColetas = null;
async function buscarUltimasColetas(){
  try{ ultimasColetas = await api(`/rest/v1/coletas?select=fonte,criado_em,host:dados->>host,grau:dados->>grau,sistema:dados->>sistema,login:dados->>login&order=criado_em.desc&limit=400`) || []; }
  catch(e){ ultimasColetas = []; }
}
function linhaUltimasColetas(){
  if(!ultimasColetas || !ultimasColetas.length) return "";
  const vistas = new Map();
  for(const c of ultimasColetas){
    const ch = c.fonte==="pje-processo" || (c.fonte==="crps" && c.login==="cliente") ? null : c.fonte==="pje" ? `pje:${c.host||""}:${c.grau||""}` : c.fonte==="prazos" ? `prazos:${c.sistema||""}:${c.host||""}` : c.fonte;
    if(ch && !vistas.has(ch)) vistas.set(ch, c);
  }
  const limite = ultimoDiaUtil();
  return `<p class="meio-sub ult-coletas">Última leitura de cada portal: ${[...vistas.values()].map(c=>{ const d = dataSP(c.criado_em), velha = d<limite;
    const nome = c.fonte==="pat" ? "🌻 INSS" : c.fonte==="pje" ? `${rotuloSistemaPje(c)}${c.grau?` · ${c.grau}`:""}` : c.fonte==="prazos" ? `⏰ Prazos · ${rotuloSistemaPje(c)}` : "🖥 Recursos";
    return `<span${velha?` style="color:var(--vermelho)" title="mais de um dia útil sem coleta: rode a extensão"`:""}>${esc(nome)} ${esc(fmt(d).slice(0,5))} ${esc(horaSP(c.criado_em))}</span>`; }).join(" · ")}</p>`;
}
function renderImportarPat(){
  tituloLista("📥 Importar do INSS");
  if(ultimasColetas===null) buscarUltimasColetas().then(()=>{ if(visao==="patinss" && !planoPat) renderImportarPat(); });
  document.getElementById("sub-lista").textContent =
    "O que o PAT/GERID tem, comparado com o que o CRM já sabe. Nada é gravado sem você mandar.";
  // Se a montagem da tela estourar, o padrão do navegador é deixar o quadro
  // em branco e escrever no console — e quem está usando vê "não aconteceu
  // nada". A coleta continua guardada na fila; o que falta é dizer o que
  // houve, com a mensagem do erro, aqui na tela.
  try{
    document.getElementById("conteudo-meio").innerHTML = telaImportarPat();
  }catch(e){
    console.error("tela de importação:", e);
    document.getElementById("conteudo-meio").innerHTML =
      `<div class="exig"><strong>A tela de importação quebrou:</strong> ${esc(e.message||String(e))}.
       Nada foi gravado, e a coleta continua na fila.</div>`;
  }
  ligarImportarPat();
  if(!coletasPendentes.length) buscarColetas().then(()=>{
    if(coletasPendentes.length && visao==="patinss"){
      document.getElementById("conteudo-meio").innerHTML = telaImportarPat();
      ligarImportarPat();
    }
  });
}
function telaImportarPat(){
  const r = planoPat && planoPat.resumo;
  const cx = n => `<div class="id-card"><strong style="font-size:20px">${n[1]}</strong>
    <div class="u-papel" style="text-transform:none">${n[0]}</div></div>`;
  return `<div class="pat-cx">
    <h3>Importar do PAT/GERID</h3>
    <p class="meio-sub">Solte aqui o arquivo <code>pat_AAAA-MM-DD.json</code> que o coletor baixou.
      Nada é gravado até você conferir e mandar aplicar.</p>
    ${linhaUltimasColetas()}
    ${avisoSemCaso()}
    ${linhaEtapasDoImportar()}
    ${(()=>{ const {novas, velhas} = coletasPorFonte();
      if(!novas.length) return `<p class="meio-sub">Nenhuma coleta esperando. Use a extensão do navegador,
        ou solte um arquivo aqui embaixo.</p>`;
      return `<div class="id-grid" style="grid-template-columns:1fr;gap:6px;margin:10px 0">
      ${novas.map(c=>`<div class="id-card destaque" style="display:flex;align-items:center;gap:10px">
        <strong>${c.fonte==="pat"?"🌻 INSS":c.fonte==="pje"?`${rotuloSistemaPje(c)}${c.grau?` · ${esc(c.grau)}`:""}${c.parcial==="true"?` · lote de ${new Date(c.criado_em).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}`:""}`
          :c.fonte==="pje-processo"?`⚖️ Processo completo${c.numero?` ${esc(c.numero)}`:c.qtd?` — lote de ${esc(c.qtd)} processos`:""}`
          :c.fonte==="prazos"?`⏰ Prazos · ${rotuloSistemaPje(c)}${c.grau?` · ${esc(c.grau)}`:""}`:"🖥 Recursos"}</strong>
        <span class="u-papel" style="text-transform:none">chegou ${esc(dataRelativa(dataSP(c.criado_em)))} às ${esc(horaSP(c.criado_em))}</span>
        <button class="btn-mini" style="margin-left:auto" onclick="${
          c.fonte==="crps"?`conferirCrps('${c.id}')`:c.fonte==="pje"?`conferirPje('${c.id}')`
          :c.fonte==="pje-processo"?`conferirPjeProc('${c.id}')`
          :c.fonte==="prazos"?`aplicarPrazos('${c.id}')`:`usarColeta('${c.id}')`}">${c.fonte==="prazos"?"gravar":"conferir"}</button>
      </div>`).join("")}
      ${coletasDoLote().length>1?`<button class="btn-mini forte" onclick="aplicarTodasColetas()"
        title="conferir e aplicar, uma depois da outra, as coletas dos tribunais, dos recursos e dos prazos (o INSS continua no botão dele)">✔ conferir e aplicar todas (${coletasDoLote().length})</button>`:""}
      ${velhas.length?`<div class="meio-sub" style="display:flex;align-items:center;gap:8px">
        ${velhas.length} coleta(s) anterior(es) da mesma origem — a mais nova já contém o que elas tinham.
        <button class="btn-mini" onclick="descartarColetasVelhas()">descartar</button></div>`:""}
    </div>`; })()}
    <input type="file" id="pat-arq" accept="application/json" style="margin:10px 0">
    ${!planoCrpsAtual ? "" : (()=>{ const q = planoCrpsAtual.resumo; return `
      <h3 class="secao">Recursos: o que esta coleta vai escrever</h3>
      <div class="id-grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">
        ${[["processos lidos", q.lidos], ["recursos atualizados", q.casos],
           ["movimentos novos", q.movimentos], ["com DECISÃO", q.decisoes],
           ["número sem caso no CRM", q.sem_caso]].map(n=>
          `<div class="id-card"><strong style="font-size:20px">${n[1]}</strong>
            <div class="u-papel" style="text-transform:none">${n[0]}</div></div>`).join("")}
      </div>
      ${q.decisoes?`<div class="exig"><strong>${q.decisoes} decisão(ões).</strong>
        Cada uma abre prazo: da Junta, 30 dias para o Recurso Especial; de Câmara,
        acaba a via administrativa. O texto do andamento já diz qual é o caso.</div>`:""}
      ${q.sem_caso?`<div class="exig"><strong>${q.sem_caso} recurso(s)</strong> sem caso com esse NUP no CRM —
        enquanto não tiverem dono, os movimentos deles não entram.
        ${q.vinculaveis?`<div style="margin:6px 0">${q.vinculaveis} deles têm o nome do recorrente batendo
          com UM cliente do CRM que tem UM caso ativo sem NUP —
          <button class="btn-mini" onclick="vincularTodosCrps()">vincular os ${q.vinculaveis}</button>
          <span class="meio-sub">preenche o NUP do caso; nada além disso</span></div>`:""}
        ${planoCrpsAtual.semCaso.slice(0,60).map(x=>`<div class="meio-sub" style="margin-top:3px">
          <b>${esc(formatarNup(x.nup))}</b>${x.nome?` — ${esc(x.nome)}`:""}${x.num_proc?` <small>· NB ${esc(x.num_proc)}</small>`:""}
          ${x.sugestao?`<button class="btn-mini" onclick="vincularRecursoCrps('${x.nup}')"
            title="${esc(x.sugestao.caso_titulo||"")}">vincular ao caso de ${esc(x.sugestao.cliente_nome.split(" ")[0])}</button>`
            :x.sugestao_novo?`<button class="btn-mini" onclick="criarCasoCrpsPara('${x.nup}','${x.sugestao_novo.cliente_id}')"
              title="o cliente existe, mas os casos dele já têm NUP — este é outro recurso">➕ criar caso p/ ${esc(x.sugestao_novo.cliente_nome.split(" ")[0])}</button>`:""}
          <button class="btn-mini" onclick="escolherCasoCrps('${x.nup}')"
            title="busque o cliente e vincule ao caso certo (ou crie um novo)">escolher</button>
          <button class="btn-mini" onclick="ignorarRecursoCrps('${x.nup}')"
            title="não é recurso nosso — para de aparecer em toda coleta">🚫</button></div>`).join("")}
        ${q.sem_caso>60?`<div class="meio-sub">…e mais ${q.sem_caso-60}. Vincule estes e confira de novo: a lista encolhe.</div>`:""}</div>`:""}
      ${(q.ignorados||crpsIgnorados().length)?`<p class="meio-sub" style="margin-top:6px">${crpsIgnorados().length} recurso(s)
        ignorados de vez${q.ignorados?` (${q.ignorados} escondidos nesta conferência)`:""} —
        <a href="#" onclick="event.preventDefault();limparIgnoradosCrps()">limpar e voltar a perguntar</a></p>`:""}
      ${planoCrpsAtual.andamentos.length?`<table class="tab">
        <tr><th>cliente</th><th>o que mudou</th></tr>
        ${planoCrpsAtual.andamentos.slice(0,40).map(a=>{
          const k = D.casoPorId.get(a.caso_id)||{}; const cl = D.cliPorId.get(k.cliente_id)||{};
          return `<tr><td>${esc(cl.nome||"—")}</td>
            <td style="white-space:pre-wrap">${esc(a.texto)}</td></tr>`;}).join("")}
      </table>`:"<p class='meio-sub'>Nenhum movimento novo.</p>"}
      <button class="novo-cli" style="width:auto;margin:12px 0 0;padding:10px 20px"
        onclick="aplicarCrps('${planoCrpsAtual.coleta_id}')">Aplicar ${q.movimentos} movimento(s)</button>`; })()}
    ${!planoPjeAtual ? "" : (()=>{ const q = planoPjeAtual.resumo; return `
      <h3 class="secao">${rotuloSistemaPje(planoPjeAtual)}${planoPjeAtual.grau?` · ${esc(planoPjeAtual.grau)}`:""} — o que esta coleta vai escrever</h3>
      <div class="id-grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">
        ${[["processos lidos", q.lidos], ["movimentos novos", q.movimentos],
           ["sem mudança", q.sem_mudanca], ["sem caso no CRM", q.sem_caso],
           ["fichas a completar (classe/ajuizamento/órgão)", q.fichas||0]].map(n=>
          `<div class="id-card"><strong style="font-size:20px">${n[1]}</strong>
            <div class="u-papel" style="text-transform:none">${n[0]}</div></div>`).join("")}
      </div>
      ${q.sem_caso?`<div class="exig"><strong>${q.sem_caso} processo(s)</strong> do acervo ainda não
        têm caso com esse número aqui.
        ${q.vinculaveis?`<div style="margin:6px 0">${q.vinculaveis} deles têm o nome da parte batendo
          com UM cliente do CRM que tem UM caso ativo sem número —
          <button class="btn-mini" onclick="vincularTodosPje()">vincular os ${q.vinculaveis}</button>
          <span class="meio-sub">preenche o campo "processo" do caso; nada além disso</span></div>`:""}
        ${planoPjeAtual.semCaso.slice(0,60).map(p=>`<div class="meio-sub" style="margin-top:2px">${esc(p.numero)} — ${esc((p.partes||"").slice(0,60))}
          ${p.sugestao?`<button class="btn-mini" onclick="vincularProcessoPje('${p.numero}')">vincular ao caso de ${esc(p.sugestao.cliente_nome.split(" ")[0])}</button>`
            :p.sugestao_novo?`<button class="btn-mini" onclick="criarCasoPje('${p.numero}')"
              title="o cliente existe, mas os casos dele já têm número — este é um segundo processo">➕ criar caso p/ ${esc(p.sugestao_novo.cliente_nome.split(" ")[0])}</button>`:""}
          <button class="btn-mini" onclick="escolherCasoPje('${p.numero}')"
            title="é caso nosso, mas o nome não casou sozinho — busque o cliente e vincule ao caso certo (ou crie um novo)">escolher</button>
          <button class="btn-mini" onclick="ignorarProcessoPje('${p.numero}')"
            title="não é caso nosso (instrumental, de terceiro — ex.: só para uma certidão) — para de aparecer em toda coleta">🚫</button></div>`).join("")}
        ${q.sem_caso>60?`<div class="meio-sub">…e mais ${q.sem_caso-60}. Vincule estes e confira de novo: a lista encolhe.</div>`:""}</div>`:""}
      ${(q.ignorados||pjeIgnorados().length)?`<p class="meio-sub" style="margin-top:6px">${pjeIgnorados().length} processo(s)
        ignorados de vez${q.ignorados?` (${q.ignorados} escondidos nesta conferência)`:""} —
        <a href="#" onclick="event.preventDefault();limparIgnoradosPje()">limpar e voltar a perguntar</a></p>`:""}
      ${planoPjeAtual.andamentos.length?`<table class="tab">
        <tr><th>cliente</th><th>o que mudou</th></tr>
        ${planoPjeAtual.andamentos.slice(0,40).map(a=>{
          const k = D.casoPorId.get(a.caso_id)||{}; const cl = D.cliPorId.get(k.cliente_id)||{};
          return `<tr><td>${esc(cl.nome||"—")}</td>
            <td style="white-space:pre-wrap">${esc(a.texto)}</td></tr>`;}).join("")}
      </table>`:"<p class='meio-sub'>Nenhum movimento novo.</p>"}
      <button class="novo-cli" style="width:auto;margin:12px 0 0;padding:10px 20px"
        onclick="aplicarPje('${planoPjeAtual.coleta_id}')">Aplicar ${q.movimentos} movimento(s)</button>`; })()}
    ${!planoPjeProcAtual ? "" : (()=>{ const q = planoPjeProcAtual.resumo, p = planoPjeProcAtual; return `
      <h3 class="secao">Processo completo ${esc(p.numero)}${p.grau?` · ${esc(p.grau)}`:""} — a cronologia inteira</h3>
      ${p.caso_id && (p.semCaso||[]).length?`<p class="meio-sub">${p.semCaso.length} processo(s) deste lote sem caso no CRM ficam de fora: ${esc(p.semCaso.join(", "))}</p>`:""}
      ${!p.caso_id?`<div class="exig"><strong>${(p.semCaso||[]).length>1?"Nenhum desses processos tem caso no CRM.":"Esse número não tem caso no CRM."}</strong>
        Preencha o campo "Processo (CNJ)" na ficha do cliente (lápis ✎) — ou vincule pela
        coleta do acervo — e clique em conferir de novo.</div>`:`
      <div class="id-grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">
        ${[["itens na cronologia", q.itens], ["movimentos novos", q.movimentos],
           ["a ficha já tinha", q.conhecidos], ["documentos citados", q.docs]].map(n=>
          `<div class="id-card"><strong style="font-size:20px">${n[1]}</strong>
            <div class="u-papel" style="text-transform:none">${n[0]}</div></div>`).join("")}
      </div>
      <p class="meio-sub">Cada movimento entra com a DATA em que aconteceu — o que é antigo
        vai direto para a história do caso, sem passar pelas 📣 Novidades.</p>
      ${p.andamentos.length?`<table class="tab">
        <tr><th>quando</th><th>o que aconteceu</th></tr>
        ${p.andamentos.slice(0,60).map(a=>`<tr><td style="white-space:nowrap">${
          a.quando?esc(fmt(a.quando.slice(0,10))):"—"}</td>
          <td style="white-space:pre-wrap">${esc(a.texto)}</td></tr>`).join("")}
        ${p.andamentos.length>60?`<tr><td colspan="2" class="meio-sub">…e mais ${p.andamentos.length-60}</td></tr>`:""}
      </table>`:"<p class='meio-sub'>Nenhum movimento novo.</p>"}
      <button class="novo-cli" style="width:auto;margin:12px 0 0;padding:10px 20px"
        onclick="aplicarPjeProc('${p.coleta_id}')">Gravar ${q.movimentos} movimento(s) na história do caso</button>`}`; })()}
    ${!r ? "" : `
      <div class="id-grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">
        ${[["requerimentos lidos", r.lidos], ["casos a atualizar", r.atualizar],
           ["casos novos", r.novos], ["confira antes", r.possiveis_duplicados],
           ["sem cliente no CRM", r.sem_cliente],
           ["perícias a agendar", r.eventos], ["comentários do INSS", r.comentarios],
           ["movimentações p/ 📣", r.movimentacoes],
           ["em exigência", r.exigencias],
           ["apuração (urgente)", r.apuracoes], ["espécie a confirmar", r.a_confirmar]].map(cx).join("")}
      </div>
      ${r.possiveis_duplicados ? `<div class="exig">
        <strong>${r.possiveis_duplicados} requerimento(s) podem já estar no CRM.</strong>
        O protocolo casou em poucos porque o campo quase nunca foi preenchido à mão — não
        porque o caso não existe. Estes NÃO entram no botão acima: confira na tabela
        abaixo e escolha juntar ou criar.
        ${r.provaveis ? `<div style="margin-top:8px">${r.provaveis} deles têm o mesmo
          benefício ou a mesma espécie do caso que já existe — cada linha diz por quê.
          <button class="btn-mini" onclick="juntarProvaveis()">juntar os ${r.provaveis} prováveis</button>
          <span class="meio-sub">juntar só acrescenta o protocolo ao caso; não apaga nada</span>
        </div>` : ""}</div>` : ""}
      ${r.sem_cliente ? `<div class="exig"><strong>${r.sem_cliente} requerimento(s) sem cliente no CRM.</strong>
        São protocolos que existem no INSS e não têm ficha aqui — quase sempre quem
        protocolou sozinho pelo Meu INSS. Eles NÃO entram enquanto o cliente não tiver ficha.
        ${/* F98 · o cadastro sai daqui mesmo, com o que o PAT já sabe da pessoa;
             cadastrado, o requerimento passa para "casos novos" na hora */""}
        <table class="tab" style="margin-top:8px"><tr><th>quem</th><th>CPF</th><th>o que veio do INSS</th><th></th></tr>
        ${planoPat.semCliente.map(n=>`<tr>
          <td>${esc(n.nome||"(sem nome no PAT)")}${n.dn?` <span class="meio-sub">· nasc. ${esc(n.dn.replace(/^(\d{2})(\d{2})(\d{4})$/,"$1/$2/$3"))}</span>`:""}</td>
          <td style="font-family:var(--f-mono,ui-monospace,Consolas,monospace)">${esc(fmtCpf(n.cpf))}</td>
          <td>${esc(n.beneficio||n.tipo||"—")} ${n.especie?`<span class="chip">${esc(n.especie)}</span>`:""}
            <span class="meio-sub">protocolo ${esc(n.protocolo)}${n.quem_protocolou?` · ${esc(n.quem_protocolou)}`:""}</span>
            ${n.link?`<a href="${urlOk(n.link)}" target="_blank" rel="noopener">↗</a>`:""}</td>
          <td><button class="btn-mini forte" onclick="cadastrarDoPat('${n.protocolo}')"
            title="cria a ficha com nome, CPF, nascimento, nome da mãe e celular que o PAT trouxe — e o requerimento entra como caso novo"><span aria-hidden="true">＋ Cadastrar</span><span class="sr-only">＋ cadastrar cliente</span></button></td>
        </tr>`).join("")}</table></div>` : ""}
      ${r.apuracoes ? `<div class="exig"><strong>${r.apuracoes} apuração de irregularidade.</strong>
        É o INSS revendo benefício que já paga — pode suspender, cancelar e cobrar o recebido.
        Entram marcados como urgentes.</div>` : ""}
      ${planoPat.erro ? `<div class="exig"><strong>Não vou gravar:</strong> ${esc(planoPat.erro)}</div>`
        : `<button class="novo-cli" style="width:auto;margin:12px 0 0;padding:10px 20px"
             onclick="aplicarPat()">Aplicar ${r.atualizar + r.novos + (r.movimentacoes||0)} mudança(s)</button>`}
      ${planoPat.possiveisDuplicados.length ? `<h3 class="secao">Confira antes de criar (${planoPat.possiveisDuplicados.length})</h3>
        <table class="tab"><tr><th>cliente</th><th>o que veio do INSS</th><th>o que já existe aqui</th><th>por quê</th><th></th></tr>
        ${planoPat.possiveisDuplicados.map(n=>`<tr><td>${esc(n.nome)}</td>
          <td>${esc(n.beneficio||"—")} ${n.especie?`<span class="chip">${esc(n.especie)}</span>`:""}
            <a href="${urlOk(n.link)}" target="_blank" rel="noopener">↗</a></td>
          <td>${esc(n.titulo_existente)}</td>
          <td>${n.provavel?`<span class="chip">provável</span> `:""}<span class="meio-sub">${esc(n.motivo||"")}</span></td>
          <td><button class="btn-mini" onclick="juntarAoCaso('${n.protocolo}')" title="é o mesmo — juntar"><span aria-hidden="true">Juntar</span><span class="sr-only">é o mesmo: juntar</span></button>
            <button class="btn-mini" onclick="criarMesmoAssim('${n.protocolo}')" title="é outro — criar"><span aria-hidden="true">Criar</span><span class="sr-only">é outro: criar</span></button>
            <button class="btn-mini" onclick="ignorarProtocolo('${n.protocolo}')"
              title="nem juntar, nem criar — parar de perguntar por este protocolo em toda importação">ignorar</button></td></tr>`).join("")}
        </table>` : ""}
      ${patIgnorados().length ? `<p class="meio-sub" style="margin-top:6px">${patIgnorados().length} protocolo(s)
        ignorados de vez${planoPat.ignorados_de_vez?` (${planoPat.ignorados_de_vez} escondidos nesta conferência)`:""} —
        <a href="#" onclick="event.preventDefault();limparIgnoradosPat()">limpar e voltar a perguntar</a></p>` : ""}
      ${planoPat.novos.length ? `<h3 class="secao">Casos novos (${planoPat.novos.length})</h3>
        <table class="tab"><tr><th>cliente</th><th>o quê</th><th>lista</th><th>DER</th><th></th></tr>
        ${planoPat.novos.slice(0,60).map(n=>`<tr><td>${esc(n.nome)}</td>
          <td>${esc(n.beneficio||"—")} ${n.especie?`<span class="chip">${esc(n.especie)}</span>`:""}</td>
          <td>${esc(NOME_FASE[n.lista]||n.lista)}</td><td>${n.der?fmt(n.der):"—"}</td>
          <td><a href="${urlOk(n.link)}" target="_blank" rel="noopener">abrir no PAT ↗</a></td></tr>`).join("")}
        </table>` : ""}`}
  </div>`;
}
function ligarImportarPat(){
  const inp = document.getElementById("pat-arq"); if(!inp) return;
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if(!f) return;
    try{
      arquivoPat = normalizarColeta(JSON.parse(await f.text()));
      planoPat = await montarPlanoPat(arquivoPat);
      render();
    }catch(e){ aviso("Não foi possível ler o arquivo: "+e.message); }
  };
}
async function aplicarPat(){
  if(!planoPat || planoPat.erro) return;
  // erro FORA do laço (dado com forma inesperada, por exemplo) não pode sumir
  // no console: o laço já se protege item a item, e o que sobra é isto
  try{ await aplicarPatDeVerdade(); }
  catch(e){ console.error("aplicar do PAT:", e);
            aviso("A importação parou: " + (e.message||String(e))); }
}
async function aplicarPatDeVerdade(){
  // F229 · o plano preso aqui, como no PJe: outra coleta conferida no meio troca o planoPat global
  const plano = planoPat;
  // UM ERRO NÃO PODE PARAR O LOTE. A primeira versão abortava no primeiro
  // problema — num lote de cem, isso deixa metade gravada e ninguém sabe
  // qual metade. Agora cada item responde por si, e o que falhou aparece no
  // fim, com o motivo.
  const falhas = []; let feitos = 0;
  const tentar = async (rotulo, f) => { try{ await f(); feitos++; }
    catch(e){ falhas.push(`${rotulo}: ${String(e.message||e).slice(0,120)}`); } };

  for(const a of plano.atualizar) await tentar(a.protocolo, async () => {
    const k = D.casoPorId.get(a.caso_id); if(!k) return;
    const campos = { ...a.mudancas, situacao_inss: a.situacao, ...(corpoProtocolos(k, [a.protocolo])||{}) };
    await patchCaso(k.id, campos);
    Object.assign(k, campos);
    if(a.andamento)
      await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=minimal"},
        body:JSON.stringify({caso_id:k.id, autor_id:eu.id, texto:a.andamento,
          origem:"pat", origem_id:`situacao:${a.protocolo}:${a.situacao}`})});
  });

  for(const novo of plano.novos) await tentar(novo.protocolo, async () => {
    // F590 · outra sessão (o robô, outra aba) pode ter criado o caso depois da última carga de D: confere no banco
    let [k] = await api(`/rest/v1/casos?select=*&cliente_id=eq.${novo.cliente_id}&encerrado_em=is.null&protocolos=cs.${encodeURIComponent(JSON.stringify([novo.protocolo]))}&limit=1`).catch(()=>null) || [];
    if(!k) [k] = await api(`/rest/v1/casos`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({cliente_id:novo.cliente_id, titulo:novo.nome, fase:novo.lista,
        beneficio:novo.beneficio, especie:novo.especie, der:novo.der, ...(novo.datas||{}),
        protocolos:[novo.protocolo], marcadores:novo.marcadores,
        urgente:novo.urgente, processo_link:novo.link, situacao_inss:novo.situacao})}) || [];
    if(k && !D.casoPorId.has(k.id)){ D.casos.push(k); D.casoPorId.set(k.id,k); }
    // TODO CASO IMPORTADO CONSTA EM 📣 NOVIDADES — inclusive para dizer que
    // não há comentários novos: silêncio e "ninguém olhou" eram iguais.
    // origem_id fixo por protocolo: importar de novo não duplica (índice único).
    // F40: e o que a coleta já trouxe (comentários, agendamentos) entra AGORA,
    // não "na próxima importação".
    if(k){
      const r = await ingerirDetalheNoCaso(k.id, novo.protocolo).catch(()=>({coms:0,evs:0}));
      await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=minimal"},
        body:JSON.stringify({caso_id:k.id, autor_id:eu.id, origem:"pat",
          origem_id:`importado:${novo.protocolo}`, publico:false,
          texto:`INSS · Caso importado do PAT — situação: ${novo.situacao||"—"}. ${resumoIngestao(r)}`})}).catch(()=>{});
    }
  });

  // OS COMENTÁRIOS DO INSS. É o que responde "o que mudou?" — sem eles a
  // importação avisa que algo aconteceu e não diz o quê. Nascem internos
  // (`publico:false`): nada disso atravessa para a ficha do cliente.
  for(const bl of plano.comentarios||[])
    for(const c of bl.comentarios) await tentar(`comentário ${bl.protocolo}`, () =>
      api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=minimal"},
        body:JSON.stringify({caso_id:bl.caso_id, autor_id:eu.id, texto:c.texto,
          origem:"pat", origem_id:c.origem_id, publico:false,
          ...(c.quando?{criado_em:c.quando+"T12:00:00"}:{})})}));

  for(const bloco of plano.eventos)
    for(const ev of bloco.eventos) await tentar(`perícia ${bloco.protocolo}`, async () => {
      // a outra entrega da mesma rodada (detalhes e anexos) pode já ter gravado este evento: não é falha
      await api(`/rest/v1/eventos`,{method:"POST",headers:{Prefer:"return=minimal"},
        body:JSON.stringify({caso_id:bloco.caso_id, tipo:ev.tipo, status:"agendada",
          data_hora:`${ev.data}T${ev.hora||"09:00"}:00-03:00`, local:ev.local})}).catch(e=>{ if(!ehRepetido(e)) throw e; });
      // F40: agendamento também É novidade — sem esta linha, o evento entrava
      // na aba 🩺 e a caixa 📣 ficava calada sobre ele
      await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=minimal"},
        body:JSON.stringify({caso_id:bloco.caso_id, autor_id:eu.id, origem:"pat",
          origem_id:`evento:${bloco.protocolo}:${dsa(ev.tipo)}:${ev.data}`, publico:false,
          texto:textoEvNovidade(ev)})}).catch(()=>{});
    });

  // F44 · as movimentações "só última atualização" viram novidade em 📣 —
  // origem_id com o carimbo do portal: importar a mesma coleta duas vezes
  // não duplica (o plano já filtra pelo banco, e o índice único segura o resto)
  for(const at of (plano.atualizacoes||[])) await tentar(`movimentação ${at.protocolo}`, () =>
    api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=minimal"},
      body:JSON.stringify({caso_id:at.caso_id, autor_id:eu.id, origem:"pat",
        origem_id:`atualizacao:${at.protocolo}:${String(at.ts).replace(/\D/g,"")}`, publico:false,
        texto:`INSS · Movimentação no protocolo ${at.protocolo}${at.situacao?` — situação: ${at.situacao}`:""} (portal atualizado em ${at.ts}).`})}));

  // F192 · exigência sem prazo anotado ganha o prazo contado da data do ato;
  // o prazo anotado à mão (ou o de uma importação anterior) não é tocado
  for(const det of ((arquivoPat&&arquivoPat.detalhes)||[])){
    if(!(det.em_exigencia || det.situacao==="Em exigência")) continue;
    const p = digitos(det.protocolo);
    const doProt = p ? D.casos.filter(x=>(x.protocolos||[]).some(y=>digitos(y)===p)) : [];
    const k = [...doProt.filter(x=>x.fase!=="encerrado"), ...doProt.filter(x=>x.fase==="encerrado")].find(x=>!x.exigencia_prazo);   // F982 · o caso aberto primeiro
    const ato = k && atoDaExigencia(det);
    if(!ato) continue;
    const prazo = prazoDaExigencia(ato.data);
    // teste 11.88, DAD-04: o texto do PAT vem com HTML, o nome e o CPF do cliente; a placa e o conector leem esta coluna
    const nome = ((D.cliPorId.get(k.cliente_id)||{}).nome||"").trim();
    const txt = limparHtmlPat(ato.texto).replace(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/g, "[CPF]")
      .replace(nome.length>4 ? new RegExp(nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi") : /$^/, "[cliente]");
    const desc = `${txt?txt.slice(0,240)+" · ":""}prazo estimado: 30 dias do ato de ${fmt(ato.data)} no PAT (a ciência não vem do portal)`;
    await tentar(`prazo da exigência ${p}`, async () => {
      await patchCaso(k.id, {exigencia_prazo:prazo, exigencia_descricao:desc});
      k.exigencia_prazo = prazo; k.exigencia_descricao = desc;
    });
  }

  // F184 · os anexos que a extensão guardou no bucket (todos, inclusive os
  // médicos — continuam internos) entram no caso do protocolo, com o texto
  let docsPat = 0;
  if(plano.coleta_id) try{
    const [c] = await api(`/rest/v1/coletas?select=dados,criado_em&id=eq.${plano.coleta_id}`) || [];
    const docs = [], telas = new Map();
    const linhas = new Map(((c&&c.dados&&c.dados.lista)||[]).map(t=>[soDig(t.protocolo), t]));
    for(const det of ((c&&c.dados&&c.dados.detalhes)||[])){
      const p = String(det.protocolo||"").replace(/\D/g,"");
      const k = p && D.casos.find(x=>(x.protocolos||[]).some(y=>String(y).replace(/\D/g,"")===p));
      if(!k) continue;
      docsDoMovimento(docs, k, "pat", det.arquivos, null);
      // F374 · a tela do PAT do protocolo, para a aba INSS
      if(det.status || det.comentarios) telas.set(k, {...(telas.get(k)||k.pat||{}), [p]: blocoPat(det, linhas.get(p), c.criado_em)});
    }
    for(const [k, pat] of telas) await tentar(`tela do PAT ${k.id}`, async () => { await patchCaso(k.id, {pat}); k.pat = pat; });
    docsPat = await gravarDocsDaColeta(docs);
  }catch(e){ falhas.push(`anexos do INSS: ${String(e.message||e).slice(0,120)}`); }

  // a coleta usada sai da fila: a mesma não pode ser oferecida duas vezes
  if(plano.coleta_id)
    await api(`/rest/v1/coletas?id=eq.${plano.coleta_id}`,{method:"PATCH",
      headers:{Prefer:"return=minimal"},
      body:JSON.stringify({aplicada_em:new Date().toISOString()})}).catch(()=>{});
  if(planoPat===plano) planoPat = null;
  await buscarColetas();
  await recarregarDaColeta();
  marcarEtapasVelhas(casosDoPlanoPat(plano)).catch(()=>{});   // F236 · só a marca para o portal
  if(!falhas.length) return aviso(`✔ ${feitos} gravação(ões)${docsPat?` · ${docsPat} anexo(s) do INSS (o texto é lido em seguida)`:""}`);
  aviso(recadoDeFalhas(feitos, falhas));
  console.warn("falhas da importação:", falhas);
}

// os possíveis duplicados só entram quando você manda, um por um
async function criarMesmoAssim(protocolo){
  const n = (planoPat.possiveisDuplicados||[]).find(x=>x.protocolo===protocolo); if(!n) return;
  try{
    const [k] = await api(`/rest/v1/casos`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({cliente_id:n.cliente_id, titulo:n.nome, fase:n.lista,
        beneficio:n.beneficio, especie:n.especie, der:n.der, ...(n.datas||{}), protocolos:[n.protocolo],
        marcadores:n.marcadores, urgente:n.urgente, processo_link:n.link,
        situacao_inss:n.situacao})}) || [];
    if(k){ D.casos.push(k); D.casoPorId.set(k.id,k); }
    // F40: caso criado da conferência também recebe já o que a coleta trouxe
    if(k){
      const r = await ingerirDetalheNoCaso(k.id, n.protocolo).catch(()=>({coms:0,evs:0}));
      const [nv]=await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"},
        body:JSON.stringify({caso_id:k.id, autor_id:eu.id, origem:"pat",
          origem_id:`importado:${n.protocolo}`, publico:false,
          texto:`INSS · Caso importado do PAT — situação: ${n.situacao||"—"}. ${resumoIngestao(r)}`})}).catch(()=>[])||[];
      novidadeNaMemoria([nv]);
    }
    planoPat.possiveisDuplicados = planoPat.possiveisDuplicados.filter(x=>x.protocolo!==protocolo);
    aviso("Caso criado"); render();
  }catch(e){ aviso("Não deu: "+e.message); }
}

// juntar o protocolo do PAT a um caso que já existe — o caminho certo quando
// o caso é o mesmo e só faltava o número anotado
// JUNTAR EM LOTE, SÓ OS PROVÁVEIS. Sessenta e cinco decisões na mão é
// trabalho que ninguém faz duas vezes, e a maioria é a mesma coisa escrita de
// dois jeitos. O lote age exatamente sobre o que a tabela marcou como
// provável, com o motivo à vista — os duvidosos continuam um a um.
//
// Juntar é acrescentar: o protocolo entra no caso que já existe, e campo
// preenchido à mão não é sobrescrito. Não apaga caso, não move de lista.
async function juntarProvaveis(){
  const alvos = (planoPat && planoPat.possiveisDuplicados || []).filter(x=>x.provavel);
  if(!alvos.length) return;
  let feitos = 0; const falhas = [];
  for(const n of alvos){
    try{ await juntarUm(n); feitos++; }
    catch(e){ falhas.push(`${n.protocolo}: ${String(e.message||e).slice(0,80)}`); }
  }
  render();
  aviso(falhas.length ? recadoDeFalhas(feitos, falhas) : `✔ ${feitos} protocolo(s) juntados`);
  if(falhas.length) console.warn("falhas ao juntar:", falhas);
}

// ── F40 · TUDO da importação passa por 📣 Novidades ──────────────────────
// A regra (pedido do Paulo, 17.08): nada do que chega de importação entra
// calado. Faltavam três portas: o "é o mesmo — juntar" e o "é outro — criar"
// deixavam os comentários e agendamentos do protocolo para "a próxima
// importação" (o julgamento agendado sumia até lá), e o agendamento gravava
// o evento na aba 🩺 sem linha em 📣.
function novidadeNaMemoria(rows){
  const novas = (rows||[]).filter(a=>a && a.id);
  for(const a of novas){ a.andamentos_lidos = a.andamentos_lidos||[]; (D.novid=D.novid||[]).unshift(a); }
  if(novas.length) montarSidebar();
}
// o texto da novidade de um agendamento, com concordância pelo tipo
const textoEvNovidade = ev =>
  `📅 ${ev.tipo} agendad${evFem(ev.tipo)?"a":"o"} no INSS para ${fmt(ev.data)}`+
  `${ev.hora?` às ${ev.hora}`:""}${ev.local?` — ${ev.local}`:""}.`;
// ingere AGORA os comentários e agendamentos que a coleta trouxe para um
// protocolo recém-ligado a um caso (juntado ou criado). O "já está na ficha"
// vem do banco na hora, como no plano da importação.
async function ingerirDetalheNoCaso(casoId, proto){
  const p = digitos(proto);
  const det = ((arquivoPat&&arquivoPat.detalhes)||[]).find(d=>digitos(d.protocolo)===p);
  if(!det) return {coms:0, evs:0};
  const [jaAnds, jaEvs] = await Promise.all([
    api(`/rest/v1/andamentos?caso_id=eq.${casoId}&origem_id=not.is.null&select=origem_id`).catch(()=>[]),
    api(`/rest/v1/eventos?caso_id=eq.${casoId}&select=tipo,data_hora`).catch(()=>[])]);
  const coms = comentariosNovos(det, jaAnds||[]);
  const evs  = eventosNovos(det, evsComSinonimo(jaEvs), hoje());   // F236 · "Perícia" = "Perícia médica"
  const novas=[];
  for(const c of coms){
    const [a]=await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({caso_id:casoId, autor_id:eu.id, texto:c.texto, origem:"pat",
        origem_id:c.origem_id, publico:false,
        ...(c.quando?{criado_em:c.quando+"T12:00:00"}:{})})}).catch(()=>[])||[];
    if(a) novas.push(a);
  }
  for(const ev of evs){
    await api(`/rest/v1/eventos`,{method:"POST",headers:{Prefer:"return=minimal"},
      body:JSON.stringify({caso_id:casoId, tipo:ev.tipo, status:"agendada",
        data_hora:`${ev.data}T${ev.hora||"09:00"}:00-03:00`, local:ev.local})}).catch(()=>{});
    const [a]=await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"},
      body:JSON.stringify({caso_id:casoId, autor_id:eu.id, origem:"pat",
        origem_id:`evento:${p}:${dsa(ev.tipo)}:${ev.data}`, publico:false,
        texto:textoEvNovidade(ev)})}).catch(()=>[])||[];
    if(a) novas.push(a);
  }
  novidadeNaMemoria(novas);
  return {coms:coms.length, evs:evs.length};
}
const resumoIngestao = r => (r.coms||r.evs)
  ? `${r.coms?`${r.coms} comentário(s)`:""}${r.coms&&r.evs?" e ":""}${r.evs?`${r.evs} agendamento(s)`:""} já entraram em 📣 Novidades.`
  : `Sem comentários do portal para este protocolo por enquanto.`;

// o miolo de juntar, sem aviso nem redesenho: serve ao clique e ao lote
async function juntarUm(n){
  const k = D.casoPorId.get(n.caso_id); if(!k) return;
  const campos = { ...(corpoProtocolos(k, [n.protocolo])||{}), situacao_inss:n.situacao,
    processo_link:n.link, ...(k.der||!n.der?{}:{der:n.der}), ...Object.fromEntries(Object.entries(n.datas||{}).filter(([c])=>!k[c])), ...(k.especie?{}:{especie:n.especie}) };
  await patchCaso(k.id, campos);
  Object.assign(k, campos);
  // F40: o que a coleta trouxe deste protocolo entra AGORA (e passa por 📣)
  const r = await ingerirDetalheNoCaso(k.id, n.protocolo).catch(()=>({coms:0,evs:0}));
  // o caso juntado também consta em 📣 Novidades — mesmo sem comentário novo,
  // "conferido e nada mudou" é informação. origem_id por protocolo: não duplica.
  const [nv]=await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"},
    body:JSON.stringify({caso_id:k.id, autor_id:eu.id, origem:"pat",
      origem_id:`importado:${n.protocolo}`, publico:false,
      texto:`INSS · Protocolo ${n.protocolo} juntado a este caso pela importação do PAT — situação: ${n.situacao||"—"}. ${resumoIngestao(r)}`})}).catch(()=>[])||[];
  novidadeNaMemoria([nv]);
  planoPat.possiveisDuplicados = planoPat.possiveisDuplicados.filter(x=>x.protocolo!==n.protocolo);
  if(planoPat.resumo){
    planoPat.resumo.possiveis_duplicados = planoPat.possiveisDuplicados.length;
    planoPat.resumo.provaveis = planoPat.possiveisDuplicados.filter(x=>x.provavel).length;
  }
}

async function juntarAoCaso(protocolo){
  const n = (planoPat.possiveisDuplicados||[]).find(x=>x.protocolo===protocolo); if(!n) return;
  try{
    await juntarUm(n);
    aviso("Protocolo juntado ao caso que já existia"); render();
  }catch(e){ aviso("Não deu: "+e.message); }
}


// ── coluna do meio ────────────────────────────────────────────────────────
// A LINHA MOSTRA O NOME E AS DATAS. Só isso.
//
// Benefício, espécie, marcadores e fase saíram: são o assunto do caso, e o
// lugar deles é a ficha. Aqui a pergunta é outra — "de quem eu preciso cuidar,
// e quando?". Tudo que não responde a isso é atravessador entre o olho e o
// nome.
//
// A REGRA DA DATA: ela sai SEMPRE dos casos que estão nesta lista, nunca do
// acervo inteiro do cliente. Quem tem um caso no INSS e outro no Judicial, ao
// ser visto na lista do INSS, mostra o lembrete DO INSS — o do Judicial não
// diz nada sobre o trabalho de agora, e ainda faria a lista parecer atrasada
// sem estar. Quem garante isso é o `ks`: o grupoClientes entrega só os casos
// da lista aberta, e nada aqui dentro olha para fora dele.
function cartaoCliente(cli, casosMostrar){
  const ks = casosMostrar || (D.casosDoCliente.get(cli.id)||[]).filter(k=>k.fase!=="encerrado");
  const resp = [...new Set(ks.flatMap(k=>D.atrDoCaso.get(k.id)||[]))].map(id=>D.colPorId.get(id)).filter(Boolean);
  const prazoMin = ks.filter(k=>!PZ_SO_TODO || prazoDoTodo(k)).map(k=>k.prazo).filter(Boolean).sort()[0];   // F857 · na transição só o "Concluir em" do To Do
  // o lembrete mais próximo pode vir do prazo do caso ou de uma TAREFA de
  // comentário — e quem tem esse lembrete na mão aparece ao lado da data
  const tAb = ks.flatMap(k=>D.tarefasPorCaso.get(k.id)||[]);
  let dataProx = prazoMin || null, quemProx = [];
  if(tAb.length && !PZ_SO_TODO){   // F857 · na transição a data da linha é só a do To Do (casos.prazo)
    const dmin = tAb.map(t=>t.lembrar_em).sort()[0];
    if(!dataProx || dmin <= dataProx){
      dataProx = dmin;
      quemProx = [...new Set(tAb.filter(t=>t.lembrar_em===dmin).map(t=>t.colaborador_id))]
        .map(id=>D.colPorId.get(id)).filter(Boolean);
    }
  }
  // perícia e audiência são data marcada com hora e lugar: não se descobre
  // no dia, então vive na lista ao lado do lembrete
  const evFut = D.eventos
    .filter(e=>ks.some(k=>k.id===e.caso_id) && e.status==="agendada" && dataSP(e.data_hora)>=hoje())
    .sort((a,b)=>a.data_hora<b.data_hora?-1:1)[0];
  const imp = ks.some(k=>k.importante);
  const motivo = (ks.find(x=>x.prazo===dataProx)||{}).lembrar_motivo;
  const exig = ks.map(chipExig).filter(Boolean).join("");
  const dcb = ks.map(chipDcb).filter(Boolean).join("");
  // o porquê da data continua a um passe de mouse — sem ocupar a linha
  const dica = [dataProx?`lembrete em ${fmt(dataProx)}`:"", motivo,
                quemProx.length?`com ${quemProx.map(c=>c.nome).join(", ")}`:""]
               .filter(Boolean).join(" · ");
  // DE QUE LISTA o cliente vem — como o To Do escreve debaixo do nome. Só
  // nas visões que misturam listas (Meu Dia, Planejado, Importante, busca):
  // dentro de uma fase, repetir o nome dela em cada cartão seria eco. Quando
  // o cliente tem casos em mais de uma lista, mostra a do caso que deu a
  // data, e as demais ficam no title.
  const kData = ks.find(x=>x.prazo===dataProx) || ks[0];
  const listas = [...new Set(ks.map(k=>listaDe(k)).filter(x=>x&&x!=="—"))];
  const orig = (!String(visao).startsWith("fase:") && listas.length)
    ? (l=>{ const i=l.indexOf(" "), em=i>0?l.slice(0,i):"", ic=em&&svgIc(em,13);
        // F138 · o nome da lista é rótulo, não número: letra de texto e o
        // mesmo ícone desenhado do menu lateral no lugar do emoji
        return `<span class="orig" title="${esc(listas.join(" · "))}">${ic||""}${
          esc(ic?l.slice(i+1):l)}${listas.length>1?` +${listas.length-1}`:""}</span>`; })(
        kData&&listaDe(kData)!=="—"?listaDe(kData):listas[0])
    : "";
  // como no To Do: o nome em cima, e embaixo — miúdo e cinza — a data. Nada
  // de coluna de datas à esquerda: a lista que o escritório já usa todo dia
  // põe o prazo debaixo do título, e mudar isso custaria releitura sem ganho.
  // semáforo do prazo (espec. 6.3): vencido/hoje em vermelho, até 15 dias
  // em laranja, com folga em verde — o chip fraco no lugar da data solta
  const em15 = (()=>{ const d=new Date(hoje()+"T12:00:00"); d.setDate(d.getDate()+15);
                      return d.toLocaleDateString("sv"); })();
  const corPrazo = dataProx ? (dataProx<=hoje()?"vermelho":dataProx<=em15?"laranja":"verde") : "";
  // F138 · a DATA abre a linha: é ela que organiza o Planejado e o Meu Dia,
  // e no fim da linha era a primeira coisa que a coluna estreita cortava
  const meta = [
    dataProx?`<span class="chip ${corPrazo}"
        ${dica?`title="${esc(dica)}"`:""}>${esc(dataRelativa(dataProx))}</span>`:"",
    evFut?`<span class="dt ev" title="${esc(evFut.tipo)}${evFut.local?" — "+esc(evFut.local):""}">${
      esc(evFut.tipo.split(" ")[0])} ${(d=>d.slice(0,4)===hoje().slice(0,4)?fmt(d).slice(0,5):fmt(d))(dataSP(evFut.data_hora))} ${horaSP(evFut.data_hora)}</span>`:"",
    orig,
    // F857 · movido no CRM e ainda não no To Do: o selo lembra de igualar o To Do à mão até 31/12
    ks.some(movidoNoCrm)?`<span class="chip" title="Movido no CRM; o To Do ainda está na lista antiga">Movido</span>`:"",
    exig, dcb,
    // cliente em atendimento (cadastro sem caso): a linha diz o que ele está
    // buscando, senão o cartão apareceria mudo na lista 🙋 Escritório
    (()=>{ if(ks.length) return "";
      const cp = cli.campos||{};
      const pcs = (cp.precasos||[]).filter(p=>!p.so_lembrete);
      if(!pcs.length && !(cp.atendimento||[]).length && !cp.especie && !(cp.docs_pedidos||[]).length) return "";
      const pend = (cp.docs_pedidos||[]).flatMap(p=>p.itens||[]).filter(i=>!i.entregue).length;
      // F93 · a data de entrega mais antiga entre os pendentes pinta o chip
      const ate = (cp.docs_pedidos||[]).filter(p=>p.ate && (p.itens||[]).some(i=>!i.entregue))
        .map(p=>p.ate).sort()[0];
      const rot = pcs.length ? (pcs[0].especie||"em formação")+(pcs.length>1?` +${pcs.length-1}`:"")
                : cp.especie ? cp.especie : "em atendimento";
      return `<span class="chip laranja" title="pré-caso em formação — ainda não virou caso">${esc(rot)}</span>`
        + (pend?`<span class="dt${ate&&ate<hoje()?" venc":""}" title="documentos pedidos e ainda não entregues${ate?` — entrega até ${fmt(ate)}`:""}">${pend} doc(s)${
            ate?(ate<hoje()?` · venceu ${fmt(ate).slice(0,5)}`:` · até ${fmt(ate).slice(0,5)}`):""}</span>`:"");
    })(),
  ].filter(Boolean);
  // F147 · NO VISUAL NOVO, TODA LISTA USA A LINHA DA AGENDA (pedido do Paulo,
  // 27.09.2026): data, cliente com o que é, selos, quem está com o caso, a
  // estrela e o fogo, na mesma coluna do Planejado e do Meu Dia
  if(temaV10()){
    const hj = hoje();
    // F236 · a linha diz o próximo passo com a data: o item mais cedo da agenda destes casos (prazo,
    // tarefa, prazo do tribunal, recurso, exigência, perícia), e não só o prazo fatal
    const prox = ks.map(k=>agendaPorCaso().get(k.id)).filter(Boolean).sort((a,b)=>a.data<b.data?-1:a.data>b.data?1:0)[0];
    if(prox && !PZ_SO_TODO && (!dataProx || prox.data<=dataProx)){ dataProx = prox.data; quemProx = prox.quem||[]; }
    const pDia = prox && prox.data===dataProx ? prox : null;
    const kP = (pDia && pDia.k) || kData;
    // F236 · o prazo do tribunal mais próximo e a fila do TRF3 (com a data da consulta) ficam à vista mesmo
    // quando o próximo passo é outro
    const pTrib = PZ_SO_TODO ? null : ks.flatMap(k=>(k.prazos_tribunal||[]).map(p=>({d:dataDoPrazo(p), s:ROT_PRAZO[p.sistema]||p.sistema||"tribunal", k})))   // F857 · na transição, sem o aviso do PJe
      .filter(x=>x.d && x.d!==x.k.prazo).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0)[0];
    const fila = ks.map(k=>k.fase==="judicial" && k.trf3 && k.trf3.ordem ? k.trf3 : null).filter(Boolean)[0];
    const selos = [
      pDia ? (pDia.fatal ? `<span class="ag-fatal">Prazo fatal</span>` : pDia.selo && !pDia.ev ? `<span class="${pDia.prazo?"ag-prazo":"ag-tipo"}">${esc(pDia.selo)}</span>` : "")
        : prazoMin && dataProx===prazoMin && !PZ_SO_TODO ? `<span class="ag-fatal">Prazo fatal</span>` : "",
      evFut && !(pDia && pDia.ev && pDia.ev.id===evFut.id) ? `<span class="ag-tipo" title="${esc(evFut.tipo)}${evFut.local?" — "+esc(evFut.local):""}">${esc(evFut.tipo.split(" ")[0])} ${fmtBarra(dataSP(evFut.data_hora)).slice(0,5)} ${horaSP(evFut.data_hora)}</span>` : "",
      pTrib && !(pDia && pDia.prazo && pDia.data===pTrib.d) ? `<span class="ag-prazo" title="prazo do tribunal">Prazo ${esc(pTrib.s)} ${pTrib.d.slice(8,10)}/${pTrib.d.slice(5,7)}</span>` : "",
      fila ? `<span class="ag-tipo" title="posição na ordem de julgamento do TRF3, na data da consulta">Fila ${fila.ordem}º${fila.consultado_em?` em ${esc(fmtBarra(fila.consultado_em).slice(0,5))}`:""}</span>` : "",
      exig, dcb,
      ks.length===1 && ehPreCaso(ks[0]) ? `<span class="ag-tipo pre-caso" title="pré-caso: ainda não virou caso">Pré-caso · ${esc(passoDoPreCaso(ks[0]))}</span>` : "",   // F867 · o pré-caso segue identificado
      ks.some(k=>k.acompanhamento==="manual") ? `<span class="ag-tipo lc-manual" title="checagem manual: a equipe abre o portal e confere (lista 🔎 Checagem manual)">Manual</span>` : "",   // F873 · volta à linha enxuta (Paulo, 29.11.2026)
    ].join("");
    const quem = [...quemProx, ...resp.filter(c=>!quemProx.includes(c))].slice(0,2);
    const dTxt = !dataProx ? "" : dataProx===hj ? "hoje" : `${dataProx.slice(8,10)}/${dataProx.slice(5,7)}${dataProx.slice(0,4)!==hj.slice(0,4)?"/"+dataProx.slice(2,4):""}`;
    return `<div class="cartao ag-linha ag-enxuta${ks.some(k=>k.urgente)?" urg":""}" data-cli="${cli.id}" data-casos="${ks.map(k=>k.id).join(",")}"${ks.length===1 && ehPreCaso(ks[0]) ? ` data-pc="${esc((ks[0].precaso||{}).id||ks[0].id)}"` : ""}>
    <span class="ag-data${!dataProx?"":dataProx<hj?" venc":dataProx===hj?" hoje":""}"${dica?` title="${esc(dica)}"`:""}>${dTxt}</span>
    <div class="ag-txt"><b>${esc(cli.nome)}</b>${seloContato(cli)}${/* teste 11.88, TRI-03: na coluna estreita os selos somem e dois pré-casos
      do mesmo cliente ficavam iguais; a espécie do pré-caso vai junto do nome */ ks.length===1 && ehPreCaso(ks[0])
      ? `<span class="ag-pc-esp"> · ${esc(ks[0].beneficio || (ks[0].precaso||{}).especie || "benefício a definir")}</span>` : ""}${kP&&kP.especie?`<span class="ag-ben">${esc(kP.especie)}</span>`:""}</div>
    <span class="ag-selos">${selos}</span>
    <span class="avatares" data-equipe="${cli.id}" title="atribuições — clique para editar">${quem.map(c=>
      `<span class="avatar mini" style="background:${c.cor}" title="${esc(c.nome)}">${esc(c.inicial)}</span>`).join("")}</span>
    <span class="ag-slot"></span>
    <span class="acoes">${ks[0]?`
      <button class="acao-card ${imp?"on":""}" title="Importante" data-estrela="${ks[0].id}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z"/></svg></button>`:estrelaDaLinha(null, null, cli)}</span>
  </div>`;
  }
  // O círculo de "concluir" saiu. No To Do ele conclui a tarefa; aqui não
  // concluía nada — clicar nele só abria a ficha, como em qualquer ponto da
  // linha. Era um convite falso, e ocupava a primeira coisa que o olho
  // encontra. Sem ele, todos os nomes começam na mesma coluna.
  return `<div class="cartao" data-cli="${cli.id}">
    ${/* F684 · o círculo de concluir por hoje saiu da linha (pedido do Paulo, 23.11.2026); fica no ⋯ do caso e na linha estendida */""}
    ${/* F22 · quem está com o caso, visível sem abrir: uma fita na borda
         esquerda com a cor de cada colaborador atribuído (até três). O
         avatar da direita continua; a fita é o que o olho varre na lista. */""}
    ${resp.length?`<span class="atr-fita" title="${esc(resp.map(c=>c.nome).join(", "))}">${
      resp.slice(0,3).map(c=>`<i style="background:${c.cor}"></i>`).join("")}</span>`:""}
    <div class="info">
      ${/* o 🔥 aparecia duas vezes na mesma linha: ao lado do nome e no botão
             de ação, que já fica aceso quando o caso é urgente */""}
      ${/* F147 · o #CPF saiu das listas (pedido do Paulo): a busca continua achando por ele */""}
      <div class="nome">${esc(cli.nome)}${seloContato(cli)}</div>
      ${meta.length?`<div class="meta">${meta.join('<span class="pt">·</span>')}</div>`:""}
    </div>
    ${quemProx.filter(c=>!resp.includes(c)).map(c=>`<span class="avatar mini quem-prazo" style="background:${c.cor}"
      title="${esc(c.nome)} — tarefa para ${fmt(dataProx)}">${esc(c.inicial)}</span>`).join("")}
    <div class="avatares" data-equipe="${cli.id}" title="atribuições — clique para editar">${resp.map(c=>`<span class="avatar mini" style="background:${c.cor}" title="${esc(c.nome)}">${esc(c.inicial)}</span>`).join("")||`<span class="avatar mini vazio">＋</span>`}</div>
    ${/* os três só aparecem no hover ou pelo teclado — quando estão LIGADOS
         ficam sempre visíveis, porque aí carregam informação */""}
    <span class="acoes">
      <button class="acao-card fogo ${ks.some(k=>k.urgente)?"on":""}" title="Urgente" data-fogo="${ks[0]?ks[0].id:""}"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5c.4 2.6-1 4.1-2.3 5.6C8.4 10.6 7.5 12.1 7.5 14a4.5 4.5 0 0 0 9 0c0-1.6-.7-3-1.7-4.2-.2 1.1-.8 2-1.8 2.5.6-2.6-.1-5.6-1-8.8Z"/></svg></button>
      ${/* o fill vem do CSS (.acao-card.on svg), não de um atributo: gravado
             no HTML ele congelava na primeira pintura, e clicar na estrela
             trocava a cor sem nunca preencher o desenho */""}
      <button class="acao-card ${imp?"on":""}" title="Importante" data-estrela="${ks[0]?ks[0].id:""}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3.3 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.5l5.9-.8L12 3.3Z"/></svg></button>
    </span>
  </div>`;
}

// A data como o To Do escreve: "Hoje", "Amanhã", e o resto com o dia da
// semana na frente ("sex, 07.08"). Dizer o dia da semana poupa a conta de
// cabeça que todo mundo faz para saber se dá tempo.
const SIGLA_DIA = ["dom","seg","ter","qua","qui","sex","sáb"];
function diaDaSemana(iso){
  const d = new Date(iso + "T12:00:00");
  return isNaN(d) ? "" : SIGLA_DIA[d.getDay()];
}
function dataRelativa(iso){
  if(!iso) return "";
  // maisDias() pula para o próximo dia ÚTIL — na sexta, "amanhã" viraria
  // segunda e a etiqueta mentiria. Aqui a conta é de calendário mesmo.
  const dia = n => { const d = new Date(hoje()+"T12:00:00"); d.setDate(d.getDate()+n);
                     return d.toLocaleDateString("sv"); };
  if(iso === hoje()) return "Hoje";
  if(iso === dia(1)) return "Amanhã";
  if(iso === dia(-1)) return "Ontem";
  // F236 · com o ano quando não é o deste ano: numa linha do tempo de dois anos, "sex, 10.10" de 2025 parecia posterior à RPV de outubro
  return `${diaDaSemana(iso)}, ${iso.slice(0,4)===hoje().slice(0,4) ? fmt(iso).slice(0,5) : fmt(iso)}`;
}

// EM EXIGÊNCIA POR DOIS CAMINHOS. `exigencia_prazo` é o que o escritório
// anota à mão, com a data-limite. `situacao_inss` é o que o PAT devolve —
// e chega antes, porque vem do sistema deles. Olhar só o primeiro deixava
// de fora justamente as exigências recém-descobertas pela importação, que
// são as que ainda ninguém viu.
const emExigencia = k => !!(k && (k.exigencia_prazo || k.situacao_inss === "Em exigência"));
let soExigencia = false;                 // o filtro da lista INSS

function grupoClientes(casosSel){
  const porCli = new Map();
  // F226 · cada pré-caso é um cartão próprio (D1 do docs/PRE-CASOS.md): o mesmo
  // cliente buscando dois benefícios aparece duas vezes no 🙋 Escritório
  casosSel.forEach(k=>{ const ch = ehPreCaso(k) ? k.id : k.cliente_id;
                        if(!porCli.has(ch)) porCli.set(ch,[]);
                        porCli.get(ch).push(k); });
  let pares = [...porCli].map(([,ks])=>[D.cliPorId.get(ks[0].cliente_id),ks]).filter(p=>p[0]);
  const ord = document.getElementById("ordem").value;
  if(ord==="alfa") pares.sort((a,b)=>a[0].nome.localeCompare(b[0].nome,"pt"));
  else if(ord==="imp") pares.sort((a,b)=>{ const pa=dataQueCobra(a[1]), pb=dataQueCobra(b[1]);
    return (b[1].some(k=>k.importante)?1:0)-(a[1].some(k=>k.importante)?1:0) || (pa<pb?-1:pa>pb?1:0); });
  // F236 · "Data mais próxima" é a data que cobra, da mesma conta da agenda (prazo fatal, tarefa,
  // prazo do tribunal, recurso, exigência, perícia), e não só o prazo fatal do caso
  else pares.sort((a,b)=>{ const pa=dataQueCobra(a[1]), pb=dataQueCobra(b[1]); return pa<pb?-1:pa>pb?1:0; });
  // 🔥 urgentes sempre no topo, independente da ordenação escolhida
  pares.sort((a,b)=>(b[1].some(k=>k.urgente)?1:0)-(a[1].some(k=>k.urgente)?1:0));
  return pares;
}

// F438 · pedido do Paulo de 08.11.2026: o clique da linha continua abrindo a ficha, e o mouse parado em cima mostra a
// última anotação da equipe nos casos da linha. O texto não vem na carga inicial: busca-se no primeiro hover e guarda-se
const _ultAnot = new Map();
function ultAnotDe(ids){
  const ch = ids;
  if(!_ultAnot.has(ch)) _ultAnot.set(ch, api(`/rest/v1/andamentos?select=texto,criado_em,autor_id&caso_id=in.(${ids})&origem=not.in.(${[...new Set([...ORIGENS_ROBO, ...ORIGENS_OFICIAIS])].join(",")})&excluir=not.is.true&order=criado_em.desc&limit=1`)
    .then(r=>(r||[])[0]||null).catch(()=>{ _ultAnot.delete(ch); return null; }));
  return _ultAnot.get(ch);
}
async function mostrarUltAnot(el){
  const a = await ultAnotDe(el.dataset.casos);
  if(!el.matches(":hover") || !document.body.contains(el)) return;
  let p = document.getElementById("ult-anot");
  if(!p){ p = document.createElement("div"); p.id = "ult-anot"; p.setAttribute("role","tooltip"); document.body.appendChild(p); }
  const de = a && D.colPorId.get(a.autor_id);
  p.innerHTML = a ? `<div class="ua-cab">Última anotação · ${esc(de?de.nome.split(" ")[0]:"equipe")}, ${esc(fmtBarra(dataSP(a.criado_em)))}</div><div class="ua-txt">${esc((a.texto||"").slice(0,1000))}</div>`
    : `<div class="ua-cab">Sem anotação da equipe nestes casos.</div>`;
  const r = el.getBoundingClientRect(), alto = p.offsetHeight || 140, baixo = r.bottom + 6 + alto < innerHeight;
  p.style.left = Math.max(8, Math.min(r.left + 40, innerWidth - 448)) + "px";
  p.style.top = (baixo ? r.bottom + 6 : Math.max(8, r.top - 6 - alto)) + "px";
  p.classList.add("on");
}
const esconderUltAnot = () => { const p = document.getElementById("ult-anot"); if(p) p.classList.remove("on"); };
// F455 · A LINHA QUE SE ESTENDE (artefato v6 aprovado pelo Paulo em 08.11.2026, https://claude.ai/artifact/NhCc6NThwFdMz6GeBXBsL8)
// O clique na linha das listas abre, logo abaixo do nome, a última anotação da equipe, o CPF, a senha do Meu INSS e o
// WhatsApp para copiar e abrir, e Abrir, Anotar, Reagendar e Concluir; o segundo clique recolhe. Ctrl+clique abre a ficha.
// Cada mudança tem Desfazer de 30 s. No navegador automatizado a linha abre a ficha, como as provas antigas esperam,
// salvo com crm_ext_linha = 1.
const extLigada = () => podeGravarCaso() && (!navigator.webdriver || (()=>{ try{ return localStorage.getItem("crm_ext_linha")==="1"; }catch(e){ return false; } })());
const abrirDaLinha = el => el.dataset.pc ? abrirPreCasoDe(el.dataset.cli, el.dataset.pc) : abrirFicha(el.dataset.cli);   // F227 · o pré-caso abre o atendimento
let _ext = null;   // {ch, painel, txt}: a extensão aberta, para reabrir depois do render
function itemDaLinha(el){
  const it = el.dataset.sel && _agIt.get(el.dataset.sel);
  if(it && it.k) return it;
  // a linha das listas do escritório (cartaoCliente) não tem item: vale o caso da data
  const ks = (el.dataset.casos||"").split(",").map(id=>D.casoPorId.get(id)).filter(Boolean);
  return itemDoCaso(ks.find(x=>x.prazo) || ks[0]);
}
function fecharExt(){
  document.querySelectorAll(".ag-ext").forEach(x=>x.remove());
  document.querySelectorAll(".cartao.ext-on").forEach(x=>{ x.classList.remove("ext-on"); x.removeAttribute("aria-expanded"); });
}
function alternarExt(el){
  const aberta = el.classList.contains("ext-on");
  fecharExt(); _ext = null;
  if(aberta) return;
  const it = itemDaLinha(el); if(!it) return abrirDaLinha(el);
  _ext = {ch:chaveSel(el), painel:"", txt:""};
  montarExt(el, it);
}
function reabrirExt(){
  if(!_ext) return;
  const el = [...document.querySelectorAll(".cartao[data-cli]")].find(x=>chaveSel(x)===_ext.ch);
  const it = el && itemDaLinha(el);
  if(!it){ _ext = null; return; }
  montarExt(el, it);
}
function montarExt(el, it){
  const {k, cli} = it, x = document.createElement("div");
  const atr = D.atrDoCaso.get(k.id)||[], resp = atr.map(id=>D.colPorId.get(id)).filter(Boolean);
  x.className = "ag-ext"; x._it = it; x._el = el; x._atual = atr[0] || "";
  x.innerHTML = `<div class="ae-topo"><span class="ae-quem"><span class="ae-resp">${resp.length ? "Com "+esc(resp.map(c=>c.nome.split(" ")[0]).join(", ")) : "Sem responsável"}</span>${
      it.selo==="Prazo do Microsoft To Do" && prazoDoTodo(k) ? `<span class="ae-todo">Prazo do Microsoft To Do · última anotação do caso</span>` : ""}</span>
    <span class="ae-cop">${cli && cli.cpf ? `<span class="cop" data-cop="${esc(cli.cpf)}" data-cop-msg="CPF copiado" title="Copiar o CPF">CPF ${esc(fmtCpf(cli.cpf))}</span>` : ""}
      <button type="button" class="ae-mini" data-ae="senha" title="Copiar a senha do Meu INSS"><span class="ae-rot">Meu </span>INSS <span class="ae-senha">…</span></button>
      <button type="button" class="ae-mini ae-zap" data-ae="zap" title="Abrir a conversa do WhatsApp ao lado">${iconeFonte("zap")}<span class="sr-only">WhatsApp</span></button></span></div>
    <div class="ae-txt">Carregando a última anotação…</div>
    <div class="ae-acoes">${[["abrir","Abrir","Abrir a ficha do cliente"],["anotar","Anotar","Escrever no caso, reagendar e atribuir"],["reagendar","Reagendar","Mudar a data"],it.ev ? ["ciente","Ciente","Ciente: sai do seu Meu Dia de hoje; a perícia continua agendada"] : ["concluir","Concluir","Concluir a tarefa e tirar o prazo"]]
      .map(([a,r,t])=>`<button type="button" class="btn-mini" data-ae="${a}" title="${t}">${r}</button>`).join("")}</div>
    <div class="ae-painel" hidden></div>`;
  el.after(x); el.classList.add("ext-on"); el.setAttribute("aria-expanded","true");
  // F459 · a senha do Meu INSS à vista (o ver fica registrado, como no painel do WhatsApp da F354)
  if(cli) senhaMeuInss(cli.id).then(cr=>{ const sp = x.querySelector(".ae-senha"); if(sp) sp.textContent = cr ? cr.valor : "sem senha"; });
  ultAnotDe(el.dataset.casos).then(a=>{
    const t = x.querySelector(".ae-txt"); if(!t) return;
    const tx = a ? (a.texto||"") : ""; x._texto = tx;
    // F459 · só a data e o texto (pedido do Paulo, 08.11.2026); F462 · com quem escreveu (Paulo, 09.11.2026)
    const au = a && a.autor_id && D.colPorId.get(a.autor_id);
    t.innerHTML = a ? `<span class="ae-cab">${esc(fmtBarra(dataSP(a.criado_em)))}${au ? " · "+esc(au.nome.split(" ")[0]) : ""}</span>${esc(tx.slice(0,1000))}${tx.length>1000 ? "…" : ""}`
      : `<span class="ae-cab">Sem anotação da equipe neste caso.</span>`;
    // o corte vem dos 1.000 caracteres ou das 14 linhas; o botão fica fora do texto cortado
    x.querySelector(".ae-mais")?.remove();
    if(a && (tx.length>1000 || t.scrollHeight>t.clientHeight+2)) t.insertAdjacentHTML("afterend", `<button type="button" class="ae-mais" data-ae="mais" title="Mostrar a anotação inteira">Ver mais</button>`);
  });
  x.onclick = e=>{ const b = e.target.closest("[data-ae]"); if(!b) return; e.stopPropagation(); acaoExt(x, b.dataset.ae, b); };
  if(_ext && _ext.painel) painelExt(x, _ext.painel, _ext.txt);
}
async function acaoExt(x, a, b){
  const it = x._it, k = it.k, cli = it.cli || D.cliPorId.get(k.cliente_id) || {};
  if(a==="abrir"){ _ext = null; fecharExt(); return abrirDaLinha(x._el); }
  if(a==="zap"){
    _ext = null; fecharExt();
    // F459 · no celular vai direto à conversa do número do WhatsApp do cliente (a ficha ao lado não cabe)
    const tel = celular() && cli.id && (telefonesDe(cli).find(t=>t.zap) || telefonesDe(cli)[0]);
    return tel ? zapDoNumero(tel.numero) : fichaComZap(cli.id);
  }
  if(a==="senha"){ const cr = await senhaMeuInss(cli.id); return cr ? copiar(cr.valor, "Senha copiada 📋") : aviso("Sem senha do Meu INSS na ficha"); }
  if(a==="mais"){ const t = x.querySelector(".ae-txt"), c = t.querySelector(".ae-cab"); t.classList.add("todo"); t.innerHTML = (c?c.outerHTML:"") + esc(x._texto||""); x.querySelector(".ae-mais")?.remove(); return; }
  if(a==="cancelar"){ if(_ext) _ext.painel = ""; x.querySelector(".ae-painel").hidden = true; x.querySelector(".ae-acoes").hidden = false; return; }
  if(a==="anotar" || a==="reagendar" || a==="concluir") return painelExt(x, a, "");
  if(a==="ciente"){ const it = x._it; _ext = null; fecharExt(); return marcarCiente(it); }
  if(a==="anotar-ok") return extAnotar(x);
  if(a==="concluir-ok") return extConcluir(x);
  if(b.dataset.data) return extReagendar(x, b.dataset.data);
}
// F459 · a senha do Meu INSS do cliente, uma busca por cliente na sessão; o ver fica registrado em credencial_vis
const _senhaInss = new Map();
function senhaMeuInss(cliId){
  if(!cliId) return Promise.resolve(null);
  if(!_senhaInss.has(cliId)) _senhaInss.set(cliId, api(`/rest/v1/credenciais?select=id,valor&cliente_id=eq.${cliId}&tipo=eq.meu_inss&limit=1`).then(r=>{
    const cr = (r||[])[0] || null;
    if(cr) api(`/rest/v1/credencial_vis`,{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({credencial_id:cr.id, colaborador_id:eu.id})}).catch(()=>{});
    return cr;
  }).catch(()=>{ _senhaInss.delete(cliId); return null; }));
  return _senhaInss.get(cliId);
}
const umMes = d => { const x = new Date(d+"T12:00:00"); x.setMonth(x.getMonth()+1); return x.toLocaleDateString("sv"); };
// F584: a mini agenda do Reagendar, do Prorrogar e do Adiar: o mês à vista, um clique escolhe o dia (antes de min fica desligado)
const MCAL_MES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
function mcalMiolo(min, mes, sel){
  const [a, m] = mes.split("-").map(Number), ini = new Date(a, m-1, 1).getDay(), fim = new Date(a, m, 0).getDate(), hj = hoje();
  const nav = (d, r, t) => `<button type="button" class="mcal-nav" data-nav="${d}" aria-label="${t}"><span aria-hidden="true">${r}</span></button>`;
  let h = `<div class="mcal-cab">${nav(-1,"‹","mês anterior")}<b>${MCAL_MES[m-1]} ${a}</b>${nav(1,"›","mês seguinte")}</div><div class="mcal-g">`
    + ["D","S","T","Q","Q","S","S"].map(d=>`<i aria-hidden="true">${d}</i>`).join("") + "<span></span>".repeat(ini);
  for(let d = 1; d <= fim; d++){
    const iso = `${mes}-${String(d).padStart(2,"0")}`, c = [iso===hj&&"hj", !ehDiaUtil(iso)&&"nu", iso===sel&&"sel"].filter(Boolean).join(" ");
    h += `<button type="button" data-d="${iso}"${c?` class="${c}"`:""}${iso<min?" disabled":""} aria-label="${fmtBarra(iso)}">${d}</button>`;
  }
  return h + "</div>";
}
function miniCal(min, sel){
  const mes = (sel && sel >= min ? sel : min).slice(0, 7);
  return `<div class="mcal" role="group" aria-label="Escolher a data" data-min="${min}" data-mes="${mes}">${mcalMiolo(min, mes, sel||"")}</div>`;
}
function ligarMiniCal(el, escolher){
  if(!el) return;
  el.onclick = e => {
    const b = e.target.closest("button"); if(!b || b.disabled) return;
    e.stopPropagation();
    if(b.dataset.d) return escolher(b.dataset.d);
    const d = new Date(el.dataset.mes + "-15T12:00:00"); d.setMonth(d.getMonth() + Number(b.dataset.nav));
    el.dataset.mes = d.toISOString().slice(0, 7);
    el.innerHTML = mcalMiolo(el.dataset.min, el.dataset.mes, "");
  };
}
function painelExt(x, qual, txt){
  const it = x._it, mov = reagendavel(it), p = x.querySelector(".ae-painel");
  if(_ext) Object.assign(_ext, {painel:qual, txt});
  const fim = r => `<div class="ae-fim"><button type="button" class="ae-canc" data-ae="cancelar">Cancelar</button>${r}</div>`;
  const nota = ph => `<textarea class="ae-nota" rows="3" placeholder="${ph}" aria-label="${ph}">${esc(txt||"")}</textarea>`;
  const naoMove = it.tc && soAnotacao() && it.tc.natureza!=="fatal" ? "Na recepção a data da tarefa não muda: peça a troca a um advogado." : "Prazo fatal, perícia e exigência não mudam de data aqui: o registro é feito no caso.";
  if(qual==="anotar"){
    const atual = x._atual;
    p.innerHTML = nota("Escrever no caso…") + `<div class="ae-lin">
      <label>Reagendar <input type="date" class="ae-data" value="${esc(it.data||"")}" min="${hoje()}"${mov?"":` disabled title="${naoMove}"`}></label>
      <label>Atribuir a <select class="ae-para">${atual?"":`<option value="">Sem responsável</option>`}${equipeAtiva().map(c=>`<option value="${c.id}"${c.id===atual?" selected":""}>${esc(c.nome.split(" ")[0])}</option>`).join("")}</select></label></div>`
      + fim(`<button type="button" class="btn-mini forte" data-ae="anotar-ok">Anotar</button>`);
    // a data escrita na anotação vira a data do Reagendar, enquanto a pessoa não a escolher à mão
    const ta = p.querySelector(".ae-nota"), dt = p.querySelector(".ae-data");
    dt.oninput = ()=>{ dt._mao = true; };
    ta.oninput = ()=>{ if(_ext) _ext.txt = ta.value; const d = mov && !dt._mao && dataDoTexto(ta.value, true); if(d) dt.value = d.iso; };
  } else if(qual==="reagendar"){
    const op = [["Amanhã", proxDiaUtil(somaDias(hoje(),1))], ["Próxima semana", proxSegunda()], ["Em 15 dias", proxDiaUtil(somaDias(hoje(),15))], ["Em 1 mês", proxDiaUtil(umMes(hoje()))]];
    p.innerHTML = mov ? `<div class="ae-dias">${op.map(([r,d])=>`<button type="button" class="esp-it" data-ae="dia" data-data="${d}" title="${fmtBarra(d)}">${r}</button>`).join("")}
      </div>${miniCal(hoje(), it.data)}` + fim("")
      : `<p class="ae-aviso">${naoMove}</p>` + fim(`<button type="button" class="btn-mini forte" data-ae="abrir">Abrir</button>`);
    ligarMiniCal(p.querySelector(".mcal"), d => extReagendar(x, d));
  } else {
    p.innerHTML = nota(it.fatal && !it.tc ? "O que foi feito (o prazo fica cumprido)" : "O que foi feito (opcional)")
      + fim(`<button type="button" class="btn-mini forte" data-ae="concluir-ok">Concluir</button>`);
    const ta = p.querySelector(".ae-nota"); ta.oninput = ()=>{ if(_ext) _ext.txt = ta.value; };
  }
  x.querySelector(".ae-acoes").hidden = true; p.hidden = false;
  const f = p.querySelector("textarea, .esp-it"); if(f && !txt) f.focus();
}
function repintaExt(k){ _ext = null; montarSidebar(); render(); if(k && clienteAberto===k.cliente_id) repintarFicha(); }
async function notaNoCaso(k, texto, respondeA){
  const [and] = await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"},
    body:JSON.stringify({caso_id:k.id, autor_id:eu.id, texto, ao_todo:true, ...(respondeA?{responde_a:respondeA}:{})})});   // F862 · vai ao corpo da tarefa do To Do
  if(!and) throw new Error("sem resposta");
  api(`/rest/v1/andamentos_lidos`,{method:"POST",headers:{Prefer:"return=minimal,resolution=merge-duplicates"},
    body:JSON.stringify({andamento_id:and.id, colaborador_id:eu.id})}).catch(()=>{});
  if(Array.isArray(D._andsFicha)) D._andsFicha.unshift(and);
  if(/@\p{L}/u.test(texto)) criarMencoes(texto, k.id, and.id).catch(()=>{});
  _ultAnot.clear();
  return async ()=>{ await api(`/rest/v1/andamentos?id=eq.${and.id}`,{method:"DELETE"}).catch(()=>{});
    if(Array.isArray(D._andsFicha)) D._andsFicha = D._andsFicha.filter(a=>a.id!==and.id); _ultAnot.clear(); };
}
async function extAnotar(x){
  const it = x._it, k = it.k, q = s => x.querySelector(s);
  const nota = q(".ae-nota").value.trim(), data = q(".ae-data").value, para = q(".ae-para").value;
  const mudaData = !!data && data!==(it.data||"") && reagendavel(it), mudaPara = !!para && para!==x._atual;
  if(!nota && !mudaData && !mudaPara) return aviso("Escreva a anotação, ou mude a data ou a pessoa");
  const undos = [], feito = [];
  try{
    if(nota){ undos.push(await notaNoCaso(k, nota)); feito.push("Anotado"); }
    // F1260 · "14h" na anotação do item de hoje grava a hora em que ele será cumprido
    const hTxt = nota && horaDoTexto(nota);
    if(hTxt && (mudaData ? data : it.data)===hoje() && chaveHora(it)){ await gravarHoraChave(chaveHora(it), hTxt); feito.push(`às ${hTxt}`); }
    if(mudaData){ const m = moverData(it, data); await m.p; undos.push(m.undo); feito.push(`reagendado para ${fmtBarra(data)}`); }
    if(mudaPara){ const u = await passarComDesfazer(k, para, x._atual); if(u){ undos.push(u); feito.push(`atribuído a ${D.colPorId.get(para).nome.split(" ")[0]}`);
      if(para!==eu.id) api(`/rest/v1/mencoes`,{method:"POST",headers:{Prefer:"return=minimal"}, body:JSON.stringify({de_id:eu.id, para_id:para, caso_id:k.id,
        texto:`👤 ${(eu.nome||"").split(" ")[0]} atribuiu a você o cliente ${(it.cli||{}).nome||""}${nota?`: ${nota.slice(0,140)}`:""}`})}).catch(()=>{}); } }
  }catch(e){ aviso("⚠ Não gravou tudo: "+String(e.message||e).slice(0,80)); }
  repintaExt(k);
  if(undos.length) avisoDesfazer(feito.join(" · "), async ()=>{ for(const u of undos.reverse()) await u(); repintaExt(k); aviso("Desfeito", false); }, 30000);
}
async function extReagendar(x, data, aoDesfazer){   // F1338 · aoDesfazer: retira o aviso 🗓 já mandado ao autor
  const it = x._it, k = it.k;
  if(!reagendavel(it)) return;
  const tinha = !!it.data, m = moverData(it, data);
  try{ await m.p; }catch(e){ await m.undo(); return aviso("Não gravou: tente de novo"); }
  repintaExt(k);
  avisoDesfazer(`${tinha ? "Reagendado para" : "Data definida:"} ${fmtBarra(data)}`, async ()=>{ await m.undo(); if(aoDesfazer) aoDesfazer(); repintaExt(k); aviso("Reagendamento desfeito", false); }, 30000);
}
async function extConcluir(x){
  const it = x._it, k = it.k, txt = x.querySelector(".ae-nota").value.trim();
  _ext = null;
  if(it.tc) return concluirDeVez(it.tc.id, txt);
  if(it.fatal) return registrarCumprimento(k.id, {texto:txt, andId:it.andId});
  if(it.t && !it.t.virtual){   // a tarefa pessoal
    const t = it.t, muda = c => api(`/rest/v1/tarefas?id=eq.${t.id}`,{method:"PATCH",headers:{Prefer:"return=minimal"},
      body:JSON.stringify({concluida:c, concluida_em:c?new Date().toISOString():null})});
    try{ await muda(true); }catch(e){ return aviso("Não gravou: tente de novo"); }
    t.concluida = true; plim(); repintaExt(k);
    return avisoDesfazer("Concluída", async ()=>{ await muda(false); t.concluida = false; repintaExt(k); aviso("Conclusão desfeita", false); }, 30000);
  }
  if(it.selo==="Prazo do Microsoft To Do" || it.selo==="Volta à fila"){
    // concluir o retorno tira a data do caso; o despacho marcado "concluido" leva a data apagada ao To Do (ponte_despacho.py)
    const antes = {prazo:k.prazo||null, ronda:k.ronda||{}};
    const muda = {prazo:null, ronda:{...(k.ronda||{}), despacho:{em:new Date().toISOString(), por:eu.id, prazo:null, concluido:true}}};
    let undoNota = null;
    try{ await patchCaso(k.id, muda); Object.assign(k, muda); undoNota = await notaNoCaso(k, "✔ " + (txt || "Concluído")); }
    catch(e){ aviso("⚠ Não gravou tudo: "+String(e.message||e).slice(0,80)); }
    plim(); repintaExt(k);
    return avisoDesfazer("Concluído · sem data", async ()=>{ await patchCaso(k.id, antes).catch(()=>{}); Object.assign(k, antes);
      if(undoNota) await undoNota(); repintaExt(k); aviso("Conclusão desfeita", false); }, 30000);
  }
  const chk = x._el.querySelector(".ag-slot .check");   // perícia, aviso, rotina: o concluir que a linha já tem
  if(chk){ fecharExt(); return chk.click(); }
  aviso("Esta linha se conclui no caso"); fecharExt(); abrirDaLinha(x._el);
}

// ══════════════════════════════════════════════════════════════════════════
// F466 · O DASHBOARD DO CASO (ditado pelo Paulo em 09.11.2026). Abaixo das fases e acima do campo de escrever:
// o Último despacho da equipe, com Anotar, Reagendar e Concluir (a mesma identidade da extensão da linha, F455),
// e o Último andamento do portal da fase (INSS, CRPS ou Judicial; dois cartões com mandado de segurança em
// paralelo). Protocolo, NB, DER, NUP e processo só aparecem ao abrir "Ver anotações anteriores".
function itemDoCaso(k){
  if(!k) return null;
  const fatal = !!k.prazo && fatalAbertoDe(k)===k.prazo;
  return {k, cli:D.cliPorId.get(k.cliente_id), data:k.prazo||"", fatal, quem:[],
    selo: fatal ? "" : k.prazo && (k.ronda||{}).despacho?.prazo===k.prazo ? "Volta à fila" : "Prazo do Microsoft To Do"};
}
// no navegador automatizado as provas antigas esperam a linha do tempo à vista; a nova liga com crm_dash_caso=1
const dashLigado = () => temaV10() && (!navigator.webdriver || (()=>{ try{ return localStorage.getItem("crm_dash_caso")==="1"; }catch(e){ return false; } })());
const _dbAnt = new Map();   // caso id → quantas anotações anteriores estão abertas no cartão (F1003)
function dbVerAnt(id, n){ _dbAnt.set(id, n|0); repintarFicha(); }
// o ícone do AdvPrev (o mesmo da tela de início), ao lado de docs/crm/index.html (F467, pedido do Paulo de 09.11.2026)
const DB_LOGO_ADV = `<img src="icone-192.png" alt="">`;
// F671 · "Último há 2 dias" no cabeçalho e a data e hora antes de cada anotação (pedido do Paulo de 21.11.2026)
function dbUltimo(iso){
  if(!iso) return "";
  const n = diasEntreIso(dataSP(iso), hoje());
  return `Último ${n<=0 ? "hoje" : n===1 ? "ontem" : `há ${n} dias`}`;
}
function dbDataHora(iso){
  if(!iso) return "";
  const h = /T\d{2}:\d{2}/.test(String(iso)) ? horaSP(iso) : "";
  return `<span class="db-dh">${fmtBarra(dataSP(iso))}${h ? ` ${h}` : ""}</span> `;
}
function dbLead(txt){
  const m = String(txt||"").match(/^(.{3,60}?[.:])\s+([\s\S]*)$/);
  return m ? `<b>${esc(m[1])}</b> ${esc(m[2])}` : esc(txt||"");
}
function dbAnteriores(k, n, rot, aberto, verOnclick){
  const t = `${aberto ? "Ocultar" : "Ver"} ${rot} anteriores${n>0 ? ` (${n})` : ""}`;
  return `<button type="button" class="db-ant" aria-expanded="${aberto}" onclick="${verOnclick}">${t}</button>`;
}
function dbNumeros(k){
  const nums = numerosDoCaso(k);
  const rows = [["Protocolo", nums.prot, "prot"], ["NB", nums.nb, "nb"], ["DER", k.der ? [k.der] : [], "der"], ["NUP", nums.nup, "nup"], ["Processo", nums.proc, "proc"]];
  const h = rows.flatMap(([r, ds, t]) => (ds||[]).map(d => { const f = t==="der" ? fmtBarra(d) : fmtNum(t, d);
    return `<span class="db-num">${r} <button type="button" class="db-n" data-cop="${esc(f)}" data-cop-msg="${r} copiado" title="Copiar">${esc(f)}</button></span>`; }));
  return h.length ? `<div class="db-lista">${h.join("")}</div>` : "";
}
// F1008 · a anotação do próprio colaborador se edita e se apaga no cartão; a dos outros, não (pedido do Paulo, 03.12.2026)
// F1338 · "+ Tarefa" em toda anotação, de qualquer autor, ao lado do Editar e do Apagar (pedido do Paulo, 16.12.2026)
function dbMinhaAcoes(x, k){
  const tf = k && podeGravarCaso() && !(typeof semAnotar==="function" && semAnotar())
    ? `<button type="button" class="db-meu db-tf-bt" onclick="tarefaDaAnotacao('${k.id}','${x.id}')" title="Criar uma tarefa desta anotação: o que fazer, quem faz e quando">+ Tarefa<span class="sr-only">: criar uma tarefa desta anotação</span></button>` : "";
  return tf ? `<div class="db-acoes db-sem-bt">${tf}</div>` : "";
}
// F1383 · Editar e Apagar moram no ⋯ do canto direito, que aparece apenas a quem escreveu a anotação (pedido do Paulo, 20.12.2026)
function dbMaisNota(x){
  if(!eu || x.autor_id!==eu.id) return "";   // o cartão já exclui robô e portal: toda anotação do próprio autor se edita
  return `<details class="db-mais"><summary title="Editar ou apagar esta anotação sua">⋯<span class="sr-only"> editar ou apagar</span></summary><div class="db-mais-m" role="menu">`
    + `<button type="button" role="menuitem" onclick="editarAndamento('${x.id}')" title="Editar esta anotação sua; a versão anterior fica no histórico">Editar</button>`
    + `<button type="button" role="menuitem" onclick="apagarAndamento('${x.id}',${x.todo_sync?1:0})" title="Apagar esta anotação sua">Apagar</button></div></details>`;
}
// F1338 · as tarefas criadas pelo + Tarefa ficam à vista sob a anotação: o que fazer, a data e quem faz; abre o painel da tarefa
// F1338 · as tarefas do caso para o selo: as concluídas vêm do cartão (_TQ), que o tqCarregar busca no banco; as abertas, da memória
function dbTarefasDoCaso(k){
  const m = new Map(), q = _TQ.get(k.id);
  for(const g of q ? q.abertas.concat(q.feitas) : []) (g.ids||[]).forEach((id, i)=>m.set(id, {id, andamento_id:g.andamento_id, lembrar_em:g.lembrar_em,
    concluida_em:g.concluida_em||null, colaborador_id:(g.quem||[])[i], papel:g.papel}));
  for(const t of D.tarefasPorCaso.get(k.id)||[]) m.set(t.id, t);
  return [...m.values()];
}
// F1342 · a faixa da tarefa sob a anotação, no desenho do protótipo: "Tarefa · 18/12 · [A] o que fazer"; concluída, verde com ✓
function dbTfsHtml(k, notaId, notas){
  const ts = dbTarefasDoCaso(k);
  return notas.filter(a=>a.responde_a===notaId && /^↳ /.test(a.texto||"")).map(f=>{
    const g = ts.filter(t=>t.andamento_id===f.id && t.papel!=="revisa"); if(!g.length) return "";
    const ab = g.filter(t=>!t.concluida_em), vale = ab.length ? ab : g, d = vale[0].lembrar_em || "";
    const avs = [...new Set(vale.map(t=>t.colaborador_id).filter(Boolean))].map(tqAvatar).join("");
    const txt = tqDaAnotacao({andamentos:f});
    const corpo = `${d ? ` · ${fmtBarra(d).slice(0,5)}` : ""} · <span class="db-tf-avs">${avs}</span><span class="db-tf-tx">${esc(txt)}</span>`;
    return ab.length ? `<button type="button" class="db-tf${d && d<hoje() ? " venc" : ""}" onclick="tqAbrirTarefa('${k.id}','${ab[0].id}')" title="Abrir a tarefa">Tarefa${corpo}</button>`
      : `<span class="db-tf feito" title="Tarefa concluída">✓ Concluída${corpo}</span>`;
  }).join("");
}
function dbTarefasDaNota(k, x, notas){
  return `<div class="db-tfs" data-caso="${k.id}" data-nota="${x.id}">${dbTfsHtml(k, x.id, notas)}</div>`;
}
// o cartão recarregou as tarefas do caso: os selos sob as anotações acompanham, sem repintar a ficha
function dbTfsRefazer(k){
  document.querySelectorAll(`.db-tfs[data-caso="${k.id}"]`).forEach(el=>{
    const h = dbTfsHtml(k, el.dataset.nota, D._andsFicha||[]); if(el.innerHTML!==h) el.innerHTML = h; });
}
// F1109 · "pergunta (A): resposta (P): réplica" → falas; só inicial de colaborador conhecido abre fala
// as iniciais que o To Do conhece (crm/sync_todo.py, COLABORADORES), inclusive de quem saiu da equipe
const DB_INICIAIS_TODO = ["P","A","M","D","AD","I","C","L","G","ME"];
function dbColPorInicial(ini){ return [...D.colPorId.values()].find(c=>String(c.inicial||"").toUpperCase()===ini); }
function dbFalas(t, ini){
  const out = []; let de = 0, quem = ini || "?";
  for(const m of String(t).matchAll(/\s\(\s*([A-Za-z]{1,2})\s*\)\s*[:;]\s*/g)){
    const i = m[1].toUpperCase(); if(!dbColPorInicial(i) && !DB_INICIAIS_TODO.includes(i)) continue;
    const tr = t.slice(de, m.index).trim(); if(tr) out.push({ini:quem, t:tr});
    quem = i; de = m.index + m[0].length;
  }
  const tr = t.slice(de).trim(); if(tr || !out.length) out.push({ini:quem, t:tr});
  return out;
}
// F1127 · o mesmo bloco do To Do gravado mais de uma vez (cada resposta do dia ou cada mudança de lista gerava linha nova):
// no mesmo dia, a versão contida numa mais completa some; "ME): " solto no início (leitura antiga do autor) não conta
function dbSemVersoes(ns){
  const nrm = x => String(x.texto||"").replace(/^[A-Za-z]{1,2}\)\s*[:;]\s*/, "").trim(), porDia = new Map();
  for(const x of ns) if(x.origem==="todo"){ const d = dataSP(x.criado_em); porDia.has(d) ? porDia.get(d).push(x) : porDia.set(d, [x]); }
  const fora = new Set();
  for(const g of porDia.values()) if(g.length > 1){
    const v = g.map(x=>[x, nrm(x)]).sort((a, b)=>b[1].length - a[1].length || String(a[0].texto||"").length - String(b[0].texto||"").length);
    v.forEach(([x, t], i)=>{ if(v.slice(0, i).some(([y, u])=>!fora.has(y) && u.startsWith(t))) fora.add(x); });
  }
  return fora.size ? ns.filter(x=>!fora.has(x)) : ns;
}
// F1285 · selo Tarefa: a anotação que gerou tarefa se distingue da anotação simples (aberta com a data; concluída com ✔)
function dbSeloTf(k, x){
  const ts = (D.tarefasPorCaso.get(k.id)||[]).filter(t=>t.andamento_id===x.id && t.papel!=="revisa"); if(!ts.length) return "";
  const ab = ts.filter(t=>!t.concluida_em), d = ab.map(t=>t.lembrar_em).filter(Boolean).sort()[0];
  return ` <span class="db-selo${ab.length ? "" : " feito"}" title="${ab.length ? "tarefa aberta" : "tarefa concluída"}">${ab.length ? `Tarefa${d ? ` · ${fmtBarra(d).slice(0,5)}` : ""}` : "Tarefa ✔"}</span>`;
}
function dbDespacho(k, ands, comp){
  const notas = dbSemVersoes((ands||[]).filter(a=>!a.excluir && !ehReacao(a) && !ehOficial(a) && !ORIGENS_ROBO.includes(a.origem)))
    .sort((a,b)=>(a.criado_em||"")<(b.criado_em||"")?1:-1);
  // F1003 · as 3 últimas na íntegra (recolhe só a muito longa, com "Ver mais"); as anteriores abrem no próprio
  // cartão a partir da 4ª, de 10 em 10, no mesmo formato; sem Anotar/Responder/Prorrogar (pedido do Paulo, 02.12.2026)
  // F1109 · conversa do dia (método do Paulo no To Do): as falas do mesmo dia formam um bloco, com a data
  // uma vez e as falas em ordem; o cartão mostra os 3 últimos dias e abre os anteriores de 10 em 10 dias
  const topo = notas.filter(a=>!a.responde_a), dias = [];
  for(const x of topo){ const d = dataSP(x.criado_em); if(!dias.length || dias[dias.length-1].d!==d) dias.push({d, ns:[]}); dias[dias.length-1].ns.push(x); }
  const nAnt = _dbAnt.get(k.id)|0, vis = dias.slice(0, 3), ants = dias.slice(3, 3 + nAnt), aberto = nAnt > 0;
  const nota = topo[0], nAntes = dias.slice(3).reduce((s, g)=>s + g.ns.length, 0);
  const umaNota = (x, seg) => {
    const au = D.colPorId.get(x.autor_id), resp = notas.find(a=>a.responde_a===x.id && !/^↳ /.test(a.texto||""));   // F990 · a providência já está no texto da anotação
    const t = String(x.texto||""), longo = t.length > 900 || t.split("\n").length > 12;
    const h = /T\d{2}:\d{2}/.test(String(x.criado_em||"")) && x.origem!=="todo" ? horaSP(x.criado_em) : "";
    // a fala importada do To Do traz as respostas do dia na mesma linha: "(A): …" abre fala nova
    const falas = dbFalas(t, (au||{}).inicial);
    const quem = (ini, c) => `<span class="db-quem" style="background:${esc(c||"#6B7070")}" aria-hidden="true">${esc(ini||"?")}</span>`;
    const extra = falas.slice(1).map(f => { const c = dbColPorInicial(f.ini);
      return `<div class="db-corpo db-fala">${quem(f.ini, (c||{}).cor)}<div><div class="db-autor">${esc((c||{}).nome||f.ini)}</div><p class="db-txt">${esc(f.t)}</p></div></div>`; }).join("");
    return `<div class="db-corpo${seg ? " db-fala" : ""}">${quem((au||{}).inicial, (au||{}).cor)}<div>
        <div class="db-autor">${esc((au||{}).nome||"Equipe")}${h ? ` <span class="db-dh">${h}</span>` : ""}${dbSeloTf(k, x)}${dbMaisNota(x)}</div>
        <p class="db-txt${longo ? " db-longo" : ""}">${esc(falas[0] ? falas[0].t : t)}</p>${longo ? `<button type="button" class="db-ant db-vermais" onclick="this.previousElementSibling.classList.remove('db-longo');this.remove()">Ver mais</button>` : ""}
        ${dbTarefasDaNota(k, x, notas)}${dbMinhaAcoes(x, k)}${resp ? `<div class="db-resp">${dbDataHora(resp.criado_em)}${esc(((D.colPorId.get(resp.autor_id)||{}).nome||"").split(" ")[0])}: ${esc(String(resp.texto||""))}</div>` : ""}</div></div>${extra}`;
  };
  const umDia = g => `<div class="db-conversa"><div class="db-dia">${fmtBarra(g.d)}</div>${g.ns.slice().reverse().map((x, i)=>umaNota(x, i>0)).join("")}</div>`;
  const lista = ants.map(umDia).join("");
  const corpo = nota ? vis.map(umDia).join("") : `<p class="db-vazio">Sem anotação da equipe neste caso.</p>`;
  const resto = dias.length - 3 - ants.length;
  const ant = `<button type="button" class="db-ant" aria-expanded="${aberto}" onclick="dbVerAnt('${k.id}', ${aberto ? 0 : 10})">${aberto ? "Recolher" : `Anteriores${nAntes ? ` (${nAntes})` : ""}<span class="sr-only">: ver anotações anteriores</span>`}</button>`;
  const mais = aberto && resto > 0 ? `<button type="button" class="db-ant" onclick="dbVerAnt('${k.id}', ${nAnt+10})">Ver mais ${Math.min(10, resto)} dias</button>` : "";
  // F1180 · no caso em formação o cartão tem o nome da unidade das etapas (Orientação, Futura): Anotações do escritório
  const tit = ehPreCaso(k) ? "Anotações do escritório" : "Andamentos do Escritório";
  return `<section class="db db-desp" aria-label="${tit}">
    <div class="db-cab"><span class="db-logo" aria-hidden="true">${DB_LOGO_ADV}</span><h3>${tit}</h3><span class="db-when">${nota ? dbUltimo(nota.criado_em) : ""}</span>${comp ? `<button type="button" class="btn-mini un-mais db-mais" onclick="dbNovoAndamento()" title="Escrever um andamento do escritório">+ Andamento<span class="sr-only">: escrever um andamento do escritório</span></button>` : ""}</div>
    ${comp ? `<div class="db-escrever">${comp}</div>` : ""}${corpo}<div class="db-acoes db-sem-bt">${ant}</div>${lista ? `<div class="db-antigas">${lista}</div>` : ""}${mais ? `<div class="db-acoes db-sem-bt">${mais}</div>` : ""}${aberto ? dbNumeros(k) : ""}</section>`;
}
// F1255 · + Andamento no cartão (pedido do Paulo, 13.12): leva ao Escrever do cartão, já aberto
function dbNovoAndamento(){ const t = document.getElementById("and-texto"); if(!t) return; t.scrollIntoView({block:"center", behavior:"smooth"}); t.focus({preventScroll:true}); }
// F492 · a data do andamento, e não a da importação: o PJe guarda a do movimento
// no origem_id (mov:<num>:2025-03-05T15:33) e o PAT a do portal (atualizacao:<prot>:20251014225036)
function dataDoDb(a){
  const m = String((a&&a.origem_id)||"").match(/^atualizacao:[^:]*:(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00` : dataDoMovimento(a);
}
// F511 · "Ver andamentos anteriores" abre a lista logo abaixo do cartão, e não a aba (pedido do Paulo de 10.11.2026)
const _dbAndAnt = new Map();   // "caso|aba" → aberto
function dbVerAnd(id, aba){ const c = `${id}|${aba}`; _dbAndAnt.set(c, !_dbAndAnt.get(c)); repintarFicha(); }
function dbListaDias(itens, max, desc){
  const dias = new Map();
  for(const x of itens){ if(!dias.has(x.d)){ if(max && dias.size===max) break; dias.set(x.d, []); } dias.get(x.d).push(x); }
  let usados = 0;
  const lis = [...dias].map(([d, xs]) => { usados += xs.length;
    const partes = [...new Set((desc ? xs : [...xs].reverse()).flatMap(x=>x.partes).map(t=>String(t||"").trim()).filter(Boolean))];
    const dia = `<b class="db-dia">${fmtBarra(d)}:</b>`;
    return partes.length===1 ? `<li>${dia} ${esc(partes[0])}</li>` : `<li>${dia}<ul>${partes.map(t=>`<li>${esc(t)}</li>`).join("")}</ul></li>`; });
  return {html: `<ul class="db-mov db-movs">${lis.join("")}</ul>`, usados};
}
function dbAndamento(k, ands, fase, par, grp){
  let it = null;
  if(fase==="inss"){
    let pats = (ands||[]).filter(a=>!a.excluir && a.origem==="pat").sort((a,b)=>dataDoDb(a)<dataDoDb(b)?1:-1);
    if(grp) pats = pats.filter(grp.f);
    const a = pats[0]; if(!a) return "";
    const sit = pats.map(x=>String(x.origem_id||"")).find(o=>o.startsWith("situacao:"));
    const prot = protocolosDe(k)[0];
    // F546 · os comentários do PAT (INSS e escritório), o mais recente à vista e os anteriores no botão
    // (pedido do Paulo de 12.11.2026); sem comentário, o último registro do PAT, como antes
    const coms = pats.filter(x=>!/^(?:situacao|importado|evento|atualizacao):/.test(String(x.origem_id||"")));
    const vs = coms.length ? coms : pats, c = vs[0];
    const m = /^(INSS|Escrit[óo]rio)\s*·\s*([\s\S]*)$/.exec(String(c.texto||""));
    it = {cls:"", nome:"Meu INSS", onde:"INSS", dg:(String(a.origem_id||"").match(/:(\d{6,})/)||[])[1]||soDig(prot||""), logo:iconeFonte("inss"), iso:dataDoDb(c),
      txt: dbDataHora(dataDoDb(c)) + (m ? `<b>${m[1]==="INSS" ? "Comentário do INSS" : "Comentário do escritório"}:</b> ${esc(m[2].slice(0,1000))}` : dbLead(c.texto)),
      sub:sit ? sit.split(":").slice(2).join(":") : especieDoCaso(k),
      abrir: prot ? `abrirMeuInss('${escJs(prot)}')` : "", n:vs.length-1, aba:"inss", rot:coms.length ? "comentários" : "andamentos",
      ant:()=>dbListaDias(vs.slice(1).map(x=>({d:dataSP(dataDoDb(x)), partes:[x.texto]}))).html, bts:f=>dbBotoes(k, "inss", (String(a.origem_id||"").match(/:(\d{6,})/)||[])[1]||soDig(prot||""), "", f)};
  } else if(fase==="conselho"){
    // F547 · os três últimos andamentos como estão na tela do e-SISREC (o status cru), do mais novo
    // ao mais antigo, agrupados por dia como no cartão do PJe (pedido do Paulo de 12.11.2026)
    const ts = e => { const d = String(e.data||""); return /^\d{4}-/.test(d) ? d : (CRPS.dataParaISO(d)||""); };
    let evs = crpsBlocos(k).flatMap(b=>(b.eventos||[]).map(e=>({e, nup:b.nup, t:ts(e)}))).sort((a,b)=>a.t<b.t?1:a.t>b.t?-1:0);
    if(grp) evs = evs.filter(grp.f);
    const x = evs[0]; if(!x) return "";
    const lin = y=>({d:isoCrps(y.e.data)||"", partes:[y.e.bruto||y.e.resumo||""]});
    const tres = evs.slice(0,3), doc = tres.flatMap(y=>y.e.arquivos||[]).find(a=>a.storage);
    it = {cls:"crps", nome:"e-Recursos", dg:soDig(x.nup||""), onde:"CRPS", logo:iconeFonte("crps"), iso:isoCrps(x.e.data)+"T12:00:00", soData:true,
      lista: dbListaDias(tres.map(lin), 0, true).html, txt:"", sub:"",
      doc: doc ? `<button type="button" class="db-doc" onclick="abrirDecisao('${escJs(doc.storage)}')">${esc(doc.nome||"Documento")}</button>` : "",
      abrir: x.nup ? `window.open('${escJs(linkERecursos(x.nup))}','_blank','noopener')` : "", n:evs.length-3, aba:"crps", rot:"andamentos",
      ant:()=>dbListaDias(evs.slice(3).map(lin), 0, true).html, bts:f=>dbBotoes(k, "crps", soDig(x.nup||""), "", f)};
  } else if(fase==="judicial"){
    let pj = andamentosPje(ands).sort((a,b)=>dataDoDb(a)<dataDoDb(b)?1:-1); if(grp) pj = pj.filter(grp.f); const a = pj[0]; if(!a) return "";
    // F995 · no cartão de subprocesso o grupo já separa os movimentos; o número é o próprio do incidente, quando citado
    const sub = !!(grp && grp.auto), num = sub && grp.num ? grp.num : sub ? numFimDoAndPje(a) : numDoAndPje(a), dig = num ? soDig(num) : "";
    if(dig && !sub) pj = pj.filter(x=>soDig(numDoAndPje(x)||"")===dig);
    const sis = sisCurtoDoMov(a), href = linkPjeDoAndamento(a, k) || linkPjeDoCaso(k);
    // F523 · proposta A (escolha do Paulo de 11.11.2026): a situação, a fila do TRF3 e só os dois movimentos relevantes.
    // F529 · tudo do grau do último movimento: o processo na Turma Recursal não mostra o órgão nem os movimentos do 1º grau
    const g = grauDoAndamentoPje(a), pg = g ? pj.filter(x=>grauDoAndamentoPje(x)===g) : pj;
    const rel = pg.filter(x=>!movDeRotina(x)).slice(0, 2), vistos = rel.length ? rel : pg.slice(0, 1);
    const resto = pj.filter(x=>!vistos.includes(x)), desde = dataDoDb(vistos[vistos.length-1]);
    const rot = pg.filter(x=>movDeRotina(x) && dataDoDb(x)>=desde).length;
    it = {cls:"jud", dg:dig, nome:sis, onde:sis, logo:iconeFonte({"PJe":"pje","e-SAJ":"esaj","eproc":"eproc"}[sis]||"pje"), iso:dataDoDb(a), sub:"",
      lista: dbSituacaoJud(k, dig, par, g, pg) + dbRelevantes(vistos) + (rot ? `<p class="db-rot">+${rot} ${rot===1?"movimento":"movimentos"} de rotina</p>` : ""),
      href, n:resto.length, aba:"cnj", rot:"andamentos", ant:()=>dbMovsPje(resto, 0).html,
      // F862 · proposta 9: o processo certo no sistema do tribunal, num botão com nome (o logo já abria, mas não se via)
      bts:f=>(sub && !processosDaFase(k, "cnj").some(x=>x.d===dig) ? (x=>`<div class="db-bts">${x}</div>`) : x=>dbBotoes(k, "cnj", dig, sis, x, sub ? grp.chave : ""))((href ? `<a class="db-bt" href="${esc(href)}" target="_blank" rel="noopener" title="Abrir este processo no ${esc(sis)}">${esc(sis)}</a>` : "") + f)};
  } else return "";
  const logo = it.href ? `<a class="db-logo" href="${esc(it.href)}" target="_blank" rel="noopener" aria-label="Abrir no ${esc(it.nome)}" title="${esc(it.nome)}">${it.logo}</a>`
    : it.abrir ? `<button type="button" class="db-logo" onclick="${it.abrir}" aria-label="Abrir no ${esc(it.nome)}" title="${esc(it.nome)}">${it.logo}</button>`
    : `<span class="db-logo" aria-hidden="true">${it.logo}</span>`;
  const cAnt = it.aba + (grp && grp.chave ? `:${grp.chave}` : ""), rotG = grp && grp.rot ? ` · ${esc(grp.rot)}` : "";
  const abre = it.n>0 && !!_dbAndAnt.get(`${k.id}|${cAnt}`);
  // F1231 · o Desfazer do subprocesso passou ao painel Detalhes (botão Juntar); no cabeçalho ficam as marcas Arquivado e Outro advogado
  const desf = corChips(k, it.aba, it.dg);
  const quando = dbUltimo(it.iso);
  // F1080 · o cartão sem movimento há mais de 30 dias fica em uma linha e abre ao toque (a escolha vale até fechar o CRM)
  const chD = `and|${k.id}|${cAnt}`, parado = corArquivado(k, it.aba, it.dg) || (!!it.iso && String(it.iso).slice(0,10) < somaDias(hoje(), -30)), cabTag = parado ? "summary" : "div";
  return `<section class="db db-and ${it.cls}" aria-label="Andamentos do ${it.cls==="jud"?"Judicial":esc(it.onde)}">${parado ? `<details class="pcf-dt"${_pcfAb.get(chD) ? " open" : ""} ontoggle="_pcfAb.set('${escJs(chD)}',this.open)">` : ""}
    <${cabTag} class="db-cab">${logo}<h3${grp && grp.dica ? ` title="${esc(grp.dica)}"` : ""}>Andamentos do ${it.cls==="jud"?"Judicial":esc(it.onde)}${rotG}</h3><span class="db-when">${quando}</span>${/* E2.3 · a situação em chip e a ação da vez no cabeçalho */""}${fase==="inss" && emExigencia(k) ? `<span class="hon-sit hon-prox">Em exigência</span><button type="button" class="db-bt" onclick="event.preventDefault();event.stopPropagation();cumprirExigencia('${k.id}')" title="Registrar que a exigência foi cumprida">Cumprir</button>` : ""}${desf}${par ? `<span class="db-par">Em paralelo · mandado de segurança</span>` : ""}</${cabTag}>${lcHtml(k, it.aba)}
    ${it.lista || `<p class="db-mov">${it.txt}${it.sub ? `<span class="db-sub">${esc(it.sub)}</span>` : ""}</p>`}${it.doc||""}${it.bts(dbAnteriores(k, Math.max(0, it.n), it.rot, abre, it.n>0 ? `dbVerAnd('${k.id}','${escJs(cAnt)}')` : `irSubAba('${it.aba}')`))}
    ${abre ? `<div class="db-pn" role="region" aria-label="${it.rot==="comentários" ? "Comentários" : "Andamentos"} anteriores no ${esc(it.onde)}"><h4>${it.rot==="comentários" ? "Comentários" : "Andamentos"} anteriores</h4>${it.ant()}</div>` : ""}${parado ? "</details>" : ""}</section>`;
}
// F645 · O PAINEL LATERAL DO CLIENTE (protótipo "Painel do Cliente Tercini", pedido do Paulo de 18.11.2026). O clique no
// NOME do cliente nas listas abre à direita, sem sair da lista: nome (copia), espécie e lista, Abrir ficha; CPF, senha do
// Meu INSS, telefone com WhatsApp, parceria e parentesco; a tarefa com Hoje, Amanhã, Próx. segunda, +7 e +30 dias e o
// mês à vista (um clique reagenda, só no CRM: o To Do segue somente leitura); anexos; anotação; última anotação.
// O clique no resto da linha continua estendendo a linha (F455) e o Ctrl+clique abre a ficha.
let _pcli = null;   // {el, cliId, casos, sel}
// no navegador automatizado as provas antigas esperam a linha estendida; o painel liga com crm_painel_cli = 1
const pcliLigado = () => !navigator.webdriver || (()=>{ try{ return localStorage.getItem("crm_painel_cli")==="1"; }catch(e){ return false; } })();
function abrirPainelCli(el){
  // F1383 · o nome do cliente na lista abre o painel completo (dados, prazo, atribuição, arquivos e anotações com as tarefas dentro);
  // apenas o cartão Prazos e tarefas abre o painel só da tarefa (pedido do Paulo, 20.12.2026, 23h32)
  // F685 · o painel não abre sobre a ficha de outro cliente: a ficha aberta fecha e a lista volta à largura inteira
  if(clienteAberto) fecharFicha(false);
  fecharExt(); _ext = null; clearTimeout(el._ult); esconderUltAnot();
  _pcli = {el, cliId:el.dataset.cli||"", casos:el.dataset.casos||(D.casosDoCliente.get(el.dataset.cli)||[]).map(k=>k.id).join(","), sel:el.dataset.sel||"", abriu:true, volta:document.activeElement};
  pcliMontar(); setTimeout(armarVoltar, 0);   // F828 · o voltar fecha o painel
}
function fecharPainelCli(){ if(_pcli) setTimeout(armarVoltar, 0);
  // F1342 · o foco volta à linha de onde o painel abriu (teclado)
  const vo = _pcli && _pcli.volta, vq = _pcli && _pcli.tq && _pcli.tq.r && _pcli.tq.r.id, foi = vo && document.getElementById("pcli")?.contains(document.activeElement); _pcli = null; document.body.classList.remove("pcli-aberto"); document.getElementById("pcli")?.remove(); document.querySelectorAll(".cartao.pcli-on").forEach(x=>x.classList.remove("pcli-on"));
  // a linha do cartão é redesenhada pelas ações do painel: procura a mesma de novo pelo id da tarefa
  const alvo = foi && (vo.isConnected ? vo : vq ? document.querySelector(`.tq-it[data-tq="${CSS.escape(vq)}"] .tq-dsc`) : null); if(alvo) alvo.focus({preventScroll:true}); }
// F1383 · o prazo como no To Do: "Para Amanhã" ou "Para 22/12/2026"; o clique abre os atalhos e o calendário (pedido do Paulo, 20.12.2026)
function pclPara(d, mov, op){
  const r = !d ? "Definir data" : `Para ${d===hoje() ? "Hoje" : d===maisDias(1) ? "Amanhã" : fmtBarra(d)}`, v = d && d<hoje() ? " venc" : "";
  if(!mov) return `<p class="pcl-para${v}">${d ? esc(r) : "Sem data"}</p>`;
  return `<button type="button" class="pcl-para${v}" data-pc="outra" aria-expanded="false" title="Reagendar">📅 ${esc(r)}</button>
    <div class="pcl-cal-box"><div class="pcl-dias">${op.map(([rot, x])=>`<button type="button" class="esp-it" data-pc="dia" data-data="${x}" title="${fmtBarra(x)}">${rot}</button>`).join("")}</div>${miniCal(hoje(), d)}</div>`;
}
// F1383 · Adicionar arquivo no painel lateral, como no To Do; o arquivo entra no cartão Arquivos do caso (pedido do Paulo, 20.12.2026)
function pclArqHtml(k){
  const as = (D.anexos||[]).filter(a=>a.caso_id===k.id && !a.origem);
  return `<section class="pcl-cx pcl-arq"><h3>Arquivos${as.length ? ` <span class="pcl-n">${as.length}</span>` : ""}</h3>
    ${as.slice(0, 3).map(a=>`<button type="button" class="pcl-arq-it" onclick="abrirAnexo('${a.id}')" title="Abrir o arquivo">${(a.tipo||"").startsWith("image/") ? "🖼" : "📄"} ${esc(a.nome)}</button>`).join("")}
    ${podeGravarCaso() ? `<input type="file" id="pcl-arq-inp" accept="image/*,application/pdf" hidden onchange="pclAnexar('${k.id}','${k.cliente_id}')">
    <button type="button" class="pcl-arq-add" onclick="document.getElementById('pcl-arq-inp').click()" title="Adicionar um documento a este caso; aparece no cartão Arquivos do caso">📎 Adicionar arquivo</button>` : ""}</section>`;
}
async function pclAnexar(casoId, cliId){
  await anexar(casoId, cliId, "pcl-arq-inp");
  const k = D.casoPorId.get(casoId); if(k) repintaExt(k);
  if(document.getElementById("pcli")) pcliMontar();
}
async function pcliMontar(){
  if(!_pcli) return;
  // a linha pode ter sido redesenhada depois de uma ação: procura a mesma de novo
  const el = [...document.querySelectorAll(".cartao[data-cli]")].find(x=>x.dataset.cli===_pcli.cliId && (x.dataset.sel||"")===_pcli.sel && (x.dataset.casos||"")===_pcli.casos) || _pcli.el;
  _pcli.el = el;
  if(!_pcli.cliId) return pcliTarefa(el);
  const cli = D.cliPorId.get(_pcli.cliId); if(!cli) return fecharPainelCli();
  if(_pcli.tq && _pcli.tq.it.tc && _pcli.tq.it.tc.ids){   // F1107 · o cartão recarregou: o painel segue a mesma tarefa, com os atribuídos e a estrela de agora
    const tq0 = _pcli.tq, g = ((_TQ.get(tq0.casoId)||{}).abertas||[]).find(x=>x.ids && x.ids.some(i=>tq0.it.tc.ids.includes(i)));
    if(g && g!==tq0.it.tc){ tq0.it.tc = tq0.r = g; tq0.it.data = g.lembrar_em; }
  }
  // F1379 · a linha sem caso (busca, WhatsApp) abre o caso do cliente: o quadro Prazo deixa pôr a data em vez de "Sem prazo"
  const ksP = _pcli.casos.split(",").map(id=>D.casoPorId.get(id)).filter(Boolean);
  const tq = _pcli.tq, it = tq ? tq.it : (document.body.contains(el) && itemDaLinha(el)) || itemDoCaso(ksP.find(x=>x.prazo) || ksP[0]);
  const k = it && it.k, ks = _pcli.casos.split(",").map(id=>D.casoPorId.get(id)).filter(Boolean);
  document.querySelectorAll(".cartao.pcli-on").forEach(x=>x.classList.remove("pcli-on")); el.classList.add("pcli-on");
  let p = document.getElementById("pcli");
  if(!p){ p = document.createElement("aside"); p.id = "pcli"; p.setAttribute("aria-label","Painel do cliente"); document.body.appendChild(p); }
  document.body.classList.add("pcli-aberto");
  const tel = telefonesDe(cli).find(t=>t.zap) || telefonesDe(cli)[0];
  const atr = k ? (D.atrDoCaso.get(k.id)||[]) : [], resp = (it && it.tc ? (it.tc.quem || [it.tc.colaborador_id]) : atr).map(id=>D.colPorId.get(id)).filter(Boolean);
  // F1342 · a recepção e o estagiário concluem a tarefa recebida, mas não reagendam (protótipo aprovado)
  const venc = it && it.data && it.data < hoje(), mov = it && reagendavel(it);
  const lista = k ? (listaDe(k)!=="—" ? listaDe(k).replace(/^\S+\s/,"") : NOME_FASE[k.fase]||"") : "";
  const dado = (rot, val, extra="") => `<div class="pcl-d"><span class="pcl-r">${rot}</span><span class="pcl-v">${val}</span>${extra}</div>`;
  const tipo = !it ? "" : it.fatal ? "Prazo fatal" : it.selo==="Volta à fila" ? "Prazo do Microsoft To Do" : it.selo || "Prazo do Microsoft To Do";
  const op = [["Hoje", hoje()], ["Amanhã", proxDiaUtil(somaDias(hoje(),1))], ["+7 dias", maisDias(7)]];   // F1338 · +7 dias
  // F1342 · a tarefa do CRM abre o painel próprio do protótipo aprovado: Tarefa no topo, com Concluir, Data e Responder;
  // o cliente, quem faz, a lista e as anotações seguem abaixo. A tarefa de prazo fatal traz o selo Prazo fatal no topo; a linha
  // do To Do e o prazo da anotação sem tarefa continuam no quadro Prazo
  // o rascunho do Responder (com o foco e o cursor) só volta se o painel continua na mesma tarefa
  const tf = !!(tq && it && it.tc && (it.tc.ids||[]).length), tx0 = tf && p.dataset.tq===String(tq.r && tq.r.id) ? p.querySelector(".pcl-tf .pcl-rsp-tx") : null;
  const rasc = tx0 ? tx0.value : "", foco = !!tx0 && document.activeElement===tx0, cur = tx0 ? tx0.selectionStart : 0;
  // F1342 · foco (teclado): abrir leva o foco ao painel; redesenhar devolve o foco ao mesmo botão do painel
  const ae = document.activeElement, chaveF = x => [x.dataset.pc||"", x.dataset.data||x.dataset.id||"", x.dataset.l||"", String(x.className).replace(/\b(on|sel)\b/g,"").replace(/\s+/g," ").trim()].join("|");   // o botão que liga e desliga (on, sel) é o mesmo
  const chave = p.contains(ae) && ae!==tx0 && ae.dataset ? chaveF(ae) : "", abriu = _pcli.abriu; _pcli.abriu = false;
  // F1384 · aberto pelo cartão Prazos e tarefas (ou pela linha da tarefa): apenas o cartão da tarefa (pedido do Paulo, 20.12.2026)
  if(tq) p.innerHTML = tf ? pclTarefa(tq, it, mov, cli) : `<div class="pcl-topo"><button type="button" class="pcl-x" data-pc="fechar" aria-label="Fechar o painel">×</button></div>
    <section class="pcl-cx pcl-so"><h3>Prazo${tipo ? `<span class="pcl-tipo${it.fatal ? " fatal" : ""}">${esc(tipo)}</span>` : ""}</h3>
      <p class="pcl-tf-cli">${esc(cli.nome)}${k ? ` · ${esc(tituloCaso(k))}` : ""} <button type="button" class="pa-lk" data-pc="ficha" title="Abrir a ficha">Abrir</button></p>
      ${pclPara(it.data, mov, op)}</section>
    ${pclOrigem(tq)}
    ${k ? `<section class="pcl-cx"><h3>Atribuição</h3><div class="pcl-seg" role="group" aria-label="Atribuir a">${equipeAtiva().filter(c=>c.nome!=="Todos").map(c=>`<button type="button" data-pc="para" data-id="${c.id}" title="${esc(c.nome.split(" ")[0])}" aria-label="${esc(c.nome.split(" ")[0])}" style="--av:${c.cor}"${atr.includes(c.id) ? ` class="on" aria-pressed="true"` : ` aria-pressed="false"`}${podeGravarCaso() ? "" : " disabled"}>${esc(c.inicial||c.nome[0])}</button>`).join("")}</div></section>` : ""}`;
  else p.innerHTML = `${tf ? pclTarefa(tq, it, mov) : `<div class="pcl-topo"><button type="button" class="pcl-x" data-pc="fechar" aria-label="Fechar o painel">×</button></div>`}
    <section class="pcl-cx pcl-cab"><div class="pcl-nl"><span class="avatar pcl-av" style="--av:${corDoNome(cli.nome)}">${esc(cli.nome[0])}</span><button type="button" class="pcl-nome" data-pc="nome" title="Copiar o nome">${esc(cli.nome)}</button>
      ${/* F676 · o WhatsApp à esquerda do Abrir; o telefone saiu do painel (pedido do Paulo, 21.11.2026) */""}<span class="pcl-acoes">${/* F1007 · a ⭐ entre o nome e o WhatsApp (pedido do Paulo, 03.12.2026) */""}${podeGravarCaso() ? `<button type="button" class="pcl-ic pcl-imp${estrelaCliAcesa(cli.id)?" on":""}" data-pc="estrela" title="Importante" aria-label="Importante" aria-pressed="${estrelaCliAcesa(cli.id)}">${IC_ESTRELA.replace(/width="13" height="13"/,'width="18" height="18"')}</button>` : ""}${tel ? `<button type="button" class="pcl-ic pcl-zap" data-pc="zap" title="Abrir o WhatsApp">${iconeFonte("zap")}<span class="sr-only">WhatsApp</span></button>` : ""}${/* F875/F880 · a Pasta ao lado do WhatsApp, também no celular (pedido do Paulo, 29.11.2026) */""}<button type="button" class="pcl-ic pcl-pasta" data-pc="pasta" title="${celular() ? "Abrir a pasta do cliente no Google Drive" : "Abrir a pasta do cliente no Windows Explorer"}">${CAD_IC.pasta}<span class="sr-only">Pasta</span></button><button type="button" class="btn-mini forte" data-pc="ficha" title="Abrir a ficha">Abrir</button></span></div>
      <div class="pcl-tags">${k && k.especie ? `<span class="pcl-tag">${esc(k.especie)}</span>` : ""}${lista ? `<span class="pcl-tag pcl-lis">${esc(lista)}</span>` : ""}</div>
      <div class="pcl-dados">
      ${dado("CPF", cli.cpf ? `<span class="pcl-cop" data-cop="${esc(cli.cpf)}" data-cop-msg="CPF copiado" title="Copiar o CPF">${esc(fmtCpf(cli.cpf))}</span>` : "sem CPF")}
      ${dado("Senha do Meu INSS", `<span class="pcl-senha">••••••</span>`, `<button type="button" class="pcl-ic" data-pc="senha" aria-label="Mostrar a senha do Meu INSS" title="Mostrar a senha">👁</button>`)}
      ${parceriaDe(cli, ks) ? dado("Parceria", esc(parceriaDe(cli, ks))) : ""}
      <div class="pcl-d pcl-larga"><span class="pcl-r">Parentesco</span><span class="pcl-v pcl-par">…</span></div></div></section>
    ${it && !tf ? `<section class="pcl-cx"><h3>Prazo${tipo ? `<span class="pcl-tipo${it.fatal ? " fatal" : ""}">${esc(tipo)}</span>` : ""}${tq && it.tc && (it.tc.ids||[]).length && podeGravarCaso() ? `<button type="button" class="pcl-ic pcl-imp${it.tc.importante ? " on" : ""}" data-pc="tqimp" title="Importante" aria-label="Importante" aria-pressed="${!!it.tc.importante}">${IC_ESTRELA.replace(/width="13" height="13"/,'width="18" height="18"')}</button>` : ""}</h3>
      ${pclPara(it.data, mov, op)}</section>` : ""}
    ${tq && !tf ? pclOrigem(tq) : ""}
    ${tq && k && podeGravarCaso() ? `<section class="pcl-cx"><h3>Lista</h3><div class="pcl-listas" role="group" aria-label="Mover o caso para a lista">${LISTAS_MOVER.map(([l])=>`<button type="button" class="esp-it${listaDe(k)===l ? " on" : ""}" data-pc="lista" data-l="${esc(l)}" aria-pressed="${listaDe(k)===l}">${esc(l)}</button>`).join("")}</div></section>` : ""}
    ${!it ? `<section class="pcl-cx"><h3>Prazo</h3><p class="pcl-venc">Sem prazo</p></section>` : ""}
    ${k || cli ? `${tq && it.tc && (it.tc.ids||[]).length ? pclAtribTarefa(it.tc) : `<section class="pcl-cx"><h3>Atribuição</h3><div class="pcl-seg" role="group" aria-label="Atribuir a">${equipeAtiva().filter(c=>c.nome!=="Todos").map(c=>`<button type="button" data-pc="para" data-id="${c.id}" title="${esc(c.nome.split(" ")[0])}" aria-label="${esc(c.nome.split(" ")[0])}" style="--av:${c.cor}"${c.id===(k ? atr[0] : (cli.campos||{}).atribuido) ? ` class="on" aria-pressed="true"` : ` aria-pressed="false"`}>${esc(c.inicial||c.nome[0])}</button>`).join("")}</div></section>`}
    ${k ? pclArqHtml(k) : ""}${pclAnotHtml(k)}`
    // F1003 · cliente sem caso formado: o mesmo quadro, gravando nas anotações do atendimento (pedido do Paulo, 01.12.2026)
    : `<section class="pcl-cx"><h3>Anotações</h3><textarea class="ae-nota" rows="2" placeholder="Escrever no atendimento…" aria-label="Escrever no atendimento"></textarea>
      <div class="pcl-fim"><button type="button" class="btn-mini forte" data-pc="anotar">Anotar</button></div>
      <div class="pcl-tl">${(n=>n.length ? n.map(a=>`<div class="pcl-ult">${pclNota({texto:a.texto, criado_em:a.em, autor_id:a.autor_id}, 1000)}</div>`).join("") : `<div class="pcl-ult">Sem anotação da equipe.</div>`)(((cli.campos||{}).atendimento||[]).slice(-5).reverse())}</div></section>`}`;
  Object.assign(p, {_it:it, _el:el, _atual:atr[0]||""});
  // a tarefa sem anotação (com título) não adivinha a origem pela data: o painel mostra o título dela, e a resposta fica no caso
  if(tq){ if(tf && !it.tc.andamento_id) tq.buscou = true; else pclBuscarOrigem(tq); }
  if(tf){
    pclTfCarregar(tq);
    const tx = p.querySelector(".pcl-tf .pcl-rsp-tx"), di = p.querySelector(".pcl-tf-data");
    p.dataset.tq = String(tq.r && tq.r.id);
    if(tx){ tx.value = rasc; if(foco){ tx.focus(); try{ tx.setSelectionRange(cur, cur); }catch(e){} } tx.onkeydown = e=>{ if(e.key==="Enter" && (e.ctrlKey||e.metaKey)){ e.preventDefault(); if(!e.repeat) pcliResponder(p, false); } }; }
    if(di) di.onchange = ()=>{ if(/^\d{4}-\d{2}-\d{2}$/.test(di.value) && di.value>=hoje()) pcliReagendar(p, di.value); };
  }
  if(chave){ const b = [...p.querySelectorAll("button,[tabindex]")].find(x=>chaveF(x)===chave); (b || p.querySelector(".pcl-x"))?.focus({preventScroll:true}); }
  else if(abriu) p.querySelector(".pcl-x")?.focus({preventScroll:true});
  ligarMiniCal(p.querySelector(".mcal"), d => pcliReagendar(p, d));
  p.onclick = e => { const b = e.target.closest("[data-pc]"); if(b){ e.stopPropagation(); pcliAcao(p, b, cli); } };
  const cid = cli.id;
  // F661 · a foto do WhatsApp ao lado do nome, como na ficha
  if(cli.foto_url) assinarFotosZap([cli]).then(()=>{ const u = zapFotos.get(cli.foto_url), av = _pcli && _pcli.cliId===cid && p.querySelector(".pcl-av");
    if(u && av) av.outerHTML = `<img class="avatar foto-zap pcl-av" src="${esc(u)}" alt="foto de ${esc(cli.nome)} no WhatsApp" title="clique para ampliar" onclick="verFotoGrande(this.src)">`; });
  api(`/rest/v1/vinculos?select=*&or=(cliente_id.eq.${cid},ligado_a.eq.${cid})`).catch(()=>[]).then(v=>{
    const s = _pcli && _pcli.cliId===cid && p.querySelector(".pcl-par"); if(!s) return; const t = parentesTexto(cli, v||[]); t ? s.textContent = t : s.closest(".pcl-d").remove(); }); // F665 · sem parente, o campo some

  // F665 · as 5 últimas anotações à vista; "Ver anotações anteriores" traz da sexta em diante (pedido do Paulo, 21.11.2026)
  pclCarregarUlt(p, cid);
}
// F1126 · o quadro de anotações nunca fica no esqueleto: sem caso diz isso; banco lento ou fora do ar desiste em 15 s e oferece Tentar de novo
function pclCarregarUlt(p, cid){
  const t0 = p.querySelector(".pcl-ult"); if(!t0 || !_pcli || _pcli.cliId!==cid) return;
  if(!_pcli.casos){ t0.textContent = "Sem anotação da equipe."; return; }
  const casos = _pcli.casos, ks = casos.split(",").map(id=>D.casoPorId.get(id)).filter(Boolean);
  // F1382 · as tarefas do caso (_TQ) vêm junto: o bloco Tarefas abertas e o selo da tarefa concluída sob a anotação
  const novo = _pcli.paTq!==casos; _pcli.paTq = casos;   // na abertura do painel as tarefas vêm frescas; no redesenho, da memória
  const tqs = Promise.all(ks.filter(k=>novo || !_TQ.has(k.id)).map(k=>tqCarregar(k).catch(()=>{})));
  const notas = api(`/rest/v1/andamentos?select=id,caso_id,responde_a,texto,criado_em,autor_id,origem&caso_id=in.(${casos})&origem=not.in.(${[...new Set([...ORIGENS_ROBO, ...ORIGENS_OFICIAIS])].join(",")})&excluir=not.is.true&order=criado_em.desc&limit=15`, {signal:AbortSignal.timeout(15000)}).catch(()=>null);
  Promise.all([notas, tqs]).then(([r])=>{ if(r) r = dbSemVersoes(r);
    const t = _pcli && _pcli.cliId===cid && _pcli.casos===casos && p.querySelector(".pcl-ult"); if(!t) return;
    p._paNotas = null;
    if(r && r.length) t.outerHTML = pclNotasHtml(p, r);
    pclTqsPintar(p, ks);   // F1383 · depois das anotações: a tarefa de anotação à vista fica dentro dela
    if(r==null) return t.innerHTML = `Não carregou. <button type="button" class="btn-mini" data-pc="ult">Tentar de novo</button>`;
    if(!r.length) return t.textContent = "Sem anotação da equipe neste caso.";
  });
}
// ════════════════════════════════════════════════════════════════════════
// F1382 · ANOTAÇÕES DO PAINEL LATERAL (proposta aprovada pelo Paulo, 20.12.2026, https://claude.ai/artifact/UYet2UxAPiZHP3mHVyHh3o):
// as mesmas anotações do cartão Andamentos do Escritório, no padrão do painel. O campo escreve a anotação ou, em "+ Tarefa",
// cria a tarefa com Quem faz e Quando; as tarefas abertas ficam em destaque âmbar; cada anotação tem Responder e + Tarefa
// ════════════════════════════════════════════════════════════════════════
const pclGrava = () => podeGravarCaso() && !(typeof semAnotar==="function" && semAnotar());
const pclTfDias = () => ((typeof soAnotacao==="function" && soAnotacao()) ? [["Hoje", hoje()], ["Amanhã", maisDias(1)]]   // F1224 · a recepção não escolhe data
  : [["Hoje", hoje()], ["Amanhã", maisDias(1)], ["+3 dias", maisDias(3)], ["+7 dias", maisDias(7)]]).filter((o, i, l)=>l.findIndex(x=>x[1]===o[1])===i);
// o modo, quem faz e a data sobrevivem ao redesenho do painel enquanto ele mostra o mesmo caso
function pclPa(k){
  if(!_pcli.pa || _pcli.pa.casoId!==k.id){ const gente = pessoasQueFazem(), atr = (D.atrDoCaso && D.atrDoCaso.get(k.id)) || [];
    _pcli.pa = {casoId:k.id, modo:"nota", quem:[gente.some(c=>c.id===atr[0]) ? atr[0] : eu.id], data:new Date().getHours() < 20 ? hoje() : maisDias(1)}; }
  return _pcli.pa;
}
function pclPaRes(pa){
  const nomes = pa.quem.map(id=>id===eu.id ? "você" : ((D.colPorId.get(id)||{}).nome||"").split(" ")[0]).filter(Boolean);
  return nomes.length ? `Tarefa para ${nomes.join(" e ")} até ${fmtBarra(pa.data).slice(0,5)}` : "Marque quem faz";
}
function pclAnotHtml(k){
  const g = pclGrava() && !!k, pa = k ? pclPa(k) : {modo:"nota", quem:[], data:hoje()}, tf = g && pa.modo==="tf", outra = !pclTfDias().some(([,d])=>d===pa.data);
  const rec = typeof soAnotacao==="function" && soAnotacao();
  return `<section class="pcl-cx pa-sec${tf ? " modo-tf" : ""}"><h3>Anotações<span class="pa-cont" hidden></span></h3>
    <textarea class="ae-nota" rows="2" placeholder="${tf ? "O que fazer…" : "Escrever no caso…"}" aria-label="Escrever no caso" onfocus="this.closest('.pa-sec').classList.add('escrevendo')"></textarea>
    ${g ? `<div class="pa-tf-op"><div class="pa-lin"><span class="pcl-rot">Quem faz:</span><div class="pcl-seg" role="group" aria-label="Quem faz">${pessoasQueFazem().map(c=>`<button type="button" data-pc="pa-quem" data-id="${c.id}" title="${esc(c.nome.split(" ")[0])}" aria-label="${esc(c.nome.split(" ")[0])}" aria-pressed="${pa.quem.includes(c.id)}" style="--av:${c.cor}"${pa.quem.includes(c.id) ? ` class="on"` : ""}>${esc(c.inicial||c.nome[0])}</button>`).join("")}</div></div>
      <div class="pa-lin pcl-dias" role="group" aria-label="Quando"><span class="pcl-rot">Quando:</span>${pclTfDias().map(([r, d])=>`<button type="button" class="esp-it${d===pa.data ? " on" : ""}" data-pc="pa-dia" data-data="${d}" aria-pressed="${d===pa.data}" title="${fmtBarra(d)}">${r}</button>`).join("")}${rec ? "" : `<button type="button" class="esp-it${outra ? " on" : ""}" data-pc="pa-outra" aria-pressed="${outra}">Outra</button><input type="date" class="pa-data" min="${hoje()}" value="${pa.data}" aria-label="Data da tarefa"${outra ? "" : " hidden"}>`}</div></div>` : ""}
    <div class="pcl-fim"><span class="pa-res" aria-live="polite">${tf ? esc(pclPaRes(pa)) : ""}</span>${g ? `<span class="pcl-dias pa-modo"><button type="button" class="esp-it${tf ? " on" : ""}" data-pc="pa-modo" aria-pressed="${tf}" title="Transformar o que foi escrito em tarefa">+ Tarefa</button></span>` : ""}<button type="button" class="btn-mini forte" data-pc="anotar">${tf ? "Criar tarefa" : "Anotar"}</button></div>
    <div class="pa-tqs"></div>
    <p class="pa-rot">Anotações</p>
    <div class="pcl-tl"><div class="pcl-ult"><div class="sk-caixa" aria-busy="true"><span class="sk" style="height:14px"></span><span class="sk" style="height:14px;width:60%"></span></div></div></div>
    <button type="button" class="ae-mais" data-pc="ant">Ver anotações anteriores</button><div class="pcl-ant"></div></section>`;
}
// liga e desliga o modo, quem faz e a data sem redesenhar o painel (o texto escrito fica)
function pclPaPintar(p){
  const s = p.querySelector(".pa-sec"), pa = _pcli && _pcli.pa; if(!s || !pa) return;
  const tf = pa.modo==="tf", outra = !pclTfDias().some(([,d])=>d===pa.data);
  s.classList.toggle("modo-tf", tf);
  s.querySelectorAll("[data-pc=pa-modo]").forEach(b=>{ const on = tf; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  s.querySelectorAll("[data-pc=pa-quem]").forEach(b=>{ const on = pa.quem.includes(b.dataset.id); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  s.querySelectorAll("[data-pc=pa-dia],[data-pc=pa-outra]").forEach(b=>{ const on = b.dataset.pc==="pa-outra" ? outra : b.dataset.data===pa.data; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  const ta = s.querySelector(".ae-nota"); if(ta) ta.placeholder = tf ? "O que fazer…" : "Escrever no caso…";
  s.querySelector(".pa-res").textContent = tf ? pclPaRes(pa) : "";
  s.querySelector("[data-pc=anotar]").textContent = tf ? "Criar tarefa" : "Anotar";
}
async function pclPaAcao(p, b, a){
  const pa = _pcli && _pcli.pa, caso = b.dataset.caso, k = caso && D.casoPorId.get(caso);
  if(a==="pa-modo"){ if(!pa) return; pa.modo = pa.modo==="tf" ? "nota" : "tf"; pclPaPintar(p); return p.querySelector(".pa-sec .ae-nota")?.focus(); }
  if(a==="pa-quem"){ if(!pa) return; const id = b.dataset.id; pa.quem = pa.quem.includes(id) ? pa.quem.filter(x=>x!==id) : [...pa.quem, id]; return pclPaPintar(p); }
  if(a==="pa-dia"){ if(!pa) return; pa.data = b.dataset.data; const i = p.querySelector(".pa-data"); if(i){ i.hidden = true; i.value = pa.data; } return pclPaPintar(p); }
  if(a==="pa-outra"){ const i = p.querySelector(".pa-data"); if(!i) return; i.hidden = false; i.onchange = ()=>{ if(/^\d{4}-\d{2}-\d{2}$/.test(i.value) && i.value>=hoje()){ pa.data = i.value; pclPaPintar(p); } };
    i.focus(); if(i.showPicker) try{ i.showPicker(); }catch(e){} return; }
  // a resposta à anotação: caixa própria sob a anotação, gravada com responde_a (a ponte leva ao To Do como as outras)
  if(a==="pa-resp"){ const u = b.closest(".pcl-ult"); let box = u.querySelector(".pa-rbox");
    if(!box){ u.insertAdjacentHTML("beforeend", `<div class="pa-rbox" hidden><textarea class="ae-nota pa-rtx" rows="2" placeholder="Responder a esta anotação…" aria-label="Responder a esta anotação"></textarea><div class="pcl-fim"><button type="button" class="btn-mini forte" data-pc="pa-resp-ok" data-caso="${b.dataset.caso}" data-id="${b.dataset.id}">Responder</button></div></div>`); box = u.querySelector(".pa-rbox"); }
    box.hidden = !box.hidden; b.setAttribute("aria-expanded", String(!box.hidden)); if(!box.hidden) box.querySelector("textarea").focus(); return; }
  if(a==="pa-resp-ok"){ const ta = b.closest(".pa-rbox").querySelector("textarea"), txt = ta.value.trim(); if(!k) return; if(!txt) return aviso("Escreva a resposta");
    let undo; try{ undo = await notaNoCaso(k, txt, b.dataset.id); }catch(e){ return aviso("Não gravou: tente de novo"); }
    repintaExt(k); pcliMontar();
    return avisoDesfazer("Resposta anotada", async ()=>{ await undo(); repintaExt(k); pcliMontar(); aviso("Resposta desfeita", false); }, 30000); }
  if(a==="pa-tf"){ if(!k) return; const n = p._paNotas && p._paNotas.get(b.dataset.id);
    if(await tarefaDaAnotacao(caso, b.dataset.id, n ? {...n} : null)===true) pcliMontar(); return; }
  if(a==="pa-conc"){ if(!k) return; await tqConcluir(caso, b.dataset.id, true); return pcliMontar(); }
  if(a==="pa-nd"){ const bx = b.closest(".pa-tq").querySelector(".pa-nd"); bx.hidden = !bx.hidden; b.setAttribute("aria-expanded", String(!bx.hidden)); return; }
  if(a==="pa-nd-ok") return pclTqReagendar(p, caso, b.dataset.id, b.dataset.data);
  if(a==="pa-abrir"){ if(!k) return; if(!_TQ.has(caso)) await tqCarregar(k); return tqAbrir(caso, b.dataset.id, p._el); }
}
// "+ Tarefa" no campo: a anotação é a própria tarefa (como o + Tarefa do cartão sem anotação), com uma linha por quem faz
async function pclCriarTarefa(p, k, ta, txt){
  const pa = _pcli.pa, gente = pessoasQueFazem(), quem = pa.quem.filter(id=>gente.some(c=>c.id===id)), data = pa.data;
  if(!quem.length) return aviso("Escolha quem faz a tarefa");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(data||"") || data < hoje()) return aviso("Escolha uma data de hoje em diante");
  if(_tdGravando) return; _tdGravando = true;
  let f;
  try{
    [f] = await api(`/rest/v1/andamentos`,{method:"POST",headers:{Prefer:"return=representation"}, body:JSON.stringify({caso_id:k.id, autor_id:eu.id, texto:txt, ao_todo:true})}) || [];
    if(!f) throw new Error("sem resposta");
    (await postTarefas(quem.map(id=>({andamento_id:f.id, caso_id:k.id, colaborador_id:id, atribuido_por:eu.id, lembrar_em:data, natureza:"compromisso", caminho:"painel"})))).forEach(tarefaNaMemoria);
  }catch(e){
    if(f) await api(`/rest/v1/andamentos?id=eq.${f.id}`,{method:"DELETE"}).catch(()=>{});   // sem a tarefa, a anotação que nasceu para ela sai também
    _tdGravando = false; return aviso("Não gravei a tarefa: tente de novo");
  }
  _tdGravando = false;
  if(Array.isArray(D._andsFicha) && clienteAberto===k.cliente_id) D._andsFicha.unshift(f);
  if(/@\p{L}/u.test(txt)) criarMencoes(txt, k.id, f.id).catch(()=>{});
  _ultAnot.clear(); ta.value = ""; pa.modo = "nota";
  await tqCarregar(k); repintaExt(k); pcliMontar();
  const nomes = quem.map(id=>((D.colPorId.get(id)||{}).nome||"").split(" ")[0]).join(" e ");
  avisoDesfazer(`Tarefa para ${nomes}, ${tdSem(data)} ${fmtBarra(data).slice(0,5)}`, async ()=>{
    try{ await api(`/rest/v1/andamentos?id=eq.${f.id}`,{method:"DELETE"}); }catch(e){ return aviso("Não foi possível desfazer"); }   // as tarefas saem junto (cascata)
    D.tarefasPorCaso.set(k.id, (D.tarefasPorCaso.get(k.id)||[]).filter(t=>t.andamento_id!==f.id));
    if(Array.isArray(D._andsFicha)) D._andsFicha = D._andsFicha.filter(x=>x.id!==f.id);
    _ultAnot.clear(); await tqCarregar(k); repintaExt(k); pcliMontar();
  }, 30000);
}
// as tarefas abertas do CRM no caso do painel, em destaque âmbar (vencida em vermelho claro), das mais próximas às mais distantes
// F1383 · a tarefa aberta dentro da anotação que a criou, em cor própria, resolvida no painel: Concluir, Nova data e Responder (pedido do Paulo, 20.12.2026)
const pclTqDaNota = (t, id) => t.andamento_id===id || (t.andamentos && t.andamentos.responde_a===id);
function pclTqHtml(k, r){
  const nome = id => id===eu.id ? "você" : ((D.colPorId.get(id)||{}).nome||"").split(" ")[0], g = podeGravarCaso();
  const venc = r.lembrar_em < hoje(), quem = [...new Set(r.quem||[])], au = D.colPorId.get(quem[0]);
  const pediu = r.atribuido_por && !quem.includes(r.atribuido_por) ? ` · pedida por ${esc(nome(r.atribuido_por))}` : "";
  const at = `data-caso="${k.id}" data-id="${r.id}"`, nd = g && reagendavel(tqItem(k, r));
  return `<div class="pa-tq${venc ? " venc" : ""}" data-tq="${r.id}">${au ? `<span class="pcl-au" style="--av:${au.cor}" title="${esc(au.nome.split(" ")[0])}">${esc(au.inicial||au.nome[0])}</span>` : ""}<span class="ae-cab"><span class="pa-dt${venc ? " venc" : ""}">${venc ? "Venceu" : "Até"} ${fmtBarra(r.lembrar_em).slice(0,5)}</span>${quem.length===1 && quem[0]===eu.id ? "Sua tarefa" : `Tarefa de ${esc(quem.map(nome).join(" e "))}`}${pediu}</span><span class="pa-txt">${esc(r.desc||"Tarefa")}</span>`
    + `<div class="pa-ac">${g && (quem.includes(eu.id) || !soAnotacao() && !r.repetir) ? `<button type="button" class="btn-mini forte" data-pc="pa-conc" ${at}>Concluir</button>` : ""}${nd ? `<button type="button" class="pa-lk" data-pc="pa-nd" ${at} aria-expanded="false">Nova data</button>` : ""}${g && r.andamento_id ? `<button type="button" class="pa-lk" data-pc="pa-resp" data-caso="${k.id}" data-id="${r.andamento_id}" aria-expanded="false">Responder</button>` : ""}</div>`
    + (nd ? `<div class="pa-nd" hidden><div class="pcl-dias">${[["Hoje", hoje()], ["Amanhã", maisDias(1)], ["+7", maisDias(7)]].map(([rot, x])=>`<button type="button" class="esp-it" data-pc="pa-nd-ok" ${at} data-data="${x}" title="${fmtBarra(x)}">${rot}</button>`).join("")}<input type="date" class="pa-nd-dt" min="${hoje()}" aria-label="Outra data" onchange="if(this.value>=hoje())pclTqReagendar(document.getElementById('pcli'),'${k.id}','${r.id}',this.value)"></div></div>` : "") + `</div>`;
}
async function pclTqReagendar(p, casoId, id, d){
  const k = D.casoPorId.get(casoId), r = k && ((_TQ.get(casoId)||{}).abertas||[]).find(x=>String(x.id)===String(id)); if(!r) return;
  const antes = r.lembrar_em; let av = null;
  await extReagendar({_it: tqItem(k, r)}, d, ()=>tqApagarAviso(av));
  if(antes!==r.lembrar_em) av = tqAvisarAutor(k, r, `🗓 ${(eu.nome||"").split(" ")[0]} mudou a tarefa de ${(D.cliPorId.get(k.cliente_id)||{}).nome||"cliente"} de ${fmtBarra(antes)} para ${fmtBarra(d)}: ${String(r.desc||"").slice(0,120)}`);
  await tqCarregar(k); pcliMontar();
}
function pclTqsPintar(p, ks){
  const box = p.querySelector(".pa-tqs"), cont = p.querySelector(".pa-cont"); if(!box) return;
  const ts = ks.flatMap(k=>((_TQ.get(k.id)||{}).abertas||[]).filter(r=>(r.ids||[]).length && r.natureza!=="todo").map(r=>({k, r})))
    .sort((x, y)=>x.r.lembrar_em.localeCompare(y.r.lembrar_em));
  if(cont){ cont.hidden = !ts.length; cont.textContent = `${ts.length} tarefa${ts.length>1 ? "s abertas" : " aberta"}`; }
  const vis = p._paNotas || new Map(), soltas = ts.filter(({r})=>![...vis.keys()].some(id=>pclTqDaNota(r, id)));
  box.innerHTML = soltas.length ? `<p class="pa-rot">Tarefas abertas</p><div class="pcl-tl">${soltas.map(({k, r})=>`<div class="pcl-ult">${pclTqHtml(k, r)}</div>`).join("")}</div>` : "";
  for(const n of p.querySelectorAll(".pcl-ult[data-nota]")){ const bx = n.querySelector(".pa-tqn"); if(!bx) continue;
    bx.innerHTML = ts.filter(({r})=>pclTqDaNota(r, n.dataset.nota)).map(({k, r})=>pclTqHtml(k, r)).join(""); }
}
// a anotação com as respostas recuadas sob ela, o selo da tarefa concluída e os botões Responder e + Tarefa
function pclNotasHtml(p, r){
  const ids = new Set(r.map(a=>a.id)), g = pclGrava(), topo = r.filter(a=>!a.responde_a || !ids.has(a.responde_a));
  p._paNotas = new Map(r.map(a=>[a.id, a]));
  return topo.map(a=>{
    const resp = r.filter(x=>x.responde_a===a.id).reverse();
    const feitas = ((_TQ.get(a.caso_id)||{}).feitas||[]).filter(t=>t.andamento_id===a.id || (t.andamentos && t.andamentos.responde_a===a.id));
    const selo = feitas.map(t=>`<span class="pa-selo">✔ Tarefa de ${esc([...new Set(t.quem||[])].map(id=>((D.colPorId.get(id)||{}).nome||"").split(" ")[0]).join(" e "))} concluída em ${fmtBarra(dataSP(t.concluida_em)).slice(0,5)}</span>`).join("");
    const rs = resp.map(x=>{ const au = D.colPorId.get(x.autor_id);
      return `<div class="pa-resp"><span class="ae-cab">↳ ${esc(fmtBarra(dataSP(x.criado_em)).slice(0,5))}${au ? " · "+esc(au.nome.split(" ")[0]) : ""}</span><span class="pa-txt">${esc(String(x.texto||"").replace(/^↳\s*/, "").slice(0,1000))}</span></div>`; }).join("");
    const at = `data-caso="${a.caso_id}" data-id="${a.id}"`;
    const ac = g && a.caso_id ? `<div class="pa-ac"><button type="button" class="pa-lk" data-pc="pa-resp" ${at} aria-expanded="false">Responder</button><button type="button" class="pa-lk" data-pc="pa-tf" ${at} title="Criar uma tarefa desta anotação">+ Tarefa</button></div>` : "";
    return `<div class="pcl-ult" data-nota="${a.id}">${pclNota(a, 1000)}<div class="pa-tqn"></div>${selo}${rs}${ac}</div>`;
  }).join("");
}
// F1003 · a tarefa pessoal no mesmo painel: título, Prazo com Hoje/Amanhã/Outra e o mês, e Anotações (tarefas.anotacoes)
function pcliTarefa(el){
  el = [...document.querySelectorAll(".cartao[data-tarefa]")].find(x=>(x.dataset.sel||"")===_pcli.sel) || el; _pcli.el = el;
  const it = el.dataset.sel && _agIt.get(el.dataset.sel), t = it && it.t; if(!t) return fecharPainelCli();
  document.querySelectorAll(".cartao.pcli-on").forEach(x=>x.classList.remove("pcli-on")); el.classList.add("pcli-on");
  let p = document.getElementById("pcli");
  if(!p){ p = document.createElement("aside"); p.id = "pcli"; p.setAttribute("aria-label","Painel da tarefa"); document.body.appendChild(p); }
  document.body.classList.add("pcli-aberto");
  const venc = it.data && it.data < hoje(), mov = reagendavel(it), notas = [...(t.anotacoes||[]),
    // F1041 · o corpo da tarefa no To Do (data ISO e inicial de quem anotou, sync_todo.py) entra na mesma linha do tempo
    ...(t.anotacoes_todo||[]).map(a=>({texto:a.texto, em:a.data||"",
      autor_id:((D.colaboradores||[]).find(c=>c.inicial===a.inicial)||{}).id}))].sort((x,y)=>(y.em||"").localeCompare(x.em||"")).slice(0,5);
  const op = [["Hoje", hoje()], ["Amanhã", proxDiaUtil(somaDias(hoje(),1))]];
  p.innerHTML = `<div class="pcl-topo"><button type="button" class="pcl-x" data-pc="fechar" aria-label="Fechar o painel">×</button></div>
    <section class="pcl-cx pcl-cab"><div class="pcl-nl"><span class="avatar pcl-av" style="--av:var(--sist)">P</span><span class="pcl-nome">${esc(t.titulo||"Tarefa")}</span></div>
      <div class="pcl-tags"><span class="pcl-tag">Tarefa pessoal</span></div></section>
    ${podeGravarCaso() ? `<section class="pcl-cx"><h3>Atribuição</h3><div class="pcl-dias">${equipeAtiva().map(c=>`<button type="button" class="esp-it${c.id===t.particular_de?" sel":""}" data-pc="tpara" data-id="${c.id}" aria-pressed="${c.id===t.particular_de}" title="${c.id===t.particular_de?"Tirar a atribuição":"Atribuir a "+esc(c.nome.split(" ")[0])}">${esc(c.nome.split(" ")[0])}</button>`).join("")}</div></section>` : ""}
    <section class="pcl-cx"><h3>Prazo<span class="pcl-tipo">Tarefa do escritório</span></h3>
      <p class="pcl-venc${venc ? " venc" : ""}">${it.data ? esc(fmtBarra(it.data)) : "Sem data"}</p>
      ${podeGravarCaso() ? `<button type="button" class="btn-mini forte pcl-concluir" style="margin:0 0 8px" data-pc="concluir" title="Concluir a tarefa e abrir a seguinte">Concluir</button>` : ""}
      ${mov ? `<div class="pcl-dias"><span class="pcl-rot">Reagendar para:</span>${op.map(([r,d])=>`<button type="button" class="esp-it" data-pc="dia" data-data="${d}" title="${fmtBarra(d)}">${r}</button>`).join("")}<button type="button" class="esp-it pcl-outra" data-pc="outra" title="Escolher outra data">Outra</button></div>${miniCal(hoje(), it.data)}` : ""}</section>
    <section class="pcl-cx"><h3>Anotações</h3><textarea class="ae-nota" rows="2" placeholder="Escrever na tarefa…" aria-label="Escrever na tarefa"></textarea>
      <div class="pcl-fim"><button type="button" class="btn-mini forte" data-pc="anotar">Anotar</button></div>
      <div class="pcl-tl">${notas.length ? notas.map(a=>`<div class="pcl-ult">${pclNota({texto:a.texto, criado_em:a.em, autor_id:a.autor_id}, 1000)}</div>`).join("") : `<div class="pcl-ult">Sem anotação.</div>`}</div></section>`;
  Object.assign(p, {_it:it, _el:el});
  ligarMiniCal(p.querySelector(".mcal"), d => pcliReagendar(p, d));
  p.onclick = async e => { const b = e.target.closest("[data-pc]"); if(!b) return; e.stopPropagation(); const a = b.dataset.pc;
    if(a==="fechar") return fecharPainelCli();
    if(a==="outra") return p.classList.toggle("pcl-cal-on");
    if(a==="dia") return pcliReagendar(p, b.dataset.data);
    // F1280 · a atribuição do lembrete sem cliente: tarefas.particular_de, de quem o Meu Dia mostra (Paulo, 14.12.2026)
    if(a==="tpara"){ const antes = t.particular_de||null, para = b.dataset.id===antes ? null : b.dataset.id;
      const grava = v => api(`/rest/v1/tarefas?id=eq.${t.id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({particular_de:v})});
      t.particular_de = para;
      try{ await grava(para); }catch(err){ t.particular_de = antes; return aviso("Não gravou: tente de novo"); }
      render(); pcliMontar(); return avisoDesfazer(para ? `Atribuído a ${D.colPorId.get(para).nome.split(" ")[0]}` : "Atribuição retirada", async ()=>{ t.particular_de = antes; await grava(antes); render(); pcliMontar(); }, 30000); }
    if(a==="anotar"){ const ta = p.querySelector(".ae-nota"), txt = ta.value.trim(); if(!txt) return aviso("Escreva a anotação");
      const antes = t.anotacoes||[], grava = v => api(`/rest/v1/tarefas?id=eq.${t.id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({anotacoes:v})});
      t.anotacoes = [...antes, {em:new Date().toISOString(), autor_id:eu.id, texto:txt}];
      try{ await grava(t.anotacoes); }catch(err){ t.anotacoes = antes; return aviso("Não gravou: tente de novo"); }
      pcliMontar(); return avisoDesfazer("Anotado", async ()=>{ t.anotacoes = antes; await grava(antes); pcliMontar(); aviso("Anotação desfeita", false); }, 30000); } };
}
// F663 · proposta A (19.11.2026): anotação em linha do tempo com a inicial quadrada do autor na cor dele
function pclNota(a, max){ const au = a.autor_id && D.colPorId.get(a.autor_id), t = a.texto||"";
  return `${au ? `<span class="pcl-au" style="--av:${au.cor}" title="${esc(au.nome.split(" ")[0])}">${esc(au.inicial||au.nome[0])}</span>` : ""}<span class="ae-cab">${esc(fmtBarra(dataSP(a.criado_em)))}${au ? " · "+esc(au.nome.split(" ")[0]) : ""}</span><span class="pa-txt">${esc(max ? t.slice(0,max) : t)}</span>`; }
async function pcliAcao(p, b, cli){
  const a = b.dataset.pc;
  if(a==="fechar") return fecharPainelCli();
  if(a==="nome") return copiar(cli.nome, "Nome copiado");
  if(a==="estrela"){ await estrelaFicha(cli.id); if(visao!=="importante") render(); return pcliMontar(); }
  if(a==="ult"){ b.closest(".pcl-ult").textContent = "Carregando…"; return pclCarregarUlt(p, cli.id); }
  if(a==="ant"){ const box = p.querySelector(".pcl-ant"); if(box.innerHTML){ box.innerHTML = ""; b.textContent = "Ver anotações anteriores"; return; }
    b.textContent = "Ocultar anotações anteriores"; box.textContent = "Carregando…";
    if(!_pcli || !_pcli.casos){ box.textContent = "Sem anotações anteriores."; return; }
    let r = await api(`/rest/v1/andamentos?select=texto,criado_em,autor_id,origem&caso_id=in.(${_pcli.casos})&origem=not.in.(${[...new Set([...ORIGENS_ROBO, ...ORIGENS_OFICIAIS])].join(",")})&excluir=not.is.true&order=criado_em.desc&offset=5&limit=50`, {signal:AbortSignal.timeout(15000)}).catch(()=>null);
    if(!box.isConnected) return;
    box.classList.add("pcl-tl"); if(r) r = dbSemVersoes(r); box.innerHTML = r==null ? "Não carregou: tente de novo" : r.length ? r.map(x=>`<div class="pcl-ult">${pclNota(x)}</div>`).join("") : "Sem anotações anteriores.";
    return; }
  if(a==="pasta") return celular() ? abrirDrive(cli.id) : abrirExplorer(cli.id);   // F880 · no celular não há Explorer: a pasta abre no Google Drive
  if(a==="ficha"){ const el = p._el; fecharPainelCli(); celInicio = temaV10() && celular(); return document.body.contains(el) ? abrirDaLinha(el) : abrirFicha(cli.id); }
  if(a==="senha"){ const cr = await senhaMeuInss(cli.id), s = p.querySelector(".pcl-senha"); if(!cr) return aviso("Sem senha do Meu INSS na ficha");
    if(s.dataset.vis){ return copiar(cr.valor, "Senha copiada 📋"); } s.textContent = cr.valor; s.dataset.vis = 1; b.title = "Copiar a senha"; return; }
  if(a==="zap"){ const tel = celular() && (telefonesDe(cli).find(t=>t.zap) || telefonesDe(cli)[0]); fecharPainelCli(); return tel ? zapDoNumero(tel.numero) : fichaComZap(cli.id); }
  if(a==="outra"){ const di = p.querySelector(".pcl-tf-data"); if(di){ di.hidden = false; di.focus(); try{ di.showPicker(); }catch(e){} return; } }
  if(a==="outra"){ b.setAttribute("aria-expanded", p.classList.toggle("pcl-cal-on")); return; } // F664 · no celular o calendário só abre pelo Outra
  if(a==="dia") return pcliReagendar(p, b.dataset.data);
  if(a==="para" && !(p._it && p._it.k)){   // F1003 · cliente sem caso: a atribuição fica em clientes.campos.atribuido
    const antes = cli.campos||{}, para = b.dataset.id===antes.atribuido ? null : b.dataset.id;
    const grava = campos => api(`/rest/v1/clientes?id=eq.${cli.id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({campos})});
    cli.campos = {...antes, atribuido:para};
    try{ await grava(cli.campos); }catch(e){ cli.campos = antes; return aviso("Não gravou: tente de novo"); }
    pcliMontar(); return avisoDesfazer(para ? `Atribuído a ${D.colPorId.get(para).nome.split(" ")[0]}` : "Atribuição retirada", async ()=>{ cli.campos = antes; await grava(antes); pcliMontar(); }, 30000); }
  if(a==="para"){ const k = p._it && p._it.k, de = p._atual, para = b.dataset.id; if(!k || para===de) return;
    const u = await passarComDesfazer(k, para, de).catch(()=>null); if(!u) return aviso("Não gravou: tente de novo");
    repintaExt(k); pcliMontar(); return avisoDesfazer(`Atribuído a ${D.colPorId.get(para).nome.split(" ")[0]}`, async ()=>{ await u(); repintaExt(k); pcliMontar(); }, 30000); }
  if(a==="tqimp"){ const tq = _pcli.tq; await tqImportante(tq.casoId, tq.it.tc.id); return pcliMontar(); }
  if(a==="tqpara") return pcliAtribTarefa(b.dataset.id);
  if(a==="lista"){ const k = p._it && p._it.k; if(!k || listaDe(k)===b.dataset.l) return; await moverCaso(k.id, b.dataset.l); if(clienteAberto===k.cliente_id) repintarFicha(); return pcliMontar(); }
  if(a==="resp"){ const box = p.querySelector(".pcl-rsp"); box.hidden = !box.hidden; b.setAttribute("aria-expanded", String(!box.hidden)); if(!box.hidden) box.querySelector("textarea").focus(); return; }
  if(a==="concluir") return pcliConcluir(p);
  if(a==="resp-anotar" || a==="resp-concluir") return pcliResponder(p, a==="resp-concluir");
  if(a.startsWith("pa-")) return pclPaAcao(p, b, a);
  if(a==="anotar"){
    const ta = p.querySelector(".ae-nota:not(.pcl-rsp-tx):not(.pa-rtx)"), txt = ta.value.trim(), k = p._it && p._it.k; if(!txt) return aviso(_pcli && _pcli.pa && _pcli.pa.modo==="tf" && k ? "Escreva o que fazer" : "Escreva a anotação");
    if(k && _pcli && _pcli.pa && _pcli.pa.modo==="tf" && p.querySelector(".pa-sec")) return pclCriarTarefa(p, k, ta, txt);
    if(!k){ const antes = cli.campos||{}, nota = {em:new Date().toISOString(), quem:(eu.nome||"").split(" ")[0], autor_id:eu.id, texto:txt};
      const grava = campos => api(`/rest/v1/clientes?id=eq.${cli.id}`, {method:"PATCH", headers:{Prefer:"return=minimal"}, body:JSON.stringify({campos})});
      cli.campos = {...antes, atendimento:[...(antes.atendimento||[]), nota]};
      try{ await grava(cli.campos); }catch(e){ cli.campos = antes; return aviso("Não gravou: tente de novo"); }
      pcliMontar(); return avisoDesfazer("Anotado", async ()=>{ cli.campos = antes; await grava(antes); pcliMontar(); aviso("Anotação desfeita", false); }, 30000); }
    let undo; try{ undo = await notaNoCaso(k, txt); }catch(e){ return aviso("Não gravou: tente de novo"); }
    ta.value = ""; repintaExt(k); pcliMontar();
    avisoDesfazer("Anotado", async ()=>{ await undo(); repintaExt(k); pcliMontar(); aviso("Anotação desfeita", false); }, 30000);
  }
}
// F1105 · a anotação que traz o prazo, em destaque, com o Responder; o Responder anota em resposta a ela ou conclui (pedido do Paulo, 06.12.2026)
function pclOrigem(tq){
  const a = tq.a, iso = tq.it.data;
  const corpo = a ? (au => `${au ? `<span class="pcl-au" style="--av:${au.cor}" title="${esc(au.nome.split(" ")[0])}">${esc(au.inicial||au.nome[0])}</span>` : ""}<span class="ae-cab">${esc(fmtBarra(dataSP(a.criado_em)))}${au ? " · "+esc(au.nome.split(" ")[0]) : ""}</span>${tqMarcar(a.texto||"", iso)}`)(a.autor_id && D.colPorId.get(a.autor_id))
    : tq.buscou ? "Nenhuma anotação do caso traz esta data." : `<span class="sk" style="height:14px"></span>`;
  return `<section class="pcl-cx pcl-orig"><h3>Anotação do prazo</h3><div class="pcl-orig-tx">${corpo}</div>
    ${podeGravarCaso() ? `<button type="button" class="btn-mini forte pcl-rsp-bt" data-pc="resp" aria-expanded="false">Responder</button>
    <div class="pcl-rsp" hidden><textarea class="ae-nota pcl-rsp-tx" rows="2" placeholder="Responder a esta anotação…" aria-label="Responder a esta anotação"></textarea>
      <div class="pcl-fim"><button type="button" class="btn-mini" data-pc="resp-anotar" title="Gravar a resposta e manter a tarefa aberta">Anotar</button><button type="button" class="btn-mini forte" data-pc="resp-concluir" title="Gravar a resposta, se houver, e concluir a tarefa">Concluir</button></div></div>` : ""}</section>`;
}
// tarefa sem anotação ligada: vale a anotação mais recente do caso que traz a data (15/02 ou o carimbo [PRAZO 15.02.2027])
async function pclBuscarOrigem(tq){
  const iso = tq.it.data; if(tq.a || tq.buscou || !iso) return;
  const d = iso.slice(8,10), m = iso.slice(5,7), y = iso.slice(0,4);
  const r = await api(`/rest/v1/andamentos?select=id,texto,criado_em,autor_id&caso_id=eq.${tq.casoId}&excluir=not.is.true&or=(texto.like.*${d}/${m}*,texto.like.*${encodeURIComponent(`[PRAZO ${d}.${m}.${y}]`)}*)&order=criado_em.desc&limit=1`).catch(()=>null);
  tq.buscou = true; tq.a = (r && r[0]) || null;
  if(_pcli && _pcli.tq===tq) pcliMontar();
}
// F1233 · Concluir direto no painel, sem passar pelo Responder, e a tarefa seguinte da lista abre no painel (pedido do Paulo, 13.12.2026)
const pcliChave = el => el && [el.dataset.cli, el.dataset.casos, el.dataset.sel, el.dataset.tarefa].join("|");
async function pcliConcluir(p){
  const el = _pcli && _pcli.el, rows = [...document.querySelectorAll(".cartao[data-cli],.cartao[data-tarefa]")], i = rows.indexOf(el);
  const prox = i >= 0 ? pcliChave(rows[i+1]) : null;
  if(_pcli && _pcli.tq) await pcliResponder(p, true);
  else { const x = {_it:p._it, _el:p._el, querySelector:()=>({value:""})}; fecharPainelCli(); await extConcluir(x); }
  if(!prox) return;
  await new Promise(r=>setTimeout(r, 300));   // a lista repinta depois da conclusão
  const nova = [...document.querySelectorAll(".cartao[data-cli],.cartao[data-tarefa]")].find(r=>pcliChave(r)===prox);
  if(nova && pcliLigado()) abrirPainelCli(nova);
}
async function pcliResponder(p, concluir){
  const tq = _pcli && _pcli.tq; if(!tq || p._respondendo) return;   // Ctrl+Enter duas vezes ou Ctrl+Enter e o botão: uma resposta só
  p._respondendo = true; try{ await pcliResponder0(p, concluir, tq); }finally{ p._respondendo = false; }
}
async function pcliResponder0(p, concluir, tq){
  const k = tq.it.k, txt = p.querySelector(".pcl-rsp-tx").value.trim(), andId = tq.a && tq.a.id;
  if(!concluir && !txt) return aviso("Escreva a resposta");
  if(tq.it.tc){   // a tarefa do CRM: a resposta fica ligada à anotação e a tarefa se conclui pela linha do cartão (com Desfazer)
    if(txt){ try{ await notaNoCaso(k, txt, andId); }catch(e){ return aviso("Não gravou: tente de novo"); }
      // quem já mencionou o autor (@Nome) não gera o segundo aviso: a menção já o avisa
      const au = ((D.colPorId.get(tq.r.atribuido_por)||{}).nome||"").split(" ")[0], jaMenc = au && new RegExp("@"+au.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(?![\\p{L}\\d])","iu").test(txt);
      if(!concluir && !jaMenc) tqAvisarAutor(k, tq.r, `↩ ${(eu.nome||"").split(" ")[0]} respondeu na tarefa de ${(D.cliPorId.get(k.cliente_id)||{}).nome||"cliente"}: ${txt.slice(0,200)}`); }   // F1338
    if(concluir){ fecharPainelCli(); await tqConcluir(tq.casoId, tq.r.id, true, !!txt); }
    else { tq.conv = null; const tx = p.querySelector(".pcl-rsp-tx"); if(tx) tx.value = ""; aviso("Resposta enviada", false); repintaExt(k); pcliMontar(); }
    return;
  }
  if(!concluir){ try{ await notaNoCaso(k, txt, andId); }catch(e){ return aviso("Não gravou: tente de novo"); } aviso("Resposta anotada", false); repintaExt(k); return pcliMontar(); }
  // prazo fatal: o mesmo Concluir da linha das listas (registro do cumprimento)
  const x = {_it:tq.it, _el:p._el, querySelector:()=>({value:txt})};
  fecharPainelCli(); await extConcluir(x); const kk = D.casoPorId.get(tq.casoId); if(kk) tqCarregar(kk);
}
// F1107 · cada tarefa tem os seus atribuídos, um ou mais (pedido do Paulo, 06.12.2026); a tarefa vai à lista de cada um
function pclAtribTarefa(r){
  return `<section class="pcl-cx"><h3>Atribuída a</h3><div class="pcl-seg" role="group" aria-label="Atribuir a tarefa a">${equipeAtiva().filter(c=>c.nome!=="Todos").map(c=>{ const on = r.quem.includes(c.id);
    return `<button type="button" data-pc="tqpara" data-id="${c.id}" title="${esc(c.nome.split(" ")[0])}" aria-label="${esc(c.nome.split(" ")[0])}" style="--av:${c.cor}"${on ? ` class="on" aria-pressed="true"` : ` aria-pressed="false"`}${podeGravarCaso() ? "" : " disabled"}>${esc(c.inicial||c.nome[0])}</button>`; }).join("")}</div></section>`;
}
async function pcliAtribTarefa(id){
  const tq = _pcli && _pcli.tq, r = tq && tq.it.tc; if(!r || !podeGravarCaso()) return;
  const i = r.quem.indexOf(id), nm = (D.colPorId.get(id)||{nome:""}).nome.split(" ")[0];
  try{
    if(i >= 0){
      if(r.quem.length===1) return aviso("A tarefa precisa de ao menos uma pessoa");
      const rid = r.ids[i];
      await api(`/rest/v1/andamento_tarefas?id=eq.${rid}`,{method:"DELETE"});
      r.ids.splice(i,1); r.quem.splice(i,1); if(r.id===rid) r.id = r.ids[0];
      D.tarefasPorCaso.set(r.caso_id, (D.tarefasPorCaso.get(r.caso_id)||[]).filter(x=>x.id!==rid));
      aviso(`${nm} saiu da tarefa`, false);
    } else {
      const tf = await criarTarefa({andamento_id:r.andamento_id, caso_id:r.caso_id, colaborador_id:id, atribuido_por:eu.id, lembrar_em:r.lembrar_em,
        natureza:r.natureza, ...(r.papel ? {papel:r.papel} : {}), ...(r.titulo ? {titulo:r.titulo} : {}), importante:!!r.importante});
      tarefaNaMemoria(tf); r.ids.push(tf.id); r.quem.push(id);
      const cli = D.cliPorId.get((D.casoPorId.get(r.caso_id)||{}).cliente_id) || {};
      if(id!==eu.id) api(`/rest/v1/mencoes`,{method:"POST",headers:{Prefer:"return=minimal"}, body:JSON.stringify({de_id:eu.id, para_id:id, caso_id:r.caso_id,
        texto:`👤 ${(eu.nome||"").split(" ")[0]} atribuiu a você uma tarefa de ${cli.nome||"cliente"} para ${fmtBarra(r.lembrar_em)}: ${String(r.desc||"").slice(0,140)}`})}).catch(()=>{});
      aviso(`Tarefa atribuída também a ${nm}`, false);
    }
  }catch(e){ return aviso("Não gravou: tente de novo"); }
  const kc = D.casoPorId.get(tq.casoId); if(kc) await tqCarregar(kc); pcliMontar();
}
async function pcliReagendar(p, d){ p.classList.remove("pcl-cal-on"); const tc0 = _pcli && _pcli.tq && p._it && p._it.tc, antes = tc0 && tc0.lembrar_em;
  // F1342 · o texto já escrito no Responder vira o motivo da data nova, na conversa da tarefa e no aviso a quem pediu
  const tq = _pcli && _pcli.tq, tx = tc0 && p.querySelector(".pcl-tf .pcl-rsp-tx"), mot = tx ? tx.value.trim() : "";
  let av = null, desfazNota = null;
  await extReagendar(p, d, ()=>{ tqApagarAviso(av); if(desfazNota) desfazNota(); });
  if(tc0 && p._it.k && antes!==tc0.lembrar_em){
    av = tqAvisarAutor(p._it.k, tc0, `🗓 ${(eu.nome||"").split(" ")[0]} mudou a tarefa de ${(D.cliPorId.get(p._it.k.cliente_id)||{}).nome||"cliente"} de ${fmtBarra(antes)} para ${fmtBarra(d)}${mot ? ` (motivo: ${mot.slice(0,120)})` : ""}: ${String(tc0.desc||"").slice(0,120)}`);   // F1338
    if(mot && tq) try{ desfazNota = await notaNoCaso(p._it.k, `🗓 Data mudada de ${fmtBarra(antes).slice(0,5)} para ${fmtBarra(d).slice(0,5)}. Motivo: ${mot}`, tq.a && tq.a.id); tq.conv = null; tx.value = ""; }catch(e){}
  }
  if(_pcli && _pcli.tq && p._it && p._it.k) await tqCarregar(p._it.k); if(p._it && p._it.tc) p._it.data = p._it.tc.lembrar_em; else if(p._it && p._it.k && _pcli && _pcli.tq && !p._it.fatal) p._it.data = p._it.k.prazo || p._it.data; pcliMontar(); }   // a data da tarefa mudou: o painel mostra a nova
// F1342 · o painel da tarefa do CRM no desenho do protótipo aprovado (pedido do Paulo, 17.12.2026)
function pclTarefa(tq, it, mov, cli){
  const r = it.tc, d = it.data, a = tq.a, mae = tq.mae;
  const nome = id => id===eu.id ? "você" : ((D.colPorId.get(id)||{}).nome||"").split(" ")[0];
  const pediu = r.atribuido_por && r.atribuido_por!==eu.id ? nome(r.atribuido_por) : "";
  const vale = r.repetir ? "vale para a sua rodada" : `vale para ${[...new Set(r.quem)].map(nome).join(" e ")}`;
  const dl = x => `${tdSem(x)} ${fmtBarra(x).slice(0,5)}`, hora = ts => new Date(ts).toLocaleTimeString("pt-BR",{hour:"2-digit", minute:"2-digit", timeZone:"America/Sao_Paulo"});
  const ctx = mae || (a && !/^↳ /.test(a.texto||"") ? a : null);   // a anotação que é a própria tarefa aparece uma vez, inteira
  const meta = [r.atribuido_por && r.criado_em ? `Pedido por ${nome(r.atribuido_por)} em ${fmtBarra(dataSP(r.criado_em)).slice(0,5)}` : "", mae ? `da anotação de ${fmtBarra(dataSP(mae.criado_em)).slice(0,5)}` : ""].filter(Boolean).join(" · ");
  const op = [["Hoje", hoje()], ["Amanhã", maisDias(1)], ["+7", maisDias(7)]];
  const fala = c => { const au = D.colPorId.get(c.autor_id);
    return `<div class="pcl-tf-fala"><span class="pcl-tf-quem">${esc(fmtBarra(dataSP(c.criado_em)).slice(0,5))} ${hora(c.criado_em)} · ${esc(au ? au.nome.split(" ")[0] : "Equipe")}</span>${esc(c.texto||"")}</div>`; };
  return `<section class="pcl-cx pcl-tf" aria-label="Tarefa">
    <div class="pcl-tf-cab"><h3>Tarefa${it.fatal || r.natureza==="fatal" ? `<span class="pcl-tipo fatal">Prazo fatal</span>` : ""}</h3>${podeGravarCaso() ? `<button type="button" class="pcl-ic pcl-imp${r.importante ? " on" : ""}" data-pc="tqimp" title="Importante" aria-label="Importante" aria-pressed="${!!r.importante}">${IC_ESTRELA.replace(/width="13" height="13"/,'width="18" height="18"')}</button>` : ""}<button type="button" class="pcl-x" data-pc="fechar" aria-label="Fechar o painel">×</button></div>
    ${meta ? `<p class="pcl-tf-meta">${esc(meta)}</p>` : ""}
    <div class="pcl-tf-ped">${ctx && ctx===a ? `<b>${esc(semCarimboPz(a.texto).slice(0,400))}</b>` : `<b>${esc(r.desc||"Tarefa")}</b>${ctx ? `<span>${esc(String(ctx.texto||"").slice(0,400))}</span>` : ""}`}</div>
    ${cli ? `<p class="pcl-tf-cli">${esc(cli.nome)} <button type="button" class="pa-lk" data-pc="ficha" title="Abrir a ficha">Abrir</button></p>` : ""}
    <div class="pcl-tf-bl"><p class="pcl-tf-rot">Prazo</p>${pclPara(d, mov, op)}</div>
    <div class="pcl-tf-bl"><p class="pcl-tf-rot">Atribuída a</p><div class="pcl-seg" role="group" aria-label="Atribuir a tarefa a">${equipeAtiva().filter(c=>c.nome!=="Todos").map(c=>{ const on = r.quem.includes(c.id);
      return `<button type="button" data-pc="tqpara" data-id="${c.id}" title="${esc(c.nome.split(" ")[0])}" aria-label="${esc(c.nome.split(" ")[0])}" style="--av:${c.cor}"${on ? ` class="on" aria-pressed="true"` : ` aria-pressed="false"`}${podeGravarCaso() ? "" : " disabled"}>${esc(c.inicial||c.nome[0])}</button>`; }).join("")}</div></div>
    <div class="pcl-tf-conv">${!r.andamento_id ? `<p class="pcl-tf-vazio">Tarefa sem anotação: a resposta fica nas anotações do caso.</p>` : tq.convErro ? `<p class="pcl-tf-vazio">Não consegui carregar as respostas. Feche e abra a tarefa de novo.</p>`
      : tq.conv ? (tq.conv.length ? tq.conv.map(fala).join("") : `<p class="pcl-tf-vazio">Sem respostas ainda.</p>`)
      : !tq.a && (tq.buscou || !d) ? `<p class="pcl-tf-vazio">Sem respostas ainda.</p>` : `<span class="sk" style="height:14px"></span>`}</div>
    ${podeGravarCaso() ? `<textarea class="ae-nota pcl-rsp-tx" rows="2" placeholder="Responder${pediu ? ` a ${esc(pediu)}` : ""}… (Ctrl+Enter envia)" aria-label="Responder na tarefa"></textarea>
    <div class="pcl-tf-lin"><span class="pcl-tf-cinza">${pediu ? `Use @${esc(pediu)} para pedir ajuda.` : "Use @ e o nome para pedir ajuda a alguém da equipe."}</span><button type="button" class="adr-bt pcl-tf-resp" data-pc="resp-anotar">Responder</button></div>` : ""}
    ${podeGravarCaso() && (r.quem||[]).includes(eu.id) || podeGravarCaso() && !soAnotacao() && !r.repetir ? `<div class="pcl-tf-lin"><button type="button" class="adr-bt adr-primario pcl-concluir" data-pc="concluir" title="Concluir a tarefa">✓ Concluir</button><span class="pcl-tf-cinza">${esc(vale)}</span></div>` : ""}
  </section>`;
}
// a conversa da tarefa: as respostas à linha "↳" (ou à anotação que é a tarefa) e a anotação de origem, buscadas uma vez
async function pclTfCarregar(tq){
  if(!tq.a || tq.conv || tq.convBusca || tq.convErro) return;
  const mae = /^↳ /.test(tq.a.texto||"") ? tq.a.responde_a : null;
  tq.convBusca = true;
  const rs = await api(`/rest/v1/andamentos?select=id,texto,criado_em,autor_id,responde_a&excluir=not.is.true&or=(responde_a.eq.${tq.a.id}${mae ? `,id.eq.${mae}` : ""})&order=criado_em`).catch(()=>null);
  tq.convBusca = false;
  if(!rs){ tq.convErro = true; if(_pcli && _pcli.tq===tq) pcliMontar(); return; }   // a falha diz que falhou, não "sem respostas"
  tq.convErro = false;
  tq.mae = (mae && rs.find(x=>x.id===mae)) || null;
  tq.conv = rs.filter(x=>x.responde_a===tq.a.id && !/^↳ /.test(x.texto||""));
  if(_pcli && _pcli.tq===tq) pcliMontar();
}
// F1342 · o Esc do painel não fecha a ficha do cliente junto: este ouvinte vem antes do da ficha (41-agenda) e engole a tecla.
// Na bolha, e não na captura: o campo em edição, a paleta, o ⋯ e o processo inteiro tratam o Esc deles antes; o quadro da etapa também
document.addEventListener("keydown", e=>{ if(e.key!=="Escape" || !_pcli || modalAberto() || document.querySelector("details.tl-mais[open], .tr-pnl")) return;
  e.stopImmediatePropagation(); e.preventDefault();
  const t = e.target; if(t && t.matches && t.matches("#pcli textarea, #pcli input[type=text]") && t.value.trim()){ const x = document.querySelector("#pcli .pcl-x"); return x ? x.focus() : t.blur(); }   // o foco fica no painel, no ✕   // o rascunho não se perde no Esc
  fecharPainelCli(); });
