"""F1561 · o portal do cliente lê o CRM, e não o To Do. Dados fictícios.
Rode com: python -m pytest tests/test_portal_crm.py -q"""
import datetime, json, pathlib, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

import build_portal_escritorio as esc
import build_portal_listas as bl
import portal_common as pc

CPF, OUTRO = "11111111111", "22222222222"


def _cli(i, cpf=CPF, dn="01021960", **campos):
    return {"id": i, "cpf": cpf, "nome": f"Cliente Teste {i}", "dn": dn, "campos": campos or None}


def _caso(i, c="c1", fase="inss", mover=None, origem=None, area=None):
    return {"id": i, "cliente_id": c, "fase": fase, "mover_para": mover, "origem_lista": origem, "area": area}


def _nota(caso, em, texto, papel="colaborador"):
    return {"id": em, "caso_id": caso, "criado_em": em, "texto": texto, "autor": papel and {"papel": papel}}


@pytest.fixture
def banco(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://exemplo.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")
    lidos = []

    def liga(clientes, casos, notas=(), avisos=()):
        def pagina(url, chave, caminho, pagina=1000):
            lidos.append(caminho)
            return list({"clientes": clientes, "casos": casos, "andamentos": notas, "pericia_avisos": avisos}[
                caminho.split("/v1/")[1].split("?")[0]])
        monkeypatch.setattr(pc, "_supa_pagina", pagina)
        return lidos
    return liga


def test_sem_banco_para_sem_gravar(monkeypatch):
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_SERVICE_KEY", raising=False)
    with pytest.raises(SystemExit):
        pc.coletar_crm()


def test_lista_do_caso():
    assert pc.lista_do_caso(_caso("k", fase="escritorio", origem="🌻 INSS")) == "🙋 Escritório"
    assert pc.lista_do_caso(_caso("k", fase="outro", mover="🗓 Tarefas com Prazo", origem="🌻 INSS")) == "🗓 Tarefas com Prazo"
    assert pc.lista_do_caso(_caso("k", fase="conselho")) == "🖥 Conselho de Recursos"
    assert pc.lista_do_caso(_caso("k", fase="outro")) is None


def test_corpo_so_com_a_equipe_do_mais_recente_ao_mais_antigo(banco):
    lidos = banco([_cli("c1")], [_caso("k1")], [
        _nota("k1", "2026-05-10T15:00:00+00:00", "Protocolado o requerimento"),
        _nota("k1", "2026-06-02T01:30:00+00:00", "Aguardar", papel=None),   # 22h30 do dia 01 em Brasília
        _nota("k1", "2026-06-03T15:00:00+00:00", "Análise interna", papel="assistente_ia")])
    dn, casos = pc.coletar_crm()
    assert dn == {CPF: "01021960"}
    assert casos[0]["body"] == "01.06.2026: Aguardar\n10.05.2026: Protocolado o requerimento"
    assert len(pc.split_blocks(casos[0]["body"])) == 2
    notas = next(x for x in lidos if "/andamentos" in x)
    assert "or=(origem.eq.todo,and(origem.eq.app,ao_todo.is.true))" in notas and "excluir=not.is.true" in notas
    assert all("&order=" in x for x in lidos)      # sem ordem, a paginação repete e pula linhas


def test_quem_fica_de_fora(banco):
    banco([_cli("c1", dn="1960-02-01"), _cli("c2", OUTRO, dn=None), _cli("c3", "33333333333", excluido=True),
           _cli("c4", "44444444444", fundido_para="c1"), _cli("c5", "55555555555", nao_cliente=True)],
          [_caso("k1"), _caso("k2", "c2"), _caso("k3", "c3"), _caso("k4", "c4"), _caso("k5", "c5"),
           _caso("k6", area="civel", fase="judicial")])
    dn, casos = pc.coletar_crm()
    assert dn == {CPF: "01021960"}                       # AAAA-MM-DD vira DDMMAAAA; sem DN não entra
    assert [(c["cpf"], c["lista"]) for c in casos] == [(CPF, "🌻 INSS"), (OUTRO, "🌻 INSS")]


@pytest.fixture
def pasta(tmp_path, monkeypatch):
    (tmp_path / "_meta.json").write_text(json.dumps({"salt": "00" * 16, "iter": 1000}), encoding="utf-8")
    monkeypatch.setattr(bl, "DATA_DIR", tmp_path)
    monkeypatch.setattr(esc, "DATA_DIR", tmp_path)
    return tmp_path


def _ficha(pasta, dn="01021960"):
    h, chave = pc.derivar(CPF, dn, "00" * 16, 1000)
    return pc.ler_ficha(pasta / f"{h}.json", chave, h)


def test_conferir_nao_grava_nem_revela_e_publicar_grava(banco, pasta, monkeypatch, capsys):
    segredo = "Senha gov.br 1234"
    banco([_cli("c1"), _cli("c2", OUTRO, dn=None)],
          [_caso("k1"), _caso("k2", fase="escritorio"), _caso("k3", "c2")],
          [_nota("k1", "2026-05-10T15:00:00+00:00", segredo)])
    antes = {p.name: p.read_bytes() for p in pasta.iterdir()}
    monkeypatch.setattr(sys, "argv", ["x", "--conferir"])
    bl.main(); esc.main()
    fora = capsys.readouterr().out
    assert {p.name: p.read_bytes() for p in pasta.iterdir()} == antes
    assert "Fichas novas criadas: 1" in fora and "Sem DN resolvivel (NAO publicados): 1" in fora

    monkeypatch.setattr(sys, "argv", ["x"])
    bl.main(); esc.main()
    fora += capsys.readouterr().out
    ficha = _ficha(pasta)
    assert [p["lista"] for p in ficha["processos"]] == ["🌻 INSS", "🙋 Escritório"]
    assert "gov.br 1234" not in json.dumps(ficha, ensure_ascii=False)
    for reservado in ("Cliente Teste", CPF, OUTRO, "1234"):
        assert reservado not in fora


def test_processo_curado_e_preservado(banco, pasta, monkeypatch):
    h, chave = pc.derivar(CPF, "01021960", "00" * 16, 1000)
    curado = {"lista": "🌻 INSS", "nome": "Cliente Teste", "status": "Texto do escritório", "origem": "curado"}
    pc.gravar_ficha(pasta / f"{h}.json", {"nome": "Cliente Teste", "processos": [curado]}, chave, h)
    banco([_cli("c1")], [_caso("k1"), _caso("k2", fase="judicial")])
    monkeypatch.setattr(sys, "argv", ["x"])
    bl.main()
    processos = {p["lista"]: p for p in _ficha(pasta)["processos"]}
    assert processos["🌻 INSS"] == curado and processos["👪 Judicial"]["origem"] == "auto"


def test_etapa_e_a_do_caso_mostrado(banco):
    """Dois casos na mesma lista: a etapa e a linha do tempo saem do mesmo caso, o de nota mais recente."""
    banco([_cli("c1")], [{**_caso("k1"), "etapa": "aguardando perícia"}, {**_caso("k2"), "etapa": "decidido"}],
          [_nota("k1", "2026-12-20T15:00:00+00:00", "Idem"), _nota("k2", "2025-01-10T15:00:00+00:00", "Idem")])
    assert [c["crm"].get("etapa") for c in pc.coletar_crm()[1]] == ["aguardando perícia", "decidido"]


def test_data_dentro_da_anotacao_nao_vira_andamento(banco):
    banco([_cli("c1")], [_caso("k1")], [_nota("k1", "2026-12-28T15:00:00+00:00",
          "Li o outro processo\n10.03.2024: benefício indeferido\n15.02.2027: DCB prevista")])
    assert bl.build_timeline(pc.coletar_crm()[1][0]["body"]) == []


def test_pericia_so_a_ligada_agendada_futura_e_sem_remarcacao(banco):
    def aviso(caso, quando, aprovada=None, status="agendada"):
        ts = quando.isoformat() + "+00:00"
        return {"data_aprovada": aprovada or ts,
                "evento": {"caso_id": caso, "tipo": "Perícia", "data_hora": ts, "status": status}}
    em30 = datetime.datetime.combine(pc.HOJE + datetime.timedelta(days=30), datetime.time(12, 20))
    banco([_cli("c1")], [_caso(k) for k in ("k1", "k2", "k3", "k4")], [], [
        aviso("k1", em30), aviso("k2", em30, status="cancelada"),
        aviso("k3", em30, aprovada="2026-01-01T12:00:00+00:00"), aviso("k4", em30 - datetime.timedelta(days=60))])
    marcadas = [c["pericia"] for c in pc.coletar_crm()[1] if c["pericia"]]
    assert [(f"{q:%H:%M}", t) for q, t in marcadas] == [("09:20", "Perícia")]


def test_processo_de_caso_que_mudou_de_lista_sai_da_ficha(banco, pasta, monkeypatch, capsys):
    h, chave = pc.derivar(CPF, "01021960", "00" * 16, 1000)
    velho = [{"lista": L, "status": "x", "origem": "auto", "timeline": []} for L in ("🌻 INSS", "🙋 Escritório")]
    grava = lambda: pc.gravar_ficha(pasta / f"{h}.json", {"nome": "Cliente Teste", "processos": velho}, chave, h)
    monkeypatch.setattr(sys, "argv", ["x"])
    for fase, sobra in (("judicial", "👪 Judicial"), ("escritorio", "🙋 Escritório")):
        grava()
        banco([_cli("c1")], [_caso("k1", fase=fase)])
        bl.main()
        assert [p["lista"] for p in _ficha(pasta)["processos"]] == [sobra]
    assert "processo que sai da ficha: 2" in capsys.readouterr().out     # INSS e Escritório, na primeira volta


def test_caso_que_voltou_ao_escritorio_nao_deixa_o_inss_na_ficha(banco, pasta, monkeypatch, capsys):
    h, chave = pc.derivar(CPF, "01021960", "00" * 16, 1000)
    velho = [{"lista": "🌻 INSS", "status": "Aguardando análise", "origem": "auto", "timeline": []}]
    pc.gravar_ficha(pasta / f"{h}.json", {"nome": "Cliente Teste", "processos": velho}, chave, h)
    banco([_cli("c1")], [_caso("k1", fase="escritorio")])
    monkeypatch.setattr(sys, "argv", ["x"])
    bl.main(); esc.main()
    assert [p["lista"] for p in _ficha(pasta)["processos"]] == ["🙋 Escritório"]
    fora = capsys.readouterr().out
    assert "processo que sai da ficha: 1" in fora and "(não tocadas): 0" in fora


def test_ficha_nova_do_escritorio_depende_de_autorizacao(banco, pasta, monkeypatch, capsys):
    """Sem ESCRITORIO_NOVAS a ficha existente é completada (teste acima), e nenhuma é criada."""
    banco([_cli("c1")], [_caso("k1", fase="escritorio")])
    monkeypatch.setattr(sys, "argv", ["x"])
    bl.main(); esc.main()
    assert _ficha(pasta) is None and "1 fichas novas (não criadas)" in capsys.readouterr().out
    monkeypatch.setenv("ESCRITORIO_NOVAS", "true")
    esc.main()
    assert [p["lista"] for p in _ficha(pasta)["processos"]] == ["🙋 Escritório"]


def test_escritorio_atualiza_a_etapa_ja_publicada(banco, pasta, monkeypatch):
    h, chave = pc.derivar(CPF, "01021960", "00" * 16, 1000)
    velho = {"lista": "🙋 Escritório", "status": "Em atendimento", "etapa": "Em atendimento", "origem": "auto"}
    pc.gravar_ficha(pasta / f"{h}.json", {"nome": "Cliente Teste", "processos": [velho]}, chave, h)
    banco([_cli("c1")], [{**_caso("k1", fase="escritorio"), "etapa": "aguardando o cliente"}])
    monkeypatch.setattr(sys, "argv", ["x"])
    bl.main(); esc.main()
    assert _ficha(pasta)["processos"][0]["etapa"] == "Aguardando o cliente"


def test_pericia_ligada_aparece_no_alto_mesmo_com_andamento_e_em_outro_caso(banco, pasta, monkeypatch):
    """O app só mostra o status sem andamento: a perícia vai em proximo_evento, do Escritório inclusive."""
    ts = datetime.datetime.combine(pc.HOJE + datetime.timedelta(days=30), datetime.time(12, 20)).isoformat() + "+00:00"
    def aviso(caso):
        return {"data_aprovada": ts, "evento": {"caso_id": caso, "tipo": "Perícia", "data_hora": ts, "status": "agendada"}}
    banco([_cli("c1")], [_caso("k1"), _caso("k2"), _caso("k3", fase="escritorio")],
          [_nota("k1", "2026-12-20T15:00:00+00:00", "Benefício indeferido"),
           _nota("k2", "2026-12-01T15:00:00+00:00", "Benefício solicitado")], [aviso("k2"), aviso("k3")])
    monkeypatch.setattr(sys, "argv", ["x"])
    bl.main(); esc.main()
    esperado = {"tipo": "Perícia médica", "data_br": f"{pc.HOJE + datetime.timedelta(days=30):%d/%m/%Y}", "hora": "09:20"}
    processos = _ficha(pasta)["processos"]
    # o caso mostrado é o da perícia, para o cliente não a ler como do pedido já negado
    assert [e["tipo"] for e in processos[0]["timeline"]] == ["Pedido protocolado no INSS"]
    assert [p["proximo_evento"] for p in processos] == [esperado, esperado]


@pytest.mark.parametrize("lista,etapa,nota,local", [
    ("🌻 INSS", "decidido", "Idem", "No INSS"),
    ("🌻 INSS", None, "Benefício deferido pelo INSS", "No INSS"),
    ("🖥 Conselho de Recursos", "julgado", "Idem", "No Conselho de Recursos"),
    ("👪 Judicial", "sentença publicada", "Idem", "Na Justiça"),
    ("🌻 INSS", None, "Benefício solicitado", "Aguardando decisão do INSS"),
    ("🌻 INSS", "aguardando perícia", "Idem", "Aguardando decisão do INSS"),
    ("🌻 INSS", None, "Benefício implantado", "No INSS"),
    ("🌻 INSS", "aguardando análise", "Benefício concedido", "No INSS"),
    ("🌻 INSS", None, "DCB 10/03/2027\n20.12.2026: Benefício concedido até 10/03/2027", "No INSS"),
    ("👪 Judicial", None, "Sentença procedente, trânsito em julgado", "Na Justiça"),
    ("🗓 Tarefas com Prazo", None, "Recurso ordinário protocolado", "Com o escritório"),
    ("🗓 Tarefas com Prazo", None, "Idem", "Para apresentação de petição pelo advogado"),
])
def test_localizacao_nao_contradiz_a_decisao(lista, etapa, nota, local):
    p = bl.montar_processo_safe({"nome": "Cliente Teste", "lista": lista, "body": f"28.12.2026: {nota}", "crm": {"etapa": etapa}})
    assert p["localizacao"] == local


def test_fila_de_julgamento_sai_depois_do_julgamento():
    for etapa, fila in (("aguardando sentença", "60º de 944"), ("sentença publicada", None), ("aguardando RPV", None)):
        p = bl.montar_processo_safe({"nome": "Cliente Teste", "lista": "👪 Judicial", "body": "",
                                     "crm": {"etapa": etapa, "fila": "60º de 944", "fila_em": "18/09/2026"}})
        assert p["fila"] == fila


def test_argumento_errado_para_sem_gravar(pasta, monkeypatch):
    for argumento in ("--conferi", "--validate"):
        monkeypatch.setattr(sys, "argv", ["x", argumento])
        for programa in (bl, esc):
            with pytest.raises(SystemExit):
                programa.main()
