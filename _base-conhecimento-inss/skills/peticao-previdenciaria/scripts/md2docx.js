#!/usr/bin/env node
/* Conversor determinístico Markdown -> .docx no padrão visual do escritório.
   Onda 140 (16/09/2026). O modelo redige a peça em Markdown puro e este
   script cuida de TODA a mecânica. O modelo nunca mais escreve docx-js.

   Gramática aceita (linhas):
     @endereco: TEXTO           -> endereçamento, negrito, caixa alta, sem recuo
     @processo: TEXTO           -> linha do processo, negrito, sem recuo
     ## 1. TÍTULO               -> título de seção em tabela preta
     ### 1.1. SUBTÍTULO         -> subtítulo em tabela preta
     > texto                    -> citação recuada 4 cm, itálico
     | a | b |                  -> tabela (10pt, bordas, primeira linha em negrito)
     @fecho [DD/MM/AAAA]        -> "Termos em que," / "Pede deferimento." + "Monte Alto/SP, data" + assinatura (Onda 174, forma do titular)
     @quebra                    -> quebra de página (razões do recurso em página nova)
     # TEXTO                    -> linha centralizada em negrito e caixa alta (nome da ação, do recurso, RAZÕES)
     texto corrido              -> parágrafo justificado, Bookman 12, 1,5, recuo 2 cm (ou 4 cm com --crps)
   Inline: ***negrito e itálico*** (trecho literal de documento), **negrito**, *itálico*.

   Uso: node md2docx.js peca.md saida.docx [--logo /caminho/logo.PNG] [--crps] [--sem-cadeia]
   Sem --logo, usa assets/logo-tercini.PNG da base-peticao-previdenciaria-padrao-visual (PNG). Sem logo, sai com código 4.
   Onda 180: exige peca.cadeia.md ao lado de peca.md (Fase 2-A); sem ele, sai com código 3.
   Onda 205: exige também peca.controversia.md (PONTOS CONTROVERTIDOS) e o bloco ADERÊNCIA À CONTROVÉRSIA no peca.cadeia.md.
   Onda 219: exige no mapa o bloco CONVENCIMENTO (skill convencimento-juridico).
   Onda 220: exige peca.revisao.md (REVISÃO APROFUNDADA e MEDIÇÃO FINAL com PASSA), gravado na etapa 3.
   Onda 221: exige no peca.revisao.md o bloco VEREDITO DO CONSELHO (etapa 3-A, skill conselho-decisao).
   Onda 222: exige peca.leitura.md com CONFERÊNCIA DA LEITURA: PASSA (conferir_leitura.py) e peca.auditoria.md, do agente auditor-independente,
   com AUDITORIA DA LEITURA: APROVADA (0-C) e AUDITORIA FINAL: APROVADA (3-B), esta com o sha256 do peca.md auditado.
   Onda 223: exige peca.dossie.md com os blocos de references/DOSSIE-DO-CASO.md (etapa 0-C).
   Onda 224: um dos blocos é CORREÇÕES DO TITULAR (references/CORRECOES-DO-TITULAR.md).
   Onda 234: peça endereçada a Catanduva exige no mapa o bloco ALERTA DE CATANDUVA (skill alerta-juizo-catanduva).
*/
const fs=require('fs');
const {Document,Packer,Paragraph,TextRun,ImageRun,Table,TableRow,TableCell,AlignmentType,WidthType,BorderStyle,ShadingType,Header,Footer,VerticalAlign,PageBreak}=require('docx');

const [,,inFile,outFile,...rest]=process.argv;
if(!inFile||!outFile){console.error('uso: node md2docx.js peca.md saida.docx [--logo LOGO.png] [--crps]');process.exit(2);}
// Sem --logo, usa a logo embutida no plugin; peça sem timbre não sai (README-LOGO.md).
const logo=rest.includes('--logo')?rest[rest.indexOf('--logo')+1]:require('path').join(__dirname,'../../base-peticao-previdenciaria-padrao-visual/assets/logo-tercini.PNG');
if(!fs.existsSync(logo)){console.error('logo não encontrada: '+logo);process.exit(4);}
const logoBuf=fs.readFileSync(logo), logoW=Math.round(75*logoBuf.readUInt32BE(16)/logoBuf.readUInt32BE(20));
const crps=rest.includes('--crps');
const RECUO=crps?2268:1134;
const F='Bookman Old Style', SZ=24, LARG=9214;
const NIL={style:BorderStyle.NIL,size:0,color:'auto'};
const noBorders={top:NIL,bottom:NIL,left:NIL,right:NIL,insideHorizontal:NIL,insideVertical:NIL};
const SP={before:240,after:240,line:360,lineRule:'auto'};

function runs(text,base={}){ // ***negrito e itálico***, **negrito** e *itálico*
  const out=[];const rx=/(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*]+\*)/g;let last=0,m;
  while((m=rx.exec(text))){ if(m.index>last)out.push(new TextRun({text:text.slice(last,m.index),font:F,size:SZ,...base}));
    const t=m[0]; if(t.startsWith('***'))out.push(new TextRun({text:t.slice(3,-3),font:F,size:SZ,...base,bold:true,italics:true}));
    else if(t.startsWith('**'))out.push(new TextRun({text:t.slice(2,-2),font:F,size:SZ,...base,bold:true}));
    else out.push(new TextRun({text:t.slice(1,-1),font:F,size:SZ,italics:true,...base})); last=rx.lastIndex;}
  if(last<text.length)out.push(new TextRun({text:text.slice(last),font:F,size:SZ,...base}));
  return out;}
const P=(text,o={})=>new Paragraph({keepNext:!!o.keepNext,alignment:o.align||AlignmentType.JUSTIFIED,indent:o.noIndent?undefined:{firstLine:o.left?0:RECUO,left:o.left||0},spacing:o.spacing||SP,children:runs(text,o.base||{})});
function titulo(text){
  return new Table({width:{size:LARG,type:WidthType.DXA},columnWidths:[LARG],borders:noBorders,shading:{type:ShadingType.CLEAR,color:'auto',fill:'000000'},
    rows:[new TableRow({children:[new TableCell({width:{size:LARG,type:WidthType.DXA},shading:{type:ShadingType.CLEAR,color:'auto',fill:'000000'},margins:{top:80,bottom:80,left:120,right:120},borders:noBorders,
      children:[new Paragraph({alignment:AlignmentType.JUSTIFIED,spacing:{after:0,line:240,lineRule:'auto'},children:[new TextRun({text,font:F,size:SZ,bold:true,color:'FFFFFF'})]})]})]})]});}
function tabela(linhas){
  const cells=linhas.filter(l=>!/^\|\s*-/.test(l)).map(l=>l.replace(/^\||\|$/g,'').split('|').map(c=>c.trim()));
  const ncol=Math.max(...cells.map(r=>r.length)); const w=Math.floor(LARG/ncol);
  const B={style:BorderStyle.SINGLE,size:4,color:'000000'}; const bd={top:B,bottom:B,left:B,right:B};
  return new Table({width:{size:LARG,type:WidthType.DXA},columnWidths:Array(ncol).fill(w),
    rows:cells.map((r,i)=>new TableRow({children:Array.from({length:ncol},(_,j)=>new TableCell({width:{size:w,type:WidthType.DXA},borders:bd,margins:{top:40,bottom:40,left:80,right:80},verticalAlign:VerticalAlign.CENTER,
      children:[new Paragraph({spacing:{before:0,after:0,line:240,lineRule:'auto'},children:runs(r[j]||'',{size:20,bold:j===0})})]}))}))});}
function fecho(dia){ // dia 'DD/MM/AAAA' opcional: data do protocolo; sem ela, a data de hoje
  const meses=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dia||''); const d=m?new Date(+m[3],m[2]-1,+m[1]):new Date(); const data=`Monte Alto/SP, ${d.getDate()} de ${meses[d.getMonth()]} de ${d.getFullYear()}.`;
  // keepNext mantém fecho e assinatura na mesma página (a assinatura nunca fica sozinha).
  const k={noIndent:true,keepNext:true};
  return [P('Termos em que,',k),P('Pede deferimento.',k),P(data,k),new Paragraph({keepNext:true,spacing:{before:480,after:0}}),
    new Paragraph({keepNext:true,alignment:AlignmentType.CENTER,spacing:{before:0,after:0,line:240},children:[new TextRun({text:'PAULO ROBERTO TERCINI FILHO',font:F,size:SZ,bold:true})]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:0,after:0,line:240},children:[new TextRun({text:'OAB/SP 331.110',font:F,size:SZ,bold:true})]})];}

// --- parse ---
const md=fs.readFileSync(inFile,'utf8').replace(/\r/g,'');
// Onda 180: a regra da cadeia escrita em prosa não era cumprida; a conversão exige o relatório ao lado da peça.
if(!rest.includes('--sem-cadeia')){
  const cadeiaFile=inFile.replace(/\.md$/i,'')+'.cadeia.md';
  const c=fs.existsSync(cadeiaFile)?fs.readFileSync(cadeiaFile,'utf8'):'';
  const falta=[];
  // Onda 223: as fontes do escritório se consultam antes do mapa, e a prova fica separada da informação interna.
  const dosFile=inFile.replace(/\.md$/i,'')+'.dossie.md';
  const ds=fs.existsSync(dosFile)?fs.readFileSync(dosFile,'utf8'):'';
  for(const b of ['PARTE A, PROVA','PARTE B, INFORMAÇÃO INTERNA','DIVERGÊNCIAS','ALERTAS DE JUNTADA','CORREÇÕES DO TITULAR','FONTES NÃO LIDAS'])
    if(!new RegExp('^\\W*'+b+'(?![A-ZÀ-Ú])','m').test(ds)) falta.push('o bloco '+b+' em '+dosFile+' (references/DOSSIE-DO-CASO.md)');
  // Onda 222: leitura incompleta contamina o mapa e tudo o que vem depois dele.
  const leiFile=inFile.replace(/\.md$/i,'')+'.leitura.md';
  const lt=fs.existsSync(leiFile)?fs.readFileSync(leiFile,'utf8'):'';
  if(!/^CONFERÊNCIA DA LEITURA: PASSA\b/m.test(lt)) falta.push('a linha "CONFERÊNCIA DA LEITURA: PASSA" em '+leiFile+', gravada pelo conferir_leitura.py');
  const audFile=inFile.replace(/\.md$/i,'')+'.auditoria.md';
  const au=fs.existsSync(audFile)?fs.readFileSync(audFile,'utf8'):'';
  if(!/^\W*AUDITORIA DA LEITURA\W+APROVADA\b/m.test(au)) falta.push('a linha "AUDITORIA DA LEITURA: APROVADA" em '+audFile+', do agente auditor-independente');
  // o hash impede que a peça alterada depois da auditoria seja convertida como auditada
  const sha=require('crypto').createHash('sha256').update(fs.readFileSync(inFile)).digest('hex').slice(0,12);
  if(!new RegExp('^\\W*AUDITORIA FINAL\\W+APROVADA\\b.*'+sha,'m').test(au)) falta.push('a linha "AUDITORIA FINAL: APROVADA, peca.md '+sha+'" em '+audFile+', do agente auditor-independente (peça alterada depois da auditoria volta ao agente)');
  if(!/CADEIA DOS PEDIDOS/.test(c)||!/O QUE ESCLARECER, CONECTAR OU REORGANIZAR/.test(c)) falta.push('os blocos CADEIA DOS PEDIDOS e O QUE ESCLARECER, CONECTAR OU REORGANIZAR, do agente revisor-cadeia-do-pedido');
  // Onda 205: a peça se restringe ao fato controvertido; sem o mapa e sem a conferência de aderência, não converte.
  const contFile=inFile.replace(/\.md$/i,'')+'.controversia.md';
  const ct=fs.existsSync(contFile)?fs.readFileSync(contFile,'utf8'):'';
  if(!/PONTOS CONTROVERTIDOS/.test(ct)) falta.push('o mapa da controvérsia em '+contFile+', com o bloco PONTOS CONTROVERTIDOS (skill peca-fato-controvertido)');
  if(!/^\W*CONVENCIMENTO\b/m.test(ct)) falta.push('o bloco CONVENCIMENTO em '+contFile+', da skill convencimento-juridico (uma linha "Aplicação direta" basta no ponto que se resolve por conta ou por tese vinculante)');
  if(!/ADERÊNCIA À CONTROVÉRSIA/.test(c)) falta.push('o bloco ADERÊNCIA À CONTROVÉRSIA, do agente revisor-cadeia-do-pedido');
  const catanduva=/^@endereco:.*Catanduva/im.test(md);
  if(catanduva&&!/LINGUAGEM DO JUÍZO/.test(c)) falta.push('o bloco LINGUAGEM DO JUÍZO, do agente juiz-catanduva');
  // Onda 234: o alerta era instrução em prosa; a trava exige que tenha sido feito, e não que o requisito esteja atendido.
  if(catanduva&&!/^\W*ALERTA DE CATANDUVA\b[\s\S]*?(Alerta de Catanduva:|Catanduva: requisito|sem registro no levantamento)/m.test(ct)) falta.push('o bloco ALERTA DE CATANDUVA em '+contFile+', com um alerta por assunto do caso na forma da skill alerta-juizo-catanduva ("Alerta de Catanduva: [assunto]" ou "Catanduva: requisito de [assunto] atendido por [documento]")');
  // Onda 220: a revisão e o ajuste do tamanho ficavam para depois do .docx e não eram feitos sem novo pedido.
  const revFile=inFile.replace(/\.md$/i,'')+'.revisao.md';
  const rv=fs.existsSync(revFile)?fs.readFileSync(revFile,'utf8'):'';
  if(!/REVISÃO APROFUNDADA/.test(rv)) falta.push('o bloco REVISÃO APROFUNDADA em '+revFile+', da skill base-revisao-peticao-aprofundada');
  if(!/^\W*VEREDITO DO CONSELHO\b/m.test(rv)) falta.push('o bloco VEREDITO DO CONSELHO em '+revFile+', da skill conselho-decisao, seção Peça pronta');
  if(!/^\W*MEDIÇÃO FINAL\W+PASSA\b/m.test(rv)) falta.push('a linha "MEDIÇÃO FINAL: PASSA" em '+revFile+', com o resultado do medir_peca.py depois da última correção');
  if(falta.length){console.error('Conversão bloqueada. Falta, ao lado de '+inFile+' ('+cadeiaFile+' e demais arquivos): '+falta.join('; ')+'. Rode as etapas 0-C, 2-A, 3, 3-A e 3-B da peticao-previdenciaria, aplique as correções no .md e grave os relatórios. Use --sem-cadeia apenas em documento que não seja peça.');process.exit(3);}
}
const blocos=md.split(/\n\s*\n/).map(b=>b.trim()).filter(Boolean);
const children=[];
for(const b of blocos){
  if(b.startsWith('@endereco:')){children.push(P(b.slice(10).trim().toUpperCase(),{noIndent:true,base:{bold:true}}));continue;}
  if(b.startsWith('@processo:')){children.push(P(b.slice(10).trim(),{noIndent:true,base:{bold:true}}));continue;}
  if(/^@fecho(\s|$)/.test(b)){children.push(...fecho(b.slice(6).trim()));continue;}
  if(b==='@quebra'){children.push(new Paragraph({children:[new PageBreak()]}));continue;}
  if(/^##+ /.test(b)){children.push(new Paragraph({spacing:{before:0,after:0},children:[]}),titulo(b.replace(/^#+\s*/,'').toUpperCase()));continue;}
  if(b.startsWith('|')){children.push(tabela(b.split('\n')),new Paragraph({spacing:{before:0,after:0},children:[]}));continue;}
  if(b.startsWith('>')){children.push(P(b.split('\n').map(l=>l.replace(/^>\s?/,'')).join(' '),{left:2268,base:{italics:true}}));continue;}
  if(/^#\s/.test(b)){children.push(P(b.replace(/^#\s*/,'').toUpperCase(),{noIndent:true,align:AlignmentType.CENTER,base:{bold:true}}));continue;}
  children.push(P(b.split('\n').join(' ')));
}

// --- header / footer ---
const A=(text,o={})=>new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:0,after:0,line:o.line||240,lineRule:o.exact?'exact':'auto'},children:[new TextRun({text,font:o.font||'Arial Unicode MS',size:o.size||SZ,bold:!!o.bold})]});
const logoCell=[new Paragraph({alignment:AlignmentType.RIGHT,spacing:{before:0,after:0},children:[new ImageRun({data:logoBuf,transformation:{width:logoW,height:75},type:'png'})]})];
const headerTable=new Table({width:{size:9288,type:WidthType.DXA},columnWidths:[1668,7620],borders:noBorders,rows:[new TableRow({height:{value:993,rule:'atLeast'},children:[
  new TableCell({width:{size:1668,type:WidthType.DXA},borders:noBorders,children:logoCell}),
  new TableCell({width:{size:7620,type:WidthType.DXA},borders:noBorders,verticalAlign:VerticalAlign.CENTER,children:[A(' ',{font:'Bell MT',size:16}),A('ADVOCACIA PREVIDENCIÁRIA',{font:'Bell MT',size:48,bold:true}),A('DR. PAULO ROBERTO TERCINI FILHO',{exact:true}),A('OAB/SP 331.110',{exact:true})]})]})]});
const linha=()=>new Paragraph({spacing:{before:0,after:0},border:{bottom:{style:BorderStyle.SINGLE,size:6,color:'auto',space:1}},children:[]});
const firstHeader=new Header({children:[headerTable,linha()]});
const firstFooter=new Footer({children:[linha(),A('Rua Rui Barbosa, nº. 663, Centro, Monte Alto – SP'),A('Tel: 16-3242-2908 – Cel: 16-98140-9271')]});
const vazio=()=>new Paragraph({spacing:{before:0,after:0},children:[]});

const doc=new Document({sections:[{properties:{titlePage:true,page:{size:{width:11906,height:16838},margin:{top:851,bottom:1134,left:1560,right:1134,header:720,footer:720}}},
  headers:{first:firstHeader,default:new Header({children:[vazio()]})},footers:{first:firstFooter,default:new Footer({children:[vazio()]})},children}]});
Packer.toBuffer(doc).then(b=>{fs.writeFileSync(outFile,b);console.log(`gerado ${outFile}, ${children.length} blocos`);});
