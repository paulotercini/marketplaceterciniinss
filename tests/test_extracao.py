"""Regressão da extração de andamentos do portal.

Cada teste marcado [BUG] reproduz um defeito REAL já corrigido em produção —
se falhar, o defeito voltou. Rode com: python3 -m pytest tests/ -q
(puro: sem rede, sem tokens, sem tocar docs/portal/data)."""
import datetime, json
import pytest
import sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from portal_common import (_um_bloco, split_blocks, cpf_from_task, dn_from_items, derivar_hash, derivar,
                           gravar_ficha, ler_ficha)
from build_portal_listas import (
    classify, headline, is_internal, build_timeline, pericia_evento,
    ALTA_CONFIANCA, REGRAS, status_line,
)
from build_portal_escritorio import infer_status


# ---------------------------------------------------------------- primitivas

def test_split_blocks_ordena_do_mais_novo():
    body = "01.01.2024 (P): antigo.\n\n15.06.2026 (A): novo.\n"
    blocks = split_blocks(body)
    assert [d.isoformat() for d, _ in blocks] == ["2026-06-15", "2024-01-01"]


def test_split_blocks_ignora_data_invalida():
    assert split_blocks("31.02.2026 (P): não existe.") == []


def test_cpf_do_titulo_e_do_checklist():
    assert cpf_from_task("Fulano de Tal #52998224725", []) == "52998224725"
    assert cpf_from_task("Fulano", [{"displayName": "529.982.247-25"}]) == "52998224725"
    assert cpf_from_task("Fulano #1234", []) is None


def test_derivar_hash_estavel():
    # o app.js deriva a MESMA chave; mudar isso quebra o login de todos os clientes
    assert derivar_hash("00000000000", "01011990", "salt", 1000) == \
           derivar_hash("00000000000", "01011990", "salt", 1000)
    assert len(derivar_hash("00000000000", "01011990", "salt", 1000)) == 32


def test_derivar_vetor_fixo():
    # F122 · vetor conferido contra o derivar() do docs/portal/app.js no Node;
    # mudar qualquer lado sem o outro tranca todos os clientes fora do portal
    h, chave = derivar("00000000000", "01011990", "salt", 1000)
    assert h == derivar_hash("00000000000", "01011990", "salt", 1000) == \
        "66d76c9f264e042ca899711076f8b663"
    assert chave.hex() == "248cfb7057cd9e2078093a2770aaa976c4f724a2884a798937d738605c193a44"


def test_ficha_cifrada_nao_expoe_nada_e_volta_inteira(tmp_path):
    ficha = {"nome": "Fulana de Tal", "processos": [{"lista": "🌻 INSS", "origem": "curado"}]}
    h, chave = derivar("00000000000", "01011990", "salt", 1000)
    path = tmp_path / f"{h}.json"
    gravar_ficha(path, ficha, chave, h)
    bruto = path.read_text(encoding="utf-8")
    assert "Fulana" not in bruto and "INSS" not in bruto and "curado" not in bruto
    assert set(json.loads(bruto)) == {"v", "iv", "ct"}
    assert ler_ficha(path, chave, h) == ficha


def test_ficha_com_chave_errada_nao_se_le(tmp_path):
    # a ficha ilegível levanta erro, para o gerador NÃO regravar por cima dos curados
    h, chave = derivar("00000000000", "01011990", "salt", 1000)
    _, outra = derivar("00000000000", "02011990", "salt", 1000)
    path = tmp_path / f"{h}.json"
    gravar_ficha(path, {"nome": "X", "processos": []}, chave, h)
    with pytest.raises(ValueError):
        ler_ficha(path, outra, h)
    # nem copiada para o endereço de outro cliente (o nome do arquivo é autenticado)
    with pytest.raises(ValueError):
        ler_ficha(path, chave, "0" * 32)


def test_ficha_em_claro_antiga_ainda_se_le(tmp_path):
    h, chave = derivar("00000000000", "01011990", "salt", 1000)
    path = tmp_path / f"{h}.json"
    path.write_text(json.dumps({"nome": "Antiga", "processos": []}), encoding="utf-8")
    assert ler_ficha(path, chave, h)["nome"] == "Antiga"
    assert ler_ficha(tmp_path / "inexistente.json", chave, h) is None


# ------------------------------------------------------------------ classify

def test_bug_reclamacao_nao_e_acao_judicial():
    """[BUG] 'reclamação protocolada' casava a regra 'ação protocolada' por
    substring — cliente via 'Ação judicial protocolada' sem ação existir."""
    assert classify("reclamação protocolada.") == (None, None)
    assert classify("fiz reclamação na ouvidoria.") == (None, None)


def test_indeferido_nao_vira_deferido():
    tipo, _ = classify("benefício indeferido pelo inss.")
    assert tipo == "Indeferimento do INSS"


def test_recursos_especificos_antes_do_generico():
    assert classify("recurso especial interposto.")[0] == "Recurso Especial interposto"
    assert classify("recurso inominado protocolado.")[0] == "Recurso inominado interposto"
    assert classify("recurso protocolado.")[0] == "Recurso protocolado"


def test_tipos_de_regras_sao_exibiveis_ou_suprimidos_conscientemente():
    # todo tipo em REGRAS que NÃO está em ALTA_CONFIANCA é supressão deliberada
    suprimidos = {t for t, _, _ in REGRAS} - ALTA_CONFIANCA
    assert suprimidos == set()


# ------------------------------------------------------------------ headline

def test_bug_headline_classifica_so_o_cabecalho():
    """[BUG] classificar o bloco inteiro fazia narrativa antiga ('indeferido'
    no meio do texto do sistema) virar evento na data errada."""
    body = ("02.01.2023 (A): Não houve alteração no recurso.\n"
            "Alteração da APS Responsável ... o pedido foi indeferido ...\n")
    assert build_timeline(body) == []


def test_headline_resolve_rotulo_para_linha_seguinte():
    texto = "\nÚltimo andamento:\nDistribuído ao Conselheiro Relator - Fulano\n"
    assert headline(texto).startswith("Distribuído ao Conselheiro")


def test_headline_remove_marcador_de_autor():
    assert headline("\nP): Recurso Especial interposto.\n") == "Recurso Especial interposto."


# --------------------------------------------------------------- is_internal

def test_bug_nao_vaza_nota_interna():
    """[BUG] instruções à equipe e itens sensíveis apareciam como andamento."""
    for h in [
        "Amanda, faz reclamação na ouvidoria em razão da demora",
        "Marcão, agenda a perícia judicial, por favor.",
        "agendar perícia até 09/09.",
        "ver resultado da perícia.",
        "senha inválida",
        "fazer reclamação na ouvidoria.",
        "sem alteração.",
        "em análise.",
        "idem.",
    ]:
        assert is_internal(h), h


def test_fato_ocorrido_nao_e_interno():
    for h in [
        "Recurso Especial interposto.",
        "Perícia médica agendada para o dia 12/06/2026 as 10:30h em Matão",
        "Aposentadoria Deferida (carta de concessão em anexo)",
    ]:
        assert not is_internal(h), h


# ------------------------------------------------------------ perícia

def test_pericia_agendada_sem_dia_hora_nem_cidade():
    """F1561 · a data que está na anotação pode ser a do atendimento; a da perícia vem do evento conferido."""
    assert pericia_evento("Perícia médica agendada para o dia 12/06/2026 às 10:30h em Matão") == (
        "Perícia médica agendada", "Perícia médica agendada.")
    assert pericia_evento("Avaliação social agendada para o dia 10/07")[0] == "Avaliação social agendada"


def test_pericia_realizada_com_resultado():
    tipo, desc = pericia_evento("a perícia médica não reconheceu a sua incapacidade para o trabalho")
    assert tipo == "Perícia médica realizada"
    assert "não reconhecida" in desc


@pytest.mark.parametrize("h", [
    "Perícia desmarcada pelo INSS",
    "Perícia cancelada, aguardar nova data",
    "Cliente não compareceu à perícia",
    "Atendimento sobre a perícia de 10/02/2027 14:00 agendado para 05/02/2027 às 09:00",
    "Perícia ainda não foi agendada",
])
def test_bug_pericia_que_nao_houve_nao_e_afirmada(h):
    assert pericia_evento(h) is None


@pytest.mark.parametrize("nota", [
    "⏰ [PRAZO 10/01/2027] Interpor recurso especial",
    "Preparar recurso inominado",
    "Se sair a sentença, interpor recurso inominado",
    "Não cabe recurso especial",
    "Recurso especial a redigir",
    "Avaliar pedido de prorrogação",
    "Mensagem enviada pela IA no WhatsApp em 28/12/2026: o benefício foi deferido",
    "O benefício ainda não foi deferido",
    "Benefício deferido?",
    "Benefício do marido implantado",
    "Prazo de 15 dias concedido",
    "Pedido de tutela indeferido pelo juiz",
])
def test_bug_intencao_duvida_e_terceiro_nao_viram_andamento(nota):
    """[BUG F1561] o nome da peça ou do resultado bastava para o portal afirmar que ela ocorreu."""
    assert build_timeline(f"28.12.2026: {nota}") == []


@pytest.mark.parametrize("nota,tipo", [
    ("(P): Recurso especial interposto", "Recurso Especial interposto"),
    ("Recurso inominado protocolado, aguardando julgamento", "Recurso inominado interposto"),
    ("Protocolei recurso ordinário", "Recurso Ordinário interposto"),
    ("Benefício concedido pelo INSS", "Benefício deferido pelo INSS"),
    ("Acórdão negou provimento ao recurso, não cabe outro", "Acórdão: negou provimento ao recurso"),
    ("Laudo pericial juntado aos autos", "Laudo pericial juntado"),
])
def test_fato_consumado_continua_no_portal(nota, tipo):
    assert [e["tipo"] for e in build_timeline(f"28.12.2026: {nota}")] == [tipo]


@pytest.mark.parametrize("nota", [
    "[DOCUMENTOS] Pedido ao cliente: carta de concessão; RG. Entregar até 10/01/2027.",
    "Juntada: carta de concessão, entregue pela cliente no balcão.",
    "Juntada: laudo pericial, CTPS, entregues pela cliente no balcão.",
    "Solicitada a carta de concessão ao cliente",
    "Recurso ordinário será protocolado amanhã",
    "Recurso ordinário a ser protocolado",
    "Recurso ordinário pronto para ser protocolado",
    "Recurso ordinário solicitado ao Paulo",
    "Minuta de recurso especial solicitada à equipe",
    "Laudo pericial solicitado ao perito",
    "Solicitada procuração para ação judicial",
    "Benefício será implantado em 30 dias",
    "INSS intimado para que o benefício seja implantado",
    "Nenhum benefício concedido",
    "Sem benefício concedido",
    "Benefício sem DCB",
    "Negado provimento ao recurso do INSS, sentença mantida",
    "Deu provimento ao recurso. Recorrente: INSS",
    "INSS interpôs recurso inominado",
    "Embargos de declaração opostos pelo INSS",
    "Contrarrazões ao recurso inominado do INSS protocoladas",
    "Petição apresentada pelo INSS alegando litispendência",
    "Cliente avisou que o benefício foi concedido",
    "Relatou que teve auxílio-doença deferido em 2018",
    "Benefício concedido foi cancelado pelo INSS",
    "Benefício concedido ao filho",
    "Ação trabalhista ajuizada",
    "Sentença improcedente. Pedido indeferido",
    "Benefício concedido pelo juiz",
    "INSS propôs acordo: benefício concedido desde a DER",
    "Pedido de vista deferido",
    "Protocolei o pedido de cópia do processo administrativo",
    "Deu entrada no hospital ontem",
    "Processo retirado da pauta de julgamento",
    "Sessão de julgamento adiada",
    "Se improvido, entrar com recurso especial",
    "Caso negado provimento, interpor recurso especial",
    "Recurso ainda não provido nem julgado",
    "Distribui a inicial",
    "Orientação de perícia realizada",
    "Pré-perícia realizada com o cliente",
    "Cliente compareceu ao escritório para orientação da perícia",
    "Cliente compareceu à perícia mas perito ausente",
    "Perícia agendada sem comparecimento do cliente",
    "Sem perícia agendada",
    "Solicitei reagendamento da perícia",
    "Cliente perdeu a perícia agendada",
    "Perícia será realizada em 10/02/2027",
    "Perícia precisa ser marcada",
    # terceira revisão: o resto da anotação nega, restringe ou muda o dono do fato, ou a data não é a da nota
    "Benefício concedido: não",
    "Benefício concedido, erro do sistema",
    "Benefício concedido. Correção: indeferido",
    "Exigência cumprida, em parte",
    "Perícia realizada, mas o perito não atendeu",
    "Sessão de julgamento agendada. Cancelada",
    "() Deferido (x) Indeferido",
    "Recurso ordinário protocolado (rascunho, não enviado)",
    "Negou provimento ao recurso\nRecorrente: INSS",
    "Negou provimento ao recurso da parte ré",
    "Negou provimento ao recurso, sentença de procedência mantida",
    "Deu provimento ao recurso, em parte",
    "Negou provimento ao recurso (voto do relator), pedido de vista",
    "Recurso inominado protocolado (INSS)",
    "Embargos de declaração opostos\nEmbargante: INSS",
    "Petição de contestação da autarquia protocolada",
    "Requerimento indeferido pela turma",
    "Pedido negado pela magistrada",
    "Benefício implantado por tutela",
    "Benefício concedido, liminar",
    "Deferido: pedido de cópia do processo",
    "Deferido (remarcação da perícia)",
    "Concedido - prazo de 30 dias para cumprir exigência",
    "Indeferido: pedido de cópia",
    "Indeferido por enquanto só o pedido de cópia",
    "Pedido protocolado, cópia do processo administrativo",
    "Requerimento protocolado no INSS - desistência do benefício",
    "Entramos com recurso até 10/01/2027",
    "Protocolamos a inicial dia 10/01/2027",
    "Protocolamos o recurso em janeiro",
    "Requeremos aposentadoria em março",
    "Inicial protocolada até dia 15/01/2027",
    "Exigência cumprida até 10/01/2027",
    "Perícia realizada em 10/02/2027",
    "Benefício indeferido em 2018",
    "Benefício solicitado em 2019",
    "Cliente passou na perícia em 2015",
    "Ação previdenciária ajuizada em 2010",
    "DCB 10/03/2020",
    "Benefício indeferido por engano e depois concedido",
    "Benefício indeferido por erro e já corrigido",
    "Benefício indeferido por falta de carência, mas já corrigido",
    "Perícia agendada em 10/02 não ocorreu",
    "Perícia agendada para 10/02 na verdade não existe",
    "Perícia marcada pelo perito será redesignada",
    "Perícia agendada no processo da filha",
    "Perícia agendada em nome de outro segurado",
    "Perícia agendada na ação trabalhista",
    "Perícia não reconheceu o nexo com o trabalho",
    "Benefício concedido, do filho dela",
    "Benefício concedido (filho)",
    "Aposentadoria deferida, mas é do falecido",
    "Benefício concedido\nErrata: era do filho",
    "Recurso protocolado, no processo da filha",
    "DCB 10/03/2027 (do benefício do filho)",
    "Ação judicial protocolada, trabalhista",
    "Ação ajuizada (divórcio)",
    "Pensão concedida (alimentos)",
    "Sessão de julgamento agendada, Tema 1102 no STF",
    "Petição protocolada, no processo errado",
    "Petição de dilação pra deixar protocolada",
    "Petição de juntada quase protocolada",
    "Petição para ação trabalhista protocolada",
    "Prorrogação solicitada, do prazo da exigência",
    "Prorrogação solicitada (prazo para juntar documentos)",
    "Laudo anexado ao processo (ortopedista particular)",
    "Recurso distribuído ao relator errado e devolvido",
])
@pytest.mark.parametrize("lista", ["🌻 INSS", "👪 Judicial"])
def test_bug_o_que_nao_ocorreu_nao_vira_andamento(nota, lista):
    """[BUG F1561] frases reproduzidas na revisão: o portal afirmava ao cliente fato não ocorrido."""
    assert build_timeline(f"28.12.2026: {nota}", lista) == []


@pytest.mark.parametrize("nota,tipo", [
    ("Benefício indeferido por falta de qualidade de segurado", "Indeferimento do INSS"),
    ("Benefício indeferido por não constatação de incapacidade laborativa", "Indeferimento do INSS"),
    ("Benefício indeferido, prazo de 30 dias para recurso", "Indeferimento do INSS"),
    ("Benefício indeferido pela perícia médica", "Indeferimento do INSS"),
    ("LOAS indeferido", "Indeferimento do INSS"),
    ("Benefício concedido até 10/03/2027.", "Benefício deferido pelo INSS"),
    ("Benefício concedido. Falta calcular honorários", "Benefício deferido pelo INSS"),
    ("Aposentadoria concedida pelo INSS", "Benefício deferido pelo INSS"),
    ("Benefício solicitado", "Pedido protocolado no INSS"),
    ("Solicitei o benefício de auxílio-acidente", "Pedido protocolado no INSS"),
    ("Recurso ordinário protocolado dentro do prazo", "Recurso Ordinário interposto"),
    ("Protocolamos o recurso ordinário", "Recurso Ordinário interposto"),
    ("Interpusemos recurso ordinário", "Recurso Ordinário interposto"),
    ("Apresentei recurso de apelação", "Recurso protocolado"),
    ("Embargos de declaração apresentado", "Embargos de declaração interpostos"),
    ("Exigência cumprida dentro do prazo", "Exigência cumprida"),
    ("Inicial distribuída", "Petição inicial protocolada"),
    ("Distribuí a petição inicial", "Petição inicial protocolada"),
    ("Réplica à contestação protocolada", "Réplica protocolada"),
    ("Foi dado parcial provimento ao recurso", "Acórdão: deu provimento parcial ao recurso"),
    ("Pautado para julgamento em 12/02/2027 14:00", "Sessão de julgamento agendada"),
    ("Incluído em pauta, vai ser julgado em 12/02/2027", "Sessão de julgamento agendada"),
    ("Distribuído ao Conselheiro Relator", "Processo distribuído ao relator"),
    ("Perícia agendada para o dia 12/02/2027 às 10:30min, chegar antes, não esquecer documentos", "Perícia médica agendada"),
    ("Designada perícia médica judicial para o dia 12/02/2027 às 14h", "Perícia médica agendada"),
    ("Perícia médica realizada, avaliação social agendada", "Perícia médica realizada"),
])
def test_frase_do_escritorio_continua_no_portal(nota, tipo):
    assert [e["tipo"] for e in build_timeline(f"28.12.2026: {nota}")] == [tipo]


def test_decisao_escrita_sozinha_so_vale_no_inss():
    for nota, tipo in (("Indeferido", "Indeferimento do INSS"), ("Indeferido: falta de carência (28/12/2026).", "Indeferimento do INSS"),
                       ("Concedido até 10/03/2027", "Benefício deferido pelo INSS")):
        assert [e["tipo"] for e in build_timeline(f"28.12.2026: {nota}", "🌻 INSS")] == [tipo]
        assert build_timeline(f"28.12.2026: {nota}", "👪 Judicial") == []


def test_pericia_desmarcada_retira_a_agendada_anterior():
    body = ("10.12.2026: Perícia desmarcada pelo INSS\n\n05.12.2026: Perícia médica agendada para 10/01/2027\n\n"
            "01.02.2026: Perícia agendada")
    assert build_timeline(body) == []       # na dúvida sobre qual delas caiu, nenhuma fica


@pytest.mark.parametrize("nova,velha", [
    ("Perícia médica cancelada, avaliação social mantida", "Perícia médica agendada para 10/01/2027"),
    ("Perícia médica e avaliação social canceladas pelo INSS", "Avaliação social agendada para 11/01/2027"),
    ("Perícia não será realizada", "Perícia médica agendada para 10/01/2027"),
    ("INSS cancelou o agendamento", "Perícia médica agendada para 10/01/2027"),
    ("Cliente avisado.\nA perícia foi cancelada pelo INSS", "Perícia médica agendada para 10/01/2027"),
    ("Processo retirado de pauta", "Incluído em pauta de julgamento 10/01/2027"),
    ("Errata: o benefício não foi concedido", "Benefício concedido"),
    ("O INSS cancelou o benefício", "Benefício concedido"),
    ("Não haverá perícia", "Perícia médica agendada para 10/01/2027"),
    ("INSS dispensou a perícia", "Perícia médica agendada para 10/01/2027"),
    ("Não haverá sessão de julgamento", "Sessão de julgamento agendada para 20/01/2027"),
    ("Benefício foi indeferido, lancei errado", "Benefício concedido"),
    ("Conferi: não concedeu o benefício", "Benefício concedido"),
    ("Concessão anulada", "Benefício concedido"),
    ("Errata: o recurso não foi protocolado", "Recurso ordinário protocolado"),
    ("O recurso ainda não foi protocolado", "Recurso ordinário protocolado"),
    ("Exigência não foi cumprida, faltou documento", "Exigência cumprida"),
    ("Cliente não compareceu à perícia", "Perícia médica realizada"),
    ("Errata: o benefício foi concedido, não indeferido", "Benefício indeferido"),
])
def test_nota_posterior_derruba_o_fato_superado(nova, velha):
    repetida = f"20.12.2026: {velha}\n15.12.2026: {velha}"
    assert build_timeline(repetida, "🌻 INSS")
    assert build_timeline(f"28.12.2026: {nova}\n{repetida}", "🌻 INSS") == []
    # as notas do To Do do mesmo dia têm a mesma hora: a ordem entre elas não decide
    assert build_timeline(f"20.12.2026: {velha}\n20.12.2026: {nova}", "🌻 INSS") == []


@pytest.mark.parametrize("rotina,fato", [
    ("O benefício ainda não foi implantado, aguardar", "Benefício concedido até 10/03/2027"),
    ("Pedir prorrogação para o benefício não ser cessado", "Benefício concedido até 10/03/2027"),
    ("Não houve alteração no recurso, aguardando julgamento", "Sessão de julgamento agendada para 20/01/2027"),
    ("Correção monetária a calcular", "Benefício concedido até 10/03/2027"),
])
def test_nota_de_rotina_nao_derruba_o_fato(rotina, fato):
    assert len(build_timeline(f"28.12.2026: {rotina}\n10.12.2026: {fato}", "🌻 INSS")) == 1


def test_remarcacao_vale_e_retira_a_anterior():
    corpo = "28.12.2026: Perícia remarcada para 10/02/2027\n20.12.2026: Perícia médica agendada para 10/01/2027"
    assert [e["data_br"] for e in build_timeline(corpo)] == ["28/12/2026"]


@pytest.mark.parametrize("nota,data", [
    ("Benefício indeferido (10/03/2019)", None), ("Benefício indeferido - 10/03/2019", None),
    ("Benefício concedido (2018)", None), ("Benefício indeferido em 05/2019", None),
    ("Perícia médica realizada em 08/2023", None), ("Recurso ordinário protocolado: 10/01/2027", None),
    ("Protocolamos a inicial em 01/2027", None), ("Perícia médica agendada: 10/03/2024", None),
    ("Benefício indeferido em 10/11/2026", "10/11/2026"), ("Aposentadoria deferida em 15/12/2026", "15/12/2026"),
    ("Benefício concedido de 01/12/2026 até 10/03/2027", "28/12/2026"),
    ("Benefício indeferido. Prazo para recurso até 27/01/2027", "28/12/2026"),
    ("Exigência cumprida. Protocolo nº 123456789", "28/12/2026"),
])
def test_a_data_publicada_e_a_do_fato(nota, data):
    assert [e["data_br"] for e in build_timeline(f"28.12.2026: {nota}", "🌻 INSS")] == ([data] if data else [])


def test_recurso_do_inss_julgado_nao_se_mostra_como_do_cliente():
    antes = "\n01.10.2026: INSS interpôs recurso inominado"
    assert build_timeline("28.12.2026: Negou provimento ao recurso" + antes, "👪 Judicial") == []
    assert build_timeline("28.12.2026: Negou provimento ao nosso recurso" + antes, "👪 Judicial")
    assert build_timeline("28.12.2026: Negou provimento ao recurso\n01.10.2026: Recurso protocolado no INSS", "👪 Judicial")


@pytest.mark.parametrize("nota", ["(mãe) Benefício concedido", "Benefício indeferido\n(mãe)", "Recurso ordinário protocolado\n(não)",
                                  "Negou provimento ao recurso\n(réu)"])
def test_parentese_que_nao_e_inicial_da_equipe_conta(nota):
    assert build_timeline(f"28.12.2026: {nota}", "🌻 INSS") == []


@pytest.mark.parametrize("nota", ["Benefício concedido. Cliente avisado", "Indeferido, fazer recurso administrativo",
                                  "Deferido, carta de concessão em anexo", "Recurso ordinário protocolado, aguardar julgamento",
                                  "Laudo pericial juntado", "Ação distribuída no JEF de Catanduva",
                                  "Inicial distribuída. Processo nº 5001234-00.2026.4.03.6314"])
def test_frase_comum_do_escritorio_nao_se_perde(nota):
    assert len(build_timeline(f"28.12.2026: {nota}", "🌻 INSS")) == 1


def test_no_judicial_a_negativa_precisa_dizer_que_e_do_inss():
    assert build_timeline("28.12.2026: Aposentadoria negada", "👪 Judicial") == []
    assert build_timeline("28.12.2026: Benefício negado", "🖥 Conselho de Recursos") == []
    assert build_timeline("28.12.2026: Benefício indeferido pelo INSS", "👪 Judicial")


def test_fora_do_inss_a_concessao_precisa_dizer_que_e_do_inss():
    for lista in ("👪 Judicial", "🖥 Conselho de Recursos"):
        assert build_timeline("28.12.2026: Benefício concedido", lista) == []
        assert build_timeline("28.12.2026: Benefício concedido pelo INSS", lista)
    assert build_timeline("28.12.2026: Processo distribuído ao relator", "👪 Judicial") == []


@pytest.mark.parametrize("cauda", [" (P): Ok", ". Verificar em 12/01/2027", "\nNúmero processo 5000000-00.2026.4.03.6314",
                                   ". Fazer recurso administrativo", " 28/12/2026"])
def test_rotina_depois_do_fato_nao_o_esconde(cauda):
    assert len(build_timeline(f"28.12.2026: Benefício indeferido{cauda}", "🌻 INSS")) == 1


def test_anotacao_anormal_nao_trava():
    import time
    t = time.time()
    build_timeline("28.12.2026: " + "1" * 20000 + "x" + "\n" * 20000 + "x")
    infer_status("28.12.2026: " + "1" * 20000 + "x")
    assert time.time() - t < 5


def test_imperativo_de_pericia_nao_vira_evento():
    # 'agendar perícia' é instrução interna; is_internal barra antes
    body = "01.06.2026 (P): Necessário agendar perícia.\n"
    assert build_timeline(body) == []


# ------------------------------------------------------- infer_status (Escritório)

def test_bug_rosangela_nota_recente_decide():
    """[BUG] gatilhos de notas ANTIGAS ('vai trazer', 'comprovante') marcavam
    'Aguardando documento do cliente' num caso cuja nota atual diz que a
    petição está pronta — o cliente via culpa que não era dele."""
    body = ("21.06.2026 (C): inicial concluída, pronto para distribuir. "
            "Falta só revisão/assinatura do Paulo.\n\n"
            "01.02.2025 (P): cliente irá trazer comprovante de endereço.\n")
    assert infer_status(body) == "Em elaboração de petição pelo escritório"


def test_trouxe_nao_significa_aguardando():
    # [BUG] 'trouxe' (já entregue) estava na lista de pendência do cliente
    body = "10.06.2026 (P): Cliente trouxe os documentos, seguir com o pedido.\n"
    assert infer_status(body) != "Aguardando documento/providência do cliente"


def test_pendencia_real_do_cliente_e_detectada():
    body = "10.06.2026 (C): Aguardando o cliente retornar com o relatório médico.\n"
    assert infer_status(body) == "Aguardando documento/providência do cliente"


@pytest.mark.parametrize("nota", [
    "Cliente trouxe tudo; não falta documento",
    "Falta documento do INSS (cópia do PA)",
    "Aguardando documentos da empresa (PPP)",
    "Mensagem enviada pela IA no WhatsApp em 28/12/2026: falta documento",
    "Não vou fazer petição inicial, caso sem direito",
    "Cliente desistiu da petição inicial",
    "Petição inicial distribuída em 2023, extinta",
    "WhatsApp: cliente enviou os documentos\n20.12.2026: Aguardando documentos do cliente",
    "Aguardando documentos do cliente\n28.12.2026: Cliente trouxe os documentos",
    "Aguardando documentos",
    "Cliente ficou de trazer o PPP e já trouxe",
    "Cliente ficou de trazer o RG, trouxe hoje",
    "Aguardando documento chegou, seguir",
    "Falta documento? Não, está completo",
    "Falta documento nenhum",
    "Verificar se falta documento",
    "Se falta documento, avisar",
    "Aguardando documentos do ex-empregador",
    "Aguardando documentos do sindicato",
    "Aguardando documentos, INSS ficou de enviar o PA",
    "Empresa ficou de trazer o PPP",
    "Escritório deve enviar o documento ao cliente",
    "Inicial pronta e protocolada hoje",
    "Em vez de fazer a inicial, arquivar",
    "Aguardando assinatura da procuração pelo cliente",
    "Laudo em elaboração pelo perito",
    "Cliente trouxe o RG, documentação completa\n28.12.2026: Aguardando o cliente trazer o RG",
])
def test_bug_situacao_do_escritorio_na_duvida_e_neutra(nota):
    assert infer_status(f"28.12.2026: {nota}") == "Em análise pelo escritório"


def test_sem_gatilho_cai_no_neutro():
    assert infer_status("10.06.2026 (P): Caso revisado.\n") == "Em análise pelo escritório"


# ------------------------------------------------------------ timeline integrada

def test_timeline_jose_roberto_caso_real():
    body = ("05.07.2025 (P): Interpus Recurso Especial à CAJ.\n\n"
            "22.06.2025 (A): Sessão de julgamento agendada.\n\n"
            "06.04.2025 (P): manifestar.\n\n"
            "02.01.2023 (A): Não houve alteração no recurso.\nfoi indeferido...\n\n"
            "06.12.2021 (A): Aposentadoria Deferida (carta de concessão em anexo)\n")
    tl = [(e["data_br"], e["tipo"]) for e in build_timeline(body)]
    assert tl == [
        ("05/07/2025", "Recurso Especial interposto"),
        ("22/06/2025", "Sessão de julgamento agendada"),
        ("06/12/2021", "Benefício deferido pelo INSS"),
    ]


def test_status_usa_descricao_completa():
    tl = build_timeline("05.07.2025 (P): Interpus Recurso Especial à CAJ.\n")
    s = status_line(tl, None)
    assert s.startswith("Última atualização em 05/07/2025")


def test_dedup_mesmo_tipo_mesma_data():
    body = ("10.06.2026 (P): Prorrogação solicitada.\n\n"
            "10.06.2026 (A): Pedido de prorrogação feito.\n")
    assert len(build_timeline(body)) == 1


# ------------------------------------------------- F120 · a etapa no portal
# A etapa que o escritorio DECLARA no CRM passa a ser a frase que o cliente le.
# Tres regras: ela vence a deducao do ultimo comentario, ela NAO vence a
# pericia marcada (que traz data e hora), e etapa escrita a mao nao e publicada.

def test_etapa_do_crm_vence_a_frase_deduzida():
    from build_portal_listas import montar_processo_safe
    body = "10.09.2026 (P): Recurso ordinário protocolado.\n"
    item = {"lista": "🌻 INSS", "nome": "Fulano", "body": body}
    sem = montar_processo_safe(item)
    com = montar_processo_safe({**item, "crm": {"etapa": "aguardando análise"}})
    assert sem["status"].startswith("Última atualização")
    assert com["status"] == "Aguardando análise"


def test_pericia_ligada_vence_a_etapa():
    from build_portal_listas import montar_processo_safe
    item = {"lista": "🌻 INSS", "nome": "Fulano", "body": "", "crm": {"etapa": "aguardando análise"},
            "pericia": (datetime.datetime(2027, 2, 10, 9, 20), "Perícia")}
    assert montar_processo_safe(item)["status"] == "Perícia médica marcada para 10/02/2027 às 09:20"


def test_caso_sem_marco_e_sem_etapa_mantem_a_frase_neutra():
    from build_portal_listas import montar_processo_safe
    item = {"lista": "🌻 INSS", "nome": "Fulano", "body": "10.09.2026 (P): Amanda, ligar para o cliente.\n"}
    assert montar_processo_safe(item)["status"] == "Em acompanhamento pelo escritório"


def test_etapa_escrita_a_mao_nao_vai_para_o_portal(monkeypatch):
    """[PRIVACIDADE] so o catalogo e publicavel: texto livre fica no CRM."""
    import portal_common as pc
    _falso_supa(pc, monkeypatch, [{"id": "c1", "cpf": "111.111.111-11"}, {"id": "c2", "cpf": "22222222222"}], [
            {"cliente_id": "c1", "etapa": "aguardando perícia", "fase": "inss",
             "mover_para": "🌻 INSS", "origem_lista": None},
            {"cliente_id": "c2", "etapa": "cliente sumiu, cobrar honorário", "fase": "inss",
             "mover_para": "🌻 INSS", "origem_lista": None},
        ])
    assert _portal(pc) == {("11111111111", "🌻 INSS"): {"etapa": "aguardando perícia"},
                           ("22222222222", "🌻 INSS"): {}}


def test_processo_do_portal_carrega_o_campo_etapa():
    """[F120] o portal precisa do campo proprio: e ele que vira a SITUACAO ATUAL,
    mostrada SEMPRE, e nao so quando falta andamento."""
    from build_portal_listas import montar_processo_safe
    item = {"lista": "🌻 INSS", "nome": "Fulano",
            "body": "10.09.2026 (P): Recurso ordinário protocolado.\n"}
    com = montar_processo_safe({**item, "crm": {"etapa": "em exigência"}})
    sem = montar_processo_safe(item)
    assert com["etapa"] == "Em exigência" and sem["etapa"] is None


# ---------------------------------------------- [F121] a fila do TRF3 no portal

def _falso_supa(pc, monkeypatch, clientes, casos):
    monkeypatch.setenv("SUPABASE_URL", "https://exemplo.supabase.co")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "chave")
    tabelas = {"clientes": clientes, "casos": [{"id": f"k{i}", **k} for i, k in enumerate(casos)]}
    monkeypatch.setattr(pc, "_supa_pagina", lambda url, chave, caminho, pagina=1000:
                        tabelas.get(caminho.split("/v1/")[1].split("?")[0], []))


def _portal(pc):
    return {(c["cpf"], c["lista"]): c["crm"] for c in pc.coletar_crm()[1]}


def test_fila_do_trf3_vai_ao_portal_com_a_data_da_consulta(monkeypatch):
    import portal_common as pc
    _falso_supa(pc, monkeypatch,
                [{"id": "c1", "cpf": "11111111111"}],
                [{"cliente_id": "c1", "etapa": "aguardando sentença", "fase": "judicial",
                  "mover_para": "👪 Judicial", "origem_lista": None,
                  "trf3": {"ordem": 60, "total": 944, "orgao": "Gab. 37 Des. Fed. Fulano",
                           "consultado_em": "2026-09-18"}}])
    assert _portal(pc) == {("11111111111", "👪 Judicial"): {
        "etapa": "aguardando sentença", "fila": "60º de 944", "fila_em": "18/09/2026"}}


def test_fila_so_sai_quando_o_caso_esta_no_judicial(monkeypatch):
    """O dado do painel pode ficar gravado de uma fase anterior. Dizer ao
    cliente que ele está na fila quando o caso já saiu de lá é mentira."""
    import portal_common as pc
    _falso_supa(pc, monkeypatch,
                [{"id": "c1", "cpf": "11111111111"}],
                [{"cliente_id": "c1", "etapa": "decidido", "fase": "inss",
                  "mover_para": "🌻 INSS", "origem_lista": None,
                  "trf3": {"ordem": 60, "total": 944, "orgao": "Gab. 37 Des. Fed. Fulano"}}])
    assert _portal(pc) == {("11111111111", "🌻 INSS"): {"etapa": "decidido"}}


def test_fila_de_primeiro_grau_tambem_vai_ao_cliente(monkeypatch):
    """O painel cobre a 3ª Região inteira. A fila da vara de JEF é fila de
    julgamento daquele órgão, e o cliente do primeiro grau pergunta o mesmo."""
    import portal_common as pc
    _falso_supa(pc, monkeypatch,
                [{"id": "c1", "cpf": "11111111111"}],
                [{"cliente_id": "c1", "etapa": "aguardando sentença", "fase": "judicial",
                  "mover_para": "👪 Judicial", "origem_lista": None,
                  "trf3": {"ordem": 118, "total": 1221, "grau": 1,
                           "orgao": "01ª VF Previd. com JEF Cível e Previd. de Catanduva"}}])
    assert _portal(pc) == {("11111111111", "👪 Judicial"): {
        "etapa": "aguardando sentença", "fila": "118º de 1221"}}


def test_fila_sai_mesmo_sem_etapa_declarada(monkeypatch):
    """A posição vem do tribunal, não depende de o escritório ter declarado nada."""
    import portal_common as pc
    _falso_supa(pc, monkeypatch,
                [{"id": "c1", "cpf": "11111111111"}],
                [{"cliente_id": "c1", "etapa": None, "fase": "judicial",
                  "mover_para": "👪 Judicial", "origem_lista": None,
                  "trf3": {"ordem": 7, "orgao": "Gab. 12 Des. Fed. Fulano"}}])
    assert _portal(pc) == {("11111111111", "👪 Judicial"): {"fila": "7º"}}


def test_processo_do_portal_carrega_a_fila():
    from build_portal_listas import montar_processo_safe
    item = {"lista": "👪 Judicial", "nome": "Fulano",
            "body": "10.09.2026 (P): Ação distribuída.\n"}
    p = montar_processo_safe({**item, "crm": {"etapa": "aguardando sentença", "fila": "60º de 944",
                                              "fila_em": "18/09/2026"}})
    assert p["fila"] == "60º de 944" and p["fila_em"] == "18/09/2026"
    assert montar_processo_safe(item)["fila"] is None


# ------------------------------- [BUG 19.09.2026] cp1252 zerou duas fichas
# `write_text` sem encoding usa cp1252 no Windows, estoura no 🌻 do nome da
# lista e deixa a ficha do cliente com ZERO byte, porque o arquivo já foi
# aberto (e esvaziado) antes da falha. Correção: encoding explícito + escrita
# atômica por arquivo temporário.

def test_gravar_json_escreve_utf8_com_emoji_e_acento(tmp_path):
    from portal_common import gravar_json
    alvo = tmp_path / "ficha.json"
    gravar_json(alvo, {"lista": "🌻 INSS", "nome": "José Antônio", "etapa": "Aguardando perícia"})
    lido = json.loads(alvo.read_text(encoding="utf-8"))
    assert lido["lista"] == "🌻 INSS" and lido["etapa"] == "Aguardando perícia"


def test_gravar_json_nunca_escreve_no_encoding_do_sistema(tmp_path, monkeypatch):
    """[BUG] se alguem tirar o encoding="utf-8", este teste cai."""
    import pathlib
    vistos = []
    original = pathlib.Path.write_text

    def espiao(self, data, encoding=None, *a, **kw):
        vistos.append(encoding)
        return original(self, data, encoding=encoding, *a, **kw)

    monkeypatch.setattr(pathlib.Path, "write_text", espiao)
    from portal_common import gravar_json
    gravar_json(tmp_path / "f.json", {"lista": "🙋 Escritório"})
    assert vistos == ["utf-8"]


def test_falha_no_meio_da_escrita_nao_destroi_a_ficha_publicada(tmp_path):
    """[BUG] o arquivo bom so e substituido quando a escrita terminou inteira."""
    from portal_common import gravar_json
    alvo = tmp_path / "ficha.json"
    alvo.write_text('{"nome": "ficha boa"}', encoding="utf-8")
    try:
        gravar_json(alvo, {"impossivel": {1, 2, 3}})   # set nao vira JSON
    except TypeError:
        pass
    assert json.loads(alvo.read_text(encoding="utf-8"))["nome"] == "ficha boa"
    assert alvo.stat().st_size > 0


@pytest.mark.parametrize("nota", [
    "Benefício concedido até 10/03/2027. Verificar hiscre.",
    "Benefício concedido até 10/03/2027. Em 05/01/2027 verificar hiscre e avisar o cliente.",
    "Benefício concedido até 10/03/2027. (P): Amanda, solicitar prorrogação a partir de 23/02/2027",
    "Benefício concedido até 10/03/2027 (comunicado em anexo). Hiscre ainda não está disponível",
    "Benefício concedido - cessação em 10/03/2027. Já foi avisada!",
    "Benefício concedido. Verificar se disponibilizou o hiscre e agendar atendimento.",
    "Benefício concedido. RMI R$ 1.518,00",
    "Benefício concedido de 01/12/2026 a 10/03/2027. Mas deixei anotado no dia 20/02/2027 para relembrar",
    "Benefício concedido por análise documental até 10/03/2027",
    "Benefício implantado. Ingrid, agenda atendimento",
])
def test_a_providencia_na_mesma_nota_nao_esconde_a_decisao(nota):
    assert [e["tipo"] for e in build_timeline(f"28.12.2026: {nota}", "🌻 INSS")] == ["Benefício deferido pelo INSS"]


@pytest.mark.parametrize("nota", [
    "Benefício concedido. Verificar se foi concedido mesmo", "Benefício concedido. Verificar por que foi cancelado",
    "Benefício concedido. (P): Amanda, não foi", "Benefício concedido. Verificar se é da esposa",
    "Benefício concedido. Avisar a cliente de que foi engano", "Benefício concedido. Já avisei que cessou",
    "Benefício concedido. Cancelamento já informado", "Benefício concedido. Informar que o juiz revogou",
    "Benefício concedido. (P): Indeferido, fazer recurso",
    "Benefício concedido. Fazer o pedido, ainda não protocolado", "Benefício concedido em anexo da mãe",
])
def test_a_duvida_na_mesma_nota_esconde_a_decisao(nota):
    assert build_timeline(f"28.12.2026: {nota}", "🌻 INSS") == []


@pytest.mark.parametrize("nota", ["Petição inicial protocolada. Deixar pronto para distribuir", "Recurso protocolado. Aguardar para protocolar",
                                  "Perícia médica agendada para 10/01/2027. Pedir para remarcar"])
def test_a_ordem_de_praticar_o_ato_desmente_o_ato(nota):
    assert build_timeline(f"28.12.2026: {nota}", "👪 Judicial") == []


def test_beneficio_prorrogado_e_decisao_do_inss():
    corpo = "28.12.2026: Benefício prorrogado até 10/03/2027"
    assert [e["tipo"] for e in build_timeline(corpo, "🌻 INSS")] == ["Benefício prorrogado"]
    assert build_timeline(corpo, "👪 Judicial") == []


def test_lembrete_da_pericia_confirma_a_marcada():
    marcada = "\n10.12.2026: Perícia médica agendada para 10/01/2027"
    assert build_timeline("28.12.2026: Foi instruído sobre a perícia" + marcada)
    assert build_timeline("28.12.2026: Instruí sobre a perícia, que foi desmarcada" + marcada) == []
    assert build_timeline("28.12.2026: Orientei sobre a nova data da perícia" + marcada) == []


def test_a_negativa_anterior_a_acao_e_do_inss():
    corpo = "20.12.2026: Benefício negado\n10.12.2026: Petição inicial protocolada\n01.11.2026: Benefício indeferido. Fazer inicial"
    assert [e["tipo"] for e in build_timeline(corpo, "👪 Judicial")] == ["Petição inicial protocolada", "Indeferimento do INSS"]
    assert len(build_timeline(corpo + "\n01.10.2026: Sentença publicada", "👪 Judicial")) == 1


I, J, C = "🌻 INSS", "👪 Judicial", "🖥 Conselho de Recursos"


# frases achadas na revisão de 29.12: a nota inteira nega, adia ou é de outra pessoa
@pytest.mark.parametrize("lista, nota", [
    (I, "Benefício implantado\n10.12.2026: Sentença procedente"),
    (I, "Benefício implantado. Avisar que foi por ordem judicial"),
    (J, "Recurso não provido. Avisar a cliente que ganhamos"),
    (I, "Benefício concedido. Cliente foi informada pelo 135 que ainda está em análise"),
    (I, "Benefício concedido. Ver com INSS pois está em exigência"),
    (I, "Benefício concedido. Aguardar a conclusão da análise pelo INSS"),
    (I, "Benefício concedido. Orientar que foi recusado"),
    (I, "Benefício indeferido. Avisar que o INSS reconsiderou"),
    (I, "BPC concedido. Avisar que saiu o do filho"),
    (I, "Benefício concedido. Verificar NB da filha"),
    (I, "Benefício concedido - cessação em 10/09/2018. Verificar hiscre"),
    (I, "Benefício concedido. DIB 10/03/2018 e DCB 10/09/2018"),
    (I, "Benefício concedido (de 10/03/2018 a 10/09/2018)"),
    (I, "Benefício concedido. Já foi avisada em 15/05/2025"),
    (I, "DCB em 10/01/2027. Avisar que prorrogou até 10/06/2027"),
    (I, "INSS negou a prorrogação\n27.12.2026: Benefício prorrogado"),
    (I, "Não prorrogou\n27.12.2026: Benefício prorrogado"),
    (I, "Benefício não foi prorrogado\n27.12.2026: Benefício prorrogado"),
    (I, "Perícia médica realizada. Já avisei que o perito faltou e vai ter que voltar"),
    (J, "Sessão de julgamento agendada para 10/01/2027. Avisar que foi retirado de pauta"),
    (I, "Recurso administrativo protocolado. Aguardar procuração assinada para dar entrada"),
    (I, "Lancei na ficha errada\n27.12.2026: Benefício concedido"),
    (I, "B31 concedido em 2018"),
    (I, "Benefício (B31) da mãe concedido"),
    (I, "Pedido de prorrogação deferido até 10/03/2019"),
    (I, "INSS concedeu o benefício por engano"),
    (I, "Avisada que a perícia mudou para 15/01/2027\n10.12.2026: Perícia médica agendada para 10/01/2027"),
    (I, "Cliente avisou que faltou à perícia\n10.12.2026: Perícia médica agendada para 10/01/2027"),
    (I, "Benefício concedido. Recusa já informada"),
    (I, "Cliente fez perícia em 2018"),
    ("🌻 INSS", "Benefício concedido. Aguardar concessão"),
    ("🌻 INSS", "Benefício concedido. Aguardar o resultado"),
    ("🌻 INSS", "Benefício concedido. Solicitar o benefício"),
    ("🌻 INSS", "Benefício indeferido. Avisar concessão"),
])
def test_nota_que_nao_sustenta_o_fato_nada_publica(lista, nota):
    assert build_timeline(f"28.12.2026: {nota}", lista) == []


# e as formas usuais de registrar o fato, que a regra estreita deixava de fora
@pytest.mark.parametrize("lista, nota", [
    (I, "Benefício concedido até 10/03/2027.\n(P): Amanda, verificar hiscre"),
    (I, "Benefício concedido\nAmanda, verificar hiscre"),
    (I, "Benefício concedido. DIB: 01/12/2026. RMI: R$ 1.518,00"),
    (I, "Benefício concedido - DCB: 10/03/2027"),
    (I, "Benefício concedido. NB: 31/123.456.789-0"),
    (I, "Benefício indeferido. Protocolar recurso"),
    (I, "Benefício indeferido. Entrar com ação judicial"),
    (I, "Benefício indeferido. Verificar se cabe recurso"),
    (I, "Benefício concedido. Em 05/01/2027, verificar hiscre"),
    (I, "Perícia agendada para 10/01/2027 às 14h30"),
    (J, "Réplica protocolada. Aguardar sentença"),
    (I, "B31 concedido até 10/03/2027"),
    (I, "Auxílio-doença (B31) concedido até 10/03/2027"),
    (I, "INSS concedeu o benefício"),
    (I, "Concedido o benefício"),
    (I, "Benefício concedido até dia 10/03/2027"),
    (I, "Benefício concedido com cessação em 10/03/2027"),
    (I, "Benefício concedido por 90 dias"),
    (I, "Prorrogação deferida até 10/03/2027"),
    (C, "14ª Junta deu provimento ao recurso"),
    (C, "14ª JR negou provimento ao recurso"),
    (C, "Recurso conhecido e provido"),
    (I, "Avisei a cliente da perícia\n10.12.2026: Perícia médica agendada para 10/01/2027"),
    (I, "Aguardando perícia\n10.12.2026: Perícia médica agendada para 10/01/2027"),
    (I, "Benefício concedido. Agendei atendimento para 05/01/2027"),
    (I, "BPC concedido. Avisar a mãe"),
    (I, "Benefício concedido até 10/03/2027. Avisar a cliente da data da cessação"),
    (I, "Cliente passou por perícia"),
    (I, "Benefício concedido ✅"),
    (I, "- Benefício concedido"),
    (I, "Benefício concedido até 10/03/2027. Maria já avisada"),
])
def test_formas_usuais_de_registrar_o_fato(lista, nota):
    assert build_timeline(f"28.12.2026: {nota}", lista)


def test_antes_da_inicial_a_decisao_e_do_inss_salvo_juizo_anterior():
    def tipos(decisao, antes):
        return [e["tipo"] for e in build_timeline(
            f"20.12.2026: Petição inicial protocolada\n01.11.2026: {decisao}\n01.10.2026: {antes}", J)]
    assert "Indeferimento do INSS" in tipos("Indeferido. Fazer inicial no JEF", "Ok")
    assert "Benefício deferido pelo INSS" not in tipos("Benefício concedido", "Perícia judicial realizada")


# formas colhidas das anotações do CRM, com data e número trocados
@pytest.mark.parametrize("nota", [
    "Beneficio concedido. verificar hiscre desde novembro de 2026.",
    "Beneficio concedido de 01/12/2026 a 10/03/2027. verificar hiscre.",
    "Beneficio concedido, previsao de pagamento dia 10/01/2027 e 11/02/2027 de maio (docs em anexo). sim, ja comuniquei o cliente",
    "Beneficio concedido - rmi r$1.518,00. hiscre nao esta disponivel. (P): ok, verificar o hiscre e agendar atendimento.",
    "Beneficio concedido! (P): concedido ate 10/03/2027.",
    "Beneficio concedido por analise documental ate 10/03/2027. podera ser solicitado novo beneficio em 10/04/2027.",
    "Beneficio concedido. verificar hiscre e agendar atendimento.",
    "Beneficio concedido ate 10/03/2027. fazer prorrogacao no dia 25/02/2027 e tambem verificar o hiscre.",
    "Beneficio concedido ate 10/03/2027. (P): ok, avisa ela sobre a concessao e da necessidade de conseguir novo relatorio medico proximo a metade do mes de julho.",
    "Beneficio foi concedido.",
    "Protocolo 123456 - beneficio deferido - mantido ate 10/03/2027. senhor ja foi informado.",
    "Beneficio implantado. verificar hiscre.",
    "Beneficio concedido, hiscre anexado nb:123456789",
    "Concedido, porem nao ha hiscre disponivel. (P): beneficio concedido ate 10/03/2027.",
    "Beneficio foi implantado. verificar hiscre. Ingrid, agenda atendimento.",
    "Beneficio concedido, mas falta carta de concessao e hiscre. verificar em 10/01/2027.",
    "Beneficio concedido. verificar.",
    "Beneficio concedido - data de cessacao: 10/03/2027. ela ja foi informada. (P): ok, verificar se disponibilizou o hiscre.",
    "Beneficio concedido ate 10/03/2027. agendei a data de 20/02/2027 para verificarmos o procedimento para prorrogacao.",
    "Beneficio concedido ate 10/03/2027. solicitar prorrogacao a partir do dia 20/02/2027. verificar hiscre e avisar o cliente da concessao.",
    "Aposentadoria concedida. verificar hiscre.",
    "Beneficio concedido. verificar o hiscre. se ja tiver disponivel o hiscre pode agendar atendimento.",
    "Beneficio implantado. baixar o hiscre e a carta de concessao em 10/01/2027.",
    "Beneficio concedido. valor r$ 1.518,00. preciso conferir.",
    "Beneficio concedido. verificar hiscre em 10/01/2027.",
    "Beneficio implantado - hiscre e carta de concessao em anexo. --------------------------- historico: ---------------------------",
    "Beneficio concedido - extrato de pagamento disponivel ____________________________________________________",
    "Aposentadoria concedida (carta de concessao em anexo). hiscre ainda nao disponivel. (P): ok",
    "Beneficio concedido, numero do beneficio: 123456789 (P): ok. data de cessacao em 10/03/2027.",
    "Beneficio concedido ate 10/03/2027.",
])
def test_formas_das_anotacoes_do_crm(nota):
    assert [e["tipo"] for e in build_timeline(f"28.12.2026: {nota}", I)] == ["Benefício deferido pelo INSS"]


def test_a_conferencia_diz_por_que_o_marco_sai():
    from build_portal_listas import _porque_sai

    def motivo(nota, lista=I, dia="2026-12-28"):
        return _porque_sai("Benefício deferido pelo INSS", dia, f"28.12.2026: {nota}", lista, set())
    assert motivo("Benefício concedido", J) == "a nota não diz que foi o INSS"
    assert motivo("Benefício concedido. Era engano") == "outra oração da nota é desconhecida"
    assert motivo("Verificar se o benefício foi concedido") == "a nota não abre pelo fato"
    assert motivo("Benefício concedido", dia="2026-12-01") == "sem nota do dia no CRM"


def test_a_copia_do_e_recursos_da_a_data_da_distribuicao():
    # pelo mesmo caminho da coleta: _um_bloco marca a data que abre linha
    def linha(nota):
        return [(e["tipo"], e["data"]) for e in build_timeline(f"28.12.2026: {_um_bloco(nota)}", C)]
    certo = [("Processo distribuído ao relator", "2026-12-22")]
    assert linha("Houve alteração no recurso: (P): Ok.\nDistribuído ao Conselheiro Relator - Conselheiro: FULANO DE TAL\n"
                 "22/12/2026 10:15:00\n_________________\nEncaminhamento - (CRPS para 1ªCA 2ª JR)\n21/12/2026 10:15:00") == certo
    assert linha("Distribuído ao Conselheiro Relator - Conselheiro: Fulano de Tal 22/12/2026 10:15:00") == certo
    assert linha("Distribuído ao Conselheiro Relator - Fulano de Tal 22/12/2026 10:15:00") == certo
    # no CRM, a data vem na linha de baixo
    assert linha("Distribuído ao Conselheiro Relator - Conselheiro: FULANO DE TAL\n22/12/2026 10:15:00") == certo
    assert linha("Houve alteração no recurso:\n\nDistribuído ao Conselheiro Relator - FULANO DE TAL\n22/12/2026 10:15:00\n"
                 "OBS: Tendo em vista que houve andamento, não há necessidade de fazer a reclamação na ouvidoria.") == certo
    assert linha("Distribuído ao Conselheiro Relator - depois foi retirado de pauta") == []


def test_a_nova_acao_e_o_passo_seguinte_da_negativa():
    assert build_timeline("28.12.2026: Benefício indeferido. Iremos ajuizar novo processo.", I)
    assert build_timeline("28.12.2026: Benefício indeferido. Fazer recurso administrativo ou MS.", I)
    assert not build_timeline("28.12.2026: Benefício concedido. Iremos ajuizar novo processo.", I)
