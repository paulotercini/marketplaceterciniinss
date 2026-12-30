"""F1580 · Gera a migração que carrega no banco a matriz de aceitação dos agentes nocivos.

  python3 crm/fase2/matriz_agentes.py             grava migracoes/f999zzzzzz_matriz_<versão>.sql
  python3 crm/fase2/matriz_agentes.py --conferir  falha se a migração da versão atual falta ou destoa do JSON
  python3 crm/fase2/matriz_agentes.py --json      imprime as linhas, para o teste de tela

A migração é idempotente: grava cada linha por cima (on conflict) e marca a versão em uso; a linha que saiu da matriz
fica com a versão antiga e o CRM não a lê. Matriz alterada pede versão nova no JSON, porque a migração aplicada não roda de novo.
O período de cada linha segue a regra intervalo() de auditoria-ppp/scripts/tabela_caso.py, importada de lá.
"""
import importlib.util, json, pathlib, sys
from datetime import date

RAIZ = pathlib.Path(__file__).resolve().parents[2]
SKILL = RAIZ / "_base-conhecimento-inss/skills/auditoria-ppp"
MIGRACOES = pathlib.Path(__file__).resolve().parent / "migracoes"

_spec = importlib.util.spec_from_file_location("tabela_caso", SKILL / "scripts/tabela_caso.py")
tabela_caso = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(tabela_caso)
INST = [k for k, _ in tabela_caso.INST]


def q(v):
    return "null" if v is None else "'" + str(v).replace("'", "''") + "'"


def ponta(d):
    return None if d in (date.min, date.max) else d.isoformat()


COLS = ["id", "grupo", "agente", "periodo", "caracteristica", "ini", "fim", *INST, "fundamento", "confirmacao", "providencia", "versao"]


def valores(dados):
    for l in dados["linhas"]:
        ini, fim = tabela_caso.intervalo(l["periodo"])
        yield [l["id"], l["grupo"], l["agente"], l["periodo"], l.get("caracteristica", ""), ponta(ini), ponta(fim),
               *[l[k] for k in INST], l.get("fundamento", ""), l.get("confirmacao", ""), l.get("providencia", ""), dados["versao"]]


def sql(dados):
    cols = COLS
    linhas = ["  (" + ", ".join(q(v) for v in vals) + ")" for vals in valores(dados)]
    upd = ", ".join(f"{c} = excluded.{c}" for c in cols[1:])
    return (f"-- F1580 · matriz de aceitação dos agentes nocivos, versão {dados['versao']}, gerada por crm/fase2/matriz_agentes.py.\n"
            "-- Não edite à mão: altere o JSON da skill auditoria-ppp, troque a versão e gere de novo.\n"
            f"insert into public.matriz_agentes ({', '.join(cols)}) values\n" + ",\n".join(linhas)
            + f"\non conflict (id) do update set {upd};\n"
            f"insert into public.matriz_versao (id, versao, linhas) values (1, {q(dados['versao'])}, {len(dados['linhas'])})\n"
            "on conflict (id) do update set versao = excluded.versao, linhas = excluded.linhas, carregada_em = now();\n")


def main():
    dados = json.loads(tabela_caso.MATRIZ.read_text(encoding="utf-8"))
    alvo = MIGRACOES / f"f999zzzzzz_matriz_{dados['versao']}.sql"
    if "--json" in sys.argv:   # as linhas como o banco as guarda, para o teste de tela
        print(json.dumps([dict(zip(COLS, v)) for v in valores(dados)], ensure_ascii=False))
        return
    texto = sql(dados)
    if "--conferir" in sys.argv:
        if not alvo.exists() or alvo.read_text(encoding="utf-8") != texto:
            sys.exit(f"{alvo.name} falta ou destoa da matriz: rode python3 crm/fase2/matriz_agentes.py"
                     " (matriz alterada pede versão nova no JSON)")
        print(f"ok: {alvo.name}")
        return
    alvo.write_text(texto, encoding="utf-8")
    print(f"gravado {alvo.relative_to(RAIZ)} ({len(dados['linhas'])} linhas)")


if __name__ == "__main__":
    main()
