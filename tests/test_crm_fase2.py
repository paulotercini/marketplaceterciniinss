"""Regressão da Fase 2 — migrar.py (mapeamento To Do -> banco) e
escrever_todo.py (formato da escrita de volta). Dados 100% fictícios."""
import pathlib, sys
import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "crm" / "fase2"))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "crm"))
import migrar, escrever_todo


def crm_json(tarefas):
    return {"gerado_em": "2026-08-01T12:00:00", "tarefas": tarefas}


def t(lista, titulo, **kw):
    base = {"id": kw.pop("id", titulo), "lista": lista, "titulo": titulo,
            "nome": kw.pop("nome", titulo.split("#")[0].strip()),
            "cpf": kw.pop("cpf", None), "dn": None, "telefone": None,
            "processo": None, "nb": None, "beneficio": None, "prazo": None,
            "importante": False, "concluida": False, "concluida_em": None,
            "andamentos": [], "eventos": []}
    base.update(kw)
    return base


# ── mapeamento de listas ──────────────────────────────────────────────────

def test_pagamentos_vira_fase_do_caso_dentro_do_cliente():
    m = migrar.mapear(crm_json([
        t("👪 Judicial", "Fulana #00000000191", cpf="00000000191", id="a"),
        t("💵 Pagamentos", "Fulana #00000000191", cpf="00000000191", id="b"),
    ]))
    assert len(m["clientes"]) == 1            # mesmo cliente
    fases = sorted(k["fase"] for k in m["casos"])
    assert fases == ["judicial", "pagamento"]  # pagamento é caso, não lista


def test_tarefa_concluida_vira_encerrado_preservando_origem():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Beltrano #00000000272", cpf="00000000272",
          concluida=True, concluida_em="2026-05-01"),
    ]))
    (caso,) = m["casos"]
    assert caso["fase"] == "encerrado"
    assert caso["origem_lista"] == "🌻 INSS"


def test_checklist_vira_subtarefas_sem_dados_pessoais():
    m = migrar.mapear(crm_json([
        t("👪 Judicial", "Fulana #00000000191", cpf="00000000191",
          checklist=[{"texto": "Pedir PPP na empresa", "feito": False},
                     {"texto": "Juntar laudo médico", "feito": True},
                     {"texto": "Aniversário 12.03.1961", "feito": False},   # dado, não tarefa
                     {"texto": "000.000.001-91", "feito": False}]),        # CPF, não tarefa
    ]))
    titulos = sorted(tf["titulo"] for tf in m["tarefas"])
    assert titulos == ["Juntar laudo médico", "Pedir PPP na empresa"]
    assert all(tf["caso_id"] for tf in m["tarefas"])
    assert any(tf["concluida"] for tf in m["tarefas"])


def test_lista_pessoal_vira_tarefa_particular():
    m = migrar.mapear(crm_json([t("Tarefas", "Renovar OAB", prazo="2026-09-01")]))
    assert m["casos"] == []
    (tf,) = m["tarefas"]
    assert tf["particular_de"] == ("__INICIAL__", "P")


def test_lista_fora_do_crm_sem_cpf_vira_tarefa_particular():
    # F857 · antes era pulada; agora vai às Minhas Tarefas do Paulo
    m = migrar.mapear(crm_json([t("🔎 Leilões", "Sítio em Franca")]))
    assert m["casos"] == [] and m["clientes"] == [] and not m["pulados"]
    assert [x["titulo"] for x in m["tarefas"]] == ["Sítio em Franca"] and m["tarefas"][0]["lista"] == "🔎 Leilões"


def test_idempotencia_ids_deterministicos():
    dados = crm_json([t("👪 Judicial", "Fulana #00000000191", cpf="00000000191",
                        andamentos=[{"data": "2026-07-01", "inicial": "P",
                                     "autor": "Paulo", "texto": "Protocolado."}])])
    a, b = migrar.mapear(dados), migrar.mapear(dados)
    assert a["casos"][0]["id"] == b["casos"][0]["id"]
    assert a["andamentos"][0]["id"] == b["andamentos"][0]["id"]


def test_anti_eco_remove_bloco_que_veio_do_app():
    dados = crm_json([t("👪 Judicial", "Fulana #00000000191", cpf="00000000191", id="x",
                        andamentos=[{"data": "2026-08-01", "inicial": "P",
                                     "autor": "Paulo", "texto": "Audiência confirmada."}])])
    m = migrar.mapear(dados)
    caso_id = m["casos"][0]["id"]
    ecoados = {(caso_id, "2026-08-01", migrar.md5("Audiência confirmada."))}
    assert migrar.anti_eco(m["andamentos"], ecoados) == []
    assert len(migrar.anti_eco(m["andamentos"], set())) == 1


def test_sql_escapa_aspas():
    sql = migrar._sql_val("d'Ávila")
    assert sql == "'d''Ávila'"


# ── escrita de volta no To Do ─────────────────────────────────────────────

def test_formato_do_bloco_igual_ao_manual():
    assert escrever_todo.formatar_bloco("2026-08-02T10:30:00-03:00", "A",
                                        "Cliente confirmou presença.") \
        == "02.08.2026 (A): Cliente confirmou presença."


def test_bloco_sem_autor():
    assert escrever_todo.formatar_bloco("2026-08-02", None, "Nota.") == "02.08.2026: Nota."


def test_prepend_preserva_corpo_existente():
    corpo = "01.08.2026 (P): Bloco antigo."
    novo = escrever_todo.prepend_corpo(corpo, "02.08.2026 (A): Bloco novo.")
    assert novo == "02.08.2026 (A): Bloco novo.\n\n01.08.2026 (P): Bloco antigo."
    assert escrever_todo.prepend_corpo("", "02.08.2026 (A): X.") == "02.08.2026 (A): X."


def test_trocar_bloco_da_anotacao_editada():
    corpo = "02.08.2026 (A): Velho.\n\n01.08.2026 (P): Antigo."
    assert escrever_todo.trocar_bloco(corpo, "02.08.2026 (A): Velho.", "02.08.2026 (A): Novo.") == \
        "02.08.2026 (A): Novo.\n\n01.08.2026 (P): Antigo."
    assert escrever_todo.trocar_bloco(corpo, "02.08.2026 (A): Outro.", "x") is None
    assert escrever_todo.trocar_bloco(None, "a", "b") is None


def test_protocolo_dos_andamentos_vai_para_o_caso():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Fulana #00000000191", cpf="00000000191",
          andamentos=[{"data": "2026-07-01", "inicial": "P", "autor": "Paulo",
                       "texto": "Requerimento protocolado. Protocolo nº 210123456789."},
                      {"data": "2026-07-10", "inicial": "A", "autor": "Amanda",
                       "texto": "Sem protocolo aqui."}]),
    ]))
    (caso,) = m["casos"]
    assert caso["protocolos"] == ["210123456789"]


def test_parceria_passa_do_json_para_o_caso():
    m = migrar.mapear(crm_json([
        t("👪 Judicial", "Fulana #00000000191", cpf="00000000191", parceria="Laís"),
    ]))
    assert m["casos"][0]["parceria"] == "Laís"


def test_sql_val_lista_vira_jsonb():
    assert migrar._sql_val(["210", "211"]) == "'[\"210\", \"211\"]'::jsonb"


# ── garimpo do checklist (dados soltos -> campos estruturados) ────────────

def test_classificar_checklist_padrao_e_senhas():
    f = migrar.classificar_item_checklist
    assert f("Padrão") == ("senha_padrao", None)
    assert f("padrão.") == ("senha_padrao", None)
    assert f("Senha meu inss: Abc123*") == ("senha", "Abc123*")
    assert f("V4c3x2z1*") == ("senha", "V4c3x2z1*")          # token solto letra+número
    assert f("Pedir PPP na empresa")[0] != "senha"


def test_classificar_checklist_telefone_cpf_protocolo():
    f = migrar.classificar_item_checklist
    assert f("16-99711 2233") == ("telefone", "16997112233")
    assert f("(16) 3722-1234") == ("telefone", "1637221234")
    assert f("000.000.001-91") == ("cpf", "00000000191")
    # número do próprio CPF repetido no checklist não vira protocolo
    assert f("00000000191", cpf_cliente="00000000191") == ("dado", None)
    assert f("210123456789") == ("protocolo", "210123456789")
    assert f("#Laís") == ("parceria", "Laís")
    assert f("#B31") == ("dado", None)                        # espécie, não parceria


def test_classificar_checklist_nome_de_parente():
    tipo, (rel, nome, _) = migrar.classificar_item_checklist("Esposa Fulana de Tal")
    assert tipo == "nome" and rel == "esposa" and nome == "Fulana de Tal"


def test_mapear_garimpa_checklist_para_campos(monkeypatch):
    monkeypatch.setattr(migrar, "SENHA_PADRAO", "S3nh4Pdr*")
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Fulana de Tal #00000000191", cpf="00000000191", id="a",
          checklist=[{"texto": "Padrão", "feito": False},
                     {"texto": "16-99711 2233", "feito": False},
                     {"texto": "210123456789", "feito": False},
                     {"texto": "#Laís", "feito": False},
                     {"texto": "Marido Beltrano da Silva", "feito": False},
                     {"texto": "Pedir PPP na empresa", "feito": False}]),
        t("👪 Judicial", "Beltrano da Silva #00000000272", cpf="00000000272", id="b"),
    ]))
    (cred,) = m["credenciais"]
    assert cred["tipo"] == "meu_inss" and cred["valor"] == "S3nh4Pdr*"
    fulana = next(c for c in m["clientes"] if c["nome"].startswith("Fulana"))
    assert fulana["telefone"] == "16997112233"
    caso = next(k for k in m["casos"] if k["cliente_id"] == fulana["id"])
    assert "210123456789" in caso["protocolos"] and caso["parceria"] == "Laís"
    (vinc,) = m["vinculos"]
    assert vinc["relacao"] == "marido"
    assert {vinc["cliente_id"], vinc["ligado_a"]} == \
        {c["id"] for c in m["clientes"]}
    assert [tf["titulo"] for tf in m["tarefas"]] == ["Pedir PPP na empresa"]


def test_mapear_sem_secret_ignora_padrao(monkeypatch):
    monkeypatch.setattr(migrar, "SENHA_PADRAO", None)
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Fulana #00000000191", cpf="00000000191",
          checklist=[{"texto": "Padrão", "feito": False}]),
    ]))
    assert m["credenciais"] == [] and m["tarefas"] == []


def test_documentos_solicitados_no_andamento_viram_checklist():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Fulana #00000000191", cpf="00000000191",
          andamentos=[{"data": "2026-08-01", "inicial": "P", "autor": "Paulo",
                       "texto": "Atendimento feito. Documentos solicitados ao cliente: "
                                "RG e CPF; Comprovante de residência; Carta de indeferimento."}]),
    ]))
    titulos = sorted(tf["titulo"] for tf in migrar.tarefas_docs_de(m["andamentos"]))
    assert titulos == ["📄 Carta de indeferimento", "📄 Comprovante de residência", "📄 RG e CPF"]
    assert all(not tf["concluida"] for tf in migrar.tarefas_docs_de(m["andamentos"]))


def test_andamento_sem_solicitacao_nao_gera_checklist():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Fulana #00000000191", cpf="00000000191",
          andamentos=[{"data": "2026-08-01", "inicial": "P", "autor": "Paulo",
                       "texto": "Perícia agendada dia 13.04.2027."}]),
    ]))
    assert migrar.tarefas_docs_de(m["andamentos"]) == []


# ── a trava da escrita CRM -> To Do ───────────────────────────────────────
# Enquanto os dois sistemas convivem, o caminho seguro é de mão única. Um
# andamento replicado por engano vira texto no corpo de uma tarefa do To Do,
# e desfazer isso é edição manual, uma a uma. A trava mora no próprio script,
# não só no workflow: assim nem uma execução à mão escreve sem ser mandada.
def test_escrever_todo_nao_roda_sem_ser_mandado(monkeypatch, capsys):
    monkeypatch.delenv("ESCREVER_TODO", raising=False)
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")

    def nao_chame(*a, **k):                     # qualquer rede aqui é defeito
        raise AssertionError("a escrita para o To Do saiu com a trava ligada")
    monkeypatch.setattr(escrever_todo, "_rest", nao_chame)

    escrever_todo.main()
    assert "desligada" in capsys.readouterr().out


def test_escrever_todo_liga_com_a_variavel(monkeypatch):
    monkeypatch.setenv("ESCREVER_TODO", "1")
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    # com a trava liberada ele segue adiante e para na exigência seguinte —
    # é o bastante para provar que a variável é o que destranca
    with pytest.raises(SystemExit):
        escrever_todo.main()


# ── o erro do banco tem de dizer o que o banco disse ──────────────────────
# Dezessete minutos de leitura do To Do e, no fim, "HTTP Error 400: Bad
# Request" — que não diz nada. O PostgREST manda no corpo da resposta qual
# coluna não existe; jogar isso fora foi o que fez a sincronização ficar dois
# dias parada sem ninguém saber por quê.
def test_erro_do_banco_traz_a_mensagem_e_a_tabela(monkeypatch):
    import io, urllib.error, urllib.request

    corpo = ('{"code":"PGRST204","message":"Could not find the '
             "'situacao_inss' column of 'casos' in the schema cache\"}")

    def recusa(req, timeout=None):
        raise urllib.error.HTTPError(req.full_url, 400, "Bad Request", {},
                                     io.BytesIO(corpo.encode()))
    monkeypatch.setattr(urllib.request, "urlopen", recusa)

    with pytest.raises(migrar.BancoRecusou) as caiu:
        migrar._rest("https://x.supabase.co", "chave", "POST",
                     "/rest/v1/casos?on_conflict=id", [{"id": 1}])
    msg = str(caiu.value)
    assert "casos" in msg, "não disse em que tabela foi"
    assert "situacao_inss" in msg, "engoliu a mensagem do banco"
    assert "schema_por_em_dia" in msg, "não disse o que fazer a respeito"


# O PostgREST recusa o LOTE quando UMA linha viola uma restrição. Com lotes de
# 500, um caso numa fase que o banco não conhecia barrou os 2.953 casos — e,
# com eles, os andamentos, os eventos e as tarefas. Semanas de To Do deixaram
# de chegar ao CRM por causa de um cliente.
def test_uma_linha_ruim_nao_derruba_o_lote(monkeypatch):
    enviados, tentativas = [], []

    def falso_rest(url, chave, metodo, caminho, corpo=None, prefer=None):
        if metodo == "GET":
            return []
        tentativas.append(len(corpo))
        if any(l["id"] == "ruim" for l in corpo):
            raise migrar.BancoRecusou("o banco recusou POST em 'casos' (400): 23514")
        enviados.extend(l["id"] for l in corpo)
    monkeypatch.setattr(migrar, "_rest", falso_rest)
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")
    monkeypatch.setattr(migrar, "anti_eco", lambda a, b: a)
    monkeypatch.setattr(migrar, "tarefas_docs_de", lambda a: [])

    caso = lambda i: {"id": i, "todo_task_id": None, "cliente_id": None}
    mapa = {"andamentos": [],
            "casos": [caso("a"), caso("ruim"), caso("b"), caso("c")]}
    saida = []
    monkeypatch.setattr("builtins.print", lambda *a, **k: saida.append(" ".join(map(str, a))))
    migrar.subir_rest(mapa)          # uma linha ruim NÃO derruba mais a rodada

    assert set(enviados) == {"a", "b", "c"}, f"o resto não entrou: {enviados}"
    assert any("ruim" in l for l in saida), "não disse qual linha foi recusada"
    assert len(tentativas) > 1, "não chegou a partir o lote para achar a culpada"


# O Supabase corta qualquer GET em 1000 linhas, sem avisar. O remapeamento lia
# uma página só: caso criado no app cujo todo_task_id estava da linha 1001 em
# diante escapava, a remontagem gerava id novo e o banco recusava (23505) —
# uma ficha perdida em toda rodada, sempre a mesma.
def test_remapeamento_enxerga_alem_da_primeira_pagina(monkeypatch):
    import urllib.parse
    existentes = [{"id": f"velho-{i}", "todo_task_id": f"task-{i}"}
                  for i in range(1500)]
    postados = []

    def falso_rest(url, chave, metodo, caminho, corpo=None, prefer=None):
        if "/rpc/" in caminho:
            return None          # banco sem a função do E2: é o caminho antigo que se testa aqui
        if metodo != "GET":
            postados.extend(corpo)
            return
        # só o GET do remapeamento devolve as páginas; as demais buscas do
        # subir_rest (lembretes, casos da fase aposentadoria_futura) são vazias
        if "/casos" not in caminho or "aposentadoria_futura" in caminho:
            return []
        q = urllib.parse.parse_qs(urllib.parse.urlparse(caminho).query)
        salto = int(q.get("offset", ["0"])[0])
        pagina = min(int(q.get("limit", ["1000"])[0]), 1000)  # o teto do Supabase
        return existentes[salto:salto + pagina]
    monkeypatch.setattr(migrar, "_rest", falso_rest)
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")
    monkeypatch.setattr(migrar, "anti_eco", lambda a, b: a)
    monkeypatch.setattr(migrar, "tarefas_docs_de", lambda a: [])

    mapa = {"andamentos": [], "eventos": [], "tarefas": [],
            "casos": [{"id": "novo-id-determinístico", "todo_task_id": "task-1400",
                       "cliente_id": None}]}
    migrar.subir_rest(mapa)

    ids = [l["id"] for l in postados if l.get("todo_task_id") == "task-1400"]
    assert ids == ["velho-1400"], f"o caso além da página 1 não foi remapeado: {ids}"


# Perícia anotada com "45:00" de hora chegou ao banco como
# 2024-08-29T45:00:00 — data que não existe. Hora impossível cai no padrão.
def test_evento_com_hora_impossivel_cai_no_horario_padrao():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Sicrana #00000000353", cpf="00000000353",
          eventos=[{"tipo": "Perícia", "data": "2024-08-29", "hora": "45:00",
                    "trecho": "perícia 29/08 45:00"}]),
    ]))
    (ev,) = m["eventos"]
    assert ev["data_hora"].startswith("2024-08-29T00:00")


# F624 · sem hora vira 00:00 (hora não informada), e não 09:00 silencioso;
# com o mesmo tipo e dia com hora no caso, o sem hora não nasce.
def test_evento_sem_hora_vai_00_00():
    m = migrar.mapear(crm_json([
        t("👪 Judicial", "Cliente Teste #00000000353", cpf="00000000353",
          eventos=[{"tipo": "Perícia", "data": "2026-11-16", "hora": None,
                    "trecho": "perícia em 16/11"}]),
    ]))
    (ev,) = m["eventos"]
    assert ev["data_hora"].startswith("2026-11-16T00:00")


def test_evento_sem_hora_com_irmao_com_hora_nao_nasce():
    m = migrar.mapear(crm_json([
        t("👪 Judicial", "Cliente Teste #00000000353", cpf="00000000353",
          eventos=[{"tipo": "Perícia", "data": "2026-11-16", "hora": None,
                    "trecho": "perícia em 16/11"},
                   {"tipo": "Perícia", "data": "2026-11-16", "hora": "13:20",
                    "trecho": "agendada para 16/11/2026 às 13h20"}]),
    ]))
    (ev,) = m["eventos"]
    assert ev["data_hora"].startswith("2026-11-16T13:20")


def test_evento_com_hora_de_verdade_continua_igual():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Sicrana #00000000353", cpf="00000000353",
          eventos=[{"tipo": "Perícia", "data": "2027-04-13", "hora": "12:30",
                    "trecho": "perícia 13.04 às 12:30"}]),
    ]))
    (ev,) = m["eventos"]
    assert ev["data_hora"].startswith("2027-04-13T12:30")


# ── 💵 Pagamentos: o checklist do To Do vira parcelas ─────────────────────

def test_checklist_de_pagamentos_vira_lancamentos():
    m = migrar.mapear(crm_json([
        t("💵 Pagamentos", "Fulana #00000000191", cpf="00000000191", id="pg1",
          checklist=[
              {"id": "i1", "texto": "Entrada R$ 1.500,00 10/08/2026",
               "feito": True, "feito_em": "2026-08-10"},
              {"id": "i2", "texto": "2ª parcela 500 10/09/2026",
               "feito": False, "feito_em": None},
              {"id": "i3", "texto": "", "feito": False, "feito_em": None},
          ]),
    ]))
    pgs = {p["todo_item_id"]: p for p in m["pagamentos"]}
    assert set(pgs) == {"i1", "i2"}          # item vazio não vira lançamento
    assert pgs["i1"]["status"] == "recebido"
    assert pgs["i1"]["valor"] == 1500.0
    assert pgs["i1"]["pago_em"] == "2026-08-10"
    assert pgs["i2"]["status"] == "aberto"
    assert pgs["i2"]["valor"] == 500.0
    assert pgs["i2"]["vencimento"] == "2026-09-10"
    (caso,) = m["casos"]
    assert pgs["i1"]["caso_id"] == caso["id"]


def test_valor_do_item_nao_confunde_ordinal_nem_data():
    assert migrar.valor_do_item("2ª parcela 500") == 500
    assert migrar.valor_do_item("parcela de 10/08") is None
    assert migrar.valor_do_item("R$ 1.234,56 em 01/02/2026") == 1234.56
    assert migrar.valor_do_item("honorários 1.500,00") == 1500.0
    assert migrar.valor_do_item("pagou tudo") is None


def test_item_concluido_sem_checkedDateTime_usa_a_data_do_texto():
    pg = migrar.pagamento_do_item("k1", {"id": "i9", "texto": "Entrada 300 05/08/2026",
                                         "feito": True, "feito_em": None})
    assert pg["status"] == "recebido" and pg["pago_em"] == "2026-08-05"


def test_checklist_fora_da_lista_pagamentos_nao_vira_lancamento():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Beltrano #00000000272", cpf="00000000272", id="x",
          checklist=[{"id": "z1", "texto": "R$ 100", "feito": True, "feito_em": None}]),
    ]))
    assert m["pagamentos"] == []


# ── 🙏 Aposentadorias Futuras -> 🔔 lembrete, nunca caso (08.90) ──────────

def test_aposentadoria_futura_vira_lembrete_e_nao_caso():
    m = migrar.mapear(crm_json([
        t("🙏 Aposentadorias Futuras", "Ciclana #00000000353", cpf="00000000353",
          prazo="2027-03-01", beneficio="B41",
          andamentos=[{"data": "2026-06-10", "inicial": "P", "autor": "Paulo",
                       "texto": "Faltam 8 meses de contribuição."}]),
    ]))
    assert m["casos"] == [] and m["andamentos"] == []
    (l,) = m["lembretes"]
    assert l["cliente_id"] == m["clientes"][0]["id"]
    assert l["tipo"] == "aposentadoria_futura"
    assert l["proximo_em"] == "2027-03-01"       # a conclusão da tarefa
    assert l["ativo"] is True
    (a,) = l["detalhes"]["anotacoes"]
    assert a == {"data": "2026-06-10", "inicial": "P",
                 "texto": "Faltam 8 meses de contribuição."}


def test_aposentadoria_futura_concluida_desliga_o_lembrete():
    m = migrar.mapear(crm_json([
        t("🙏 Aposentadorias Futuras", "Ciclana #00000000353", cpf="00000000353",
          concluida=True, concluida_em="2026-05-01"),
    ]))
    assert m["casos"] == []
    (l,) = m["lembretes"]
    assert l["ativo"] is False


def test_aposentadoria_futura_checklist_soh_dados_de_cliente():
    m = migrar.mapear(crm_json([
        t("🙏 Aposentadorias Futuras", "Ciclana #00000000353", cpf="00000000353",
          checklist=[{"texto": "(16) 99999-0000", "feito": False},
                     {"texto": "Pagar GPS trimestral", "feito": False}]),
    ]))
    assert m["clientes"][0]["telefone"]           # dado entrou no cliente
    assert m["tarefas"] == []                     # tarefa NÃO nasce sem caso
    assert m["casos"] == []


def test_aposentadoria_futura_checklist_vai_ao_card_sem_senha_cpf_e_telefone():
    # F218 · a data provável da aposentadoria mora no checklist do To Do
    m = migrar.mapear(crm_json([
        t("🙏 Aposentadorias Futuras", "Ciclana #00000000353", cpf="00000000353",
          checklist=[{"texto": "(16) 99999-0000", "feito": False},
                     {"texto": "Senha: abc123", "feito": False},
                     {"texto": "000.000.003-53", "feito": True},
                     {"texto": "Aposentadoria provável 15/03/2029", "feito": False},
                     {"texto": "Pagar GPS trimestral", "feito": True},
                     {"texto": "", "feito": False}]),
    ]))
    (l,) = m["lembretes"]
    assert l["detalhes"]["checklist"] == [
        {"texto": "Aposentadoria provável 15/03/2029", "feito": False},
        {"texto": "Pagar GPS trimestral", "feito": True}]


def test_aposentadoria_futura_lembrete_id_deterministico():
    dados = crm_json([t("🙏 Aposentadorias Futuras", "Ciclana #00000000353",
                        cpf="00000000353", id="ap1")])
    a, b = migrar.mapear(dados), migrar.mapear(dados)
    assert a["lembretes"][0]["id"] == b["lembretes"][0]["id"]


# ── falta de índice/coluna NÃO derruba a sincronização (08.93) ────────────
# O índice único de pagamentos.todo_item_id (seção 12 do schema) não tinha
# sido rodado no banco: as 2.621 parcelas do To Do voltaram com 42P10, a
# busca binária partiu o lote até a última linha (milhares de requisições,
# 28 minutos de passo) e no fim o processo saiu com erro — o CRM passou o dia
# dizendo "sem sincronizar", embora clientes, casos, andamentos e tarefas
# tivessem entrado. Erro de ESQUEMA pula a tabela e a rodada termina bem.

def _sobe(monkeypatch, falha_em, codigo, mapa):
    """Roda subir_rest com um banco falso que recusa uma tabela."""
    tentativas, enviados = [], []

    def falso_rest(url, chave, metodo, caminho, corpo=None, prefer=None):
        if metodo == "GET":
            return []
        tabela = caminho.split("?")[0].rsplit("/", 1)[-1]
        if metodo == "POST" and tabela == falha_em:
            tentativas.append(len(corpo))
            raise migrar.BancoRecusou(
                f"o banco recusou POST em '{tabela}' (400): {{\"code\":\"{codigo}\"}}")
        if metodo == "POST" and isinstance(corpo, list):
            enviados.extend(corpo)
        return None
    monkeypatch.setattr(migrar, "_rest", falso_rest)
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")
    monkeypatch.setattr(migrar, "anti_eco", lambda a, b: a)
    monkeypatch.setattr(migrar, "tarefas_docs_de", lambda a: [])
    return tentativas, enviados, falso_rest


def test_erro_de_esquema_nao_derruba_a_rodada_nem_bissecta(monkeypatch):
    pg = [{"todo_item_id": f"i{n}", "caso_id": "k1"} for n in range(300)]
    mapa = {"andamentos": [], "casos": [{"id": "k1", "todo_task_id": None, "cliente_id": None}],
            "pagamentos": pg}
    tentativas, enviados, _ = _sobe(monkeypatch, "pagamentos", "42P10", mapa)

    migrar.subir_rest(mapa)                      # NÃO levanta BancoRecusou

    assert tentativas == [300], f"bissectou o lote à toa: {tentativas}"
    assert any(l.get("id") == "k1" for l in enviados), "o resto da rodada não entrou"


def test_carimbo_da_sincronizacao_e_gravado_mesmo_faltando_schema(monkeypatch):
    mapa = {"andamentos": [], "casos": [], "pagamentos": [{"todo_item_id": "i1"}]}
    _, enviados, _ = _sobe(monkeypatch, "pagamentos", "42P10", mapa)
    migrar.subir_rest(mapa)
    assert any(l.get("chave") == "todo_sync_em" for l in enviados), \
        "sem o carimbo, o CRM mostra 'sem sincronizar' o dia todo"


def test_linha_ruim_de_verdade_continua_sendo_procurada(monkeypatch):
    # regressão da regressão: 23505/23514 (linha culpada) tem que continuar
    # bissectando. [BUG 20.09.2026] o punhado de linhas recusadas virou AVISO:
    # derrubar a rodada por causa delas deixava o carimbo sem gravar e o CRM
    # dizendo "sem sincronizar", embora o resto da carteira tivesse entrado.
    mapa = {"andamentos": [], "casos": [], "pagamentos": [{"todo_item_id": f"i{n}"} for n in range(4)]}
    tentativas, _, _ = _sobe(monkeypatch, "pagamentos", "23505", mapa)
    migrar.subir_rest(mapa)
    assert len(tentativas) > 1, "deixou de procurar a linha culpada"


def test_recusa_em_massa_continua_derrubando_com_erro(monkeypatch):
    """Acima do limite não é caso isolado, é o banco ou o esquema fora do ar."""
    mapa = {"andamentos": [], "casos": [],
            "pagamentos": [{"todo_item_id": f"i{n}"}
                           for n in range(migrar.LIMITE_RECUSADAS + 5)]}
    _sobe(monkeypatch, "pagamentos", "23505", mapa)
    with pytest.raises(migrar.BancoRecusou):
        migrar.subir_rest(mapa)


# ── 💵 Pagamentos: lista do To Do = ABA do cliente, não caso (08.93) ──────
# Combinado com o Paulo: lista do To Do não vira processo. A tarefa criada
# direto em 💵 Pagamentos nascia como um segundo "caso" do cliente, disputando
# a ficha com o processo de verdade.

def test_parcela_carrega_o_cliente_alem_do_caso():
    m = migrar.mapear(crm_json([
        t("💵 Pagamentos", "Fulana #00000000191", cpf="00000000191", id="pg",
          checklist=[{"id": "i1", "texto": "1ª parcela 500 10/08/2026",
                      "feito": True, "feito_em": "2026-08-10"}]),
    ]))
    (pg,) = m["pagamentos"]
    assert pg["cliente_id"] == m["clientes"][0]["id"]
    assert pg["valor"] == 500 and pg["status"] == "recebido"


def _rest_falso(existentes=(), clientes=(), patches=None):
    """Banco falso: GET devolve `existentes` para /casos e `clientes` para
    /clientes, POST guarda tudo e PATCH cai em `patches` (id -> corpo)."""
    enviados = {}
    exist = list(existentes)
    cli = list(clientes)

    def falso(url, chave, metodo, caminho, corpo=None, prefer=None):
        tabela = caminho.split("?")[0].rsplit("/", 1)[-1]
        if metodo == "GET":
            return exist if tabela == "casos" else (cli if tabela == "clientes" else [])
        if metodo == "PATCH" and patches is not None and tabela == "clientes":
            patches[caminho.split("id=eq.")[-1]] = corpo
            return None
        if isinstance(corpo, list):
            enviados.setdefault(tabela, []).extend(corpo)
        return None
    return falso, enviados


def test_tarefa_nova_de_pagamentos_nao_vira_caso_e_o_dinheiro_vai_pro_cliente(monkeypatch):
    m = migrar.mapear(crm_json([
        t("👪 Judicial", "Fulana #00000000191", cpf="00000000191", id="jud",
          andamentos=[{"data": "2026-06-01", "inicial": "P", "autor": "Paulo",
                       "texto": "Inicial distribuída."}]),
        t("💵 Pagamentos", "Fulana #00000000191", cpf="00000000191", id="pg",
          andamentos=[{"data": "2026-08-10", "inicial": "M", "autor": "Marcos",
                       "texto": "Cliente pagou a 1ª parcela."}],
          checklist=[{"id": "i1", "texto": "1ª parcela 500", "feito": True, "feito_em": None}]),
    ]))
    falso, enviados = _rest_falso()
    monkeypatch.setattr(migrar, "_rest", falso)
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")
    monkeypatch.setattr(migrar, "anti_eco", lambda a, b: a)
    monkeypatch.setattr(migrar, "tarefas_docs_de", lambda a: [])

    kid_jud = next(k["id"] for k in m["casos"] if k["origem_lista"] == "👪 Judicial")
    kid_pg = next(k["id"] for k in m["casos"] if k["origem_lista"] == "💵 Pagamentos")
    migrar.subir_rest(m)

    casos = enviados.get("casos", [])
    assert kid_pg not in [k["id"] for k in casos], "a lista de pagamentos criou caso"
    assert kid_jud in [k["id"] for k in casos], "o caso judicial sumiu junto"
    # a parcela vai para a aba do cliente e se encosta no processo principal
    (pg,) = enviados["pagamentos"]
    assert pg["caso_id"] == kid_jud and pg["cliente_id"]
    # a anotação do corpo entra na linha do tempo do processo, não some
    textos = {a["texto"]: a["caso_id"] for a in enviados["andamentos"]}
    assert textos["Cliente pagou a 1ª parcela."] == kid_jud


def test_cliente_so_de_honorarios_fica_com_parcela_sem_caso(monkeypatch):
    m = migrar.mapear(crm_json([
        t("💵 Pagamentos", "Beltrano #00000000272", cpf="00000000272", id="pg",
          andamentos=[{"data": "2026-08-10", "inicial": "M", "autor": "Marcos",
                       "texto": "Acertou em 3x."}],
          checklist=[{"id": "i9", "texto": "entrada 300", "feito": False}]),
    ]))
    falso, enviados = _rest_falso()
    monkeypatch.setattr(migrar, "_rest", falso)
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")
    monkeypatch.setattr(migrar, "anti_eco", lambda a, b: a)
    monkeypatch.setattr(migrar, "tarefas_docs_de", lambda a: [])
    migrar.subir_rest(m)

    assert enviados.get("casos", []) == [], "criou caso para quem só paga honorários"
    (pg,) = enviados["pagamentos"]
    assert pg["caso_id"] is None and pg["cliente_id"]
    # sem caso onde escrever, a anotação não entra (e não quebra a rodada)
    assert enviados.get("andamentos", []) == []


def test_caso_de_pagamento_que_ja_existe_no_banco_continua_sendo_atualizado(monkeypatch):
    m = migrar.mapear(crm_json([
        t("💵 Pagamentos", "Ciclana #00000000353", cpf="00000000353", id="pg",
          checklist=[{"id": "i2", "texto": "2ª parcela 400", "feito": False}]),
    ]))
    kid_pg = m["casos"][0]["id"]
    falso, enviados = _rest_falso([{"id": kid_pg, "todo_task_id": "pg",
                                    "processo": None, "nb": None}])
    monkeypatch.setattr(migrar, "_rest", falso)
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")
    monkeypatch.setattr(migrar, "anti_eco", lambda a, b: a)
    monkeypatch.setattr(migrar, "tarefas_docs_de", lambda a: [])
    migrar.subir_rest(m)

    assert kid_pg in [k["id"] for k in enviados["casos"]], \
        "caso antigo de pagamento sumiu — perderia os andamentos dele"
    (pg,) = enviados["pagamentos"]
    assert pg["caso_id"] == kid_pg and pg["cliente_id"]


def test_com_dois_casos_a_parcela_fica_sem_caso_para_o_escritorio_escolher(monkeypatch):
    # chutar o "principal" contabilizaria honorário no benefício errado
    m = migrar.mapear(crm_json([
        t("👪 Judicial", "Fulana #00000000191", cpf="00000000191", id="jud"),
        t("🌻 INSS", "Fulana #00000000191", cpf="00000000191", id="inss"),
        t("💵 Pagamentos", "Fulana #00000000191", cpf="00000000191", id="pg",
          checklist=[{"id": "i1", "texto": "1ª parcela 500", "feito": False}]),
    ]))
    falso, enviados = _rest_falso()
    monkeypatch.setattr(migrar, "_rest", falso)
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")
    monkeypatch.setattr(migrar, "anti_eco", lambda a, b: a)
    monkeypatch.setattr(migrar, "tarefas_docs_de", lambda a: [])
    migrar.subir_rest(m)

    (pg,) = enviados["pagamentos"]
    assert pg["caso_id"] is None, "vinculou no chute tendo dois casos"
    assert pg["cliente_id"], "perdeu o cliente — a parcela sumiria da aba"


# ── 🙋 Escritório: lista do To Do = CADASTRO do cliente, não caso (08.99) ──
# Terceira lista a sair do modelo "tarefa = processo". Quem está no Escritório
# ainda não tem processo: é cliente em atendimento, atrás de documento.

def _sobe_escritorio(monkeypatch, m, existentes=(), clientes=()):
    patches = {}
    falso, enviados = _rest_falso(existentes, clientes, patches)
    monkeypatch.setattr(migrar, "_rest", falso)
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")
    monkeypatch.setattr(migrar, "anti_eco", lambda a, b: a)
    monkeypatch.setattr(migrar, "tarefas_docs_de", lambda a: [])
    migrar.subir_rest(m)
    return enviados, patches


def _lote_desfeito(monkeypatch, kids):
    """Primeiro lote do F602 desfeito: as tarefas voltam ao caminho antigo (cadastro)."""
    lote = {"em": "2026-11-15", "ids": list(kids), "desfeito": True, "apagados": "2026-11-15"}
    monkeypatch.setattr(migrar, "_cfg_ler",
                        lambda url, chave_c, nome: lote if nome == "precaso_lote" else None)


def _kid_esc(m):
    return next(k["id"] for k in m["casos"] if k["origem_lista"] == "🙋 Escritório")


def test_tarefa_nova_do_escritorio_vira_pre_caso_ativo(monkeypatch):
    # F602 (15.11.2026): o 🙋 Escritório é o pré-caso Ativo, na linha de casos
    m = migrar.mapear(crm_json([
        t("🙋 Escritório", "Fulana #00000000191", cpf="00000000191", id="esc",
          andamentos=[{"data": "2026-08-12", "inicial": "A", "autor": "Amanda",
                       "texto": "Cliente veio buscar orientação sobre a documentação."}]),
    ]))
    kid = _kid_esc(m)
    enviados, patches = _sobe_escritorio(monkeypatch, m)
    (caso,) = [k for k in enviados.get("casos", []) if k["id"] == kid]
    assert caso["pre_caso"] is True, "o Escritório não nasceu como pré-caso"
    assert enviados.get("andamentos"), "o histórico do pré-caso não chegou"
    assert not patches, "a tarefa virou anotação do cadastro em duplicidade"


def test_lote_desfeito_volta_o_escritorio_ao_cadastro(monkeypatch):
    m = migrar.mapear(crm_json([
        t("🙋 Escritório", "Fulana #00000000191", cpf="00000000191", id="esc",
          andamentos=[{"data": "2026-08-12", "inicial": "A", "autor": "Amanda",
                       "texto": "Cliente veio buscar orientação sobre a documentação."}],
          checklist=[{"id": "i1", "texto": "Certidão de casamento", "feito": False}]),
    ]))
    kid = _kid_esc(m)
    cid = m["clientes"][0]["id"]
    _lote_desfeito(monkeypatch, [kid])
    enviados, patches = _sobe_escritorio(monkeypatch, m)

    assert kid not in [k["id"] for k in enviados.get("casos", [])], \
        "o lote desfeito continuou criando caso"
    assert not enviados.get("andamentos"), "andamento ficou órfão, sem caso onde entrar"
    campos = patches[cid]["campos"]
    (nota,) = campos["atendimento"]
    assert "orientação sobre a documentação" in nota["texto"] and nota["quem"] == "A"
    (pedido,) = campos["docs_pedidos"]
    assert pedido["itens"] == [{"nome": "Certidão de casamento", "entregue": None}]


def test_caso_de_escritorio_que_ja_existe_no_banco_continua_sendo_atualizado(monkeypatch):
    m = migrar.mapear(crm_json([
        t("🙋 Escritório", "Fulana #00000000191", cpf="00000000191", id="esc",
          andamentos=[{"data": "2026-08-12", "inicial": "P", "autor": "Paulo",
                       "texto": "Cliente trouxe o CNIS."}]),
    ]))
    kid = next(k["id"] for k in m["casos"] if k["origem_lista"] == "🙋 Escritório")
    enviados, patches = _sobe_escritorio(
        monkeypatch, m, existentes=[{"id": kid, "todo_task_id": "esc",
                                     "processo": None, "nb": None}])
    assert kid in [k["id"] for k in enviados["casos"]], "caso antigo do Escritório sumiu"
    assert enviados["andamentos"], "o histórico do caso antigo deixou de chegar"
    assert not patches, "caso antigo virou anotação em duplicidade"


def test_anotacao_do_escritorio_nao_apaga_os_dados_civis_do_cadastro(monkeypatch):
    m = migrar.mapear(crm_json([
        t("🙋 Escritório", "Fulana #00000000191", cpf="00000000191", id="esc",
          andamentos=[{"data": "2026-08-12", "inicial": "P", "autor": "Paulo",
                       "texto": "Faltou a certidão."}]),
    ]))
    cid = m["clientes"][0]["id"]
    _lote_desfeito(monkeypatch, [_kid_esc(m)])
    _, patches = _sobe_escritorio(monkeypatch, m, clientes=[
        {"id": cid, "campos": {"civil": {"rg": "12.345.678-9"},
                               "pasta_drive": "https://drive/x"}}])
    campos = patches[cid]["campos"]
    assert campos["civil"]["rg"] == "12.345.678-9", "o PATCH apagou os dados civis"
    assert campos["pasta_drive"] == "https://drive/x", "o PATCH apagou a pasta do cliente"
    assert campos["atendimento"], "a anotação não entrou"


def test_reimportar_o_escritorio_nao_duplica_a_anotacao(monkeypatch):
    def mapa():
        return migrar.mapear(crm_json([
            t("🙋 Escritório", "Fulana #00000000191", cpf="00000000191", id="esc",
              andamentos=[{"data": "2026-08-12", "inicial": "P", "autor": "Paulo",
                           "texto": "Ficou de trazer o comprovante."}]),
        ]))
    m1 = mapa()
    cid = m1["clientes"][0]["id"]
    _lote_desfeito(monkeypatch, [_kid_esc(m1)])
    _, p1 = _sobe_escritorio(monkeypatch, m1)
    _, p2 = _sobe_escritorio(monkeypatch, mapa(), clientes=[{"id": cid, "campos": p1[cid]["campos"]}])
    assert len(p2[cid]["campos"]["atendimento"]) == 1, "a segunda rodada duplicou a anotação"


# ── [BUG 17.09.2026] uma cliente cadastrada no app derrubava a sincronização ──
# Ellen foi cadastrada no CRM (id aleatório) e também era tarefa do To Do. Toda
# rodada tentava inserir a MESMA pessoa com o id determinístico, o banco recusava
# pelo unique do CPF (clientes_cpf_key), o caso dela caía na chave estrangeira
# (casos_cliente_id_fkey) e a rodada inteira terminava em erro — três dias sem
# sincronizar por causa de uma pessoa.

def test_cliente_cadastrado_no_app_nao_e_reinserido_pelo_cpf():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Fulana #00000000191", cpf="00000000191", id="tarefa-1"),
    ]))
    assert len(m["clientes"]) == 1
    n = migrar.remapear_clientes(m, {"00000000191": "af8b2c2e-0000-0000-0000-000000000001"})
    assert n == 1
    assert m["clientes"][0]["id"] == "af8b2c2e-0000-0000-0000-000000000001"
    assert m["casos"][0]["cliente_id"] == "af8b2c2e-0000-0000-0000-000000000001", \
        "o caso ficou apontando para um cliente que não existe (FK)"


def test_duas_linhas_do_mesmo_cpf_viram_uma_so():
    """Mandar dois ids com o mesmo CPF no mesmo insert quebra igual."""
    m = {"clientes": [
            {"id": "id-por-nome", "cpf": "00000000191", "nome": "Fulana", "dn": None,
             "telefone": "(16) 99999-0000"},
            {"id": "id-por-cpf", "cpf": "00000000191", "nome": "Fulana de Tal e Tal",
             "dn": "01011960", "telefone": None}],
         "casos": [{"id": "k1", "cliente_id": "id-por-nome"}],
         "credenciais": [{"id": "c1", "cliente_id": "id-por-nome"}],
         "lembretes": [{"id": "l1", "cliente_id": "id-por-nome"}],
         "vinculos": []}
    migrar.remapear_clientes(m, {"00000000191": "id-do-banco"})
    assert len(m["clientes"]) == 1
    c = m["clientes"][0]
    assert c["id"] == "id-do-banco"
    assert c["nome"] == "Fulana de Tal e Tal", "ficou o nome mais curto"
    assert c["dn"] == "01011960" and c["telefone"] == "(16) 99999-0000"
    assert m["casos"][0]["cliente_id"] == "id-do-banco"
    assert m["credenciais"][0]["cliente_id"] == "id-do-banco"
    assert m["lembretes"][0]["cliente_id"] == "id-do-banco"


def test_cliente_sem_cpf_continua_como_estava():
    m = migrar.mapear(crm_json([t("🌻 INSS", "Sem Documento", id="tarefa-2")]))
    antes = m["clientes"][0]["id"]
    assert migrar.remapear_clientes(m, {}) == 0
    assert m["clientes"][0]["id"] == antes


# ── [BUG 20.09.2026] mover a tarefa de lista no To Do troca o id dela ────────
# A Microsoft apaga e recria a tarefa. Sem tratar isso, o mesmo cliente andando
# de 🌻 INSS para 🖥 Conselho e depois para 👪 Judicial virava TRÊS casos
# abertos, cada um com o prazo do dia da mudança — e o 🗓️ Planejado enchia de
# datas velhas de processos que já andaram.

def _banco(*linhas):
    return [dict(zip(("id", "todo_task_id", "cliente_id", "titulo", "fase"), l))
            for l in linhas]


def test_caso_que_mudou_de_lista_assume_o_caso_antigo():
    m = migrar.mapear(crm_json([
        t("🖥 Conselho de Recursos", "Fulana #00000000191", cpf="00000000191",
          id="tarefa-nova",
          andamentos=[{"data": "2026-09-19", "inicial": "P", "autor": "Paulo",
                       "texto": "Recurso protocolado."}]),
    ]))
    cli = m["clientes"][0]["id"]
    ado, encerrar = migrar.casos_movidos(
        m, _banco(("caso-velho", "tarefa-antiga", cli, "Fulana #00000000191", "inss")),
        minimo_seguro=1)
    assert ado == 1 and encerrar == []
    assert m["casos"][0]["id"] == "caso-velho", "abriu um caso novo em vez de reaproveitar"
    assert m["andamentos"][0]["caso_id"] == "caso-velho", "o andamento ficou órfão"


def test_caso_sem_tarefa_viva_e_sem_sucessor_e_encerrado():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Outro Cliente #00000000272", cpf="00000000272", id="tarefa-viva"),
    ]))
    ado, encerrar = migrar.casos_movidos(
        m, _banco(("fantasma", "tarefa-que-sumiu", "cli-x", "Sumido #1", "inss")),
        minimo_seguro=1)
    assert ado == 0
    assert [c[0] for c in encerrar] == ["fantasma"]


def test_crawl_incompleto_nao_encerra_a_carteira():
    """Trava dura: leitura parcial do To Do não pode apagar o escritório."""
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Outro Cliente #00000000272", cpf="00000000272", id="tarefa-viva"),
    ]))
    ado, encerrar = migrar.casos_movidos(
        m, _banco(("fantasma", "tarefa-que-sumiu", "cli-x", "Sumido #1", "inss")),
        minimo_seguro=50)
    assert encerrar == [], "encerrou casos com o espelho pela metade"


def test_caso_ja_encerrado_nao_entra_na_conta():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Outro Cliente #00000000272", cpf="00000000272", id="tarefa-viva"),
    ]))
    ado, encerrar = migrar.casos_movidos(
        m, _banco(("velho", "tarefa-que-sumiu", "cli-x", "Sumido #1", "encerrado")),
        minimo_seguro=1)
    assert (ado, encerrar) == (0, [])


# ── o #CPF sai do título do caso (decisão do Paulo, 20.09.2026) ─────────────
# No To Do o CPF depois do nome amarra a tarefa ao cliente. No CRM a amarração
# já existe, o CPF tem campo próprio, e repetir onze dígitos no título só
# espalha o documento do cliente por telas onde ele não precisa estar.

def test_titulo_do_caso_sai_sem_o_cpf():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Fulana de Tal #00000000191 #B41", cpf="00000000191", id="k1"),
    ]))
    assert m["casos"][0]["titulo"] == "Fulana de Tal #B41", "o #CPF continua no título"


def test_cpf_pontuado_tambem_sai():
    assert migrar.sem_cpf("Fulano #000.000.001-91") == "Fulano"
    assert migrar.sem_cpf("Fulano #000.000.001-91 #B31") == "Fulano #B31"


def test_o_que_nao_e_cpf_fica():
    """#B42, #NB e número de protocolo no título continuam onde estão."""
    assert migrar.sem_cpf("Fulano #B42") == "Fulano #B42"
    assert migrar.sem_cpf("Fulano #1234567890") == "Fulano #1234567890"


def test_mudanca_de_lista_ainda_e_reconhecida_com_o_titulo_antigo():
    """Na rodada em que os títulos perdem o #CPF, o banco ainda tem o título
    velho. Sem normalizar os dois lados, toda mudança de lista viraria caso
    novo justamente nessa rodada."""
    m = migrar.mapear(crm_json([
        t("🖥 Conselho de Recursos", "Fulana #00000000191", cpf="00000000191", id="nova"),
    ]))
    cli = m["clientes"][0]["id"]
    ado, encerrar = migrar.casos_movidos(
        m, _banco(("caso-velho", "antiga", cli, "Fulana #00000000191", "inss")),
        minimo_seguro=1)
    assert (ado, encerrar) == (1, [])
    assert m["casos"][0]["id"] == "caso-velho"


# ── E2 · a rodada pergunta ao banco só as exceções (29.09.2026) ─────────────
# O plano gratuito do Supabase tem 5 GB de tráfego por mês, e a rodada baixava
# a carteira inteira de casos e o CPF de todos os clientes (1,2 MB) para
# remapear ids, reconhecer mudança de lista e preservar processo/NB. A função
# crm_sync_existentes devolve só as exceções. As provas abaixo rodam a MESMA
# carteira pelos dois caminhos e exigem o mesmo resultado, byte a byte.

def _banco_e2(casos, clientes, campos=None, lembretes=(), rpc=True, log=None):
    """Banco falso com a função do E2 (rpc=True) ou sem ela (caminho antigo).
    A função falsa segue a mesma regra do SQL de schema_sync_leve.sql."""
    enviados, patches = {}, {}

    def falso(url, chave, metodo, caminho, corpo=None, prefer=None):
        tabela = caminho.split("?")[0].rsplit("/", 1)[-1]
        if log is not None:
            log.append((metodo, caminho, corpo if "/rpc/" in caminho else None))
        if "/rpc/" in caminho:
            if not rpc:
                raise migrar.BancoRecusou("o banco recusou POST em 'crm_sync_existentes' (404): PGRST202")
            vivos, semnum = set(corpo["vivos"]), set(corpo["sem_numero"])
            pedidas = vivos | set(corpo["consultar"])
            ks = [c for c in casos if c.get("todo_task_id")]
            return {
                "clientes": [[c["cpf"].strip(), c["id"]] for c in clientes
                             if (c.get("cpf") or "").strip()
                             and c["id"] != migrar.uid("cliente", "cpf", c["cpf"].strip())],
                "trocas": [[c["todo_task_id"], c["id"]] for c in ks if c["todo_task_id"] in pedidas
                           and c["id"] != migrar.uid("caso", c["todo_task_id"])],
                "novas": sorted(p for p in pedidas if not any(c["todo_task_id"] == p for c in ks)),
                "orfaos": [dict(c) for c in ks
                           if c.get("fase") != "encerrado" and c["todo_task_id"] not in vivos],
                "numeros": [[c["todo_task_id"], c.get("processo"), c.get("nb")] for c in ks
                            if c["todo_task_id"] in semnum and (c.get("processo") or c.get("nb"))],
            }
        if metodo == "GET":
            if tabela == "casos" and "todo_task_id=not.is.null" in caminho and "aposentadoria" not in caminho:
                return [dict(c) for c in casos if c.get("todo_task_id")]
            if tabela == "clientes" and "cpf=not.is.null" in caminho:
                return [dict(c) for c in clientes if c.get("cpf")]
            if tabela == "clientes" and "campos" in caminho:
                ids = caminho.split("id=in.(")[1].split(")")[0].split(",") if "id=in.(" in caminho else None
                return [{"id": i, "campos": v} for i, v in (campos or {}).items() if ids is None or i in ids]
            if tabela == "lembretes":
                return [dict(l) for l in lembretes]
            return []
        if metodo == "PATCH" and tabela == "clientes":
            patches[caminho.split("id=eq.")[-1]] = corpo
            return None
        if isinstance(corpo, list):
            enviados.setdefault(tabela, []).extend(corpo)
        return None
    return falso, enviados, patches


def _carteira_e2():
    tarefas = [
        # cliente cadastrado no app (id fora do padrão) com caso criado no app
        t("👪 Judicial", "Fulana #00000000191", cpf="00000000191", id="jud"),
        # mudou de lista no To Do: tarefa nova, caso antigo órfão no banco
        t("🖥 Conselho de Recursos", "Beltrano #00000000272", cpf="00000000272", id="nova-cons",
          andamentos=[{"data": "2026-09-20", "inicial": "P", "autor": "Paulo",
                       "texto": "Recurso protocolado."}]),
        # Pagamentos e Escritório novos: não viram caso
        t("💵 Pagamentos", "Fulana #00000000191", cpf="00000000191", id="pg",
          checklist=[{"id": "i1", "texto": "1ª parcela 500", "feito": False}]),
        t("🙋 Escritório", "Ciclana #00000000353", cpf="00000000353", id="esc",
          andamentos=[{"data": "2026-09-21", "inicial": "A", "autor": "Amanda",
                       "texto": "Pedimos a certidão."}]),
        # 🙏 cujo caso antigo já virou lembrete à mão
        t("🙏 Aposentadorias Futuras", "Dirceu #00000000434", cpf="00000000434", id="apf"),
    ]
    m = migrar.mapear(crm_json(tarefas))
    cli_b = migrar.uid("cliente", "cpf", "00000000272")
    casos = [
        {"id": "caso-app", "todo_task_id": "jud", "cliente_id": "cli-app", "titulo": "Fulana",
         "fase": "judicial", "processo": "0001234-56.2026.8.26.0368", "nb": None},
        {"id": "caso-velho", "todo_task_id": "antiga", "cliente_id": cli_b, "titulo": "Beltrano",
         "fase": "inss", "processo": None, "nb": "1234567890"},
        {"id": migrar.uid("caso", "apf"), "todo_task_id": "apf", "cliente_id": "cli-d",
         "titulo": "Dirceu", "fase": "aposentadoria_futura", "processo": None, "nb": None},
        {"id": "encerrado-x", "todo_task_id": "sumiu-faz-tempo", "cliente_id": "cli-z",
         "titulo": "Zé", "fase": "encerrado", "processo": None, "nb": None},
    ]
    clientes = [{"id": "cli-app", "cpf": "00000000191"},
                {"id": cli_b, "cpf": "00000000272"}]
    cli_c = migrar.uid("cliente", "cpf", "00000000353")
    campos = {cli_c: {"civil": {"rg": "12.345.678-9"}},
              "cli-de-fora": {"civil": {"rg": "não deveria ser lido"}}}
    lembretes = [{"id": "lemb-mao", "titulo": "Aposentadoria", "proximo_em": None,
                  "intervalo_meses": None, "ativo": True, "responsavel_id": None,
                  "origem_caso": migrar.uid("caso", "apf")}]
    return m, casos, clientes, campos, lembretes


def _roda_e2(monkeypatch, rpc):
    import copy, json
    m, casos, clientes, campos, lembretes = _carteira_e2()
    log = []
    falso, enviados, patches = _banco_e2(casos, clientes, campos, lembretes, rpc=rpc, log=log)
    monkeypatch.setattr(migrar, "_rest", falso)
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")
    monkeypatch.setattr(migrar, "anti_eco", lambda a, b: a)
    monkeypatch.setattr(migrar, "tarefas_docs_de", lambda a: [])
    migrar.subir_rest(copy.deepcopy(m))
    ordena = lambda xs: sorted(json.dumps(x, sort_keys=True, ensure_ascii=False) for x in xs)
    return {k: ordena(v) for k, v in enviados.items() if k != "config_app"}, patches, log


def test_e2_o_caminho_leve_grava_exatamente_o_mesmo_que_o_antigo(monkeypatch):
    antigo, p_antigo, _ = _roda_e2(monkeypatch, rpc=False)
    leve, p_leve, _ = _roda_e2(monkeypatch, rpc=True)
    assert leve == antigo, "o caminho leve gravou diferente do antigo"
    assert p_leve == p_antigo, "o cadastro do Escritório saiu diferente"


def test_e2_preserva_o_que_o_caminho_antigo_preservava(monkeypatch):
    import json
    leve, patches, _ = _roda_e2(monkeypatch, rpc=True)
    casos = {c["todo_task_id"]: c for c in map(json.loads, leve["casos"])}
    # caso criado no app: mantém o id e ganha de volta o processo do banco
    assert casos["jud"]["id"] == "caso-app"
    assert casos["jud"]["processo"] == "0001234-56.2026.8.26.0368", "o processo do banco foi apagado"
    assert casos["jud"]["cliente_id"] == "cli-app", "o cliente do app foi duplicado"
    # mudança de lista: o caso novo assume o antigo e leva o NB dele
    assert casos["nova-cons"]["id"] == "caso-velho"
    assert casos["nova-cons"]["nb"] == "1234567890", "o NB do caso antigo se perdeu na mudança de lista"
    # Pagamentos continua sem virar caso; o Escritório novo é pré-caso (F602)
    assert "pg" not in casos and casos["esc"]["pre_caso"] is True
    # 🙏 convertido à mão não ganha um segundo lembrete
    assert not leve.get("lembretes"), "nasceu lembrete em duplicidade"
    # nenhum PATCH do cadastro apagou os dados civis
    for campos in patches.values():
        assert campos["campos"]["civil"]["rg"] == "12.345.678-9"


def test_e2_nao_baixa_a_carteira_inteira(monkeypatch):
    _, _, log = _roda_e2(monkeypatch, rpc=True)
    gets = [c for met, c, _ in log if met == "GET"]
    assert not any("/casos?todo_task_id=not.is.null&select=id,todo_task_id" in c for c in gets), \
        "ainda baixou todos os casos"
    assert not any("/clientes?cpf=not.is.null" in c for c in gets), "ainda baixou o CPF de todos"
    (campos_get,) = [c for c in gets if "/clientes?select=id,campos" in c]
    assert "id=in.(" in campos_get, "o cadastro de todos os clientes voltou a ser lido"
    (pedido,) = [corpo for met, c, corpo in log if "/rpc/" in c]
    assert set(pedido["vivos"]) == {"jud", "nova-cons", "pg", "esc"}
    assert pedido["consultar"] == ["apf"]
    assert set(pedido["sem_numero"]) == {"jud", "nova-cons", "pg", "esc"}


def test_sync_nao_apaga_telefone_nem_nascimento_do_crm():
    # tarefa do To Do sem telefone mandava null e apagava o do CRM (04/10/2026)
    mapa = {"clientes": [
        {"id": "a", "nome": "A", "telefone": None, "dn": None},
        {"id": "b", "nome": "B", "telefone": "16999990000", "dn": "01011960"},
        {"id": "c", "nome": "C", "telefone": "16988887777", "dn": None},
    ]}
    banco = [{"id": "a", "telefone": "16997112233", "dn": "08061968"},
             {"id": "b", "telefone": "(16) 3242-2908", "dn": None},
             {"id": "c", "telefone": None, "dn": None}]
    migrar.manter_dados_do_banco(mapa, banco)
    a, b, c = mapa["clientes"]
    assert (a["telefone"], a["dn"]) == ("16997112233", "08061968")   # CRM vence o vazio
    assert (b["telefone"], b["dn"]) == ("(16) 3242-2908", "01011960") # CRM vence; To Do preenche o vazio
    assert c["telefone"] == "16988887777"                             # CRM vazio: To Do preenche


# ── F220 · caso movido no CRM ─────────────────────────────────────────────

def test_caso_movido_no_crm_nao_volta_para_a_lista_antiga():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Fulana #00000000191", cpf="00000000191", id="a"),
        t("🌻 INSS", "Beltrano #00000000272", cpf="00000000272", id="b"),
        t("🌻 INSS", "Ciclana #00000000353", cpf="00000000353", id="c", concluida=True,
          concluida_em="2026-10-01"),
    ]))
    ka, kb, kc = (next(k for k in m["casos"] if k["todo_task_id"] == x) for x in "abc")
    # a: movido no CRM, To Do ainda na lista antiga; b: o To Do já alcançou;
    # c: concluído no To Do depois de movido
    kb["origem_lista"] = "🖥 Conselho de Recursos"
    movidos = [{"id": ka["id"], "mover_para": "👪 Judicial", "fase": "judicial"},
               {"id": kb["id"], "mover_para": "🖥 Conselho de Recursos", "fase": "conselho"},
               {"id": kc["id"], "mover_para": "👪 Judicial", "fase": "judicial"}]
    limpar = migrar.respeitar_movidos(m, movidos)
    assert ka["fase"] == "judicial", "o caso voltou para a fase da lista antiga"
    assert set(limpar) == {kb["id"], kc["id"]}
    assert kc["fase"] == "encerrado", "a conclusão no To Do deixou de valer"


def test_marcas_do_crm_valem_sobre_o_todo():
    m = migrar.mapear(crm_json([
        t("👪 Judicial", "Fulana #00000000191", cpf="00000000191", id="a",
          nb="1234567890", processo="0001234-56.2026.4.03.6314"),
        t("🌻 INSS", "Fulana #00000000191", cpf="00000000191", id="b",
          andamentos=[{"data": "2026-09-20", "inicial": "P", "autor": "Paulo",
                       "texto": "Protocolo 777777777 requerimento."}]),
        t("🖥 Conselho de Recursos", "Fulana #00000000191", cpf="00000000191", id="c"),
    ]))
    ka, kb, kc = (next(k for k in m["casos"] if k["todo_task_id"] == x) for x in "abc")
    marcados = [
        {"id": ka["id"], "arquivados": {"mov:nb:1234567890": {"para": kb["id"]},
                                        "mov:proc:00012345620264036314": {"para": kc["id"]}}},
        {"id": kb["id"], "arquivados": {"mov:prot:777777777": {"para": kc["id"]},
                                        "add:prot:888888888": {"de": "app"}}},
        {"id": kc["id"], "arquivados": {"fundido": {"para": ka["id"], "em": "2026-10-13T10:00:00"}}},
    ]
    assert migrar.aplicar_marcas_do_crm(m, marcados) == 3
    assert ka["nb"] is None and ka["processo"] is None, "o número levado voltou ao caso de origem"
    assert kb["protocolos"] == ["888888888"], "o protocolo do CRM foi apagado ou o movido voltou"
    assert kc["fase"] == "encerrado" and kc["encerrado_em"] == "2026-10-13T10:00:00"



def test_retirar_do_crm_sem_destino_vale_sobre_o_todo():
    # F1231 · o botão Retirar grava mov:<tipo>:<dígitos> com para nulo: a tarefa do To Do que
    # ainda cita o processo ou o protocolo não o devolve ao caso
    m = migrar.mapear(crm_json([
        t("👪 Judicial", "Fulana #00000000191", cpf="00000000191", id="a", processo="0001234-56.2026.4.03.6314",
          andamentos=[{"data": "2026-09-20", "inicial": "P", "autor": "Paulo", "texto": "Protocolo 777777777 requerimento."}]),
    ]))
    ka = next(k for k in m["casos"] if k["todo_task_id"] == "a")
    marcados = [{"id": ka["id"], "arquivados": {"mov:proc:00012345620264036314": {"para": None},
                                                "mov:prot:777777777": {"para": None}}}]
    migrar.aplicar_marcas_do_crm(m, marcados)
    assert ka["processo"] is None, "o processo retirado voltou ao caso"
    assert "777777777" not in [d for d in (ka.get("protocolos") or [])], "o protocolo retirado voltou ao caso"

def test_fundido_leva_ao_destino_o_que_o_todo_traz_de_novo():
    # F221 · a tarefa do caso fundido continua aberta no To Do: a anotação, a
    # perícia e a tarefa novas vão ao caso de destino, seguindo a cadeia de fusões
    m = migrar.mapear(crm_json([
        t("👪 Judicial", "Fulana #00000000191", cpf="00000000191", id="a"),
        t("🌻 INSS", "Fulana #00000000191", cpf="00000000191", id="b",
          andamentos=[{"data": "2026-10-20", "inicial": "A", "autor": "Amanda",
                       "texto": "Cliente trouxe o laudo do ortopedista."}]),
        t("🖥 Conselho de Recursos", "Fulana #00000000191", cpf="00000000191", id="c"),
    ]))
    ka, kb, kc = (next(k for k in m["casos"] if k["todo_task_id"] == x) for x in "abc")
    m["eventos"].append({"id": "e1", "caso_id": kb["id"], "tipo": "Perícia médica",
                         "data_hora": "2026-11-20T09:00:00-03:00"})
    m.setdefault("tarefas", []).append({"id": "t1", "caso_id": kc["id"], "titulo": "Cobrar o laudo"})
    marcados = [{"id": kb["id"], "arquivados": {"fundido": {"para": kc["id"]}}},
                {"id": kc["id"], "arquivados": {"fundido": {"para": ka["id"]}}},
                {"id": "x", "arquivados": {"mov:nb:1234567890": {"para": "y"}}}]
    assert migrar.redirecionar_fundidos(m, marcados) >= 3
    nova = [a for a in m["andamentos"] if a["texto"].startswith("Cliente trouxe")]
    assert nova and all(a["caso_id"] == ka["id"] for a in nova), "a anotação nova ficou na casca encerrada"
    assert next(e for e in m["eventos"] if e["id"] == "e1")["caso_id"] == ka["id"], \
        "a perícia anotada no To Do entraria de novo na casca"
    assert next(x for x in m["tarefas"] if x["id"] == "t1")["caso_id"] == ka["id"]
    # fusão em círculo não trava a rodada
    assert migrar.redirecionar_fundidos({"andamentos": [{"caso_id": "p"}]}, [
        {"id": "p", "arquivados": {"fundido": {"para": "q"}}},
        {"id": "q", "arquivados": {"fundido": {"para": "p"}}}]) == 1


def test_ponte_dos_cards_so_conclui_o_que_o_crm_decidiu():
    import ponte_cards
    ls = [
        {"id": "1", "tipo": "aposentadoria_futura", "detalhes": {"todo_task_id": "t1"}, "crm": {"etapa": "caso"}},
        {"id": "2", "tipo": "aposentadoria_futura", "detalhes": {"todo_task_id": "t2"}, "crm": {"etapa": "arquivado", "motivo": "Faleceu"}},
        {"id": "3", "tipo": "aposentadoria_futura", "detalhes": {"todo_task_id": "t3"}, "crm": {"etapa": "analisado"}},
        {"id": "4", "tipo": "aposentadoria_futura", "detalhes": {"todo_task_id": "t4"}, "crm": {"etapa": "caso", "todo_concluido": "2026-10-01"}},
        {"id": "5", "tipo": "aposentadoria_futura", "detalhes": {}, "crm": {"etapa": "arquivado"}},
        {"id": "6", "tipo": "outro", "detalhes": {"todo_task_id": "t6"}, "crm": {"etapa": "caso"}},
    ]
    assert [l["id"] for l in ponte_cards.cards_para_concluir(ls)] == ["1", "2"]
    assert ponte_cards.linha_do_card(ls[1], "2026-10-13") == "13.10.2026 (CRM): Card arquivado no CRM: Faleceu."
    assert ponte_cards.linha_do_card(ls[0], "2026-10-13") == "13.10.2026 (CRM): Card concluído no CRM: virou caso."


def test_evento_remarcado_no_crm_nao_conta_como_recusa(monkeypatch):
    # [BUG 30.10.2026] o evento remarcado ou levado a outro caso no CRM guarda o id do
    # original: o upsert por (caso_id, tipo, data_hora) batia na chave primária e 8
    # agendamentos viravam "recusados" a cada rodada. É o "já existe" do ignore-duplicates.
    ev = [{"id": f"e{n}", "caso_id": "k1", "tipo": "pericia", "data_hora": f"2026-11-0{n % 9 + 1}T09:00:00-03:00"}
          for n in range(migrar.LIMITE_RECUSADAS + 5)]
    mapa = {"andamentos": [], "casos": [], "eventos": ev}
    _, enviados, _ = _sobe(monkeypatch, "nenhuma", "", mapa)
    base = migrar._rest

    def pk_repetida(url, chave, metodo, caminho, corpo=None, prefer=None):
        if metodo == "POST" and "/eventos" in caminho:
            raise migrar.BancoRecusou("o banco recusou POST em 'eventos' (409): "
                                      "duplicate key value violates unique constraint \"eventos_pkey\"")
        return base(url, chave, metodo, caminho, corpo, prefer)
    monkeypatch.setattr(migrar, "_rest", pk_repetida)
    migrar.subir_rest(mapa)                      # NÃO levanta BancoRecusou
    assert any(l.get("chave") == "todo_sync_em" for l in enviados)


# F602 · pré-caso espelhado no To Do (Ativo, Futuro, Arquivo)
def _orf(cid, cli, **kw):
    return {"id": cid, "cliente_id": cli, "pre_caso": True, "precaso": {}, **kw}


def test_precaso_ativo_vira_futuro_com_card_novo():
    mapa = {"lembretes": [{"id": "L1", "cliente_id": "c1", "ativo": True}], "casos": []}
    pc, lp, resto = migrar.estados_precaso(
        mapa, [("k1", "x")], {"k1": _orf("k1", "c1")}, [], [], agora="T")
    assert resto == [] and lp == []
    assert pc == [("k1", {"fase": "encerrado", "encerrado_em": "T",
                          "precaso": {"so_lembrete": True, "lembrete_id": "L1"}})]


def test_precaso_ativo_sem_card_vira_arquivo_e_caso_comum_passa():
    mapa = {"lembretes": [], "casos": []}
    orf = {"k1": _orf("k1", "c1"), "k2": {"id": "k2", "cliente_id": "c2"},
           "k3": _orf("k3", "c3", mover_para="🙏 Aposentadorias Futuras")}
    pc, _, resto = migrar.estados_precaso(
        mapa, [("k1", "a"), ("k2", "b"), ("k3", "c")], orf, [], [], agora="T")
    assert pc[0][1]["precaso"]["arquivo"] == {"em": "T", "origem": "todo"}
    assert resto == [("k2", "b"), ("k3", "c")]      # caso comum e o da ponte ficam


def test_precaso_futura_do_crm_liga_o_card_da_tarefa_movida_a_mao():
    # F1180 · até 31/12/2026 (F602b) a ponte não roda: o Futura do CRM grava o pré-caso já encerrado (Futuro, sem card)
    # com a marca das Aposentadorias Futuras; quando o colaborador move a tarefa, ela some do To Do e o card novo e
    # único do cliente se liga ao pré-caso, com a marca limpa
    APOS = "🙏 Aposentadorias Futuras"
    p0 = {"so_lembrete": True, "data_direito": "2028-03-01", "analise_id": "a1"}
    linha = {"id": "k1", "cliente_id": "c1", "fase": "encerrado", "pre_caso": True, "todo_task_id": "t1",
             "mover_para": APOS, "precaso": p0}
    # a linha encerrada não é órfã para o casos_movidos: nada a encerrar, e o estado vem só do passo (e)
    mapa = {"lembretes": [{"id": "L1", "cliente_id": "c1", "ativo": True}], "casos": []}
    _, encerrar = migrar.casos_movidos(mapa, [linha], minimo_seguro=0)
    assert encerrar == []
    pc, lp, resto = migrar.estados_precaso(mapa, encerrar, {}, [linha], [], agora="T")
    assert resto == [] and lp == []
    assert pc == [("k1", {"precaso": {**p0, "lembrete_id": "L1"}, "mover_para": None})]
    # a tarefa ainda na 🙋 Escritório (o colaborador não moveu): o card antigo do cliente não se liga
    mapa_t = {"lembretes": mapa["lembretes"], "casos": [{"id": "k1", "todo_task_id": "t1", "cliente_id": "c1"}]}
    assert migrar.estados_precaso(mapa_t, [], {}, [linha], [], agora="T")[0] == []
    # leitura parcial do To Do: a tarefa pode só não ter sido lida
    assert migrar.estados_precaso(mapa, [], {}, [linha], [], completo=False, agora="T")[0] == []
    # dois cards novos do cliente: não há como saber qual; fica sem mexer
    mapa2 = {"lembretes": mapa["lembretes"] + [{"id": "L2", "cliente_id": "c1", "ativo": True}], "casos": []}
    assert migrar.estados_precaso(mapa2, [], {}, [linha], [], agora="T")[0] == []
    # o card já ligado a outro pré-caso não conta
    outro = {"id": "k9", "cliente_id": "c1", "precaso": {"so_lembrete": True, "lembrete_id": "L1"}}
    assert migrar.estados_precaso(mapa, [], {}, [linha, outro], [], agora="T")[0] == []
    # o Arquivo pedido no CRM (concluir) continua com a ponte, mesmo com card
    arq = {**linha, "mover_para": "concluir", "precaso": {"arquivo": {"em": "T"}}}
    assert migrar.estados_precaso(mapa, [], {}, [arq], [], agora="T")[0] == []
    # a tarefa concluída na 🙋 Escritório em vez de movida: com um card novo, liga (o To Do disse que ela acabou,
    # mesmo com leitura parcial); sem card, o pré-caso vira Arquivo e a marca sai, para não ficar Futuro sem card
    conc = [{"id": "k1", "todo_task_id": "t1", "cliente_id": "c1", "fase": "encerrado"}]
    mapa_c = {"lembretes": mapa["lembretes"], "casos": conc}
    assert migrar.estados_precaso(mapa_c, [], {}, [linha], [], completo=False, agora="T")[0] == \
        [("k1", {"precaso": {**p0, "lembrete_id": "L1"}, "mover_para": None})]
    # o pré-caso aberto no CRM não tem tarefa no To Do (todo_task_id nulo): o card novo e único se liga do mesmo jeito
    sem_tf = {**linha, "todo_task_id": None}
    assert migrar.estados_precaso(mapa_t, [], {}, [sem_tf], [], agora="T")[0] == \
        [("k1", {"precaso": {**p0, "lembrete_id": "L1"}, "mover_para": None})]
    sem_card = {"lembretes": [], "casos": conc}
    assert migrar.estados_precaso(sem_card, [], {}, [linha], [], agora="T")[0] == [("k1", {
        "precaso": {"data_direito": "2028-03-01", "analise_id": "a1", "arquivo": {"em": "T", "origem": "todo"}},
        "mover_para": None})]


def test_precaso_futuro_volta_na_mesma_linha():
    mapa = {"lembretes": [], "casos": [
        {"id": "novo", "todo_task_id": "t9", "cliente_id": "c1", "fase": "inss"}],
        "andamentos": [{"id": "a1", "caso_id": "novo"}], "eventos": [], "tarefas": [], "pagamentos": []}
    fut = [{"id": "pc1", "cliente_id": "c1",
            "precaso": {"so_lembrete": True, "lembrete_id": "L1", "especie": "B41"}}]
    pc, lp, _ = migrar.estados_precaso(mapa, [], {}, fut, [], agora="T")
    assert mapa["casos"][0]["id"] == "pc1"            # a tarefa nova ocupa a linha do pré-caso
    assert pc == [("pc1", {"precaso": {"especie": "B41", "voltou_em": "T"}})]
    assert lp == [("L1", {"ativo": False})]


def test_precaso_futuro_nao_adota_com_leitura_parcial():
    mapa = {"lembretes": [], "casos": [{"id": "novo", "todo_task_id": "t9", "cliente_id": "c1"}]}
    fut = [{"id": "pc1", "cliente_id": "c1", "precaso": {"so_lembrete": True, "lembrete_id": "L1"}}]
    pc, _, _ = migrar.estados_precaso(mapa, [], {}, fut, [{"id": "L1", "tid": "x"}], completo=False)
    assert pc == [] and mapa["casos"][0]["id"] == "novo"


def test_precaso_card_concluido_arquiva_e_reaberto_volta():
    fut = [{"id": "pc1", "cliente_id": "c1", "precaso": {"so_lembrete": True, "lembrete_id": "L1"}},
           {"id": "pc2", "cliente_id": "c2", "precaso": {"arquivo": {"em": "x"}, "lembrete_id": "L2"}}]
    mapa = {"lembretes": [{"id": "L1", "cliente_id": "c1", "ativo": False},
                          {"id": "L2", "cliente_id": "c2", "ativo": True}], "casos": []}
    pc, _, _ = migrar.estados_precaso(mapa, [], {}, fut,
                                      [{"id": "L1", "tid": "a"}, {"id": "L2", "tid": "b"}], agora="T")
    assert dict(pc) == {"pc1": {"precaso": {"lembrete_id": "L1", "arquivo": {"em": "T", "origem": "todo"}}},
                        "pc2": {"precaso": {"lembrete_id": "L2", "so_lembrete": True}}}


def test_tirar_casos_leva_o_que_pende():
    mapa = {"casos": [{"id": "a"}, {"id": "b"}], "andamentos": [{"caso_id": "a"}, {"caso_id": "b"}],
            "eventos": [], "pagamentos": [{"caso_id": "a"}], "tarefas": [{"caso_id": "a"}]}
    migrar.tirar_casos(mapa, {"a"})
    assert [k["id"] for k in mapa["casos"]] == ["b"]
    assert mapa["andamentos"] == [{"caso_id": "b"}] and mapa["pagamentos"] == [] and mapa["tarefas"] == []


# F624b · o 00:00 não entra quando o banco já tem o mesmo caso, tipo e dia
# (Brasília), com hora ou cancelado; noutro dia, entra.
def _mapa_sem_hora():
    return {"eventos": [{"id": "novo", "caso_id": "k1", "tipo": "Perícia",
                         "data_hora": "2026-11-16T00:00:00-03:00", "status": "agendada"}]}


def test_sem_hora_com_evento_do_banco_com_hora_nao_grava():
    m = _mapa_sem_hora()
    banco = [{"id": "velho", "caso_id": "k1", "tipo": "Perícia", "data_hora": "2026-11-16T16:20:00+00:00"}]
    assert migrar.sem_hora_ja_no_banco(m, banco) == 1 and m["eventos"] == []


def test_sem_hora_com_evento_do_banco_cancelado_nao_grava():
    m = _mapa_sem_hora()
    banco = [{"id": "velho", "caso_id": "k1", "tipo": "Perícia", "status": "cancelada",
              "data_hora": "2026-11-16T12:00:00+00:00"}]
    assert migrar.sem_hora_ja_no_banco(m, banco) == 1 and m["eventos"] == []


def test_sem_hora_dia_diferente_grava():
    m = _mapa_sem_hora()
    # 17/11 01:00 UTC é 16/11 22:00 em Brasília: mesmo dia; 17/11 12:00 UTC não
    banco = [{"id": "velho", "caso_id": "k1", "tipo": "Perícia", "data_hora": "2026-11-17T12:00:00+00:00"}]
    assert migrar.sem_hora_ja_no_banco(m, banco) == 0 and len(m["eventos"]) == 1
    banco = [{"id": "velho", "caso_id": "k1", "tipo": "Perícia", "data_hora": "2026-11-17T01:00:00+00:00"}]
    assert migrar.sem_hora_ja_no_banco(m, banco) == 1


# F830 · o caso gerado no CRM a partir do pré-caso: a sincronização não duplica nem reverte
_GERADO = {"id": "pc-linha", "desfecho": {"tipo": "caso", "em": "2026-11-27"}}


def test_caso_gerado_no_crm_nao_volta_a_precaso_com_a_tarefa_no_escritorio():
    m = migrar.mapear(crm_json([
        t("🙋 Escritório", "Cliente Teste #00000000191", cpf="00000000191", id="a"),
        t("🙋 Escritório", "Outro Teste #00000000272", cpf="00000000272", id="b", concluida=True,
          concluida_em="2026-11-28"),
    ]))
    ka, kb = (next(k for k in m["casos"] if k["todo_task_id"] == x) for x in "ab")
    movidos = [{"id": k["id"], "mover_para": "🌻 INSS", "fase": "inss", "precaso": _GERADO} for k in (ka, kb)]
    limpar = migrar.respeitar_movidos(m, movidos)
    for k in (ka, kb):   # aberta ou concluída no Escritório: o caso do CRM fica
        assert (k["fase"], k["pre_caso"], k["origem_lista"], k["encerrado_em"]) == ("inss", False, "🌻 INSS", None)
    assert limpar == []


def test_caso_gerado_no_crm_entrega_ao_todo_quando_a_tarefa_chega_a_lista_de_fase():
    m = migrar.mapear(crm_json([t("👪 Judicial", "Cliente Teste #00000000191", cpf="00000000191", id="a")]))
    k = m["casos"][0]
    limpar = migrar.respeitar_movidos(m, [{"id": k["id"], "mover_para": "🌻 INSS", "fase": "inss", "precaso": _GERADO}])
    assert limpar == [k["id"]] and k["fase"] == "judicial"


def test_f1599_caso_gerado_que_fica_no_escritorio_nao_volta_a_precaso():
    m = migrar.mapear(crm_json([t("🙋 Escritório", "Cliente Teste #00000000191", cpf="00000000191", id="a"),
                                t("🙋 Escritório", "Outro Teste #00000000272", cpf="00000000272", id="b")]))
    ka, kb = (next(k for k in m["casos"] if k["todo_task_id"] == x) for x in "ab")
    # a ponte já limpou o mover_para do gerado; o outro voltou a pré-caso pelo Desfazer (sem desfecho)
    movidos = [{"id": ka["id"], "mover_para": None, "fase": "escritorio", "precaso": _GERADO},
               {"id": kb["id"], "mover_para": None, "fase": "escritorio", "precaso": {"id": "pc-b"}}]
    assert migrar.respeitar_movidos(m, movidos) == []
    assert (ka["fase"], ka["pre_caso"]) == ("escritorio", False)
    assert kb["pre_caso"] is True


def test_tarefa_movida_no_todo_com_outro_titulo_adota_o_caso_gerado_no_crm():
    m = migrar.mapear(crm_json([
        t("🌻 INSS", "Cliente Teste #00000000191 #B41", cpf="00000000191", id="tarefa-nova")]))
    cli = m["clientes"][0]["id"]
    banco = [{"id": "caso-crm", "todo_task_id": "tarefa-do-escritorio", "cliente_id": cli,
              "titulo": "Cliente Teste", "fase": "inss", "pre_caso": False,
              "origem_lista": "🌻 INSS", "precaso": _GERADO}]
    ado, encerrar = migrar.casos_movidos(m, banco, minimo_seguro=1)
    assert (ado, encerrar) == (1, [])
    assert m["casos"][0]["id"] == "caso-crm", "abriu um segundo caso em vez de reconhecer o gerado no CRM"


def test_f857_concluir_em_do_fundido_vai_ao_destino():
    marcados = [{"id": "casca", "arquivados": {"fundido": {"para": "destino"}}},
                {"id": "velha", "arquivados": {"fundido": {"para": "destino2"}}}]
    m = {"casos": [{"id": "casca", "fase": "encerrado", "encerrado_em": None, "todo_prazo": "2026-11-30"},
                   {"id": "velha", "fase": "encerrado", "encerrado_em": "2026-11-01T12:00:00-03:00", "todo_prazo": "2026-10-01"},
                   {"id": "outro", "fase": "judicial", "todo_prazo": "2026-12-01"}]}
    migrar.redirecionar_fundidos(m, marcados)
    assert m["prazos_fundidos"] == {"destino": "2026-11-30"}


# ── F862 · o modo estreito: só a anotação de uma pessoa vai ao To Do ──────
class _GC:
    def __init__(self, corpo):
        self.corpo, self.gravados = corpo, []
    def list_lists(self):
        return [{"displayName": "🌻 INSS", "id": "L1"}]
    def get_task(self, lid, tid):
        return {"body": {"content": self.corpo}}
    def update_task_body(self, lid, tid, novo):
        self.corpo = novo; self.gravados.append(novo)


def _and(**k):
    base = {"id": "a1", "texto": "Liguei, aguardar.", "todo_texto_antes": None, "criado_em": "2026-11-29T10:00:00-03:00",
            "casos": {"todo_task_id": "T1", "origem_lista": "🌻 INSS"}, "colaboradores": {"inicial": "P"}}
    base.update(k); return base


def _rest_fake(filas, patches):
    def rest(metodo, caminho, corpo=None, prefer=None):
        if metodo == "PATCH":
            patches.append((caminho, corpo)); return None
        for chave, fila in filas.items():
            if chave in caminho:
                return fila
        return []
    return rest


def test_anotacoes_novas_vao_ao_topo_e_so_as_marcadas(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co"); monkeypatch.setenv("SUPABASE_SERVICE_KEY", "c")
    patches, gc = [], _GC("28.11.2026 (P): Antiga.")
    rest = _rest_fake({"todo_sync=eq.false&excluir=eq.false": [_and()]}, patches)
    escrever_todo.escrever_anotacoes(rest, gc)
    assert gc.corpo == "29.11.2026 (P): Liguei, aguardar.\n\n28.11.2026 (P): Antiga."
    assert patches == [("/rest/v1/andamentos?id=eq.a1", {"todo_sync": True, "todo_texto_antes": None})]


def test_anotacao_apagada_sai_do_todo_e_a_linha_fica(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co"); monkeypatch.setenv("SUPABASE_SERVICE_KEY", "c")
    patches, gc = [], _GC("29.11.2026 (P): Liguei, aguardar.\n\n28.11.2026 (P): Antiga.")
    rest = _rest_fake({"excluir=eq.true": [_and()]}, patches)
    escrever_todo.escrever_anotacoes(rest, gc)
    assert gc.corpo == "28.11.2026 (P): Antiga."
    assert all(m != "DELETE" for m in patches)          # nunca apaga a linha (Apagadas)
    assert patches[0][1]["todo_sync"] is False


def test_modo_anotacoes_move_mas_nao_cria_tarefa(monkeypatch):
    monkeypatch.setenv("ESCREVER_TODO", "anotacoes")
    monkeypatch.delenv("MOVER_TODO", raising=False)
    chamado = []
    monkeypatch.setattr(escrever_todo, "mover_listas", lambda: chamado.append(0))
    monkeypatch.setattr(escrever_todo, "escrever_anotacoes", lambda: chamado.append(1))
    monkeypatch.setattr(escrever_todo, "levar_transcricoes", lambda: chamado.append(2))
    monkeypatch.setattr(escrever_todo, "levar_notas_cliente", lambda: chamado.append(3))
    escrever_todo.main()
    assert chamado == [0, 1, 2, 3]
    chamado.clear(); monkeypatch.setenv("MOVER_TODO", "0")
    escrever_todo.main()
    assert chamado == [1, 2, 3]


# ── F1040 · "Mover para…" do CRM leva a tarefa à lista nova no To Do ──────
class _GCM:
    def __init__(self):
        self.chamadas = []
    def list_lists(self):
        return [{"displayName": "👪 Judicial", "id": "LJ"}, {"displayName": "💵 Pagamentos", "id": "LP"}]
    def get_task(self, lid, tid):
        return {"title": "Cliente Teste #00000000000", "body": {"content": "CRM · caso abcd1234"}, "importance": "high",
                "dueDateTime": {"dateTime": "2026-12-10T12:00:00"}}
    def create_task(self, lid, titulo, **k):
        self.chamadas.append(("criar", lid, titulo, k)); return {"id": "T2"}
    def _req(self, metodo, caminho, corpo=None):
        self.chamadas.append((metodo, caminho)); return {"value": [{"displayName": "item", "isChecked": True}]} if metodo == "GET" else {}


def test_mover_recria_na_lista_nova_apaga_a_antiga_e_grava_o_id(monkeypatch):
    patches, gc = [], _GCM()
    caso = {"id": "c1", "titulo": "Cliente Teste", "mover_para": "💵 Pagamentos", "origem_lista": "👪 Judicial", "todo_task_id": "T1"}
    rest = _rest_fake({"mover_para=not.is.null&fase=neq.encerrado": [caso]}, patches)
    assert escrever_todo.mover_listas(rest, gc) == 1
    criar = gc.chamadas[0]
    assert criar[1] == "LP" and criar[3]["body_content"] == "CRM · caso abcd1234" and criar[3]["importance"] == "high"
    assert ("DELETE", "/me/todo/lists/LJ/tasks/T1") in gc.chamadas
    assert any(c[0] == "POST" and "/LP/tasks/T2/checklistItems" in c[1] for c in gc.chamadas)
    assert patches == [("/rest/v1/casos?id=eq.c1", {"todo_task_id": "T2", "origem_lista": "💵 Pagamentos", "mover_para": None})]


def test_mover_sem_lista_de_origem_nao_toca_em_nada(monkeypatch):
    patches, gc = [], _GCM()
    caso = {"id": "c1", "titulo": "Cliente Teste", "mover_para": "💵 Pagamentos", "origem_lista": "Lista Sumida", "todo_task_id": "T1"}
    rest = _rest_fake({"mover_para=not.is.null": [caso]}, patches)
    assert escrever_todo.mover_listas(rest, gc) == 0
    assert patches == [] and gc.chamadas == []


def test_f1496_criar_no_todo_cria_a_tarefa_pedida_e_limpa_o_pedido():
    patches, gc = [], _GCM()
    caso = {"id": "abcd1234-0000", "titulo": "Cliente Teste", "prazo": None, "criar_todo": {"lista": "👪 Judicial"},
            "clientes": {"nome": "Cliente Teste", "cpf": "00000000000"}}
    rest = _rest_fake({"criar_todo=not.is.null": [caso]}, patches)
    assert escrever_todo.criar_pedidos(rest, gc, {"👪 Judicial": "LJ"}) == 1
    assert gc.chamadas[0][:3] == ("criar", "LJ", "Cliente Teste #00000000000")
    assert gc.chamadas[0][3]["body_content"] == "CRM · caso abcd1234"
    assert patches == [("/rest/v1/casos?id=eq.abcd1234-0000", {"todo_task_id": "T2", "origem_lista": "👪 Judicial", "criar_todo": None})]
    patches.clear()
    assert escrever_todo.criar_pedidos(rest, gc, {}) == 0 and patches == []


# ── F1003 · o resumo da gravação de atendimento sem caso vai ao To Do ──────
class _GCT(_GC):
    def __init__(self, corpo=""):
        super().__init__(corpo); self.criadas = []
    def list_lists(self):
        return [{"displayName": "🙋 Escritório", "id": "LE"}]
    def create_task(self, lid, titulo, corpo):
        self.criadas.append((lid, titulo, corpo)); return {"id": "NOVA"}


def _transc():
    return {"id": "x1", "criado_em": "2026-12-02T10:56:00-03:00", "texto": "Transcrição...", "cliente_id": "c1",
            "colaboradores": {"inicial": "P"},
            "clientes": {"nome": "Cliente Teste", "cpf": "00000000000",
                         "campos": {"atendimento": [{"texto": "Resumo do atendimento.", "anexos": [{"id": "x1"}]}]}}}


def test_f1003_transcricao_sem_tarefa_cria_no_escritorio_e_liga_o_pre_caso():
    patches, gc = [], _GCT()
    rest = _rest_fake({"anexos?origem": [_transc()], "casos?cliente_id": [{"id": "abcdef12-0000", "todo_task_id": None}]}, patches)
    escrever_todo.levar_transcricoes(rest, gc)
    assert gc.criadas == [("LE", "Cliente Teste #00000000000", "02.12.2026 (P): Resumo do atendimento.\n\nCRM · caso abcdef12")]
    assert ("/rest/v1/casos?id=eq.abcdef12-0000", {"todo_task_id": "NOVA", "todo_list_id": "LE", "origem_lista": "🙋 Escritório"}) in patches
    assert ("/rest/v1/anexos?id=eq.x1", {"todo_sync": True}) in patches


def test_f1003_transcricao_com_tarefa_do_escritorio_entra_no_topo():
    patches, gc = [], _GCT("01.12.2026 (P): Antiga.")
    rest = _rest_fake({"anexos?origem": [_transc()],
                       "casos?cliente_id": [{"id": "k1", "todo_task_id": "T9", "origem_lista": "🙋 Escritório"}]}, patches)
    escrever_todo.levar_transcricoes(rest, gc)
    assert gc.criadas == [] and gc.corpo == "02.12.2026 (P): Resumo do atendimento.\n\n01.12.2026 (P): Antiga."


class _GCL(_GCT):
    """To Do com Escritório e Aposentadorias Futuras; tarefas concluídas em `feitas`."""
    def __init__(self, corpo="", feitas=()):
        super().__init__(corpo); self.feitas, self.alvos = set(feitas), []
    def list_lists(self):
        return [{"displayName": "🙋 Escritório", "id": "LE"}, {"displayName": "🙏 Aposentadorias Futuras", "id": "LA"}]
    def get_task(self, lid, tid):
        return {"status": "completed" if tid in self.feitas else "notStarted", "body": {"content": self.corpo}}
    def update_task_body(self, lid, tid, novo):
        self.alvos.append((lid, tid)); super().update_task_body(lid, tid, novo)


def test_f1012_transcricao_anota_no_lembrete_aberto_sem_criar_tarefa():
    patches, gc = [], _GCL("Lembrete antigo.")
    rest = _rest_fake({"anexos?origem": [_transc()], "lembretes?cliente_id": [{"detalhes": {"todo_task_id": "TL"}}]}, patches)
    escrever_todo.levar_transcricoes(rest, gc)
    assert gc.criadas == [] and gc.alvos == [("LA", "TL")]
    assert gc.corpo.startswith("02.12.2026 (P): Resumo do atendimento.")


def test_f1012_caso_aberto_de_outra_fase_vale_e_tarefa_concluida_e_pulada():
    patches, gc = [], _GCL("x", feitas={"T1"})
    rest = _rest_fake({"anexos?origem": [_transc()], "casos?cliente_id": [
        {"id": "k1", "fase": "escritorio", "todo_task_id": "T1", "origem_lista": "🙋 Escritório"},
        {"id": "k2", "fase": "pagamento", "todo_task_id": "T2", "todo_list_id": "LP"}]}, patches)
    escrever_todo.levar_transcricoes(rest, gc)
    assert gc.criadas == [] and gc.alvos == [("LP", "T2")]


class _GCN(_GCL):
    def __init__(self, corpo=""):
        super().__init__(corpo); self.reqs = []
    def _req(self, metodo, caminho, corpo=None):
        self.reqs.append((metodo, caminho, corpo))


def _rest_notas(filas, chamadas):
    def rest(metodo, caminho, corpo=None, prefer=None):
        chamadas.append((metodo, caminho, corpo))
        if metodo != "GET":
            return None
        for chave, fila in filas.items():
            if chave in caminho:
                return fila
        return []
    return rest


def _cli_nota(**campos):
    return {"id": "c1", "nome": "Cliente Teste", "cpf": "00000000000", "campos": campos}


def test_f1032_nota_da_ficha_sem_caso_vai_a_tarefa_aberta_uma_vez():
    nota = {"em": "2026-12-03T01:30:00Z", "quem": "Paulo", "texto": "Trouxe a ficha.", "origem": "rapida"}
    velha = {"em": "2026-11-20T10:00:00Z", "quem": "Paulo", "texto": "Antiga.", "origem": "rapida"}
    grav = {"em": "2026-12-03T10:00:00Z", "quem": "Paulo", "texto": "Resumo.", "origem": "rapida", "gravacao": True}
    chamadas, gc = [], _GCN("Corpo.")
    rest = _rest_notas({"atendimento=cs.": [_cli_nota(atendimento=[velha, nota, grav])],
                        "lembretes?cliente_id": [{"detalhes": {"todo_task_id": "TL"}}]}, chamadas)
    escrever_todo.levar_notas_cliente(rest, gc)
    assert gc.alvos == [("LA", "TL")] and gc.corpo == "02.12.2026 (P): Trouxe a ficha.\n\nCorpo."
    assert ("POST", "/rest/v1/todo_notas_cliente", {"cliente_id": "c1", "chave": "nota:2026-12-03T01:30:00Z"}) in chamadas
    chamadas2, gc2 = [], _GCN("x")
    rest2 = _rest_notas({"atendimento=cs.": [_cli_nota(atendimento=[nota])],
                         "todo_notas_cliente?select": [{"cliente_id": "c1", "chave": "nota:2026-12-03T01:30:00Z"}]}, chamadas2)
    escrever_todo.levar_notas_cliente(rest2, gc2)
    assert gc2.alvos == [] and gc2.criadas == []


def test_f1050_nota_do_atendimento_do_pre_caso_vai_a_tarefa_aberta():
    nota = {"em": "2026-12-04T13:00:00Z", "quem": "Paulo", "texto": "Pedir o CNIS.", "precaso_id": "p1"}
    solta = {"em": "2026-12-04T14:00:00Z", "quem": "Paulo", "texto": "Sem pré-caso."}
    chamadas, gc = [], _GCN("Corpo.")
    rest = _rest_notas({"atendimento=like.": [_cli_nota(atendimento=[nota, solta])],
                        "lembretes?cliente_id": [{"detalhes": {"todo_task_id": "TL"}}]}, chamadas)
    escrever_todo.levar_notas_cliente(rest, gc)
    assert gc.alvos == [("LA", "TL")] and gc.corpo == "04.12.2026 (P): Pedir o CNIS.\n\nCorpo."


def test_f1032_estrela_do_cliente_sem_caso_vira_importancia_e_desmarca():
    chamadas, gc = [], _GCN()
    rest = _rest_notas({"importante=eq.true": [_cli_nota(importante=True)],
                        "lembretes?cliente_id": [{"detalhes": {"todo_task_id": "TL"}}]}, chamadas)
    escrever_todo.levar_notas_cliente(rest, gc)
    assert gc.reqs == [("PATCH", "/me/todo/lists/LA/tasks/TL", {"importance": "high"})]
    assert ("POST", "/rest/v1/todo_notas_cliente", {"cliente_id": "c1", "chave": "importante"}) in chamadas
    chamadas, gc = [], _GCN()
    rest = _rest_notas({"todo_notas_cliente?select": [{"cliente_id": "c1", "chave": "importante"}],
                        "clientes?id=in.": [_cli_nota(importante=False)],
                        "lembretes?cliente_id": [{"detalhes": {"todo_task_id": "TL"}}]}, chamadas)
    escrever_todo.levar_notas_cliente(rest, gc)
    assert gc.reqs == [("PATCH", "/me/todo/lists/LA/tasks/TL", {"importance": "normal"})]
    assert any(m == "DELETE" for m, *_ in chamadas)


def test_f1032_anotacao_de_caso_sem_tarefa_vai_a_tarefa_aberta_do_cliente(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co"); monkeypatch.setenv("SUPABASE_SERVICE_KEY", "c")
    patches, gc = [], _GCL("Corpo.")
    a = _and(casos={"cliente_id": "c1", "todo_task_id": None, "origem_lista": "🙋 Escritório"})
    rest = _rest_fake({"todo_sync=eq.false&excluir=eq.false": [a], "lembretes?cliente_id": [{"detalhes": {"todo_task_id": "TL"}}]}, patches)
    escrever_todo.escrever_anotacoes(rest, gc)
    assert gc.alvos == [("LA", "TL")] and gc.corpo.startswith("29.11.2026 (P): Liguei")


def test_cpf_do_instituidor_nao_vira_cpf_do_cliente():
    f = migrar.classificar_item_checklist
    assert f("CPF do instituidor 000.000.000-00") == ("nota", ("instituidor", "CPF do instituidor 000.000.000-00"))
    assert f("Falecido 000.000.000-00")[0] == "nota"
    assert f("000.000.000-00")[0] == "cpf"


def test_f868_tarefa_pessoal_e_card_que_sumiram_do_todo():
    import importlib, sys
    sys.path.insert(0, "crm/fase2"); m = importlib.import_module("migrar")
    viva = m.uid("tarefa", "a"); orfa = m.uid("tarefa", "b"); crm = "11111111-1111-4111-8111-111111111111"
    mapa = {"casos": [{}] * 50, "tarefas": [{"id": viva}], "lembretes": [{"id": "L1"}]}
    tf, cd = m.soltas_orfas(mapa, [{"id": viva}, {"id": orfa}, {"id": crm}],
                            [{"id": "L1", "tid": "x"}, {"id": "L2", "tid": "y"}, {"id": "L3", "tid": None}])
    assert tf == [orfa] and cd == ["L2"]
    assert m.soltas_orfas({"casos": []}, [{"id": orfa}], []) == ([], [])


def test_f879_trocas_pela_marca():
    from migrar import trocas_pela_marca
    ids = ["abcdef12-0000", "12345678-aaaa", "12345678-bbbb", "99999999-0000"]
    trocas = {"velha": "99999999-0000"}
    n = trocas_pela_marca({"nova": "abcdef12", "ambigua": "12345678", "outra": "99999999"}, ids, trocas)
    assert n == 1 and trocas["nova"] == "abcdef12-0000"
    assert "ambigua" not in trocas and "outra" not in trocas   # prefixo repetido e caso já usado


def test_f879_marca_no_corpo():
    import sync_todo
    assert sync_todo.RE_MARCA_CASO.search("nota\n\nCRM · caso 1a2b3c4d").group(1) == "1a2b3c4d"
    assert sync_todo.RE_MARCA_CASO.search("CRM · caso 1a2b3c4d · tarefa 00000000") is None


# F1109 · conversa do dia no corpo da tarefa do To Do
def test_juntar_ao_dia_continua_o_bloco_de_hoje():
    corpo = "07.12.2026 (P): Pode ir a Matão?\n\n01.12.2026 (A): Exigência cumprida."
    novo = escrever_todo.juntar_ao_dia(corpo, "07.12.2026 (A): Prefere Taquaritinga.")
    assert novo == "07.12.2026 (P): Pode ir a Matão? (A): Prefere Taquaritinga.\n\n01.12.2026 (A): Exigência cumprida."
    assert escrever_todo.juntar_ao_dia(corpo, "08.12.2026 (P): Novo dia.").startswith("08.12.2026 (P): Novo dia.\n\n07.12")
    assert escrever_todo.juntar_ao_dia("", "07.12.2026 (P): X.") == "07.12.2026 (P): X."
    assert escrever_todo.juntar_ao_dia("07.12.2026 (P): A", "07.12.2026: sem autor") == "07.12.2026: sem autor\n\n07.12.2026 (P): A"


def test_tirar_e_trocar_fala_do_dia():
    corpo = "07.12.2026 (P): Pergunta. (A): Resposta. (P): Réplica.\n\n01.12.2026 (A): X."
    assert escrever_todo.tirar_bloco(corpo, "07.12.2026 (A): Resposta.").startswith("07.12.2026 (P): Pergunta. (P): Réplica.")
    assert escrever_todo.tirar_bloco(corpo, "07.12.2026 (P): Pergunta.").startswith("07.12.2026 (A): Resposta. (P): Réplica.")
    assert escrever_todo.tirar_bloco(corpo, "01.12.2026 (A): X.") == "07.12.2026 (P): Pergunta. (A): Resposta. (P): Réplica."
    assert escrever_todo.trocar_bloco(corpo, "07.12.2026 (A): Resposta.", "07.12.2026 (A): Resposta corrigida.") \
        .startswith("07.12.2026 (P): Pergunta. (A): Resposta corrigida. (P)")
    assert escrever_todo.trocar_bloco(corpo, "07.12.2026 (M): Nada.", "07.12.2026 (M): Y.") is None


def test_falas_do_texto():
    import sync_todo
    assert sync_todo.falas_do_texto("P", "Matão? (A): Taquaritinga. (P): Mantemos? (CID): x") == \
        [("P", "Matão?"), ("A", "Taquaritinga."), ("P", "Mantemos? (CID): x")]


def test_anti_eco_retira_falas_do_crm_do_bloco_do_dia():
    import migrar
    linha = {"caso_id": "k", "_dia": "2026-12-08", "_md5": migrar.md5("Matão? (A): Taquaritinga."), "_inicial": "P",
             "texto": "Matão? (A): Taquaritinga.", "autor_id": ("__INICIAL__", "P")}
    eco = {("k", "2026-12-08", migrar.md5("Taquaritinga."))}
    assert migrar.anti_eco([linha], eco)[0]["texto"] == "Matão?"
    eco |= {("k", "2026-12-08", migrar.md5("Matão?"))}
    assert migrar.anti_eco([linha], eco) == []


# F1119 · estrutura real do To Do (testes com o banco em 07.12.2026)
def test_juntar_ao_dia_respeita_o_modelo_historico():
    corpo = "[TAREFA]:\n[SISTEMA]: MEUINSS\n———————\nHISTÓRICO:\n———————\n07.12.2026 (P): Verificar."
    novo = escrever_todo.juntar_ao_dia(corpo, "07.12.2026 (A): Feito.")
    assert novo == "[TAREFA]:\n[SISTEMA]: MEUINSS\n———————\nHISTÓRICO:\n———————\n07.12.2026 (P): Verificar. (A): Feito."
    novo = escrever_todo.juntar_ao_dia("[TAREFA]:\n———\nHISTÓRICO:\n———", "08.12.2026 (P): Novo.")
    assert novo == "[TAREFA]:\n———\nHISTÓRICO:\n———\n08.12.2026 (P): Novo."


def test_import_tira_o_modelo_e_reconhece_me():
    import sync_todo
    t = {"title": "Cliente Teste", "body": {"content": "06.12.2026 (P): Benefício indeferido. Verificar.\n\n[TAREFA]:\n[SISTEMA]: MEUINSS\n"
                                             "———————\nHISTÓRICO:\n———————\n05.12.2026 (ME): Trouxe os documentos. (P): Ok."}}
    ands = sync_todo.normalizar_tarefa("Lista", t)["andamentos"]
    assert ands[0]["texto"] == "Benefício indeferido. Verificar."
    assert ands[1]["inicial"] == "ME" and sync_todo.falas_do_texto("ME", ands[1]["texto"]) == [("ME", "Trouxe os documentos."), ("P", "Ok.")]


def test_dia_sp_da_anotacao_noturna():
    import migrar
    assert migrar._dia_sp("2026-12-08T01:30:00+00:00") == "2026-12-07"
    assert migrar._dia_sp("2026-12-07 15:00:00+00") == "2026-12-07"


def test_reidentificar_id_pelo_caso_final():
    """F1127 · tarefa movida de lista (id novo, caso adotado): o bloco volta ao id do caso, sem cópia."""
    m = migrar
    base = {"_dia": "2026-12-03", "_md5": m.md5("Texto"), "_conversa": False, "texto": "Texto"}
    original = m.uid("andamento", "K1", "2026-12-03", m.md5("Texto"))
    movido = dict(base, id=m.uid("andamento", "K2", "2026-12-03", m.md5("Texto")), caso_id="K1", _kid="K2")
    parado = dict(base, id=m.uid("andamento", "K3", "2026-12-03", m.md5("Texto")), caso_id="K3", _kid="K3")
    out = {a["caso_id"]: a for a in m.reidentificar([movido, parado])}
    assert out["K1"]["id"] == original
    assert out["K3"]["id"] == parado["id"]
    # duas tarefas no mesmo caso com o mesmo bloco: uma linha
    dup = dict(base, id=original, caso_id="K1", _kid="K1")
    assert len(m.reidentificar([dict(movido), dup])) == 1


def test_fusao_nao_repete_anotacao_do_todo():
    """F1504 · a anotação anterior à fusão mantém o id que a linha já tinha; a posterior leva o id do destino."""
    m, md = migrar, migrar.md5("Texto")
    def linha(dia):
        return {"id": m.uid("andamento", "A", dia, md), "caso_id": "A", "_kid": "A", "_dia": dia, "_md5": md,
                "_conversa": False, "texto": "Texto"}
    mapa = {"andamentos": [linha("2026-12-03"), linha("2026-12-27")]}
    m.redirecionar_fundidos(mapa, [{"id": "A", "arquivados": {"fundido": {"para": "D", "em": "2026-12-26T20:20:00+00:00"}}}])
    out = {a["_dia"]: a for a in m.reidentificar(mapa["andamentos"])}
    assert {a["caso_id"] for a in out.values()} == {"D"}
    assert out["2026-12-03"]["id"] == m.uid("andamento", "A", "2026-12-03", md)
    assert out["2026-12-27"]["id"] == m.uid("andamento", "D", "2026-12-27", md)


def test_datas_mudadas_no_todo():
    mapa = {"casos": [{"id": "a", "todo_prazo": "2026-12-15"}, {"id": "b", "todo_prazo": "2026-12-10"},
                      {"id": "c", "todo_prazo": None}, {"id": "d", "todo_prazo": "2026-12-11"}]}
    banco = [{"id": "a", "todo_prazo": "2026-12-10"}, {"id": "b", "todo_prazo": "2026-12-10"},
             {"id": "c", "todo_prazo": "2026-12-10"}, {"id": "d", "todo_prazo": None}]
    assert migrar.datas_mudadas_no_todo(mapa, banco) == [("a", "2026-12-10", "2026-12-15"), ("c", "2026-12-10", None)]
    # caso sem a chave todo_prazo (leitura parcial) não conta como data apagada
    assert migrar.datas_mudadas_no_todo({"casos": [{"id": "a"}]}, banco) == []
    # F1564 · a data que o CRM levou ao To Do não é mudança, apenas com o novo Anotar
    levou = [{"id": "a", "todo_prazo": "2026-12-10", "prazo": "2026-12-15"}]
    assert migrar.datas_mudadas_no_todo(mapa, levou, True) == []
    assert migrar.datas_mudadas_no_todo(mapa, levou) == [("a", "2026-12-10", "2026-12-15")]
    apagou = [{"id": "c", "todo_prazo": "2026-12-10", "prazo": "2026-12-10"}]
    assert migrar.datas_mudadas_no_todo(mapa, apagou, True) == [("c", "2026-12-10", None)]
    tirou = [{"id": "c", "todo_prazo": "2026-12-10", "prazo": None}]   # quem tirou a data foi o CRM
    assert migrar.datas_mudadas_no_todo(mapa, tirou, True) == []
    assert migrar.datas_mudadas_no_todo(mapa, tirou) == [("c", "2026-12-10", None)]


def test_levar_datas_do_todo(monkeypatch):
    # F1564 · a data apagada dá lugar à da próxima tarefa aberta, e o prazo fatal só sai pela própria data
    feitos = []

    def rest(url, chave, metodo, caminho, corpo=None, prefer=None):
        feitos.append((metodo, caminho, corpo))
        return [{"lembrar_em": "2027-01-02"}] if metodo == "GET" else None
    monkeypatch.setattr(migrar, "_rest", rest)

    def roda(novo):
        feitos.clear()
        mapa = {"casos": [{"id": "c", "prazo": None, "todo_prazo": None}, {"id": "a", "prazo": "2027-01-15"}], "anotar_novo": novo,
                "datas_mudadas_todo": [("c", "2026-12-30", None), ("a", "2027-01-10", "2027-01-15")]}
        return migrar.levar_datas_do_todo("u", "k", mapa, "2026-12-30"), mapa["casos"][0]["prazo"]
    assert roda(True) == ({"c"}, "2027-01-02")
    patches = [c for m, c, _ in feitos if m == "PATCH"]
    assert len(patches) == 3 and patches[0].endswith("&or=(natureza.neq.fatal,lembrar_em.eq.2026-12-30)") and all("natureza=neq.fatal" in c for c in patches[1:])
    assert roda(False) == (set(), None)
    assert len(feitos) == 3 and not any("fatal" in c for _, c, _ in feitos)


def test_sem_data_no_todo():
    # F1331 · sem "Concluir em" ou concluída no To Do; sem a chave (leitura parcial) não conta
    mapa = {"casos": [{"id": "a", "todo_prazo": None}, {"id": "b", "todo_prazo": "2026-12-15"},
                      {"id": "c", "todo_prazo": "2026-12-15", "fase": "encerrado"}, {"id": "d"}]}
    assert migrar.sem_data_no_todo(mapa) == {"a", "c"}
