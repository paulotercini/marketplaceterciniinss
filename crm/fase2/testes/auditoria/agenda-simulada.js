// A agenda de atendimentos (Apps Script) para os robôs: roda o Code.gs real com dublês do Google, já com vagas marcadas.
const path = require("path"), { criarAgenda } = require(path.join(__dirname, "..", "cadastro", "agendagas"));
async function ligarAgenda(ctx, banco = {}) {
  const ag = criarAgenda({ "tok-teste": { nome: "Paulo", papel: "admin" } }, { aberta: true });
  for (let n = 1; n <= 20; n++) { const d = new Date(Date.now() + n * 864e5), iso = d.toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }), s = new Date(iso + "T12:00:00Z").getUTCDay();
    if (s > 0 && s < 6) { ag.evento(iso, "09:00", "09:45", "001 - Livre"); ag.evento(iso, "14:00", "14:30", "002 - Livre"); } }
  await ctx.addInitScript(() => localStorage.setItem("crm_agenda_token", "tok-teste"));
  await ctx.route(/script\.google(usercontent)?\.com/, r => { if (banco.falhar) return r.abort(); let c; try { c = ag.chamar(r.request().postData() || "{}"); } catch (e) { c = { ok: false, erro: e.message }; }
    return r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(c) }); });
  return ag;
}
module.exports = { ligarAgenda };
