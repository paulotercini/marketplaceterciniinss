import datetime as dt
import importlib.util
import pathlib

_p = pathlib.Path(__file__).resolve().parents[1] / "crm/fase2/congelamento.py"
_s = importlib.util.spec_from_file_location("congelamento", _p)
c = importlib.util.module_from_spec(_s); _s.loader.exec_module(c)

CRM = ["crm/fase2/src/js/01-prazos.js", "README.md"]


def test_fora_da_janela_libera():
    assert c.bloqueia(dt.date(2026, 12, 23), "x", CRM) == []
    assert c.bloqueia(dt.date(2027, 1, 4), "x", CRM) == []


def test_dentro_da_janela_barra_so_o_crm():
    assert c.bloqueia(dt.date(2026, 12, 24), "x", CRM) == ["crm/fase2/src/js/01-prazos.js"]
    assert c.bloqueia(dt.date(2027, 1, 3), "x", ["docs/crm/index.html"]) == ["docs/crm/index.html"]
    assert c.bloqueia(dt.date(2026, 12, 30), "x", ["docs/portal/x.json", "README.md"]) == []


def test_urgente_libera():
    assert c.bloqueia(dt.date(2026, 12, 28), "Fix [URGENTE] ponte", CRM) == []


def test_main_barra_commit_do_crm_ate_ser_revertido():
    d = dt.date(2026, 12, 27)
    frio = ("F9999 CRM: mudança (#10)", ["crm/fase2/src/js/01-prazos.js"])
    portal = ("Portal: dados (#11)", ["docs/portal/x.json"])
    urg = ("[urgente] ponte caiu (#12)", ["crm/fase2/ponte/x.js"])
    assert c.commits_barrados(d, [portal, urg]) == []
    assert c.commits_barrados(d, [frio, portal]) == ["F9999 CRM: mudança (#10)"]
    rev = ('Revert "F9999 CRM: mudança (#10)" (#13)', ["crm/fase2/src/js/01-prazos.js"])
    assert c.commits_barrados(d, [frio, portal, rev]) == []
    assert c.commits_barrados(dt.date(2027, 1, 4), [frio]) == []


def test_main_le_o_git_e_falha_fechada(monkeypatch):
    saida = "\x00F9999 CRM (#10)\n\ncrm/fase2/app.html\n\x00Portal (#11)\n\ndocs/portal/a.json\n"
    chamadas = []

    class R:
        def __init__(self, out): self.stdout = out

    def run(args, **kw):
        chamadas.append(args)
        return R(saida if args[1] == "log" else "")
    monkeypatch.setattr(c.subprocess, "run", run)
    assert c.commits_da_janela("abc") == [("F9999 CRM (#10)", ["crm/fase2/app.html"]), ("Portal (#11)", ["docs/portal/a.json"])]
    assert all(kw for kw in chamadas)

    def falha(args, **kw):
        raise c.subprocess.CalledProcessError(128, args)
    monkeypatch.setattr(c.subprocess, "run", falha)
    import pytest
    with pytest.raises(c.subprocess.CalledProcessError):
        c.commits_da_janela("abc")
