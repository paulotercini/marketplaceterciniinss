// F1375 · leitor do Drive (Apps Script) com Drive e cache simulados: padrão, listar e ids
import fs from "node:fs"; import test from "node:test"; import assert from "node:assert";
 const src=fs.readFileSync("crm/fase2/drive_leitor/Code.gs","utf8");
const arq=(id,nome,d)=>({getId:()=>id,getName:()=>nome,getLastUpdated:()=>new Date(d)});
const it=a=>{let i=0;return{hasNext:()=>i<a.length,next:()=>a[i++]}};
const sub={getName:()=>"INSS",getFilesByType:()=>it([arq("2","CNIS.pdf","2026-12-01")]),getFolders:()=>it([])};
const raiz={getName:()=>"Cliente Teste #00000000000",getFilesByType:()=>it([arq("1","RG.pdf","2026-01-01")]),getFolders:()=>it([sub])};
const g={PropertiesService:{getScriptProperties:()=>({getProperty:()=>"tk"})},DriveApp:{searchFolders:()=>it([raiz])},MimeType:{PDF:1,GOOGLE_DOCS:2},
 Utilities:{formatDate:d=>d.toISOString().slice(0,10)},CacheService:{getScriptCache:()=>({get:()=>null,put:()=>{}})},
 Drive:{Files:{copy:(a,id)=>({id}),remove:()=>{}}},DocumentApp:{openById:id=>({getBody:()=>({getText:()=>"texto "+id+" ".repeat(3)+"x".repeat(50000)})})},
 ContentService:{createTextOutput:t=>({t,setMimeType(){return JSON.parse(t)}}),MimeType:{JSON:1}}};
const f=new Function(...Object.keys(g),src+";return doPost;")(...Object.values(g));
const req=o=>f({postData:{contents:JSON.stringify({token:"tk",cpf:"00000000000",...o})}});
test("leitor do Drive: listar, ids e padrão", () => {
const L=req({listar:true}); assert.ok(L.arquivos.length===2&&L.arquivos[1].subpasta==="INSS",JSON.stringify(L));
const I=req({ids:["2"]}); assert.ok(I.documentos.length===1&&I.documentos[0].texto.length===40000,I.documentos.length);
const D=req({prioridade:"cnis"}); assert.ok(D.documentos[0].nome==="CNIS.pdf"&&D.documentos[0].texto.length===4000);
assert.ok(req({ids:["zz"]}).documentos.length===0); assert.ok(req({token:"x"}).erro);
});
