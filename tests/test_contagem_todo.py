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


def test_tdo01_correcao_suspensa_nao_apaga_data_nem_estrela():
    import auditoria_todo
    from auditoria_todo import correcoes
    assert auditoria_todo.CORRIGIR_DESDE is None   # 19/12 suspensa; conciliação final em 31/12 (lote T2)
    lin = [{"tipo": "retorno", "caso_id": "a", "no_crm": "2026-11-11", "no_todo": None},
           {"tipo": "importante", "caso_id": "b", "no_crm": "True", "no_todo": "False"}]
    assert correcoes(lin, [dict(l) for l in lin]) == []


def test_tdo02_trava_de_criacao_em_massa():
    import sys, pathlib
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "crm" / "fase2"))
    from migrar import trava_criacao_em_massa as trava
    k = lambda tid, cli, kid=None: {"todo_task_id": tid, "cliente_id": cli, "id": kid or "k" + tid}
    antes = lambda cs: {c["todo_task_id"]: "k" + c["todo_task_id"] for c in cs}
    # 3 do mesmo cliente passam; o adotado (id trocado) e a tarefa já conhecida não contam
    cs = [k("1", "A"), k("2", "A"), k("3", "A"), k("4", "A", kid="velho"), k("5", "A")]
    assert trava(cs, {"1", "2", "3", "4"}, antes(cs)) == (set(), "")
    # o 4º caso novo do mesmo cliente segura os dele, e só os dele
    cs = [k("1", "A"), k("2", "A"), k("3", "A"), k("4", "A"), k("9", "B")]
    ids, motivo = trava(cs, {"1", "2", "3", "4", "9"}, antes(cs))
    assert ids == {"k1", "k2", "k3", "k4"} and "mesmo cliente" in motivo
    # mais de 20 novos na rodada seguram todos
    cs = [k(str(i), "C" + str(i)) for i in range(21)]
    ids, motivo = trava(cs, {c["todo_task_id"] for c in cs}, antes(cs))
    assert len(ids) == 21 and "21 casos novos" in motivo
