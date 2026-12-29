"""F1560 · depois do último dia do To Do, o monitor do DOU grava em Minhas Tarefas, uma linha por dia."""
from datetime import date

import dou_rotina as dou


def test_sem_materia_fica_sem_data():
    t = dou.tarefa_crm({}, date(2027, 1, 4), "adm")
    assert t["prazo"] is None and t["lista"] == "DOU" and t["particular_de"] == "adm"


def test_alerta_leva_o_dia_o_texto_e_o_mesmo_id():
    a = {"alertas_urgentes": [{"titulo": "Portaria"}]}
    t = dou.tarefa_crm(a, date(2027, 1, 4), "adm")
    assert t["prazo"] == "2027-01-04" and "Portaria" in t["anotacoes_todo"][0]["texto"]
    assert t["id"] == dou.tarefa_crm({}, date(2027, 1, 4), "adm")["id"] != dou.tarefa_crm(a, date(2027, 1, 5), "adm")["id"]


def test_rotina_no_crm_nao_toca_o_todo(monkeypatch, tmp_path):
    from crm.fase2 import todo_em_uso as tu
    chamadas = []
    monkeypatch.chdir(tmp_path)
    monkeypatch.setattr(tu, "vale_hoje", lambda: False)
    monkeypatch.setattr(tu, "rest", lambda c, corpo=None, cab=None: chamadas.append((c, corpo, cab)) or [{"id": "adm"}])
    monkeypatch.setattr(dou, "buscar_edicao", lambda d: "")
    monkeypatch.setattr(dou, "verificar_disponibilidade", lambda h, d: True)
    monkeypatch.setattr(dou, "buscar_secoes", lambda d: [])
    monkeypatch.setattr(dou.gc, "list_lists", lambda: (_ for _ in ()).throw(AssertionError("chamou o To Do")))
    dou.main()
    assert chamadas[1][0].startswith("tarefas?") and chamadas[1][1]["particular_de"] == "adm" and list(tmp_path.glob("relatorio_dou_*"))
    assert "ignore-duplicates" in chamadas[1][2]["Prefer"]   # a segunda rodada não desfaz a data nem a pessoa que a equipe mudou
