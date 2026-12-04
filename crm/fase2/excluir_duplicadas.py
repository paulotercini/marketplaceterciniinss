"""Tarefas duplicadas no 🙋 Escritório (criadas pelo levar_transcricoes antes da F1012, 02-03/12/2026).

Uso: python crm/fase2/excluir_duplicadas.py listar|excluir <cliente_id>[,<cliente_id>...]
Exclui apenas a tarefa do Escritório criada desde 02/12/2026 com o nome do cliente quando a tarefa aberta que o
CRM reconhece (escrever_todo._tarefa_aberta: caso aberto ou lembrete) é outra. O log mostra só o id curto do cliente (repositório público)."""
import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from ponte_cards import RAIZ, _rest  # noqa: E402
sys.path.insert(0, str(RAIZ))
import graph_client as gc  # noqa: E402
from escrever_todo import _tarefa_aberta  # noqa: E402

DESDE, ESC = "2026-12-02", "🙋 Escritório"


def duplicadas(nome, tarefas_por_lista, aberta_id):
    """Tarefas do Escritório com o nome, criadas desde DESDE, quando a tarefa aberta reconhecida é outra."""
    n = nome.strip().lower()
    return [t for t in tarefas_por_lista.get(ESC, []) if aberta_id and t.get("id") != aberta_id
            and (t.get("title") or "").strip().lower().startswith(n) and (t.get("createdDateTime") or "") >= DESDE]


def main(modo, ids):
    listas = {l["displayName"]: l["id"] for l in gc.list_lists()}
    tarefas = {nome: gc.list_tasks(lid) for nome, lid in listas.items()}
    for cid in ids:
        cli = (_rest("GET", f"/rest/v1/clientes?id=eq.{cid}&select=nome") or [{}])[0]
        if not cli.get("nome"):
            print(f"{cid[:8]}: cliente não encontrado")
            continue
        _, aberta, _ = _tarefa_aberta(_rest, gc, listas, cid)
        n = cli["nome"].strip().lower()
        for lista, ts in tarefas.items():
            for t in ts:
                if (t.get("title") or "").strip().lower().startswith(n):
                    print(f"{cid[:8]}: {lista[2:]} {t.get('createdDateTime', '')[:10]} {t.get('status')}"
                          + (" (aberta no CRM)" if t["id"] == aberta else ""))
        alvo = duplicadas(cli["nome"], tarefas, aberta)
        print(f"{cid[:8]}: {len(alvo)} duplicada(s) " + ", ".join(t["createdDateTime"][:16] + " " + t.get("status", "")
                                                          for t in alvo))
        if modo == "excluir":
            for t in alvo:
                gc._req("DELETE", f"/me/todo/lists/{listas[ESC]}/tasks/{t['id']}")
                print(f"{cid[:8]}: excluída")


if __name__ == "__main__":
    _t = {ESC: [{"title": "Cliente Teste #0", "createdDateTime": "2026-12-02T15", "id": "a"}]}
    assert duplicadas("Cliente Teste", _t, "b")[0]["id"] == "a"
    assert not duplicadas("Cliente Teste", _t, "a") and not duplicadas("Cliente Teste", _t, None)
    main(sys.argv[1], sys.argv[2].split(","))
