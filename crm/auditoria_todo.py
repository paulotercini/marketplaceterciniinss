"""E4 · Auditoria To Do × CRM (29.09.2026).

Compara a leitura do To Do desta rodada (crm/data/crm.json, saída do
sync_todo.py) com o que o CRM tem, lista por lista e cliente por cliente, e
grava cada diferença em `todo_auditoria` e o resumo em config_app
(chave auditoria_todo). Roda na rodada das 06h50 e pelo botão do CRM:

    python3 crm/auditoria_todo.py        # exige SUPABASE_URL e SUPABASE_SERVICE_KEY

A régua é o próprio migrar.py: o que o mapear() produz a partir do To Do é o
que o CRM deveria ter. O banco manda só o necessário (crm_auditoria_extrato,
em crm/fase2/schema_auditoria.sql), com marcas de 10 caracteres no lugar dos
textos. O repositório é público: o log desta auditoria tem só números.
"""
import collections, datetime, hashlib, json, os, pathlib, sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "crm" / "fase2"))
import migrar  # noqa: E402

ENTRADA = RAIZ / "crm" / "data" / "crm.json"
SO_CRM = "(só no CRM)"
# listas cujas tarefas novas o migrar.py não transforma em caso, por regra
SEM_CASO_POR_REGRA = {"💵 Pagamentos", "🙋 Escritório"}


def marca(dia, texto):
    """A mesma marca do banco: md5 de 'AAAA-MM-DD|texto', 10 caracteres."""
    return hashlib.md5(f"{dia}|{texto}".encode()).hexdigest()[:10]


def marca_titulo(titulo):
    return hashlib.md5((titulo or "").encode()).hexdigest()[:10]


def comparar(dados, ext):
    """(crm.json, extrato do banco) -> (linhas de diferença, resumo). Sem rede."""
    mapa = migrar.mapear(dados)
    linhas = []
    resumo = {"listas": {}, "tipos": collections.Counter(),
              "fora_do_crm": dict(mapa.get("pulados") or {}),
              "planejado": {"todo_com_data": 0, "crm_mesma_data": 0}}

    def lista_de(nome):
        return resumo["listas"].setdefault(nome, {"abertas": 0, "com_data": 0,
                                                  "divergencias": 0, "tipos": {}})

    def diverge(lista, tipo, no_todo=None, no_crm=None, **ids):
        l = {"lista": lista, "tipo": tipo, "no_todo": None if no_todo is None else str(no_todo),
             "no_crm": None if no_crm is None else str(no_crm)}
        l.update({k: v for k, v in ids.items() if v})
        linhas.append(l)
        resumo["tipos"][tipo] += 1
        ls = lista_de(lista)
        ls["divergencias"] += tipo not in INFORMATIVOS   # F1284 · informativo não conta como diferença
        ls["tipos"][tipo] = ls["tipos"].get(tipo, 0) + 1

    # ── o que o banco tem ────────────────────────────────────────────────
    casos_banco = {}          # todo_task_id -> dict
    so_no_crm = []
    for kid, tid, cid, fase, origem, prazo, imp in ext.get("casos") or []:
        k = {"id": kid, "todo_task_id": tid, "cliente_id": cid, "fase": fase,
             "origem_lista": origem, "prazo": prazo, "importante": bool(imp)}
        if tid:
            casos_banco[tid] = k
        elif fase != "encerrado":
            so_no_crm.append(k)
    # F1281 · só a anotação nova do CRM (ao_todo, desde ANOTACOES_DESDE) ainda não levada ao To Do (Paulo, 14.12.2026)
    pendentes = collections.Counter(ext.get("anotacoes_pendentes") or [])
    subt = {k: v for k, v in (ext.get("subtarefas") or {}).items()}
    part = {i: (p, c) for i, p, c in ext.get("particulares") or []}
    parc = {i: (s, c) for i, s, c in ext.get("parcelas") or []}
    lemb_por_task, lemb_por_origem = {}, {}
    for lid, tid, prox, ativo, n_anot, origem, cid in ext.get("lembretes") or []:
        l = {"id": lid, "proximo_em": prox, "ativo": ativo, "n": n_anot, "cliente_id": cid}
        if tid:
            lemb_por_task[tid] = l
        if origem:
            lemb_por_origem[origem] = l
    clientes = set(ext.get("clientes") or [])
    fora = {cpf: cid for cpf, cid in ext.get("clientes_fora") or []}

    def cliente_no_crm(cpf):
        if not cpf:
            return None
        cid = fora.get(cpf) or migrar.uid("cliente", "cpf", cpf)
        return cid if cid in clientes else None

    tarefas = {t["id"]: t for t in dados.get("tarefas") or []}
    lidas = set(tarefas)

    # ── casos: uma tarefa das listas de casos = um caso ──────────────────
    subs = collections.defaultdict(dict)                     # id do mapa -> {marca: feito}
    for s in mapa.get("tarefas") or []:
        if s.get("caso_id"):
            subs[s["caso_id"]][marca_titulo(s["titulo"])] = bool(s.get("concluida"))

    for k in mapa.get("casos") or []:
        tid, lista = k["todo_task_id"], k["origem_lista"]
        tf = tarefas.get(tid) or {}
        aberta = k["fase"] != "encerrado"
        if aberta:
            lista_de(lista)["abertas"] += 1
            if tf.get("prazo"):
                lista_de(lista)["com_data"] += 1
                resumo["planejado"]["todo_com_data"] += 1
        b = casos_banco.get(tid)
        ids = {"todo_task_id": tid, "cliente_id": (b or {}).get("cliente_id") or cliente_no_crm(tf.get("cpf"))}
        if not b:
            if aberta:
                sem_nome = {} if ids["cliente_id"] else {"titulo": migrar.sem_cpf(tf.get("titulo"))}
                diverge(lista, "sem_caso_por_regra" if lista in SEM_CASO_POR_REGRA else "caso_ausente",
                        no_todo=tf.get("prazo"), **ids, **sem_nome)
            continue
        ids["caso_id"] = b["id"]
        if b["fase"] != k["fase"]:
            diverge(lista, "fase", no_todo=k["fase"], no_crm=b["fase"], **ids)
        if not aberta:
            continue                    # tarefa concluída: basta o caso encerrado
        if b["origem_lista"] != lista:
            diverge(lista, "lista", no_todo=lista, no_crm=b["origem_lista"], **ids)
        if (b["prazo"] or None) != (k["prazo"] or None):
            diverge(lista, "retorno", no_todo=k["prazo"], no_crm=b["prazo"], **ids)
        elif k["prazo"]:
            resumo["planejado"]["crm_mesma_data"] += 1
        if b["importante"] != bool(k["importante"]):
            diverge(lista, "importante", no_todo=k["importante"], no_crm=b["importante"], **ids)
        if pendentes.get(b["id"]):
            diverge(lista, "anotacoes", no_crm=pendentes[b["id"]], **ids,
                    detalhe=f"{pendentes[b['id']]} anotação(ões) nova(s) do CRM fora do To Do")
        # subtarefas do checklist (as que o migrar.py transforma em tarefa)
        s_crm = {}
        for h, feito in subt.get(b["id"]) or []:
            s_crm[h] = bool(feito) or s_crm.get(h, False)
        s_todo = subs.get(k["id"], {})
        faltam_s = [h for h in s_todo if h not in s_crm]
        marcacao = [h for h in s_todo if h in s_crm and s_crm[h] != s_todo[h]]
        if faltam_s or marcacao:
            diverge(lista, "subtarefas", no_todo=len(s_todo),
                    no_crm=sum(1 for h in s_todo if h in s_crm), **ids,
                    detalhe=f"faltam {len(faltam_s)} · marcação diferente {len(marcacao)}")

    # ── 💵 parcelas: cada item do checklist é uma parcela ────────────────
    do_todo = set()
    concluidas_abertas = 0
    task_do_caso = {k["id"]: k["todo_task_id"] for k in mapa.get("casos") or []}
    for p in mapa.get("pagamentos") or []:
        iid = p["todo_item_id"]
        do_todo.add(iid)
        tid = task_do_caso.get(p["caso_id"])
        tf = tarefas.get(tid) or {}
        if tf.get("concluida") and p["status"] == "aberto":
            concluidas_abertas += 1
        ids = {"todo_task_id": tid, "cliente_id": cliente_no_crm(tf.get("cpf"))}
        b = parc.get(iid)
        if not b:
            diverge("💵 Pagamentos", "parcela_ausente", no_todo=p["status"], **ids)
        elif b[0] != p["status"]:
            diverge("💵 Pagamentos", "parcela_situacao", no_todo=p["status"], no_crm=b[0], **ids)
    for iid, (status, cid) in parc.items():
        # F181 · "hon:<pré-caso>:<n>" são parcelas que o CRM lança sozinho
        # a partir dos honorários combinados na mesa: não vêm do To Do
        if iid not in do_todo and not str(iid).startswith("hon:"):
            diverge("💵 Pagamentos", "parcela_a_mais", no_crm=status, cliente_id=cid)
    resumo["parcelas_abertas_de_tarefa_concluida"] = concluidas_abertas

    # ── 🙏 lembretes: tarefa de Aposentadorias Futuras = lembrete ────────
    for l in mapa.get("lembretes") or []:
        tid = l["detalhes"]["todo_task_id"]
        tf = tarefas.get(tid) or {}
        lista = tf.get("lista") or "🙏 Aposentadorias Futuras"
        if l["ativo"]:
            lista_de(lista)["abertas"] += 1
            if l["proximo_em"]:
                lista_de(lista)["com_data"] += 1
                resumo["planejado"]["todo_com_data"] += 1
        ids = {"todo_task_id": tid, "cliente_id": cliente_no_crm(tf.get("cpf"))}
        b = lemb_por_task.get(tid)
        if not b:
            caso_antigo = (casos_banco.get(tid) or {}).get("id")
            if caso_antigo and caso_antigo in lemb_por_origem:
                continue                 # virou lembrete à mão no CRM: o CRM manda nele
            if l["ativo"]:
                sem_nome = {} if ids["cliente_id"] else {"titulo": migrar.sem_cpf(tf.get("titulo"))}
                diverge(lista, "lembrete_ausente", no_todo=l["proximo_em"], **ids, **sem_nome)
            continue
        ids.update(lembrete_id=b["id"], cliente_id=b["cliente_id"] or ids["cliente_id"])
        if bool(b["ativo"]) != bool(l["ativo"]):
            diverge(lista, "lembrete_ativo", no_todo=l["ativo"], no_crm=b["ativo"], **ids)
            continue                    # o resto só faz sentido com os dois ligados
        if not l["ativo"]:
            continue
        if (b["proximo_em"] or None) != (l["proximo_em"] or None):
            diverge(lista, "lembrete_data", no_todo=l["proximo_em"], no_crm=b["proximo_em"], **ids)
        elif l["proximo_em"]:
            resumo["planejado"]["crm_mesma_data"] += 1
        n_todo = len(l["detalhes"]["anotacoes"])
        if b["n"] != n_todo:
            diverge(lista, "lembrete_anotacoes", no_todo=n_todo, no_crm=b["n"], **ids)

    # ── tarefas particulares (lista "Tarefas" do To Do) ──────────────────
    for s in mapa.get("tarefas") or []:
        if not s.get("particular_de"):
            continue
        lista = migrar.LISTA_PARTICULAR
        if not s["concluida"]:
            lista_de(lista)["abertas"] += 1
            if s["prazo"]:
                lista_de(lista)["com_data"] += 1
                resumo["planejado"]["todo_com_data"] += 1
        b = part.get(s["id"])
        if not b:
            if not s["concluida"]:
                diverge(lista, "particular_ausente", no_todo=s["prazo"])
            continue
        if bool(b[1]) != bool(s["concluida"]):
            diverge(lista, "particular_concluida", no_todo=s["concluida"], no_crm=b[1])
        elif not s["concluida"]:
            if (b[0] or None) != (s["prazo"] or None):
                diverge(lista, "particular_data", no_todo=s["prazo"], no_crm=b[0])
            elif s["prazo"]:
                resumo["planejado"]["crm_mesma_data"] += 1

    # ── o que só o CRM tem ───────────────────────────────────────────────
    # F1285 (Paulo, 14.12.2026) · o To Do tem uma tarefa por cliente: pré-caso sem tarefa e caso extra de cliente
    # com outra tarefa aberta no To Do seguem listados, mas não são diferença
    precasos = set(ext.get("pre_casos") or [])
    com_tarefa = {k["cliente_id"] for tid, k in casos_banco.items()
                  if k["fase"] != "encerrado" and tid in tarefas and not tarefas[tid].get("concluida")}
    for k in so_no_crm:
        regra = k["id"] in precasos or k["cliente_id"] in com_tarefa
        diverge(k["origem_lista"] or SO_CRM, "so_no_crm_por_regra" if regra else "so_no_crm", no_crm=k["fase"],
                caso_id=k["id"], cliente_id=k["cliente_id"])
    for tid, k in casos_banco.items():
        if k["fase"] != "encerrado" and tid not in lidas:
            diverge(k["origem_lista"] or SO_CRM, "tarefa_sumiu", no_crm=k["fase"],
                    caso_id=k["id"], cliente_id=k["cliente_id"], todo_task_id=tid)

    resumo["tipos"] = dict(resumo["tipos"])
    resumo["total"] = sum(1 for l in linhas if l["tipo"] not in INFORMATIVOS)   # F1284 (Paulo, 14.12.2026)
    return linhas, resumo


def _rest(metodo, caminho, corpo=None, prefer=None):
    url = os.environ["SUPABASE_URL"].strip().rstrip("/")
    chave = os.environ["SUPABASE_SERVICE_KEY"].strip()
    return migrar._rest(url, chave, metodo, caminho, corpo, prefer)


ROTULOS = {   # os mesmos de TIPOS_AUDITORIA no CRM (00-inicio.js), em forma curta
    "caso_ausente": "tarefa sem caso no CRM", "fase": "concluída num e aberta no outro", "lista": "lista diferente",
    "retorno": "data diferente", "importante": "importância diferente", "anotacoes": "anotações diferentes",
    "subtarefas": "subtarefas diferentes", "parcela_ausente": "parcela ausente no CRM",
    "parcela_situacao": "parcela paga num e aberta no outro", "parcela_a_mais": "parcela a mais no CRM",
    "lembrete_ausente": "Aposentadoria Futura sem lembrete", "lembrete_ativo": "lembrete ligado num e desligado no outro",
    "lembrete_data": "data do lembrete diferente", "lembrete_anotacoes": "anotações do lembrete diferentes",
    "particular_ausente": "tarefa particular ausente", "particular_concluida": "tarefa particular concluída num só",
    "particular_data": "data da tarefa particular diferente", "so_no_crm": "caso aberto só no CRM", "so_no_crm_por_regra": "pré-caso ou caso extra do cliente só no CRM",
    "tarefa_sumiu": "tarefa que sumiu do To Do",
}
# parcela_a_mais: decisão do Paulo (10 e 11.12.2026), parcela que existe só no CRM fica no CRM e não é divergência
INFORMATIVOS = {"sem_caso_por_regra", "parcela_a_mais", "so_no_crm_por_regra"}


# F1072 · correção automática (decisão do Paulo, 05.12.2026: "Claude confere e corrige"), com as travas:
# nunca apaga; apenas data, lista e importância, que seguem o To Do; só a divergência que já estava igual na
# rodada anterior (o CRM não mexeu no campo desde então); no máximo 20 por rodada; cópia para Desfazer;
# simulação até CORRIGIR_DESDE.
CORRIGE = {"retorno": "prazo", "lista": "origem_lista", "importante": "importante"}
LIMITE = 20
# F1288 · TDO-01 (auditoria independente, 14.12.2026) · correção suspensa: a de 19/12 apagaria datas de retorno e estrelas
# criadas no CRM. Em seu lugar, a conciliação final de 31/12 (lote T2). None = apenas simulação.
CORRIGIR_DESDE = None
# F1281 · as anotações anteriores não vão ao To Do nem contam como diferença (decisão do Paulo, 10.12.2026)
ANOTACOES_DESDE = "2026-12-10T03:00:00Z"


def correcoes(linhas, anteriores):
    """Divergências corrigíveis e estáveis desde a rodada anterior: [(caso_id, campo, antes, depois)]."""
    vistas = {(a.get("caso_id"), a.get("tipo"), a.get("no_crm"), a.get("no_todo")) for a in anteriores or []}
    out = []
    for l in linhas:
        campo = CORRIGE.get(l["tipo"])
        if not campo or not l.get("caso_id") or (l["caso_id"], l["tipo"], l["no_crm"], l["no_todo"]) not in vistas:
            continue
        depois = l["no_todo"]
        if campo == "importante":
            depois = depois == "True"
            if not depois:
                continue   # TDO-01 · nunca apagar a estrela marcada no CRM
        elif not depois:
            continue   # nunca esvaziar a lista nem a data de retorno (TDO-01)
        out.append((l["caso_id"], campo, l["no_crm"], depois))
    return out


def historico(hist, dia, resumo, limite=30):
    """F1071 · uma linha por dia (a última rodada do dia vence), no máximo 30 dias."""
    hist = [h for h in (hist or []) if h.get("dia") != dia]
    hist.append({"dia": dia, "total": resumo["total"], "tipos": dict(resumo["tipos"])})
    return sorted(hist, key=lambda h: h["dia"])[-limite:]


def relatorio(resumo, hist):
    """F1071 · o texto da menção diária: total real, variação desde o dia anterior, tipos e listas que mais divergem."""
    real = {t: n for t, n in resumo["tipos"].items() if t not in INFORMATIVOS}
    total = sum(real.values())
    ant = next((h for h in reversed(hist[:-1])), None)
    var = ""
    if ant:
        d = total - sum(n for t, n in ant["tipos"].items() if t not in INFORMATIVOS)
        var = f" ({'+' if d > 0 else ''}{d} desde {ant['dia'][8:10]}/{ant['dia'][5:7]})" if d else " (sem variação)"
    if not total:
        return f"Auditoria To Do × CRM: nenhuma diferença{var}."
    tipos = "; ".join(f"{ROTULOS.get(t, t)}: {n}" for t, n in sorted(real.items(), key=lambda x: -x[1])[:5])
    listas = sorted(((l, v["divergencias"]) for l, v in resumo["listas"].items() if v["divergencias"]),
                    key=lambda x: -x[1])[:3]
    return (f"Auditoria To Do × CRM: {total} diferença(s){var}. {tipos}."
            + (f" Listas: {', '.join(f'{l} ({n})' for l, n in listas)}." if listas else "")
            + " Detalhe no menu da conta, Auditoria To Do.")


def claude_id(url, chave):
    for c in migrar._rest(url, chave, "GET", "/rest/v1/colaboradores?select=id,papel,ativo") or []:
        if c.get("ativo") and c.get("papel") == "assistente_ia":
            return c["id"]
    return migrar._paulo_id(url, chave)


def main():
    if not os.environ.get("SUPABASE_URL") or not os.environ.get("SUPABASE_SERVICE_KEY"):
        sys.exit("Defina SUPABASE_URL e SUPABASE_SERVICE_KEY.")
    dados = json.loads(ENTRADA.read_text(encoding="utf-8"))
    if len(dados.get("tarefas") or []) < 50:
        # leitura incompleta do To Do não pode virar "o CRM tem tudo a mais"
        sys.exit("leitura do To Do incompleta: auditoria não gravada")
    ext = _rest("POST", "/rest/v1/rpc/crm_auditoria_extrato", {})
    # a divergência precisa ter sido vista há 12 horas ou mais: tempo para a escrita do CRM chegar ao To Do
    limite_ant = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=12)).isoformat(timespec="seconds")
    ext["anotacoes_pendentes"] = [a["caso_id"] for a in _rest(
        "GET", "/rest/v1/andamentos?select=caso_id&ao_todo=eq.true&todo_sync=eq.false&excluir=eq.false"
               f"&criado_em=gte.{ANOTACOES_DESDE}&criado_em=lt.{limite_ant.replace('+', '%2B')}") or []]
    ext["pre_casos"] = [c["id"] for c in _rest(
        "GET", "/rest/v1/casos?select=id&pre_caso=is.true&todo_task_id=is.null&fase=neq.encerrado") or []]
    anteriores = _rest("GET", "/rest/v1/todo_auditoria?select=caso_id,tipo,no_crm,no_todo"
                       f"&tipo=in.(retorno,lista,importante)&rodada=lt.{limite_ant.replace('+', '%2B')}") or []
    linhas, resumo = comparar(dados, ext)
    rodada = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
    for l in linhas:
        l["rodada"] = rodada
    campos = ("rodada", "lista", "tipo", "todo_task_id", "caso_id", "cliente_id",
              "lembrete_id", "titulo", "detalhe", "no_todo", "no_crm")
    uniformes = [{c: l.get(c) for c in campos} for l in linhas]   # o PostgREST exige as mesmas chaves
    for i in range(0, len(uniformes), 500):
        _rest("POST", "/rest/v1/todo_auditoria", uniformes[i:i + 500], prefer="return=minimal")
    # só depois da nova gravada sai a anterior: o painel nunca fica vazio
    _rest("DELETE", f"/rest/v1/todo_auditoria?rodada=lt.{rodada.replace('+', '%2B')}", prefer="return=minimal")
    resumo["em"] = rodada
    # F1071 · histórico de 30 dias e menção diária ao Paulo (só na primeira rodada do dia; nada se corrige aqui)
    url, chave = os.environ["SUPABASE_URL"].strip(), os.environ["SUPABASE_SERVICE_KEY"].strip()
    dia = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date().isoformat()
    hist_ant = migrar._cfg_ler(url, chave, "auditoria_hist") or []
    primeira = not any(h.get("dia") == dia for h in hist_ant)
    hist = historico(hist_ant, dia, resumo)
    migrar._cfg_gravar(url, chave, "auditoria_hist", hist)
    cs = correcoes(linhas, anteriores)
    modo = "corrigir" if CORRIGIR_DESDE and dia >= CORRIGIR_DESDE else "simular"
    nota = ""
    if len(cs) > LIMITE and modo == "corrigir":
        nota = f" Correção suspensa: {len(cs)} itens passam do limite de {LIMITE} por rodada."
    elif cs and modo == "corrigir":
        for caso_id, campo, _a, depois in cs:
            _rest("PATCH", f"/rest/v1/casos?id=eq.{caso_id}", {campo: depois}, prefer="return=minimal")
        migrar._cfg_gravar(url, chave, "auditoria_desfazer", {"rodada": rodada, "itens": [
            {"caso_id": c, "campo": f, "antes": (a == "True") if f == "importante" else a} for c, f, a, _d in cs]})
        nota = f" Corrigidos {len(cs)} itens (data, lista ou importância pelo To Do), com Desfazer."
    elif cs:
        nota = (f" Simulação: {len(cs)} itens seriam corrigidos (correção suspensa; conciliação final em 31/12)."
                if not CORRIGIR_DESDE else
                f" Simulação: {len(cs)} itens seriam corrigidos (correção liga em {CORRIGIR_DESDE[8:]}/{CORRIGIR_DESDE[5:7]}).")
    travou = len(cs) > LIMITE and modo == "corrigir"
    resumo["correcao"] = {"modo": modo, "itens": len(cs), "limite": travou}
    print(f"  correção ({modo}): {len(cs)} item(ns)")
    if primeira or travou:
        # o relatório vai ao colaborador Claude; ao Paulo apenas quando o limite trava a correção
        para = migrar._paulo_id(url, chave) if travou else claude_id(url, chave)
        migrar._mencionar(url, chave, para, relatorio(resumo, hist) + nota)
    _rest("POST", "/rest/v1/config_app",
          [{"chave": "auditoria_todo", "valor": json.dumps(resumo, ensure_ascii=False)}],
          prefer="resolution=merge-duplicates,return=minimal")
    # repositório público: só números no log
    print(f"auditoria gravada: {resumo['total']} diferença(s)")
    for tipo, n in sorted(resumo["tipos"].items(), key=lambda x: -x[1]):
        print(f"  {tipo}: {n}")
    p = resumo["planejado"]
    print(f"  Planejado: {p['crm_mesma_data']} de {p['todo_com_data']} tarefas com data iguais no CRM")


if __name__ == "__main__":
    main()
