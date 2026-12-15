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
    assert trava(cs, {"1", "2", "3", "4"}, antes(cs))[:2] == (set(), "")
    # a mesma tarefa vista de novo no dia não conta duas vezes
    assert trava(cs[:3], {"1", "2", "3"}, antes(cs), ja_hoje={"A": ["1", "2", "3"]})[0] == set()
    # o 4º caso novo do mesmo cliente segura os dele, e só os dele
    cs = [k("1", "A"), k("2", "A"), k("3", "A"), k("4", "A"), k("9", "B")]
    ids, motivo, _, _ = trava(cs, {"1", "2", "3", "4", "9"}, antes(cs))
    assert ids == {"k1", "k2", "k3", "k4"} and "mesmo cliente" in motivo
    # 3 por rodada não escapam: o que o cliente já teve hoje conta
    cs = [k("6", "A"), k("7", "A")]
    ids, _, _, _ = trava(cs, {"6", "7"}, antes(cs), ja_hoje={"A": ["1", "2"]})
    assert ids == {"k6", "k7"}
    # mais de 20 novos na rodada seguram todos
    cs = [k(str(i), "C" + str(i)) for i in range(21)]
    ids, motivo, _, _ = trava(cs, {c["todo_task_id"] for c in cs}, antes(cs))
    assert len(ids) == 21 and "21 casos novos" in motivo


def test_tdo02_aplicar_trava_pagamentos_liberacao_aviso_e_contagem(monkeypatch):
    import sys, pathlib
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "crm" / "fase2"))
    import migrar
    cfg, mencoes = {}, []
    monkeypatch.setattr(migrar, "_cfg_ler_estrito", lambda u, c, n: cfg.get(n))
    monkeypatch.setattr(migrar, "_cfg_gravar", lambda u, c, n, v: cfg.__setitem__(n, v))
    monkeypatch.setattr(migrar, "_mencionar", lambda u, c, p, t: mencoes.append(t) or True)
    monkeypatch.setattr(migrar, "_liberada_hoje", lambda u, c, d: str(cfg.get("trava_massa_liberada", "")).strip('"') == d)
    caso = lambda tid, lista="🌻 INSS": {"todo_task_id": tid, "cliente_id": "A", "id": "k" + tid, "origem_lista": lista}
    def mapa(*cs):
        return {"casos": list(cs), "andamentos": [{"caso_id": c["id"]} for c in cs], "eventos": [],
                "pagamentos": [], "tarefas": []}
    antes = lambda m: {c["todo_task_id"]: c["id"] for c in m["casos"]}
    # Pagamentos não conta; 2 novos passam e ficam na contagem do dia
    m = mapa(caso("1"), caso("2"), caso("p1", "💵 Pagamentos"), caso("p2", "💵 Pagamentos"))
    assert migrar.aplicar_trava_massa("u", "c", m, {"1", "2", "p1", "p2"}, antes(m), "paulo", "2026-12-15") == set()
    assert cfg["trava_massa_dia"] == {"dia": "2026-12-15", "clientes": {"A": ["1", "2"]}} and not mencoes
    # a mesma rodada repetida (upsert falhou) não soma
    m = mapa(caso("1"), caso("2"))
    migrar.aplicar_trava_massa("u", "c", m, {"1", "2"}, antes(m), "paulo", "2026-12-15")
    assert cfg["trava_massa_dia"]["clientes"] == {"A": ["1", "2"]}
    # 2 mais no mesmo dia: seguram, avisam uma vez, tiram andamentos
    m = mapa(caso("3"), caso("4"))
    assert migrar.aplicar_trava_massa("u", "c", m, {"3", "4"}, antes(m), "paulo", "2026-12-15") == {"k3", "k4"}
    assert m["casos"] == [] and m["andamentos"] == [] and len(mencoes) == 1 and cfg["trava_massa_aviso"] == {"dia": "2026-12-15", "motivos": ["cliente:A"]}
    m = mapa(caso("3"), caso("4"))
    migrar.aplicar_trava_massa("u", "c", m, {"3", "4"}, antes(m), "paulo", "2026-12-15")
    assert len(mencoes) == 1
    # liberação do dia
    cfg["trava_massa_liberada"] = "2026-12-15"
    m = mapa(caso("3"), caso("4"))
    assert migrar.aplicar_trava_massa("u", "c", m, {"3", "4"}, antes(m), "paulo", "2026-12-15") == set()
    assert len(m["casos"]) == 2
    # tarefas de lote do Escritório desfeito viram anotação: não contam
    cfg["precaso_lote"] = {"ids": ["ke1", "ke2", "ke3", "ke4"], "desfeito": True}
    m = mapa(*[caso(f"e{i}", "🙋 Escritório") for i in range(1, 5)])
    assert migrar.aplicar_trava_massa("u", "c", m, {"e1", "e2", "e3", "e4"}, antes(m), "paulo", "2026-12-17") == set()
    # falha de leitura não derruba a rodada nem zera a contagem: falha fechada, o caso novo espera
    gravado = dict(cfg)
    monkeypatch.setattr(migrar, "_cfg_ler_estrito", lambda *a: (_ for _ in ()).throw(RuntimeError()))
    m = mapa(caso("8"), caso("velho"))
    assert migrar.aplicar_trava_massa("u", "c", m, {"8"}, antes(m), "paulo", "2026-12-16") == {"k8"}
    assert [k["id"] for k in m["casos"]] == ["kvelho"] and cfg == gravado
    # valor interno fora do formato (contagem com número, id não hashável) também falha fechada
    for ruim in ({"trava_massa_dia": {"dia": "2026-12-18", "clientes": {"A": 3}}},
                 {"precaso_lote": {"ids": [["x"]], "desfeito": True}}):
        monkeypatch.setattr(migrar, "_cfg_ler_estrito", lambda u, c, n, r=ruim: r.get(n))
        m = mapa(caso("9"), caso("10"))
        assert migrar.aplicar_trava_massa("u", "c", m, {"9", "10"}, antes(m), "paulo", "2026-12-18") == {"k9", "k10"}
        assert m["casos"] == []


def test_tdo02_liberacao_aceita_data_com_ou_sem_aspas(monkeypatch):
    import sys, pathlib
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "crm" / "fase2"))
    import migrar
    for valor in ('"2026-12-15"', "2026-12-15", " 2026-12-15 "):
        monkeypatch.setattr(migrar, "_rest", lambda *a, v=valor, **k: [{"valor": v}])
        assert migrar._liberada_hoje("u", "c", "2026-12-15")
    monkeypatch.setattr(migrar, "_rest", lambda *a, **k: (_ for _ in ()).throw(RuntimeError()))
    assert not migrar._liberada_hoje("u", "c", "2026-12-15")


def test_tdo02_rodada_acima_de_20_liberacao_nome_e_contagem_nao_gravada(monkeypatch):
    import sys, pathlib
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "crm" / "fase2"))
    import migrar
    cfg, mencoes = {}, []
    monkeypatch.setattr(migrar, "_cfg_ler_estrito", lambda u, c, n: cfg.get(n))
    monkeypatch.setattr(migrar, "_mencionar", lambda u, c, p, t: mencoes.append(t) or True)
    monkeypatch.setattr(migrar, "_liberada_hoje", lambda u, c, d: cfg.get("trava_massa_liberada") == d)
    def grava(u, c, n, v):
        if n == "trava_massa_dia":
            raise RuntimeError()
        cfg[n] = v
    monkeypatch.setattr(migrar, "_cfg_gravar", grava)
    def mapa(n, cli=lambda i: f"C{i}"):
        cs = [{"todo_task_id": str(i), "cliente_id": cli(i), "id": f"k{i}", "origem_lista": "🌻 INSS"} for i in range(n)]
        return {"casos": cs, "clientes": [{"id": "A", "nome": "Cliente Teste"}], "andamentos": [], "eventos": [],
                "pagamentos": [], "tarefas": []}
    antes = lambda m: {c["todo_task_id"]: c["id"] for c in m["casos"]}
    m = mapa(21)
    assert len(migrar.aplicar_trava_massa("u", "c", m, {str(i) for i in range(21)}, antes(m), "p", "2026-12-15")) == 21
    assert m["casos"] == [] and "Nenhum caso novo" in mencoes[0]
    cfg["trava_massa_liberada"] = "2026-12-15"
    m = mapa(21)
    # liberada: cria, e a falha ao gravar a contagem não derruba a rodada
    assert migrar.aplicar_trava_massa("u", "c", m, {str(i) for i in range(21)}, antes(m), "p", "2026-12-15") == set()
    assert len(m["casos"]) == 21
    del cfg["trava_massa_liberada"]
    m = mapa(4, cli=lambda i: "A")
    migrar.aplicar_trava_massa("u", "c", m, {str(i) for i in range(4)}, antes(m), "p", "2026-12-16")
    assert "Cliente Teste" in mencoes[-1]


def test_tdo02_falha_fechada_avisa_uma_vez_por_dia(monkeypatch):
    import sys, pathlib
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "crm" / "fase2"))
    import migrar
    mencoes, caminhos = [], []
    monkeypatch.setattr(migrar, "_cfg_ler_estrito", lambda *a: (_ for _ in ()).throw(RuntimeError()))
    monkeypatch.setattr(migrar, "_mencionar", lambda u, c, p, t: mencoes.append(t) or True)
    monkeypatch.setattr(migrar, "_rest", lambda u, c, met, cam, *a, **k: caminhos.append(cam) or [{"id": 1}] * len(mencoes))
    for _ in range(3):
        m = {"casos": [{"todo_task_id": "1", "cliente_id": "A", "id": "k1"}], "andamentos": [], "eventos": [],
             "pagamentos": [], "tarefas": []}
        assert migrar.aplicar_trava_massa("u", "c", m, {"1"}, {"1": "k1"}, "p", "2026-12-15") == {"k1"}
    assert len(mencoes) == 1 and migrar.TRAVA_ILEGIVEL in mencoes[0]
    assert all(c.isascii() and "criado_em=gte.2026-12-15" in c for c in caminhos)
    # sem confirmar que não avisou, não avisa
    monkeypatch.setattr(migrar, "_rest", lambda *a, **k: (_ for _ in ()).throw(RuntimeError()))
    m = {"casos": [{"todo_task_id": "1", "cliente_id": "A", "id": "k1"}], "andamentos": [], "eventos": [],
         "pagamentos": [], "tarefas": []}
    migrar.aplicar_trava_massa("u", "c", m, {"1"}, {"1": "k1"}, "p", "2026-12-16")
    assert len(mencoes) == 1


def test_tdo02_registro_do_aviso_antes_da_mencao(monkeypatch):
    import sys, pathlib
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "crm" / "fase2"))
    import migrar
    cfg, mencoes, ok = {}, [], {"grava": False, "menciona": True}
    monkeypatch.setattr(migrar, "_cfg_ler_estrito", lambda u, c, n: cfg.get(n))
    monkeypatch.setattr(migrar, "_liberada_hoje", lambda *a: False)
    def grava(u, c, n, v):
        if n == "trava_massa_aviso" and not ok["grava"]:
            raise RuntimeError()
        cfg[n] = v
    monkeypatch.setattr(migrar, "_cfg_gravar", grava)
    monkeypatch.setattr(migrar, "_mencionar", lambda u, c, p, t: ok["menciona"] and (mencoes.append(t) or True))
    def rodada():
        m = {"casos": [{"todo_task_id": str(i), "cliente_id": "A", "id": f"k{i}"} for i in range(4)],
             "andamentos": [], "eventos": [], "pagamentos": [], "tarefas": []}
        migrar.aplicar_trava_massa("u", "c", m, {str(i) for i in range(4)}, {str(i): f"k{i}" for i in range(4)}, "p", "2026-12-15")
    rodada(); rodada()
    assert mencoes == []                                  # sem registro, sem menção repetida
    ok.update(grava=True, menciona=False)
    rodada()
    assert cfg["trava_massa_aviso"]["motivos"] == []      # menção falhou: registro desfeito
    ok["menciona"] = True
    rodada(); rodada()
    assert len(mencoes) == 1 and cfg["trava_massa_aviso"]["motivos"] == ["cliente:A"]
