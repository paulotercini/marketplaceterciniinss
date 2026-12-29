"""F881 · Tarefas do caso (quadro do CRM) <-> Microsoft To Do, nos dois sentidos.

F984 · a tarefa marcada numa anotação (sem título) não vira tarefa própria: vai ao histórico da tarefa do caso e o
"Concluir em" passa à data aberta mais próxima (função historico).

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


# F984 · tarefa de anotação (titulo nulo) com data desde 01/12/2026 vai ao HISTÓRICO da tarefa do caso (linha no
# topo do corpo) e o "Concluir em" da tarefa do caso passa à data aberta mais próxima; não vira tarefa própria
ANOTACAO_DESDE = "2026-12-01"


def entra(sub):
    """Tarefa própria no To Do: apenas a do quadro (com título)."""
    return bool(sub.get("titulo"))


def data_mais_proxima(prazo, tarefas, hoje):
    """Menor data de tarefa de anotação aberta do caso, de hoje em diante. F1222 · o prazo do caso (a data antiga do
    To Do) só vale sem tarefa aberta: ao reagendar ou substituir, a data antiga sai e o To Do acompanha a nova."""
    ds = [t["lembrar_em"] for t in tarefas if t.get("lembrar_em") and not t.get("concluida_em") and not t.get("titulo")
          and t["lembrar_em"] >= max(hoje, ANOTACAO_DESDE)]
    return min(ds) if ds else (prazo if prazo and prazo >= hoje else None)


def prazos_do_crm(gc, listas, hoje):
    """F1214 · data do caso mudada no CRM (prazo diferente de todo_prazo, a data da última sincronia) vai ao "Concluir em"
    do To Do: remarcação no Planejado, Adicionar ao Meu Dia (prazo = hoje) e qualquer outra tela. A mudada no To Do iguala
    os dois antes (migrar.py), então não volta. Só data de hoje em diante: as divergências antigas ficam com o To Do."""
    casos = _rest("GET", f"/rest/v1/casos?todo_task_id=not.is.null&fase=neq.encerrado&prazo=gte.{hoje}"
                  "&select=id,prazo,todo_prazo,todo_task_id,origem_lista&limit=1000") or []
    r = collections.Counter()
    for k in [c for c in casos if c["prazo"] != c.get("todo_prazo")][:60]:   # por rodada: um engano não se espalha
        lid = listas.get(k.get("origem_lista"))
        try:
            if not lid:
                raise LookupError("lista não encontrada")
            if not k.get("todo_prazo") and data_no_todo(gc, lid, k["todo_task_id"]):   # F1564 · posta no To Do depois da última leitura: vale ela
                continue
            gc._req("PATCH", f"/me/todo/lists/{lid}/tasks/{k['todo_task_id']}", {"dueDateTime": _due(k["prazo"])})
            _rest("PATCH", f"/rest/v1/casos?id=eq.{k['id']}", {"todo_prazo": k["prazo"]}, prefer="return=minimal")
            r["prazo_do_crm_ao_todo"] += 1
        except Exception as e:  # noqa: BLE001  tarefa mudou de lista ou sumiu: a próxima rodada tenta de novo
            r["falhou_prazo_do_crm"] += 1
            print("falha ao levar a data do caso:", type(e).__name__)
    return r


def decidir_caso_lembrete(k, l, hoje):
    """Caso sem tarefa no To Do de cliente cuja tarefa está em Aposentadorias Futuras: quem cede a data. casos.todo_prazo
    guarda a data do lembrete na última conferência. "lembrete" = a data do caso vai ao lembrete (e dele ao To Do);
    "caso" = a do lembrete (To Do) vai ao caso; "marcar" = iguais, só anota; None = nada a fazer."""
    kp, kt, lp = k.get("prazo"), k.get("todo_prazo"), l.get("proximo_em")
    if kp == lp:
        return "marcar" if kt != lp else None
    crm_mudou, lembrete_mudou = kp != kt, kt is not None and lp != kt
    if crm_mudou and not lembrete_mudou:
        return "lembrete" if kp >= hoje else None      # data vencida não vai ao To Do
    return "caso" if lp else None                        # no conflito o To Do prevalece; data nunca é apagada


def caso_e_lembrete(hoje):
    """F1221 · a data do caso sem tarefa e a do lembrete do mesmo cliente passam a ser uma só. Antes, a data gravada no
    caso ficava ao lado da antiga do To Do (duas datas na ficha). Só cliente com um caso desses e um lembrete ligado."""
    casos = _rest("GET", "/rest/v1/casos?todo_task_id=is.null&fase=neq.encerrado&prazo=not.is.null"
                  "&select=id,cliente_id,prazo,todo_prazo&limit=1000") or []
    lembs = _rest("GET", "/rest/v1/lembretes?tipo=eq.aposentadoria_futura&ativo=eq.true&detalhes->>todo_task_id=not.is.null"
                  "&select=id,cliente_id,proximo_em&limit=2000") or []
    por_cliente = collections.Counter(c["cliente_id"] for c in casos)
    n_lemb = collections.Counter(l["cliente_id"] for l in lembs)
    lemb = {l["cliente_id"]: l for l in lembs if n_lemb[l["cliente_id"]] == 1}
    r = collections.Counter()
    for k in casos:
        l = lemb.get(k["cliente_id"])
        acao = decidir_caso_lembrete(k, l, hoje) if l and por_cliente[k["cliente_id"]] == 1 else None
        try:
            if acao == "lembrete":
                _rest("PATCH", f"/rest/v1/lembretes?id=eq.{l['id']}", {"proximo_em": k["prazo"]}, prefer="return=minimal")
                _rest("PATCH", f"/rest/v1/casos?id=eq.{k['id']}", {"todo_prazo": k["prazo"]}, prefer="return=minimal")
            elif acao == "caso":
                _rest("PATCH", f"/rest/v1/casos?id=eq.{k['id']}", {"prazo": l["proximo_em"], "todo_prazo": l["proximo_em"]},
                      prefer="return=minimal")
            elif acao == "marcar":
                _rest("PATCH", f"/rest/v1/casos?id=eq.{k['id']}", {"todo_prazo": l["proximo_em"]}, prefer="return=minimal")
            if acao:
                r["caso_lembrete_" + acao] += 1
        except Exception as e:  # noqa: BLE001  um caso não para os demais
            r["falhou_caso_lembrete"] += 1
            print("falha ao unir a data do caso à do lembrete:", type(e).__name__)
    return r


def lembretes_do_crm(gc, listas, hoje):
    """F1220 · data do lembrete (Aposentadorias Futuras) mudada no CRM vai ao "Concluir em" da tarefa, como prazos_do_crm
    faz com o caso; sem isso o To Do manteria a data antiga e a próxima leitura a mostraria ao lado da nova."""
    lid = listas.get("🙏 Aposentadorias Futuras") or listas.get("Aposentadorias Futuras")
    lembs = _rest("GET", f"/rest/v1/lembretes?tipo=eq.aposentadoria_futura&ativo=eq.true&proximo_em=gte.{hoje}"
                  "&select=id,proximo_em,todo_prazo,detalhes->>todo_task_id&limit=2000") or []
    r = collections.Counter()
    for l in [x for x in lembs if x.get("todo_task_id") and x["proximo_em"] != x.get("todo_prazo")][:60]:
        try:
            if not lid:
                raise LookupError("lista não encontrada")
            gc._req("PATCH", f"/me/todo/lists/{lid}/tasks/{l['todo_task_id']}", {"dueDateTime": _due(l["proximo_em"])})
            _rest("PATCH", f"/rest/v1/lembretes?id=eq.{l['id']}", {"todo_prazo": l["proximo_em"]}, prefer="return=minimal")
            r["lembrete_do_crm_ao_todo"] += 1
        except Exception as e:  # noqa: BLE001  tarefa mudou de lista ou sumiu: a próxima rodada tenta de novo
            r["falhou_lembrete_do_crm"] += 1
            print("falha ao levar a data do lembrete:", type(e).__name__)
    return r


def data_no_todo(gc, lid, tid):
    """O "Concluir em" que está agora na tarefa do To Do (casos.todo_prazo guarda o da última leitura)."""
    return ((gc.get_task(lid, tid).get("dueDateTime") or {}).get("dateTime") or "")[:10] or None


def guardar_data_do_todo(gc, lid, k, hoje):
    """F1564 · com o novo Anotar, a data que está apenas no To Do vira tarefa do CRM antes de dar lugar à de outra tarefa
    (perícia marcada, desfecho, conector: caminhos que não passam pelo Anotar). A que já foi tarefa não volta.
    None = a data foi trocada no To Do depois da última leitura: o caso espera a rodada seguinte, com a data nova já lida."""
    d = k.get("prazo")
    if not d or d < hoje or d != k.get("todo_prazo"):
        return False
    if _rest("GET", f"/rest/v1/andamento_tarefas?caso_id=eq.{k['id']}&titulo=is.null&or=(lembrar_em.eq.{d},todo_lembrar.eq.{d})&select=id&limit=1"):
        return False
    if [str(c.get("valor")) for c in _rest("GET", "/rest/v1/config_app?chave=eq.anotar_novo&select=valor") or []] != ["1"]:
        return False
    agora = data_no_todo(gc, lid, k["todo_task_id"])
    if agora != d:   # apagada no To Do: não volta
        return None if agora else False
    return bool(_rest("POST", "/rest/v1/rpc/todo_vira_tarefa", {"p_caso": k["id"], "p_data": d}))


def remarcadas(gc, listas, hoje):
    """Tarefa de anotação já levada ao To Do e remarcada no CRM (lembrar_em != todo_lembrar): o "Concluir em" da
    tarefa do caso passa à data aberta mais próxima. Sem isso a data mudada no Planejado do CRM nunca chegava ao To Do."""
    subs = _rest("GET", "/rest/v1/andamento_tarefas?titulo=is.null&concluida_em=is.null&todo_task_id=is.null"
                 "&todo_lembrar=not.is.null&lembrar_em=not.is.null&limit=500"
                 "&select=id,caso_id,lembrar_em,todo_lembrar,casos(id,prazo,todo_prazo,todo_task_id,origem_lista,fase)") or []
    r = collections.Counter()
    for s in [x for x in subs if x["lembrar_em"] != x["todo_lembrar"]]:
        k = s.get("casos") or {}
        lid, tid = listas.get(k.get("origem_lista")), k.get("todo_task_id")
        try:
            if lid and tid and k.get("fase") != "encerrado":
                virou = guardar_data_do_todo(gc, lid, k, hoje)
                if virou is None:
                    r["espera_a_data_do_todo"] += 1
                    continue
                r["data_do_todo_vira_tarefa"] += virou
                abertas = _rest("GET", f"/rest/v1/andamento_tarefas?caso_id=eq.{s['caso_id']}&select=lembrar_em,titulo,concluida_em") or []
                prazo = None if k.get("prazo") == s["todo_lembrar"] else k.get("prazo")   # o prazo era a data antiga
                perto = data_mais_proxima(prazo, abertas, hoje)
                if perto:
                    gc._req("PATCH", f"/me/todo/lists/{lid}/tasks/{tid}", {"dueDateTime": _due(perto)})
                    _rest("PATCH", f"/rest/v1/casos?id=eq.{s['caso_id']}", {"todo_prazo": perto, "prazo": perto},
                          prefer="return=minimal", origem="ponte")
                r["remarcada_no_todo"] += 1
            else:
                r["remarcada_sem_tarefa_no_todo"] += 1
            _rest("PATCH", f"/rest/v1/andamento_tarefas?id=eq.{s['id']}", {"todo_lembrar": s["lembrar_em"]},
                  prefer="return=minimal")
        except Exception as e:  # noqa: BLE001  uma falha não para as demais
            r["falhou_remarcar"] += 1
            print("falha ao remarcar:", type(e).__name__)
    return r


def seta(inis):
    """F1338 · as iniciais de quem faz a tarefa, para o histórico do To Do ("→ A, M"); sem ninguém, nada."""
    return f" → {', '.join(inis)}" if inis else ""


def historico(gc, listas, hoje):
    """F984 · leva ao histórico da tarefa do caso a anotação que marcou tarefa e acerta o "Concluir em"."""
    import escrever_todo as et
    novas = _rest("GET", "/rest/v1/andamento_tarefas?titulo=is.null&concluida_em=is.null&or=(todo_lembrar.is.null,todo_task_id.not.is.null)"
                  f"&lembrar_em=gte.{max(hoje, ANOTACAO_DESDE)}&limit=200"
                  "&select=id,caso_id,lembrar_em,todo_task_id,todo_list_id,colaborador_id,"
                  "andamentos(id,texto,criado_em,ao_todo,todo_sync,colaboradores!andamentos_autor_id_fkey(inicial)),"
                  "casos(id,prazo,todo_prazo,todo_task_id,origem_lista)") or []
    r = collections.Counter()
    vistas = set()
    # F1338 · quem faz cada tarefa (todas as linhas da mesma anotação e data), em iniciais: "Tarefa 18/12 → A, M: ..."
    cols = {c["id"]: c.get("inicial") for c in (_rest("GET", "/rest/v1/colaboradores?select=id,inicial") or []) if c.get("inicial")} if novas else {}
    quem = collections.defaultdict(list)
    for s in novas:
        a = s.get("andamentos") or {}
        ini = cols.get(s.get("colaborador_id"))
        if ini and ini not in quem[(a.get("id"), s.get("lembrar_em"))]:
            quem[(a.get("id"), s.get("lembrar_em"))].append(ini)
    for s in novas:
        k, a = s.get("casos") or {}, s.get("andamentos") or {}
        chave = (a.get("id"), s.get("lembrar_em")) if a.get("id") and not s.get("todo_task_id") else s["id"]
        if chave in vistas:   # F1107 · outra linha (outro atribuído) da mesma tarefa
            continue
        vistas.add(chave)
        try:
            if s.get("todo_task_id") and s.get("todo_list_id"):   # tarefa própria criada pela F983: sai do To Do
                gc._req("DELETE", f"/me/todo/lists/{s['todo_list_id']}/tasks/{s['todo_task_id']}")
                _rest("PATCH", f"/rest/v1/andamento_tarefas?id=eq.{s['id']}", {"todo_task_id": None, "todo_list_id": None, "todo_lembrar": None},
                      prefer="return=minimal")
                r["tarefa_propria_apagada"] += 1
            lid, tid = listas.get(k.get("origem_lista")), k.get("todo_task_id")
            if not (lid and tid):
                r["caso_sem_tarefa_no_todo"] += 1
                continue
            virou = guardar_data_do_todo(gc, lid, k, hoje)
            if virou is None:
                r["espera_a_data_do_todo"] += 1
                continue
            r["data_do_todo_vira_tarefa"] += virou
            corpo = (gc.get_task(lid, tid).get("body") or {}).get("content") or ""
            ini = (a.get("colaboradores") or {}).get("inicial")
            if a.get("id") and not a.get("todo_sync"):            # anotação ainda fora do To Do: entra com a data
                linha = et.formatar_bloco(a["criado_em"], ini, et.com_datas(a["texto"], [s]))
                _rest("PATCH", f"/rest/v1/andamentos?id=eq.{a['id']}", {"ao_todo": True, "todo_sync": True},
                      prefer="return=minimal")
            else:                                                  # já estava no histórico: acrescenta a data
                d = s["lembrar_em"]
                linha = et.formatar_bloco(datetime.date.today().isoformat(), ini,
                                          f"Tarefa {d[8:10]}/{d[5:7]}{seta(quem.get((a.get('id'), d)))}: " + re.sub(r"^[^\w\[]*(\[[^\]]*\]\s*)?", "", (a.get("texto") or "").splitlines()[0]))
            gc.update_task_body(lid, tid, et.juntar_ao_dia(corpo, linha))   # F1109
            abertas = _rest("GET", f"/rest/v1/andamento_tarefas?caso_id=eq.{s['caso_id']}&select=lembrar_em,titulo,concluida_em") or []
            perto = data_mais_proxima(k.get("prazo"), abertas, hoje)
            if perto:
                gc._req("PATCH", f"/me/todo/lists/{lid}/tasks/{tid}", {"dueDateTime": _due(perto)})
                # todo_prazo = a data gravada: a sincronização não a toma por mudança feita à mão no To Do.
                # F1222 · o prazo do caso vai junto: com a data antiga nele, prazos_do_crm a devolvia ao To Do
                _rest("PATCH", f"/rest/v1/casos?id=eq.{s['caso_id']}", {"todo_prazo": perto, "prazo": perto},
                      prefer="return=minimal", origem="ponte")
            # F1107 · a tarefa de vários atribuídos tem uma linha por pessoa: marca todas, para a anotação entrar uma vez só
            alvo = (f"andamento_id=eq.{a['id']}&lembrar_em=eq.{s['lembrar_em']}&todo_lembrar=is.null&todo_task_id=is.null"
                    if a.get("id") else f"id=eq.{s['id']}")
            _rest("PATCH", f"/rest/v1/andamento_tarefas?{alvo}", {"todo_lembrar": s["lembrar_em"]},
                  prefer="return=minimal")
            r["levada_ao_historico"] += 1
        except Exception as e:  # noqa: BLE001  uma falha não para as demais
            r["falhou_historico"] += 1
            print("falha no histórico:", type(e).__name__)
    return r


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


def _rest(metodo, caminho, corpo=None, prefer=None, origem=None):
    url = os.environ["SUPABASE_URL"].rstrip("/") + caminho
    chave = os.environ["SUPABASE_SERVICE_KEY"]
    req = urllib.request.Request(
        url, data=json.dumps(corpo).encode() if corpo is not None else None, method=metodo,
        headers={"apikey": chave, **({"Authorization": f"Bearer {chave}"} if chave.startswith("eyJ") else {}),
                 "Content-Type": "application/json", **({"Prefer": prefer} if prefer else {}),
                 # F1338 · origem="ponte" apenas na data que a ponte calcula (historico, remarcadas): não é mudança feita no
                 # To Do, e o gatilho da F984 não conclui as tarefas vencidas por ela (a guarda do prazo fatal continua)
                 **({"x-crm-origem": origem} if origem else {})})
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
    listas = {l.get("displayName"): l["id"] for l in gc.list_lists()}
    r_hist = historico(gc, listas, datetime.date.today().isoformat())
    r_hist.update(remarcadas(gc, listas, datetime.date.today().isoformat()))
    r_hist.update(prazos_do_crm(gc, listas, datetime.date.today().isoformat()))
    r_hist.update(caso_e_lembrete(datetime.date.today().isoformat()))   # antes: o lembrete mudado aqui segue ao To Do
    r_hist.update(lembretes_do_crm(gc, listas, datetime.date.today().isoformat()))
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
    r.update(r_hist)
    for k, v in sorted(r.items()):
        print(f"{k}: {v}")


if __name__ == "__main__":
    main()
