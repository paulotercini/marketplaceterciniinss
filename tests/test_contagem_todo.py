import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "crm"))
from sync_todo import contagem_todo


def test_contagem_todo():
    abertas = [{"lista": "🌻 INSS", "importante": True, "prazo": "2026-12-10"},
               {"lista": "🌻 INSS", "importante": False, "prazo": None},
               {"lista": "☕ Marcos", "importante": False, "prazo": "2026-12-11"}]
    c = contagem_todo(abertas, ["🌻 INSS", "☕ Marcos", "👪 Judicial"])
    assert c["listas"] == {"🌻 INSS": 2, "☕ Marcos": 1, "👪 Judicial": 0}
    assert c["importante"] == 1 and c["planejado"] == 2
