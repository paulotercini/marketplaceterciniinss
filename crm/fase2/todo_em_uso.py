#!/usr/bin/env python3
"""F1560 · o To Do ainda alimenta o CRM? Até config_app.todo_transicao_ate (Brasília), inclusive. Escreve todo=true|false."""
import json
import os
import sys
import urllib.request
from datetime import date, datetime, timedelta, timezone

PADRAO = date(2027, 1, 10)   # F1571


def em_uso(ultimo, hoje):
    return hoje <= ultimo


def rest(caminho, corpo=None, cab=None):
    k = os.environ["SUPABASE_SERVICE_KEY"].strip()
    h = {"apikey": k, "Content-Type": "application/json", **(cab or {})}
    if k.startswith("eyJ"):   # a chave nova (sb_) vai apenas em apikey
        h["Authorization"] = "Bearer " + k
    req = urllib.request.Request(os.environ["SUPABASE_URL"].strip().rstrip("/") + "/rest/v1/" + caminho, None if corpo is None else json.dumps(corpo).encode(), h)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read() or b"null")


def ultimo_dia():
    return date.fromisoformat(rest("rpc/todo_transicao_ate", {}))


def vale_hoje():
    try:
        ate = ultimo_dia()
    except Exception as e:   # sem resposta do banco, vale a data combinada
        print(f"::warning::último dia do To Do ilegível ({type(e).__name__}); vale {PADRAO}", file=sys.stderr)
        ate = PADRAO
    return em_uso(ate, datetime.now(timezone(timedelta(hours=-3))).date())


if __name__ == "__main__":
    uso = vale_hoje()
    print(f"todo={'true' if uso else 'false'}")
    if not uso:
        print("::notice::O To Do deixou de alimentar o CRM (F1560).", file=sys.stderr)
