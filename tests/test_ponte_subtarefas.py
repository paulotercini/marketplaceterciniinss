import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "crm" / "fase2"))
import ponte_subtarefas as p


def t(status="notStarted", due=None):
    return {"status": status, "dueDateTime": {"dateTime": f"{due}T00:00:00"} if due else None}


def test_decidir():
    base = {"todo_task_id": "x", "lembrar_em": "2026-12-04", "todo_lembrar": "2026-12-04", "concluida_em": None}
    assert p.decidir({"lembrar_em": "2026-12-04"}, None) == "criar"
    assert p.decidir({"lembrar_em": None}, None) == "nada"
    assert p.decidir(base, t(due="2026-12-04")) == "nada"
    assert p.decidir({**base, "lembrar_em": "2026-12-10"}, t(due="2026-12-04")) == "data_todo"
    assert p.decidir(base, t(due="2026-12-09")) == "data_crm"
    assert p.decidir(base, t("completed", "2026-12-04")) == "concluir_crm"
    assert p.decidir({**base, "concluida_em": "2026-12-01"}, t(due="2026-12-04")) == "concluir_todo"
    assert p.decidir(base, None) == "nada"


def test_marca_e_titulo():
    assert p.marca("abcdef12-x", "12345678-y") == "CRM · caso abcdef12 · tarefa 12345678"
    s = {"titulo": "Protocolar o recurso", "casos": {"clientes": {"nome": "Cliente Teste"}}}
    assert p.titulo_todo(s) == "Cliente Teste › Protocolar o recurso"
