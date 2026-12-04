"""Tarefas duplicadas no 🙋 Escritório (criadas pelo levar_transcricoes antes da F1012, 02-03/12/2026).

Uso: python crm/fase2/excluir_duplicadas.py listar|excluir <cliente_id>[,<cliente_id>...]
Exclui apenas a tarefa do Escritório criada desde 02/12/2026 quando o cliente tem outra tarefa aberta em
outra lista. O log mostra só o id curto do cliente (repositório público)."""
import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from ponte_cards import RAIZ, _rest  # noqa: E402
sys.path.insert(0, str(RAIZ))
import graph_client as gc  # noqa: E402

DESDE, ESC = "2026-12-02", "🙋 Escritório"


def duplicadas(nome, tarefas_por_lista):
    """Devolve as tarefas do Escritório a excluir para um nome: criadas desde DESDE, havendo outra aberta fora."""
    n = nome.strip().lower()
    achadas = [(lista, t) for lista, ts in tarefas_por_lista.items() for t in ts
               if (t.get("title") or "").strip().lower().startswith(n)]
    fora = any(lista != ESC and t.get("status") != "completed" for lista, t in achadas)
    return [t for lista, t in achadas if fora and lista == ESC and (t.get("createdDateTime") or "") >= DESDE]


def main(modo, ids):
    listas = {l["displayName"]: l["id"] for l in gc.list_lists()}
    tarefas = {nome: gc.list_tasks(lid) for nome, lid in listas.items()}
    for cid in ids:
        cli = (_rest("GET", f"/rest/v1/clientes?id=eq.{cid}&select=nome") or [{}])[0]
        if not cli.get("nome"):
            print(f"{cid[:8]}: cliente não encontrado")
            continue
        alvo = duplicadas(cli["nome"], tarefas)
        print(f"{cid[:8]}: {len(alvo)} duplicada(s) " + ", ".join(t["createdDateTime"][:16] + " " + t.get("status", "")
                                                          for t in alvo))
        if modo == "excluir":
            for t in alvo:
                gc._req("DELETE", f"/me/todo/lists/{listas[ESC]}/tasks/{t['id']}")
                print(f"{cid[:8]}: excluída")


if __name__ == "__main__":
    assert duplicadas("Cliente Teste", {ESC: [{"title": "Cliente Teste #0", "createdDateTime": "2026-12-02T15", "id": "a"}],
                                        "💵 Pagamentos": [{"title": "Cliente Teste", "status": "notStarted"}]})[0]["id"] == "a"
    assert not duplicadas("Cliente Teste", {ESC: [{"title": "Cliente Teste #0", "createdDateTime": "2026-12-02T15"}]})
    main(sys.argv[1], sys.argv[2].split(","))
