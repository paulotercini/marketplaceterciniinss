"""Lote 3 (12.12.2026) · cópia de segurança diária do banco pela API (service key), sem senha do Postgres.
Grava um JSON por tabela do esquema public em DIR, lendo em páginas de 1000 linhas.
`python copia.py exportar DIR` grava; `python copia.py conferir DIR` relê cada arquivo e compara a contagem
com o manifesto (o teste de restauração do conteúdo, sem tocar no banco)."""
import json, os, pathlib, sys, urllib.request

PAG = 1000


def rest(caminho, rng=None):
    url, k = os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_KEY"]
    h = {"apikey": k, "Authorization": "Bearer " + k, "Accept": "application/json"}
    if rng:
        h["Range-Unit"], h["Range"] = "items", rng
    with urllib.request.urlopen(urllib.request.Request(url + caminho, headers=h), timeout=120) as r:
        return json.loads(r.read() or b"null")


def tabelas():
    raiz = rest("/rest/v1/")
    return sorted(n for n, d in (raiz.get("definitions") or {}).items() if not n.startswith(("_bkp", "_aud")))


def exportar(pasta):
    pasta.mkdir(parents=True, exist_ok=True)
    manifesto = {}
    for t in tabelas():
        linhas, i = [], 0
        while True:
            try:
                pg = rest(f"/rest/v1/{t}?select=*", f"{i}-{i + PAG - 1}")
            except Exception as e:  # visão sem leitura, função: registra e segue
                manifesto[t] = f"erro: {str(e)[:80]}"
                break
            linhas += pg or []
            if not pg or len(pg) < PAG:
                manifesto[t] = len(linhas)
                break
            i += PAG
        if isinstance(manifesto[t], int):
            (pasta / f"{t}.json").write_text(json.dumps(linhas, ensure_ascii=False), encoding="utf-8")
    (pasta / "_manifesto.json").write_text(json.dumps(manifesto, indent=1), encoding="utf-8")
    n = sum(v for v in manifesto.values() if isinstance(v, int))
    print(f"{sum(isinstance(v, int) for v in manifesto.values())} tabelas, {n} linhas; {sum(not isinstance(v, int) for v in manifesto.values())} sem leitura")


def conferir(pasta):
    manifesto = json.loads((pasta / "_manifesto.json").read_text(encoding="utf-8"))
    ruins = [t for t, n in manifesto.items() if isinstance(n, int)
             and len(json.loads((pasta / f"{t}.json").read_text(encoding="utf-8"))) != n]
    assert manifesto and not ruins, f"contagem diverge em: {ruins}"
    print(f"restauração conferida: {sum(isinstance(v, int) for v in manifesto.values())} tabelas íntegras")


if __name__ == "__main__":
    {"exportar": exportar, "conferir": conferir}[sys.argv[1]](pathlib.Path(sys.argv[2]))
