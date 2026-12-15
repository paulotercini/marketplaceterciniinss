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
