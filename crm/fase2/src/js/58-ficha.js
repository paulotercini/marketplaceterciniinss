// F1368 · CEP pela rua (pedido do Paulo, 18.12.2026): a mesma base de logradouros de Monte Alto/SP do site interno
// (CEPS_MONTE_ALTO, F28 em 07-ficha.js, a mesma do site advprevidenciaria.netlify.app); outras cidades vão à ViaCEP por UF/cidade/rua.
const normRua = s => dsa(String(s||"")).toLowerCase().replace(/\b(rua|r|avenida|av|travessa|tv|alameda|al|praca|estrada|rodovia)\b\.?/g," ").replace(/\s+/g," ").trim();
// devolve [{cep, logradouro, bairro, cidade, uf}] para a rua digitada; Monte Alto (ou cidade em branco) na base local
async function cepsPelaRua(rua, cidade, uf){
  const tn = normRua(rua); if(tn.length < 3) return [];
  if(!cidade || /^monte alto$/i.test(dsa(cidade).trim()))
    return CEPS_MONTE_ALTO.filter(c=>normRua(c[1]).includes(tn)).map(c=>({cep:soDig(c[0]), logradouro:c[1], bairro:c[2], cidade:"Monte Alto", uf:"SP"}));
  const r = await fetch(`https://viacep.com.br/ws/${encodeURIComponent(uf||"SP")}/${encodeURIComponent(cidade)}/${encodeURIComponent(String(rua).trim())}/json/`);
  if(!r.ok) throw new Error(String(r.status));
  const j = await r.json();
  return Array.isArray(j) ? j.map(x=>({cep:soDig(x.cep), logradouro:x.logradouro, bairro:x.bairro, cidade:x.localidade, uf:x.uf})) : [];
}
