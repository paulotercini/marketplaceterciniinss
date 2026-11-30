import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'crm/fase2'))
import marca_caso_todo as m
t=[("INSS",{"id":"a","status":"notStarted","title":"Cliente Teste 000.000.000-00","body":{"content":"x\n\nCRM · caso 1a2b3c4d","contentType":"text"}}),
   ("INSS",{"id":"b","status":"notStarted","title":"Fulano 111.111.111-11","body":{}}),
   ("INSS",{"id":"c","status":"completed","title":"x"})]
c=[{"id":"1a2b3c4d-0","cliente_id":"x","todo_task_id":"a","fase":"inss","origem_lista":"INSS"},
   {"id":"1a2b3c4d-1","cliente_id":"x","todo_task_id":"c","fase":"inss","origem_lista":"INSS"},
   {"id":"9","cliente_id":"y","todo_task_id":None,"fase":"inss"}]
def test_analisar():
    r=m.analisar(t,c)
    assert r["abertas_ligadas_a_um_caso"]==1 and r["abertas_com_cpf_sem_caso"]==1 and r["ja_tem_marca"]==1
    assert r["clientes_com_2_casos_na_mesma_lista"]==1 and r["prefixos_repetidos_8"]==1 and r["casos_abertos_tarefa_concluida"]==1


def test_marcas_planejadas():
    from migrar import uid
    t = [("L", {"id": "a", "status": "notStarted", "body": {}}),
         ("L", {"id": "p", "status": "notStarted", "body": {}}),
         ("L", {"id": "z", "status": "notStarted", "body": {}}),
         ("L", {"id": "m", "status": "notStarted", "body": {"content": "x\n\nCRM · tarefa 12345678"}}),
         ("L", {"id": "f", "status": "notStarted", "body": {}})]
    casos = [{"id": "1a2b3c4d-0", "todo_task_id": "a", "fase": "inss"}]
    lemb = [{"id": "9c0d1e2f-0", "detalhes": {"todo_task_id": "z"}}]
    plano, r, fora = m.marcas_planejadas(t, casos, [{"id": uid("tarefa", "p")}], lemb)
    assert plano["a"] == "CRM · caso 1a2b3c4d" and plano["z"] == "CRM · lembrete 9c0d1e2f"
    assert plano["p"].startswith("CRM · tarefa ") and r["ja_marcada"] == 1
    assert r["fora_sem_correspondente_no_crm"] == 1 and r["marcas_repetidas"] == 0 and fora[0]["todo_task_id"] == "f"


def test_ligada_a_mao():
    t = [("L", {"id": "x", "status": "notStarted", "body": {"content": ""}})]
    plano, r, fora = m.marcas_planejadas(t, [], [], [], {"x": "CRM · caso abcdef12"})
    assert plano == {"x": "CRM · caso abcdef12"} and not fora


def test_com_marca():
    assert m.com_marca("nota\n", "CRM · caso 1") == "nota\n\nCRM · caso 1"
    assert m.com_marca("", "CRM · caso 1") == "CRM · caso 1"
