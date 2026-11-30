"""Marca do caso no corpo da tarefa do To Do ("CRM · caso 1a2b3c4d").

Modo analisar (somente leitura, 30.11.2026, pedido do Paulo): cruza cada tarefa
aberta do To Do com os casos do CRM e conta os pontos de risco antes da marcação.
O log do GitHub é público: imprime apenas contagens e prefixos de id interno,
nunca nome, título ou CPF.

    python3 crm/fase2/marca_caso_todo.py analisar
    python3 crm/fase2/marca_caso_todo.py simular   # o que seria gravado, sem escrever

Marcas (decisão do Paulo, 30.11.2026), na última linha do corpo:
    CRM · caso 1a2b3c4d      tarefa de caso aberto (casos.id)
    CRM · tarefa 1a2b3c4d    tarefa pessoal (tarefas.id)
    CRM · lembrete 1a2b3c4d  Aposentadorias Futuras (lembretes.id)
"""
import collections, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from ponte_cards import RAIZ, _rest  # noqa: E402

sys.path.insert(0, str(RAIZ))
CPF = re.compile(r"\d{3}\.?\d{3}\.?\d{3}-?\d{2}")
MARCA = re.compile(r"CRM · (caso|tarefa|lembrete) [0-9a-f]{8}")


def casos_do_banco():
    out, pagina = [], 1000
    while True:
        lote = _rest("GET", f"/rest/v1/casos?select=id,cliente_id,todo_task_id,fase,origem_lista"
                            f"&order={ordem}&limit={pagina}&offset={len(out)}") or []
        out += lote
        if len(lote) < pagina:
            return out


def analisar(tarefas, casos):
    """tarefas: [(lista, tarefa do Graph)]; casos: linhas da tabela casos. Devolve o relatório em contagens."""
    r = collections.Counter()
    abertos = [k for k in casos if k.get("fase") != "encerrado"]
    por_tid = collections.defaultdict(list)
    for k in casos:
        if k.get("todo_task_id"):
            por_tid[k["todo_task_id"]].append(k)
    vivas = {t["id"]: (l, t) for l, t in tarefas}
    abertas = [(l, t) for l, t in tarefas if t.get("status") != "completed"]
    r["tarefas_abertas_to_do"] = len(abertas)
    for l, t in abertas:
        ks = por_tid.get(t["id"], [])
        corpo = (t.get("body") or {})
        if len(ks) == 1:
            r["abertas_ligadas_a_um_caso"] += 1
            k = ks[0]
            r["  dessas_caso_encerrado" if k.get("fase") == "encerrado" else "  dessas_caso_aberto"] += 1
            if k.get("fase") != "encerrado" and k.get("origem_lista") and k["origem_lista"] != l:
                r["  dessas_lista_diferente_no_crm"] += 1
        elif len(ks) > 1:
            r["abertas_ligadas_a_varios_casos"] += 1
        elif CPF.search(t.get("title") or ""):
            r["abertas_com_cpf_sem_caso"] += 1
        else:
            r["abertas_sem_cpf_sem_caso"] += 1
        if MARCA.search(corpo.get("content") or ""):
            r["ja_tem_marca"] += 1
        r[f"corpo_{(corpo.get('contentType') or 'vazio').lower()}"] += 1
    r["casos_abertos_crm"] = len(abertos)
    r["casos_abertos_sem_tarefa"] = sum(1 for k in abertos if not k.get("todo_task_id"))
    r["casos_abertos_tarefa_sumiu"] = sum(1 for k in abertos if k.get("todo_task_id") and k["todo_task_id"] not in vivas)
    r["casos_abertos_tarefa_concluida"] = sum(
        1 for k in abertos if k.get("todo_task_id") in vivas and vivas[k["todo_task_id"]][1].get("status") == "completed")
    por_cli = collections.defaultdict(list)
    for k in abertos:
        por_cli[k.get("cliente_id")].append(k)
    multi = {c: ks for c, ks in por_cli.items() if c and len(ks) > 1}
    r["clientes_com_2_ou_mais_casos"] = len(multi)
    r["casos_desses_clientes"] = sum(len(ks) for ks in multi.values())
    r["clientes_com_2_casos_na_mesma_lista"] = sum(
        1 for ks in multi.values() if len({k.get("origem_lista") for k in ks}) < len(ks))
    pref = collections.Counter(k["id"][:8] for k in casos)
    r["prefixos_repetidos_8"] = sum(1 for n in pref.values() if n > 1)
    return r


def _todos(caminho, ordem="id"):
    out, pagina = [], 1000
    while True:
        lote = _rest("GET", f"{caminho}&order={ordem}&limit={pagina}&offset={len(out)}") or []
        out += lote
        if len(lote) < pagina:
            return out


def marcas_planejadas(tarefas, casos, pessoais, lembretes, ligadas=None):
    """Para cada tarefa aberta, a marca que receberia, ou o motivo de ficar fora. Devolve ({task_id: marca}, Counter)."""
    caso_de = {k["todo_task_id"]: k for k in casos if k.get("todo_task_id") and k.get("fase") != "encerrado"}
    lemb_de = {(l.get("detalhes") or {}).get("todo_task_id"): l for l in lembretes}
    pess = {p["id"] for p in pessoais}
    from migrar import uid
    plano, r, fora = {}, collections.Counter(), []
    for _l, t in tarefas:
        if t.get("status") == "completed":
            continue
        tid, corpo = t["id"], ((t.get("body") or {}).get("content") or "")
        if MARCA.search(corpo):
            r["ja_marcada"] += 1
        elif tid in caso_de:
            plano[tid] = f"CRM · caso {caso_de[tid]['id'][:8]}"
        elif tid in lemb_de:
            plano[tid] = f"CRM · lembrete {lemb_de[tid]['id'][:8]}"
        elif tid in (ligadas or {}):  # ligada à mão a um caso aberto (todo_marca situacao=ligado_caso)
            plano[tid] = ligadas[tid]
        elif uid("tarefa", tid) in pess:
            plano[tid] = f"CRM · tarefa {uid('tarefa', tid)[:8]}"
        else:
            r["fora_sem_correspondente_no_crm"] += 1
            fora.append({"todo_task_id": tid, "lista": _l, "titulo": t.get("title"), "situacao": "sem_correspondente"})
    for m in plano.values():
        r["marca_" + m.split()[2]] += 1
    r["marcas_repetidas"] = len(plano) - len(set(plano.values()))
    return plano, r, fora


def com_marca(corpo, marca):
    """Marca na última linha do corpo; o texto existente fica intacto acima."""
    corpo = (corpo or "").rstrip()
    return f"{corpo}\n\n{marca}" if corpo else marca


def gravar(plano, info, lote):
    """Grava até `lote` marcas: cópia do corpo no banco antes, conferência depois. Só contagens no log."""
    import datetime
    import graph_client as gc
    r = collections.Counter()
    for tid, marca in list(plano.items())[:lote]:
        lid, lista, t = info[tid]
        corpo = (t.get("body") or {}).get("content") or ""
        _rest("POST", "/rest/v1/todo_marca", [{"todo_task_id": tid, "lista": lista, "titulo": t.get("title"),
              "situacao": "gravando", "marca": marca, "corpo_antes": corpo}],
              prefer="resolution=merge-duplicates,return=minimal")
        try:
            gc.update_task_body(lid, tid, com_marca(corpo, marca))
            ok = marca in ((gc.get_task(lid, tid).get("body") or {}).get("content") or "")
        except Exception as e:  # noqa: BLE001
            print("falha:", type(e).__name__)
            ok = False
        r["gravada" if ok else "falhou"] += 1
        _rest("PATCH", f"/rest/v1/todo_marca?todo_task_id=eq.{tid}",
              {"situacao": "gravada" if ok else "falhou",
               "gravado_em": datetime.datetime.now(datetime.timezone.utc).isoformat() if ok else None},
              prefer="return=minimal")
    r["restantes"] = max(len(plano) - lote, 0)
    return r


def main(modo):
    lote = int(modo.split(":")[1]) if modo.startswith("gravar:") else 60
    modo = modo.split(":")[0]
    if modo not in ("analisar", "simular", "gravar"):
        sys.exit("modo: analisar, simular ou gravar[:lote]")
    import graph_client as gc
    tarefas, por_lista, info = [], collections.Counter(), {}
    for l in gc.list_lists():
        for t in gc.list_tasks(l["id"]):
            tarefas.append((l["displayName"], t))
            info[t["id"]] = (l["id"], l["displayName"], t)
            if t.get("status") != "completed":
                por_lista[l["displayName"]] += 1
    if modo in ("simular", "gravar"):
        plano, r, fora = marcas_planejadas(tarefas, casos_do_banco(),
                                 _todos("/rest/v1/tarefas?select=id&caso_id=is.null"),
                                 _todos("/rest/v1/lembretes?select=id,detalhes&tipo=eq.aposentadoria_futura"),
                                 {x["todo_task_id"]: x["marca"] for x in _todos("/rest/v1/todo_marca?select=todo_task_id,marca&situacao=eq.ligado_caso", "todo_task_id")})
        if modo == "gravar":
            for k, v in sorted(gravar(plano, info, lote).items()):
                print(f"{k}: {v}")
            return
        # a lista nominal vai ao banco (privado), nunca ao log público
        _rest("DELETE", "/rest/v1/todo_marca?situacao=eq.sem_correspondente", prefer="return=minimal")
        if fora:
            _rest("POST", "/rest/v1/todo_marca", fora, prefer="resolution=merge-duplicates,return=minimal")
        for k, v in sorted(r.items()):
            print(f"{k}: {v}")
        return
    r = analisar(tarefas, casos_do_banco())
    for k, v in r.items():
        print(f"{k}: {v}")
    # só as listas de fase: nome de lista pessoal pode trazer nome de cliente, e o log é público
    from migrar import LISTA_FASE
    for nome, n in por_lista.most_common():
        if nome in LISTA_FASE:
            print(f"lista {nome}: {n}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "")
