"""F1580 · a migração da matriz de agentes nocivos acompanha o JSON da skill auditoria-ppp."""
import importlib.util, pathlib, subprocess, sys

RAIZ = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("matriz_agentes", RAIZ / "crm/fase2/matriz_agentes.py")
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)


def test_migracao_da_versao_atual_confere():
    r = subprocess.run([sys.executable, str(RAIZ / "crm/fase2/matriz_agentes.py"), "--conferir"], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr


def test_periodo_pela_regra_intervalo():
    sql = m.sql({"versao": "t", "linhas": [
        {"id": "X-1", "grupo": "g", "agente": "a", "periodo": "até 05/03/1997", **{k: "ACEITA" for k in m.INST}},
        {"id": "X-2", "grupo": "g", "agente": "a'b", "periodo": "após 03/12/1998", **{k: "NEGA" for k in m.INST}},
        {"id": "X-3", "grupo": "g", "agente": "a", "periodo": "qualquer período", **{k: "NEGA" for k in m.INST}}]})
    assert "('X-1', 'g', 'a', 'até 05/03/1997', '', null, '1997-03-05'" in sql
    assert "('X-2', 'g', 'a''b', 'após 03/12/1998', '', '1998-12-04', null" in sql
    assert "('X-3', 'g', 'a', 'qualquer período', '', null, null" in sql
    assert "on conflict (id) do update" in sql and "delete" not in sql.lower()
