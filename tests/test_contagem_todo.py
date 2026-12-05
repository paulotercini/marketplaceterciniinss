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


def test_relatorio_auditoria():
    from auditoria_todo import historico, relatorio
    h = historico([{"dia": "2026-12-04", "total": 5, "tipos": {"retorno": 5}}], "2026-12-05",
                  {"total": 4, "tipos": {"retorno": 2, "lista": 1, "sem_caso_por_regra": 1}})
    assert [x["dia"] for x in h] == ["2026-12-04", "2026-12-05"]
    r = relatorio({"tipos": {"retorno": 2, "lista": 1, "sem_caso_por_regra": 1},
                   "listas": {"🌻 INSS": {"divergencias": 3}}}, h)
    assert "3 diferença(s) (-2 desde 04/12)" in r and "data diferente: 2" in r and "🌻 INSS (3)" in r


def test_correcoes_travas():
    from auditoria_todo import correcoes
    lin = [{"tipo": "retorno", "caso_id": "a", "no_crm": "2026-12-01", "no_todo": "2026-12-10"},
           {"tipo": "retorno", "caso_id": "b", "no_crm": "2026-12-01", "no_todo": "2026-12-10"},
           {"tipo": "importante", "caso_id": "c", "no_crm": "False", "no_todo": "True"},
           {"tipo": "lista", "caso_id": "d", "no_crm": "🌻 INSS", "no_todo": None},
           {"tipo": "so_no_crm", "caso_id": "e", "no_crm": None, "no_todo": None}]
    ant = [{"caso_id": "a", "tipo": "retorno", "no_crm": "2026-12-01", "no_todo": "2026-12-10"},
           {"caso_id": "b", "tipo": "retorno", "no_crm": "2026-11-30", "no_todo": "2026-12-10"},   # o CRM mudou: espera
           {"caso_id": "c", "tipo": "importante", "no_crm": "False", "no_todo": "True"},
           {"caso_id": "d", "tipo": "lista", "no_crm": "🌻 INSS", "no_todo": None},
           {"caso_id": "e", "tipo": "so_no_crm", "no_crm": None, "no_todo": None}]
    assert correcoes(lin, ant) == [("a", "prazo", "2026-12-01", "2026-12-10"), ("c", "importante", "False", True)]
