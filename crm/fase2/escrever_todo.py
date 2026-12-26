"""Fase 2 — escrita de volta no To Do (banco -> Microsoft To Do).

Pega os andamentos criados no app (origem='app', todo_sync=false) e insere
no topo do corpo da tarefa correspondente do To Do, no formato de sempre:

    DD.MM.AAAA (X): texto

Assim, quem ainda trabalha no To Do continua vendo tudo. Rodar junto com o
ciclo de importação (na máquina que tem graph_tokens.json):

    python3 graph_refresh.py
    python3 crm/fase2/escrever_todo.py     # banco -> To Do
    python3 crm/sync_todo.py               # To Do -> crm/data/crm.json
    python3 crm/fase2/migrar.py            # crm/data/crm.json -> banco

Exige env SUPABASE_URL e SUPABASE_SERVICE_KEY. O anti-eco do migrar.py
garante que o texto replicado não volte duplicado na importação seguinte.
"""
import re, datetime, json, os, pathlib, sys, urllib.parse, urllib.request

RAIZ = pathlib.Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(RAIZ))


# fase do caso -> lista do To Do onde a tarefa deve nascer (inverso do migrar)
FASE_LISTA = {
    "escritorio": "🙋 Escritório",
    "inss": "🌻 INSS",
    "judicial": "👪 Judicial",
    "conselho": "🖥 Conselho de Recursos",
    "pagamento": "💵 Pagamentos",
    "aposentadoria_futura": "🙏 Aposentadorias Futuras",
    "peticao_inicial": "💡 Petições Iniciais",
    "outro": "🗓 Tarefas com Prazo",
}


def fase_para_lista(fase):
    return FASE_LISTA.get(fase, "🙋 Escritório")


def formatar_bloco(data_iso, inicial, texto):
    """'2026-08-02', 'P', 'Petição protocolada.' -> '02.08.2026 (P): Petição protocolada.'"""
    d = data_iso[:10]
    data = f"{d[8:10]}.{d[5:7]}.{d[0:4]}"
    autor = f" ({inicial})" if inicial else ""
    return f"{data}{autor}: {texto.strip()}"


def com_datas(texto, tarefas):
    """F984 · a anotação que marcou tarefa leva a data dela na mesma linha ("· tarefa 04/12")."""
    ds = sorted({t["lembrar_em"] for t in tarefas or [] if t.get("lembrar_em") and not t.get("titulo") and not t.get("concluida_em")})
    return texto.strip() + "".join(f" · tarefa {d[8:10]}/{d[5:7]}" for d in ds)


def prepend_corpo(corpo_atual, bloco):
    """Insere o bloco no topo, preservando o resto do corpo."""
    corpo_atual = (corpo_atual or "").strip("\n")
    return bloco + ("\n\n" + corpo_atual if corpo_atual else "")


RE_HISTORICO = re.compile(r"HISTÓRICO:\s*\n\s*—+[ \t]*\n?")


def juntar_ao_dia(corpo_atual, bloco):
    """Tarefa com modelo ("[TAREFA]: … HISTÓRICO: ———"): a fala entra logo abaixo do HISTÓRICO (F1119)."""
    m = RE_HISTORICO.search(corpo_atual or "")
    if m:
        return corpo_atual[:m.end()].rstrip("\n") + "\n" + _juntar(corpo_atual[m.end():], bloco)
    return _juntar(corpo_atual, bloco)


def _juntar(corpo_atual, bloco):
    """F1109 · conversa do dia (método do Paulo no To Do): se o bloco do topo já é de hoje, a fala entra
    no fim dele ("07.12.2026 (P): pergunta (A): resposta"); senão, bloco novo no topo."""
    corpo = (corpo_atual or "").strip("\n")
    data, fala = bloco[:10], bloco[10:]
    if not fala.startswith(" (") or not corpo.startswith(data + " ("):
        return prepend_corpo(corpo_atual, bloco)
    fim = corpo.find("\n\n")
    fim = len(corpo) if fim < 0 else fim
    return corpo[:fim].rstrip() + fala + corpo[fim:]


def tirar_bloco(corpo, bloco):
    """Retira a fala do corpo: o bloco inteiro, a fala de abertura (o dia fica com as seguintes) ou
    uma fala do meio do dia (F1109). Devolve o corpo igual quando não acha."""
    corpo = corpo or ""
    data, fala = bloco[:10], bloco[10:]
    if bloco + " (" in corpo:
        return corpo.replace(bloco + " (", data + " (", 1)
    if bloco in corpo:
        return corpo.replace(bloco, "", 1).replace("\n\n\n", "\n\n").strip("\n")
    if fala.startswith(" (") and fala in corpo:
        return corpo.replace(fala, "", 1)
    return corpo


def trocar_bloco(corpo, velho, novo):
    """Troca no corpo da tarefa o bloco da versão anterior pelo da editada (F544).
    Devolve None quando o bloco antigo não está lá (o To Do já foi mexido à mão)."""
    corpo = corpo or ""
    if velho in corpo:
        return corpo.replace(velho, novo, 1)
    if velho[10:].startswith(" (") and velho[10:] in corpo:   # F1109 · fala no meio do bloco do dia
        return corpo.replace(velho[10:], novo[10:], 1)
    return None


def _rest(metodo, caminho, corpo=None, prefer=None):
    url = os.environ["SUPABASE_URL"].rstrip("/") + caminho
    chave = os.environ["SUPABASE_SERVICE_KEY"]
    req = urllib.request.Request(
        url,
        data=json.dumps(corpo).encode() if corpo is not None else None,
        method=metodo,
        headers={"apikey": chave, "Authorization": f"Bearer {chave}",
                 "Content-Type": "application/json",
                 **({"Prefer": prefer} if prefer else {})},
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        raw = r.read()
        return json.loads(raw) if raw else None


def main():
    # TRAVA DELIBERADA: este é o ÚNICO script que escreve do CRM para o To Do,
    # e ele não roda sem ser mandado. Enquanto os dois sistemas convivem, o
    # sentido único (To Do -> CRM) é o seguro: um andamento replicado para lá
    # por engano vira texto no corpo de uma tarefa, e desfazer isso é edição
    # manual, tarefa por tarefa.
    #
    # Para ligar de novo, exporte ESCREVER_TODO=1 (ou crie a variável de
    # repositório de mesmo nome, que o workflow lê).
    modo = os.environ.get("ESCREVER_TODO")
    if modo == "anotacoes":
        if os.environ.get("MOVER_TODO") != "0":
            mover_listas()
        escrever_anotacoes()
        levar_transcricoes()
        return levar_notas_cliente()
    if modo != "1":
        print("escrita CRM -> To Do desligada (defina ESCREVER_TODO=1 para ligar). Nada foi enviado.")
        return
    if not os.environ.get("SUPABASE_URL") or not os.environ.get("SUPABASE_SERVICE_KEY"):
        sys.exit("Defina SUPABASE_URL e SUPABASE_SERVICE_KEY.")
    import graph_client

    listas_map = {l.get("displayName"): l["id"] for l in graph_client.list_lists()}

    # 1) clientes/casos criados no app ainda sem tarefa no To Do -> criar
    novos = _rest("GET", "/rest/v1/casos"
                         "?todo_task_id=is.null&fase=neq.encerrado"
                         "&select=id,titulo,fase,prazo,clientes(cpf)") or []
    criados = 0
    for k in novos:
        lista_nome = fase_para_lista(k["fase"])
        lista_id = listas_map.get(lista_nome)
        if not lista_id:
            continue
        # O CPF saiu do título do caso no CRM (20.09.2026), mas no TO DO ele é
        # o que amarra a tarefa ao cliente na importação seguinte. Então volta
        # aqui, e só aqui.
        cpf = ((k.get("clientes") or {}).get("cpf") or "").strip()
        titulo = k["titulo"] or ""
        if cpf and cpf not in titulo:
            titulo = f"{titulo} #{cpf}".strip()
        t = graph_client.create_task(
            lista_id, titulo,
            body_content="Criado pelo CRM.",
            due_date_iso=(k["prazo"] + "T12:00:00") if k.get("prazo") else None)
        _rest("PATCH", f"/rest/v1/casos?id=eq.{k['id']}",
              {"todo_task_id": t["id"], "origem_lista": lista_nome},
              prefer="return=minimal")
        criados += 1
    if criados:
        print(f"tarefas criadas no To Do para clientes novos: {criados}")

    # 1b) "Mover para…" pedido no app -> mover a tarefa de lista no To Do.
    mover_listas(gc=graph_client)

    # 1c) comentários apagados pelo autor no app -> tirar o bloco do To Do e sumir
    try:
        apagar = _rest("GET", "/rest/v1/andamentos?excluir=eq.true"
                              "&select=id,texto,todo_texto_antes,criado_em,"
                              "casos(todo_task_id,origem_lista),colaboradores!andamentos_autor_id_fkey(inicial)") or []
    except Exception:
        try:      # coluna todo_texto_antes ainda não criada (F544)
            apagar = _rest("GET", "/rest/v1/andamentos?excluir=eq.true"
                                  "&select=id,texto,criado_em,"
                                  "casos(todo_task_id,origem_lista),colaboradores!andamentos_autor_id_fkey(inicial)") or []
        except Exception:
            apagar = []      # coluna ainda não criada (schema antigo): nada a fazer
    removidos = 0
    for a in apagar:
        caso = a.get("casos") or {}
        task_id = caso.get("todo_task_id")
        lista_id = listas_map.get(caso.get("origem_lista"))
        try:
            if task_id and lista_id:
                atual = graph_client.get_task(lista_id, task_id)
                corpo = (atual.get("body") or {}).get("content") or ""
                bloco = formatar_bloco(a["criado_em"],
                                       (a.get("colaboradores") or {}).get("inicial"),
                                       a.get("todo_texto_antes") or a["texto"])
                novo = corpo.replace(bloco, "").replace("\n\n\n", "\n\n").strip("\n")
                if novo != corpo:
                    graph_client.update_task_body(lista_id, task_id, novo)
            _rest("DELETE", f"/rest/v1/andamentos?id=eq.{a['id']}")
            removidos += 1
        except Exception as e:      # não travar os demais
            print(f"  erro ao apagar comentário no To Do: {e}")
    if removidos:
        print(f"comentários apagados (app -> To Do): {removidos}")

    # 1d) F544 · comentários editados pelo autor no app -> trocar o bloco no To Do
    try:
        editar = _rest("GET", "/rest/v1/andamentos?todo_texto_antes=not.is.null&excluir=eq.false"
                              "&select=id,texto,todo_texto_antes,criado_em,"
                              "casos(todo_task_id,origem_lista),colaboradores!andamentos_autor_id_fkey(inicial)") or []
    except Exception:
        editar = []      # coluna ainda não criada: nada a fazer
    trocados = 0
    for a in editar:
        caso = a.get("casos") or {}
        task_id = caso.get("todo_task_id")
        lista_id = listas_map.get(caso.get("origem_lista"))
        ini = (a.get("colaboradores") or {}).get("inicial")
        try:
            if task_id and lista_id:
                atual = graph_client.get_task(lista_id, task_id)
                novo = trocar_bloco((atual.get("body") or {}).get("content"),
                                    formatar_bloco(a["criado_em"], ini, a["todo_texto_antes"]),
                                    formatar_bloco(a["criado_em"], ini, a["texto"]))
                if novo is not None:
                    graph_client.update_task_body(lista_id, task_id, novo)
            _rest("PATCH", f"/rest/v1/andamentos?id=eq.{a['id']}",
                  {"todo_texto_antes": None}, prefer="return=minimal")
            trocados += 1
        except Exception as e:      # não travar os demais
            print(f"  erro ao editar comentário no To Do: {e}")
    if trocados:
        print(f"comentários editados (app -> To Do): {trocados}")

    # 2) andamentos escritos no app -> topo do corpo da tarefa
    fila = _rest("GET", "/rest/v1/andamentos"
                        "?origem=eq.app&todo_sync=eq.false"
                        "&select=id,texto,criado_em,autor_id,"
                        "casos(todo_task_id,origem_lista),colaboradores!andamentos_autor_id_fkey(inicial)"
                        "&order=criado_em.asc")
    if not fila:
        print("nada a replicar.")
        return

    listas = listas_map
    ok = erros = sem_task = 0
    for a in fila:
        caso = a.get("casos") or {}
        task_id = caso.get("todo_task_id")
        lista_id = listas.get(caso.get("origem_lista"))
        if not task_id or not lista_id:
            sem_task += 1     # caso criado fora do To Do: nada a replicar
            _rest("PATCH", f"/rest/v1/andamentos?id=eq.{a['id']}",
                  {"todo_sync": True}, prefer="return=minimal")
            continue
        try:
            atual = graph_client.get_task(lista_id, task_id)
            bloco = formatar_bloco(a["criado_em"],
                                   (a.get("colaboradores") or {}).get("inicial"),
                                   a["texto"])
            graph_client.update_task_body(
                lista_id, task_id,
                prepend_corpo((atual.get("body") or {}).get("content"), bloco))
            _rest("PATCH", f"/rest/v1/andamentos?id=eq.{a['id']}",
                  {"todo_sync": True}, prefer="return=minimal")
            ok += 1
        except Exception as e:      # não travar a fila por uma tarefa com problema
            print(f"  erro em {task_id}: {e}")
            erros += 1
    print(f"replicados={ok} sem_tarefa_todo={sem_task} erros={erros}")


def mover_listas(rest=None, gc=None):
    """F1040 · "Mover para…" do CRM leva a tarefa à lista nova no To Do (ordem do Paulo de 03.12.2026:
    "Ligar apenas o mover"). Roda também no modo estreito; desliga com MOVER_TODO=0. Não cria tarefa
    para caso feito só no CRM. A sincronização reconhece a tarefa recriada pelo todo_task_id gravado aqui
    e pela marca "CRM · caso" que segue no corpo copiado."""
    rest = rest or _rest
    if gc is None:
        import graph_client as gc
    listas_map = {l.get("displayName"): l["id"] for l in gc.list_lists()}
    criar_pedidos(rest, gc, listas_map)
    # O Graph não tem endpoint de mover: recria a tarefa na lista nova
    # (título, corpo, prazo, importância e checklist) e apaga a antiga.
    movs = rest("GET", "/rest/v1/casos"
                        "?mover_para=not.is.null&fase=neq.encerrado&encerrado_em=is.null"
                        "&select=id,titulo,mover_para,origem_lista,todo_task_id"
                        f"&limit={LIMITE}") or []
    movidos = 0
    for k in movs:
        destino_id = listas_map.get(k["mover_para"])
        if not destino_id:
            print(f"  lista destino inexistente no To Do: {k['mover_para']}")
            continue
        origem_id = listas_map.get(k.get("origem_lista"))
        task_id = k.get("todo_task_id")
        if task_id and not origem_id:     # sem a lista de origem a tarefa não é achada; trocar só no banco a desfaria
            print(f"  lista de origem inexistente no To Do: {k.get('origem_lista')}")
            continue
        try:
            if task_id:
                antiga = gc.get_task(origem_id, task_id)
                nova = gc.create_task(
                    destino_id, antiga.get("title") or k["titulo"],
                    body_content=((antiga.get("body") or {}).get("content") or ""),
                    importance=antiga.get("importance") or "normal",
                    due_date_iso=((antiga.get("dueDateTime") or {}).get("dateTime")))
                itens = (gc._req(
                    "GET", f"/me/todo/lists/{origem_id}/tasks/{task_id}/checklistItems")
                    or {}).get("value", [])
                for it in itens:
                    gc._req(
                        "POST",
                        f"/me/todo/lists/{destino_id}/tasks/{nova['id']}/checklistItems",
                        {"displayName": it.get("displayName", ""),
                         "isChecked": bool(it.get("isChecked"))})
                gc._req("DELETE", f"/me/todo/lists/{origem_id}/tasks/{task_id}")
                rest("PATCH", f"/rest/v1/casos?id=eq.{k['id']}",
                      {"todo_task_id": nova["id"], "origem_lista": k["mover_para"],
                       "mover_para": None}, prefer="return=minimal")
            else:
                # caso ainda sem tarefa no To Do: basta trocar a lista de origem
                rest("PATCH", f"/rest/v1/casos?id=eq.{k['id']}",
                      {"origem_lista": k["mover_para"], "mover_para": None},
                      prefer="return=minimal")
            movidos += 1
        except Exception as e:      # não travar os demais por uma tarefa com problema
            print(f"  erro ao mover {k.get('titulo')!r}: {e}")
    if movidos:
        print(f"tarefas movidas de lista no To Do: {movidos}")
    return movidos


LIMITE = 60     # por rodada: um engano não se espalha pela lista inteira


def criar_pedidos(rest, gc, listas_map):
    """F1496 · o Criar no To Do da tela "Casos sem tarefa no To Do" (decisão do Paulo de 26.12.2026): o caso aberto
    sem tarefa ganha a tarefa na lista pedida (casos.criar_todo), com o nome e o CPF no título e a marca "CRM · caso"
    no corpo, que a importação seguinte usa para devolver a tarefa ao mesmo caso. Só o pedido feito por uma pessoa,
    caso a caso; o modo completo (ESCREVER_TODO = 1) segue desligado."""
    pedidos = rest("GET", "/rest/v1/casos?criar_todo=not.is.null&todo_task_id=is.null&fase=neq.encerrado"
                          f"&select=id,titulo,prazo,criar_todo,clientes(nome,cpf)&limit={LIMITE}") or []
    feitos = 0
    for k in pedidos:
        lista = (k.get("criar_todo") or {}).get("lista")
        lid = listas_map.get(lista)
        if not lid:
            print(f"  lista do pedido inexistente no To Do: {lista}")
            continue
        cli = k.get("clientes") or {}
        titulo = (cli.get("nome") or k.get("titulo") or "Cliente").strip()
        cpf = (cli.get("cpf") or "").strip()
        if cpf and cpf not in titulo:
            titulo = f"{titulo} #{cpf}"
        try:
            t = gc.create_task(lid, titulo, body_content=f"CRM · caso {k['id'][:8]}",
                               due_date_iso=(k["prazo"] + "T12:00:00") if k.get("prazo") else None)
            rest("PATCH", f"/rest/v1/casos?id=eq.{k['id']}",
                 {"todo_task_id": t["id"], "origem_lista": lista, "criar_todo": None}, prefer="return=minimal")
            feitos += 1
        except Exception as e:      # noqa: BLE001 — um pedido com problema não trava os demais
            print(f"  erro ao criar a tarefa de {k['id'][:8]}: {e}")
    if feitos:
        print(f"tarefas criadas no To Do a pedido do CRM: {feitos}")
    return feitos


def escrever_anotacoes(rest=None, gc=None):
    """F862 · o modo estreito (ordem do Paulo de 29.11.2026): só a anotação escrita por uma pessoa no CRM
    (andamentos.ao_todo) vai ao topo do corpo da tarefa, e só ela é retirada ou trocada quando o autor a apaga
    ou edita. Não cria tarefa, não move de lista e não apaga linha do banco (a anotação apagada fica em Apagadas).
    A data nova vai pela ponte_despacho.py."""
    rest = rest or _rest
    if not os.environ.get("SUPABASE_URL") or not os.environ.get("SUPABASE_SERVICE_KEY"):
        sys.exit("Defina SUPABASE_URL e SUPABASE_SERVICE_KEY.")
    sel = "&select=id,texto,todo_texto_antes,criado_em,casos(cliente_id,todo_task_id,origem_lista),andamento_tarefas(lembrar_em,titulo,concluida_em),colaboradores!andamentos_autor_id_fkey(inicial)"
    novas = rest("GET", "/rest/v1/andamentos?ao_todo=eq.true&todo_sync=eq.false&excluir=eq.false"
                        f"&order=criado_em.asc&limit={LIMITE}" + sel) or []
    apagadas = rest("GET", f"/rest/v1/andamentos?ao_todo=eq.true&todo_sync=eq.true&excluir=eq.true&limit={LIMITE}" + sel) or []
    editadas = rest("GET", "/rest/v1/andamentos?ao_todo=eq.true&todo_sync=eq.true&excluir=eq.false"
                           f"&todo_texto_antes=not.is.null&limit={LIMITE}" + sel) or []
    if not (novas or apagadas or editadas):
        print("anotações ao To Do: nada a levar.")
        return
    if gc is None:
        import graph_client as gc
    listas = {l.get("displayName"): l["id"] for l in gc.list_lists()}
    feito = {"novas": 0, "apagadas": 0, "editadas": 0, "sem_tarefa": 0, "erros": 0}

    def tarefa(a):
        c = a.get("casos") or {}
        tid, lid = c.get("todo_task_id"), listas.get(c.get("origem_lista"))
        if (not tid or not lid) and c.get("cliente_id"):   # F1032 · caso sem tarefa: vai à tarefa aberta do cliente
            lid, tid, _t = _tarefa_aberta(rest, gc, listas, c["cliente_id"])
        return tid, lid

    def bloco(a, texto):
        return formatar_bloco(a["criado_em"], (a.get("colaboradores") or {}).get("inicial"), texto)

    for grupo, a_fazer in (("novas", novas), ("apagadas", apagadas), ("editadas", editadas)):
        for a in a_fazer:
            tid, lid = tarefa(a)
            try:
                if not tid or not lid:
                    feito["sem_tarefa"] += 1
                    if grupo == "novas":   # caso sem tarefa no To Do: nada a replicar, não volta à fila
                        rest("PATCH", f"/rest/v1/andamentos?id=eq.{a['id']}", {"todo_sync": True}, prefer="return=minimal")
                    continue
                corpo = (gc.get_task(lid, tid).get("body") or {}).get("content") or ""
                if grupo == "novas":
                    gc.update_task_body(lid, tid, juntar_ao_dia(corpo, bloco(a, com_datas(a["texto"], a.get("andamento_tarefas")))))
                    muda = {"todo_sync": True, "todo_texto_antes": None}
                elif grupo == "apagadas":
                    novo = tirar_bloco(corpo, bloco(a, a.get("todo_texto_antes") or a["texto"]))
                    if novo != corpo:
                        gc.update_task_body(lid, tid, novo)
                    muda = {"todo_sync": False, "todo_texto_antes": None}   # restaurada, volta ao topo
                else:
                    novo = trocar_bloco(corpo, bloco(a, a["todo_texto_antes"]), bloco(a, a["texto"]))
                    if novo is not None:
                        gc.update_task_body(lid, tid, novo)
                    muda = {"todo_texto_antes": None}
                rest("PATCH", f"/rest/v1/andamentos?id=eq.{a['id']}", muda, prefer="return=minimal")
                feito[grupo] += 1
            except Exception as e:      # noqa: BLE001 — não travar a fila por uma tarefa com problema
                print(f"  erro em {tid}: {type(e).__name__}")
                feito["erros"] += 1
    print("anotações ao To Do: " + ", ".join(f"{k}={v}" for k, v in feito.items()))


def _cpf_fmt(cpf):
    """CPF do título "Nome #12345678901": apenas dígitos, como as tarefas do escritório (F1012)."""
    d = "".join(ch for ch in str(cpf or "") if ch.isdigit())
    return d if len(d) == 11 else ""


def _tarefa_aberta(rest, gc, listas, cliente_id):
    """F1012 · tarefa do To Do já aberta do cliente, em qualquer lista: caso aberto com tarefa (Escritório
    primeiro, depois o mais recente) e, sem caso, o lembrete ativo de Aposentadorias Futuras. Tarefa
    concluída ou apagada no To Do é pulada. Devolve (lista_id, tarefa_id, tarefa) ou (None, None, None)."""
    casos = rest("GET", f"/rest/v1/casos?cliente_id=eq.{cliente_id}&todo_task_id=not.is.null&fase=neq.encerrado"
                        "&encerrado_em=is.null&order=criado_em.desc&select=id,fase,todo_task_id,todo_list_id,origem_lista") or []
    casos.sort(key=lambda k: k.get("fase") != "escritorio")      # estável: mantém o mais recente primeiro
    cands = [(k.get("todo_list_id") or listas.get(k.get("origem_lista")), k["todo_task_id"]) for k in casos]
    lembs = rest("GET", f"/rest/v1/lembretes?cliente_id=eq.{cliente_id}&ativo=eq.true&select=detalhes") or []
    cands += [(listas.get(FASE_LISTA["aposentadoria_futura"]), (l.get("detalhes") or {}).get("todo_task_id"))
              for l in lembs]
    for lid, tid in cands:
        if not (lid and tid):
            continue
        try:
            t = gc.get_task(lid, tid)
        except Exception:           # noqa: BLE001 — apagada ou movida no To Do: tenta a próxima
            continue
        if t and t.get("status") != "completed":
            return lid, tid, t
    return None, None, None


def _criar_no_escritorio(rest, gc, lid_esc, cliente_id, c, bloco):
    """Cliente sem nenhuma tarefa aberta: cria "Nome #CPF" no Escritório e liga o pré-caso sem tarefa."""
    if not lid_esc:
        raise RuntimeError("lista Escritório não encontrada")
    pres = rest("GET", f"/rest/v1/casos?cliente_id=eq.{cliente_id}&fase=eq.escritorio"
                       "&todo_task_id=is.null&order=criado_em.desc&select=id") or []
    pre = pres[0] if pres else None
    titulo = (c.get("nome") or "Cliente") + (f" #{_cpf_fmt(c.get('cpf'))}" if _cpf_fmt(c.get("cpf")) else "")
    corpo = bloco + (f"\n\nCRM · caso {pre['id'][:8]}" if pre else "")
    nova = gc.create_task(lid_esc, titulo, corpo)
    if pre:
        rest("PATCH", f"/rest/v1/casos?id=eq.{pre['id']}", {"todo_task_id": nova["id"], "todo_list_id": lid_esc,
             "origem_lista": FASE_LISTA["escritorio"]}, prefer="return=minimal")


def levar_transcricoes(rest=None, gc=None):
    """F1003 · o resumo da gravação de atendimento de cliente sem caso (anexos.origem = 'transcricao', sem caso)
    vai ao To Do (decisão do Paulo, 02.12.2026). Com tarefa já aberta do cliente em qualquer lista, entra no
    topo dela (F1012); sem nenhuma, o CRM cria a tarefa "Nome #CPF" na lista Escritório com o resumo no corpo. Pré-caso sem tarefa
    recebe o id da nova tarefa e a marca "CRM · caso"; cliente sem pré-caso ganha o caso pela importação seguinte."""
    rest = rest or _rest
    fila = rest("GET", "/rest/v1/anexos?origem=eq.transcricao&caso_id=is.null&todo_sync=eq.false"
                       f"&order=criado_em.asc&limit={LIMITE}&select=id,criado_em,texto,cliente_id,"
                       "clientes(nome,cpf,campos),colaboradores!anexos_autor_id_fkey(inicial)") or []
    if not fila:
        print("transcrições ao To Do: nada a levar.")
        return
    if gc is None:
        import graph_client as gc
    listas = {l.get("displayName"): l["id"] for l in gc.list_lists()}
    lid_esc = listas.get(FASE_LISTA["escritorio"])
    feito = {"no_topo": 0, "criadas": 0, "erros": 0}
    for x in fila:
        c = x.get("clientes") or {}
        resumo = next((e.get("texto") for e in (c.get("campos") or {}).get("atendimento") or []
                       if any(str(n.get("id")) == x["id"] for n in e.get("anexos") or [])), None)
        resumo = resumo or (x.get("texto") or "").split("\n\n", 2)[-1][:1500]
        bloco = formatar_bloco(x["criado_em"], (x.get("colaboradores") or {}).get("inicial"), resumo)
        try:
            lid, tid, tarefa = _tarefa_aberta(rest, gc, listas, x["cliente_id"])
            if tarefa:
                corpo = (tarefa.get("body") or {}).get("content") or ""
                gc.update_task_body(lid, tid, prepend_corpo(corpo, bloco))
                feito["no_topo"] += 1
            else:
                _criar_no_escritorio(rest, gc, lid_esc, x["cliente_id"], c, bloco)
                feito["criadas"] += 1
            rest("PATCH", f"/rest/v1/anexos?id=eq.{x['id']}", {"todo_sync": True}, prefer="return=minimal")
        except Exception as e:      # noqa: BLE001 — uma tarefa com problema não trava a fila
            print(f"  erro na transcrição {x['id'][:8]}: {type(e).__name__}")
            feito["erros"] += 1
    print("transcrições ao To Do: " + ", ".join(f"{k}={v}" for k, v in feito.items()))


NOTAS_DESDE = "2026-12-02"     # F1032 · a regra vale a partir da F1000; notas anteriores ficam fora


def levar_notas_cliente(rest=None, gc=None):
    """F1032 · ordem do Paulo (03.12.2026): toda anotação de colaborador vai ao To Do. A anotação rápida feita
    na ficha sem escolher caso (campos.atendimento, origem 'rapida', sem gravação) entra no topo da tarefa
    aberta do cliente, ou cria "Nome #CPF" no Escritório; a ⭐ do cliente sem caso (campos.importante) vira
    importância alta na tarefa aberta. O que já foi levado fica em todo_notas_cliente (cliente_id, chave)."""
    rest = rest or _rest
    # shortcut: lê todo cliente com anotação rápida; se passar de algumas centenas, filtrar por data no banco
    clis = {c["id"]: c for c in (rest("GET", '/rest/v1/clientes?campos->atendimento=cs.' + urllib.parse.quote('[{"origem":"rapida"}]')
                                            + "&select=id,nome,cpf,campos") or [])}
    # a nota do atendimento do pré-caso (precaso_id, sem origem) também é de colaborador e ainda não tem caso com tarefa
    clis.update({c["id"]: c for c in (rest("GET", "/rest/v1/clientes?campos->>atendimento=like.*precaso_id*"
                                                 "&select=id,nome,cpf,campos") or [])})
    clis.update({c["id"]: c for c in (rest("GET", "/rest/v1/clientes?campos->>importante=eq.true"
                                                 "&select=id,nome,cpf,campos") or [])})
    feitos = {(r["cliente_id"], r["chave"]) for r in (rest("GET", "/rest/v1/todo_notas_cliente?select=cliente_id,chave") or [])}
    sem_estrela = [cid for cid, ch in feitos if ch == "importante" and cid not in clis]
    if sem_estrela:
        clis.update({c["id"]: c for c in (rest("GET", f"/rest/v1/clientes?id=in.({','.join(sem_estrela)})"
                                                     "&select=id,nome,cpf,campos") or [])})
    tarefas = []          # (cliente, chave, bloco ou None, importante ou None)
    for c in clis.values():
        campos = c.get("campos") or {}
        for e in campos.get("atendimento") or []:
            em = str(e.get("em") or "")
            try:    # a ficha grava em UTC; a data do bloco é a de Brasília
                dia = (datetime.datetime.fromisoformat(em.replace("Z", "+00:00")) - datetime.timedelta(hours=3)).date().isoformat()
            except ValueError:
                dia = em[:10]
            if ((e.get("origem") == "rapida" or e.get("precaso_id")) and not e.get("gravacao") and em >= NOTAS_DESDE
                    and (c["id"], f"nota:{em}") not in feitos and (e.get("texto") or "").strip()):
                autor = (e.get("quem") or "")[:1].upper() or None
                tarefas.append((c, f"nota:{em}", formatar_bloco(dia, autor, e["texto"].strip()), None))
        quer, tem = bool(campos.get("importante")), (c["id"], "importante") in feitos
        if quer != tem:
            tarefas.append((c, "importante", None, quer))
    if not tarefas:
        print("notas da ficha ao To Do: nada a levar.")
        return
    if gc is None:
        import graph_client as gc
    listas = {l.get("displayName"): l["id"] for l in gc.list_lists()}
    feito = {"no_topo": 0, "criadas": 0, "estrelas": 0, "sem_tarefa": 0, "erros": 0}
    for c, chave, bloco, imp in tarefas:
        try:
            lid, tid, tarefa = _tarefa_aberta(rest, gc, listas, c["id"])
            if bloco is not None:
                if tarefa:
                    gc.update_task_body(lid, tid, prepend_corpo((tarefa.get("body") or {}).get("content") or "", bloco))
                    feito["no_topo"] += 1
                else:
                    _criar_no_escritorio(rest, gc, listas.get(FASE_LISTA["escritorio"]), c["id"], c, bloco)
                    feito["criadas"] += 1
            elif not tarefa:
                feito["sem_tarefa"] += 1       # ⭐ sem tarefa aberta: tenta de novo quando houver
                continue
            else:
                gc._req("PATCH", f"/me/todo/lists/{lid}/tasks/{tid}", {"importance": "high" if imp else "normal"})
                feito["estrelas"] += 1
                if not imp:
                    rest("DELETE", f"/rest/v1/todo_notas_cliente?cliente_id=eq.{c['id']}&chave=eq.importante",
                         prefer="return=minimal")
                    continue
            rest("POST", "/rest/v1/todo_notas_cliente", {"cliente_id": c["id"], "chave": chave},
                 prefer="return=minimal,resolution=ignore-duplicates")
        except Exception as e:      # noqa: BLE001 — uma nota com problema não trava a fila
            print(f"  erro na nota do cliente {c['id'][:8]}: {type(e).__name__}")
            feito["erros"] += 1
    print("notas da ficha ao To Do: " + ", ".join(f"{k}={v}" for k, v in feito.items()))


if __name__ == "__main__":
    main()
