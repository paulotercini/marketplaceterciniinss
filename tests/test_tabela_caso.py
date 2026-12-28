"""Tabela do caso de tempo especial, montada a partir da matriz de aceitação dos agentes nocivos."""
import importlib.util
import json
import pathlib
from datetime import date

import pytest

SKILL = pathlib.Path(__file__).resolve().parent.parent / "_base-conhecimento-inss/skills/auditoria-ppp"
spec = importlib.util.spec_from_file_location("tabela_caso", SKILL / "scripts/tabela_caso.py")
tc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tc)
DADOS = json.loads(tc.MATRIZ.read_text(encoding="utf-8"))


def test_intervalo():
    assert tc.intervalo("até 05/03/1997") == (date.min, date(1997, 3, 5))
    assert tc.intervalo("após 03/12/1998") == (date(1998, 12, 4), date.max)
    assert tc.intervalo("06/03/1997 a 18/11/2003") == (date(1997, 3, 6), date(2003, 11, 18))
    assert tc.intervalo("qualquer período") == (date.min, date.max)


def test_periodo_da_matriz_so_sai_da_faixa_nos_casos_conhecidos():
    livres = {l["periodo"] for l in DADOS["linhas"] if tc.intervalo(l["periodo"]) == (date.min, date.max)}
    assert livres == {"qualquer período", "período sem responsável", "requisitos completados após 28/04/1995",
                      "até 28/04/1995 e períodos com agente nocivo"}


def test_buscar_respeita_termo_e_periodo():
    ids = [l["id"] for l in tc.buscar(DADOS["linhas"], "ruido", date(1998, 1, 1), date(2003, 1, 1))]
    assert "RU-03" in ids and "RU-01" not in ids and "RU-07" not in ids


def test_tabela_traz_a_posicao_da_matriz():
    linha = next(l for l in DADOS["linhas"] if l["id"] == "RU-07")
    md = tc.tabela(DADOS, ["01/01/2005 a 31/12/2005; ruído de 88 dB, dosimetria; RU-07"])
    for chave, nome in tc.INST:
        assert f"| {nome} | {tc.CELULA[linha[chave]]} |" in md


def test_tabela_divide_em_blocos_e_marca_ponto_fora_da_matriz():
    md = tc.tabela(DADOS, ["01/01/2005 a 31/12/2005; agente novo; -"] * 5)
    assert md.count("| Instância |") == 2 and "| INSS | Não pesquisado |" in md


@pytest.mark.parametrize("item", [
    "01/01/1996 a 31/12/2005; ruído; RU-07",  # período além da linha
    "01/01/2005 a 31/12/2005; ruído; XX-99",
    "2005; ruído; RU-07",
    "31/12/2005 a 01/01/2005; ruído; RU-07",
])
def test_tabela_recusa_item_errado(item):
    with pytest.raises(ValueError):
        tc.tabela(DADOS, [item])
