// F988 · 🔑 PORTAIS: pede à extensão de coletas do notebook que entre nos portais (PJe, eproc, e-SAJ, PAT) e
// colete. A senha de cada portal mora na extensão; aqui só passa o código do segundo fator, que a extensão
// apaga do banco ao ler. Fila: tabela portais_pedidos, lida pela extensão a cada minuto.
let portaisLinhas = null, portaisRelogio = null;
const portaisRecente = (p, min) => Date.now() - new Date(p.criado) < min*60000;
async function portaisLer(){
  portaisLinhas = await api("/rest/v1/portais_pedidos?select=*&order=criado.desc&limit=8").catch(()=>portaisLinhas||[]);
  if(visao!=="portais"){ clearInterval(portaisRelogio); portaisRelogio = null; return; }
  // quem está digitando o código não perde o que digitou na repintura
  const c = document.getElementById("portais-codigo");
  if(!(c && document.activeElement===c && portaisLinhas.some(p=>p.id===c.dataset.id && p.estado==="pendente"))) renderPortais();
}
async function portaisEntrar(){
  await api("/rest/v1/portais_pedidos",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({tipo:"entrar"})});
  await portaisLer();
}
async function portaisCodigo(id){
  const codigo = (document.getElementById("portais-codigo").value||"").replace(/\D/g,"");
  if(!/^\d{4,8}$/.test(codigo)) return aviso("Digite o código do token, só os números.");
  document.getElementById("portais-codigo").blur();
  // só responde o pedido ainda pendente: o código não fica gravado num pedido que a extensão já abandonou
  await api(`/rest/v1/portais_pedidos?id=eq.${id}&estado=eq.pendente`,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({codigo})});
  await portaisLer();
}
function renderPortais(){
  tituloLista("🔑 Portais");
  document.getElementById("sub-lista").textContent =
    "O notebook do escritório entra nos portais e coleta os andamentos. Ele precisa estar ligado, com o navegador aberto.";
  if(portaisLinhas===null){ portaisLer(); portaisLinhas = []; }
  const l = portaisLinhas;
  const emCurso = l.find(p=>p.tipo==="entrar" && ["pendente","rodando"].includes(p.estado) && portaisRecente(p, 40));
  const cod = l.find(p=>p.tipo==="codigo" && p.estado==="pendente" && !p.codigo && portaisRecente(p, 5));
  // enquanto há pedido em curso a tela se atualiza sozinha: o pedido de código aparece sem recarregar
  if(emCurso && !portaisRelogio) portaisRelogio = setInterval(portaisLer, 3000);
  if(!emCurso && portaisRelogio){ clearInterval(portaisRelogio); portaisRelogio = null; }
  const ROT = {entrar:"Pedido", codigo:"Código", auto:"Automática"};
  document.getElementById("conteudo-meio").innerHTML = `
    ${cod?`<div class="exig"><strong>${esc(cod.portal||"Portal")} aguarda o código do token.</strong>
      <input id="portais-codigo" data-id="${cod.id}" inputmode="numeric" autocomplete="one-time-code" maxlength="8" size="8" aria-label="Código do token"
        onkeydown="if(event.key==='Enter')portaisCodigo('${cod.id}')">
      <button class="btn-rap forte" onclick="portaisCodigo('${cod.id}')">Enviar</button></div>`:""}
    <p><button class="btn-rap forte" onclick="portaisEntrar()" ${emCurso?"disabled":""}>Entrar</button>
      <span class="meio-sub">${emCurso ? (emCurso.estado==="rodando" ? " O notebook está entrando nos portais e coletando." : " Pedido enviado. O notebook responde em até 1 minuto.")
        : " Entra em cada portal e roda a coleta. O resultado aparece nas Novidades."}</span></p>
    ${l.length?`<p class="meio-sub">Últimas rodadas</p>`:""}
    ${l.filter(p=>p.tipo!=="codigo").map(p=>`<p class="meio-sub">${esc(fmt(dataSP(p.criado)).slice(0,5))} ${esc(horaSP(p.criado))} · ${ROT[p.tipo]} · ${
      esc(p.estado==="feito" ? (p.detalhe||"concluída") : p.estado==="rodando" ? "em andamento" : portaisRecente(p,10) ? "aguardando o notebook" : "o notebook não respondeu")}</p>`).join("")}`;
}
