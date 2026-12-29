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


def test_anotacao_nao_vira_tarefa_propria_e_data_mais_proxima():
    import ponte_subtarefas as p
    import escrever_todo as et
    assert not p.entra({"titulo": None, "lembrar_em": "2026-12-04"})
    ts = [{"titulo": None, "lembrar_em": "2026-12-04"}, {"titulo": None, "lembrar_em": "2026-11-20"},
          {"titulo": "Quadro", "lembrar_em": "2026-12-02"}, {"titulo": None, "lembrar_em": "2026-12-03", "concluida_em": "x"}]
    assert p.data_mais_proxima("2026-12-07", ts, "2026-12-01") == "2026-12-04"
    assert p.data_mais_proxima("2026-12-03", ts, "2026-12-01") == "2026-12-04"   # F1222 · a data antiga do caso sai
    assert p.data_mais_proxima("2026-12-03", [], "2026-12-01") == "2026-12-03"   # sem tarefa aberta, vale o prazo
    assert p.data_mais_proxima(None, [], "2026-12-01") is None
    assert et.com_datas("⏰ [PRAZO 07.12.2026] Manifestar", ts) == "⏰ [PRAZO 07.12.2026] Manifestar · tarefa 20/11 · tarefa 04/12"


def test_remarcadas_leva_data_do_crm_ao_todo(monkeypatch):
    chamadas, origens = [], []
    sub = {"id": "s1", "caso_id": "c1", "lembrar_em": "2026-12-15", "todo_lembrar": "2026-12-10",
           "casos": {"id": "c1", "prazo": "2026-12-10", "todo_task_id": "T", "origem_lista": "L"}}

    def rest(metodo, caminho, corpo=None, prefer=None, origem=None):
        chamadas.append((metodo, caminho, corpo))
        if origem: origens.append((caminho, origem))
        if metodo == "GET" and "todo_lembrar=not.is.null" in caminho:
            return [sub, {**sub, "id": "s2", "todo_lembrar": "2026-12-15"}]   # s2 igual: fica de fora
        if metodo == "GET":
            return [{"lembrar_em": "2026-12-15", "titulo": None, "concluida_em": None}]
    monkeypatch.setattr(p, "_rest", rest)

    class G:
        feitos = []
        def _req(self, m, c, corpo=None): self.feitos.append((m, c, corpo))
    g = G()
    r = p.remarcadas(g, {"L": "lid"}, "2026-12-10")
    assert r["remarcada_no_todo"] == 1
    assert g.feitos == [("PATCH", "/me/todo/lists/lid/tasks/T", {"dueDateTime": p._due("2026-12-15")})]
    assert ("PATCH", "/rest/v1/casos?id=eq.c1", {"todo_prazo": "2026-12-15", "prazo": "2026-12-15"}) in chamadas
    assert ("PATCH", "/rest/v1/andamento_tarefas?id=eq.s1", {"todo_lembrar": "2026-12-15"}) in chamadas
    assert origens == [("/rest/v1/casos?id=eq.c1", "ponte")]   # F1338 · apenas a data calculada leva o cabeçalho


def test_guardar_data_do_todo(monkeypatch):
    # F1564 · a data que está apenas no To Do vira tarefa antes de dar lugar à de outra
    chamadas, est = [], {"tarefas": [], "chave": "1"}

    def rest(metodo, caminho, corpo=None, prefer=None, origem=None):
        chamadas.append((metodo, caminho, corpo))
        return [{"id": "t"}] if metodo == "POST" else [{"valor": est["chave"]}] if "config_app" in caminho else est["tarefas"]
    monkeypatch.setattr(p, "_rest", rest)
    k = {"id": "c1", "prazo": "2027-01-10", "todo_prazo": "2027-01-10", "todo_task_id": "T"}

    class G:
        due = {"dateTime": "2027-01-10T00:00:00.0000000"}
        def get_task(self, lid, tid): return {"dueDateTime": self.due}
    g = G()
    guardar = lambda k, hoje: p.guardar_data_do_todo(g, "lid", k, hoje)
    assert guardar(k, "2026-12-30") is True
    assert chamadas[-1] == ("POST", "/rest/v1/rpc/todo_vira_tarefa", {"p_caso": "c1", "p_data": "2027-01-10"})
    assert not guardar({**k, "prazo": "2027-01-05"}, "2026-12-30")   # trocada no CRM
    assert not guardar(k, "2027-01-11")                               # vencida
    g.due = None                                                      # apagada no To Do desde a última leitura: não volta
    assert guardar(k, "2026-12-30") is False
    g.due = {"dateTime": "2027-01-20T00:00:00"}                       # trocada: espera a rodada seguinte
    assert guardar(k, "2026-12-30") is None
    g.due = G.due
    est["chave"] = "0"
    assert not guardar(k, "2026-12-30")
    est.update(chave="1", tarefas=[{"id": "t"}])                      # já é, ou já foi, tarefa
    assert not guardar(k, "2026-12-30")


def test_prazos_do_crm(monkeypatch):
    chamadas = []
    casos = [{"id": "c1", "prazo": "2026-12-17", "todo_prazo": "2026-12-14", "todo_task_id": "T", "origem_lista": "L"},
             {"id": "c2", "prazo": "2026-12-20", "todo_prazo": "2026-12-20", "todo_task_id": "U", "origem_lista": "L"},
             # F1564 · sem data na última leitura: a posta depois no To Do não é sobrescrita (V); sem ela, a do CRM vai (X)
             {"id": "c3", "prazo": "2026-12-21", "todo_prazo": None, "todo_task_id": "V", "origem_lista": "L"},
             {"id": "c4", "prazo": "2026-12-22", "todo_prazo": None, "todo_task_id": "X", "origem_lista": "L"}]

    def rest(metodo, caminho, corpo=None, prefer=None, origem=None):
        chamadas.append((metodo, caminho, corpo))
        if metodo == "GET":
            assert "prazo=gte.2026-12-12" in caminho and "fase=neq.encerrado" in caminho
            return casos
    monkeypatch.setattr(p, "_rest", rest)

    class G:
        feitos = []
        def _req(self, m, c, corpo=None): self.feitos.append((m, c, corpo))
        def get_task(self, lid, tid): return {"dueDateTime": {"dateTime": "2026-12-15T00:00:00"} if tid == "V" else None}
    g = G()
    r = p.prazos_do_crm(g, {"L": "lid"}, "2026-12-12")
    assert r["prazo_do_crm_ao_todo"] == 2
    assert g.feitos == [("PATCH", "/me/todo/lists/lid/tasks/T", {"dueDateTime": p._due("2026-12-17")}),
                        ("PATCH", "/me/todo/lists/lid/tasks/X", {"dueDateTime": p._due("2026-12-22")})]
    assert ("PATCH", "/rest/v1/casos?id=eq.c1", {"todo_prazo": "2026-12-17"}) in chamadas


def test_lembretes_do_crm(monkeypatch):
    chamadas = []
    lembs = [{"id": "l1", "proximo_em": "2027-01-25", "todo_prazo": "2026-12-12", "todo_task_id": "T"},
             {"id": "l2", "proximo_em": "2027-02-01", "todo_prazo": "2027-02-01", "todo_task_id": "U"}]

    def rest(metodo, caminho, corpo=None, prefer=None, origem=None):
        chamadas.append((metodo, caminho, corpo))
        if metodo == "GET":
            return lembs
    monkeypatch.setattr(p, "_rest", rest)

    class G:
        feitos = []
        def _req(self, m, c, corpo=None): self.feitos.append((m, c, corpo))
    g = G()
    r = p.lembretes_do_crm(g, {"🙏 Aposentadorias Futuras": "af"}, "2026-12-12")
    assert r["lembrete_do_crm_ao_todo"] == 1
    assert g.feitos == [("PATCH", "/me/todo/lists/af/tasks/T", {"dueDateTime": p._due("2027-01-25")})]
    assert ("PATCH", "/rest/v1/lembretes?id=eq.l1", {"todo_prazo": "2027-01-25"}) in chamadas


def test_decidir_caso_lembrete():
    d, h = p.decidir_caso_lembrete, "2026-12-12"
    # data gravada no caso pela primeira vez (o defeito de 12.12): vai ao lembrete, não cria segunda data
    assert d({"prazo": "2027-01-25", "todo_prazo": None}, {"proximo_em": "2026-12-12"}, h) == "lembrete"
    assert d({"prazo": "2027-01-25", "todo_prazo": "2026-12-12"}, {"proximo_em": "2026-12-12"}, h) == "lembrete"
    # To Do mudou o lembrete: o caso acompanha; mudaram os dois: o To Do prevalece
    assert d({"prazo": "2027-01-25", "todo_prazo": "2027-01-25"}, {"proximo_em": "2027-02-10"}, h) == "caso"
    assert d({"prazo": "2027-01-30", "todo_prazo": "2027-01-25"}, {"proximo_em": "2027-02-10"}, h) == "caso"
    assert d({"prazo": "2027-01-25", "todo_prazo": None}, {"proximo_em": "2027-01-25"}, h) == "marcar"
    assert d({"prazo": "2027-01-25", "todo_prazo": "2027-01-25"}, {"proximo_em": "2027-01-25"}, h) is None
    # data vencida não vai ao To Do; lembrete sem data não apaga a do caso
    assert d({"prazo": "2026-11-01", "todo_prazo": None}, {"proximo_em": "2026-12-20"}, h) is None
    assert d({"prazo": "2027-01-25", "todo_prazo": "2027-01-25"}, {"proximo_em": None}, h) is None


def test_caso_e_lembrete(monkeypatch):
    chamadas = []
    casos = [{"id": "c1", "cliente_id": "A", "prazo": "2027-01-25", "todo_prazo": None},
             {"id": "c2", "cliente_id": "B", "prazo": "2027-01-25", "todo_prazo": None},   # cliente com dois casos: fica de fora
             {"id": "c3", "cliente_id": "B", "prazo": "2027-01-26", "todo_prazo": None}]
    lembs = [{"id": "l1", "cliente_id": "A", "proximo_em": "2026-12-12"},
             {"id": "l2", "cliente_id": "B", "proximo_em": "2026-12-12"}]

    def rest(metodo, caminho, corpo=None, prefer=None, origem=None):
        chamadas.append((metodo, caminho, corpo))
        if metodo == "GET":
            return casos if "/casos?" in caminho else lembs
    monkeypatch.setattr(p, "_rest", rest)
    r = p.caso_e_lembrete("2026-12-12")
    assert r == {"caso_lembrete_lembrete": 1}
    assert [c for c in chamadas if c[0] == "PATCH"] == [
        ("PATCH", "/rest/v1/lembretes?id=eq.l1", {"proximo_em": "2027-01-25"}),
        ("PATCH", "/rest/v1/casos?id=eq.c1", {"todo_prazo": "2027-01-25"})]


def test_f1338_seta_e_origem(monkeypatch):
    # as iniciais de quem faz a tarefa vão ao histórico do To Do; sem ninguém, a linha fica como antes
    assert p.seta(["A", "M"]) == " → A, M"
    assert p.seta([]) == "" and p.seta(None) == ""
    # apenas a data calculada pela ponte leva x-crm-origem: ponte; as demais escritas seguem sem o cabeçalho
    vistos = {}

    class R:
        def __enter__(self): return self
        def __exit__(self, *a): return False
        def read(self): return b""

    def abrir(req, timeout=0):
        vistos.update({k.lower(): v for k, v in req.header_items()})
        return R()
    monkeypatch.setenv("SUPABASE_URL", "https://ficticio.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "eyJficticio")
    monkeypatch.setattr(p.urllib.request, "urlopen", abrir)
    p._rest("PATCH", "/rest/v1/casos?id=eq.x", {"todo_prazo": "2026-12-18"})
    assert "x-crm-origem" not in vistos
    p._rest("PATCH", "/rest/v1/casos?id=eq.x", {"todo_prazo": "2026-12-18"}, origem="ponte")
    assert vistos.get("x-crm-origem") == "ponte"
