"""F857 · tarefa sem CPF fora das listas de casos vira tarefa particular do Paulo. Dados fictícios."""
import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from test_sync_crm_vence import crm_json, t, migrar  # noqa: E402


def test_sem_cpf_em_lista_pessoal_vira_minha_tarefa():
    m = migrar.mapear(crm_json([t("Bancos", "Renovar cartão", id="b1")]))
    assert not m["casos"] and not m["pulados"]
    (ta,) = m["tarefas"]
    assert ta["titulo"] == "Renovar cartão" and ta["lista"] == "Bancos" and ta["particular_de"] == ("__INICIAL__", "P")

    # F1484 · o que se leu no To Do vai junto, para o banco deixar passar apenas o que mudou lá
    assert ta["todo_lido"] == {"titulo": "Renovar cartão", "lista": "Bancos", "prazo": None, "concluida": False}


def test_lista_de_modelo_continua_fora():
    m = migrar.mapear(crm_json([t("Impugnações", "Modelo de impugnação", id="i1")]))
    assert not m["tarefas"] and not m["casos"]


def test_com_cpf_continua_caso():
    m = migrar.mapear(crm_json([t("Bancos", "Cliente Teste #00000000191", cpf="00000000191", id="b2")]))
    assert len(m["casos"]) == 1 and not m["tarefas"]
