"""Consulta a matriz de aceitação dos agentes nocivos para um caso concreto.

  python3 tabela_caso.py buscar "ruído" 01/03/1998 30/11/2010
  python3 tabela_caso.py tabela "01/03/1998 a 18/11/2003; ruído de 88 dB; RU-03" "01/01/2004 a 30/11/2010; ruído de 88 dB, dosimetria; RU-07"

`buscar` lista as linhas da matriz que tratam do termo e alcançam o período.
`tabela` monta a tabela do titular (uma linha por instância, uma coluna por período) e o apoio de cada coluna.
"""
import json, pathlib, re, sys, unicodedata
from datetime import date, timedelta

MATRIZ = pathlib.Path(__file__).resolve().parent.parent / "references/MATRIZ-ACEITACAO-AGENTES.json"
INST = [("inss", "INSS"), ("crps", "CRPS"), ("catanduva", "Catanduva (Vara e JEF)"),
        ("recursais_sp", "Turmas Recursais"), ("tnu_stj_stf", "TNU, STJ e STF"), ("trf3", "TRF3")]
CELULA = {"ACEITA": "**Aceita**", "NEGA": "Nega", "DIVERGE": "Diverge", "CONDICIONAL": "Condicional",
          "NÃO LOCALIZADO": "Não localizado", "NÃO PESQUISADO": "Não pesquisado"}
POR_TABELA = 4  # quatro períodos e a coluna da instância: limite de cinco colunas da formato-resposta-tercini


def data(t):
    d, m, a = map(int, t.split("/"))
    return date(a, m, d)


def intervalo(texto):
    """Período da linha como (início, fim). Texto que não é faixa de datas vale para qualquer data."""
    ds = [data(x) for x in re.findall(r"\d{2}/\d{2}/\d{4}", texto)]
    if re.fullmatch(r"até \S+", texto):
        return date.min, ds[0]
    if re.fullmatch(r"desde \S+", texto):
        return ds[0], date.max
    if re.fullmatch(r"após \S+", texto):
        return ds[0] + timedelta(days=1), date.max
    if re.fullmatch(r"\S+ a \S+", texto) and len(ds) == 2:
        return ds[0], ds[1]
    return date.min, date.max


def plano(t):
    return "".join(c for c in unicodedata.normalize("NFD", t.lower()) if not unicodedata.combining(c))


def buscar(linhas, termo, ini, fim):
    achadas = []
    for l in linhas:
        a, b = intervalo(l["periodo"])
        if plano(termo) in plano(f"{l['id']} {l['grupo']} {l['agente']} {l['caracteristica']}") and a <= fim and b >= ini:
            achadas.append(l)
    return achadas


def tabela(dados, itens):
    por_id = {l["id"]: l for l in dados["linhas"]}
    colunas = []
    for item in itens:
        partes = [p.strip() for p in item.split(";")]
        if len(partes) != 3:
            raise ValueError(f"Use 'período; agente; linha da matriz': {item}")
        periodo, agente, id_ = partes
        ds = re.fullmatch(r"(\d{2}/\d{2}/\d{4}) a (\d{2}/\d{2}/\d{4})", periodo)
        if not ds:
            raise ValueError(f"Período deve ser 'dd/mm/aaaa a dd/mm/aaaa': {periodo}")
        ini, fim = data(ds[1]), data(ds[2])
        if ini > fim:
            raise ValueError(f"Período invertido: {periodo}")
        if id_ == "-":  # ponto que a matriz não traz
            colunas.append((periodo, agente, None))
            continue
        if id_ not in por_id:
            raise ValueError(f"Linha inexistente na matriz: {id_}")
        a, b = intervalo(por_id[id_]["periodo"])
        if ini < a or fim > b:
            raise ValueError(f"{id_} vale para '{por_id[id_]['periodo']}' e não cobre {periodo}. Divida o período.")
        colunas.append((periodo, agente, por_id[id_]))
    md = []
    for i in range(0, len(colunas), POR_TABELA):
        bloco = colunas[i:i + POR_TABELA]
        md += ["| Instância | " + " | ".join(f"{p}, {ag}" for p, ag, _ in bloco) + " |", "|" + "---|" * (len(bloco) + 1)]
        for k, nome in INST:
            md.append(f"| {nome} | " + " | ".join(CELULA[l[k]] if l else "Não pesquisado" for *_, l in bloco) + " |")
        md.append("")
    md.append(f"APOIO (não reproduzir; matriz de {dados['versao']})")
    for id_ in dict.fromkeys(l["id"] for *_, l in colunas if l):
        l = por_id[id_]
        md.append(f"- {id_}, {l['agente']}, {l['periodo']} ({l['caracteristica']}). {l['fundamento']} "
                  f"Confirmação: {l['confirmacao']} Providência: {l['providencia']}")
    return "\n".join(md)


if __name__ == "__main__":
    dados = json.loads(MATRIZ.read_text(encoding="utf-8"))
    try:
        if len(sys.argv) == 5 and sys.argv[1] == "buscar":
            for l in buscar(dados["linhas"], sys.argv[2], data(sys.argv[3]), data(sys.argv[4])):
                print(f"{l['id']} | {l['periodo']} | {l['agente']} | {l['caracteristica']}")
        elif len(sys.argv) > 2 and sys.argv[1] == "tabela":
            print(tabela(dados, sys.argv[2:]))
        else:
            sys.exit(__doc__)
    except ValueError as e:
        sys.exit(f"Erro: {e}")
