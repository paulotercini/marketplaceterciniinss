"""Teste da marca do caso no To Do (29.11.2026, pedido do Paulo).

Confere se a linha "CRM · caso ..." no corpo da tarefa sobrevive quando a tarefa
muda de lista pelo aplicativo do To Do. Usa apenas a lista própria de teste,
sem tocar em tarefa de cliente.

    python3 crm/fase2/teste_marca_todo.py criar     # cria a lista e a tarefa de teste
    python3 crm/fase2/teste_marca_todo.py conferir  # procura a marca em todas as listas
    python3 crm/fase2/teste_marca_todo.py limpar    # apaga a tarefa e a lista de teste
"""
import pathlib, sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(RAIZ))

LISTA = "🧪 Teste CRM"
TITULO = "Teste da marca do CRM"
MARCA = "CRM · caso teste-marca"
CORPO = "29.11.2026 (P): histórico de exemplo no topo.\n\n" + MARCA


def com_marca(gc):
    """(lista, tarefa) de toda tarefa, em qualquer lista, cujo corpo traz a marca."""
    for l in gc.list_lists():
        for t in gc.list_tasks(l["id"]):
            if MARCA in ((t.get("body") or {}).get("content") or ""):
                yield l, t


def main(modo):
    import graph_client as gc
    listas = {l["displayName"]: l["id"] for l in gc.list_lists()}
    if modo == "criar":
        lid = listas.get(LISTA) or gc._req("POST", "/me/todo/lists", {"displayName": LISTA})["id"]
        t = gc.create_task(lid, TITULO, body_content=CORPO)
        print(f"criada em {LISTA}: id={t['id']}")
    elif modo == "conferir":
        achou = False
        for l, t in com_marca(gc):
            achou = True
            print(f"marca presente: lista={l['displayName']} id={t['id']} titulo={t['title']!r}")
        if not achou:
            print("marca NÃO encontrada em nenhuma lista")
    elif modo == "limpar":
        for l, t in list(com_marca(gc)):
            gc._req("DELETE", f"/me/todo/lists/{l['id']}/tasks/{t['id']}")
            print(f"apagada de {l['displayName']}")
        if LISTA in listas:
            gc._req("DELETE", f"/me/todo/lists/{listas[LISTA]}")
            print(f"lista {LISTA} apagada")
    else:
        sys.exit("modo: criar, conferir ou limpar")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "")
