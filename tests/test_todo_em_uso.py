import importlib.util
from datetime import date
from pathlib import Path

_e = importlib.util.spec_from_file_location("tu", Path(__file__).parent.parent / "crm/fase2/todo_em_uso.py")
tu = importlib.util.module_from_spec(_e)
_e.loader.exec_module(tu)


def test_ultimo_dia_ainda_vale():
    assert tu.em_uso(date(2027, 1, 3), date(2027, 1, 3))
    assert not tu.em_uso(date(2027, 1, 3), date(2027, 1, 4))


def test_data_padrao_e_a_do_paulo():
    assert tu.PADRAO == date(2027, 1, 3)
