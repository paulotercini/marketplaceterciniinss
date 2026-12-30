import importlib.util
from datetime import date
from pathlib import Path

_e = importlib.util.spec_from_file_location("tu", Path(__file__).parent.parent / "crm/fase2/todo_em_uso.py")
tu = importlib.util.module_from_spec(_e)
_e.loader.exec_module(tu)


def test_ultimo_dia_ainda_vale():
    assert tu.em_uso(date(2027, 1, 10), date(2027, 1, 10))
    assert not tu.em_uso(date(2027, 1, 10), date(2027, 1, 11))


def test_data_padrao_e_a_do_paulo():
    assert tu.PADRAO == date(2027, 1, 10)


def test_mesmo_ultimo_dia_em_todas_as_partes():   # F1571
    r = Path(__file__).parent.parent / "crm/fase2"
    dia = tu.PADRAO.isoformat()
    for f in ("src/js/00-inicio.js", "mcp/index.ts", "migracoes/f999zzzzzz_f1571_todo_ate_1001.sql"):
        assert f'"{dia}"' in (r / f).read_text() or f"date '{dia}'" in (r / f).read_text(), f
