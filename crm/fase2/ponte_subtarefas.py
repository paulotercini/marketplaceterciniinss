"""F881 · Tarefas do caso (quadro do CRM) <-> Microsoft To Do, nos dois sentidos.

A tarefa ou subtarefa do CRM que tem título e data vira tarefa própria na lista do caso, com título
"Cliente › providência", o "Concluir em" da data e, na última linha do corpo, a marca
"CRM · caso <8> · tarefa <8>" (a mesma da F878/F879; o To Do troca o id ao mudar de lista e mantém o corpo).

Cada rodada, antes do crawl:
- CRM sem tarefa no To Do -> cria;
- data mudada no CRM (lembrar_em != todo_lembrar) -> regrava o "Concluir em";
- concluída no CRM -> conclui no To Do;
- concluída no To Do -> conclui no CRM; data mudada no To Do -> regrava lembrar_em.
todo_lembrar guarda a data da última sincronia: é ele que diz qual dos lados mudou.
Desliga com ESCRITA_TODO=0 (mesma chave da F862). Log público: só contagens.
"""
import collections
import re, datetime, json, os, pathlib, sys, urllib.error, urllib.request

RAIZ = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ))


def marca(caso_id, tarefa_id):
    return f"CRM · caso {caso_id[:8]} · tarefa {tarefa_id[:8]}"


def texto_tarefa(sub):
    """Título da tarefa; a tarefa da anotação (titulo nulo) usa o texto da anotação sem o selo [PRAZO ...]."""
    if sub.get("titulo"):
        return sub["titulo"]
    t = ((sub.get("andamentos") or {}).get("texto") or "Tarefa do caso").splitlines()[0]
    t = re.sub(r"^[^\w\[]*(\[[^\]]*\]\s*)?", "", t).strip() or "Tarefa do caso"
    return t[:120]


# tarefa de anotação (titulo nulo) vai ao To Do a partir desta data; as antigas seguem só no Meu Dia
ANOTACAO_DESDE = "2026-12-01"


def entra(sub):
    return bool(sub.get("titulo") or sub.get("todo_task_id") or (sub.get("lembrar_em") or "") >= ANOTACAO_DESDE)


def titulo_todo(sub):
    nome = ((sub.get("casos") or {}).get("clientes") or {}).get("nome") or ""
    return f"{nome} › {texto_tarefa(sub)}" if nome else texto_tarefa(sub)


def decidir(sub, todo):
    """sub: linha de andamento_tarefas; todo: tarefa do Graph ou None (sem vínculo / sumiu).
    Devolve a ação: criar, data_todo, concluir_todo, concluir_crm, data_crm ou nada."""
    if not sub.get("todo_task_id"):
        return "criar" if sub.get("lembrar_em") and not sub.get("concluida_em") else "nada"
    if todo is None:
        return "nada"
    feito_todo = todo.get("status") == "completed"
    due_todo = ((todo.get("dueDateTime") or {}).get("dateTime") or "")[:10] or None
    if sub.get("concluida_em"):
        return "concluir_todo"   # idempotente; zera todo_lembrar e sai da fila
    if feito_todo:
        return "concluir_crm"
    if (sub.get("lembrar_em") or None) != (sub.get("todo_lembrar") or None):
        return "data_todo"
    if due_todo != (sub.get("todo_lembrar") or None):
        return "data_crm"
    return "nada"


def _rest(metodo, caminho, corpo=None, prefer=None):
    url = os.environ["SUPABASE_URL"].rstrip("/") + caminho
    chave = os.environ["SUPABASE_SERVICE_KEY"]
    req = urllib.request.Request(
        url, data=json.dumps(corpo).encode() if corpo is not None else None, method=metodo,
        headers={"apikey": chave, **({"Authorization": f"Bearer {chave}"} if chave.startswith("eyJ") else {}),
                 "Content-Type": "application/json", **({"Prefer": prefer} if prefer else {})})
    with urllib.request.urlopen(req, timeout=60) as r:
        raw = r.read()
        return json.loads(raw) if raw else None


def _due(d):
    return {"dateTime": f"{d}T00:00:00", "timeZone": "America/Sao_Paulo"}


def main():
    if os.environ.get("ESCRITA_TODO") == "0":
        print("ponte das subtarefas desligada (ESCRITA_TODO=0).")
        return
    import graph_client as gc
    subs = _rest("GET", "/rest/v1/andamento_tarefas?select=*,andamentos(texto),casos(id,origem_lista,clientes(nome))"
                 "&or=(and(todo_task_id.is.null,lembrar_em.not.is.null,concluida_em.is.null),"
                 "and(todo_task_id.not.is.null,concluida_em.is.null),and(todo_task_id.not.is.null,todo_lembrar.not.is.null))"
                 "&limit=500") or []
    subs = [x for x in subs if entra(x)]
    r = collections.Counter()
    agora = datetime.datetime.now(datetime.timezone.utc).isoformat()
    listas = {l.get("displayName"): l["id"] for l in gc.list_lists()} if subs else {}
    for s in subs:
        # casos.todo_list_id não é preenchido; a lista do caso vem pelo nome (origem_lista), como nas outras pontes
        lid = s.get("todo_list_id") or listas.get((s.get("casos") or {}).get("origem_lista"))
        if not lid:
            r["sem_lista_no_caso"] += 1
            continue
        todo = None
        if s.get("todo_task_id"):
            try:
                todo = gc.get_task(lid, s["todo_task_id"])
            except Exception:  # noqa: BLE001  mudou de lista ou foi apagada: a marca no corpo resolve depois
                r["tarefa_nao_achada"] += 1
        acao = decidir(s, todo)
        try:
            if acao == "criar":
                t = gc.create_task(lid, titulo_todo(s), body_content=marca(s["caso_id"], s["id"]),
                                   due_date_iso=f"{s['lembrar_em']}T00:00:00")
                _rest("PATCH", f"/rest/v1/andamento_tarefas?id=eq.{s['id']}",
                      {"todo_task_id": t["id"], "todo_list_id": lid, "todo_lembrar": s["lembrar_em"]},
                      prefer="return=minimal")
            elif acao == "data_todo":
                gc._req("PATCH", f"/me/todo/lists/{lid}/tasks/{s['todo_task_id']}",
                        {"dueDateTime": _due(s["lembrar_em"]) if s.get("lembrar_em") else None})
                _rest("PATCH", f"/rest/v1/andamento_tarefas?id=eq.{s['id']}", {"todo_lembrar": s.get("lembrar_em")},
                      prefer="return=minimal")
            elif acao == "concluir_todo":
                gc._req("PATCH", f"/me/todo/lists/{lid}/tasks/{s['todo_task_id']}", {"status": "completed"})
                _rest("PATCH", f"/rest/v1/andamento_tarefas?id=eq.{s['id']}", {"todo_lembrar": None},
                      prefer="return=minimal")
            elif acao == "concluir_crm":
                _rest("PATCH", f"/rest/v1/andamento_tarefas?id=eq.{s['id']}", {"concluida_em": agora, "todo_lembrar": None},
                      prefer="return=minimal")
            elif acao == "data_crm":
                d = ((todo.get("dueDateTime") or {}).get("dateTime") or "")[:10] or None
                _rest("PATCH", f"/rest/v1/andamento_tarefas?id=eq.{s['id']}", {"lembrar_em": d, "todo_lembrar": d},
                      prefer="return=minimal")
            r[acao] += 1
        except Exception as e:  # noqa: BLE001  uma falha não para as demais
            r["falhou"] += 1
            print("falha:", acao, type(e).__name__)
    for k, v in sorted(r.items()):
        print(f"{k}: {v}")


if __name__ == "__main__":
    main()
