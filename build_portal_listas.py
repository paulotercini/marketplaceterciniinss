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
import re, json, datetime, collections, itertools, unicodedata
from portal_common import (gravar_json, DATA_DIR, HOJE, coletar_crm, frase_da_etapa, ETAPAS_POR_FASE, prioridade_do_caso, so_conferir,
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
_NUMERO = re.compile(r"\d[\d/:.-]*(?<![:.-])(\s?(h(oras|s|\d\d(min)?)?|min))?\b")


def _simples(texto):
    # "distribuí" é fato; "distribui", sem acento, é ordem à equipe
    t = re.sub(r"\bdistribuí(?!\w)", "distribuimos", texto.lower())
    t = "".join(c for c in unicodedata.normalize("NFD", t) if not unicodedata.combining(c))
    # "· " é a marca que _um_bloco põe na data que abre linha
    t = re.sub(r"[\u200b-\u200d\ufeff\ufe0f·*\"“”✅]|^\s*[-•–]\s+", "", t)
    t = _NUMERO.sub("#", t)
    return re.sub(r"\s+", " ", t).strip(" .!")


def _oracoes(texto):
    t = _simples(re.sub(r"\n\s*", ". ", texto.strip()))
    t = re.sub(r"\b(dib|dip|dcb|cessacao|rmi|valor|nb|numero do beneficio|protocolo|processo|prazo para (?:o )?recurso):\s*", r"\1 ", t)
    t = re.sub(r"\((b ?#)\)", r"\1", t)       # "Auxílio-doença (B31) concedido"
    t = re.sub(r"[-_]{3,}(?:\s*historico:)?", ". ", t)
    t = re.sub(r"^(?:protocolo|nb) #\s*[-–—.,:]\s*(?=\w)", "", t)
    # cópia do e-Recursos: "Distribuído ao Conselheiro Relator - Conselheiro: <nome> <data> <hora>"
    t = re.sub(r"(?<=conselheiro relator) - (?:conselheir[oa]: )?[a-z' ]{5,80}(?=\.? # #)", ".", t)
    t = re.sub(r"^(?:(?:houve )?alteracao no recurso|ultimo andamento):[\s.]*(?:ok\b[\s.]*)?", "", t)
    # os trâmites que a cópia lista abaixo são anteriores: não datam o fato
    t = re.sub(r"(?<=# #)(?:[. ]+encaminhamento - \((?:crps|#) para [^().]{2,20}\)[. ]+# #)+[. ]*$", "", t)
    partes = re.split(r"[.;,:()!]|\s[-–—]\s", t)
    return [o.strip() for o in partes if o.strip()] or [""]


_CIDADE = (r"(?:monte alto|matao|araraquara|jaboticabal|catanduva|ribeirao preto|taquaritinga|pirangi|guariba|"
           r"vista alegre do alto|bebedouro|sertaozinho|barretos|sao carlos|sao jose do rio preto|sao paulo)")
_LOCAL = rf"(?:(?:no|na|em|pelo|pela) (?:(?:aps|agencia)(?: do inss)?|inss|jef|justica federal|juiz[o]?|juizado)(?: (?:de|em) {_CIDADE})?|em {_CIDADE})"
# o que pode vir depois do fato sem mudá-lo: número, visto da equipe e a próxima providência
_RESTO = re.compile(
    r"[a-z]|ok|sim|ciente|(?:(?:em|no|o|dia|as|a|e|#) ?)*#|"
    r"(?:numero |n[o.º°]? ?)?(?:do |de )?(?:processo|protocolo|nb|beneficio)(?: n[o.º°]?)? ?#|(?:cnis/beneficios)|"
    r"(?:comunicado|comprovante)(?: em anexo| anexado| no drive)?|em analise|"
    r"(?:ver|verificar|conferir|relembrar|lembrar|acompanhar|aguardar|retornar)(?: hiscre)?(?: (?:em|ate|dia|no dia) #)*|"
    r"aguardando|(?:aguardando|aguardar) (?:o |a )?(?:julgamento|decisao|analise|resultado|data|sentenca|laudo|"
    r"distribuicao|implantacao(?: do beneficio)?|analise do (?:inss|juiz)|despacho(?: do juiz)?)|"
    r"(?:avisar|avisei|informar|informei) (?:a |o )(?:mae|pai|responsavel)|"
    r"(?:o |a )?cliente (?:foi )?(?:avisad[oa]|informad[oa]|ciente)|avisad[oa]|avisei (?:o |a )?cliente|"
    r"(?:apresentar|fazer|preparar|elaborar|montar) (?:o |a )?(?:ms|mandado de seguranca|(?:peticao )?inicial|"
    r"recurso(?: administrativo| ordinario| especial| inominado)?)(?: ate #)?|"
    r"prazo(?: fatal)?(?: de| ate| em)? #(?: dias)?(?: uteis)?(?: para (?:o )?(?:recurso|recorrer))?|"
    r"prazo para (?:o )?(?:recurso|recorrer)(?: ate| em| de)? #(?: dias)?|"
    r"carta de concessao(?: em anexo| anexada| no drive)?|(?:falta|perda|ausencia) d[ae] (?:carencia|qualidade(?: de segurado)?|incapacidade)|"
    r"obs|tendo em vista que houve andamento|nao ha necessidade de fazer a reclamacao na ouvidoria|o conselheiro tem # dias para decidir|ou seja|"
    r"nao cabe outro(?: recurso)?|(?:falta )?(?:calcular|cobrar) honorarios|chegar antes|nao esquecer (?:os )?documentos|"
    rf"(?:vai|sera) ser julgado em #|avaliacao social agendada(?: para)?(?: (?:o )?dia)?(?: #)*|# {_LOCAL}|{_LOCAL}")

# a próxima providência, o aviso ao cliente e o papel anexado, que no escritório vêm na mesma nota do
# fato ("Benefício concedido até <data>. Verificar hiscre e avisar a cliente"). O complemento só tem
# palavras desta lista: fora dela ("avisar que...", "verificar o da filha"), a nota não se publica
_MIUDO = (r"(?:a|o|e|as|os|de|do|da|dos|das|no|na|nos|em|ao|para|pra|com|por|pelo|pela|ate|dia|data|#|hoje|amanha|ja|tambem|"
          r"novo|sobre|via|depois|apos|antes|partir|inicio|final|semana|mes|dias|hiscre|cliente|ele|ela|carta|concessao|"
          r"extrato|pagamentos?|recebimento|valor|resultado|relatorios?|medic[oa]s?|documentos?|documentacao|atestado|exames|"
          r"atendimento|telefone|whatsapp|mensagem|contato|drive|pasta|comunicado|comprovante|prorrogacao|renovacao|beneficio|"
          r"prazo|honorarios|andamento|pericia|meu|inss|cnis|agenda|horario|favor|psiquiatra|ortopedista|procedimento|"
          r"necessidade|proximo|metade|desde|se|disponivel|estiver|tiver|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|"
          r"setembro|outubro|novembro|dezembro)")
_VERBO = (r"(?:ver|verifi(?:car|ca|que|carmos)|confer(?:ir|e)|relembrar|lembrar|avis(?:ar|a|e)|inform(?:ar|a|e)|orientar|"
          r"solicit(?:ar|a|e)|pedir|pede|fazer|agend(?:ar|a|ei)|marcar|marca|aguard(?:ar|a|ando)|acompanhar|retornar|ligar|liga|"
          r"liguei para|entrar em contato|entra em contato|conversar|cobrar|calcular|baixar|baixei|salvei|anexei|avisei|informei|"
          r"orientei|comuniquei|instrui|conseguir|prorrogar|atendimento agendado)")
_PROVIDENCIA = re.compile(rf"(?:(?:e|ja|mas|se|estiver|tiver|disponivel|hiscre|pode|depois|apenas|por|favor|tambem|preciso|deixei|anotei|agendei|anotado|marcado|a|o|data|"
                          rf"de|do|dia|no|em|partir|ate|para|#) )*{_VERBO}(?: (?:{_VERBO}|{_MIUDO}))*")
_AVISADO = re.compile(rf"(?:(?:o|a) )?(?:(?:cliente|senhora?|dona|ele|ela|[a-z]+(?= ja (?:foi )?avisad)) )?(?:ja )?(?:foi )?(?:(?:avisad|orientad|instruid|"
                      rf"informad|comunicad)[oa]|ciente)(?: {_MIUDO})*")
_PAPEL = re.compile(r"(?=.*\b(?:hiscre|carta|extrato)\b)(?:(?:o|a|e|mas|porem|nb|#|ainda|nao|ha|tem|sem|falta|hiscre|carta|de|concessao|extrato|pagamento|"
                    r"ja|esta|foi|disponivel|disponibilizado|disponibilizou|anexad[oa]|adicionad[oa]|em|anexo|no|drive)(?: |$))+|"
                    r"(?=.*\b(?:anexo|anexad[oa]s?|drive)\b)(?:(?:o|a|e|os|comunicado|comprovante|documentos|docs|processo|"
                    r"administrativo|ja|esta|foi|anexad[oa]s?|em|anexo|no|drive)(?: |$))+")
_DADO = re.compile(r"(?:com )?(?:a )?(?:data (?:de|da) )?(?:cessacao|dcb|dib|dip)(?: (?:prevista|fixada|marcada|em|para|no|dia|de|e))* #|"
                   r"(?:rmi|valor|renda mensal)(?: (?:de|e))? ?(?:r\$ ?)?#|r\$ ?#|dib(?: em)? # e dcb(?: em)? #|de # a #|(?:(?:beneficio )?(?:concedid|mantid|prorrogad)[oa] )?ate(?: o)?(?: dia)? #|"
                   r"previsao de pagamento(?: (?:em|dia|e|#|de|ate|[a-z]+(?=$)))+|(?:podera|pode) ser solicitado novo beneficio (?:em|a partir de) #")
# depois da negativa, o recurso ou a ação é o passo seguinte, e não o desmentido
_RECORRER = re.compile(r"(?:(?:vamos|iremos) )?(?:protocolar|interpor|ajuizar|entrar com|fazer|preparar) (?:o |a )?(?:recurso(?: administrativo| ordinario|"
                       r" especial| inominado| a junta)?(?: ou ms)?|acao(?: judicial)?|novo processo|ms|mandado de seguranca|(?:peticao )?inicial(?: no jef)?)|judicializar|"
                       r"(?:ver|verificar|analisar) (?:o )?(?:motivo|caso|se cabe (?:recurso|acao))")
_NEGOU = re.compile(r"\b(?:indeferi[du]|negad|negou|improvid|desprovid|nao (?:foi )?provid)")
# decidido o pedido, esperar a decisão ou fazer o pedido mostra que ela não veio; nem há concessão depois da negativa
_DECIDIU = re.compile(r"\b(?:deferid|concedid|deferiu|concedeu|indeferid|indeferiu|negad|negou|prorrogad|implantad)")
_SEM_DECISAO = re.compile(r"\baguard\w+ (?:a |o )?(?:concessao|prorrogacao|resultado|inss|pericia|decisao|analise|julgamento|beneficio)\b|"
                          r"\b(?:solicit|ped)\w+ (?:o |a )?(?:beneficio|concessao)\b")


def _acessoria(o):
    """A oração que segue o fato e não o altera."""
    o = re.sub(r" se (?:ja )?(?:(?:foi )?disponibiliz(?:ou|ado)(?: o)?(?: hiscre)?|(?:o )?hiscre (?:ja )?(?:esta|foi) dispon\w+|"
               r"(?:saiu|ha|tem)(?: o)? hiscre)", " hiscre", o)
    o = re.sub(r"\b(?:data|antes) da cessacao\b", "data", o)
    return any(x.fullmatch(o) for x in (_RESTO, _PAPEL, _DADO, _PROVIDENCIA, _AVISADO))


# do fato consumado: sem "até", "para" nem mês solto, que fazem dele prazo ou plano
_QUANDO = r"(?: (?:em|no|na|o|dia|as|a|de|#|hoje|ontem))*"
_MARCADO = (r"(?: (?:para|em|no|na|o|dia|as|a|de|#|"
            r"janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro))*")
_ONDE = (rf"(?: no jef(?: de {_CIDADE})?)?" r"(?: (?:no prazo(?: legal)?|dentro do prazo|nos autos|no processo|na junta(?: de recursos)?|no crps|no pje|no (?:meu )?inss|junto ao inss|"
         r"(?:a|para a) (?:caj|tnu|junta de recursos|camara de julgamento|turma recursal)))?" + _QUANDO)
_FEITO = r"(?:foi |foram )?(?:protocola|protocoliza|apresenta|interpos|opos|ajuiza|distribui)[dt][oa]s?"
_FIZ = (r"(?:protocolei|protocolamos|protocolizei|protocolizamos|apresentei|apresentamos|interpus|interpusemos|"
        r"opus|opusemos|ajuizei|ajuizamos|distribuimos|entrei com|entramos com)")
_BENEF = (r"(?:o |a )?(?:beneficio de )?(?:beneficio(?: por incapacidade(?: temporaria| permanente)?| assistencial)?|"
          r"auxilio[- ](?:doenca|acidente|reclusao)|auxilio por incapacidade(?: temporaria)?|"
          r"aposentadoria(?: por (?:idade|tempo de contribuicao|tc|invalidez|incapacidade permanente))?"
          r"(?: rural| urbana| hibrida| especial)?|pensao(?: por morte)?|(?:bpc|loas|bpc/loas)|salario[- ]maternidade|b ?#)(?: b ?#)?")
_MOTIVO = (r"(?:(?:por|devido a|em razao d[aeo]) (?:falta|ausencia|perda|renda|nao (?:constatacao|comprovacao|cumprimento|"
           r"reconhecimento|comparecimento|apresentacao))\b(?!.*\b(?:juiz|juizo|vara|sentenca|tutela|mas|depois|ja|engano|erro)\b).{0,70}|"
           r"pela pericia(?: medica)?)")
_JULGOU = r"(?:(?:o |a )?(?:#[ªa]? |\d+[ªa] )?(?:jr|acordao|turma|turma recursal|junta|junta de recursos|camara|camara de julgamento) )?"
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
        rf"{_JULGOU}(?:deu|deram|(?:foi )?dado) provimento{_AO_REC}|{_REC}(?:foi )?(?:conhecido e )?provido(?: por unanimidade)?"),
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
        rf"(?:o )?laudo(?: pericial| da pericia) (?:foi )?(?:juntado|anexado)(?: aos autos| ao processo)?{_QUANDO}"),
    ("Ação judicial protocolada", "Ação judicial protocolada.",
        _peca("(?:acao(?: judicial| previdenciaria)?|processo judicial)")),
    ("Cessação programada (DCB)", "Cessação programada do benefício (DCB).",
        r"(?:com )?dcb (?:prevista |marcada |fixada )?(?:em |para |dia |o )*#"),
    ("Benefício prorrogado", "Benefício prorrogado pelo INSS.",
        rf"(?:{_BENEF} (?:foi )?prorrogad[oa]|(?:o )?(?:pedido de )?prorrogacao (?:do beneficio )?(?:foi )?(?:deferid|concedid)[oa])"
        rf"(?: pelo inss)?(?: ate(?: o)?(?: dia)? #|{_QUANDO})"),
    ("Prorrogação", "Pedido de prorrogação do benefício.",
        rf"(?:o )?(?:pedido de )?prorrogacao (?:foi )?(?:solicitad|requerid|protocolad|feit)[oa]{_ONDE}|"
        rf"(?:solicitei|requeri|protocolei|(?:foi )?solicitad[oa]) (?:o |a )?(?:pedido de )?prorrogacao(?: do beneficio)?{_ONDE}"),
    ("Indeferimento do INSS", "Pedido indeferido pelo INSS.",
        rf"(?:{_BENEF}|(?:o )?(?:pedido|requerimento)(?: de {_BENEF})?) (?:foi )?(?:indeferid|negad)[oa](?: pelo inss)?{_QUANDO}"
        rf"(?: {_MOTIVO})?|(?:o )?inss (?:indeferiu|negou) {_BENEF}{_QUANDO}"),
    ("Benefício deferido pelo INSS", "Benefício deferido pelo INSS.",
        rf"(?:(?:(?:o )?(?:pedido|requerimento) de )?{_BENEF} (?:foi )?(?:deferid|concedid)[oa]|(?:foi )?(?:deferid|concedid)[oa] {_BENEF}|"
        rf"(?:o )?inss (?:deferiu|concedeu) {_BENEF})(?: pelo inss)?(?: por analise documental)?"
        rf"(?: ate(?: o)?(?: dia)? #| de # (?:a|ate) #| com (?:dcb|cessacao)(?: em| para)? #| (?:por|pelo periodo de) # (?:dias|meses)|{_QUANDO})"),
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
    ("Benefício deferido pelo INSS", re.compile(r"(?:foi )?(?:deferid|concedid)[oa](?: ate(?: o dia)? #| de # (?:a|ate) #|" + _QUANDO + ")")),
    ("Benefício deferido pelo INSS", re.compile(rf"{_BENEF} (?:foi )?implantad[oa](?: com (?:dcb|cessacao)(?: em| para)? #|{_QUANDO})")),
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
    "Benefício prorrogado",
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
_SO_INSS_OU_DITO = {"Benefício deferido pelo INSS": "inss", "Prorrogação": "inss|beneficio", "Benefício prorrogado": "inss",
                    "Indeferimento do INSS": rf"inss|{_BENEF}.* indeferid"}


def _frase(texto):
    """A primeira oração, se a anotação inteira for conhecida; senão, None."""
    if "?" in texto or len(texto) > 400:
        return None
    o, *resto = _oracoes(texto)
    if _DECIDIU.search(o) and any(_SEM_DECISAO.search(x) or _NEGOU.search(o) and re.search(r"\b(?:concessao|hiscre)\b", x) for x in resto):
        return None
    return o if all(_acessoria(x) or _NEGOU.search(o) and _RECORRER.fullmatch(x) for x in resto) else None


def classify(texto, lista=None):
    o = _frase(texto)
    if o is None:
        return None, None
    for tipo, desc, padrao in REGRAS:
        if padrao.fullmatch(o):
            if lista not in (None, "🌻 INSS") and not re.search(_SO_INSS_OU_DITO.get(tipo, ""), o):
                break
            # no processo judicial, quem indeferiu pode ter sido o juiz ou o perito dele
            if tipo == "Indeferimento do INSS" and lista == "👪 Judicial" and "inss" not in o:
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


def _dia(citado, dt, futuro):
    """O dia de "10/01/2027", "10/01", "05/2019" ou "2018"; None se for hora ou protocolo.
    Levanta ValueError no que tem barra e não é data."""
    m = re.fullmatch(r"(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}|\d{2}))?", citado)
    if m:
        ano = int(m[3]) + (2000 if len(m[3]) == 2 else 0) if m[3] else dt.year
        d = datetime.date(ano, int(m[2]), int(m[1]))
        return d.replace(year=ano + 1) if futuro and not m[3] and d < dt else d
    m = re.fullmatch(r"(?:(\d{1,2})/)?((?:19|20)\d\d)", citado)
    if m:
        mes, ano = int(m[1] or dt.month), int(m[2])
        return dt if (ano, mes) == (dt.year, dt.month) else datetime.date(ano, mes, 28)
    if "/" in citado:
        raise ValueError(citado)
    return None


def _data_do_fato(tipo, texto, dt):
    """A data a publicar: a do fato, quando a anotação a traz, ou a da anotação. None se as duas não
    casam: "indeferido em 2018", escrito hoje, é história, e "protocolada em 10/01", escrito em
    dezembro, é plano."""
    primeira, *resto = _oracoes(texto)
    citados, datas = (m.group() for m in _NUMERO.finditer(texto)), []
    futuro = tipo in _FUTURO
    antigo = dt - datetime.timedelta(days=60)
    for i, o in enumerate([primeira, *resto]):
        daqui = [next(citados, "") for _ in range(o.count("#"))]
        seguinte = resto[i] if i < len(resto) else ""
        # "Em 05/01, verificar hiscre": a data é da providência que vem depois da vírgula
        if i == 0 or re.fullmatch(r"(?:em |no dia |dia |o dia )?#(?: (?:as )?#)*", o) and not _PROVIDENCIA.fullmatch(seguinte):
            try:
                datas += [d for d in (_dia(c, dt, futuro) for c in daqui) if d]
            except ValueError:
                return None
        elif not re.fullmatch(r"(?:com )?(?:dib|dip)\b[^#]*#|.*\b(?:nb|beneficio|processo|protocolo)\b[^#]*#", o):
            # "Benefício concedido. DCB em 10/09/2018": a decisão é antiga, e não de hoje
            for c in daqui:
                try:
                    d = _dia(c, dt, False)
                except ValueError:
                    d = None
                if d and d < antigo:
                    return None
    if not datas:
        return dt
    if futuro:
        return dt if min(datas) >= dt else None
    if re.search(r"\bate\b|\bde # a\b|\bdcb\b|\bcessacao\b", primeira):      # "concedido até <data>": a data é o fim
        return dt if max(datas) >= antigo else None
    if min(datas) < antigo or max(datas) > dt:
        return None
    return datas[0] if len(set(datas)) == 1 else dt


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

_AVISO_AOS_PAIS = re.compile(r"\b(?:avisar|avisei|informar|informei) (?:a mãe|a mae|o pai)(?=\s*(?:[.,;!]|$))")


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
    if _INSTRUCAO.match(low) or _TERCEIRO.search(_AVISO_AOS_PAIS.sub("", low)):
        return True
    # nota endereçada a um membro da equipe: "Amanda, ...", "Marcão, ..."
    if re.match(r"^(?!(?i:(in)?deferid|concedid|negad|protocolad|exig|agendad))[A-ZÀ-Ú][a-zà-úA-ZÀ-Ú']+,\s", h.strip()):
        return True
    return False


_PERICIA = r"(?:a |nova )?(pericia(?: medica)?(?: judicial| federal| presencial)?|avaliacao social)"
_P_AGENDADA = re.compile(rf"{_PERICIA} (?:foi )?(?:re)?(?:agendada|marcada|designada){_MARCADO}(?: {_LOCAL})?{_MARCADO}|"
                         rf"(?:foi )?(?:re)?(?:agendada|marcada|designada|agendei|marquei) {_PERICIA}{_MARCADO}(?: {_LOCAL})?")
_P_REALIZADA = re.compile(rf"{_PERICIA} (?:foi )?realizada{_QUANDO}|"
                          rf"(?:(?:o |a )?cliente |el[ea] )?(?:compareceu a|passou (?:na|pela|por)|realizou(?: a)?|fez(?: a)?) {_PERICIA}{_QUANDO}")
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


# ---- o que uma nota posterior retira do que já estava anotado ----
# do que está marcado, qualquer notícia nova: a data que vale é a do evento ligado
_AGENDADO = [(re.compile(r"pericia|agendamento"), "Perícia médica agendada"),
             (re.compile(r"avaliacao social|agendamento"), "Avaliação social agendada"),
             (re.compile(r"\b(pauta|sessao|julgamento)\b"), "Sessão de julgamento agendada")]
_ROTINA = re.compile(r"(ainda |segue |continua )*(sem (alteracao|movimentacao|novidade)|nao houve (alteracao|movimentacao)|em analise)")
_LEMBRETE = re.compile(r"\b(?:instru|relembr|lembr|orient|avis|inform|aguard|ciente|resultado)[^#]*\bpericia$")
# do fato consumado, o desmentido expresso
_ERRATA = re.compile(r"(errata|correcao|retificando|corrigindo|desconsider\w+)\b(?! (monetaria|do cnis|do ppp|de))|"
                     r".*\b((lancei|anotei|lancad[oa]|anotad[oa]) (errad[oa]|por engano|n[oa] (?:ficha|cliente|caso|cartao) errad[oa])|(?:nota|anotacao) (?:e |era )?de outr[oa]\b|desconsider\w+ (a |o )?(anotacao|nota|anterior))")
_NAO = r"nao (?:foi |foram |tinha sido |havia sido )?(?:ainda )?"
_NEGADO = [
    (r"recurso|embargos|inicial|acao|replica|peticao|documentos|prorrogacao|pedido|beneficio|requerimento",
     _NAO + r"(?:protocolad|interpost|apresentad|distribuid|ajuizad|enviad|juntad|solicitad|requerid|opost)",
     re.compile(r"interpost|protocolad|Juntada|Prorrogação")),
    (r"prorrog|nao prorrog", rf"{_NAO}prorrog|prorrogacao (?:foi )?(?:negad|indeferid)|(?:negou|indeferiu) (?:a |o pedido de )?prorrogacao",
     re.compile("Benefício prorrogado")),
    (r"exigencia", _NAO + r"cumpri", re.compile("Exigência")),
    (r"pericia|avaliacao", _NAO + r"(?:realizad|compareceu|passou|houve|ocorreu|aconteceu)", re.compile(r"(?:Perícia|Avaliação).* realizada")),
    (r"beneficio|aposentadoria|auxilio|pensao|bpc|loas|concess", rf"{_NAO}(?:conced|deferi)|\b(?:cancelou|cancelad|cessou|cessad|suspendeu|"
     r"suspens|cortou|cortad|revogad|anulad)", re.compile("deferido pelo INSS|prorrogado")),
]
_EVITAR = re.compile(r"\bnao (?:ser|seja)\b|\bevitar\b|\bse for\b|\bpara nao\b")
# o recurso julgado pode ser o do INSS: o cliente leria a vitória como derrota
_INSS_RECORREU = re.compile(r"\b(inss|autarquia|reu|uniao|procuradoria)\b[^.;]{0,30}\b(recorr|interpo|interpus|apresent|opos|apel|embarg)|"
                            r"\b(recurso|embargos|apelacao)\b[^.;]{0,25} (do|da|pelo|pela) (inss|autarquia|reu|uniao|parte re)\b|contrarrazo")


def _so_lembra(nota):
    """Aviso ou espera da perícia marcada: confirma a data, em vez de mudá-la."""
    oracoes = _oracoes(nota[:400])
    return (len(nota) <= 400 and any(_LEMBRETE.search(o) for o in oracoes)
            and all(_acessoria(o) or re.fullmatch(r"(?:ainda )?aguarda(?:r|ndo) (?:a )?pericia", o) for o in oracoes))


def _retira(nota, vale):
    """Os tipos que a nota derruba: conjunto de nomes e a palavra "tudo" na errata."""
    r = _simples(nota[:2000])
    if _ERRATA.match(r):
        return {"tudo"}
    fora = set() if _ROTINA.match(r) or _so_lembra(nota) else {tipo for assunto, tipo in _AGENDADO if assunto.search(r)}
    for frase in re.split(r"[.;!]\s|\n", nota[:2000]):
        f = _simples(frase)
        for assunto, sinal, tipos in _NEGADO:
            if re.search(rf"\b(?:{assunto})", f) and re.search(sinal, f) and not _EVITAR.search(f):
                fora |= {t for t in vale if tipos.search(t)}
    return fora


# rótulos cujo conteúdo real está na linha seguinte
_LABELS = {
    "último andamento", "ultimo andamento", "houve alteração no recurso",
    "houve alteracao no recurso", "alteração no recurso", "alteracao no recurso",
    "andamento", "último andamento no processo", "movimentação", "movimentacao",
}


_EQUIPE = r"(?:Amanda|Ingrid|Paulo|Marcos|Marcão|Pedro|Ana)"


def anotacao(texto):
    """As linhas do bloco sem o marcador de autor ('A):', 'P):'). Quando a
    primeira linha é só um rótulo ('Último andamento:', 'Houve alteração no
    recurso:'), o evento real está na linha seguinte."""
    linhas = []
    for line in (texto or "").splitlines():
        s = re.sub(r"^\s*\(?[A-Z]{0,2}\)\s*:?\s*", "", line.strip())
        # "Benefício concedido. (P): Amanda, verificar hiscre": a resposta é outra oração, sem o marcador nem o nome
        s = re.sub(rf"\([A-Z]{{1,2}}\)\s*:\s*(?:{_EQUIPE},?\s+)?", ". ", s)
        s = re.sub(rf"(?<=[.!]\s){_EQUIPE}[,:]\s+", "", s)
        if linhas:      # a primeira linha fica inteira: "Amanda, ..." no começo é nota interna
            s = re.sub(rf"^{_EQUIPE}[,:]\s+", "", s)
        if s:
            linhas.append(s)
    corpo = list(itertools.dropwhile(lambda x: x.lower().rstrip(": ").strip() in _LABELS, linhas))
    return "\n".join(corpo or linhas)


def headline(texto):
    """Primeira linha relevante do bloco."""
    return anotacao(texto).partition("\n")[0]


def _fato(nota, lista):
    if is_internal(nota.partition("\n")[0]):
        return None, None      # ruído / nota interna do escritório — não expõe
    return pericia_evento(nota) or classify(nota, lista)


_NUNCA = re.compile(r"(?!)")
_INICIO = {"👪 Judicial": re.compile(r"^(Petição inicial|Ação judicial)"),
           "🖥 Conselho de Recursos": re.compile(r"^Recurso (Ordinário|administrativo|protocolado)")}
_EM_JUIZO = re.compile(r"\b(sentenc|acordao|juiz|juizo|vara|tutela|liminar|turma|processo judicial|trf|jef|replica|contesta|audiencia|impetr|relator|junta\b)|\bpericia judicial|\blaudo pericial|\bacordo homolog|\btransito em julgado|\bsessao de julg")


def em_juizo(nota):
    # a ordem de preparar a inicial ou o recurso prova que ainda não há processo
    return bool(_EM_JUIZO.search(re.sub(r"\b(?:fazer|preparar|elaborar|montar|protocolar) (?:o |a )?(?:peticao inicial|inicial|recurso)[^.;]*", "",
                                        _simples(nota[:2000]))))


def build_timeline(body, lista=None):
    """Retorna lista de eventos canonicos (mais novo primeiro)."""
    notas = [(d, anotacao(t)) for d, t in split_blocks(body)]
    blocos = [(dt, nota, *_fato(nota, lista)) for dt, nota in notas]
    # antes da ação ou do recurso, quem decidiu foi o INSS, ainda que a nota não o diga
    inicio = min((dt for dt, _, tipo, _ in blocos if tipo and _INICIO.get(lista, _NUNCA).search(tipo)), default=None)
    if inicio and not any(dt < inicio and em_juizo(nota) for dt, nota in notas):
        blocos = [(dt, nota, *(_fato(nota, "🌻 INSS") if dt < inicio else (tipo, desc))) for dt, nota, tipo, desc in blocos]
    do_inss = any(_INSS_RECORREU.search(_simples(nota[:2000])) for _, nota, *_ in blocos)
    # vale a data, e não a posição: as notas do To Do do mesmo dia têm todas a mesma hora
    caiu = {}
    for dt, nota, tipo, _ in reversed(blocos):
        for t in _retira(nota, ALTA_CONFIANCA):
            # a remarcação derruba as anteriores, e não a si mesma
            caiu[t] = max(caiu.get(t, datetime.date.min), dt - datetime.timedelta(days=t == tipo))
    eventos, vistos = [], set()
    houve_juizo = any(em_juizo(nota) for _, nota in notas)
    for dt, nota, tipo, desc in blocos:
        # implantar também é cumprir decisão do juiz
        if tipo == "Benefício deferido pelo INSS" and houve_juizo and "implantad" in _simples(nota):
            continue
        if not tipo or dt <= max(caiu.get(t, datetime.date.min) for t in (tipo, "tudo")):
            continue
        if do_inss and tipo.startswith("Acórdão") and "nosso recurso" not in _simples(nota):
            continue
        quando = _data_do_fato(tipo, nota, dt)
        if not quando or (quando, tipo) in vistos:
            continue
        vistos.add((quando, tipo))
        eventos.append({
            "data": quando.isoformat(),
            "data_br": quando.strftime("%d/%m/%Y"),
            "tipo": tipo,
            "descricao": desc,
        })
    return sorted(eventos, key=lambda e: e["data"], reverse=True)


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


# "Aguardando decisão" só quando o escritório declarou etapa anterior a ela, ou quando a nota mais
# recente é o próprio pedido ou recurso; na dúvida, o lugar, sem dizer o que falta
_LOCAL_NEUTRO = {"🌻 INSS": "No INSS", "👪 Judicial": "Na Justiça", "🖥 Conselho de Recursos": "No Conselho de Recursos",
                 "🗓 Tarefas com Prazo": "Com o escritório"}
_ETAPA_DECIDIDA = {"decidido", "julgado", "sentença publicada"} | ETAPAS_POR_FASE["pagamento"]
_DECISAO = re.compile(r"Acórdão|Indeferimento|deferido|prorrogado")
_PEDIDO = {"🌻 INSS": re.compile(r"Pedido protocolado|Exigência cumprida|Prorrogação"),
           "🖥 Conselho de Recursos": re.compile(r"^Recurso (Ordinário|Especial|administrativo|protocolado)|Processo distribuído"),
           "👪 Judicial": re.compile(r"^(Petição|Réplica|Ação|Recurso (inominado|protocolado)|Embargos|Laudo)"),
           "🗓 Tarefas com Prazo": re.compile(r"(?!)")}


def localizacao_for(lista, timeline, etapa=None, body=""):
    decidiu = any(_DECISAO.search(e["tipo"]) for e in timeline)
    topo = split_blocks(body)[:1]
    if topo:
        pediu = _PEDIDO[lista].search(_fato(anotacao(topo[0][1]), lista)[0] or "")
    else:
        pediu = None
    if lista == "🗓 Tarefas com Prazo":
        aguarda = not (timeline and re.search(r"interpost|protocolad", timeline[0]["tipo"]))
    else:
        aguarda = etapa not in _ETAPA_DECIDIDA and (pediu or (etapa and not decidiu))
    if not aguarda:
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
    # a posição na fila é da espera: com o julgamento, deixa de valer
    na_fila = etapa not in _ETAPA_DECIDIDA and not any(e["tipo"].startswith("Acórdão") for e in timeline)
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
        "localizacao": localizacao_for(lista, timeline, etapa, item["body"]),
        "titulo_tarefa": item["nome"],
        "status": status,
        # F120 · campo próprio, para o portal mostrar a SITUAÇÃO ATUAL sempre,
        # e não só quando falta andamento
        "etapa": frase_da_etapa(etapa) or None,
        # F121 · a posição na fila de julgamento do TRF3, com a data da consulta
        "fila": crm.get("fila") if na_fila else None,
        "fila_em": crm.get("fila_em") if na_fila else None,
        "proximo_evento": proximo_evento(pericia),
        "timeline": timeline,
        "notas_publicas": [],
        "links_externos": LINKS[lista],
        "origem": "auto",
    }


def _porque_sai(tipo, data, corpo, lista, vp):
    """A conferência diz por que o marco publicado não volta, sem expor a nota (o log é público)."""
    notas = [anotacao(t) for d, t in split_blocks(corpo) if d.isoformat() == data]
    if not notas:
        return "sem nota do dia no CRM"
    if any(t == tipo for _, t in vp):
        return "mantido com outra data"
    if any(_fato(n, lista)[0] == tipo for n in notas):
        return "data antiga ou nota posterior o retira"
    if any(_fato(n, "🌻 INSS")[0] == tipo for n in notas):
        return "a nota não diz que foi o INSS"
    if any(padrao.fullmatch(_oracoes(n)[0]) for n in notas for t, _, padrao in REGRAS if t == tipo):
        return "outra oração da nota é desconhecida"
    return "a nota não abre pelo fato"


def main():
    meta = json.loads((DATA_DIR / "_meta.json").read_text(encoding="utf-8"))
    salt, iters = meta["salt"], meta["iter"]
    conferir = so_conferir()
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
    tipos = collections.Counter()
    perdidos = collections.Counter()
    agora = datetime.datetime.now().strftime("%d/%m/%Y às %H:%M")

    def ordem(p):
        L = p.get("lista")
        return PRIORIDADE.index(L) if L in PRIORIDADE else 99

    for cpf, procs in by_cpf.items():
        por_lista = {}
        for item in sorted(procs, key=prioridade_do_caso):
            por_lista.setdefault(item["lista"], item)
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
            usadas["sem andamento"] += not p["timeline"]
            tipos.update(e["tipo"] for e in p["timeline"])
            usadas["pericia"] += bool(por_lista[p["lista"]].get("pericia"))
            a = antes.get(p["lista"])
            if not a:
                dif["processo novo na ficha"] += 1
                continue
            va, vp = ({(e["data"], e["tipo"]) for e in x.get("timeline", [])} for x in (a, p))
            dif["situação diferente"] += a.get("status") != p["status"]
            dif["linha do tempo com marco a mais"] += bool(vp - va)
            dif["linha do tempo com marco a menos"] += bool(va - vp)
            dif["linha do tempo que fica vazia"] += bool(va and not vp)
            perdidos.update((tipo, p["lista"], _porque_sai(tipo, data, por_lista[p["lista"]]["body"], p["lista"], vp)) for data, tipo in va - vp)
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
    print(f"processo automático sem andamento reconhecido: {usadas['sem andamento']}")
    for rotulo, n in tipos.most_common():
        print(f"   andamento {rotulo}: {n}")
    for (rotulo, lista, motivo), n in perdidos.most_common():
        print(f"   sai {rotulo} | {lista} | {motivo}: {n}")
    print(f"Fichas ilegiveis (NAO regravadas): {len(ilegiveis)}")
    for erro in ilegiveis:
        print(f"   - {erro}")


if __name__ == "__main__":
    main()
