"""Fase 1 do CRM — sincronização (espelho somente-leitura).

Lê TODAS as listas do Microsoft To Do e normaliza em crm/data/crm.json:
clientes agrupados por CPF, casos (uma tarefa por lista = um caso), andamentos
com autor/data extraídos dos blocos `DD.MM.AAAA (X): texto`, e eventos de
perícia/audiência com data estruturada.

Duas fontes de dados:
    python3 crm/sync_todo.py                          # Graph API ao vivo (rode graph_refresh.py antes)
    python3 crm/sync_todo.py --backup caminho.json    # export/backup do To Do (mesmo formato do Graph)

A saída (crm/data/crm.json) contém dados sensíveis de clientes e NUNCA pode
ser commitada — está no .gitignore, como graph_tokens.json.
"""
import argparse, datetime, json, pathlib, re, sys, unicodedata

RAIZ = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))

from portal_common import cpf_from_task, dn_from_aniversario, dn_from_items, dn_from_body, split_blocks

SAIDA = pathlib.Path(__file__).resolve().parent / "data" / "crm.json"

# Iniciais usadas há anos nos blocos datados -> colaborador. "?" = sem autor
# identificado (bloco antigo ou anotação sem inicial).
COLABORADORES = {
    "P": "Paulo", "A": "Amanda", "M": "Marcos", "D": "André",
    "AD": "André", "I": "Ingrid", "C": "Claude", "L": "L", "G": "G",
    "ME": "ME",   # F1119 · inicial usada nas conversas do To Do (46 falas "(ME):" no banco em 07.12.2026)
}

# Listas que aparecem primeiro na coluna esquerda, na ordem do fluxo do
# escritório; as demais vão para o grupo "Outras listas". 💵 Pagamentos fica
# de fora de propósito: pagamento é etapa do caso, visto na ficha do cliente.
LISTAS_PRINCIPAIS = [
    "🗓 Tarefas com Prazo", "💡 Petições Iniciais", "🙋 Escritório", "🌻 INSS",
    "👪 Judicial", "🖥 Conselho de Recursos", "🙏 Aposentadorias Futuras",
]

BENEFICIOS = [
    (r"revis[ãa]o", "Revisão"),
    (r"incapacidade tempor|aux[íi]lio[- ]doen", "Aux. Incapacidade Temporária"),
    (r"tempo de contribui", "Apos. Tempo de Contribuição"),
    (r"acerto.{0,10}cnis|\bcnis\b", "Acerto de CNIS"),
    (r"\bbpc\b|\bloas\b", "BPC/LOAS"),
    (r"aposentadoria por idade|apos.{0,12}idade", "Apos. por Idade"),
    (r"\brural\b|segurado especial", "Rural"),
    (r"pens[ãa]o por morte", "Pensão por Morte"),
    (r"aux[íi]lio[- ]acidente", "Aux. Acidente"),
    (r"invalidez|incapacidade perman", "Apos. por Incapacidade Permanente"),
    (r"aposentadoria especial|\bespecial\b", "Apos. Especial"),
    (r"sal[áa]rio[- ]maternidade", "Salário-Maternidade"),
]

# Etiquetas #B<código da espécie INSS> usadas nos títulos (ex.: "Fulano #123... #B31")
ESPECIES = {
    "21": "Pensão por Morte", "25": "Auxílio-Reclusão",
    "31": "Aux. Incapacidade Temporária", "32": "Apos. por Incapacidade Permanente",
    "36": "Aux. Acidente", "41": "Apos. por Idade", "42": "Apos. Tempo de Contribuição",
    "46": "Apos. Especial", "80": "Salário-Maternidade",
    "87": "BPC/LOAS", "88": "BPC/LOAS",
    "91": "Aux. Incapacidade Temporária", "92": "Apos. por Incapacidade Permanente",
}
RE_ESPECIE = re.compile(r"#B(\d{2})\b", re.I)

RE_AUTOR = re.compile(r"^\s*\(?\s*([A-Za-z]{1,2})\s*\)\s*[:;,.–-]?\s*")
# F1119 · modelo de tarefa ("[TAREFA]: … HISTÓRICO: ———"): a anotação gravada acima dele levava o modelo junto
RE_MODELO = re.compile(r"\n\s*\[TAREFA\]:.*?HISTÓRICO:\s*\n\s*—+\s*$", re.S)

# aceita "12/08/2026", "12/08" (ano deduzido da data do bloco), "às 07h40",
# "às 7h" e "07:40" — o formato real dos andamentos da equipe
# F1624 · também "às 10 horas", o ano com dois dígitos e o agendamento quebrado em linhas ("Perícia agendada:\\nDia 22/01")
_TIPO = r"(per[íi]cia|audi[êe]ncia|avalia[çc][ãa]o social)"
_DATA = r"(?<!\d\.)\b(\d{1,2})[./](\d{1,2})(?:[./](\d{4}|\d{2}(?!\d|[./:]\d|[hH])))?"
_HORA = r"(?:(?:[^\n]{0,20}?|[ \t.,;]*\n[^\n\d]{0,20})\b(\d{1,2})(?:[:hH](\d{2})?|\s+horas\b))?"
RE_EVENTO = re.compile(
    _TIPO + r"(?:[^\n]{0,120}?|[^\n]{0,60}?(?:agendad|marcad|designad)[^\n\d]{0,20}\n[^\n\d]{0,20}"
    # F1626 · "Fiz as orientações da perícia.\nEstá agendada para o dia 19/08"
    r"|[^\n]{0,60}\n\s*(?:(?:j[áa]\s+)?(?:est[áa]|foi|ficou)\s+)?(?:re)?(?:agendad|marcad|designad)[^\n\d]{0,20})" + _DATA + _HORA, re.I)
# "remarcou a perícia de 20/01 para 03/02, às 11h": vale a segunda data
# e "perícia de 10/10 foi remarcada para 15/10", "consta como reagendada para o dia 16/07"
_MUDOU = r"remarc|reagend|redesign|transfer|adiad|adiou|antecip|alter|mud(?:ou|ad)"
RE_PARA = re.compile(r"(?:[^\n.;\d]{0,40}?(?:" + _MUDOU + r")\w*|(?:\s*,?\s*[àa]s\s+\d{1,2}[:hH]?\d{0,2}\w*)?\s*,?)\s*(?:para|p/)\s+(?:o\s+)?(?:dia\s+)?" + _DATA + _HORA, re.I)
RE_MUDOU = re.compile(_MUDOU, re.I)
# "Agendei para 22/01, às 14h, a perícia": a data vem antes da palavra
RE_EVENTO_INV = re.compile(
    r"\b(?:re)?(?:agende?i|agendou|marquei|marcou|agendad[ao]|marcad[ao]|designad[ao])\s+(?:para|p/)\s+(?:o\s+)?(?:dia\s+)?"
    + _DATA + _HORA + r"[^\n.;\d]{0,12}?\b(?:a|sua|nova|uma)\s+" + _TIPO, re.I)
# texto do INSS: "COMPARECER NO DIA 26/10/2026, AS 09:00, NO INSS DE JABOTICABAL, PARA REALIZAÇÃO DA AVALIAÇÃO SOCIAL"
RE_EVENTO_COMP = re.compile(r"\bcomparec[^\n]{0,120}?\bdia\s+" + _DATA + _HORA + r"[^\n]{0,200}?\brealiza[çc][ãa]o\s+d[aeo]\s+" + _TIPO, re.I)
# lista com a data na frente: "21/08 às 07h00 - Avaliação social em Jaboticabal"
RE_EVENTO_LISTA = re.compile(r"(?<![^\s*•-])" + _DATA + r",?\s*[àa]s\s+(\d{1,2})[:hH](\d{2})?\w*\s*[-–:]\s*" + _TIPO, re.I)
# "Agendar a perícia para 22/01. (A): Agendada para 22/01, às 11h": a resposta na mesma anotação agenda
RE_EVENTO_RESP = re.compile(_TIPO + r"[^\n]{0,160}?\(\s*[A-Za-z]{1,2}\s*\)\s*[:;]\s*(?:ok\W+)?(?:j[áa]\s+)?(?:foi\s+|ficou\s+)?(?:agend|marc)(?:ad[ao]|ei|ou)\b[^\n\d]{0,30}" + _DATA + _HORA, re.I)
# [24.09.2026] "perícia do dia 14." colado no cabeçalho do bloco seguinte
# ("10.07.2026 (A):") virava "14.10.07.2026" e nascia perícia em 14/10 do
# ano seguinte. Data seguida de outra data é o cabeçalho de bloco, não a data
# do evento.
RE_DATA_COLADA = re.compile(r"^[./]\d{1,2}[./]\d{4}")
# [10.10.2026] o que fica ENTRE a palavra e a data diz se a data é do evento.
# "perícia. Ver o resultado em 12/10", "Perícia desfavorável. Fazer
# manifestação em 15/10", "perícia médica de Auxílio-Acidente. Prazo 20/10",
# "perícia agendada e agenda atendimento para o dia 03/10" e "honorários
# periciais no valor de R$ 300,00. Verificar em 08/10" viravam perícia
# agendada na data do lembrete, da manifestação ou do atendimento.
RE_EVENTO_NAO = re.compile(
    r"verific|resultado|manifest|prazo|desfavor|favor[aá]vel|r\$|valor|ap[oó]s\b|for marcad"
    r"|aguard|atendimento|precisa ser|seja agendad|laudo|proposta|decis[aã]o"
    # [24.12.2026] "avaliação social e enviar para o cliente até 07/12" e "tarefas de 18/12 (estudo
    # pré-perícia) e de 22/12": o "até" é prazo, e o parêntese fechado separa a palavra da data
    r"|\bat[eé]\b|tarefa|^\s*\)"
    # [24.12.2026] varredura: "agendada para depois de 10/01", "ligar pra ela no dia 14/01",
    # "o novo pedido só poderá ser feito em 17/01" e "perícia de 2016 (seção 2.1" não são a data do evento
    r"|depois(?! de amanh)|foi (?:realizad|negad)|indefer|cessa|dcb|antes\b|ligar|novo pedido|poder[aá]|se[çc][ãa]o",
    re.I)
# [24.12.2026] "estudo pré-perícia" é a tarefa de estudar, não a perícia
RE_PRE_EVENTO = re.compile(r"(?:pr[ée]-|\blaudo|\bn[ãa]o\s+(?:h[áa]|houve|existe|consta))\s*$", re.I)   # laudo pericial; "não há perícia em 14/01"
# F1623 · [02.01.2027] "ainda falta agendar a perícia. Consta vaga no dia 21 e preciso agendar para o dia 22/01" é o que
# falta fazer, não perícia agendada: o infinitivo, a vaga e a negação afastam o evento; "consegui agendar" o confirma
_AGENDAR = r"(?:(?:re)?agendar|(?:re)?marcar|designar)"
RE_CONSEGUI = re.compile(r"\bconsegu\w+\s+" + _AGENDAR + r"\b", re.I)
RE_A_AGENDAR = re.compile(r"\b" + _AGENDAR + r"(?:-?l[ao])?\b|\bvagas?\b|\bn[ãa]o\b|\b(?:ser[áa]|precisa\s+ser|seja)\s+(?:re)?(?:agendad|marcad)", re.I)
# "falta agendar a [perícia] para 22/01 às 10h": o infinitivo rege a própria perícia
RE_A_AGENDAR_ANTES = re.compile(
    r"\b" + _AGENDAR + r"\s+(?:(?:a|as|o|uma?|nova|outra|segunda|data|dia|da|de|do|para|sua|essa|esta)\s+)*$", re.I)


RE_MARCA_TAREFA = re.compile(r"CRM · caso [0-9a-f]{8} · tarefa [0-9a-f]{8}")
RE_MARCA_CASO = re.compile(r"CRM · caso ([0-9a-f]{8})(?! · tarefa)")


def _data_e_do_evento(meio, antes=""):
    """O trecho entre 'perícia' e a data (e o que vem logo antes) aponta para o próprio evento?"""
    meio, antes = RE_CONSEGUI.sub("agendada", meio), RE_CONSEGUI.sub("agendada", antes)
    if RE_EVENTO_NAO.search(meio) or RE_A_AGENDAR.search(meio):
        return False
    rege = RE_A_AGENDAR_ANTES.search(antes)
    # "remarcar a perícia de 03/02": a data é a da perícia que já existe
    atual = rege and rege.group(0).lower().startswith("re") and re.match(r"\s*d[eo]\b", meio, re.I)
    if rege and not atual and not re.search(r"\bficou\b|agendad|marcad|designad", meio, re.I):
        return False
    # frase nova no meio ("perícia. Em 12/10") só vale se ela própria agenda
    partes = re.split(r"[.;!?]\s", meio)
    return len(partes) == 1 or bool(re.search(r"agenda(?:d|mento)|marcad|designad|remarc|previst|^\s*dia\b[\s:-]*$", partes[-1], re.I))
RE_TELEFONE = re.compile(r"\(?\b\d{2}\)?\s?9?\d{4}[- ]?\d{4}\b")
RE_PROCESSO = re.compile(r"\b\d{7}-?\d{2}\.\d{4}\.\d\.\d{2}\.\d{4}\b")
RE_NB = re.compile(r"\bNB[:\s]*(\d[\d.\-/ ]{7,})", re.I)
# o NB de 10 dígitos dentro do capturado: sem a espécie na frente ("42/") nem o que vem depois (ponto, data)
RE_NB_DEZ = re.compile(r"(?:\d{2}\s*/\s*)?(\d{3}\.?\d{3}\.?\d{3}-?\d)(?![\d])")


def nb_limpo(s):
    m = RE_NB_DEZ.match(s.strip())
    return m.group(1) if m else s.strip()


def _sem_acento(s):
    return unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode()


def beneficio_de(texto):
    t = _sem_acento(texto or "").lower()
    for pat, nome in BENEFICIOS:
        if re.search(_sem_acento(pat), t):
            return nome
    return None


# F1109 · conversa do dia: "07.12.2026 (P): pergunta (A): resposta (P): réplica" — cada "(X):" de
# colaborador conhecido abre uma fala nova dentro do mesmo bloco
RE_FALA = re.compile(r"\s\(\s*([A-Za-z]{1,2})\s*\)\s*[:;]\s*")


def falas_do_texto(inicial, texto):
    """('P', 'pergunta (A): resposta') -> [('P', 'pergunta'), ('A', 'resposta')]."""
    out, ini, ini_pos = [], inicial, 0
    for m in RE_FALA.finditer(texto or ""):
        if m.group(1).upper() not in COLABORADORES:
            continue
        trecho = texto[ini_pos:m.start()].strip()
        if trecho:
            out.append((ini, trecho))
        ini, ini_pos = m.group(1).upper(), m.end()
    trecho = (texto or "")[ini_pos:].strip()
    if trecho:
        out.append((ini, trecho))
    return out


def autor_do_bloco(texto):
    """'(P); Petição protocolada' -> ('P', 'Petição protocolada')."""
    m = RE_AUTOR.match(texto or "")
    if m and m.group(1).upper() in COLABORADORES:
        return m.group(1).upper(), (texto[m.end():] or "").strip()
    return None, (texto or "").strip()


# F1435 · o local só sai do que a anotação escreve: endereço com número
# ("LOCAL: Rua X, 955", "sito na Rua X, n.º 455") ou a cidade de uma lista
# conhecida ("no INSS de Matão", "em Araraquara/SP"); sem isso, fica vazio
RE_LOCAL_END = re.compile(
    r"(?:local\s*:|sit[ou]a?d?o?\s+(?:na|no|à)|localizad[oa]\s+(?:na|no))\s*:?\s*"
    r"((?:rua|r\.|av\.?|avenida|pra[çc]a|rodovia|alameda)\b[^\n]{3,160}?\d[^\n]{0,120}?)"
    r"(?=\.\s+[A-ZÁÉÍÓÚ]|\.?\s*$|\s+\(\w\):)", re.I)
RE_CEP = re.compile(r"^(.*?CEP\s*[\d.]{5,6}-\d{3})", re.I)
CIDADES_LOCAL = ("Araraquara", "Bebedouro", "Jaboticabal", "Matão", "Monte Alto", "Taquaritinga",
                 "Catanduva", "Ribeirão Preto", "Guariba", "Pirangi", "Vista Alegre do Alto")
RE_LOCAL_CID = re.compile(
    r"\b(?:(?:no|na)\s+((?:INSS|APS|ag[êe]ncia(?:\s+do\s+INSS)?|Justi[çc]a\s+Federal|JEF|Juizado[^,.;\n]{0,40}?)\s+(?:de|em)\s+)"
    r"|em\s+)(" + "|".join(c.replace("ã", "[ãa]") for c in CIDADES_LOCAL) + r")\b(\s*(?:/|-)\s*SP\b)?",
    re.I)


def local_de(depois):
    """O local escrito logo após a data do evento, no mesmo bloco; None se não houver."""
    trecho = re.split(r"\n|\s\([A-Z]\):", depois or "", maxsplit=1)[0][:260]
    m = RE_LOCAL_END.search(trecho)
    if m:
        end = m.group(1).strip(" ,;-")
        c = RE_CEP.match(end)
        end = re.sub(r"^(\w+\.?)\s*:\s*", r"\1 ", c.group(1) if c else end)
        return end[:200]
    m = RE_LOCAL_CID.search(trecho[:160])
    if m:
        cid = next((c for c in CIDADES_LOCAL if _sem_acento(c).lower() == _sem_acento(m.group(2)).lower()), m.group(2))
        org = m.group(1)
        if org:
            org = re.sub(r"\s+", " ", org).strip()
            org = "INSS" if re.match(r"(?i)inss|aps|ag", org) else org
            return f"{org} de {cid}"
        return cid
    return None


def _evento(out, data_ref, tipo, grupos, trecho, local):
    dia, mes, ano, h, mn = grupos
    try:
        if ano:
            data = datetime.date(int(ano) + (2000 if len(ano) == 2 else 0), int(mes), int(dia))
        else:
            # "12/08" sem ano: é o 12/08 seguinte à data do bloco. Perícia não se marca com quase um ano de
            # antecedência: o salto de ano só vale até 6 meses; além disso, fica a data passada ('realizada')
            base = data_ref or datetime.date.today()
            data = datetime.date(base.year, int(mes), int(dia))
            if data < base and (data.replace(year=base.year + 1) - base).days <= 180:
                data = data.replace(year=base.year + 1)
    except ValueError:
        return
    # "45" perto da data não é hora (protocolo, NB, sala…): evento sem hora crível segue sem hora
    hora = f"{int(h):02d}:{mn or '00'}" if h and int(h) <= 23 and int(mn or 0) <= 59 else None
    tipo = {"pe": "Perícia", "av": "Avaliação social"}.get(tipo[:2].lower(), "Audiência")
    if any((e["tipo"], e["data"]) == (tipo, data.isoformat()) and (e["hora"] == hora or not hora) for e in out):
        return
    out.append({
        "tipo": tipo, "data": data.isoformat(), "hora": hora, "trecho": re.sub(r"\s+", " ", trecho).strip()[:160],
        "local": local, "anotado_em": data_ref.isoformat() if data_ref else None,
    })


def eventos_de(texto, data_ref):
    """Extrai perícias/audiências com data do texto de um andamento."""
    out = []
    # "CEP 14.096-580" não é a data "14.09" de um evento
    todos = [m for m in RE_EVENTO.finditer(texto or "") if "cep" not in texto[max(0, m.start(2) - 8):m.start(2)].lower()]
    for i, m in enumerate(todos):
        # "2.1" com ponto e sem ano é numeração (item, seção), não data: o ponto exige o mês com dois dígitos
        if not m.group(4) and (RE_DATA_COLADA.match(texto[m.end(3):m.end(3) + 12]) or texto[m.end(2)] == "." and len(m.group(3)) < 2):
            continue
        meio, antes = texto[m.end(1):m.start(2)], texto[max(0, m.start(1) - 80):m.start(1)]
        troca = RE_PARA.match(texto, m.end(4) if m.group(4) else m.end(3)) # sem o verbo antes da data, ele precisa estar entre as duas
        troca = troca if troca and RE_MUDOU.search(antes + meio + troca.group(0)) else None
        # F1626 · "até 5 dias úteis antes da perícia, 05/02": a data pode ser a do prazo
        if re.search(r"dias?(?:\s+úteis)?\s+antes\s+d[ae]\s*$", antes, re.I) and re.fullmatch(r"[\s,(]*", meio):
            continue
        if not _data_e_do_evento(meio, antes) or RE_PRE_EVENTO.search(antes):
            continue
        fim = max(m.end(), troca.end() if troca else 0)
        local = local_de(texto[fim:todos[i + 1].start() if i + 1 < len(todos) else None])
        # o trecho guarda o "remarcou", que cancela a data anterior quando a nova se confirma
        ini = m.start() - len(antes) + min((v.start() for v in RE_MUDOU.finditer(antes)), default=len(antes)) if troca else m.start()
        _evento(out, data_ref, m.group(1), troca.groups() if troca else m.groups()[1:], texto[ini:fim], local)
    for m in RE_EVENTO_RESP.finditer(texto or ""):
        _evento(out, data_ref, m.group(1), m.groups()[1:], m.group(0), local_de(texto[m.end():]))
    for r in (RE_EVENTO_INV, RE_EVENTO_COMP, RE_EVENTO_LISTA):
        for m in r.finditer(texto or ""):
            _evento(out, data_ref, m.group(6), m.groups()[:5], m.group(0), local_de(texto[m.end():]))
    return out


def nome_da_tarefa(titulo):
    """Remove '#CPF' e etiquetas (#B31, #DanoMoral...) do título, deixando o nome."""
    nome = re.sub(r"#\s*[\d.\-]{11,}", "", titulo or "")
    nome = re.sub(r"#\w+", "", nome).strip(" -–#")
    return re.sub(r"\s{2,}", " ", nome).strip()


def beneficio_do_titulo(titulo):
    """'Fulano #123 #B31' -> benefício da espécie 31 (prioridade sobre o texto)."""
    m = RE_ESPECIE.search(titulo or "")
    if m:
        return ESPECIES.get(m.group(1), f"Espécie {m.group(1)}")
    return None


def parceria_do_titulo(titulo):
    """'Fulana #123 #B31 #Laís #JoãoEduardo' -> 'Laís, JoãoEduardo'.
    Tags de texto no título são advogados parceiros; #B31 (espécie) e
    #CPF (dígitos) ficam de fora."""
    tags = re.findall(r"#([A-Za-zÀ-ÿ][\wÀ-ÿ]*)", titulo or "")
    parceiros = [t for t in tags if not re.fullmatch(r"[Bb]\d{1,3}", t)]
    return ", ".join(parceiros) or None


def normalizar_tarefa(lista_nome, t):
    corpo = ((t.get("body") or {}).get("content") or "")
    checklist = t.get("checklistItems") or []
    blocos = split_blocks(corpo)

    andamentos, eventos = [], []
    for data, texto in blocos:
        inicial, limpo = autor_do_bloco(texto)
        limpo = RE_MODELO.sub("", limpo).strip()
        if not limpo:
            continue
        andamentos.append({
            "data": data.isoformat(),
            "inicial": inicial or "?",
            "autor": COLABORADORES.get(inicial, "—"),
            "texto": limpo,
        })
        eventos.extend(eventos_de(limpo, data))

    preambulo = ""
    if blocos:
        primeiro = re.search(r"(?m)^\s*\d{2}[./]\d{2}[./]\d{4}\s*[\(\):;.-]", corpo.replace("\r\n", "\n"))
        if primeiro and primeiro.start() > 0:
            preambulo = corpo.replace("\r\n", "\n")[: primeiro.start()].strip()
    else:
        preambulo = corpo.strip()

    due = ((t.get("dueDateTime") or {}).get("dateTime") or "")[:10] or None
    concluida_em = ((t.get("completedDateTime") or {}).get("dateTime") or "")[:10] or None
    tel = RE_TELEFONE.search(preambulo) or RE_TELEFONE.search(corpo)
    proc = RE_PROCESSO.search(corpo)
    nb = RE_NB.search(corpo)

    return {
        "id": t.get("id"),
        "lista": lista_nome,
        "titulo": t.get("title") or "",
        "nome": nome_da_tarefa(t.get("title")),
        "cpf": cpf_from_task(t.get("title"), checklist),
        "dn": dn_from_aniversario(checklist) or dn_from_items(checklist) or dn_from_body(corpo),
        "telefone": tel.group(0) if tel else None,
        "processo": proc.group(0) if proc else None,
        "nb": nb_limpo(nb.group(1)) if nb else None,
        "beneficio": beneficio_do_titulo(t.get("title"))
                     or beneficio_de(t.get("title", "") + "\n" + preambulo + "\n" + corpo[:1500]),
        "parceria": parceria_do_titulo(t.get("title")),
        "prazo": due,
        "importante": t.get("importance") == "high",
        "concluida": t.get("status") == "completed",
        "concluida_em": concluida_em,
        "criada_em": (t.get("createdDateTime") or "")[:10] or None,
        "atualizada_em": (t.get("lastModifiedDateTime") or "")[:10] or None,
        "preambulo": preambulo,
        # F879 · "CRM · caso 1a2b3c4d" no corpo liga a tarefa ao caso mesmo após mudar de lista (o To Do troca o id)
        "marca_caso": (lambda m: m.group(1) if m else None)(RE_MARCA_CASO.search(corpo)),
        "marca_tarefa": bool(RE_MARCA_TAREFA.search(corpo)),   # F881 · tarefa do quadro do caso: a ponte cuida dela
        "checklist": [
            {"id": c.get("id"),
             "texto": c.get("displayName", ""), "feito": bool(c.get("isChecked")),
             # quando o item foi marcado (o Graph manda DateTimeOffset) — é o
             # pago_em das parcelas da lista 💵 Pagamentos
             "feito_em": ((c.get("checkedDateTime") or {}).get("dateTime")
                          if isinstance(c.get("checkedDateTime"), dict)
                          else c.get("checkedDateTime") or "")[:10] or None}
            for c in checklist
        ],
        "andamentos": andamentos,
        "eventos": eventos,
    }


def carregar_backup(caminho):
    bruto = json.loads(pathlib.Path(caminho).read_text(encoding="utf-8"))
    return [(e["list"].get("displayName", "?"), e["tasks"]) for e in bruto]


def carregar_graph():
    import graph_client
    pares = []
    for lst in graph_client.list_lists():
        nome, lid = lst.get("displayName", "?"), lst["id"]
        print(f"  baixando {nome}...", flush=True)
        # $expand traz o checklist (aniversário/CPF) junto, numa passada só
        tarefas, url = [], f"/me/todo/lists/{lid}/tasks?$top=50&$expand=checklistItems"
        while url:
            page = graph_client._req("GET", url)
            tarefas.extend(page["value"])
            url = page.get("@odata.nextLink")
        pares.append((nome, tarefas))
    return pares


def contagem_todo(abertas, nomes_listas):
    por = {n: 0 for n in nomes_listas}
    for t in abertas:
        por[t["lista"]] = por.get(t["lista"], 0) + 1
    return {"listas": por, "importante": sum(1 for t in abertas if t["importante"]),
            "planejado": sum(1 for t in abertas if t["prazo"]),
            "em": datetime.datetime.now().isoformat(timespec="seconds")}


def montar(pares):
    tarefas = []
    for lista_nome, brutas in pares:
        for t in brutas:
            tarefas.append(normalizar_tarefa(lista_nome, t))

    # Clientes: agrupamento por CPF (tarefa sem CPF fica só como tarefa da lista)
    clientes = {}
    for tf in tarefas:
        if not tf["cpf"]:
            continue
        c = clientes.setdefault(tf["cpf"], {
            "cpf": tf["cpf"], "nome": None, "dn": None, "telefone": None, "tarefas": [],
        })
        c["tarefas"].append(tf["id"])
        # nome/DN/telefone: primeiro valor encontrado vence; tarefas ativas têm prioridade
        if tf["nome"] and (not c["nome"] or not tf["concluida"] and len(tf["nome"]) > len(c["nome"])):
            c["nome"] = tf["nome"]
        c["dn"] = c["dn"] or tf["dn"]
        c["telefone"] = c["telefone"] or tf["telefone"]

    nomes_listas = [n for n, _ in pares]
    listas = [n for n in LISTAS_PRINCIPAIS if n in nomes_listas]
    listas += sorted(n for n in nomes_listas if n not in LISTAS_PRINCIPAIS)

    abertas = [t for t in tarefas if not t["concluida"]]
    return {
        "gerado_em": datetime.datetime.now().isoformat(timespec="seconds"),
        # F1070 · os números que o To Do mostra, para o CRM conferir os contadores das listas
        "contagem": contagem_todo(abertas, nomes_listas),
        "colaboradores": COLABORADORES,
        "listas_principais": [n for n in LISTAS_PRINCIPAIS if n in nomes_listas],
        "listas": listas,
        "tarefas": tarefas,
        "clientes": sorted(clientes.values(), key=lambda c: c["nome"] or "~"),
    }


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--backup", help="usar um export/backup JSON em vez da Graph API")
    ap.add_argument("--saida", default=str(SAIDA))
    args = ap.parse_args(argv)

    pares = carregar_backup(args.backup) if args.backup else carregar_graph()
    dados = montar(pares)
    dados["fonte"] = f"backup {args.backup}" if args.backup else "Graph API"

    destino = pathlib.Path(args.saida)
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(dados, ensure_ascii=False), encoding="utf-8")

    n_and = sum(len(t["andamentos"]) for t in dados["tarefas"])
    n_ev = sum(len(t["eventos"]) for t in dados["tarefas"])
    print(f"{len(dados['listas'])} listas, {len(dados['tarefas'])} tarefas, "
          f"{len(dados['clientes'])} clientes, {n_and} andamentos, {n_ev} eventos -> {destino}")


if __name__ == "__main__":
    main()
