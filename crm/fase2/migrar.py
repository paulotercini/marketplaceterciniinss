"""Fase 2 — importação/sincronização To Do -> banco (Supabase/PostgreSQL).

Lê o espelho crm/data/crm.json (saída do crm/sync_todo.py) e faz UPSERT no
banco. É idempotente: todos os registros importados têm UUID determinístico
(UUID5 do conteúdo), então rodar de novo nunca duplica — é o caminho de ida
da "escrita dupla" (To Do -> banco); a volta é escrever_todo.py.

Modos:
    python3 crm/fase2/migrar.py                 # REST (Supabase) — exige env:
                                                #   SUPABASE_URL, SUPABASE_SERVICE_KEY
    python3 crm/fase2/migrar.py --sql saida.sql # gera SQL p/ psql (1ª carga, mais rápido)

Mapeamento (decisões de ago/2026):
  - Cada tarefa das listas do fluxo vira um CASO do cliente; a lista vira a
    fase. 💵 Pagamentos vira caso com fase='pagamento' DENTRO do cliente —
    a lista deixa de existir na tela.
  - Tarefa concluída no To Do -> fase='encerrado' (origem_lista preserva de onde veio).
  - Lista pessoal 'Tarefas' -> tarefas particulares do Paulo.
  - Outras listas: tarefa com CPF vira caso (fase='outro'); sem CPF vira tarefa particular do Paulo (F857).
  - Lista Marcos (F614): toda tarefa entra (fase='outro'); sem CPF, a ficha leva a nota 'falta_cpf'; sem CPF nem ficha pelo nome, só entra o título que parece pessoa (F614b).
  - Blocos `DD.MM.AAAA (X):` -> andamentos com autor; perícias/audiências -> eventos.
  - Anti-eco: blocos idênticos a andamentos criados no app (mesmo caso, dia e
    texto) são pulados, para a escrita dupla não duplicar.
"""
import argparse, collections, datetime, hashlib, json, os, pathlib, re, sys, unicodedata, urllib.parse, urllib.request, urllib.error, uuid

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ENTRADA = RAIZ / "data" / "crm.json"

sys.path.insert(0, str(RAIZ))
from sync_todo import falas_do_texto   # noqa: E402  F1109 · conversa do dia

# F1109 · a partir desta data o bloco do dia do To Do é UMA linha que cresce (id pelo dia, texto
# atualizado); antes dela fica o id pelo texto, para o histórico já importado não duplicar
CONVERSA_DESDE = "2026-12-08"
RE_SUFIXO_TAREFA = re.compile(r"(?: · tarefa \d{2}/\d{2})+\s*$")

NS = uuid.UUID("5f0aa3f0-90a1-4a4e-9e6b-7a2b1c3d4e5f")  # namespace fixo do CRM

LISTA_FASE = {
    "🙋 Escritório": "escritorio",
    "🌻 INSS": "inss",
    "👪 Judicial": "judicial",
    "🖥 Conselho de Recursos": "conselho",
    "💵 Pagamentos": "pagamento",
    "🙏 Aposentadorias Futuras": "aposentadoria_futura",
    "💡 Petições Iniciais": "peticao_inicial",
    "🗓 Tarefas com Prazo": "outro",
    # ── apelidos sem emoji ────────────────────────────────────────────────
    # O mapa casa a lista pelo nome EXATO. Existem na conta listas com nome
    # quase igual e sem emoji; a tarefa delas entrava com fase "outro" e
    # sumia de todas as listas da barra lateral. Eram 270 casos, 194 ativos.
    # F254 (22.10.2026): as listas "Escritório", "Petição Inicial", "Recurso Administrativo", "Impugnações" e "Audiências"
    # da conta são de MODELOS e roteiros de peça ("Impugnação ao Laudo Pericial", "Análise de PPP"), sem nenhum cliente:
    # saíram do mapa. Sem fase e sem CPF, a tarefa é pulada, e o caso que já estava no banco é encerrado pela faxina.
    "INSS": "inss",
    "Judicial": "judicial",
    "Conselho de Recursos": "conselho",
    "Pagamentos": "pagamento",
    "Aposentadorias Futuras": "aposentadoria_futura",
    "Petições Iniciais": "peticao_inicial",
    "Tarefas com Prazo": "outro",
}
LISTA_PARTICULAR = "Tarefas"        # lista pessoal do To Do -> tarefas do Paulo
# F857 · listas de modelos de peça (F254): sem cliente e sem tarefa pessoal, ficam fora
LISTAS_MODELO = {"Escritório", "Petição Inicial", "Recurso Administrativo", "Impugnações", "Audiências"}
DONO_PARTICULAR = "P"
DONO_MARCOS = "M"                   # F871 · tarefas pessoais da lista Marcos
TZ = "-03:00"                        # America/Sao_Paulo (sem DST desde 2019)
RE_PROTOCOLO = re.compile(r"protocolo\D{0,12}(\d{6,})", re.I)

# A senha padrão do escritório NUNCA vai no código (o repositório é público):
# vem do GitHub Secret SENHA_PADRAO_MEUINSS. Item de checklist "Padrão" no
# To Do significa que o cliente usa essa senha no Meu INSS.
SENHA_PADRAO = os.environ.get("SENHA_PADRAO_MEUINSS")

# "Solicitei os documentos: RG; CPF; comprovante" num andamento vira itens
# do Checklist de Documentos Solicitados do caso (inserção única: concluir
# no app não é desfeito pela sincronização seguinte)
RE_DOCS_SOLICITADOS = re.compile(
    r"(?:document\w+\s+solicitad\w+|solicitad\w+[^:\n]{0,40}document\w+|"
    r"solicitei[^:\n]{0,40}document\w+)[^:\n]*:\s*([^\n]+)", re.I)

RE_CPF_FMT = re.compile(r"\b(\d{3})\.?(\d{3})\.?(\d{3})-(\d{2})\b")
# telefone anotado no checklist ("16-99711 2233", "(16) 99711-2233") —
# o separador depois do DDD é obrigatório para não confundir com CPF/protocolo
RE_TEL_ITEM = re.compile(r"^\(?\d{2}\)?[\s.\-]+9?\s?\d{4}[.\-\s]?\d{4}$")
RE_RELACAO = re.compile(
    r"^(espos[ao]|marido|mulher|companheir[ao]|irm[ãa]o?|m[ãa]e|pai|filh[ao]|"
    r"amig[ao]|ti[ao]|sogr[ao]|cunhad[ao]|vizinh[ao]|nor[ao]|genro|net[ao]|"
    r"indicad[ao]\s+por|indica[çc][ãa]o(?:\s+d[eo])?)\b[:\s\-]*", re.I)


def _norm(s):
    return "".join(ch for ch in unicodedata.normalize("NFD", (s or "").lower())
                   if not unicodedata.combining(ch)).strip()


# F614 · a lista do Dr. Marcos (matérias não previdenciárias) casa pelo nome inteiro "Marcos", com ou sem emoji
def lista_marcos(lista):
    return re.sub(r"[^a-z]", "", _norm(lista)) == "marcos"


# F614b · o filtro "não é pessoa" da lista Clientes do CRM (RX_NAO_PESSOA de app.html, F254), mais verbos de tarefa
RE_NAO_PESSOA = re.compile(
    r"(^|[^a-z])(imprimir|icloud|agenda|agendar|protocolos?|analise|contratos?|documentos?|peticao|peticoes|replica|"
    r"ouvidoria|ver|ligar|comprar|conferencia|holerites|mascara|qrcode|procon|termo|medidas|anotacoes|doc|calculo|"
    r"embargos|incapacidade|deficiencia|atividades?|auxilio-acidente|impugnacao|md|digitalizar|processo|aviso|colocar|"
    r"comprovantes|ressonancia|cumprir|verificar|ultima|auditoria|esclarecimentos|estrategia|diagnostico|ruptura|"
    r"recurso|escolha|acerto|advogad[oa]|forum|depoente|laudo|pdfs?|adicionar|descobrir|redimensionar|e-?mail|"
    r"jurisprudencias?|procuracao|condominio|despejo|etiquetas|enviar|mandar|pagar|cobrar|falar|pedir|buscar|levar|"
    r"fazer|entregar|banco|pai|mae|tercini)([^a-z]|$)")


def parece_pessoa(titulo):
    """Nome e sobrenome, sem número nem palavra de tarefa: a tarefa sem CPF da lista Marcos só entra assim."""
    n = re.sub(r"[()\"'+,]", " ", _norm(titulo))
    return len(n.split()) >= 2 and not re.search(r"\d", n) and not RE_NAO_PESSOA.search(n)


# F296 · Onda E do fluxo do To Do (29.10.2026): a etapa da tarefa é a ficha do cliente. O NB vai ao caso, o parente com
# "#CPF" vira vínculo (e não o CPF do cliente), a senha do gov.br vai às credenciais, e o que não tem campo (CNPJ,
# e-mail, telefone com recado, a data provável da aposentadoria, o parente que não é cliente) vira nota da ficha
RE_NB_ITEM = re.compile(r"^(?:nb|n[º°.]?\s*(?:do\s+)?benef[ií]cio|benef[ií]cio)\b\s*[:\-nº°.]*\s*(\d[\d.\-/ ]{8,14}\d)\s*$", re.I)
RE_NB_FMT = re.compile(r"^\d{3}\.\d{3}\.\d{3}-\d$")
RE_CNPJ = re.compile(r"\b\d{2}\.?\d{3}\.?\d{3}/\d{4}-?\d{2}\b")
RE_GOV = re.compile(r"^(?:senha\s+(?:do\s+)?)?(?:gov\.?\s?br|meu\s*inss)\s*[:\-]\s*(\S+)\s*$", re.I)
RE_TEL_EM = re.compile(r"\(?\b\d{2}\)?[\s.\-]+9?\s?\d{4}[.\-\s]?\d{4}\b")
RE_EMAIL = re.compile(r"[\w.+\-]+@[\w\-]+\.[\w.\-]+")
RE_DATA_APOS = re.compile(r"aposent\w*.*?\b(\d{1,2}/\d{1,2}/\d{2,4}|\d{1,2}/\d{4})\b", re.I)


def _parece_data(dig):
    """Oito dígitos que formam uma data DDMMAAAA de 1900 a 2099 (o nascimento escrito sem barras)."""
    if len(dig) != 8:
        return False
    try:
        datetime.date(int(dig[4:]), int(dig[2:4]), int(dig[:2]))
    except ValueError:
        return False
    return 1900 <= int(dig[4:]) <= 2099


def classificar_item_checklist(txt, cpf_cliente=None):
    """O checklist do To Do é onde o escritório guarda dados soltos do cliente.
    Classifica cada item: ('senha_padrao'|'senha'|'cpf'|'telefone'|'protocolo'|
    'parceria'|'nome'|'dado'|'tarefa', valor). 'nome' é só candidato a vínculo —
    o mapear confirma contra a base de clientes; se não bater, vira tarefa."""
    t = (txt or "").strip()
    if not t:
        return ("vazio", None)
    if re.search(r"anivers|nascime", t, re.I):
        return ("dado", None)                      # data de nascimento já é tratada
    if re.fullmatch(r"padr[ãa]o\.?", t, re.I):
        return ("senha_padrao", None)              # senha padrão do escritório
    m = RE_GOV.match(t) or re.match(r"senha\b.*?[:\-\s]\s*(\S+)\s*$", t, re.I)
    if m:
        return ("senha", m.group(1))
    m = RE_NB_ITEM.match(t)
    if m and len(re.sub(r"\D", "", m.group(1))) == 10:
        return ("nb", re.sub(r"\D", "", m.group(1)))
    if RE_NB_FMT.match(t):
        return ("nb", re.sub(r"\D", "", t))
    if RE_CNPJ.search(t):
        return ("nota", ("cnpj", t))
    if RE_EMAIL.search(t):
        return ("nota", ("email", t))
    if RE_DATA_APOS.search(t):
        return ("nota", ("aposentadoria", t))
    m = RE_CPF_FMT.search(t)
    if m and re.search(r"institu|falecid|[óo]bito|reclus|preso\b", t, re.I):
        # F862 · "CPF do instituidor ...": o CPF é de quem morreu ou foi preso, nunca o do cliente (vídeo de 29.11.2026)
        return ("nota", ("instituidor", t))
    if m:
        # "Filho da Fulana de Tal #CPF": o CPF é do parente, e não do cliente
        resto = re.sub(r"\b(cpf|n[º°o]?)\b[:.\s]*", " ", (t[:m.start()] + t[m.end():]).replace("#", " "), flags=re.I).strip(" :-")
        mrel = RE_RELACAO.match(resto)
        nome = re.sub(r"^d[aoe]s?\s+", "", resto[mrel.end():].strip() if mrel else resto, flags=re.I).strip(" :-")
        if len(nome.split()) >= 2 and all(re.fullmatch(r"[A-Za-zÀ-ÿ'.]+", p) for p in nome.split()):
            return ("nome", (mrel.group(1).strip().lower() if mrel else None, nome, "".join(m.groups())))
        return ("cpf", "".join(m.groups()))
    if RE_TEL_ITEM.fullmatch(t):
        dig = re.sub(r"\D", "", t)
        if 10 <= len(dig) <= 11:
            return ("telefone", dig)
    m = RE_TEL_EM.search(t)
    if m and re.search(r"[A-Za-zÀ-ÿ]", t):
        dig = re.sub(r"\D", "", m.group(0))
        if 10 <= len(dig) <= 11:
            return ("telefone_nota", (dig, t))      # "16 99711-2233 (filha)": o número e o recado
    if re.fullmatch(r"[\d\s./\-]+", t):            # só números (com separadores)
        dig = re.sub(r"\D", "", t)
        if len(dig) < 6 or (cpf_cliente and dig == cpf_cliente):
            return ("dado", None)
        if len(dig) == 11 and not cpf_cliente:
            return ("cpf", dig)
        if _parece_data(dig):
            return ("dado", None)                  # teste 11.88, DAD-07: "30101977" é o nascimento, e não protocolo
        return ("protocolo", dig)                  # o INSS divulga só o protocolo
    m = re.fullmatch(r"#\s*([A-Za-zÀ-ÿ][\wÀ-ÿ]*)", t)
    if m:
        return ("dado", None) if re.fullmatch(r"[Bb]\d{1,3}", m.group(1)) \
            else ("parceria", m.group(1))
    m = re.match(r"parceria[:\s\-]+(.+)$", t, re.I)
    if m:
        return ("parceria", m.group(1).strip())
    if (re.fullmatch(r"\S{6,20}", t) and re.search(r"[A-Za-zÀ-ÿ]", t)
            and re.search(r"\d", t)):
        return ("senha", t)                        # token solto letra+número = senha anotada
    mrel = RE_RELACAO.match(t)
    resto = t[mrel.end():].strip() if mrel else t
    palavras = resto.split()
    if mrel:
        resto = re.sub(r"^d[aoe]s?\s+", "", resto, flags=re.I)
        palavras = resto.split()
    if 2 <= len(palavras) <= 6 and all(
            re.fullmatch(r"[A-Za-zÀ-ÿ'.]+", p) for p in palavras):
        rel = mrel.group(1).strip().lower() if mrel else None
        return ("nome", (rel, resto, None))        # candidato a parente/amigo
    return ("tarefa", t)


def hora_valida(h):
    m = re.fullmatch(r"(\d{1,2}):(\d{2})", h or "")
    return bool(m) and int(m.group(1)) <= 23 and int(m.group(2)) <= 59


def uid(*partes):
    return str(uuid.uuid5(NS, "|".join(str(p) for p in partes)))


# Disk IO (auditoria de 10.11.2026): o upsert reescrevia todas as linhas a cada 10 minutos, iguais ou não, e
# cada UPDATE do Postgres grava a linha nova e os índices. A memória do que foi enviado (SYNC_HASHES, arquivo que o
# crm-sync.yml guarda no cache do Actions) deixa de fora a linha idêntica à da rodada anterior. Uma vez por dia, ou
# com SYNC_TUDO=1, vai tudo, para o banco não ficar para sempre sem a linha que alguém apagou à mão.
MEMO_VALIDADE_H = 24


def assinatura(linha):
    return hashlib.sha1(json.dumps(linha, sort_keys=True, ensure_ascii=False, default=str).encode()).hexdigest()


def ler_memo(caminho, agora=None):
    """Arquivo {"em": iso da última rodada completa, "h": {chave_mapa: {id: hash}}} -> (h, em).
    Sem arquivo, vencido ou com SYNC_TUDO=1: ({}, agora), e a rodada manda tudo."""
    agora = agora or datetime.datetime.now(datetime.timezone.utc)
    if not caminho or os.environ.get("SYNC_TUDO") == "1":
        return {}, agora
    try:
        m = json.loads(pathlib.Path(caminho).read_text(encoding="utf-8"))
        em = datetime.datetime.fromisoformat(m["em"])
        if (agora - em).total_seconds() < MEMO_VALIDADE_H * 3600:
            return m.get("h") or {}, em
    except Exception:                           # noqa: BLE001 — sem memória, vai tudo, como antes
        pass
    return {}, agora


def so_mudadas(linhas, conflito, memo_tabela):
    """As linhas cuja assinatura difere da última enviada, e as assinaturas de todas."""
    novas, mudadas = {}, []
    for l in linhas:
        k = str(l.get(conflito))
        h = novas[k] = assinatura(l)
        if memo_tabela.get(k) != h:
            mudadas.append(l)
    return mudadas, novas


def md5(s):
    return hashlib.md5((s or "").encode()).hexdigest()


RE_CPF_TITULO = re.compile(r"\s*#\s*\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b")


def sem_cpf(titulo):
    """Tira o "#CPF" do título do caso (decisão do Paulo, 20.09.2026).

    No To Do o CPF depois do nome é o que amarra a tarefa ao cliente. No CRM
    essa amarração já foi feita, o CPF tem campo próprio na ficha, e repetir
    onze dígitos no título só atrapalha a leitura — e espalha o documento do
    cliente por telas onde ele não precisa estar. O "#B42" fica, porque diz a
    espécie e o CRM ainda lê isso.
    """
    return RE_CPF_TITULO.sub("", titulo or "").strip()


def _cliente_key(t):
    return ("cpf", t["cpf"]) if t["cpf"] else ("nome", t["nome"] or t["titulo"])


# F256 (22.10.2026) · A MESMA PESSOA EM DUAS FICHAS. A tarefa sem "#CPF" virava
# cliente pelo nome, e o nome escrito de outro jeito (com "z" no
# 💵, com "s" e "#CPF" no 👪) fazia duas fichas: 38 pessoas assim.
# Agora a tarefa sem CPF vai à ficha COM CPF de nome igual ou quase igual (até
# 2 letras de diferença, mesmo primeiro nome), e só quando há UMA candidata.
def nome_chave(n):
    n = "".join(ch for ch in unicodedata.normalize("NFD", (n or "").lower())
                if unicodedata.category(ch) != "Mn")
    n = re.sub(r"[^a-z ]", " ", n)
    n = re.sub(r"\b(de|da|do|dos|das|e)\b", " ", n)
    n = re.sub(r"(.)\1", r"\1", n.replace("z", "s").replace("y", "i"))
    return " ".join(n.split())


def _distancia(a, b, teto=2):
    if abs(len(a) - len(b)) > teto:
        return teto + 1
    d = list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        p, d[0] = d[0], i
        for j in range(1, len(b) + 1):
            q = d[j]
            d[j] = min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] != b[j - 1]))
            p = q
    return d[len(b)]


def cpf_pelo_nome(nome, cpf_por_nome):
    """O CPF da ficha de nome igual ou quase igual; None se nenhuma ou mais de uma."""
    k = nome_chave(nome)
    if len(k.split()) < 2:
        return None
    if k in cpf_por_nome:
        cpfs = cpf_por_nome[k]
    else:
        pri = k.split()[0]
        cpfs = {c for kk, cs in cpf_por_nome.items()
                if kk.split()[:1] == [pri] and _distancia(k, kk) <= 2 for c in cs}
    return next(iter(cpfs)) if len(cpfs) == 1 else None


def mapear(dados, cpf_por_nome=None):
    """crm.json -> dicionário de linhas por tabela (ids determinísticos).
    `cpf_por_nome` ({nome_chave: {cpf}}) vem das fichas com CPF do banco (F256)."""
    cpf_por_nome = {k: set(v) for k, v in (cpf_por_nome or {}).items()}
    for t in dados["tarefas"]:
        if t.get("cpf") and t.get("nome"):
            cpf_por_nome.setdefault(nome_chave(t["nome"]), set()).add(t["cpf"])
    clientes, casos, andamentos, eventos, tarefas = {}, {}, {}, {}, {}
    pagamentos, lembretes, fora_de_pagamentos = {}, {}, []
    credenciais, vinculos, pend_vinculos = {}, {}, []
    notas, subtarefas_dado = {}, []   # F296 · nota da ficha por cliente; ids das etapas que eram dado e viraram subtarefa
    pulados, sem_senha_padrao = {}, 0
    marcos_sem_cpf = set()            # F614 · fichas da lista Marcos que chegaram sem CPF

    for t in dados["tarefas"]:
        lista = t["lista"]
        if t.get("marca_tarefa"):   # F881 · tarefa do quadro do caso, gravada pela ponte_subtarefas: não é caso nem pessoal
            continue

        # F857 · tarefa sem CPF fora das listas de casos é pessoal (decisão do Paulo, 28.11.2026):
        # vai às 📋 Minhas Tarefas dele, com o nome da lista de origem no campo lista
        pessoal = (lista not in LISTA_FASE and lista not in LISTAS_MODELO and not lista_marcos(lista)
                   and not t["cpf"])
        if lista == LISTA_PARTICULAR or pessoal:
            tid = uid("tarefa", t["id"])
            tarefas[tid] = {
                "id": tid, "caso_id": None,
                "titulo": t["titulo"], "lista": None if lista == LISTA_PARTICULAR else lista,   # F1484 · a lista em campo próprio
                "prazo": t["prazo"],
                "concluida": t["concluida"],
                "concluida_em": t["concluida_em"] and t["concluida_em"] + "T12:00:00" + TZ,
                "particular_de": ("__INICIAL__", DONO_PARTICULAR),
                "anotacoes_todo": _notas_todo(t),
            }
            continue

        fase = LISTA_FASE.get(lista) or ("outro" if lista_marcos(lista) else None)
        if fase is None and not t["cpf"]:
            pulados[lista] = pulados.get(lista, 0) + 1
            continue
        fase = fase or "outro"

        achado = None if t["cpf"] else cpf_pelo_nome(t["nome"] or t["titulo"], cpf_por_nome)
        if lista_marcos(lista) and not t["cpf"] and not achado and not parece_pessoa(t["nome"] or t["titulo"]):
            # F871 · a tarefa sem CPF da lista Marcos que não é cliente é tarefa pessoal do Dr. Marcos (Paulo, 29.11.2026)
            tid = uid("tarefa", t["id"])
            tarefas[tid] = {
                "id": tid, "caso_id": None, "titulo": t["titulo"], "prazo": t["prazo"],
                "concluida": t["concluida"],
                "concluida_em": t["concluida_em"] and t["concluida_em"] + "T12:00:00" + TZ,
                "particular_de": ("__INICIAL__", DONO_MARCOS),
                "anotacoes_todo": _notas_todo(t),
            }
            continue
        tipo, chave = ("cpf", achado) if achado else _cliente_key(t)
        cid = uid("cliente", tipo, chave)
        c = clientes.setdefault(cid, {
            "id": cid, "cpf": t["cpf"], "nome": t["nome"] or t["titulo"],
            "dn": None, "telefone": None,
        })
        if achado:
            c["cpf"] = c["cpf"] or achado
        elif t["nome"] and len(t["nome"]) > len(c["nome"] or ""):
            c["nome"] = t["nome"]
        c["dn"] = c["dn"] or t["dn"]
        c["telefone"] = c["telefone"] or t["telefone"]
        if lista_marcos(lista) and not c["cpf"]:
            marcos_sem_cpf.add(cid)

        # 🙏 Aposentadorias Futuras NÃO vira caso (combinado com o Paulo,
        # 08.90): é gente sem pedido ativo, e caso aberto para cada uma
        # poluía o CRM. Vira 🔔 LEMBRETE do cliente: a data de conclusão da
        # tarefa é o proximo_em, e as anotações do corpo vão em
        # detalhes.anotacoes — visíveis na aba Lembretes, onde a análise
        # manual pode transferir uma a uma para os andamentos de um caso.
        # Dados de cliente do checklist (senha, telefone, CPF) continuam
        # entrando; o resto do checklist fica no To Do.
        if fase == "aposentadoria_futura":
            # F218 · o resto do checklist vai ao card (é onde o Paulo anota a
            # data provável da aposentadoria); senha, CPF e telefone ficam fora
            checklist_card = []
            for c_it in t.get("checklist", []):
                txt = (c_it.get("texto") or "").strip()
                tipo_it, valor = classificar_item_checklist(txt, c["cpf"])
                if tipo_it in ("senha_padrao", "senha"):
                    if tipo_it == "senha_padrao" and not SENHA_PADRAO:
                        sem_senha_padrao += 1
                        continue
                    cred_id = uid("credencial", cid, "meu_inss")
                    credenciais.setdefault(cred_id, {
                        "id": cred_id, "cliente_id": cid, "tipo": "meu_inss",
                        "valor": SENHA_PADRAO if tipo_it == "senha_padrao" else valor})
                elif tipo_it == "telefone":
                    c["telefone"] = c["telefone"] or valor
                elif tipo_it == "cpf":
                    c["cpf"] = c["cpf"] or valor
                elif tipo_it != "vazio":
                    checklist_card.append({"texto": txt, "feito": bool(c_it.get("feito"))})
            lid = uid("lembrete", t["id"])
            lembretes[lid] = {
                "id": lid, "cliente_id": cid, "tipo": "aposentadoria_futura",
                "titulo": t["beneficio"] or "Aposentadoria futura",
                "detalhes": {
                    "todo_task_id": t["id"],
                    "beneficio": t["beneficio"],
                    "anotacoes": [{"data": a["data"], "inicial": a["inicial"],
                                   "texto": a["texto"]}
                                  for a in t["andamentos"]],
                    "checklist": checklist_card,
                },
                "intervalo_meses": None,
                "proximo_em": t["prazo"],
                "todo_prazo": t["prazo"],     # a data do To Do na última rodada (manter_lembrete)
                "ativo": not t["concluida"],
            }
            continue

        kid = uid("caso", t["id"])
        # protocolos do INSS citados em qualquer bloco — a busca do app acha
        # o cliente pelo número quando o INSS só divulga "concluído o protocolo X"
        protocolos = sorted({m for a in t["andamentos"]
                             for m in RE_PROTOCOLO.findall(a["texto"])})
        casos[kid] = {
            "id": kid, "cliente_id": cid, "titulo": sem_cpf(t["titulo"]),
            "beneficio": t["beneficio"],
            "parceria": t.get("parceria"),
            "protocolos": protocolos,
            "fase": "encerrado" if t["concluida"] else fase,
            "nb": t["nb"], "processo": t["processo"], "prazo": t["prazo"],
            "todo_prazo": t["prazo"],     # a data do To Do na última rodada (manter_dados_do_banco)
            "importante": t["importante"], "origem_lista": lista,
            "todo_importante": t["importante"],   # F373 · a ⭐ do To Do na última rodada (manter_dados_do_banco)
            "todo_task_id": t["id"],
            # F602 · tarefa do 🙋 Escritório é pré-caso (Ativo; concluída, Arquivo)
            "pre_caso": lista == "🙋 Escritório",
            "encerrado_em": t["concluida_em"] and t["concluida_em"] + "T12:00:00" + TZ,
        }

        if lista == "💵 Pagamentos":
            for item in t.get("checklist") or []:
                # senha, CPF, telefone, protocolo... não são parcela: vão ao campo
                # certo no laço de baixo, como nas outras listas
                if not e_parcela(item.get("texto"), c["cpf"]):
                    fora_de_pagamentos.append(item.get("id"))
                    continue
                pg = pagamento_do_item(kid, item, cid)
                if pg:
                    pagamentos[pg["todo_item_id"]] = pg

        for a in t["andamentos"]:
            # bloco com data futura (lembrete digitado no corpo) segue com o id pelo texto
            dia = CONVERSA_DESDE <= a["data"] <= datetime.date.today().isoformat()
            aid = uid("andamento", kid, a["data"], "dia" if dia else md5(a["texto"]))
            if dia and aid in andamentos:
                # dois blocos com a mesma data (gravados antes da F1109): o de baixo é o mais antigo
                ant = andamentos[aid]
                a = dict(a, texto=a["texto"] + (f" ({ant['_inicial']}): " if ant["_inicial"] != "?" else " ") + ant["texto"])
            andamentos[aid] = {
                "id": aid, "caso_id": kid,
                "autor_id": ("__INICIAL__", a["inicial"]) if a["inicial"] != "?" else None,
                "criado_em": a["data"] + "T12:00:00" + TZ,
                "texto": a["texto"], "origem": "todo", "todo_sync": True,
                # usados só pelo anti-eco, removidos antes do insert:
                "_dia": a["data"], "_md5": md5(a["texto"]), "_conversa": dia,
                "_inicial": a["inicial"], "_kid": kid,
            }

        # checklist do To Do ("0 de 4") -> cada item é classificado: dados
        # (senha, CPF, telefone, protocolo, parceria, parente) vão para o
        # campo certo; só o que é tarefa de verdade vira subtarefa
        for c_it in t.get("checklist", []):
            txt = (c_it.get("texto") or "").strip()
            tipo_it, valor = classificar_item_checklist(txt, c["cpf"])
            if tipo_it in ("vazio", "dado"):
                continue
            if tipo_it not in ("tarefa", "nome"):
                subtarefas_dado.append(uid("subtarefa", kid, md5(txt)))
            if tipo_it == "nb":
                casos[kid]["nb"] = casos[kid]["nb"] or valor
                continue
            if tipo_it == "telefone_nota":
                c["telefone"] = c["telefone"] or valor[0]
                tipo_it, valor = "nota", ("telefone", valor[1])
            if tipo_it == "nota":
                _nota(notas, cid, valor[0], valor[1], kid)
                continue
            if tipo_it in ("senha_padrao", "senha"):
                if tipo_it == "senha_padrao" and not SENHA_PADRAO:
                    sem_senha_padrao += 1
                    continue
                cred_id = uid("credencial", cid, "meu_inss")
                credenciais.setdefault(cred_id, {
                    "id": cred_id, "cliente_id": cid, "tipo": "meu_inss",
                    "valor": SENHA_PADRAO if tipo_it == "senha_padrao" else valor})
                continue
            if tipo_it == "telefone":
                c["telefone"] = c["telefone"] or valor
                continue
            if tipo_it == "cpf":
                c["cpf"] = c["cpf"] or valor
                continue
            if tipo_it == "protocolo":
                if valor not in casos[kid]["protocolos"]:
                    casos[kid]["protocolos"] = sorted(casos[kid]["protocolos"] + [valor])
                continue
            if tipo_it == "parceria":
                atual = casos[kid]["parceria"]
                if not atual:
                    casos[kid]["parceria"] = valor
                elif valor not in atual:
                    casos[kid]["parceria"] = atual + ", " + valor
                continue
            if tipo_it == "nome":
                pend_vinculos.append((cid, valor[0], valor[1], kid, txt,
                                      bool(c_it.get("feito")), valor[2]))
                continue
            tid = uid("subtarefa", kid, md5(txt))
            tarefas[tid] = {
                "id": tid, "caso_id": kid, "titulo": txt,
                "prazo": None, "concluida": bool(c_it.get("feito")),
                "concluida_em": None, "particular_de": None,
            }

        for e in t["eventos"]:
            # "45:00" já chegou como hora (o leitor pegava qualquer número
            # perto da data). F624: sem hora válida vai 00:00, o marcador de
            # "hora não informada" (o 09:00 de antes parecia hora de verdade).
            hora = e["hora"] if hora_valida(e["hora"]) else "00:00"
            eid = uid("evento", kid, e["tipo"], e["data"], hora)
            eventos[eid] = {
                "id": eid, "caso_id": kid, "tipo": e["tipo"],
                "data_hora": e["data"] + "T" + hora + ":00" + TZ,
                "status": "agendada" if e["data"] >= dados["gerado_em"][:10] else "realizada",
                "obs": e["trecho"],
                "local": e.get("local"),
            }

    # F624 · o evento sem hora some quando o caso tem, no mesmo dia, o mesmo
    # tipo com hora (a anotação "perícia em 16/11" ao lado da "às 13h20")
    com_hora = {(e["caso_id"], e["tipo"], e["data_hora"][:10])
                for e in eventos.values() if e["data_hora"][11:16] != "00:00"}
    for eid in [i for i, e in eventos.items() if e["data_hora"][11:16] == "00:00"
                and (e["caso_id"], e["tipo"], e["data_hora"][:10]) in com_hora]:
        del eventos[eid]

    # segunda passada: item de checklist com nome de gente vira vínculo se o
    # nome bater com OUTRO cliente da base; senão volta a ser subtarefa
    nome_idx, cpf_idx = {}, {}
    for cli in clientes.values():
        nome_idx.setdefault(_norm(cli["nome"]), cli["id"])
        if cli.get("cpf"):
            cpf_idx.setdefault(cli["cpf"], cli["id"])
    for cid, relacao, nome_txt, kid, txt, feito, cpf_rel in pend_vinculos:
        outro = (cpf_rel and cpf_idx.get(cpf_rel)) or nome_idx.get(_norm(nome_txt))
        if outro and outro != cid:
            vid = uid("vinculo", cid, outro)
            vinculos[vid] = {"id": vid, "cliente_id": cid,
                             "ligado_a": outro, "relacao": relacao}
            subtarefas_dado.append(uid("subtarefa", kid, md5(txt)))
        elif relacao or cpf_rel:
            # F296 · parente que não é cliente: nota da ficha, e não tarefa
            _nota(notas, cid, "parente", txt, kid)
            subtarefas_dado.append(uid("subtarefa", kid, md5(txt)))
        else:
            tid = uid("subtarefa", kid, md5(txt))
            tarefas[tid] = {
                "id": tid, "caso_id": kid, "titulo": txt, "prazo": None,
                "concluida": feito, "concluida_em": None, "particular_de": None,
            }

    for cid in marcos_sem_cpf:          # o CPF pode ter vindo depois, pelo checklist ou por outra tarefa
        if not clientes[cid]["cpf"]:
            _nota(notas, cid, "falta_cpf", "A tarefa da lista Marcos no To Do não tem #CPF: acrescente o CPF na ficha.")

    if sem_senha_padrao:
        print(f"AVISO: {sem_senha_padrao} item(ns) 'Padrão' ignorados — defina o "
              "secret SENHA_PADRAO_MEUINSS para gravar a senha padrão do escritório.")

    return {
        "clientes": list(clientes.values()),
        "casos": list(casos.values()),
        "andamentos": list(andamentos.values()),
        "eventos": list(eventos.values()),
        # F1041 · chave uniforme (o insert usa as chaves da 1ª linha); só a tarefa pessoal traz notas do To Do
        # F1484 · todo_lido: o que se leu no To Do; o gatilho a_do_todo só deixa passar o campo que mudou lá
        "tarefas": [{**x, "anotacoes_todo": x.get("anotacoes_todo", []), "lista": x.get("lista"),
                     "todo_lido": {c: x.get(c) for c in ("titulo", "lista", "prazo", "concluida")}
                     if x["particular_de"] else None} for x in tarefas.values()],
        "credenciais": list(credenciais.values()),
        "vinculos": list(vinculos.values()),
        "pagamentos": list(pagamentos.values()),
        "fora_de_pagamentos": [i for i in fora_de_pagamentos if i],
        "lembretes": list(lembretes.values()),
        "pulados": pulados,
        "marca_caso": {t["id"]: t["marca_caso"] for t in dados["tarefas"] if t.get("marca_caso")},
        "notas_ficha": notas,
        "subtarefas_dado": sorted(set(subtarefas_dado)),
    }


def reidentificar(linhas):
    """F1127 · o bloco do To Do leva o id pelo caso FINAL, não pela tarefa.

    Mover a tarefa de lista troca o id dela; o caso é adotado (casos_movidos, marca, fusão), mas o
    andamento seguia com o id calculado pela tarefa nova e a rodada gravava de novo todo o histórico
    (649 pares repetidos em 128 casos nos 30 dias até 07.12.2026). Caso não remapeado: id inalterado."""
    out = {}
    for a in linhas:
        if a.get("_kid") and a["caso_id"] != a["_kid"]:
            # F1504 · a anotação anterior à fusão já tem linha com o id do caso fundido, e a fusão a levou ao destino
            a["id"] = uid("andamento", a.get("_antes_da_fusao") or a["caso_id"], a["_dia"],
                          "dia" if a.get("_conversa") else a["_md5"])
        b = out.get(a["id"])
        if not b or len(a["texto"]) > len(b["texto"]):
            out[a["id"]] = a
    return list(out.values())


def _nota(notas, cid, tipo, texto, kid=None):
    lst = notas.setdefault(cid, [])
    if not any(n["texto"] == texto for n in lst):
        lst.append({"tipo": tipo, "texto": texto, "caso_id": kid})


def trocas_pela_marca(marca_caso, ids_casos, trocas):
    """F879 · tarefa com "CRM · caso X" volta ao caso cujo id começa por X, mesmo com id de tarefa novo.
    Só prefixo único; um caso recebe uma tarefa só. Devolve quantas trocas acrescentou."""
    por_prefixo = {}
    for i in ids_casos:
        por_prefixo.setdefault(i[:8], []).append(i)
    usados, n = set(trocas.values()), 0
    for tid, pref in marca_caso.items():
        alvo = por_prefixo.get(pref) or []
        if tid in trocas or len(alvo) != 1 or alvo[0] in usados:
            continue
        trocas[tid] = alvo[0]
        usados.add(alvo[0])
        n += 1
    return n


def remapear_casos(mapa, task_para_id_existente):
    """Casos criados NO APP ganham tarefa no To Do depois (escrever_todo). Na
    importação seguinte, o mesmo todo_task_id chegaria com id determinístico
    diferente e duplicaria/violaria o unique. Aqui, remapeia o caso importado
    para o id que já existe no banco (e corrige as referências)."""
    troca = {}
    for k in mapa["casos"]:
        existente = task_para_id_existente.get(k["todo_task_id"])
        if existente and existente != k["id"]:
            troca[k["id"]] = existente
            k["id"] = existente
    if troca:
        for a in mapa["andamentos"]:
            a["caso_id"] = troca.get(a["caso_id"], a["caso_id"])
        for e in mapa["eventos"]:
            e["caso_id"] = troca.get(e["caso_id"], e["caso_id"])
        for tf in mapa["tarefas"]:
            if tf.get("caso_id"):
                tf["caso_id"] = troca.get(tf["caso_id"], tf["caso_id"])
        for pg in mapa.get("pagamentos", []):
            pg["caso_id"] = troca.get(pg["caso_id"], pg["caso_id"])
    return len(troca)


def _notas_todo(t):
    """F1041 · o corpo da tarefa pessoal do To Do (as anotações), para o painel lateral do CRM."""
    return [{"data": a["data"], "inicial": a["inicial"], "texto": a["texto"]} for a in t.get("andamentos") or []]


APOS_LISTAS = ("🙏 Aposentadorias Futuras", "Aposentadorias Futuras")
LIMITE_FAXINA = 300     # fantasmas encerrados por rodada, para a mudança ser vista
LIMITE_RECUSADAS = 25   # acima disso a rodada falha: não é caso isolado, é pane


def casos_movidos(mapa, banco, minimo_seguro=50, ja_no_banco=None, pares=None, escolhas=None):
    """Acerta o que a MUDANÇA DE LISTA no To Do quebra.

    Mover a tarefa de lista faz a Microsoft apagar e recriar a tarefa com id
    novo. Sem isto, cada mudança abria um caso a mais do mesmo cliente, e o
    caso velho ficava aberto para sempre com o prazo do dia da mudança.

    Devolve (quantos casos foram ADOTADOS, lista de (id, título) a ENCERRAR).
    Adotar é o caso novo assumir o id do caso velho do mesmo cliente com o
    mesmo título, de modo que andamentos, números e comentários continuem no
    mesmo lugar. Encerrar é o que sobrou sem dono, porque a tarefa que lhe deu
    origem não existe mais em lista nenhuma.

    A trava `minimo_seguro` existe porque um crawl incompleto do To Do faria
    esta função encerrar a carteira inteira. Abaixo disso, ela não encerra nada.

    `ja_no_banco` (tarefas que o banco já tem) vem pronto quando o banco
    mandou só os casos órfãos em `banco`, e não a carteira inteira (E2).
    """
    vivos = {k.get("todo_task_id") for k in mapa.get("casos") or []}
    if ja_no_banco is None:
        ja_no_banco = {c["todo_task_id"] for c in banco}
    # casos do banco cuja tarefa sumiu do To Do, do mais novo para o mais velho
    no_mapa = {k["id"] for k in mapa.get("casos") or []}   # F879 · caso reconhecido pela marca não é órfão
    orfaos = [c for c in banco
              if c.get("fase") != "encerrado" and c["todo_task_id"] not in vivos and c["id"] not in no_mapa]
    # o título entra pela forma SEM o #CPF nos dois lados: o banco ainda tem
    # títulos antigos com o CPF, e sem isto a mudança de lista deixaria de ser
    # reconhecida justamente na rodada em que os títulos mudam
    por_chave = {}
    for c in orfaos:
        por_chave.setdefault((c.get("cliente_id"), sem_cpf(c.get("titulo"))), []).append(c)

    troca, adotados = {}, 0
    usados = set()
    escolhas = escolhas or {}
    por_id = {c["id"]: c for c in orfaos}

    def adotar(k, velho):
        nonlocal adotados
        for fila in por_chave.values():
            if velho in fila:
                fila.remove(velho)
        usados.add(velho["id"])
        troca[k["id"]] = velho["id"]
        k["id"] = velho["id"]
        adotados += 1

    def com_escritorio(k, cands):
        return k.get("origem_lista") == "🙋 Escritório" or any(
            c.get("pre_caso") or c.get("origem_lista") == "🙋 Escritório" or gerado_no_crm(c)
            for c in cands)

    def pelo_beneficio(k, cands):
        b = (k.get("beneficio") or "").strip()
        iguais = [c for c in cands if b and (c.get("beneficio") or "").strip() == b]
        return iguais[0] if len(iguais) == 1 else None

    novos = [k for k in mapa.get("casos") or [] if k.get("todo_task_id") not in ja_no_banco]
    segurar = set()
    for k in novos:
        # F602 · a escolha feita no 🧹 Cuidar do acervo vence
        esc = escolhas.get(k.get("todo_task_id"))
        if esc and esc in por_id and esc not in usados:
            adotar(k, por_id[esc])
            continue
        if esc == "novo":
            continue
        fila = por_chave.get((k.get("cliente_id"), sem_cpf(k.get("titulo"))))
        if not fila:
            continue
        if len(fila) > 1 and com_escritorio(k, fila):
            # F602 · dois pré-casos vivos do mesmo cliente: a espécie decide
            velho = pelo_beneficio(k, fila)
            if not velho:
                segurar.add(k["id"])
                if pares is not None:
                    pares.append({"nova": k.get("todo_task_id"), "nova_id": k["id"],
                                  "cliente_id": k.get("cliente_id"), "titulo": k.get("titulo"),
                                  "lista": k.get("origem_lista"),
                                  "candidatos": [c["id"] for c in fila]})
                continue
            adotar(k, velho)
            continue
        adotar(k, fila[-1])               # um caso velho serve a um caso novo só
    # F602 · o título mudou junto com a lista (pré-caso que virou caso): vale o
    # mesmo cliente, com um órfão só ou um só da mesma espécie; senão, um par
    for k in novos:
        if k["id"] in troca.values() or k["id"] in segurar or escolhas.get(k.get("todo_task_id")) == "novo":
            continue
        if k["id"] in usados:
            continue
        cands = [c for c in orfaos if c["id"] not in usados
                 and c.get("cliente_id") == k.get("cliente_id") and k.get("cliente_id")]
        if not cands or not com_escritorio(k, cands):
            continue
        velho = cands[0] if len(cands) == 1 else pelo_beneficio(k, cands)
        if velho:
            adotar(k, velho)
            continue
        segurar.add(k["id"])
        if pares is not None:
            pares.append({"nova": k.get("todo_task_id"), "nova_id": k["id"],
                          "cliente_id": k.get("cliente_id"), "titulo": k.get("titulo"),
                          "lista": k.get("origem_lista"),
                          "candidatos": [c["id"] for c in cands]})
    if troca:
        for a in mapa.get("andamentos") or []:
            a["caso_id"] = troca.get(a["caso_id"], a["caso_id"])
        for e in mapa.get("eventos") or []:
            e["caso_id"] = troca.get(e["caso_id"], e["caso_id"])
        for tf in mapa.get("tarefas") or []:
            if tf.get("caso_id"):
                tf["caso_id"] = troca.get(tf["caso_id"], tf["caso_id"])
        for pg in mapa.get("pagamentos") or []:
            pg["caso_id"] = troca.get(pg["caso_id"], pg["caso_id"])

    if len(vivos) < minimo_seguro:        # crawl incompleto: não encerra nada
        return adotados, []
    em_par = {cid for p in pares or [] for cid in p["candidatos"]}
    sobrou = [(c["id"], c.get("titulo"))
              for fila in por_chave.values() for c in fila if c["id"] not in em_par]
    return adotados, sobrou


def gerado_no_crm(c):
    """F830 · o pré-caso que virou caso no CRM (o gerarCasoDoPre grava precaso.desfecho.tipo = caso)."""
    return ((c.get("precaso") or {}).get("desfecho") or {}).get("tipo") == "caso"


def respeitar_movidos(mapa, movidos):
    """F220 · o caso movido no CRM não volta à fase da lista antiga.

    Com a escrita no To Do desligada, a tarefa fica na lista de onde o caso
    saiu, e o upsert devolvia o caso à fase dela a cada rodada. Enquanto o To
    Do não alcança o CRM, vale a fase do mover_para; quando a tarefa chega à
    lista, ou é concluída, o mover_para sai. Devolve os ids a limpar."""
    por_id = {m["id"]: m for m in movidos or [] if m.get("mover_para")}
    # F1599 · o caso gerado no CRM que fica no 🙋 Escritório (matéria não previdenciária) não volta a pré-caso
    # depois que a ponte limpa o mover_para; o Desfazer retira o desfecho, e aí a lista volta a mandar
    gerados = {m["id"] for m in movidos or [] if gerado_no_crm(m)}
    limpar = []
    for k in mapa.get("casos") or []:
        if k.get("id") in gerados:
            k["pre_caso"] = False
        m = por_id.get(k.get("id"))
        if not m:
            continue
        alvo = m["mover_para"]
        pc = bool(m.get("precaso"))           # F602 · só o pré-caso tem a ponte que move a tarefa
        # F830 · o caso gerado no CRM: enquanto a tarefa segue no 🙋 Escritório (aberta ou
        # concluída), vale o caso; quando ela chega a uma lista de fase, o To Do volta a mandar
        if gerado_no_crm(m):
            if k.get("origem_lista") == "🙋 Escritório":
                k.update(fase=m.get("fase") or LISTA_FASE.get(alvo) or k.get("fase"),
                         pre_caso=False, origem_lista=alvo, encerrado_em=None)
            else:
                limpar.append(k["id"])
            continue
        # o pré-caso mandado às Aposentadorias futuras fica Futuro até a ponte
        # mover a tarefa; quem limpa a marca é a ponte (ponte_precaso.py)
        if pc and alvo in APOS_LISTAS:
            k["fase"], k["pre_caso"] = "encerrado", True
            continue
        if pc and alvo == "concluir":         # Arquivo pedido no CRM
            if k.get("fase") == "encerrado":
                limpar.append(k["id"])
            else:
                k["fase"] = "encerrado"
            continue
        if k.get("origem_lista") == alvo:
            if pc and k.get("fase") == "encerrado":  # reabrir pedido: espera a ponte
                k["fase"] = LISTA_FASE.get(alvo) or k.get("fase")
                k["pre_caso"] = alvo == "🙋 Escritório"
            else:
                limpar.append(k["id"])
            continue
        if k.get("fase") == "encerrado":      # concluída no To Do: o To Do vence
            limpar.append(k["id"])
            continue
        k["fase"] = LISTA_FASE.get(alvo) or m.get("fase") or k.get("fase")
        if pc and alvo in LISTA_FASE:
            k["pre_caso"] = alvo == "🙋 Escritório"
    return limpar


def estados_precaso(mapa, encerrar, orfaos_por_id, precasos_lemb, lemb_banco,
                    ja_no_banco=None, completo=True, agora=None):
    """F602 · o pré-caso espelha a lista do To Do em três estados.

    🙋 Escritório = Ativo; 🙏 Aposentadorias Futuras = Futuro (so_lembrete);
    tarefa concluída ou apagada = Arquivo. Mover a tarefa troca o id dela, por
    isso o estado se reconhece pelo cliente e pelo card:
    (a) pré-caso Ativo cuja tarefa sumiu e o cliente tem um card novo, sem
        dono, nas Aposentadorias Futuras vira Futuro; sem card, Arquivo;
    (b) Futuro cujo card sumiu e o cliente ganhou tarefa nova numa lista do
        To Do volta à vida na MESMA linha (Ativo ou caso, conforme a lista);
    (c) Futuro cujo card foi concluído ou apagado vira Arquivo;
    (d) Arquivo cujo card foi reaberto volta a Futuro.
    A linha com mover_para é da ponte (ponte_precaso.py) e fica de fora, salvo
    (e) o Futura do CRM (F1180): a linha já está Futuro (encerrada, so_lembrete,
        sem card) com a marca das Aposentadorias Futuras; até a ponte voltar
        (F602b) quem move a tarefa é o colaborador, e quando ela some do To Do o
        card novo e único do cliente se liga ao pré-caso, com a marca limpa; a
        tarefa concluída em vez de movida liga o card, se houver, ou vira Arquivo.
    Devolve (patches de casos, patches de lembretes, encerrar que sobrou)."""
    agora = agora or datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
    lembs = mapa.get("lembretes") or []
    presentes = {l["id"] for l in lembs}
    vivos_l = {l["id"] for l in lembs if l.get("ativo", True)}
    ligados = {(r.get("precaso") or {}).get("lembrete_id") for r in precasos_lemb or []}
    card_vivo = {}                                   # cliente -> cards vivos sem dono
    for l in lembs:
        if l.get("ativo", True) and l.get("tipo", "aposentadoria_futura") == "aposentadoria_futura" \
                and l["id"] not in ligados:
            card_vivo.setdefault(l.get("cliente_id"), []).append(l["id"])
    pc_patch, l_patch, resto = [], [], []

    # (a) Ativo -> Futuro ou Arquivo
    for cid, titulo in encerrar:
        o = orfaos_por_id.get(cid) or {}
        if not o.get("pre_caso") or o.get("mover_para"):
            resto.append((cid, titulo))
            continue
        cards = card_vivo.get(o.get("cliente_id")) or []
        p = dict(o.get("precaso") or {})
        corpo = {"fase": "encerrado", "encerrado_em": agora, "precaso": p}
        if len(cards) == 1:
            p.update(so_lembrete=True, lembrete_id=cards[0])
            p.pop("arquivo", None)
            card_vivo[o.get("cliente_id")] = []
        else:
            p["arquivo"] = {"em": agora, "origem": "todo"}
        pc_patch.append((cid, corpo))

    # (e) o Futura do CRM com a tarefa já fora do To Do: liga o card novo e único do cliente (a tarefa ausente só com
    # leitura completa, para a que ainda está na 🙋 Escritório não passar por movida). Tarefa concluída em vez de
    # movida: liga o card, se houver um; sem card, o pré-caso vira Arquivo, como no (a), e a marca sai
    fase_todo = {k.get("todo_task_id"): k.get("fase") for k in mapa.get("casos") or []}
    for r in precasos_lemb or []:
        p, cards = r.get("precaso") or {}, card_vivo.get(r.get("cliente_id")) or []
        if r.get("mover_para") not in APOS_LISTAS or not p.get("so_lembrete") or p.get("lembrete_id") or p.get("arquivo"):
            continue
        concluida = fase_todo.get(r.get("todo_task_id"), "") == "encerrado"
        if len(cards) == 1 and (concluida or (completo and r.get("todo_task_id") not in fase_todo)):
            pc_patch.append((r["id"], {"precaso": {**p, "lembrete_id": cards[0]}, "mover_para": None}))
            card_vivo[r.get("cliente_id")] = []
        elif concluida:
            q = {x: v for x, v in p.items() if x != "so_lembrete"}
            q["arquivo"] = {"em": agora, "origem": "todo"}
            pc_patch.append((r["id"], {"precaso": q, "mover_para": None}))

    # (b) Futuro -> Ativo ou caso, na mesma linha
    orf = set(orfaos_por_id)
    adotadas = set()
    if completo:
        futuros = {}
        for r in precasos_lemb or []:
            p = r.get("precaso") or {}
            if p.get("so_lembrete") and not r.get("mover_para") \
                    and p.get("lembrete_id") not in presentes:
                futuros.setdefault(r.get("cliente_id"), []).append(r)
        troca = {}
        for k in mapa.get("casos") or []:
            if k.get("fase") == "encerrado" or k["id"] in orf:
                continue
            if ja_no_banco is not None and k.get("todo_task_id") in ja_no_banco:
                continue
            fs = futuros.get(k.get("cliente_id")) or []
            if len(fs) != 1:
                continue
            r = fs.pop()
            troca[k["todo_task_id"]] = r["id"]
            adotadas.add(r["id"])
            p = {x: y for x, y in (r.get("precaso") or {}).items()
                 if x not in ("so_lembrete", "lembrete_id", "arquivo")}
            p["voltou_em"] = agora
            pc_patch.append((r["id"], {"precaso": p}))
            l_patch.append(((r.get("precaso") or {}).get("lembrete_id"), {"ativo": False}))
        if troca:
            remapear_casos(mapa, troca)

    # (c) Futuro -> Arquivo; (d) Arquivo -> Futuro
    tem_tid = {l["id"] for l in lemb_banco or [] if l.get("tid")}
    for r in precasos_lemb or []:
        if r["id"] in adotadas or r.get("mover_para"):
            continue
        p = dict(r.get("precaso") or {})
        lid = p.get("lembrete_id")
        if p.get("so_lembrete"):
            morto = (lid in presentes and lid not in vivos_l) or (completo and lid not in presentes)
            if morto and lid in tem_tid:
                p.pop("so_lembrete", None)
                p["arquivo"] = {"em": agora, "origem": "todo"}
                pc_patch.append((r["id"], {"precaso": p}))
        elif p.get("arquivo") and lid in vivos_l:
            p.pop("arquivo", None)
            p["so_lembrete"] = True
            pc_patch.append((r["id"], {"precaso": p}))
    return pc_patch, l_patch, resto


MASSA_RODADA = 20      # TDO-02 · casos novos por rodada acima disso: a rodada não cria nenhum
MASSA_CLIENTE = 3      # TDO-02 · casos novos do mesmo cliente acima disso: os dele ficam de fora


def trava_criacao_em_massa(casos, novas, id_antes, ja_hoje=None):
    """TDO-02 (auditoria independente, 14.12.2026) · o incidente de 23/11 criou 3.050 casos de um cliente em um
    dia, cada um com tarefa nova. Caso novo é o da tarefa que o banco não conhece e que nada adotou (id igual ao
    do mapa). `ja_hoje` guarda por cliente as tarefas já criadas hoje (conjunto: a mesma tarefa não conta duas
    vezes), para 3 por rodada não escaparem. Devolve (ids a segurar, motivo, tipo, tarefas novas por cliente)."""
    ja_hoje = ja_hoje or {}
    novos = [k for k in casos if k.get("todo_task_id") in novas and k["id"] == id_antes.get(k.get("todo_task_id"))]
    por_cli = {}
    for k in novos:
        if k.get("cliente_id"):
            por_cli.setdefault(k["cliente_id"], set()).add(k["todo_task_id"])
    if len(novos) > MASSA_RODADA:
        return ({k["id"] for k in novos}, f"{len(novos)} casos novos numa rodada (limite {MASSA_RODADA})",
                "rodada", por_cli)
    total = {c: len(t | set(ja_hoje.get(c) or [])) for c, t in por_cli.items()}
    demais = {c for c, n in total.items() if n > MASSA_CLIENTE}
    if demais:
        return ({k["id"] for k in novos if k.get("cliente_id") in demais},
                f"{max(total[c] for c in demais)} casos novos do mesmo cliente no dia (limite {MASSA_CLIENTE})",
                "cliente", por_cli)
    return set(), "", "", por_cli


def _cfg_ler_estrito(url, chave_c, nome):
    """Como _cfg_ler, mas a falha de leitura sobe (a trava não pode zerar a contagem por um tropeço)."""
    r = _rest(url, chave_c, "GET", f"/rest/v1/config_app?chave=eq.{nome}&select=valor") or []
    return json.loads(r[0]["valor"]) if r and r[0].get("valor") else None


def _liberada_hoje(url, chave_c, dia):
    """trava_massa_liberada aceita "AAAA-MM-DD" com ou sem aspas; qualquer falha é 'não liberada'."""
    try:
        r = _rest(url, chave_c, "GET", "/rest/v1/config_app?chave=eq.trava_massa_liberada&select=valor") or []
        return bool(r) and str(r[0].get("valor") or "").strip().strip('"') == dia
    except Exception:   # noqa: BLE001
        return False


TRAVA_ILEGIVEL = "trava de criação em massa sem configuração legível"


def aplicar_trava_massa(url, chave, mapa, novas, id_antes, paulo, dia):
    """TDO-02 · aplica a trava na rodada. Nunca derruba a sincronização e falha fechada: se a configuração não
    puder ser lida, os casos novos esperam a rodada seguinte. Liberação do dia: config_app trava_massa_liberada
    = AAAA-MM-DD. O aviso ao Paulo sai uma vez por dia e por motivo (gravado apenas depois da menção).
    Devolve os ids segurados."""
    casos = [k for k in mapa.get("casos") or [] if k.get("origem_lista") != "💵 Pagamentos"]
    try:
        ler = lambda n: _cfg_ler_estrito(url, chave, n)   # noqa: E731
        cont = ler("trava_massa_dia") or {}
        ja_hoje = (cont.get("clientes") or {}) if cont.get("dia") == dia else {}
        avisos = ler("trava_massa_aviso") or {}
        avisos = (avisos.get("motivos") or []) if isinstance(avisos, dict) and avisos.get("dia") == dia else []
        lote = ler("precaso_lote") or {}
        if not (isinstance(ja_hoje, dict) and isinstance(lote, dict) and isinstance(avisos, list)):
            raise ValueError("configuração da trava fora do formato")
        # dentro do try: valor interno fora do formato também cai na falha fechada
        desfeitos = set(lote.get("ids") or []) if lote.get("desfeito") else set()   # viram anotação, não caso
        casos = [k for k in casos if k["id"] not in desfeitos]
        segurar, motivo, tipo, por_cli = trava_criacao_em_massa(casos, novas, id_antes, ja_hoje)
    except Exception as e:   # noqa: BLE001  falha fechada: nenhum caso novo nesta rodada
        segurar = {k["id"] for k in mapa.get("casos") or [] if k.get("origem_lista") != "💵 Pagamentos"
                   and k.get("todo_task_id") in novas and k["id"] == id_antes.get(k.get("todo_task_id"))}
        tirar_casos(mapa, segurar)
        print(f"::warning::trava de criação em massa: configuração ilegível ({type(e).__name__}); "
              f"{len(segurar)} caso(s) novo(s) esperam a próxima rodada")
        # sem configuração não há onde lembrar o aviso: a própria tabela de menções diz se ele já saiu hoje
        if segurar and paulo:
            try:
                ja = _rest(url, chave, "GET", f"/rest/v1/mencoes?para_id=eq.{paulo}&texto=like."
                           f"{urllib.parse.quote('*' + TRAVA_ILEGIVEL + '*', safe='*')}"
                           f"&criado_em=gte.{dia}T00:00:00-03:00&select=id&limit=1")
                if ja == []:
                    _mencionar(url, chave, paulo, f"Sincronização do To Do: {TRAVA_ILEGIVEL}; {len(segurar)} caso(s) "
                                                  "novo(s) aguardam. Peça ao Claude para conferir.")
            except Exception:   # noqa: BLE001  sem confirmar que não avisou, não avisa (evita repetir a cada rodada)
                pass
        return segurar
    if segurar and _liberada_hoje(url, chave, dia):
        print(f"  trava de criação em massa liberada hoje: {motivo}")
        segurar = set()
    seg_cli = {k.get("cliente_id") for k in casos if k["id"] in segurar}
    if segurar:
        tirar_casos(mapa, segurar)
        print(f"  TRAVA de criação em massa: {motivo}; {len(segurar)} caso(s) fora desta rodada")
        chaves = ["rodada"] if tipo == "rodada" else sorted(f"cliente:{c}" for c in seg_cli)
        nomes = {c.get("id"): c.get("nome") for c in mapa.get("clientes") or []}
        quais = ("Nenhum caso novo foi criado nesta rodada" if tipo == "rodada"
                 else "Os casos novos não foram criados para: "
                 + ", ".join(sorted(str(nomes.get(c) or c) for c in seg_cli)))
        if paulo and set(chaves) - set(avisos):
            # o registro vem antes da menção: se não grava, não menciona (nada de repetir a cada 10 minutos);
            # se a menção falha, o registro volta e a rodada seguinte tenta de novo
            try:
                _cfg_gravar(url, chave, "trava_massa_aviso", {"dia": dia, "motivos": sorted(set(avisos) | set(chaves))})
            except Exception as e:   # noqa: BLE001
                print(f"::warning::aviso da trava não gravado ({type(e).__name__}); Paulo não foi mencionado")
            else:
                if not _mencionar(url, chave, paulo, f"Sincronização do To Do: {motivo}. {quais}. "
                                  "Se as tarefas forem legítimas, libere a criação hoje em Conta › Liberar a criação de casos hoje."):
                    try:
                        _cfg_gravar(url, chave, "trava_massa_aviso", {"dia": dia, "motivos": avisos})
                    except Exception:   # noqa: BLE001
                        print("::warning::menção da trava não gravada e registro não desfeito")
    criados = {c: t for c, t in por_cli.items() if c not in seg_cli}
    if criados:
        for c, t in criados.items():
            ja_hoje[c] = sorted(set(ja_hoje.get(c) or []) | t)
        try:
            _cfg_gravar(url, chave, "trava_massa_dia", {"dia": dia, "clientes": ja_hoje})
        except Exception as e:   # noqa: BLE001
            print(f"::warning::contagem da trava não gravada ({type(e).__name__})")
    return segurar


def tirar_casos(mapa, ids):
    """Tira do mapa os casos e o que pende deles (andamentos, eventos, tarefas, pagamentos)."""
    mapa["casos"] = [k for k in mapa.get("casos") or [] if k["id"] not in ids]
    for t in ("andamentos", "eventos", "pagamentos"):
        mapa[t] = [x for x in mapa.get(t) or [] if x.get("caso_id") not in ids]
    mapa["tarefas"] = [x for x in mapa.get("tarefas") or [] if x.get("caso_id") not in ids]


def _cfg_ler(url, chave_c, nome):
    try:
        r = _rest(url, chave_c, "GET",
                  f"/rest/v1/config_app?chave=eq.{nome}&select=valor") or []
        return json.loads(r[0]["valor"]) if r and r[0].get("valor") else None
    except Exception:                                   # noqa: BLE001
        return None


def _cfg_gravar(url, chave_c, nome, valor):
    _rest(url, chave_c, "POST", "/rest/v1/config_app",
          [{"chave": nome, "valor": json.dumps(valor, ensure_ascii=False)}],
          prefer="resolution=merge-duplicates,return=minimal")


def _paulo_id(url, chave_c):
    try:
        for c in _rest(url, chave_c, "GET",
                       "/rest/v1/colaboradores?select=id,nome,papel,ativo") or []:
            if c.get("ativo") and c.get("papel") == "admin" and (c.get("nome") or "").startswith("Paulo"):
                return c["id"]
    except Exception:                                   # noqa: BLE001
        pass
    return None


def _mencionar(url, chave_c, para_id, texto, caso_id=None):
    if not para_id:
        return False
    corpo = {"para_id": para_id, "texto": texto}
    if caso_id:
        corpo["caso_id"] = caso_id
    try:
        _rest(url, chave_c, "POST", "/rest/v1/mencoes", corpo, prefer="return=minimal")
        return True
    except Exception as e:                              # noqa: BLE001
        print(f"  aviso: menção não gravada ({type(e).__name__})")
        return False


def _dig(v):
    return re.sub(r"\D", "", str(v or ""))


def aplicar_marcas_do_crm(mapa, marcados):
    """F220 · as marcas que o CRM grava em casos.arquivados valem sobre o To Do.

    "fundido": o caso foi incorporado a outro e fica encerrado, mesmo com a
    tarefa aberta no To Do. "mov:nb|proc|prot:<dígitos>": o número foi levado a
    outro caso e não volta a este. "add:prot:<dígitos>": protocolo acrescentado
    no CRM, que a tarefa do To Do não cita e o upsert apagava. Devolve quantas
    marcas mudaram alguma linha."""
    por_id = {m["id"]: m.get("arquivados") or {} for m in marcados or []
              if isinstance(m.get("arquivados"), dict) and m.get("arquivados")}
    mudou = 0
    for k in mapa.get("casos") or []:
        arq = por_id.get(k.get("id"))
        if not arq:
            continue
        antes = (k.get("fase"), k.get("nb"), k.get("processo"), list(k.get("protocolos") or []))
        fus = arq.get("fundido")
        if fus and k.get("fase") != "encerrado":
            k["fase"] = "encerrado"
            k["encerrado_em"] = k.get("encerrado_em") or (fus.get("em") if isinstance(fus, dict) else None)
        for chave_m in arq:
            partes = str(chave_m).split(":")
            if len(partes) != 3 or not partes[2]:
                continue
            acao, tipo, d = partes
            if acao == "mov" and tipo == "nb" and _dig(k.get("nb")) == d:
                k["nb"] = None
            elif acao == "mov" and tipo == "proc" and _dig(k.get("processo")) == d:
                k["processo"] = None
            elif acao == "mov" and tipo == "prot":
                k["protocolos"] = [p for p in k.get("protocolos") or [] if _dig(p) != d]
            elif acao == "add" and tipo == "prot" and d not in {_dig(p) for p in k.get("protocolos") or []}:
                k["protocolos"] = sorted((k.get("protocolos") or []) + [d])
        if antes != (k.get("fase"), k.get("nb"), k.get("processo"), list(k.get("protocolos") or [])):
            mudou += 1
    return mudou


def redirecionar_fundidos(mapa, marcados):
    """F221 · a tarefa do To Do do caso fundido continua aberta: o que ela trouxer
    (anotação, perícia, tarefa, pagamento) vai ao caso de destino, seguindo a
    cadeia de fusões, e não à casca encerrada. Sem isso a perícia anotada no
    To Do entrava de novo na casca, ao lado da que a fusão levou ao destino, e a
    tarefa voltava à casca a cada rodada. Devolve quantas linhas mudaram de caso."""
    para, fundido_em = {}, {}
    for m in marcados or []:
        arq = m.get("arquivados") if isinstance(m.get("arquivados"), dict) else {}
        fus = arq.get("fundido")
        if isinstance(fus, dict) and fus.get("para"):
            para[m["id"]] = fus["para"]
            fundido_em[m["id"]] = _dia_sp(fus["em"]) if fus.get("em") else ""

    def destino(k):
        vistos = set()
        while k in para and k not in vistos:
            vistos.add(k)
            k = para[k]
        return k

    n = 0
    # F857 · o "Concluir em" da tarefa aberta do caso fundido é o prazo do destino (Paulo, 28.11.2026: o CRM repete o To Do)
    mapa["prazos_fundidos"] = {destino(k["id"]): k.get("todo_prazo") for k in mapa.get("casos") or []
                               if k.get("id") in para and not k.get("encerrado_em")}   # a marca do CRM já encerrou a casca; encerrado_em vazio = tarefa aberta
    for chave in ("andamentos", "eventos", "tarefas", "tarefas_docs", "pagamentos"):
        for linha in mapa.get(chave) or []:
            if linha.get("caso_id") in para:
                if linha.get("_dia") and linha["_dia"] <= fundido_em[linha["caso_id"]]:
                    linha["_antes_da_fusao"] = linha["caso_id"]   # F1504 · mantém o id da linha que a fusão levou
                linha["caso_id"] = destino(linha["caso_id"])
                n += 1
    return n


# o nome que o Novo Cliente grava enquanto o CNIS não chega (F201) conta como vazio
RE_NOME_PROVISORIO = re.compile(r"\s*(Cliente\s+[\d.\-]*)?\s*")


def manter_dados_do_banco(mapa, banco, tabela="clientes", campos=("telefone", "dn", "nome")):
    """O CRM vence; a tarefa do To Do só preenche o que está vazio.

    Telefone e nascimento: tarefa sem telefone no corpo mandava null e apagava
    o que o app ou a importação do checklist (telefones_todo.py) tinham
    gravado — em 04/10/2026 foram 628 cadastros em minutos. Nome: o mais longo
    das tarefas do mesmo CPF desfazia o "Usar o nome do CNIS" (F198), e uma
    tarefa pessoal com o CPF no título renomeava o cliente.

    Com tabela="casos": o prazo fatal e a ⭐ marcados no CRM voltavam ao que a
    tarefa tinha (ou a nada) a cada 10 minutos. O To Do ainda preenche o caso
    sem prazo e acende a ⭐ apagada, mas não a apaga.

    Exceção (31.10.2026): a data que MUDOU no To Do desde a rodada anterior
    (casos.todo_prazo) vence a do CRM. Sem isso, o "Concluir em" adiado ou
    apagado no To Do nunca chegava, e o CRM guardava 185 datas vencidas.

    O lote do PostgREST exige as mesmas chaves em todas as linhas, então o
    valor do banco entra na linha em vez de a coluna sair dela."""
    por_id = {b["id"]: b for b in banco or []}
    for linha in mapa.get(tabela) or []:
        b = por_id.get(linha.get("id")) or {}
        for campo in campos:
            if (campo == "prazo" and "todo_prazo" in b
                    and (linha.get("todo_prazo") or None) != (b["todo_prazo"] or None)):
                continue                  # a data mudou no To Do: o To Do vence
            if campo == "importante" and b.get("todo_importante") is not None:
                # F373 · a ⭐ que mudou no To Do vence; a que não mudou é a do CRM, acesa ou apagada
                if bool(linha.get("todo_importante")) == bool(b["todo_importante"]):
                    linha[campo] = bool(b.get("importante"))
                continue
            v = b.get(campo)
            if v and not (campo == "nome" and RE_NOME_PROVISORIO.fullmatch(v)):
                linha[campo] = v


def datas_mudadas_no_todo(mapa, banco, novo=False):
    """(caso_id, data antiga, data nova) dos casos cujo "Concluir em" mudou no To Do desde a rodada anterior.
    F1257 · data apagada no To Do entra com nova = None: para o Paulo, tirar a data é concluir o retorno.
    F1564 · com o novo Anotar (novo), a data que o próprio CRM levou ao To Do, ou tirou dele, não é mudança: cada tarefa guarda a sua."""
    por_id = {b["id"]: b for b in banco or []}
    out = []
    for k in mapa.get("casos") or []:
        if "todo_prazo" not in k:
            continue
        b = por_id.get(k.get("id")) or {}
        velha, nova = b.get("todo_prazo"), k.get("todo_prazo")
        if velha and velha != nova and not (novo and (nova or None) == (b.get("prazo") or None)):
            out.append((k["id"], velha, nova))
    return out


def levar_datas_do_todo(url, chave, mapa, hoje):
    """Leva às tarefas do CRM as datas mudadas no To Do. Devolve os casos cuja data apagada deu lugar à próxima tarefa."""
    # F1170 · a data mudada no To Do leva junto a tarefa de anotação do caso que estava na data antiga (o
    # retorno do Planejado); sem isso o CRM seguia na data antiga mesmo com o caso já na nova
    # F1257 · data apagada no To Do conclui o retorno do CRM até a data antiga; data mudada conclui também o
    # retorno já vencido anterior a ela (alterar o Concluir em é o "concluir" do Paulo)
    # F1564 · com o novo Anotar, o prazo fatal só sai pela própria data, e a data apagada dá lugar à da próxima tarefa aberta
    novo, por_id, seguem = mapa.get("anotar_novo"), {k["id"]: k for k in mapa.get("casos") or []}, set()
    comum = "&natureza=neq.fatal" if novo else ""
    for kid, velha, nova in mapa.get("datas_mudadas_todo") or []:
        filtro = (f"/rest/v1/andamento_tarefas?caso_id=eq.{kid}&titulo=is.null"
                  "&concluida_em=is.null&todo_task_id=is.null")
        try:
            if nova is None:
                _rest(url, chave, "PATCH", f"{filtro}&lembrar_em=lte.{velha}" + (f"&or=(natureza.neq.fatal,lembrar_em.eq.{velha})" if novo else ""),
                      {"concluida_em": datetime.datetime.now(datetime.timezone.utc).isoformat()},
                      prefer="return=minimal")
                prox = novo and _rest(url, chave, "GET", f"{filtro}&lembrar_em=gte.{hoje}&select=lembrar_em&order=lembrar_em&limit=1")
                if prox and kid in por_id:           # a ponte a leva ao To Do na rodada seguinte (prazos_do_crm)
                    por_id[kid]["prazo"] = prox[0]["lembrar_em"]
                    seguem.add(kid)
                continue
            _rest(url, chave, "PATCH", f"{filtro}{comum}&lembrar_em=eq.{velha}",
                  {"lembrar_em": nova, "todo_lembrar": nova}, prefer="return=minimal")
            _rest(url, chave, "PATCH", f"{filtro}{comum}&lembrar_em=lt.{min(velha, hoje)}",
                  {"concluida_em": datetime.datetime.now(datetime.timezone.utc).isoformat()},
                  prefer="return=minimal")
        except Exception as e:                  # noqa: BLE001 — um caso não para a rodada
            print(f"  aviso: data do To Do não levada à tarefa do caso {kid} ({e})")
    return seguem


def sem_data_no_todo(mapa):
    """F1331 · casos cujo To Do não tem mais "Concluir em" ou foi concluído. A tarefa de anotação aberta que já foi
    levada ao To Do (todo_lembrar) e venceu fica sem par: para o Paulo, tirar a data ou concluir é concluir.
    Cobre o que a F1257 perde: a cópia da tarefa que sobrou aberta depois que a data já tinha saído do To Do."""
    return {k["id"] for k in mapa.get("casos") or []
            if "todo_prazo" in k and (not k["todo_prazo"] or k.get("fase") == "encerrado")}


def manter_lembrete(l, b):
    """O card das Aposentadorias futuras: título, data e intervalo editados no CRM
    vencem (responsavel_id não é enviado, o banco já o preserva). Exceção
    (31.10.2026): a data que MUDOU no To Do desde a rodada anterior
    (lembretes.todo_prazo) vence, como no casos.prazo; sem isso o lembrete adiado
    no To Do continuava vencido no Meu Dia. Só a conclusão no To Do desliga."""
    for campo in ("titulo", "proximo_em", "intervalo_meses"):
        if (campo == "proximo_em" and "todo_prazo" in b
                and (l.get("todo_prazo") or None) != (b["todo_prazo"] or None)):
            continue
        if b.get(campo) is not None:
            l[campo] = b[campo]
    if l["ativo"]:
        l["ativo"] = b.get("ativo", True)


def sem_hora_ja_no_banco(mapa, banco):
    """F624b · o evento sem hora (00:00) não entra quando o banco já tem, no
    mesmo caso, o mesmo tipo no mesmo dia de Brasília, com qualquer status
    (também o cancelado à mão): a chave inclui a hora, e o 09:00 antigo ou o
    evento com hora certa não impediam o 00:00 novo. Devolve quantos saíram."""
    def dia(dh):
        d = datetime.datetime.fromisoformat(dh.replace("Z", "+00:00"))
        if d.tzinfo:
            d = d.astimezone(datetime.timezone(datetime.timedelta(hours=-3)))
        return d.date().isoformat()
    ja = {(e["caso_id"], e["tipo"], dia(e["data_hora"])) for e in banco or []}
    ids = {e["id"] for e in banco or [] if e.get("id")}
    antes = len(mapa["eventos"])
    mapa["eventos"] = [e for e in mapa["eventos"]
                       if e["data_hora"][11:16] != "00:00" or e["id"] in ids
                       or (e["caso_id"], e["tipo"], e["data_hora"][:10]) not in ja]
    return antes - len(mapa["eventos"])


def respeitar_despacho(mapa, pendentes):
    """F291 · o "Concluir por hoje" do CRM marca a volta. Enquanto a ponte
    (ponte_despacho.py) não leva isso ao To Do, o caso despachado e ainda não levado
    entra com a data do despacho. Desde a F373 (02.11.2026) o despacho não apaga a ⭐,
    que segue a regra do todo_importante (manter_dados_do_banco)."""
    por_id = {}
    for p in pendentes or []:
        d = (p.get("ronda") or {}).get("despacho") or {}
        if (d.get("prazo") or d.get("concluido")) and not d.get("todo"):   # a consulta já filtra; a regra vale também sem ela
            por_id[p["id"]] = d
    n = 0
    for linha in mapa.get("casos") or []:
        d = por_id.get(linha.get("id"))
        if d is None:
            continue
        if d.get("prazo"):
            linha["prazo"] = d["prazo"]
        elif d.get("concluido"):
            linha["prazo"] = None          # F455 · o retorno concluído no CRM não volta pelo To Do antes da ponte
        n += 1
    return n


def remapear_clientes(mapa, cpf_para_id_existente):
    """[BUG 17.09.2026] Cliente cadastrado NO APP ganha id aleatório. Se a
    mesma pessoa também é tarefa do To Do, a importação seguinte tentava
    inserir a MESMA pessoa com o id determinístico, e o banco recusava pelo
    unique do CPF (clientes_cpf_key). O caso dela vinha logo atrás e caía na
    chave estrangeira (casos_cliente_id_fkey). Uma pessoa derrubava a rodada
    inteira, e o CRM passava dias sem sincronizar.

    Aqui o id determinístico cede ao id que JÁ está no banco, e as referências
    vão junto. Vale também para duas linhas do mesmo CPF dentro da própria
    importação (a tarefa de 🙏 Aposentadorias Futuras entra pelo NOME e pode
    receber o CPF do checklist depois): as duas viram uma só, porque mandar
    dois ids com o mesmo CPF no mesmo insert quebra do mesmo jeito.
    """
    troca, canonico = {}, {}
    fora = []
    for c in mapa.get("clientes") or []:
        cpf = (c.get("cpf") or "").strip()
        if not cpf:
            fora.append(c)
            continue
        alvo = cpf_para_id_existente.get(cpf) or uid("cliente", "cpf", cpf)
        if alvo != c["id"]:
            troca[c["id"]] = alvo
            c["id"] = alvo
        ja = canonico.get(alvo)
        if ja is None:
            canonico[alvo] = c
            fora.append(c)
            continue
        # duas linhas da mesma pessoa: fica o nome mais completo e o primeiro
        # dado preenchido de cada campo, que é a regra do resto do mapeamento
        if len(c.get("nome") or "") > len(ja.get("nome") or ""):
            ja["nome"] = c["nome"]
        for campo in ("dn", "telefone"):
            ja[campo] = ja.get(campo) or c.get(campo)
    if "clientes" in mapa:
        mapa["clientes"] = fora
    if troca:
        for k in mapa.get("casos") or []:
            k["cliente_id"] = troca.get(k["cliente_id"], k["cliente_id"])
        for tab in ("credenciais", "lembretes"):
            for l in mapa.get(tab, []):
                l["cliente_id"] = troca.get(l["cliente_id"], l["cliente_id"])
        for v in mapa.get("vinculos", []):
            for campo in ("cliente_id", "ligado_a"):
                if v.get(campo):
                    v[campo] = troca.get(v[campo], v[campo])
        notas = {}
        for cid, lst in (mapa.get("notas_ficha") or {}).items():
            dest = notas.setdefault(troca.get(cid, cid), [])
            dest += [n for n in lst if n not in dest]
        if "notas_ficha" in mapa:
            mapa["notas_ficha"] = notas
    return len(troca)


def separar_prazo_vazio(mapa):
    """P4 dos prazos (31.10.2026): a etapa do caso que o To Do manda sem data não leva a coluna prazo,
    porque o upsert apagava a data de entrega que o CRM deu ao pedido de documento. A tarefa pessoal
    (sem caso) segue como antes: nela a data é do To Do."""
    ts = mapa.get("tarefas") or []
    mapa["tarefas"] = [t for t in ts if not (t.get("caso_id") and t.get("prazo") is None)]
    mapa["tarefas_sem_prazo"] = [{c: v for c, v in t.items() if c != "prazo"}
                                 for t in ts if t.get("caso_id") and t.get("prazo") is None]


def tarefas_docs_de(andamentos):
    """Andamentos com "documentos solicitados: X; Y" viram itens 📄 do
    Checklist de Documentos Solicitados (ids determinísticos, inserção única).
    Chamar DEPOIS do anti-eco: o que o app já criou não é recriado."""
    out = {}
    for a in andamentos:
        m = RE_DOCS_SOLICITADOS.search(a["texto"])
        if not m:
            continue
        for it in [x.strip().rstrip(".") for x in re.split(r"[;,]", m.group(1))][:15]:
            if not it or len(it) > 80:
                continue
            did = uid("subtarefa", a["caso_id"], md5("📄 " + it))
            out.setdefault(did, {
                "id": did, "caso_id": a["caso_id"], "titulo": "📄 " + it,
                "prazo": None, "concluida": False,
                "concluida_em": None, "particular_de": None,
            })
    return list(out.values())


def _dia_sp(ts):
    """F1119 · o bloco do To Do é datado em São Paulo; a anotação das 21h em diante já é o dia seguinte em UTC."""
    try:
        t = datetime.datetime.fromisoformat(str(ts).replace("Z", "+00:00").replace(" ", "T"))
        return (t.astimezone(datetime.timezone(datetime.timedelta(hours=-3))) if t.tzinfo else t).date().isoformat()
    except ValueError:
        return str(ts)[:10]


def anti_eco(linhas, existentes_app):
    """Remove blocos importados do To Do que são eco de andamentos criados no
    app (a escrita dupla devolve o texto ao To Do; sem isto, duplicaria).
    existentes_app: conjunto de (caso_id, dia, md5(texto))."""
    out = []
    for a in linhas:
        if (a["caso_id"], a["_dia"], a["_md5"]) in existentes_app:
            continue
        # F1109 · no bloco do dia, cada fala escrita no CRM já é andamento próprio: sai do texto importado
        ini = a.get("_inicial") if a.get("_inicial") not in (None, "?") else None
        falas = falas_do_texto(ini, a["texto"])
        resto = [(i, t) for i, t in falas
                 if (a["caso_id"], a["_dia"], md5(RE_SUFIXO_TAREFA.sub("", t))) not in existentes_app]
        if not resto:
            continue
        if len(resto) < len(falas):
            a = dict(a, texto=" ".join((f"({i}): " if n else "") + t for n, (i, t) in enumerate(resto)),
                     autor_id=("__INICIAL__", resto[0][0]) if resto[0][0] else None)
        out.append(a)
    return out


def _limpar(a):
    return {k: v for k, v in a.items() if not k.startswith("_")}


# ── 💵 Pagamentos: cada item do checklist do To Do é uma parcela ─────────
RE_DATA_BR = re.compile(r"\b(\d{2})[./](\d{2})[./](\d{4})\b")
RE_DATA_PARCIAL = re.compile(r"\b\d{1,2}[./]\d{1,2}(?:[./]\d{2,4})?\b")
RE_VALOR_RS = re.compile(r"R\$\s*([\d.]+(?:,\d{2})?)")
RE_VALOR_DEC = re.compile(r"\b(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})\b")   # TDO-03 · "2020,00" também
RE_ANO_MES = re.compile(r"(?<![\d.,])20(?:1[5-9]|2\d|3[0-5])\.(?:0[1-9]|1[0-2])(?!\d|[.,]\d)")   # TDO-03
RE_VALOR_PONTO = re.compile(r"(?<![\d.,])(\d{3,6}\.\d{2})(?!\d|[.,]\d)")   # TDO-03 · "2025.00"
# número colado em letra ou símbolo ("Es@645351", "Ana.241223", "30%") é
# senha, código ou percentual, e não valor
RE_VALOR_NUM = re.compile(r"(?<![\w@*.=/#-])(\d{2,7})(?![\w@*%-])")
RE_URL = re.compile(r"\S+://\S*")
RE_FONE = re.compile(r"\(?\b\d{2}\)?[\s.-]*9?\d{4}[\s.-]?\d{4}\b")
RE_DIGITOS = re.compile(r"\d+(?:[./-]\d+)*")
# TDO-03 · ano em contexto de data não é valor: depois de "MM/" (10/2023), de 1950 a 2099,
# ou depois de mês, em, até, desde, de, ano, DIB, DER e DIP quando está entre 2015 e 2035.
# "pagou 2000", "mais 2000", "Março 2000" e "até 2000" seguem valor.
_MES = (r"\b(?:jan(?:eiro)?|fev(?:ereiro)?|mar(?:ço|co)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?"
        r"|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?)\b\.?\s*(?:de\s+|/\s*)?")
_ANO_RECENTE = r"20(?:1[5-9]|2\d|3[0-5])\b"
RE_ANO = re.compile(r"\b(?:[12]?\d|3[01])\s*(?:de\s+|/\s*)" + _MES + "(?:" + _ANO_RECENTE + ")?"   # "15 de março de 2026": o dia também
                    + r"|\b(?:[12]?\d|3[01])\s+" + _MES + _ANO_RECENTE   # "15 mar 2026" (sem "de", apenas com o ano)
                    + r"|\b\d{1,2}[/.](?:19[5-9]\d|20\d{2})\b|\b\d{1,2}[/.]\d{1,2}\s+" + _ANO_RECENTE + "|" + _MES + _ANO_RECENTE
                    + r"|\b(?:em|até|ate|desde|de|ano|dib|der|dip|ref\.?|referente\s+a|para|durante|retroativo"
                    r"|compet[êe]ncia|vencimento|exerc[íi]cio)\s*:?\s+" + _ANO_RECENTE
                    + r"|(?<=\d{4})\s+a\s+" + _ANO_RECENTE + r"|\(\s*" + _ANO_RECENTE + r"\s*\)", re.I)
RE_ANO_SOLTO = re.compile(r"^" + _ANO_RECENTE)
VALOR_MAX = 500_000      # parcela acima disso é número lido como valor


def _num_br(s):
    try:
        v = float(s.replace(".", "").replace(",", "."))
    except ValueError:
        return None
    return v if v > 0 else None


def _sem_numeros_longos(t):
    """Telefone, e o que tem 7 dígitos ou mais com ou sem pontuação (processo,
    NB, CPF, CNPJ, protocolo), saem antes de procurar o número solto."""
    t = RE_FONE.sub(" ", t)
    return RE_DIGITOS.sub(lambda m: " " if len(re.sub(r"\D", "", m.group())) >= 7 else m.group(), t)


def valor_do_item(texto):
    """O valor da parcela: R$ explícito > número com centavos > o MAIOR
    número solto (o 500 de "2ª parcela 500", nunca o 2 nem o 10/09).

    O que não parece dinheiro não vira valor: em 17.10.2026, 17 parcelas
    passavam de R$ 500 mil (processo, protocolo, telefone, senha) e 195 eram o
    CPF do cliente lido como R$ 131 a R$ 998."""
    t = RE_URL.sub(" ", RE_DATA_BR.sub(" ", texto or ""))
    m = RE_VALOR_RS.search(t) or RE_VALOR_DEC.search(t)
    if not m:
        t = RE_ANO_MES.sub(" ", t)   # "2025.12" é ano.mês
    p = None if m else RE_VALOR_PONTO.search(t)
    if m:
        v = _num_br(m.group(1))
    elif p:
        v = float(p.group(1))   # "2025.00", "2025.50": centavos com ponto
    else:
        t = RE_DATA_PARCIAL.sub(" ", RE_ANO.sub(" ", _sem_numeros_longos(t)))
        achados = RE_VALOR_NUM.findall(t)
        # TDO-03 · ano recente solto (2015 a 2035) nunca é o valor; "pagou 2000" segue valor
        achados = [x for x in achados if not RE_ANO_SOLTO.match(x)]
        ns = [n for n in (_num_br(x) for x in achados) if n]
        v = max(ns) if ns else None
    return v if v and v <= VALOR_MAX else None


def data_do_item(texto):
    m = RE_DATA_BR.search(texto or "")
    return f"{m.group(3)}-{m.group(2)}-{m.group(1)}" if m else None


# F1065f · texto livre que é cadastro, e não parcela (04.12.2026: 227 linhas abertas assim viravam cobrança na iniciativa)
RE_NAO_HON_FORTE = re.compile(r"^(?:protocolo|processo(?:\s+judicial)?\s*(?:n[º°o]\.?)?\s*:?\s*\d|proc\.|tjsp|trf\d|https?://|rg\b|matr[íi]cula|chave web|cnpj|bo\s+\w*\d)", re.I)
RE_NAO_HON = re.compile(
    r"^(?:(?:ex-?)?espos[ao]|marido|filh[oa]|m[ãa]e|pai|irm[ãa]o?|sogr[oa]|amig[oa]|menor sob guarda|telefone|contato com|ligar\b"
    r"|rua\b|margem\b|certid[ãa]o|portal da oab|ver pelo portal|acesso pelo|n[ãa]o cadastrado|n[ãa]o salvei|tem pasta"
    r"|documentos usados|vai fazer requerimento|benef[íi]cio assistencial para|b\d{1,3}$|@|\d{3}\.\d{3}\.\d{3}-\d{2}|\(?\d[\d\s()\-\u202c]{7,})"
    r"|\banos de idade\b", re.I)
RE_HON = re.compile(r"honor|parcela|pag|R\$|receb|saldo|entrada|valor|reais|quit|acerto|contrat|acordo|devendo|deve\b|pix|boleto|cobr|%", re.I)


def nao_honorario(texto):
    """'protocolo', 'cadastro' ou None: o item do checklist de 💵 Pagamentos é dado do cliente
    (protocolo, processo, parente, telefone, endereço, idade), e não parcela."""
    t = (texto or "").strip()
    if RE_NAO_HON_FORTE.match(t):
        return "protocolo"
    if RE_NAO_HON.search(t) and not RE_HON.search(t):
        return "cadastro"
    return None


def e_parcela(texto, cpf_cliente=None):
    """O item do checklist de 💵 Pagamentos é parcela, ou dado do cliente?

    A classificação das outras listas vale aqui: senha, CPF, telefone,
    protocolo, parceria e aniversário não viram parcela (em 17.10.2026 havia
    125 senhas na descrição de parcelas, visíveis na aba). Texto livre continua
    parcela ("Pagou tudo"); número puro é parcela quando é valor ("500") ou
    vencimento ("10/11/2026"); e "R$500,00" colado não é senha."""
    t = (texto or "").strip()
    if re.fullmatch(r"R\$\s*[\d.]+(?:,\d{2})?", t):
        return True
    if nao_honorario(t):
        return False
    tipo, _ = classificar_item_checklist(t, cpf_cliente)
    if tipo in ("dado", "protocolo") and re.fullmatch(r"[\d\s./\-]+", t):
        return bool(valor_do_item(t) or data_do_item(t))
    return tipo in ("tarefa", "nome", "vazio")


def pagamento_do_item(kid, item, cid=None):
    """Item do checklist -> linha de `pagamentos`. Concluído no To Do =
    recebido (pago_em = quando marcou, senão a data escrita no item);
    aberto = a receber (a data escrita vira vencimento).

    O dinheiro é do CLIENTE: `cliente_id` é o vínculo que a aba Pagamentos da
    ficha usa. `caso_id` é uma cortesia — existe quando a parcela nasceu de um
    caso, e fica vazia quando o cliente só tem o acerto de honorários."""
    if not (item.get("id") and (item.get("texto") or "").strip()):
        return None
    texto = item["texto"].strip()
    feito = bool(item.get("feito"))
    data = data_do_item(texto)
    return {
        "todo_item_id": item["id"], "caso_id": kid, "cliente_id": cid,
        "descricao": texto, "valor": valor_do_item(texto),
        "status": "recebido" if feito else "aberto",
        "pago_em": (item.get("feito_em") or data) if feito else None,
        "vencimento": None if feito else data,
    }


# ── saída SQL (primeira carga via psql) ───────────────────────────────────

def _sql_val(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, tuple):  # ("__INICIAL__", "P") -> subselect
        return f"(select id from colaboradores where inicial = '{v[1]}')"
    if isinstance(v, (list, dict)):  # jsonb (ex.: protocolos)
        return "'" + json.dumps(v, ensure_ascii=False).replace("'", "''") + "'::jsonb"
    return "'" + str(v).replace("'", "''") + "'"


def _sql_insert(tabela, linhas, conflito="do nothing", update_cols=(), chave="id"):
    linhas = [_limpar(l) for l in linhas]
    if not linhas:
        return ""
    cols = list(linhas[0].keys())
    out = []
    for i in range(0, len(linhas), 500):
        vals = ",\n".join(
            "(" + ", ".join(_sql_val(l[c]) for c in cols) + ")"
            for l in linhas[i:i + 500]
        )
        # "col = expr" vai como está (o CRM vence); o nome solto, excluded.col
        acao = (f"do update set " + ", ".join(c if "=" in c else f"{c} = excluded.{c}"
                                              for c in update_cols)
                if update_cols else conflito)
        out.append(f"insert into {tabela} ({', '.join(cols)}) values\n{vals}\n"
                   f"on conflict ({chave}) {acao};")
    return "\n\n".join(out)


def gerar_sql(mapa):
    return "\n\n".join(filter(None, [
        "begin;",
        # o CRM vence, como no manter_dados_do_banco: o To Do só preenche o vazio
        _sql_insert("clientes", mapa["clientes"],
                    update_cols=("nome = case when coalesce(clientes.nome, '') ~ "
                                 r"'^\s*(Cliente\s+[0-9.-]*)?\s*$' then excluded.nome else clientes.nome end",
                                 "dn = coalesce(nullif(clientes.dn, ''), excluded.dn)",
                                 "telefone = coalesce(nullif(clientes.telefone, ''), excluded.telefone)")),
        # senha nova editada no app nunca é sobrescrita: conflito = do nothing
        _sql_insert("credenciais", mapa.get("credenciais", [])),
        _sql_insert("vinculos", mapa.get("vinculos", []), chave="cliente_id, ligado_a"),
        _sql_insert("casos", mapa["casos"],
                    update_cols=("fase", "prazo = case when excluded.todo_prazo is distinct from "
                                 "casos.todo_prazo then excluded.prazo "
                                 "else coalesce(casos.prazo, excluded.prazo) end",
                                 "todo_prazo",
                                 # F373 · a ⭐ que mudou no To Do vence; a que não mudou fica a do CRM
                                 "importante = case when casos.todo_importante is null "
                                 "then casos.importante or excluded.importante "
                                 "when excluded.todo_importante is distinct from casos.todo_importante "
                                 "then excluded.importante else casos.importante end",
                                 "todo_importante",
                                 "beneficio = coalesce(casos.beneficio, excluded.beneficio)",
                                 "parceria", "protocolos",
                                 "nb", "processo", "origem_lista", "encerrado_em", "pre_caso")),
        _sql_insert("andamentos", mapa["andamentos"]),
        _sql_insert("eventos", mapa["eventos"], chave="caso_id,tipo,data_hora"),
        _sql_insert("tarefas", mapa["tarefas"],
                    # F868 · a tarefa pessoal do To Do (sem caso) segue a data do To Do, inclusive a data apagada
                    update_cols=("prazo = case when excluded.caso_id is null then excluded.prazo "
                                 "else coalesce(excluded.prazo, tarefas.prazo) end", "concluida", "concluida_em", "anotacoes_todo",
                                 "titulo", "lista", "todo_lido")),
        # só o item marcado mexe no status: aberto -> recebido, nunca o contrário
        _sql_insert("pagamentos", mapa.get("pagamentos", []), chave="todo_item_id",
                    update_cols=("descricao", "valor",
                                 "status = case when excluded.status = 'recebido' "
                                 "then excluded.status else pagamentos.status end",
                                 "pago_em = case when excluded.status = 'recebido' "
                                 "then excluded.pago_em else pagamentos.pago_em end",
                                 "vencimento")),
        _sql_insert("lembretes", mapa.get("lembretes", []),
                    update_cols=("detalhes",
                                 "proximo_em = case when excluded.todo_prazo is distinct from "
                                 "lembretes.todo_prazo then excluded.proximo_em "
                                 "else coalesce(lembretes.proximo_em, excluded.proximo_em) end",
                                 "todo_prazo", "ativo")),
        _sql_insert("tarefas", mapa.get("tarefas_docs", [])),
        "commit;",
    ]))


# ── modo REST (Supabase) ──────────────────────────────────────────────────

class BancoRecusou(Exception):
    """O banco disse não, e disse por quê. Erro esperado, não acidente."""


def _rest(url, chave, metodo, caminho, corpo=None, prefer=None):
    req = urllib.request.Request(
        url.rstrip("/") + caminho,
        data=json.dumps(corpo).encode() if corpo is not None else None,
        method=metodo,
        headers={
            # A chave nova do Supabase (sb_secret_…/sb_publishable_…) NÃO é
            # JWT: mandada em Authorization, o gateway tenta ler como JWT e
            # recusa TUDO com "Invalid API key". Ela vai SÓ no apikey; apenas
            # a chave legada (eyJ…) vai também como Bearer.
            "apikey": chave,
            **({"Authorization": f"Bearer {chave}"} if chave.startswith("eyJ") else {}),
            "Content-Type": "application/json",
            **({"Prefer": prefer} if prefer else {}),
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        # O CORPO DA RESPOSTA É O DIAGNÓSTICO. O PostgREST diz qual coluna não
        # existe, qual restrição foi violada e em que linha — e `HTTP Error
        # 400: Bad Request` sozinho, que é o que o traceback mostrava, não diz
        # nada. Dezessete minutos de crawl para depois não saber o que houve.
        detalhe = e.read().decode("utf-8", "replace")[:500]
        tabela = caminho.split("?")[0].rsplit("/", 1)[-1]
        recado = f"o banco recusou {metodo} em '{tabela}' ({e.code}): {detalhe}"
        if e.code == 401:
            # diagnóstico sem expor a chave: separa chave errada, URL errada
            # e lixo colado no segredo (espaço, aspas, quebra de linha)
            fmt = ("legada (eyJ…)" if chave.startswith("eyJ")
                   else "nova (sb_…)" if chave.startswith("sb_")
                   else "IRRECONHECÍVEL (não começa com eyJ nem sb_)")
            ref = url.split("//")[-1].split(".")[0]
            recado += (f"\nchave usada: {len(chave)} caracteres, formato {fmt}; "
                       f"projeto alvo: {ref} — confira com o testador do 🩺 "
                       "e confira também o segredo SUPABASE_URL.")
        if "PGRST204" in detalhe or "does not exist" in detalhe or "schema cache" in detalhe:
            recado += ("\nFalta coluna no banco: rode crm/fase2/schema_por_em_dia.sql "
                       "no Supabase e tente de novo.")
        raise BancoRecusou(recado)



def soltas_orfas(mapa, tarefas_banco, cards_banco, minimo=50):
    """F868 · tarefa pessoal e card de aposentadoria vindos do To Do (id uuid5, do uid()) cuja tarefa sumiu
    do To Do (apagada ou movida de lista, que troca o id) ficavam abertos com a data antiga, nas Vencidas.
    Devolve (ids de tarefas a concluir, ids de cards a desligar). Leitura do To Do pequena demais = nada."""
    if len(mapa.get("casos") or []) < minimo:
        return [], []
    vivas = {t["id"] for t in mapa.get("tarefas") or []}
    vivos = {l["id"] for l in mapa.get("lembretes") or []}
    v5 = lambda i: len(i or "") == 36 and i[14] == "5"
    return ([t["id"] for t in tarefas_banco if v5(t["id"]) and t["id"] not in vivas],
            [l["id"] for l in cards_banco if l.get("tid") and l["id"] not in vivos])


def faxina_soltas(url, chave, mapa):
    tb = _rest_todas(url, chave, "/rest/v1/tarefas?caso_id=is.null&particular_de=not.is.null"
                                 "&or=(concluida.is.null,concluida.is.false)&select=id")
    cb = _rest_todas(url, chave, "/rest/v1/lembretes?tipo=eq.aposentadoria_futura&ativo=is.true"
                                 "&select=id,tid:detalhes->>todo_task_id")
    tf, cd = soltas_orfas(mapa, tb, cb)
    agora = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
    for i in tf[:LIMITE_FAXINA]:
        _rest(url, chave, "PATCH", f"/rest/v1/tarefas?id=eq.{i}", {"concluida": True, "concluida_em": agora, "todo_lido": None},
              prefer="return=minimal")
    for i in cd[:LIMITE_FAXINA]:
        _rest(url, chave, "PATCH", f"/rest/v1/lembretes?id=eq.{i}", {"ativo": False}, prefer="return=minimal")
    if tf or cd:
        print(f"  F868 · sumiram do To Do: {len(tf)} tarefa(s) pessoal(is) concluída(s), {len(cd)} card(s) desligado(s)")

def _rest_todas(url, chave, caminho, pagina=1000):
    """GET completo: o Supabase corta qualquer resposta em 1000 linhas, sem
    avisar. Foi assim que um caso escapou do remapeamento — o todo_task_id
    dele existia no banco, só que da linha 1001 em diante, e o insert com id
    novo caía no unique (23505) toda rodada."""
    tudo, salto = [], 0
    while True:
        lote = _rest(url, chave, "GET",
                     f"{caminho}&limit={pagina}&offset={salto}") or []
        tudo.extend(lote)
        if len(lote) < pagina:
            return tudo
        salto += pagina


def existentes_no_banco(url, chave, mapa):
    """[E2 · 29.09.2026] O QUE A RODADA PRECISA SABER DO BANCO, CALCULADO LÁ.

    O plano gratuito do Supabase dá 5 GB de tráfego de saída por mês. Para
    remapear ids, reconhecer mudança de lista e preservar processo/NB, a rodada
    baixava a carteira inteira de casos e o CPF de todos os clientes (1,2 MB),
    e a sincronização a cada 10 minutos faria disso 100 MB por dia. Agora ela
    manda ao banco as tarefas que leu (entrada, que não conta) e recebe só as
    exceções (crm/fase2/schema_sync_leve.sql), algumas dezenas de KB.

    Devolve None quando o banco não tem a função ou respondeu fora do esperado:
    a rodada segue pelo caminho antigo, que continua certo, só mais caro.
    """
    casos = [k for k in mapa.get("casos") or [] if k.get("todo_task_id")]
    vivos = sorted({k["todo_task_id"] for k in casos})
    consultar = sorted({(l.get("detalhes") or {}).get("todo_task_id")
                        for l in mapa.get("lembretes") or []} - {None} - set(vivos))
    sem_numero = sorted({k["todo_task_id"] for k in casos
                         if not (k.get("processo") and k.get("nb"))})
    try:
        r = _rest(url, chave, "POST", "/rest/v1/rpc/crm_sync_existentes",
                  {"vivos": vivos, "consultar": consultar, "sem_numero": sem_numero})
    except Exception:                      # noqa: BLE001 — sem a função, o caminho antigo
        return None
    if not isinstance(r, dict) or any(c not in r for c in
                                      ("clientes", "trocas", "novas", "orfaos", "numeros")):
        return None
    r["consultar"] = consultar
    return r


def subir_rest(mapa):
    url = (os.environ.get("SUPABASE_URL") or "").strip()
    chave = (os.environ.get("SUPABASE_SERVICE_KEY") or "").strip()
    if not url or not chave:
        sys.exit("Defina SUPABASE_URL e SUPABASE_SERVICE_KEY (ver COMO-INSTALAR.md).")

    colab = {c["inicial"]: c["id"]
             for c in _rest(url, chave, "GET", "/rest/v1/colaboradores?select=id,inicial")}

    def resolver(linhas):
        out = []
        for l in linhas:
            l = _limpar(l)
            for campo in ("autor_id", "particular_de"):
                if isinstance(l.get(campo), tuple):
                    l[campo] = colab.get(l[campo][1])
            out.append(l)
        return out

    # E2 · o banco responde só as exceções; sem a função, o caminho antigo
    ex = existentes_no_banco(url, chave, mapa)
    print("  consulta ao banco: " + ("só as exceções (E2)" if ex is not None
                                     else "carteira inteira (sem crm_sync_existentes)"))

    # clientes que já existem no banco pelo CPF (inclusive cadastrados no app,
    # que têm id aleatório): o id determinístico cede ao que está lá, senão o
    # unique do CPF recusa a pessoa e a chave estrangeira derruba o caso dela
    if ex is not None:
        cpf_para_id = {cpf: cid for cpf, cid in ex["clientes"]}
    else:
        cli_exist = _rest_todas(url, chave,
                                "/rest/v1/clientes?cpf=not.is.null&select=id,cpf")
        cpf_para_id = {(c.get("cpf") or "").strip(): c["id"]
                       for c in cli_exist if (c.get("cpf") or "").strip()}
    nc = remapear_clientes(mapa, cpf_para_id)
    manter_dados_do_banco(mapa, _rest_todas(url, chave, "/rest/v1/clientes?select=id,telefone,dn,nome"))
    # o CPF que o CRM pôs na ficha vinda do To Do sem CPF: a tarefa mandava null
    # e o apagava. Sem leitura nova: o E2 (e o caminho antigo) já trazem todo
    # cliente cujo id não é o do próprio CPF, que são os únicos em que o CPF do
    # banco pode divergir do da linha. O id não muda: o remapeamento já correu.
    manter_dados_do_banco(mapa, [{"id": cid, "cpf": cpf} for cpf, cid in cpf_para_id.items()],
                          campos=("cpf",))
    if nc:
        print(f"  clientes remapeados para ids já existentes: {nc}")

    # casos que já existem no banco (inclusive criados no app): remapear
    if ex is not None:
        trocas = {tid: kid for tid, kid in ex["trocas"]}
        novas = set(ex["novas"])
        # só os órfãos: quem já está no banco vem de "tarefa lida e não nova"
        exist = ex["orfaos"]
        ja_no_banco = {k["todo_task_id"] for k in mapa["casos"]
                       if k.get("todo_task_id") and k["todo_task_id"] not in novas}
    else:
        exist = _rest_todas(url, chave,
                            "/rest/v1/casos?todo_task_id=not.is.null"
                            "&select=id,todo_task_id,processo,nb,cliente_id,titulo,fase,"
                            "beneficio,pre_caso,origem_lista,precaso,mover_para")
        trocas = {c["todo_task_id"]: c["id"] for c in exist}
        ja_no_banco = None
    if mapa.get("marca_caso"):
        try:
            ids = [c["id"] for c in _rest_todas(url, chave, "/rest/v1/casos?select=id&order=id")]
            nm = trocas_pela_marca(mapa["marca_caso"], ids, trocas)
            if nm:
                print(f"  casos reconhecidos pela marca no corpo: {nm}")
        except Exception as e:  # noqa: BLE001  a marca é melhoria; não derruba a sincronização
            print("  aviso: leitura da marca falhou:", e)
    # F1288 · TDO-02 · o id de cada caso antes de remapear e adotar: o que continuar igual e vier de tarefa nova é caso novo
    id_antes = {k.get("todo_task_id"): k["id"] for k in mapa.get("casos") or [] if k.get("todo_task_id")}
    novas_tids = novas if ex is not None else set(id_antes) - set(trocas)
    n = remapear_casos(mapa, trocas)
    if n:
        print(f"  casos remapeados para ids já existentes: {n}")

    # [BUG 20.09.2026] MOVER A TAREFA DE LISTA NO TO DO TROCA O ID DELA. A
    # Microsoft apaga e recria a tarefa, então o mesmo cliente, ao andar de
    # 🌻 INSS para 🖥 Conselho e depois para 👪 Judicial, virava TRÊS casos
    # abertos aqui, cada um guardando o prazo que tinha no dia da mudança. Era
    # isso que enchia o 🗓️ Planejado de datas de julho e agosto: 445 casos com
    # prazo, dos quais 203 eram fantasmas de tarefas que não existem mais.
    # A FAXINA NÃO PODE DERRUBAR A SINCRONIZAÇÃO. Ela é melhoria; o que não
    # pode faltar é o To Do chegar ao CRM. Qualquer tropeço aqui vira aviso.
    paulo = _paulo_id(url, chave)
    try:
        # F602 · os pares que só o Paulo decide ficam no 🧹 Cuidar do acervo
        cfg_pares = _cfg_ler(url, chave, "precaso_pares") or {}
        escolhas = cfg_pares.get("escolhas") or {}
        pares = []
        adotados, encerrar = casos_movidos(mapa, exist, ja_no_banco=ja_no_banco,
                                           pares=pares, escolhas=escolhas)
        if adotados:
            print(f"  casos que mudaram de lista no To Do (id novo, mesmo caso): {adotados}")
        # a tarefa nova do par fica fora até a escolha; nada dela entra
        segurados = {p["nova_id"] for p in pares}
        if segurados:
            tirar_casos(mapa, segurados)
        antigos = {p.get("nova") for p in cfg_pares.get("pares") or []}
        for p in pares:
            if p.get("nova") not in antigos:
                _mencionar(url, chave, paulo,
                           f"🧹 Cuidar do acervo: a tarefa \"{p.get('titulo')}\" "
                           f"({p.get('lista')}) pode ser de {len(p['candidatos'])} pré-casos do "
                           "mesmo cliente. Escolha qual é em \"Pré-casos a identificar\".")
        vivas = {k.get("todo_task_id") for k in mapa.get("casos") or []}
        _cfg_gravar(url, chave, "precaso_pares", {
            "pares": pares,
            "escolhas": {t: e for t, e in escolhas.items() if t in vivas},
            "em": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")})

        # F602 · os três estados do pré-caso (Ativo, Futuro, Arquivo)
        try:
            pc_lemb = _rest_todas(url, chave,
                                  "/rest/v1/casos?pre_caso=is.true&fase=eq.encerrado"
                                  "&precaso->>lembrete_id=not.is.null"
                                  "&select=id,cliente_id,precaso,mover_para")
            # F1180 · o Futura do CRM, ainda sem card, espera o colaborador mover a tarefa (passo (e))
            pc_lemb += _rest_todas(url, chave,
                                   "/rest/v1/casos?pre_caso=is.true&fase=eq.encerrado"
                                   "&precaso->>lembrete_id=is.null&mover_para=not.is.null"
                                   "&select=id,cliente_id,precaso,mover_para,todo_task_id")
            l_banco = _rest_todas(url, chave,
                                  "/rest/v1/lembretes?tipo=eq.aposentadoria_futura"
                                  "&select=id,cliente_id,ativo,tid:detalhes->>todo_task_id")
        except BancoRecusou as e:
            print(f"  aviso: estados do pré-caso não lidos ({e})")
            pc_lemb, l_banco = None, None
        if pc_lemb is not None:
            vivos_mapa = sum(1 for k in mapa.get("casos") or [] if k.get("fase") != "encerrado")
            jnb = ja_no_banco if ja_no_banco is not None else {c["todo_task_id"] for c in exist}
            pc_patch, l_patch, encerrar = estados_precaso(
                mapa, encerrar, {c["id"]: c for c in exist}, pc_lemb, l_banco,
                ja_no_banco=jnb, completo=vivos_mapa >= 50)
            for cid, corpo in pc_patch:
                _rest(url, chave, "PATCH", f"/rest/v1/casos?id=eq.{cid}", corpo,
                      prefer="return=minimal")
            for lid, corpo in l_patch:
                if lid:
                    _rest(url, chave, "PATCH", f"/rest/v1/lembretes?id=eq.{lid}", corpo,
                          prefer="return=minimal")
                    for l in mapa.get("lembretes") or []:   # o upsert não religa o card
                        if l["id"] == lid:
                            l["ativo"] = False
            if pc_patch:
                print(f"  pré-casos que mudaram de estado pelo To Do: {len(pc_patch)}")

        if encerrar:
            print(f"  casos fantasmas a encerrar (a tarefa sumiu do To Do): {len(encerrar)}")
        feitos, falhas = 0, 0
        for cid, titulo in encerrar[:LIMITE_FAXINA]:
            try:
                _rest(url, chave, "PATCH", f"/rest/v1/casos?id=eq.{cid}",
                      {"fase": "encerrado",
                       "encerrado_em": datetime.datetime.now(datetime.timezone.utc)
                           .isoformat(timespec="seconds")},
                      prefer="return=minimal")
                feitos += 1
            except Exception as e:                      # noqa: BLE001
                falhas += 1
                if falhas <= 3:
                    print(f"  aviso: não encerrei o caso fantasma {cid}: {e}")
        if feitos or falhas:
            print(f"  fantasmas encerrados nesta rodada: {feitos}"
                  + (f", falharam {falhas}" if falhas else "")
                  + (f", faltam {len(encerrar) - LIMITE_FAXINA} para a próxima"
                     if len(encerrar) > LIMITE_FAXINA else ""))
    except Exception as e:                              # noqa: BLE001
        print(f"::warning::A faxina dos casos fantasmas falhou ({type(e).__name__}: {e}). "
              "A sincronização seguiu normalmente.")
    try:
        faxina_soltas(url, chave, mapa)
    except Exception as e:                              # noqa: BLE001
        print(f"::warning::A faxina das tarefas pessoais e cards falhou ({type(e).__name__}: {e}).")

    # MERGE NÃO-DESTRUTIVO do processo/NB: o upsert manda a linha INTEIRA, e
    # tarefa sem número no To Do mandava processo=null — apagando, toda hora,
    # o CNJ que o Paulo tinha acabado de vincular pela coleta do PJe (e a
    # importação voltava a perguntar pelos mesmos processos). To Do com valor
    # continua mandando; To Do vazio deixa o que o app gravou.
    if ex is not None:
        # o mesmo "o que o banco tem" do caminho antigo, montado das exceções:
        # tarefa já conhecida (com os números guardados, se chegou sem eles) e
        # caso órfão, que o adotado herda com processo e NB
        numeros = {tid: (proc, nb) for tid, proc, nb in ex["numeros"]}
        guardado = {}
        for k in mapa["casos"]:
            if k.get("todo_task_id") in ja_no_banco:
                proc, nb = numeros.get(k["todo_task_id"], (None, None))
                guardado[k["id"]] = {"processo": proc, "nb": nb}
        for o in exist:
            guardado[o["id"]] = o
        exist_por_task = {tid: trocas.get(tid) or uid("caso", tid)
                          for tid in ex["consultar"] if tid not in novas}
    else:
        guardado = {c["id"]: c for c in exist}
        exist_por_task = {c["todo_task_id"]: c["id"] for c in exist}
    resgatados = 0
    for k in mapa["casos"]:
        b = guardado.get(k["id"])
        if not b:
            continue
        for campo in ("processo", "nb"):
            if not k.get(campo) and b.get(campo):
                k[campo] = b[campo]
                resgatados += 1
    if resgatados:
        print(f"  processo/NB preservados do banco (To Do vazio): {resgatados}")

    # O PRAZO FATAL, A ⭐ E A ESPÉCIE MARCADOS NO CRM NÃO VOLTAM AO DA TAREFA. A
    # equipe registra no CRM desde outubro; a tarefa sem data apagava o prazo
    # posto no caso (F38), e a sem espécie reconhecível apagava a do catálogo
    # do CRM (ou a trocava pelo nome do To Do). Só os casos abertos com algum
    # deles, e não a carteira (E2); no encerrado, a espécie vazia não vai (abaixo).
    banco_casos = _rest_todas(
        url, chave, "/rest/v1/casos?todo_task_id=not.is.null&fase=neq.encerrado"
                    "&or=(prazo.not.is.null,importante.is.true,todo_importante.not.is.null,beneficio.not.is.null)"
                    "&select=id,prazo,todo_prazo,importante,todo_importante,beneficio")
    manter_dados_do_banco(mapa, banco_casos, "casos", ("prazo", "importante", "beneficio"))
    mapa["anotar_novo"] = str(_cfg_ler(url, chave, "anotar_novo")) == "1"
    mapa["datas_mudadas_todo"] = datas_mudadas_no_todo(mapa, banco_casos, mapa["anotar_novo"])
    sem_hora = sorted({e["caso_id"] for e in mapa.get("eventos") or [] if e["data_hora"][11:16] == "00:00"})
    banco_ev = []
    for i in range(0, len(sem_hora), 100):
        banco_ev += _rest_todas(url, chave, "/rest/v1/eventos?select=id,caso_id,tipo,data_hora"
                                "&caso_id=in.(" + ",".join(sem_hora[i:i + 100]) + ")")
    n_sh = sem_hora and sem_hora_ja_no_banco(mapa, banco_ev)
    if n_sh:
        print(f"  eventos sem hora já no banco no mesmo dia (não gravados): {n_sh}")
    # F1070 · o evento cujo id já existe (remarcado no CRM) só é "ignorado" após o banco recusar a chave
    # primária: eram cerca de 2.300 erros por dia no Postgres. A gravação só insere, então ele não vai.
    ev_ids = [e["id"] for e in mapa.get("eventos") or [] if e.get("id")]
    ja_ids = set()
    for i in range(0, len(ev_ids), 100):
        ja_ids |= {r["id"] for r in _rest_todas(url, chave, "/rest/v1/eventos?select=id&id=in.("
                                                + ",".join(ev_ids[i:i + 100]) + ")")}
    mapa["eventos"] = [e for e in mapa.get("eventos") or [] if e.get("id") not in ja_ids]
    n_desp = respeitar_despacho(mapa, _rest_todas(
        url, chave, "/rest/v1/casos?todo_task_id=not.is.null&ronda->despacho=not.is.null"
                    "&ronda->despacho->>todo=is.null&select=id,ronda"))
    if n_desp:
        print(f"  despachados no CRM ainda sem ponte (data de volta mantida): {n_desp}")

    # TDO-02 · trava de criação em massa, antes dos passos do Escritório (que gravam no cadastro)
    try:
        aplicar_trava_massa(url, chave, mapa, novas_tids, id_antes, paulo,
                            datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date().isoformat())
    except Exception as e:   # noqa: BLE001  a trava é proteção; a sincronização segue
        print(f"  aviso: trava de criação em massa não avaliada ({type(e).__name__})")

    # A LISTA 💵 PAGAMENTOS É A ABA PAGAMENTOS DO CLIENTE, NÃO UM CASO.
    # Mesmo princípio de 🙏 Aposentadorias Futuras -> aba 🔔 Lembretes: lista do
    # To Do não vira processo. Uma tarefa criada direto na lista de pagamentos
    # nascia como um segundo "caso" do cliente, disputando a ficha com o
    # processo de verdade. Agora ela não vira caso: as parcelas chegam à aba
    # pelo cliente_id, e o que estava escrito no corpo entra na linha do tempo
    # do caso principal do cliente, quando ele tem um.
    #
    # Casos de pagamento que JÁ EXISTEM no banco ficam como estão — carregam
    # andamentos de meses, e reescrever isso seria perder história. Quem quiser
    # limpá-los usa o "Encerrar caso" da ficha, um a um, com registro.
    novos_pgto = {k["id"] for k in mapa["casos"]
                  if k.get("origem_lista") == "💵 Pagamentos" and k["id"] not in guardado}
    if novos_pgto:
        principal = {}
        for k in mapa["casos"]:
            if k["id"] in novos_pgto:
                continue
            atual = principal.get(k["cliente_id"])
            if not atual or (atual.get("fase") == "encerrado"
                             and k.get("fase") != "encerrado"):
                principal[k["cliente_id"]] = k
        destino = {k["id"]: (principal.get(k["cliente_id"]) or {}).get("id")
                   for k in mapa["casos"] if k["id"] in novos_pgto}
        # QUANTOS casos o cliente tem importa para o dinheiro: com um só, a
        # parcela se encosta nele sem dúvida; com dois ou mais, encostá-la no
        # "principal" seria um chute — e chute silencioso vira honorário
        # contabilizado no benefício errado. Nesse caso a parcela fica sem
        # caso e a aba Pagamentos pede para escolher o benefício/serviço.
        quantos = {}
        for k in mapa["casos"]:
            if k["id"] not in novos_pgto:
                quantos[k["cliente_id"]] = quantos.get(k["cliente_id"], 0) + 1
        for pg in mapa.get("pagamentos", []):
            if pg.get("caso_id") in destino:
                unico = quantos.get(pg.get("cliente_id"), 0) == 1
                pg["caso_id"] = destino[pg["caso_id"]] if unico else None
        soltos = 0
        # F78, a CAUSA RAIZ da sincronização caída desde 22/08: este loop se
        # chamava "for chave in (...)" e SOMBREAVA a variável `chave` com a
        # service key do Supabase — depois dele, chave = "tarefas" (7 letras)
        # e todo _rest seguinte tomava 401 "Invalid API key". Nunca reusar o
        # nome `chave` (nem `url`) dentro de subir_rest.
        for chave_m in ("andamentos", "eventos", "tarefas"):
            mantidos = []
            for linha in mapa.get(chave_m, []):
                if linha.get("caso_id") in destino:
                    alvo = destino[linha["caso_id"]]
                    if not alvo:            # cliente sem nenhum outro caso
                        soltos += 1
                        continue
                    linha["caso_id"] = alvo
                mantidos.append(linha)
            mapa[chave_m] = mantidos
        mapa["casos"] = [k for k in mapa["casos"] if k["id"] not in novos_pgto]
        print(f"  💵 Pagamentos: {len(novos_pgto)} tarefa(s) sem caso próprio — "
              "as parcelas vão para a aba do cliente"
              + (f"; {soltos} anotação(ões) sem caso onde entrar" if soltos else ""))

    # A LISTA 🙋 ESCRITÓRIO TAMBÉM NÃO É LISTA DE CASOS (pedido do Paulo).
    # Terceira lista a sair do modelo "tarefa = processo", junto de 💵 Pagamentos
    # e 🙏 Aposentadorias Futuras. Quem está no Escritório ainda não tem
    # processo nenhum: é cliente em atendimento, atrás de documento. Virava caso
    # com sub-abas de Andamento INSS e CRPS que nunca teriam conteúdo — e, pior,
    # inflava a conta de "casos em andamento" do escritório.
    #
    # Agora a tarefa nova dessa lista entra no CADASTRO do cliente:
    #   corpo datado  -> campos.atendimento (o quadro 🗒 Anotações da ficha)
    #   checklist     -> campos.docs_pedidos (o "já pedimos ao cliente")
    #   benefício     -> campos.especie, quando o cadastro ainda não tem uma
    # Casos de Escritório que JÁ EXISTEM no banco ficam como estão: carregam
    # andamentos de meses, e reescrever isso seria perder história.
    # F602 · a tarefa do 🙋 Escritório é o PRÉ-CASO Ativo (decisão do Paulo de
    # 15.11.2026): entra como linha de casos com pre_caso = true. O primeiro
    # lote fica em config_app.precaso_lote, com o Desfazer do Cuidar do acervo;
    # desfeito, as linhas saem do banco e o lote volta ao caminho de antes
    # (anotações no cadastro).
    escr_todos = {k["id"] for k in mapa["casos"] if k.get("origem_lista") == "🙋 Escritório"}
    lote = _cfg_ler(url, chave, "precaso_lote") if escr_todos else None
    desfeitos = set((lote or {}).get("ids") or []) if (lote or {}).get("desfeito") else set()
    if desfeitos and not lote.get("apagados"):
        no_banco = sorted(desfeitos & set(guardado))
        try:
            for i in range(0, len(no_banco), 80):
                ids_q = ",".join(no_banco[i:i + 80])
                for t in ("andamentos", "eventos", "tarefas"):
                    _rest(url, chave, "DELETE", f"/rest/v1/{t}?caso_id=in.({ids_q})", None, "return=minimal")
                _rest(url, chave, "DELETE", f"/rest/v1/casos?id=in.({ids_q})", None, "return=minimal")
            lote["apagados"] = datetime.datetime.now(datetime.timezone.utc).isoformat()
            _cfg_gravar(url, chave, "precaso_lote", lote)
            print(f"  🙋 Escritório: lote desfeito, {len(no_banco)} pré-caso(s) tirados do banco")
        except BancoRecusou as e:
            print(f"::warning::lote dos pré-casos não foi desfeito ({e})")
    novos_pc = {kid for kid in escr_todos if kid not in guardado and kid not in desfeitos}
    if novos_pc:
        pc_cli = {k["cliente_id"] for k in mapa["casos"] if k["id"] in novos_pc and k.get("cliente_id")}
        and_ids = {a["id"] for a in mapa["andamentos"] if a.get("caso_id") in novos_pc}
        limpos = 0
        try:
            afet = sorted(pc_cli)
            for i in range(0, len(afet), 100):
                for c in _rest_todas(url, chave, "/rest/v1/clientes?select=id,campos"
                                     f"&id=in.({','.join(afet[i:i + 100])})"):
                    campos = dict(c.get("campos") or {})
                    at = [n for n in (campos.get("atendimento") or [])
                          if not (n.get("origem") == "todo" and n.get("id") in and_ids)]
                    dp = [d for d in (campos.get("docs_pedidos") or []) if d.get("id") not in novos_pc]
                    if len(at) != len(campos.get("atendimento") or []) or \
                            len(dp) != len(campos.get("docs_pedidos") or []):
                        campos["atendimento"], campos["docs_pedidos"] = at, dp
                        _rest(url, chave, "PATCH", f"/rest/v1/clientes?id=eq.{c['id']}",
                              {"campos": campos}, "return=minimal")
                        limpos += 1
        except BancoRecusou as e:
            print(f"  aviso: anotações repetidas do 🙋 Escritório ficaram no cadastro ({e})")
        if lote is None:
            lote = {"em": datetime.datetime.now(datetime.timezone.utc).isoformat(),
                    "ids": sorted(novos_pc), "desfeito": False}
            try:
                _cfg_gravar(url, chave, "precaso_lote", lote)
                _mencionar(url, chave, _paulo_id(url, chave),
                           f"🧹 Cuidar do acervo: {len(novos_pc)} tarefa(s) do 🙋 Escritório "
                           "viraram pré-casos Ativos. Confira o lote em \"Pré-casos do To Do\"; "
                           "o Desfazer devolve tudo ao cadastro.")
            except BancoRecusou as e:
                print(f"  aviso: lote dos pré-casos não registrado ({e})")
        print(f"  🙋 Escritório: {len(novos_pc)} pré-caso(s) Ativo(s) novo(s); "
              f"{limpos} cadastro(s) sem as anotações repetidas")
    novos_escr = {kid for kid in escr_todos if kid in desfeitos}
    if novos_escr:
        por_caso = {k["id"]: k for k in mapa["casos"] if k["id"] in novos_escr}
        # o campos é um jsonb inteiro: sem ler o que já está lá, o PATCH
        # apagaria os dados civis e os documentos pedidos no app
        # E2 · só o cadastro de quem tem tarefa nova no Escritório, e não o
        # de todos os clientes (eram 280 KB a cada rodada)
        campos_banco = {}
        afetados = sorted({k["cliente_id"] for k in por_caso.values() if k.get("cliente_id")})
        try:
            for i in range(0, len(afetados), 100):
                for c in _rest_todas(url, chave, "/rest/v1/clientes?select=id,campos"
                                     f"&id=in.({','.join(afetados[i:i + 100])})"):
                    campos_banco[c["id"]] = c.get("campos") or {}
        except BancoRecusou:
            campos_banco = None
        if campos_banco is None:
            print("  aviso: não consegui ler clientes.campos — as tarefas de "
                  "🙋 Escritório ficaram como caso nesta rodada")
            novos_escr = set()
    if novos_escr:
        anot, pedidos = {}, {}
        for a in mapa["andamentos"]:
            k = por_caso.get(a.get("caso_id"))
            if not k:
                continue
            quem = a.get("autor_id")
            anot.setdefault(k["cliente_id"], []).append({
                "id": a["id"], "em": a["criado_em"], "texto": a["texto"],
                "quem": quem[1] if isinstance(quem, tuple) else None,
                "origem": "todo",
            })
        for tf in mapa.get("tarefas", []):
            k = por_caso.get(tf.get("caso_id"))
            if not k:
                continue
            item = {"nome": tf["titulo"],
                    "entregue": (tf.get("concluida_em") or "")[:10] or None}
            if tf.get("concluida") and not item["entregue"]:
                # item marcado no To Do sem data: entra como entregue hoje, senão
                # a ficha o mostraria de novo como pendência do cliente
                item["entregue"] = datetime.date.today().isoformat()
            p = pedidos.setdefault(k["cliente_id"], {
                "id": k["id"], "em": None, "quem": "To Do",
                "especie": k.get("beneficio"), "itens": []})
            p["itens"].append(item)
        # espécie do atendimento: só entra quando o cadastro não tem uma
        especie = {}
        for kid, k in por_caso.items():
            if k.get("beneficio"):
                especie.setdefault(k["cliente_id"], k["beneficio"])
        gravados = 0
        for cid in set(list(anot) + list(pedidos) + list(especie)):
            campos = dict(campos_banco.get(cid) or {})
            if cid in anot:
                # F173 · o bloco completado no To Do chega com outro id: a
                # versão antiga, que é o começo da nova (mesmo dia e autor),
                # sai em vez de ficar repetida na ficha
                def _n(t):
                    return " ".join(str(t or "").split())
                novas = [(str(x.get("em") or "")[:10], x.get("quem") or "", _n(x.get("texto")))
                         for x in anot[cid]]
                def _engolida(n):
                    t = _n(n.get("texto"))
                    return bool(t) and any(d == str(n.get("em") or "")[:10] and q == (n.get("quem") or "")
                                           and len(u) > len(t) and u.startswith(t) for d, q, u in novas)
                velhas = [n for n in (campos.get("atendimento") or [])
                          if n.get("id") not in {x["id"] for x in anot[cid]} and not _engolida(n)]
                campos["atendimento"] = sorted(
                    velhas + anot[cid], key=lambda n: n.get("em") or "")
            if cid in pedidos:
                outros = [p for p in (campos.get("docs_pedidos") or [])
                          if p.get("id") != pedidos[cid]["id"]]
                campos["docs_pedidos"] = outros + [pedidos[cid]]
            if cid in especie and not campos.get("especie"):
                campos["especie"] = especie[cid]
            try:
                _rest(url, chave, "PATCH", f"/rest/v1/clientes?id=eq.{cid}",
                      {"campos": campos}, "return=minimal")
                gravados += 1
            except BancoRecusou as e:
                print(f"  aviso: cadastro {cid} não recebeu as anotações ({e})")
        # o caso e o que pendurava nele saem do lote — sem caso, a FK recusaria
        for chave_t in ("andamentos", "eventos", "tarefas"):
            mapa[chave_t] = [l for l in mapa.get(chave_t, [])
                             if l.get("caso_id") not in novos_escr]
        mapa["casos"] = [k for k in mapa["casos"] if k["id"] not in novos_escr]
        print(f"  🙋 Escritório: {len(novos_escr)} tarefa(s) sem caso próprio — "
              f"viraram anotações no cadastro de {gravados} cliente(s)")

    # 🔔 lembretes de Aposentadorias Futuras — três cuidados:
    # 1. MERGE NÃO-DESTRUTIVO: adiar, mudar intervalo, trocar título ou
    #    responsável são edições do APP e o banco vence; a importação só
    #    renova as anotações (detalhes). Exceção: tarefa CONCLUÍDA no To Do
    #    desliga o lembrete (ativo=false vence o banco).
    # 2. Caso já transformado À MÃO (casoViraLembrete gravou origem_caso):
    #    não nasce um segundo lembrete para a mesma tarefa.
    # 3. Casos antigos dessa lista que ainda estão abertos no banco são
    #    ENCERRADOS (não apagados — andamentos e histórico ficam), porque o
    #    lugar deles agora é a aba 🔔 Lembretes.
    try:
        lemb_exist = {l["id"]: l for l in _rest_todas(
            url, chave, "/rest/v1/lembretes?select=id,titulo,proximo_em,todo_prazo,crm,"
                        "intervalo_meses,ativo,responsavel_id,origem_caso")}
    except BancoRecusou:
        lemb_exist = None                    # banco sem a tabela: só avisa adiante
    if lemb_exist is not None and mapa.get("lembretes"):
        convertidos = {l["origem_caso"] for l in lemb_exist.values()
                       if l.get("origem_caso")}
        mantidos = []
        for l in mapa["lembretes"]:
            task_id = (l.get("detalhes") or {}).get("todo_task_id")
            if exist_por_task.get(task_id) in convertidos:
                continue                     # já virou lembrete à mão
            b = lemb_exist.get(l["id"])
            if b:
                manter_lembrete(l, b)
            mantidos.append(l)
        mapa["lembretes"] = mantidos
    elif lemb_exist is None and mapa.get("lembretes"):
        print(f"  aviso: banco sem a tabela 'lembretes' — "
              f"{len(mapa['lembretes'])} lembrete(s) de Aposentadorias Futuras "
              "esperando o schema_por_em_dia.sql")
        mapa["lembretes"] = []

    # anti-eco: o que o app já criou (poucas linhas — só origem='app', mas o
    # dia em que passarem de 1000 o corte silencioso duplicaria os blocos)
    app_rows = _rest_todas(url, chave,
                           "/rest/v1/andamentos?origem=eq.app&select=caso_id,criado_em,texto")
    existentes = {(a["caso_id"], _dia_sp(a["criado_em"]), md5(a["texto"])) for a in app_rows}
    # F544 · a anotação editada no app: o To Do ainda tem o texto anterior até o escrever_todo.py trocar
    try:
        editadas = _rest_todas(url, chave, "/rest/v1/andamentos?origem=eq.app&todo_texto_antes=not.is.null"
                                           "&select=caso_id,criado_em,todo_texto_antes")
    except Exception:
        editadas = []      # coluna ainda não criada
    existentes |= {(a["caso_id"], _dia_sp(a["criado_em"]), md5(a["todo_texto_antes"])) for a in editadas}
    mapa["andamentos"] = anti_eco(mapa["andamentos"], existentes)
    mapa["tarefas_docs"] = tarefas_docs_de(mapa["andamentos"])

    # eventos deduplicam pela trinca caso+tipo+data (o app também cria eventos,
    # com id próprio — conflitar por id geraria violação do índice de dedupe)
    ordem = [
        ("clientes", "clientes", "merge-duplicates", "id"),
        ("credenciais", "credenciais", "ignore-duplicates", "id"),
        ("vinculos", "vinculos", "ignore-duplicates", "cliente_id,ligado_a"),
        ("casos", "casos", "merge-duplicates", "id"),
        # tarefa sem espécie reconhecível: o caso vai sem a coluna (ver abaixo)
        ("casos_sem_especie", "casos", "merge-duplicates", "id"),
        ("andamentos", "andamentos", "ignore-duplicates", "id"),
        ("andamentos_dia", "andamentos", "merge-duplicates", "id"),
        ("eventos", "eventos", "ignore-duplicates", "caso_id,tipo,data_hora"),
        ("tarefas", "tarefas", "merge-duplicates", "id"),
        # P4 · a etapa do caso sem data no To Do vai sem a coluna: a data de entrega dada no CRM fica
        ("tarefas_sem_prazo", "tarefas", "merge-duplicates", "id"),
        # parcelas do To Do: o item concluído atualiza a MESMA linha (o
        # unique parcial em todo_item_id é a trava); conferências do app
        # ficam intactas — o upsert só toca as colunas enviadas
        ("pagamentos", "pagamentos", "merge-duplicates", "todo_item_id"),
        # item ainda aberto no To Do: vai sem status nem pago_em (ver abaixo)
        ("pagamentos_abertos", "pagamentos", "merge-duplicates", "todo_item_id"),
        # docs solicitados citados em andamentos: só insere — concluir no app fica
        ("tarefas_docs", "tarefas", "ignore-duplicates", "id"),
        # 🙏 Aposentadorias Futuras: id determinístico por tarefa; o merge
        # acima já devolveu as colunas que o app edita, então o upsert só
        # renova as anotações de fato
        ("lembretes", "lembretes", "merge-duplicates", "id"),
    ]
    # UMA LINHA NÃO PODE DERRUBAR A SINCRONIZAÇÃO INTEIRA.
    #
    # O PostgREST recusa o LOTE quando uma linha viola uma restrição. Com
    # lotes de 500, um único caso numa fase que o banco não conhecia barrou os
    # 2.953 casos — e, com eles, os andamentos, os eventos e as tarefas.
    # Semanas de To Do deixaram de chegar ao CRM por causa de um cliente.
    #
    # Agora o lote recusado é partido ao meio, e ao meio de novo, até sobrar a
    # linha culpada. O resto entra. No fim, as culpadas aparecem nomeadas — e
    # o processo ainda termina com erro, para ninguém achar que passou limpo.
    #
    # MAS NEM TODO "NÃO" É DE UMA LINHA. Quando falta uma coluna ou um índice,
    # o banco recusa QUALQUER linha daquela tabela — e a busca binária vira um
    # desperdício que ainda derruba a sincronização inteira:
    # 2.621 parcelas do To Do sem o índice único de `todo_item_id` (seção 12 do
    # schema_por_em_dia.sql, ainda não rodado) geraram milhares de requisições,
    # 28 minutos de passo e, no fim, exit 1 — e o CRM passou o dia dizendo que
    # não sincronizava, embora clientes, casos, andamentos e tarefas tivessem
    # entrado normalmente. Erro de ESQUEMA agora pula a tabela inteira de uma
    # vez, avisa em alto e bom som e deixa o resto da rodada terminar.
    ERROS_DE_ESQUEMA = ("42P10", "42703", "PGRST204", "PGRST205",
                        "does not exist", "schema cache")
    recusadas = []
    sem_schema = {}
    pulando = set()

    def enviar(tabela, conflito, res, linhas):
        if not linhas or tabela in pulando:
            return
        try:
            _rest(url, chave, "POST", f"/rest/v1/{tabela}?on_conflict={conflito}",
                  linhas, prefer=f"resolution={res},return=minimal")
        except BancoRecusou as e:
            msg = str(e)
            if any(x in msg for x in ERROS_DE_ESQUEMA):
                pulando.add(tabela)
                sem_schema[tabela] = msg[:300]
                return
            # o evento que o CRM remarcou ou levou a outro caso guarda o id do original:
            # a chave primária repetida é o "já existe" do ignore-duplicates, não recusa
            if len(linhas) == 1 and res == "ignore-duplicates" and "_pkey" in msg:
                return
            if len(linhas) == 1:
                recusadas.append((tabela, linhas[0].get("id"), msg[:300]))
                return
            meio = len(linhas) // 2
            enviar(tabela, conflito, res, linhas[:meio])
            enviar(tabela, conflito, res, linhas[meio:])

    # F220 · o que o CRM decidiu sobre o caso vale sobre o To Do: o caso movido
    # (mover_para) não volta à lista antiga, o fundido continua encerrado e o
    # número levado a outro caso não volta ao caso de onde saiu.
    # [BUG 17.10.2026] arquivados nunca é nulo (o padrão é '{}'): o filtro
    # antigo trazia os 3.433 casos numa página só, o Supabase cortava em 1000
    # linhas e 10 dos 11 casos marcados ficavam de fora — o caso mandado para
    # 🗓 Tarefas com Prazo voltava ao Escritório. Agora vêm só os marcados, e
    # todos; se o banco recusar o filtro de jsonb, o antigo, paginado.
    marcados = []
    for filtro in ("precaso-%3Edesfecho-%3E%3Etipo.eq.caso,arquivados.neq.%7B%7D", "arquivados.neq.%7B%7D", "arquivados.not.is.null"):
        try:
            marcados = _rest_todas(url, chave, f"/rest/v1/casos?or=(mover_para.not.is.null,{filtro})"
                                               "&select=id,mover_para,fase,arquivados,precaso")
            break
        except Exception as e:                  # noqa: BLE001 — sem a leitura, o comportamento antigo
            print(f"  aviso: não li as marcas do CRM nos casos ({e})")
    limpar_mover = respeitar_movidos(mapa, marcados)
    n_marcas = aplicar_marcas_do_crm(mapa, marcados)
    if n_marcas:
        print(f"  números e fusões decididos no CRM mantidos: {n_marcas}")
    n_fus = redirecionar_fundidos(mapa, marcados)
    if n_fus:
        print(f"  anotações, eventos e tarefas de casos fundidos levados ao destino: {n_fus}")
    hoje = datetime.date.today().isoformat()
    seguem = levar_datas_do_todo(url, chave, mapa, hoje)
    # F1331 · a tarefa de anotação vencida cujo caso não tem mais data no To Do (ou foi concluído lá) é concluída;
    # os ids ficam em config_app.tarefas_sem_todo_concluidas para desfazer (concluida_em = null)
    try:
        sem = sem_data_no_todo(mapa) - seguem
        abertas = _rest_todas(url, chave, "/rest/v1/andamento_tarefas?titulo=is.null&concluida_em=is.null"
                                          f"&todo_task_id=is.null&todo_lembrar=not.is.null&lembrar_em=lte.{hoje}" + ("&natureza=neq.fatal" if mapa.get("anotar_novo") else "") +
                                          "&select=id,caso_id")
        ids = [t["id"] for t in abertas if t["caso_id"] in sem][:40]   # por rodada: um engano não se espalha
        if ids:
            _rest(url, chave, "PATCH", f"/rest/v1/andamento_tarefas?id=in.({','.join(ids)})&concluida_em=is.null",
                  {"concluida_em": datetime.datetime.now(datetime.timezone.utc).isoformat()}, prefer="return=minimal")
            ant = _cfg_ler(url, chave, "tarefas_sem_todo_concluidas") or []
            _cfg_gravar(url, chave, "tarefas_sem_todo_concluidas", (ant + [{"em": hoje, "ids": ids}])[-30:])
            print(f"  tarefas do CRM sem data no To Do concluídas: {len(ids)}")
    except Exception as e:                      # noqa: BLE001 — não para a rodada
        print(f"  aviso: tarefas sem data no To Do não conferidas ({e})")
    for kid, pz in (mapa.get("prazos_fundidos") or {}).items():
        try:
            _rest(url, chave, "PATCH", f"/rest/v1/casos?id=eq.{kid}", {"prazo": pz, "todo_prazo": pz},
                  prefer="return=minimal")
        except Exception as e:                  # noqa: BLE001 — um caso não para a rodada
            print(f"  aviso: prazo do To Do não levado ao caso de destino {kid} ({e})")

    # 💵 ABERTO -> RECEBIDO, NUNCA O CONTRÁRIO. O item ainda aberto no To Do não
    # manda status nem pago_em: a parcela que o CRM deu por recebida (botão
    # Recebido) voltava a "aberto" a cada rodada. O item marcado continua
    # dando a parcela por recebida; a parcela nova nasce "aberto" pelo padrão.
    pgs = mapa.get("pagamentos") or []
    mapa["pagamentos"] = [p for p in pgs if p.get("status") == "recebido"]
    mapa["pagamentos_abertos"] = [{col: v for col, v in p.items() if col not in ("status", "pago_em")}
                                  for p in pgs if p.get("status") != "recebido"]
    # a espécie vazia não vai: no caso encerrado (fora da leitura acima) ela
    # apagava a do CRM; o caso novo nasce sem espécie, pelo padrão da coluna
    ks = mapa.get("casos") or []
    mapa["casos"] = [k for k in ks if k.get("beneficio")]
    mapa["casos_sem_especie"] = [{col: v for col, v in k.items() if col != "beneficio"}
                                 for k in ks if not k.get("beneficio")]

    separar_prazo_vazio(mapa)

    memo_arq = os.environ.get("SYNC_HASHES")
    memo, memo_em = ler_memo(memo_arq)
    memo_novo = {}
    mapa["andamentos"] = reidentificar(mapa.get("andamentos") or [])
    # F1109 · o bloco do dia (desde CONVERSA_DESDE) cresce ao longo do dia: mesma linha, texto atualizado
    mapa["andamentos_dia"] = [a for a in mapa.get("andamentos") or [] if a.get("_conversa")]
    mapa["andamentos"] = [a for a in mapa.get("andamentos") or [] if not a.get("_conversa")]
    for chave_mapa, tabela, res, conflito in ordem:
        linhas = resolver(mapa.get(chave_mapa, []))
        iguais = 0
        # F1126 · também no ignore-duplicates: os ~21 mil andamentos iam inteiros a cada 10 min e pesavam no banco MICRO
        if "," not in conflito:
            todas = len(linhas)
            linhas, memo_novo[chave_mapa] = so_mudadas(linhas, conflito, memo.get(chave_mapa) or {})
            iguais = todas - len(linhas)
        antes = len(recusadas)
        for i in range(0, len(linhas), 500):
            enviar(tabela, conflito, res, linhas[i:i + 500])
        caiu = len(recusadas) - antes
        if tabela in pulando:
            memo_novo.pop(chave_mapa, None)
            print(f"  {chave_mapa}: 0 enviadas — {len(linhas)} esperando o schema")
        else:
            if caiu:                            # a recusada vai de novo na rodada seguinte; as aceitas ficam memorizadas
                if conflito != "id":
                    memo_novo.pop(chave_mapa, None)
                for _t, rid, _m in recusadas[antes:]:
                    (memo_novo.get(chave_mapa) or {}).pop(str(rid), None)
            print(f"  {chave_mapa}: {len(linhas) - caiu} linhas enviadas"
                  + (f", {caiu} recusada(s)" if caiu else "")
                  + (f", {iguais} iguais à rodada anterior" if iguais else ""))
    if memo_arq:
        try:
            pathlib.Path(memo_arq).write_text(json.dumps({
                "em": memo_em.isoformat(),
                "h": memo_novo}), encoding="utf-8")
        except OSError as e:
            print(f"  aviso: memória da sincronização não gravada ({e})")

    # F296 · as etapas do To Do que não têm campo vão à ficha como nota (clientes.campos.notas_todo, a chave inteira é
    # do To Do e se regrava). Lê o campos de quem tem nota, para o PATCH não apagar o resto do jsonb.
    # shortcut: o cliente que perdeu todas as notas no To Do fica com as antigas, até a próxima nota dele
    notas = mapa.get("notas_ficha") or {}
    ids_cli = {c["id"] for c in mapa.get("clientes") or []}
    alvo = sorted(cid for cid in notas if cid in ids_cli)
    gravadas = 0
    try:
        campos_de = {}
        for i in range(0, len(alvo), 100):
            for c in _rest_todas(url, chave, "/rest/v1/clientes?select=id,campos&id=in.(" + ",".join(alvo[i:i + 100]) + ")"):
                campos_de[c["id"]] = c.get("campos") or {}
        for cid in alvo:
            if cid not in campos_de or campos_de[cid].get("notas_todo") == notas[cid]:
                continue
            _rest(url, chave, "PATCH", f"/rest/v1/clientes?id=eq.{cid}",
                  {"campos": {**campos_de[cid], "notas_todo": notas[cid]}}, "return=minimal")
            gravadas += 1
    except Exception as e:                      # noqa: BLE001 — a nota não derruba a rodada
        print(f"  aviso: notas da ficha vindas do To Do não gravadas ({e})")
    if gravadas:
        print(f"  🗒 fichas com notas do To Do atualizadas: {gravadas}")
    # a etapa que é dado (NB, senha, parente, CNPJ...) e já tinha virado subtarefa sai da lista de tarefas do caso;
    # o dado continua na ficha. Apagar é decisão do escritório: só com LIMPAR_ETAPAS_DADO=1
    if os.environ.get("LIMPAR_ETAPAS_DADO") == "1":
        sub = mapa.get("subtarefas_dado") or []
        tiradas = 0
        try:
            for i in range(0, len(sub), 100):
                tiradas += len(_rest(url, chave, "DELETE", "/rest/v1/tarefas?id=in.(" + ",".join(sub[i:i + 100]) + ")&select=id",
                                     prefer="return=representation") or [])
        except Exception as e:                  # noqa: BLE001
            print(f"  aviso: não tirei as etapas que eram dado da ficha ({e})")
        print(f"  etapas do To Do que eram dado da ficha, tiradas das tarefas: {tiradas}")

    # 💵 o item que é dado do cliente (senha, CPF, telefone...) e já tinha virado
    # parcela sai da aba. Só a linha que nasceu deste item do To Do e que o CRM
    # nunca tocou (sem conferência, nem "Recebido"); o item continua no To Do.
    # Apagar é decisão do escritório: a faxina só roda com LIMPAR_PARCELAS_FALSAS=1, e só na parcela aberta.
    fora = sorted(set(mapa.get("fora_de_pagamentos") or [])) if os.environ.get("LIMPAR_PARCELAS_FALSAS") == "1" else []
    tirados = 0
    try:
        for i in range(0, len(fora), 100):
            tirados += len(_rest(url, chave, "DELETE",
                                 "/rest/v1/pagamentos?todo_item_id=in.(" + ",".join(fora[i:i + 100])
                                 + ")&conferencias=eq.%5B%5D&status=eq.aberto&select=todo_item_id",
                                 prefer="return=representation") or [])
    except Exception as e:                      # noqa: BLE001 — a faxina não derruba a rodada
        print(f"  aviso: não tirei da aba Pagamentos os itens que não são parcela ({e})")
    if tirados:
        print(f"  💵 itens do checklist que não são parcela (senha, CPF, telefone...) tirados da aba: {tirados}")

    # o To Do alcançou o CRM (ou a tarefa foi concluída): o mover_para cumpriu o papel
    if limpar_mover:
        try:
            _rest(url, chave, "PATCH", "/rest/v1/casos?id=in.(" + ",".join(limpar_mover) + ")",
                  {"mover_para": None}, prefer="return=minimal")
            print(f"  casos movidos no CRM que o To Do alcançou: {len(limpar_mover)}")
        except Exception as e:                  # noqa: BLE001
            print(f"  aviso: não limpei o mover_para de {len(limpar_mover)} caso(s): {e}")

    # 3. os casos abertos que sobraram na fase aposentadoria_futura vindos do
    # To Do: encerra (o lembrete acima é quem carrega a obrigação agora).
    # Casos criados NO APP nessa fase (sem todo_task_id) ficam como estão.
    if lemb_exist is not None:
        abertos = _rest_todas(
            url, chave, "/rest/v1/casos?fase=eq.aposentadoria_futura"
                        "&todo_task_id=not.is.null&select=id,todo_task_id")
        agora = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
        encerrados = 0
        for k in abertos:
            try:
                _rest(url, chave, "PATCH", f"/rest/v1/casos?id=eq.{k['id']}",
                      {"fase": "encerrado", "encerrado_em": agora},
                      prefer="return=minimal")
                encerrados += 1
            except BancoRecusou as e:
                recusadas.append(("casos", k["id"], str(e)[:300]))
        if encerrados:
            print(f"  casos de 🙏 Aposentadorias Futuras encerrados "
                  f"(viraram lembrete): {encerrados}")

    # tabela inteira parada por falta de coluna/índice: é AVISO, não falha. A
    # rodada segue, o carimbo é gravado e o CRM continua em dia com o resto —
    # o que falta é uma migração no banco, e derrubar a sincronização por causa
    # dela só escondia que todo o restante tinha entrado.
    if sem_schema:
        for tabela, msg in sem_schema.items():
            print(f"::warning::A tabela '{tabela}' não recebeu nada: falta rodar "
                  f"crm/fase2/schema_por_em_dia.sql no Supabase. Resposta do banco: {msg}")

    # [BUG 20.09.2026] PUNHADO DE LINHAS RECUSADAS É AVISO, NÃO PARADA.
    # O resto da carteira já entrou, e derrubar a rodada só escondia isso: o
    # carimbo não era gravado, o CRM dizia "sem sincronizar" e o escritório
    # passava o dia achando que nada tinha chegado. Erro em massa continua
    # derrubando, porque aí é o banco ou o esquema que estão fora do ar.
    if recusadas:
        det = "\n".join(f"  {t} id={i}: {m}" for t, i, m in recusadas[:10])
        recado = f"{len(recusadas)} linha(s) o banco recusou (o resto entrou):\n{det}"
        if len(recusadas) > LIMITE_RECUSADAS:
            raise BancoRecusou(recado)
        print(f"::warning::{recado}")

    # o carimbo que o CRM mostra no rodapé do menu ("🔄 To Do há X min").
    # Só depois de TUDO entrar — sincronização pela metade não conta.
    try:
        _rest(url, chave, "POST", "/rest/v1/config_app",
              [{"chave": "todo_sync_em",
                "valor": datetime.datetime.now(datetime.timezone.utc)
                    .isoformat(timespec="seconds")}],
              prefer="resolution=merge-duplicates,return=minimal")
    except Exception as e:                      # noqa: BLE001 — carimbo é cortesia
        print(f"  aviso: não gravei o carimbo da sincronização: {e}")


def cpf_por_nome_do_banco():
    """{nome_chave: {cpf}} das fichas com CPF (F256); sem banco, vazio."""
    url = (os.environ.get("SUPABASE_URL") or "").strip()
    chave = (os.environ.get("SUPABASE_SERVICE_KEY") or "").strip()
    if not url or not chave:
        return {}
    try:
        linhas = _rest_todas(url, chave, "/rest/v1/clientes?cpf=not.is.null&select=nome,cpf")
    except Exception as e:
        print(f"::warning::sem as fichas com CPF para juntar nomes parecidos ({e})")
        return {}
    out = {}
    for l in linhas:
        cpf = re.sub(r"\D", "", l.get("cpf") or "")
        if len(cpf) == 11 and l.get("nome"):
            out.setdefault(nome_chave(l["nome"]), set()).add(cpf)
    return out


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--entrada", default=str(ENTRADA))
    ap.add_argument("--sql", help="gera um arquivo .sql em vez de enviar via REST")
    args = ap.parse_args(argv)

    dados = json.loads(pathlib.Path(args.entrada).read_text(encoding="utf-8"))
    mapa = mapear(dados, None if args.sql else cpf_por_nome_do_banco())
    resumo = {t: len(mapa[t]) for t in ("clientes", "casos", "andamentos", "eventos", "pagamentos",
                                        "lembretes", "tarefas", "credenciais", "vinculos")}
    print("mapeado:", resumo)
    if mapa["pulados"]:
        print("pulado (listas fora do CRM, sem CPF):",
              ", ".join(f"{k}={v}" for k, v in sorted(mapa["pulados"].items())))

    if args.sql:
        # anti-eco não se aplica na 1ª carga (banco vazio)
        mapa["tarefas_docs"] = tarefas_docs_de(mapa["andamentos"])
        pathlib.Path(args.sql).write_text(gerar_sql(mapa), encoding="utf-8")
        print(f"SQL gravado em {args.sql} — rode com psql ou no SQL Editor.")
    else:
        try:
            subir_rest(mapa)
        except BancoRecusou as e:
            sys.exit(str(e))
        if dados.get("contagem"):   # F1070 · contadores do To Do; falha aqui não derruba a sincronização
            try:
                _cfg_gravar(os.environ["SUPABASE_URL"].strip(), os.environ["SUPABASE_SERVICE_KEY"].strip(),
                            "todo_contagem", dados["contagem"])
            except Exception as e:                          # noqa: BLE001
                print(f"  aviso: contagem do To Do não gravada ({e})")
        print("importação concluída.")


if __name__ == "__main__":
    main()
