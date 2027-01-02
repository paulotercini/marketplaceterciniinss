"""Regressão do sync do CRM (Fase 1) — crm/sync_todo.py.

Todos os dados aqui são fictícios. Cobre o parsing dos blocos com autor,
a extração de perícias/audiências com data e o agrupamento cliente→casos
por CPF (um cliente com tarefas em mais de uma lista).
"""
import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "crm"))
import sync_todo


def tarefa(titulo, corpo="", lista="👪 Judicial", checklist=(), **extra):
    t = {
        "id": extra.pop("id", titulo),
        "title": titulo,
        "body": {"content": corpo},
        "checklistItems": [{"displayName": c} for c in checklist],
        "status": "notStarted",
        "importance": "normal",
    }
    t.update(extra)
    return sync_todo.normalizar_tarefa(lista, t)


# ── autor do bloco ─────────────────────────────────────────────────────────

def test_autor_com_parentese_e_ponto_e_virgula():
    # split_blocks consome o "(" do marcador: o texto chega como "P); ..."
    assert sync_todo.autor_do_bloco("P); Petição protocolada.") == ("P", "Petição protocolada.")


def test_autor_com_dois_pontos():
    assert sync_todo.autor_do_bloco("(A): Ok, agendado.") == ("A", "Ok, agendado.")


def test_sem_autor_preserva_texto():
    inicial, texto = sync_todo.autor_do_bloco("Exigência cumprida no protocolo.")
    assert inicial is None
    assert texto == "Exigência cumprida no protocolo."


def test_inicial_desconhecida_nao_vira_autor():
    # "(RG)" não é colaborador — não pode ser tratado como autoria
    inicial, _ = sync_todo.autor_do_bloco("(RG): 12.345.678-9")
    assert inicial is None


def test_andamentos_com_autor_e_data():
    t = tarefa(
        "Fulano de Tal #00000000191",
        "10.07.2026 (P): Petição protocolada.\n\n01.07.2026 (A): Documentos conferidos.",
    )
    assert [(a["data"], a["autor"]) for a in t["andamentos"]] == [
        ("2026-07-10", "Paulo"),
        ("2026-07-01", "Amanda"),
    ]


# ── perícias e audiências ─────────────────────────────────────────────────

def test_pericia_com_data_e_hora():
    t = tarefa("Fulano #00000000191",
               "05.06.2026 (P): Perícia marcada para o dia 09/08/2026 as 14:30 no fórum.")
    (ev,) = t["eventos"]
    assert (ev["tipo"], ev["data"], ev["hora"]) == ("Perícia", "2026-08-09", "14:30")


def test_audiencia_sem_hora():
    t = tarefa("Fulano #00000000191",
               "05.06.2026 (A): Audiência designada para 12.08.2026, videoconferência.")
    (ev,) = t["eventos"]
    assert (ev["tipo"], ev["data"], ev["hora"]) == ("Audiência", "2026-08-12", None)


def test_pericia_sem_data_nao_vira_evento():
    t = tarefa("Fulano #00000000191", "05.06.2026 (P): Aguardando agendamento da perícia.")
    assert t["eventos"] == []


import datetime


def test_pericia_de_data_ja_passada_nao_pula_para_o_ano_seguinte():
    # bug real: "perícia 20/04" (sem ano) anotada em maio virava perícia
    # AGENDADA para 20.04 do ano seguinte — e ficava no Meu Dia como se
    # fosse futura ("Perícia 20.04", sem o ano à vista)
    evs = sync_todo.eventos_de("Perícia realizada dia 20/04, aguardando laudo.",
                               datetime.date(2026, 5, 5))
    (ev,) = evs
    assert ev["data"] == "2026-04-20"          # ficou no passado, não em 2027


def test_pericia_proxima_sem_ano_continua_indo_para_o_ano_seguinte():
    evs = sync_todo.eventos_de("Audiência marcada para 10/01 às 14h",
                               datetime.date(2026, 12, 20))
    (ev,) = evs
    assert ev["data"] == "2027-01-10"          # 21 dias à frente: salto certo


def test_numero_perto_da_data_nao_vira_hora_impossivel():
    # bug real: "sala 45" depois da data virou hora "45:00" e o evento chegou
    # ao banco como 2024-08-29T45:00:00 — o INSS não atende a essa hora
    t = tarefa("Fulano #00000000191",
               "20.08.2024 (P): Perícia dia 29/08/2024 na agência, sala 45:00.")
    (ev,) = t["eventos"]
    assert (ev["data"], ev["hora"]) == ("2024-08-29", None)


# ── cliente → casos por CPF ───────────────────────────────────────────────

def test_cliente_agrupado_por_cpf_em_listas_diferentes():
    dados = sync_todo.montar([
        ("👪 Judicial", [{"id": "1", "title": "Fulano de Tal #00000000191",
                          "body": {"content": ""}, "checklistItems": []}]),
        ("💵 Pagamentos", [{"id": "2", "title": "Fulano de Tal #000.000.001-91",
                           "body": {"content": ""}, "checklistItems": []}]),
    ])
    (cliente,) = dados["clientes"]
    assert cliente["cpf"] == "00000000191"
    assert sorted(cliente["tarefas"]) == ["1", "2"]


def test_nome_sem_cpf_no_titulo():
    assert sync_todo.nome_da_tarefa("Fulano de Tal #000.000.001-91") == "Fulano de Tal"


def test_nome_sem_etiquetas_de_especie():
    assert sync_todo.nome_da_tarefa("Fulana #00000000191 #B31") == "Fulana"
    assert sync_todo.nome_da_tarefa("Beltrano #00000000272 #DanoMoral") == "Beltrano"


def test_especie_no_titulo_define_beneficio():
    assert sync_todo.beneficio_do_titulo("Fulana #00000000191 #B31") == "Aux. Incapacidade Temporária"
    assert sync_todo.beneficio_do_titulo("Beltrano #B42") == "Apos. Tempo de Contribuição"
    assert sync_todo.beneficio_do_titulo("Sicrana #B88") == "BPC/LOAS"
    assert sync_todo.beneficio_do_titulo("Sem etiqueta") is None
    # espécie desconhecida não quebra
    assert sync_todo.beneficio_do_titulo("X #B57") == "Espécie 57"


def test_dn_e_preambulo():
    t = tarefa("Fulano #00000000191",
               "Senha gov: xyz\n10.07.2026 (P): Protocolado.",
               checklist=["Aniversário 12.03.1961"])
    assert t["dn"] == "12031961"
    assert t["preambulo"] == "Senha gov: xyz"   # anotação antes do 1º bloco é preservada


def test_parceria_do_titulo_ignora_cpf_e_especie():
    assert sync_todo.parceria_do_titulo(
        "Fulana #12345678900 #B31 #Laís #JoãoEduardo") == "Laís, JoãoEduardo"
    assert sync_todo.parceria_do_titulo("Fulano #12345678900 #B94") is None
    assert sync_todo.parceria_do_titulo("Sem etiquetas") is None


def test_evento_sem_ano_deduzido_da_data_do_bloco():
    import datetime
    bloco = ("Benefício solicitado - em análise.\n"
             "Perícia médica e avaliação social foram agendadas.\n"
             "- Perícia médica em Matão em 12/08 às 07h40.\n"
             "- Avaliação social em Jaboticabal em 21/08 às 07h00.\n"
             "Comprovantes de agendamento no drive.")
    evs = sync_todo.eventos_de(bloco, datetime.date(2026, 7, 31))
    assert [(e["tipo"], e["data"], e["hora"]) for e in evs] == [
        ("Perícia", "2026-08-12", "07:40"),
        ("Avaliação social", "2026-08-21", "07:00"),
    ]


def test_evento_sem_ano_vira_ano_seguinte_quando_ja_passou():
    import datetime
    evs = sync_todo.eventos_de("Audiência marcada para 10/01 às 14h",
                               datetime.date(2026, 12, 15))
    assert evs[0]["data"] == "2027-01-10" and evs[0]["hora"] == "14:00"


def test_evento_com_ano_completo_continua_igual():
    import datetime
    evs = sync_todo.eventos_de("Perícia agendada dia 13.04.2027 às 12:30 em Bebedouro",
                               datetime.date(2026, 8, 1))
    assert evs[0]["data"] == "2027-04-13" and evs[0]["hora"] == "12:30"


def test_evento_nao_nasce_de_data_colada_no_cabecalho_do_bloco():
    # [24.09.2026] "perícia do dia 14." colado em "10.07.2026 (A):" virava
    # perícia em 14/10 do ano seguinte (caso real, ficha do Geziel)
    import datetime
    from crm import sync_todo as st
    assert st.eventos_de("Foi instruído para a perícia do dia 14.10.07.2026 (A): Entrei em contato",
                         datetime.date(2026, 8, 12)) == []
    # a data completa continua valendo
    ev = st.eventos_de("perícia marcada para 14/10/2026 às 9h", datetime.date(2026, 8, 12))
    assert ev and ev[0]["data"] == "2026-10-14"


def test_data_de_lembrete_manifestacao_ou_atendimento_nao_vira_pericia():
    # [10.10.2026] casos reais (textos fictícios no mesmo formato): a data do
    # "verificar", da manifestação, do prazo, do atendimento ou do pagamento
    # dos honorários periciais nascia como perícia agendada
    import datetime
    d = datetime.date(2026, 10, 1)
    for txt in ["Aguardando a perícia. Ver o resultado em 12/10",
                "Perícia desfavorável. Fazer manifestação em 15/10",
                "Agendada a perícia médica de Auxílio-Acidente. Prazo 20/10",
                "Foi agendada a perícia e agenda atendimento para o dia 03/10",
                "Honorários periciais no valor de R$ 300,00. Verificar em 08/10",
                "Pediu que a perícia seja agendada após o dia 25/10",
                "Perícia médica foi realizada. Em 30/10",
                "Avisar quando a perícia for marcada. Verificar em 05/11",
                "Para as tarefas de 18/12/2026 (estudo pré-perícia) e de 22/12/2026 (orientação)",
                "Fazer o estudo pré-perícia em 20/10",
                "A perícia deve ser agendada para depois de 10/01",
    "Pode marcar a perícia ou se preferir deixa agendado para eu ligar pra ela no dia 14/01",
    "Sem a perícia, o benefício encerra e o novo pedido só poderá ser feito em 17/01/2027",
    "Conforme a perícia do INSS de 2016 (seção 2.1 do laudo)",
    "Preparar a avaliação social e enviar para o cliente até 07/12",
    # F1623 · o que falta agendar não está agendado
    "Fiz o pedido de prorrogação, mas ainda falta agendar a perícia. Consta vaga no dia 21 e preciso agendar para o dia 22/10.",
    "Falta agendar a perícia para 22/10 às 10h",
    "Preciso marcar uma nova perícia para o dia 22/10/2026 às 10:00",
    "Remarcar a avaliação social para 22/10 às 10h",
    "Perícia: há vaga em 22/10 às 10h",
    "A perícia ainda não foi agendada, tentar 22/10 às 10h",
    "A perícia será agendada para 22/10",
    "Perícia. Consultar a agenda de 22/10"]:
        assert sync_todo.eventos_de(txt, d) == [], txt


def test_pericia_agendada_de_verdade_continua_virando_evento():
    import datetime
    d = datetime.date(2026, 10, 1)
    for txt, data in [("Perícia agendada para o dia 12/10/2026 às 14h30", "2026-10-12"),
                      ("perícia em 15/10", "2026-10-15"),
                      ("Perícia remarcada para o dia 20.10.2026 as 09:00", "2026-10-20"),
                      ("Perícia em Matão agendada para o dia 22/10 às 07h40", "2026-10-22"),
                      ("perícia de prorrogação foi agendada para o dia 27/10 às 10:00", "2026-10-27"),
                      ("avaliação social para o dia 29/10/2026 às 13:00", "2026-10-29"),
                      ("Remarcar a avaliação social de 22/10 às 10h para Jaboticabal", "2026-10-22"),
                      ("Consegui agendar a perícia para 22/10 às 10h", "2026-10-22"),
                      ("Perícia: consegui marcar para o dia 22/10 às 10h", "2026-10-22"),
                      ("Liguei para marcar a perícia, que ficou agendada para 22/10 às 10h", "2026-10-22"),
                      ("Agendar atendimento antes da perícia de 22/10 às 10h", "2026-10-22"),
                      ("AVALIAÇÃO SOCIAL DA APOSENTADORIA DA PESSOA COM DEFICIÊNCIA DIA 30/10/2026 às 07:00", "2026-10-30")]:
        evs = sync_todo.eventos_de(txt, d)
        assert evs and evs[0]["data"] == data, txt


def test_nb_limpo_tira_especie_e_sobra():
    for bruto, limpo in [("194.656.991-4.", "194.656.991-4"), ("42/242.990.642-7", "242.990.642-7"),
                         ("2088371715 31/12/2023 00", "2088371715"), ("7336049100.", "7336049100"),
                         ("725.392.486-0 -", "725.392.486-0"), ("87/722.659.055-8", "722.659.055-8"),
                         ("123.456.789-0", "123.456.789-0"), ("1234567", "1234567")]:
        assert sync_todo.nb_limpo(bruto) == limpo


def test_local_da_pericia_vem_da_anotacao():
    """F1435 · o local é o que a anotação escreve; sem local, fica vazio (nada presumido)."""
    ref = datetime.date(2026, 12, 15)
    def loc(t):
        return [(e["data"], e["local"]) for e in sync_todo.eventos_de(t, ref)]
    assert loc("Perícia remarcada para 28.12.2026 as 13:20 em Araraquara/SP - Comprovante. (P): Cliente avisado. "
               "A avaliação social também foi agendada para o dia 04/02/2027, AS 11:10, NO INSS DE JABOTICABAL.") == [
        ("2026-12-28", "Araraquara"), ("2027-02-04", "INSS de Jaboticabal")]
    assert loc("A perícia foi agendada para o dia 15/01/2027 às 07:00 horas no INSS de Matão - SP. Avisar.") == [
        ("2027-01-15", "INSS de Matão")]
    assert loc("Perícia agendada para o dia 08/03/2027, às 10:15. LOCAL: Rua Teste, 955, Setor de Perícias do Foro, "
               "Cidade Teste/SP, CEP 14.096-580. Verificar.") == [
        ("2027-03-08", "Rua Teste, 955, Setor de Perícias do Foro, Cidade Teste/SP, CEP 14.096-580")]
    assert loc("perícia para 12/04/2027 às 10h45 no Juizado, sito na Rua: Teste, n.º 455, Bairro Teste. Depois troca") == [
        ("2027-04-12", "Rua Teste, n.º 455, Bairro Teste")]
    assert loc("Perícia agendada para 07/06/2027 às 11h20. Em breve aviso a cliente.") == [("2027-06-07", None)]


def test_f1624_frases_dificeis_da_pericia():
    """As frases de crm/fase2/testes/pericia_frases.json: a data esperada sempre é lida; o excesso fica para o Claude."""
    import datetime, json, pathlib
    casos = json.loads((pathlib.Path(__file__).parents[1] / "crm/fase2/testes/pericia_frases.json").read_text())
    assert len(casos) >= 60
    for nome, notas, espera in casos:
        lidas = {(e["tipo"], e["data"]) for t in notas for e in sync_todo.eventos_de(t, datetime.date(2027, 1, 2))}
        for x in espera:
            tipo, data, _ = x.rsplit(" ", 2)
            assert (tipo, data) in lidas, (nome, x, lidas)
