"""Primitivas compartilhadas pelos geradores do portal do cliente
(build_portal_listas.py e build_portal_escritorio.py).

Aqui vive tudo que os dois geradores precisam igual: a leitura do CRM (F1561,
em lugar do To Do), o parsing de CPF/DN, a quebra do corpo em blocos datados e a derivação da chave
de login hash(CPF|DN) e da chave que cifra a ficha — que TÊM de bater bit a
bit com docs/portal/app.js (PBKDF2-SHA256 + SHA-256, 16 bytes hex, salt/iter
de data/_meta.json; AES-256-GCM, ver F122).
"""
import re, os, sys, json, hmac, base64, hashlib, pathlib, datetime, urllib.request

DATA_DIR = pathlib.Path("docs/portal/data")
HOJE = datetime.date.today()


def digits(s):
    return re.sub(r"\D", "", s or "")


def dn_from_aniversario(items):
    """Item explicitamente rotulado 'Aniversário'/'nascimento': aceita qualquer
    ano plausivel (inclui menores de idade — casos BPC)."""
    for it in items:
        name = it.get("displayName", "")
        if re.search(r"anivers|nascime", name, re.I):
            m = re.search(r"\b(\d{2})[/.](\d{2})[/.](\d{4})\b", name)
            if m and 1900 <= int(m.group(3)) <= HOJE.year:
                return m.group(1) + m.group(2) + m.group(3)
    return None


def dn_from_items(items):
    """Extrai uma data de nascimento plausivel (1920-2012) de um checklist."""
    for it in items:
        m = re.search(r"\b(\d{2})[/.](\d{2})[/.](\d{4})\b", it.get("displayName", ""))
        if m and 1920 <= int(m.group(3)) <= 2012:
            return m.group(1) + m.group(2) + m.group(3)
    return None


def dn_from_body(body):
    m = re.search(r"\bDN[:\s]+(\d{2})[/.](\d{2})[/.](\d{4})\b", body or "", re.I)
    if m and 1920 <= int(m.group(3)) <= 2012:
        return m.group(1) + m.group(2) + m.group(3)
    return None


def cpf_from_task(title, items):
    for m in re.findall(r"(\d[\d.\-]{9,})", title or ""):
        if len(digits(m)) == 11:
            return digits(m)
    for it in items:
        if len(digits(it.get("displayName", ""))) == 11:
            return digits(it.get("displayName", ""))
    return None


def split_blocks(body):
    """Quebra o corpo em blocos datados. Retorna [(date, texto)] do mais novo
    ao mais antigo. Aceita DD.MM.AAAA e DD/MM/AAAA no inicio da linha."""
    body = (body or "").replace("\r\n", "\n")
    pat = re.compile(r"(?m)^\s*(\d{2})[./](\d{2})[./](\d{4})\s*[\(\):;.-]")
    marks = list(pat.finditer(body))
    blocks = []
    for i, m in enumerate(marks):
        d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
        try:
            dt = datetime.date(y, mo, d)
        except ValueError:
            continue
        end = marks[i + 1].start() if i + 1 < len(marks) else len(body)
        texto = body[m.end():end]
        blocks.append((dt, texto))
    blocks.sort(key=lambda x: x[0], reverse=True)
    return blocks


def gravar_json(path, dados):
    """Grava a ficha em UTF-8 e de forma ATÔMICA.

    [BUG 19.09.2026] `path.write_text(...)` sem encoding usa o padrão do
    sistema. No Windows isso é cp1252, que não sabe escrever o 🌻 do nome da
    lista: o Python ABRE o arquivo (esvaziando-o), estoura no emoji e a ficha
    do cliente fica com ZERO byte. Duas fichas foram zeradas assim.

    Por isso, duas regras aqui: encoding SEMPRE explícito, e a escrita vai num
    temporário ao lado, que só substitui o arquivo bom quando terminou inteira.
    Falha no meio do caminho não destrói mais a ficha que já estava publicada.
    """
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(path)


def _bits(cpf, dn, salt, iters):
    return hashlib.pbkdf2_hmac("sha256", (cpf + "|" + dn).encode(), salt.encode(), iters, dklen=32)


def derivar_hash(cpf, dn, salt, iters):
    return hashlib.sha256(_bits(cpf, dn, salt, iters)).digest()[:16].hex()


# ══════════════════════════════════════════════════════════════════════════
# F122 · A FICHA PUBLICADA É CIFRADA
#
# O repositório é público. O nome do arquivo derivado de CPF|DN só impedia
# adivinhar o endereço; quem listasse docs/portal/data lia nome, CPF, DN e a
# linha do tempo de todos os clientes. Agora o CONTEÚDO também depende de
# CPF|DN: do mesmo PBKDF2 saem dois valores independentes,
#   nome do arquivo = SHA-256(bits)[:16]            (como antes)
#   chave AES-256   = HMAC-SHA256(bits, ROTULO_CHAVE)
# e a ficha vai gravada como {"v":1,"iv":...,"ct":...} em AES-GCM, com o nome
# do arquivo como dado autenticado (a ficha não serve em outro endereço).
# docs/portal/app.js refaz a mesma conta no navegador e decifra lá.
# ══════════════════════════════════════════════════════════════════════════

ROTULO_CHAVE = b"portal-tercini-chave-v1"


def derivar(cpf, dn, salt, iters):
    """(nome do arquivo, chave AES) com um PBKDF2 só."""
    bits = _bits(cpf, dn, salt, iters)
    return (hashlib.sha256(bits).digest()[:16].hex(),
            hmac.new(bits, ROTULO_CHAVE, hashlib.sha256).digest())


def _aesgcm(chave):
    try:
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    except ImportError:
        raise SystemExit("Falta a biblioteca de cifra: rode  pip install cryptography")
    return AESGCM(chave)


def cifrar_ficha(ficha, chave, h):
    iv = os.urandom(12)
    ct = _aesgcm(chave).encrypt(iv, json.dumps(ficha, ensure_ascii=False).encode("utf-8"), h.encode())
    return {"v": 1, "iv": base64.b64encode(iv).decode(), "ct": base64.b64encode(ct).decode()}


def decifrar_ficha(dados, chave, h):
    """Aceita a ficha cifrada e, por compatibilidade, a ficha em claro antiga."""
    if "ct" not in dados:
        return dados
    pt = _aesgcm(chave).decrypt(base64.b64decode(dados["iv"]), base64.b64decode(dados["ct"]), h.encode())
    return json.loads(pt.decode("utf-8"))


def ler_ficha(path, chave, h):
    """Ficha decifrada, ou None se não existe. Ficha que existe e não se lê
    levanta ValueError: regravar por cima dela apagaria os processos curados."""
    if not path.exists():
        return None
    try:
        return decifrar_ficha(json.loads(path.read_text(encoding="utf-8")), chave, h)
    except SystemExit:
        raise
    except Exception as e:
        raise ValueError(f"ficha ilegível {path.name}: {type(e).__name__}") from e


def gravar_ficha(path, ficha, chave, h):
    gravar_json(path, cifrar_ficha(ficha, chave, h))


# ══════════════════════════════════════════════════════════════════════════
# F120 · A ETAPA DECLARADA NO CRM CHEGA AO PORTAL DO CLIENTE
#
# Até aqui a frase que o cliente lia era DEDUZIDA do último comentário do To
# Do. Quando o texto não era classificável sobrava "Em andamento", que não
# informa nada. O CRM passou a ter a ETAPA (casos.etapa, F119), que é o estado
# que o escritório DECLARA. É ela que responde à pergunta do cliente.
#
# REGRAS QUE ESTE BLOCO NÃO PODE QUEBRAR
# 1. SOMENTE LEITURA. Só emite GET, e só de duas colunas por tabela.
# 2. SÓ SAI O QUE ESTÁ NO CATÁLOGO. Etapa escrita à mão no CRM NÃO vai ao
#    portal, fica no CRM. Publicar texto livre sem revisão é o mesmo risco que
#    o is_internal() existe para impedir.
# 3. SEM BANCO, SEM ETAPA. Faltando SUPABASE_URL ou a chave, ou caindo a rede,
#    o gerador roda exatamente como antes. A etapa melhora o portal, não é
#    condição para ele existir.
# ══════════════════════════════════════════════════════════════════════════

# espelho do ETAPAS_POR_FASE de crm/fase2/app.html — ao acrescentar etapa lá,
# acrescente aqui, senão ela simplesmente não aparece para o cliente
# F236 · por fase: a etapa que ficou de uma fase anterior ("aguardando perícia"
# num caso que já está no Conselho) não é a situação atual e não sai
ETAPAS_POR_FASE = {
    "escritorio": {"em atendimento", "reunindo documentos", "análise de direito", "aguardando o cliente"},
    "inss": {"requerimento protocolado", "aguardando perícia", "perícia realizada", "em exigência",
             "aguardando análise", "decidido"},
    "conselho": {"recurso protocolado", "aguardando distribuição", "em diligência", "em pauta", "julgado"},
    "judicial": {"ação distribuída", "aguardando citação", "contestação apresentada", "perícia designada",
                 "perícia realizada", "aguardando sentença", "sentença publicada", "em recurso"},
    "peticao_inicial": {"a redigir", "redigida", "a protocolar"},
    "pagamento": {"aguardando implantação", "benefício implantado", "aguardando RPV", "RPV expedida", "recebido"},
    "aposentadoria_futura": {"monitorando", "documentação em dia", "pronto para protocolar"},
}
ETAPAS_PUBLICAS = set().union(*ETAPAS_POR_FASE.values())

# F1561 · a lista do portal em que cada fase entra (a fase "outro" usa a do caso)
LISTA_DA_FASE = {"escritorio": "🙋 Escritório", "inss": "🌻 INSS", "conselho": "🖥 Conselho de Recursos", "judicial": "👪 Judicial"}


def lista_do_caso(k):
    # a fase manda: o caso que voltou ao Escritório pode guardar a lista antiga em origem_lista
    return LISTA_DA_FASE.get(k.get("fase")) or k.get("mover_para") or k.get("origem_lista")


def fase_da_etapa(k):
    """F236 · a fase de que a etapa tem de ser. No prazo fatal (fase "outro") o
    caso continua sendo da lista de onde veio (ronda.prazo_de)."""
    fase = k.get("fase")
    if fase != "outro":
        return fase
    de = (k.get("ronda") or {}).get("prazo_de") or k.get("origem_lista") or ""
    for trecho, f in (("INSS", "inss"), ("Conselho", "conselho"), ("Judicial", "judicial"),
                      ("Peti", "peticao_inicial"), ("Escrit", "escritorio")):
        if trecho in de:
            return f
    return None


def etapa_publicavel(k):
    """F236 · a etapa só sai se for do catálogo, da fase em que o caso está (no
    Judicial também a da execução, que corre nos autos) e se o CRM não a marcou
    como desatualizada: casos.trilha.velha guarda a etapa que um fato oficial
    mais novo contradiz (a sentença depois de "perícia realizada"). A marca vale
    só enquanto a etapa for a mesma: o escritório aceitou outra, ela sai."""
    etapa = (k.get("etapa") or "").strip()
    fase = fase_da_etapa(k)
    validas = ETAPAS_POR_FASE.get(fase, set()) | (ETAPAS_POR_FASE["pagamento"] if fase == "judicial" else set())
    trilha = k.get("trilha") if isinstance(k.get("trilha"), dict) else {}
    velha = trilha.get("velha") if isinstance(trilha.get("velha"), dict) else {}
    if etapa not in ETAPAS_PUBLICAS or etapa not in validas or velha.get("etapa") == etapa:
        return None
    return etapa


def _supa_pagina(url, chave, caminho, pagina=1000):
    """GET paginado no PostgREST. Devolve a lista inteira."""
    fora, inicio = [], 0
    while True:
        alvo = f"{url}{caminho}&limit={pagina}&offset={inicio}"
        req = urllib.request.Request(alvo, headers={
            "apikey": chave, "Authorization": "Bearer " + chave})
        with urllib.request.urlopen(req, timeout=60) as r:
            lote = json.loads(r.read() or b"[]")
        fora.extend(lote)
        if len(lote) < pagina:
            return fora
        inicio += pagina


def do_caso(k):
    """{"etapa", "fila", "fila_em"}: o que o CRM declara de um caso, para o portal.

    ETAPA é o estado que o escritório DECLARA, e só sai se estiver no catálogo.
    FILA é a posição do processo na ordem de julgamento do TRF3 (F121), lida do
    painel público e gravada em casos.trf3. É número, não texto livre, e por
    isso não passa pelo catálogo — mas só vale para caso na fase judicial."""
    fora = {}
    etapa = etapa_publicavel(k)     # F236 · catálogo, fase atual e não desatualizada
    if etapa:
        fora["etapa"] = etapa
    t = k.get("trf3") or {}
    # o painel cobre a 3ª Região inteira, vara e JEF de primeiro grau
    # inclusive, e a fila de cada um é fila de julgamento do seu órgão
    # F236 · no prazo fatal (fase "outro") vindo do Judicial, a fila continua valendo
    if fase_da_etapa(k) == "judicial" and isinstance(t, dict) and t.get("ordem"):
        fora["fila"] = f"{t['ordem']}º de {t['total']}" if t.get("total") else f"{t['ordem']}º"
        if t.get("consultado_em"):
            fora["fila_em"] = _br(t["consultado_em"])
    return fora


def coletar_crm():
    """F1561 · (cpf → DN, casos) lidos do CRM, em lugar das tarefas do To Do, que
    para de ser alimentado em 03/01/2027. Cada caso aberto previdenciário (F615)
    sai como {"cpf", "nome", "lista", "body", "crm", "pericia"}, com o corpo no
    formato que split_blocks lê e o caso de anotação mais recente primeiro.

    As anotações são as que a tarefa do To Do tinha: as de lá e as do CRM que
    uma pessoa escreveu (ao_todo). As automáticas e as do colaborador Claude são
    controle interno ou análise, e não marco do processo. A perícia não vem do
    texto: é a que o escritório conferiu e ligou na tela Perícias.

    Sem banco, ou com leitura que falha, para: ficha pela metade não se publica."""
    url = (os.environ.get("SUPABASE_URL") or "").strip().rstrip("/")
    chave = (os.environ.get("SUPABASE_SERVICE_KEY") or "").strip()
    if not url or not chave:
        raise SystemExit("Faltam SUPABASE_URL e SUPABASE_SERVICE_KEY: o portal é gerado a partir do CRM.")

    def le(caminho):
        return _supa_pagina(url, chave, "/rest/v1/" + caminho)

    fases = ",".join([*LISTA_DA_FASE, "outro"])
    clientes = {c["id"]: c for c in le("clientes?select=id,cpf,nome,dn,campos&cpf=not.is.null&order=id")
                if not any((c.get("campos") or {}).get(x) for x in ("excluido", "nao_cliente", "fundido_para"))}
    casos = le("casos?select=id,cliente_id,etapa,fase,mover_para,origem_lista,trf3,trilha,ronda,area"
               f"&fase=in.({fases})&excluido=is.null&order=id")
    notas = le("andamentos?select=id,caso_id,criado_em,texto,autor:colaboradores!andamentos_autor_id_fkey(papel),"
               f"casos!andamentos_caso_id_fkey!inner(fase)&casos.fase=in.({fases})"
               "&or=(origem.eq.todo,and(origem.eq.app,ao_todo.is.true))&excluir=not.is.true&order=id")
    avisos = le("pericia_avisos?select=data_aprovada,evento:eventos!inner(caso_id,tipo,data_hora,status)"
                "&ligado=is.true&order=evento_id")
    do_caso_notas, pericias = {}, {}
    for a in notas:
        if (a.get("autor") or {}).get("papel") != "assistente_ia":
            do_caso_notas.setdefault(a["caso_id"], []).append(a)
    for p in avisos:
        e = p["evento"]
        # a data mudada depois do Ligar derruba a aprovação (F549)
        if e["status"] == "agendada" and p["data_aprovada"] == e["data_hora"] and _brasilia(e["data_hora"]).date() >= HOJE:
            pericias.setdefault(e["caso_id"], []).append((_brasilia(e["data_hora"]), e["tipo"]))
    cpf2dn, saida = {}, []
    for k in casos:
        c, lista = clientes.get(k["cliente_id"]), lista_do_caso(k)
        cpf = digits((c or {}).get("cpf"))
        if len(cpf) != 11 or not lista or (k.get("area") or "previdenciaria") != "previdenciaria":
            continue
        dn = digits(c.get("dn"))
        if len(dn) == 8:      # o CRM guarda DDMMAAAA e, em parte dos cadastros, AAAA-MM-DD
            cpf2dn[cpf] = dn[6:] + dn[4:6] + dn[:4] if c["dn"][4:5] == "-" else dn
        ns = sorted(do_caso_notas.get(k["id"], []), key=lambda a: a["criado_em"], reverse=True)
        saida.append({"cpf": cpf, "nome": (c.get("nome") or "").strip(), "lista": lista, "crm": do_caso(k),
                      "pericia": min(pericias.get(k["id"], []), default=None),
                      "recente": ns[0]["criado_em"] if ns else "",
                      "body": "\n".join(f"{_brasilia(a['criado_em']):%d.%m.%Y}: {_um_bloco(a.get('texto'))}" for a in ns)})
    saida.sort(key=lambda x: x["recente"], reverse=True)
    return cpf2dn, saida


def prioridade_do_caso(c):
    """Um processo por lista na ficha: o caso da perícia mais próxima e, sem ela, o de anotação mais
    recente (a ordem de coletar_crm). Etapa, andamentos e perícia saem do mesmo caso."""
    return (0, c["pericia"][0]) if c["pericia"] else (1,)


def so_conferir():
    """--conferir na linha de comando. Outra palavra para: digitada errado, gravaria."""
    if set(sys.argv[1:]) - {"--conferir"}:
        raise SystemExit("Uso: python3 build_portal_*.py [--conferir]")
    return "--conferir" in sys.argv


def _brasilia(ts):
    """O carimbo do banco no horário de Brasília (UTC-3, sem horário de verão desde 2019)."""
    return (datetime.datetime.fromisoformat(ts.replace("Z", "+00:00")).astimezone(datetime.timezone.utc)
            - datetime.timedelta(hours=3))


def _um_bloco(texto):
    """Uma anotação é um marco só: a data que abre linha dentro dela é citação
    (outro processo, prazo futuro), e não outro andamento do caso."""
    return re.sub(r"(?m)^(?=\s*\d{2}[./]\d{2}[./]\d{4})", "· ", texto or "")


def _br(iso):
    s = str(iso or "")[:10]
    return f"{s[8:10]}/{s[5:7]}/{s[:4]}" if len(s) == 10 else ""


def frase_da_etapa(etapa):
    """A etapa como o cliente lê: a mesma palavra do escritório, com inicial
    maiúscula. Nada de reescrever — quem escolhe o que dizer é o advogado."""
    e = (etapa or "").strip()
    return (e[0].upper() + e[1:]) if e else ""
