"""F236 · a etapa que vai ao portal do cliente: só a da fase em que o caso está e
nunca a que o CRM marcou como desatualizada (casos.trilha.velha). Dados fictícios.
Rode com: python -m pytest tests/test_etapa_portal.py -q"""
import sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

import portal_common as pc


def _banco(monkeypatch, casos):
    monkeypatch.setenv("SUPABASE_URL", "https://exemplo.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")
    tabelas = {"clientes": [{"id": "c1", "cpf": "11111111111"}],
               "casos": [{"id": f"k{i}", **k} for i, k in enumerate(casos)]}
    monkeypatch.setattr(pc, "_supa_pagina", lambda url, chave, caminho, pagina=1000:
                        tabelas.get(caminho.split("/v1/")[1].split("?")[0], []))


def _portal():
    """{(cpf, lista): o que o CRM declara}, do primeiro caso de cada lista, como os geradores leem."""
    fora = {}
    for c in pc.coletar_crm()[1]:
        fora.setdefault((c["cpf"], c["lista"]), c["crm"])
    return fora


def test_etapa_de_outra_fase_nao_vai_ao_portal(monkeypatch):
    """[BUG F236] 'decidido' (do INSS) ficou num caso que já está no Conselho."""
    _banco(monkeypatch, [{"cliente_id": "c1", "etapa": "decidido", "fase": "conselho",
                          "mover_para": "🖥 Conselho de Recursos", "origem_lista": None}])
    assert _portal() == {("11111111111", "🖥 Conselho de Recursos"): {}}


def test_etapa_marcada_desatualizada_nao_vai_ao_portal(monkeypatch):
    """[BUG F236] 'perícia realizada' depois da sentença: o CRM marcou e o portal não publica."""
    _banco(monkeypatch, [{"cliente_id": "c1", "etapa": "perícia realizada", "fase": "judicial",
                          "mover_para": "👪 Judicial", "origem_lista": None,
                          "trilha": {"m": {}, "velha": {"etapa": "perícia realizada", "proposta": "sentença publicada",
                                                        "data": "2026-10-09"}}}])
    assert _portal() == {("11111111111", "👪 Judicial"): {}}


def test_marca_de_outra_etapa_nao_segura_a_etapa_aceita(monkeypatch):
    """Aceita a sugestão, a etapa muda e a marca antiga deixa de valer."""
    _banco(monkeypatch, [{"cliente_id": "c1", "etapa": "sentença publicada", "fase": "judicial",
                          "mover_para": "👪 Judicial", "origem_lista": None,
                          "trilha": {"velha": {"etapa": "perícia realizada", "proposta": "sentença publicada"}}}])
    assert _portal() == {("11111111111", "👪 Judicial"): {"etapa": "sentença publicada"}}


def test_execucao_corre_nos_autos_e_vale_no_judicial(monkeypatch):
    _banco(monkeypatch, [{"cliente_id": "c1", "etapa": "RPV expedida", "fase": "judicial",
                          "mover_para": "👪 Judicial", "origem_lista": None}])
    assert _portal() == {("11111111111", "👪 Judicial"): {"etapa": "RPV expedida"}}


def test_prazo_fatal_mantem_a_etapa_e_a_fila_do_judicial(monkeypatch):
    """[BUG F236] a fase 'outro' (Tarefas com Prazo) apagava a etapa e a fila do caso que veio do Judicial."""
    _banco(monkeypatch, [{"cliente_id": "c1", "etapa": "em recurso", "fase": "outro",
                          "mover_para": "🗓 Tarefas com Prazo", "origem_lista": "👪 Judicial",
                          "ronda": {"prazo_de": "👪 Judicial"},
                          "trf3": {"ordem": 214, "total": 1320, "consultado_em": "2026-10-16"}}])
    esperado = {"etapa": "em recurso", "fila": "214º de 1320", "fila_em": "16/10/2026"}
    assert _portal() == {("11111111111", "🗓 Tarefas com Prazo"): esperado}


def test_catalogo_por_fase_e_o_mesmo_de_antes():
    """Nenhuma etapa publicável sumiu ao dividir o catálogo por fase."""
    assert len(pc.ETAPAS_PUBLICAS) == 33 and "aguardando perícia" in pc.ETAPAS_PUBLICAS
    assert pc.fase_da_etapa({"fase": "outro", "origem_lista": "☕ Pessoal"}) is None
    assert pc.etapa_publicavel({"fase": "outro", "origem_lista": "☕ Pessoal", "etapa": "decidido"}) is None


def test_robo_do_whatsapp_usa_o_mesmo_catalogo_do_portal():
    """F258 · o robô do WhatsApp diz a etapa pelo banco (zap_etapas_publicas em
    crm/fase2/schema.sql): o catálogo de lá tem de ser o mesmo do portal."""
    import re
    sql = (pathlib.Path(__file__).resolve().parent.parent / "crm/fase2/schema.sql").read_text(encoding="utf-8")
    trecho = sql.split("-- etapas:inicio", 1)[1].split("-- etapas:fim", 1)[0]
    pares = set(re.findall(r"\('([a-z_]+)','([^']+)'\)", trecho))
    assert pares == {(f, e) for f, es in pc.ETAPAS_POR_FASE.items() for e in es}


def test_caso_nao_previdenciario_nao_vai_ao_portal(monkeypatch):
    """F615 · o caso cível fica fora do portal: nem com a etapa, nem com o processo."""
    _banco(monkeypatch, [{"cliente_id": "c1", "etapa": "sentença publicada", "fase": "judicial",
                          "mover_para": "👪 Judicial", "origem_lista": None, "area": "civil"}])
    assert _portal() == {}


def test_caso_previdenciario_na_mesma_lista_nao_e_ocultado(monkeypatch):
    """F615 · com um caso previdenciário aberto na mesma lista, a tarefa continua no portal."""
    _banco(monkeypatch, [{"cliente_id": "c1", "etapa": None, "fase": "judicial",
                          "mover_para": "👪 Judicial", "origem_lista": None, "area": "civil"},
                         {"cliente_id": "c1", "etapa": "sentença publicada", "fase": "judicial",
                          "mover_para": "👪 Judicial", "origem_lista": None}])
    assert _portal() == {("11111111111", "👪 Judicial"): {"etapa": "sentença publicada"}}
