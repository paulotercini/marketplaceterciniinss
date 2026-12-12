import json, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "crm/fase2/backup"))
import copia, pytest


def test_conferir_detecta_arquivo_truncado(tmp_path):
    (tmp_path / "a.json").write_text("[1,2]")
    (tmp_path / "_manifesto.json").write_text(json.dumps({"a": 2, "v": "erro: sem leitura"}))
    copia.conferir(tmp_path)
    (tmp_path / "a.json").write_text("[1]")
    with pytest.raises(AssertionError):
        copia.conferir(tmp_path)
