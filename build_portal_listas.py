"""Gera/atualiza as fichas do portal do cliente para as 4 listas processuais:
🌻 INSS, 👪 Judicial, 🖥 Conselho de Recursos e 🗓 Tarefas com Prazo.

Reconstroi o gerador original (que nunca foi versionado — so o resultado JSON
entrou no repo). Politica de inclusao escolhida pelo escritorio: PUBLICAR TODOS
os clientes nao-concluidos das 4 listas que tenham CPF e data de nascimento
resolvivel (a DN e necessaria para a chave de login hash(CPF|DN)).

PRIVACIDADE: as 4 listas contem anotacoes internas sensiveis (senhas gov.br,
dados medicos, estrategia). Por isso a ficha publica NUNCA reproduz o texto
cru do corpo/checklist. A linha do tempo e montada com:
  - a DATA do marco (ja publica em qualquer consulta processual);
  - um TIPO canonico de evento (classificado pela frase do escritório);
  - uma DESCRICAO canonica fixa por tipo (sem eco do texto interno).
O dia e a hora da pericia vem do evento que o escritorio conferiu e ligou.

MERGE: a chave do arquivo e hash(CPF|DN); um cliente que tambem esteja na lista
🙋 Escritório ja possui ficha sob o mesmo hash. Este gerador PRESERVA o processo
"🙋 Escritório" existente e apenas acrescenta os processos das 4 listas. Fichas
que so existem por causa do Escritorio nunca sao tocadas.

F1561 · a origem é o CRM (coletar_crm), e não mais o To Do.

Uso (com SUPABASE_URL e SUPABASE_SERVICE_KEY; no GitHub, workflow "Portal do cliente"):
  python3 build_portal_listas.py --conferir   # conta o que mudaria, sem gravar
  python3 build_portal_listas.py              # grava as fichas
O log é público: apenas contagens, nunca nome nem CPF.
"""
import re, json, datetime, sys, collections, itertools, unicodedata
from portal_common import (gravar_json, DATA_DIR, HOJE, coletar_crm, frase_da_etapa, ETAPAS_POR_FASE,
                           split_blocks, derivar, ler_ficha, gravar_ficha)

LINKS = {
    "🌻 INSS": [
        {"label": "Consultar no Meu INSS", "url": "https://meu.inss.gov.br/",
         "obs": "Use seu CPF e sua senha gov.br"},
    ],
    "👪 Judicial": [
        {"label": "PJe TRF3 — 1º grau (Justiça Federal SP/MS)", "url": "https://pje1g.trf3.jus.br/pje/login.seam"},
        {"label": "PJe TRF3 — 2º grau", "url": "https://pje2g.trf3.jus.br/pje/login.seam"},
        {"label": "ESAJ — TJSP (Justiça Estadual)", "url": "https://esaj.tjsp.jus.br/cpopg/open.do"},
    ],
    "🖥 Conselho de Recursos": [
        {"label": "Consultar no e-SISREC", "url": "https://consultaprocessos.inss.gov.br/"},
    ],
    "🗓 Tarefas com Prazo": [
        {"label": "Consultar no e-SISREC", "url": "https://consultaprocessos.inss.gov.br/"},
    ],
}
LOCALIZACAO = {
    "🌻 INSS": "Aguardando decisão do INSS",
    "👪 Judicial": "Aguardando Decisão Judicial",
    "🖥 Conselho de Recursos": "Aguardando decisão da Junta de Recursos",  # default; vira Câmara se houver REsp
    "🗓 Tarefas com Prazo": "Para apresentação de petição pelo advogado",
}
# prioridade para ordenar os processos dentro de uma ficha
PRIORIDADE = ["🌻 INSS", "👪 Judicial", "🖥 Conselho de Recursos", "🗓 Tarefas com Prazo"]
ALVO = set(PRIORIDADE)
ESCRITORIO = "🙋 Escritório"     # refeito pelo build_portal_escritorio.py, que roda em seguida

# ---- classificacao de marcos ----
# F1561 · a anotação só vira andamento quando é conhecida POR INTEIRO: a primeira oração é uma das
# frases que o escritório usa para registrar fato consumado, e cada oração seguinte está em _RESTO
# (rotina que não muda o fato). A palavra solta não basta, e o que vem depois pode negar o que veio
# antes: "recurso inominado será protocolado", "Benefício concedido, erro do sistema", "Negado
# provimento ao recurso. Recorrente: INSS". Na dúvida, o portal omite. Os padrões leem o texto sem
# acento, com cada número trocado por "#".
_NUMERO = re.compile(r"\d[\d/:.-]*(?<![:.-])(\s?(h(oras|s)?|min))?\b")


def _simples(texto):
    # "distribuí" é fato; "distribui", sem acento, é ordem à equipe
    t = re.sub(r"\bdistribuí(?!\w)", "distribuimos", texto.lower())
    t = "".join(c for c in unicodedata.normalize("NFD", t) if not unicodedata.combining(c))
    t = _NUMERO.sub("#", t)
    return re.sub(r"\s+", " ", t).strip(" .!")


def _oracoes(texto):
    partes = re.split(r"[.;,:()!]|\s[-–—]\s", _simples(re.sub(r"\n\s*", ". ", texto.strip())))
    return [o.strip() for o in partes if o.strip()] or [""]


_CIDADE = (r"(?:monte alto|matao|araraquara|jaboticabal|catanduva|ribeirao preto|taquaritinga|pirangi|guariba|"
           r"vista alegre do alto|bebedouro|sertaozinho|barretos|sao carlos|sao jose do rio preto|sao paulo)")
_LOCAL = rf"(?:(?:no|na|em|pelo|pela) (?:(?:aps|agencia)(?: do inss)?|inss|justica federal|juiz[o]?|juizado)(?: (?:de|em) {_CIDADE})?|em {_CIDADE})"
# o que pode vir depois do fato sem mudá-lo: número, visto da equipe e a próxima providência
_RESTO = re.compile(
    r"[a-z]|ok|ciente|(?:(?:em|no|o|dia|as|a|e|#) ?)*#|"
    r"(?:numero |n[o.]? ?)?(?:do |de )?(?:processo|protocolo|nb|beneficio) ?#|(?:cnis/beneficios)|"
    r"(?:comunicado|comprovante)(?: em anexo| anexado| no drive)?|em analise|"
    r"(?:ver|verificar|conferir|relembrar|lembrar|acompanhar|aguardar|retornar)(?: hiscre)?(?: (?:em|ate|dia|no dia) #)*|"
    r"aguardando(?: (?:julgamento|decisao|analise|resultado|data))?|"
    r"(?:apresentar|fazer|preparar|elaborar|montar) (?:o |a )?(?:ms|mandado de seguranca|(?:peticao )?inicial|"
    r"recurso(?: administrativo| ordinario| especial| inominado)?)(?: ate #)?|"
    r"prazo(?: fatal)?(?: de| ate| em)? #(?: dias)?(?: uteis)?(?: para (?:o )?(?:recurso|recorrer))?|"
    r"carta de concessao(?: em anexo| anexada| no drive)?|(?:falta|perda|ausencia) d[ae] (?:carencia|qualidade(?: de segurado)?|incapacidade)|"
    r"nao cabe outro(?: recurso)?|(?:falta )?(?:calcular|cobrar) honorarios|chegar antes|nao esquecer (?:os )?documentos|"
    rf"(?:vai|sera) ser julgado em #|avaliacao social agendada(?: para)?(?: (?:o )?dia)?(?: #)*|# {_LOCAL}|{_LOCAL}")

# do fato consumado: sem "até", "para" nem mês solto, que fazem dele prazo ou plano
_QUANDO = r"(?: (?:em|no|na|o|dia|as|a|de|#|hoje|ontem))*"
_MARCADO = (r"(?: (?:para|em|no|na|o|dia|as|a|de|#|"
            r"janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro))*")
_ONDE = (r"(?: (?:no prazo(?: legal)?|dentro do prazo|nos autos|no processo|no (?:meu )?inss|junto ao inss|"
         r"(?:a|para a) (?:caj|tnu|junta de recursos|camara de julgamento|turma recursal)))?" + _QUANDO)
_FEITO = r"(?:foi |foram )?(?:protocola|protocoliza|apresenta|interpos|opos|ajuiza|distribui)[dt][oa]s?"
_FIZ = (r"(?:protocolei|protocolamos|protocolizei|protocolizamos|apresentei|apresentamos|interpus|interpusemos|"
        r"opus|opusemos|ajuizei|ajuizamos|distribuimos|entrei com|entramos com)")
_BENEF = (r"(?:o |a )?(?:beneficio de )?(?:beneficio(?: por incapacidade(?: temporaria| permanente)?| assistencial)?|"
          r"auxilio[- ](?:doenca|acidente|reclusao)|auxilio por incapacidade(?: temporaria)?|"
          r"aposentadoria(?: por (?:idade|tempo de contribuicao|invalidez|incapacidade permanente))?"
          r"(?: rural| urbana| hibrida| especial)?|pensao(?: por morte)?|(?:bpc|loas|bpc/loas)|salario[- ]maternidade)")
_MOTIVO = (r"(?:(?:por|devido a|em razao d[aeo]) (?:falta|ausencia|perda|renda|nao (?:constatacao|comprovacao|cumprimento|"
           r"reconhecimento|comparecimento|apresentacao))\b(?!.*\b(?:juiz|juizo|vara|sentenca|tutela|mas|depois|ja|engano|erro)\b).{0,70}|"
           r"pela pericia(?: medica)?)")
_JULGOU = r"(?:(?:o |a )?(?:acordao|turma|turma recursal|junta|junta de recursos|camara|camara de julgamento) )?"
_AO_REC = r"(?: ao (?:nosso )?recurso(?: ordinario| especial| inominado)?)?"
_REC = r"(?:o )?(?:nosso )?recurso(?: ordinario| especial| inominado)? "


def _peca(nome):
    """'<peça> protocolada', 'protocolada a <peça>' ou 'protocolei a <peça>', e nada mais além de onde e quando."""
    return rf"(?:o |a |os )?{nome} {_FEITO}{_ONDE}|(?:{_FEITO}|{_FIZ}) (?:o |a |os )?{nome}{_ONDE}"


# cada regra: (tipo_canonico, descricao_canonica, padrão que a oração inteira deve cumprir)
REGRAS = [(tipo, desc, re.compile(padrao)) for tipo, desc, padrao in [
    ("Acórdão: deu provimento parcial ao recurso", "Acórdão: recurso parcialmente provido.",
        rf"{_JULGOU}(?:deu|deram|(?:foi )?dado) (?:parcial provimento|provimento parcial){_AO_REC}|{_REC}(?:foi )?parcialmente provido"),
    ("Acórdão: negou provimento ao recurso", "Acórdão: recurso não provido.",
        rf"{_JULGOU}(?:negou|negaram|(?:foi )?negado) provimento{_AO_REC}|{_REC}(?:nao (?:foi )?provido|(?:foi )?(?:im|des)provido)"),
    ("Acórdão: deu provimento ao recurso", "Acórdão: recurso provido.",
        rf"{_JULGOU}(?:deu|deram|(?:foi )?dado) provimento{_AO_REC}|{_REC}(?:foi )?provido"),
    ("Embargos de declaração interpostos", "Embargos de declaração interpostos.",
        _peca(r"embargos (?:de declaracao|declaratorios)")),
    ("Recurso inominado interposto", "Recurso inominado interposto.", _peca("recurso inominado")),
    ("Recurso Especial interposto", "Recurso Especial interposto.", _peca("(?:recurso especial|resp)")),
    ("Recurso Ordinário interposto", "Recurso Ordinário interposto.", _peca("recurso ordinario")),
    ("Recurso administrativo protocolado", "Recurso administrativo protocolado.",
        _peca("recurso administrativo")),
    ("Recurso protocolado", "Recurso protocolado.", _peca("recurso(?: de apelacao| para a tnu)?")),
    ("Sessão de julgamento agendada", "Sessão de julgamento agendada.",
        rf"(?:a )?sessao de julgamento (?:foi )?(?:agendada|designada|marcada){_MARCADO}|"
        rf"(?:(?:o )?(?:processo|recurso) )?(?:foi )?(?:pautado para julgamento|incluido em pauta(?: de julgamento)?){_MARCADO}|"
        rf"julgamento agendado{_MARCADO}"),
    ("Laudo pericial juntado", "Laudo pericial juntado aos autos.",
        rf"(?:o )?laudo(?: pericial| da pericia) (?:foi )?(?:juntado|anexado)(?: aos autos| ao processo){_QUANDO}"),
    ("Ação judicial protocolada", "Ação judicial protocolada.",
        _peca("(?:acao(?: judicial| previdenciaria)?|processo judicial)")),
    ("Cessação programada (DCB)", "Cessação programada do benefício (DCB).",
        r"(?:com )?dcb (?:prevista |marcada |fixada )?(?:em |para |dia |o )*#"),
    ("Prorrogação", "Pedido de prorrogação do benefício.",
        rf"(?:o )?(?:pedido de )?prorrogacao (?:foi )?(?:solicitad|requerid|protocolad|feit)[oa]{_ONDE}|"
        rf"(?:solicitei|requeri|protocolei|(?:foi )?solicitad[oa]) (?:o |a )?(?:pedido de )?prorrogacao(?: do beneficio)?{_ONDE}"),
    ("Indeferimento do INSS", "Pedido indeferido pelo INSS.",
        rf"(?:{_BENEF}|(?:o )?(?:pedido|requerimento)(?: de {_BENEF})?) (?:foi )?(?:indeferid|negad)[oa](?: pelo inss)?{_QUANDO}"
        rf"(?: {_MOTIVO})?"),
    ("Benefício deferido pelo INSS", "Benefício deferido pelo INSS.",
        rf"{_BENEF} (?:foi )?(?:deferid|concedid)[oa](?: pelo inss)?"
        r"(?: ate(?: o dia)? #| de # (?:a|ate) #| com dcb(?: em| para)? #)?"),
    ("Pedido protocolado no INSS", "Pedido de benefício protocolado junto ao INSS.",
        rf"{_BENEF} (?:foi )?(?:solicitad|requerid)[oa]{_ONDE}|"
        rf"(?:solicitei|requeri|solicitamos|requeremos|(?:foi )?(?:solicitad|requerid)[oa])(?: novamente)? {_BENEF}{_ONDE}|"
        rf"(?:o )?(?:pedido|requerimento) de {_BENEF} (?:foi )?protocolad[oa]{_ONDE}|"
        rf"(?:protocolei|protocolamos|(?:foi )?protocolad[oa]) (?:o )?(?:pedido|requerimento) de {_BENEF}{_ONDE}|"
        rf"(?:pedido|requerimento) protocolad[oa] (?:no|junto ao) inss{_QUANDO}"),
    ("Exigência cumprida", "Exigência do INSS cumprida.",
        rf"(?:a )?exigencia (?:do inss )?(?:foi )?cumprida{_ONDE}|(?:cumpri|cumprimos|(?:foi )?cumprida) (?:a )?exigencia(?: do inss)?{_ONDE}"),
    # --- andamentos judiciais (ação em curso) ---
    ("Petição inicial protocolada", "Petição inicial protocolada / distribuída.",
        _peca(rf"(?:peticao )?inicial(?: (?:de|do|da) {_BENEF})?")),
    ("Réplica protocolada", "Réplica protocolada nos autos.", _peca("replica(?: a contestacao)?")),
    ("Petição protocolada", "Petição protocolada nos autos.", 
        _peca(r"peticao(?: de (?:juntada(?: de documentos)?|dilacao(?: de prazo)?|habilitacao|manifestacao|"
              r"especificacao de provas|cumprimento de sentenca))?")),
    ("Juntada de documentos", "Juntada de documentos ao processo.",
        rf"(?:os )?documentos (?:foram )?juntados(?: aos autos| ao processo){_QUANDO}|"
        rf"juntada de documentos (?:foi )?(?:protocolada|realizada|feita){_ONDE}"),
    # --- andamentos no Conselho de Recursos (CRPS) ---
    ("Processo distribuído ao relator", "Processo distribuído ao conselheiro relator.",
        r"(?:(?:o )?(?:processo|recurso) )?(?:foi )?distribuido (?:ao|para o) (?:conselheiro(?: relator)?|relator)" + _QUANDO),
]]
# a decisão escrita sozinha só tem um sentido no caso que está no INSS
_SO_NO_INSS = [
    ("Indeferimento do INSS", re.compile(rf"(?:foi )?indeferid[oa]{_QUANDO}(?: {_MOTIVO})?")),
    ("Benefício deferido pelo INSS", re.compile(r"(?:foi )?(?:deferid|concedid)[oa](?: ate(?: o dia)? #| de # (?:a|ate) #)?")),
    ("Pedido protocolado no INSS", re.compile(rf"(?:pedido|requerimento) protocolad[oa]{_QUANDO}|"
                                              rf"(?:protocolei|protocolad[oa]) o (?:pedido|requerimento){_QUANDO}")),
]


# Marcos inequivocos exibidos no modo "alta confianca" (publico).
ALTA_CONFIANCA = {
    "Acórdão: deu provimento parcial ao recurso",
    "Acórdão: negou provimento ao recurso",
    "Acórdão: deu provimento ao recurso",
    "Embargos de declaração interpostos",
    "Recurso inominado interposto",
    "Recurso Especial interposto",
    "Recurso Ordinário interposto",
    "Sessão de julgamento agendada",
    "Laudo pericial juntado",
    "Recurso administrativo protocolado",
    "Recurso protocolado",
    "Ação judicial protocolada",
    "Petição inicial protocolada",
    "Réplica protocolada",
    "Petição protocolada",
    "Juntada de documentos",
    "Processo distribuído ao relator",
    "Exigência cumprida",
    "Cessação programada (DCB)",
    "Prorrogação",
    "Indeferimento do INSS",
    "Benefício deferido pelo INSS",
    "Pedido protocolado no INSS",
    # perícia / avaliação social (agendada e realizada) — eventos de timeline
    "Perícia médica agendada",
    "Perícia médica realizada",
    "Avaliação social agendada",
    "Avaliação social realizada",
}


# sem o INSS na frase, a decisão ou o pedido pode ser do juiz, do tribunal ou de prazo processual
_SO_INSS_OU_DITO = {"Benefício deferido pelo INSS": r"inss", "Prorrogação": r"inss|beneficio",
                    "Indeferimento do INSS": rf"inss|{_BENEF}"}


def _frase(texto):
    """A primeira oração, se a anotação inteira for conhecida; senão, None."""
    if "?" in texto or len(texto) > 400:
        return None
    o, *resto = _oracoes(texto)
    return o if all(_RESTO.fullmatch(x) for x in resto) else None


def classify(texto, lista=None):
    o = _frase(texto)
    if o is None:
        return None, None
    for tipo, desc, padrao in REGRAS:
        if padrao.fullmatch(o):
            if lista not in (None, "🌻 INSS") and not re.search(_SO_INSS_OU_DITO.get(tipo, ""), o):
                break
            # figura do CRPS: no tribunal, o relator é desembargador ou juiz
            if tipo == "Processo distribuído ao relator" and lista == "👪 Judicial":
                break
            return tipo, desc
    if lista == "🌻 INSS":
        for tipo, padrao in _SO_NO_INSS:
            if padrao.fullmatch(o):
                return tipo, next(d for t, d, _ in REGRAS if t == tipo)
    return None, None


_FUTURO = {"Sessão de julgamento agendada", "Cessação programada (DCB)", "Perícia médica agendada", "Avaliação social agendada"}


def _data_cabe(tipo, texto, dt):
    """A data citada no fato tem de casar com a da anotação: "indeferido em 2018", escrito hoje, é
    história, e "protocolada em 10/01", escrito em dezembro, é plano."""
    citados = [m.group() for m in _NUMERO.finditer(texto)][:_oracoes(texto)[0].count("#")]
    datas = []
    for c in citados:
        m = re.match(r"(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}|\d{2}))?$", c)
        try:
            if m:
                ano = int(m[3]) + (2000 if len(m[3]) == 2 else 0) if m[3] else dt.year
                d = datetime.date(ano, int(m[2]), int(m[1]))
                if not m[3] and tipo in _FUTURO and d < dt:
                    d = d.replace(year=ano + 1)
                datas.append(d)
            elif re.fullmatch(r"(19|20)\d\d", c):
                datas.append(dt if int(c) == dt.year else datetime.date(int(c), 12, 31))
        except ValueError:
            return False
    if not datas:
        return True
    antigo = dt - datetime.timedelta(days=60)
    if tipo in _FUTURO:
        return min(datas) >= dt
    if tipo == "Benefício deferido pelo INSS":      # "concedido até <data>"
        return max(datas) >= antigo
    return antigo <= min(datas) and max(datas) <= dt


# ---- proteção contra vazamento de notas internas / itens sem relevância ----
_NOISE = (
    "sem alteração", "sem alteracao", "em análise", "em analise", "segue em análise",
    "segue em analise", "ainda em análise", "ainda em analise", "continua em análise",
    "continua em analise", "não houve alteração", "nao houve alteracao", "não houve movimentação",
    "nao houve movimentacao", "sem movimentação", "sem movimentacao", "idem", "ok",
    "sem benefício ativo", "sem beneficio ativo", "sem novidade", "aguardando", "nada a fazer",
    "sem alteração no recurso", "nao houve alteracao no recurso", "não houve alteração no recurso",
    "sem alteração desde", "sem alteracao desde", "ainda sem alteração", "ainda sem alteracao",
)
# verbos no infinitivo/imperativo = instrução para a equipe (a fazer), não um fato ocorrido
_INSTRUCAO = re.compile(
    r"^(agendar|agenda|reagendar|reagenda|fazer|faz|manifestar|manifeste|manifesta|apresentar|"
    r"apresente|cumprir|ver|verificar|verifique|verifica|responder|responda|responde|solicitar|"
    r"solicite|relembrar|relembre|lembrar|lembre|arquivar|arquive|aguardar|aguarde|conferir|confira|"
    r"providenciar|providencie|enviar|envie|ligar|ligue|retornar|retorne|peticionar|protocolar|"
    r"informar|informe|informa|entrar em contato|entra em contato|necess[áa]rio|prazo para|cobrar|"
    r"cobre|analisar|analise|checar|cheque|acompanhar|acompanhe|baixar|baixe|juntar|colher|tirar)\b",
    re.I,
)

# F1561 · benefício ou processo de outra pessoa
_TERCEIRO = re.compile(r"\b(marido|espos[oa]|irm[ãa]o?|m[ãa]e|pai|c[ôo]njuge|companheir[oa]|cunhad[oa]|vizinh[oa]|"
                       r"outr[oa] (processo|cliente|pessoa|a[çc][ãa]o)|processo anterior)\b", re.I)


def is_internal(h):
    """True se o cabeçalho for ruído (status quo) ou nota interna do escritório —
    nesses casos o bloco NÃO deve virar evento público."""
    if not h:
        return True
    low = h.lower().strip()
    if any(low == n or low.startswith(n) for n in _NOISE):
        return True
    if "ouvidoria" in low or "senha" in low:
        return True
    if _INSTRUCAO.match(low) or _TERCEIRO.search(low):
        return True
    # nota endereçada a um membro da equipe: "Amanda, ...", "Marcão, ..."
    if re.match(r"^[A-ZÀ-Ú][a-zà-úA-ZÀ-Ú']+,\s", h.strip()):
        return True
    return False


_PERICIA = r"(?:a |nova )?(pericia(?: medica)?(?: judicial| federal| presencial)?|avaliacao social)"
_P_AGENDADA = re.compile(rf"{_PERICIA} (?:foi )?(?:re)?(?:agendada|marcada|designada){_MARCADO}(?: {_LOCAL})?{_MARCADO}|"
                         rf"(?:foi )?(?:re)?(?:agendada|marcada|designada|agendei|marquei) {_PERICIA}{_MARCADO}(?: {_LOCAL})?")
_P_REALIZADA = re.compile(rf"{_PERICIA} (?:foi )?realizada{_QUANDO}|"
                          rf"(?:(?:o |a )?cliente |el[ea] )?(?:compareceu a|passou (?:na|pela)|realizou a) {_PERICIA}{_QUANDO}")
_P_NEGATIVA = re.compile(r"(?:a )?pericia(?: medica)?(?: judicial| federal)? nao reconheceu (?:a )?(?:sua )?"
                         r"incapacidade(?: laborativa| para o trabalho)?")


def pericia_evento(h):
    """(tipo, descricao) da perícia/avaliação AGENDADA ou REALIZADA na anotação,
    ou None. Sem dia, hora nem cidade: isso vem do evento que o escritório
    conferiu (F1561), porque a anotação cita também a data do atendimento e a
    perícia que já foi desmarcada."""
    o = _frase(h)
    if o is None:
        return None
    kind = "Avaliação social" if "social" in o else "Perícia médica"
    if _P_NEGATIVA.fullmatch(o):
        return (f"{kind} realizada", f"{kind} realizada — incapacidade não reconhecida.")
    if _P_REALIZADA.fullmatch(o):
        return (f"{kind} realizada", f"{kind} realizada.")
    if _P_AGENDADA.fullmatch(o):
        return (f"{kind} agendada", f"{kind} agendada.")
    return None


# a nota que derruba o que foi publicado antes dela: (o que ela cita, o tipo que deixa de valer)
_CAIU = re.compile(r"\b(desmarc|cancel|suspens|adiad|remarc|redesign|transferi|retirad|retirou|faltou|perdeu|ausen|"
                   r"errata|engano|erro|corrig|correcao|cessad|cessou|cortad|"
                   r"nao (compareceu|foi|passou|houve|sera|vai|ocorreu|aconteceu|existe))")
_DERRUBA = [(re.compile(r"\b(pericia|agendamento)"), "Perícia médica agendada"),
            (re.compile(r"avaliacao social|\bagendamento"), "Avaliação social agendada"),
            (re.compile(r"\b(pauta|sessao|julgamento)"), "Sessão de julgamento agendada"),
            (re.compile(r"\b(beneficio|concess|concedid|deferid)"), "Benefício deferido pelo INSS")]


# rótulos cujo conteúdo real está na linha seguinte
_LABELS = {
    "último andamento", "ultimo andamento", "houve alteração no recurso",
    "houve alteracao no recurso", "alteração no recurso", "alteracao no recurso",
    "andamento", "último andamento no processo", "movimentação", "movimentacao",
}


def anotacao(texto):
    """As linhas do bloco sem o marcador de autor ('A):', 'P):'). Quando a
    primeira linha é só um rótulo ('Último andamento:', 'Houve alteração no
    recurso:'), o evento real está na linha seguinte."""
    linhas = []
    for line in (texto or "").splitlines():
        s = re.sub(r"^\s*\(?[A-Za-zÀ-ú]{0,3}\)\s*:?\s*", "", line.strip())
        if s:
            linhas.append(s)
    corpo = list(itertools.dropwhile(lambda x: x.lower().rstrip(": ").strip() in _LABELS, linhas))
    return "\n".join(corpo or linhas)


def headline(texto):
    """Primeira linha relevante do bloco."""
    return anotacao(texto).partition("\n")[0]


def build_timeline(body, lista=None):
    """Retorna lista de eventos canonicos (mais novo primeiro)."""
    eventos = []
    vistos = set()
    blocos = [(dt, anotacao(texto)) for dt, texto in split_blocks(body)]
    # vale a data, e não a posição: as notas do To Do do mesmo dia têm todas a mesma hora
    caiu = {}
    for dt, nota in reversed(blocos):
        for frase in re.split(r"[.;!]\s|\n", nota[:2000]):
            r = _simples(frase)
            if _CAIU.search(r):
                caiu.update({tipo: dt for assunto, tipo in _DERRUBA if assunto.search(r)})
    for dt, nota in blocos:
        if is_internal(nota.partition("\n")[0]):
            continue  # ruído / nota interna do escritório — não expõe
        tipo, desc = pericia_evento(nota) or classify(nota, lista)
        if not tipo or dt <= caiu.get(tipo, datetime.date.min) or not _data_cabe(tipo, nota, dt):
            continue
        chave = (dt.isoformat(), tipo)
        if chave in vistos:
            continue
        vistos.add(chave)
        eventos.append({
            "data": dt.isoformat(),
            "data_br": dt.strftime("%d/%m/%Y"),
            "tipo": tipo,
            "descricao": desc,
        })
    return eventos


def proximo_evento(pericia):
    """O quadro do alto da ficha: o app só mostra o status quando não há andamento."""
    if not pericia:
        return None
    quando, tipo = pericia
    return {"tipo": "Avaliação social" if "social" in tipo.lower() else "Perícia médica",
            "data_br": f"{quando:%d/%m/%Y}", "hora": f"{quando:%H:%M}"}


def status_line(timeline, pericia):
    if pericia:
        quando, tipo = pericia
        # sem "em N dias": a ficha é estática, e a conta envelheceria nela
        return f"{'Avaliação social' if 'social' in tipo.lower() else 'Perícia médica'} marcada para {quando:%d/%m/%Y às %H:%M}"
    if timeline:
        ev = timeline[0]
        texto = (ev.get("descricao") or ev["tipo"]).rstrip(".")
        return f"Última atualização em {ev['data_br']}: {texto}"
    return "Em andamento"


_DECIDIU = {"Indeferimento do INSS", "Benefício deferido pelo INSS"}
_ETAPA_DECIDIDA = {"decidido", "julgado", "sentença publicada"} | ETAPAS_POR_FASE["pagamento"]
_LOCAL_NEUTRO = {"🌻 INSS": "No INSS", "👪 Judicial": "Na Justiça", "🖥 Conselho de Recursos": "No Conselho de Recursos"}


def localizacao_for(lista, timeline, etapa=None):
    ultimo = timeline[0]["tipo"] if timeline else ""
    # "Aguardando decisão" ao lado de "Decidido" seria falso
    if lista in _LOCAL_NEUTRO and (etapa in _ETAPA_DECIDIDA or (
            not etapa and (ultimo in _DECIDIU or ultimo.startswith("Acórdão")))):
        return _LOCAL_NEUTRO[lista]
    if lista == "🖥 Conselho de Recursos" and any(e["tipo"] == "Recurso Especial interposto" for e in timeline):
        return "Aguardando decisão da Câmara de Julgamento"
    return LOCALIZACAO[lista]


def montar_processo_safe(item):
    """Processo gerado automaticamente em modo ALTA CONFIANCA: timeline apenas
    com marcos inequivocos (ALTA_CONFIANCA), descartando o ambiguo. Localizacao
    fixa e status derivado do ultimo marco confiavel ou da pericia futura.

    F120 · a ETAPA declarada no CRM tem precedencia sobre a frase deduzida do
    ultimo comentario. A ordem e: pericia ligada pelo escritorio (que traz data e
    hora, mais informativa que qualquer palavra), depois a etapa declarada, e so entao a
    deducao de antes.

    F121 · quando o caso e judicial e o painel do TRF3 ja deu a posicao na
    ordem de julgamento, ela vai junto. E a resposta a pergunta que o cliente
    faz o tempo todo, e vem do painel publico do tribunal, nao de estimativa
    nossa. Por isso viaja com a data da consulta ao lado."""
    crm = item.get("crm") or {}
    etapa = crm.get("etapa")
    lista, pericia = item["lista"], item.get("pericia")
    timeline = [e for e in build_timeline(item["body"], lista) if e["tipo"] in ALTA_CONFIANCA]
    if pericia:
        status = status_line(timeline, pericia)
    elif etapa:
        status = frase_da_etapa(etapa)
    elif timeline:
        status = status_line(timeline, None)
    else:
        status = "Em acompanhamento pelo escritório"
    # F122 · CPF e DN não entram na ficha: o gerador os tem pelo CRM, e o
    # cliente, que é quem decifra, já os digitou
    return {
        "nome": item["nome"],
        "lista": lista,
        "localizacao": localizacao_for(lista, timeline, etapa),
        "titulo_tarefa": item["nome"],
        "status": status,
        # F120 · campo próprio, para o portal mostrar a SITUAÇÃO ATUAL sempre,
        # e não só quando falta andamento
        "etapa": frase_da_etapa(etapa) or None,
        # F121 · a posição na fila de julgamento do TRF3, com a data da consulta
        "fila": crm.get("fila"),
        "fila_em": crm.get("fila_em"),
        "proximo_evento": proximo_evento(pericia),
        "timeline": timeline,
        "notas_publicas": [],
        "links_externos": LINKS[lista],
        "origem": "auto",
    }


def main():
    meta = json.loads((DATA_DIR / "_meta.json").read_text(encoding="utf-8"))
    salt, iters = meta["salt"], meta["iter"]
    conferir = "--conferir" in sys.argv
    cpf2dn, casos = coletar_crm()
    by_cpf = {}
    for c in casos:
        by_cpf.setdefault(c["cpf"], []).append(c)

    novas_fichas = 0      # arquivos criados do zero
    regeneradas = 0       # fichas com processos auto (re)gerados
    intactas = 0          # clientes 100% curados (nada a (re)gerar)
    sem_dn = 0
    ilegiveis = []
    alcancadas = set()
    usadas = collections.Counter()
    dif = collections.Counter()
    agora = datetime.datetime.now().strftime("%d/%m/%Y às %H:%M")

    def ordem(p):
        L = p.get("lista")
        return PRIORIDADE.index(L) if L in PRIORIDADE else 99

    for cpf, procs in by_cpf.items():
        # um processo por lista: o caso de anotação mais recente
        por_lista = {}
        for item in procs:
            mostrado = por_lista.setdefault(item["lista"], dict(item))
            # a perícia ligada em outro caso da mesma lista também é do cliente
            mostrado["pericia"] = min((p for p in (mostrado["pericia"], item["pericia"]) if p), default=None)
        dn = cpf2dn.get(cpf)
        if not dn:
            sem_dn += bool(ALVO & set(por_lista))
            continue

        h, chave = derivar(cpf, dn, salt, iters)
        path = DATA_DIR / f"{h}.json"
        try:
            existentes = (ler_ficha(path, chave, h) or {}).get("processos", [])
        except ValueError as e:
            ilegiveis.append(str(e))
            continue      # nao regrava por cima: perderia os curados

        # preserva o que e curado a mao e o do Escritório com caso aberto; o resto (auto) e regerado do CRM
        curados = [p for p in existentes if p.get("origem") == "curado"]
        do_escritorio = [p for p in existentes if p.get("origem") != "curado"
                         and p.get("lista") == ESCRITORIO and ESCRITORIO in por_lista]
        curado_listas = {p.get("lista") for p in curados}
        autos = [montar_processo_safe(por_lista[L])
                 for L in PRIORIDADE if L in por_lista and L not in curado_listas]
        processos = sorted(curados + do_escritorio + autos, key=ordem)

        # caso que voltou ao Escritório: o processo antigo sai aqui, e o gerador do Escritório completa a ficha
        if not processos and not (existentes and ESCRITORIO in por_lista):
            continue      # nenhum caso em lista do portal
        alcancadas.add(h)
        if not autos and len(processos) == len(existentes):
            intactas += bool(curados)
            continue

        antes = {p.get("lista"): p for p in existentes}
        for p in autos:
            usadas["etapa"] += bool(p["etapa"])
            usadas["fila"] += bool(p["fila"])
            usadas["pericia"] += bool(por_lista[p["lista"]].get("pericia"))
            a = antes.get(p["lista"])
            if not a:
                dif["processo novo na ficha"] += 1
                continue
            va, vp = ({(e["data"], e["tipo"]) for e in x.get("timeline", [])} for x in (a, p))
            dif["situação diferente"] += a.get("status") != p["status"]
            dif["linha do tempo com marco a mais"] += bool(vp - va)
            dif["linha do tempo com marco a menos"] += bool(va - vp)
        dif["processo que sai da ficha"] += len(set(antes) - {p.get("lista") for p in processos})

        ficha = {
            "nome": procs[0]["nome"] or next((p.get("nome") for p in processos), None),
            "atualizado_em": agora,
            "processos": processos,
        }
        if not conferir:
            gravar_ficha(path, ficha, chave, h)
        if existentes:
            regeneradas += 1
        else:
            novas_fichas += 1

    publicadas = {p.stem for p in DATA_DIR.glob("*.json") if p.name != "_meta.json"}
    meta["total_clientes"] = len(publicadas)
    meta["atualizado_em"] = datetime.datetime.now().strftime("%d/%m/%Y %H:%M")
    if conferir:
        print("CONFERÊNCIA: nada foi gravado.")
    else:
        gravar_json(DATA_DIR / "_meta.json", meta)
    print(f"Fichas novas criadas: {novas_fichas}")
    print(f"Fichas regeneradas (auto): {regeneradas}")
    print(f"Clientes 100% curados (intactos): {intactas}")
    print(f"Total de fichas no portal: {len(publicadas)}")
    print(f"Fichas publicadas sem caso aberto em lista do portal (não tocadas): {len(publicadas - alcancadas)}")
    print(f"Etapas declaradas no CRM e usadas no portal: {usadas['etapa']}")
    print(f"Posições na fila do TRF3 levadas ao portal: {usadas['fila']}")
    print(f"Perícias ligadas pelo escritório levadas ao portal: {usadas['pericia']}")
    print(f"Sem DN resolvivel (NAO publicados): {sem_dn}")
    for rotulo, n in sorted(dif.items()):
        print(f"{rotulo}: {n}")
    print(f"Fichas ilegiveis (NAO regravadas): {len(ilegiveis)}")
    for erro in ilegiveis:
        print(f"   - {erro}")


if __name__ == "__main__":
    main()
