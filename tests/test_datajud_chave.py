import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "crm"))
import datajud


def test_chave_da_wiki_le_a_chave_vigente():
    html = '<strong>APIKey atual</strong> : <code>Authorization: APIKey  <span>QUJDZGVmZ2hpamtsbW5vcHFyc3R1dg==</span></code>'
    assert datajud.chave_da_wiki(html) == "QUJDZGVmZ2hpamtsbW5vcHFyc3R1dg=="


def test_chave_ausente():
    assert datajud.chave_da_wiki("<p>sem chave</p>") is None
