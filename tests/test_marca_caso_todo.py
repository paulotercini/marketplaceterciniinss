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
