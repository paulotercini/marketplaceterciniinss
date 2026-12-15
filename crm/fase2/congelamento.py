"""F1311 (T2 · AGD-04): congelamento de publicações do CRM no recesso da virada To Do → CRM.

De 24/12/2026 a 03/01/2027 (horário de Brasília) nada do CRM vai ao ar, salvo o marcado "[urgente]" no título.
- PR (congelamento-crm.yml): python3 crm/fase2/congelamento.py "<título>" < arquivos.txt
- push na main e disparo manual (deploy-pages, supabase-migracoes, ponte-deploy, agenda-deploy):
  python3 crm/fase2/congelamento.py --git <sha>. Confere a ÁRVORE: qualquer commit da janela sem "[urgente]"
  que tocou o CRM barra a publicação até ser revertido ou a janela acabar (o squash leva o título do PR).
  Falha fechada: sem histórico legível, não publica.
"""
import datetime as dt
import re
import subprocess
import sys
from zoneinfo import ZoneInfo

INICIO, FIM = dt.date(2026, 12, 24), dt.date(2027, 1, 3)
PASTAS = ("crm/", "docs/crm/", ".github/workflows/supabase-", ".github/workflows/ponte-", ".github/workflows/agenda-")


def na_janela(dia):
    return INICIO <= dia <= FIM


def urgente(titulo):
    return "[urgente]" in (titulo or "").lower()


def bloqueia(dia, titulo, arquivos):
    """PR: devolve os arquivos do CRM que o congelamento barra (lista vazia = liberado)."""
    if not na_janela(dia) or urgente(titulo):
        return []
    return [a for a in arquivos if a.startswith(PASTAS)]


def commits_barrados(dia, commits):
    """main: commits (assunto, arquivos) da janela sem [urgente] que tocaram o CRM. O revert do GitHub
    (assunto 'Revert "<assunto>" (#n)') anula o commit revertido e não conta."""
    if not na_janela(dia):
        return []
    revertidos = {re.sub(r' \(#\d+\)$', '', a)[8:-1] for a, _ in commits if a.startswith('Revert "')}
    return [assunto for assunto, arqs in commits
            if not urgente(assunto) and not assunto.startswith('Revert "') and assunto not in revertidos
            and any(a.startswith(PASTAS) for a in arqs)]


def commits_da_janela(sha):
    """Lê do git os commits desde 24/12 (Brasília) até sha. Erro do git propaga (falha fechada)."""
    git = lambda *a: subprocess.run(["git", *a], check=True, capture_output=True, text=True).stdout
    git("fetch", "-q", f"--shallow-since={INICIO - dt.timedelta(days=3)}", "origin", sha)
    saida = git("log", f"--since={INICIO}T00:00:00-03:00", "--format=%x00%s", "--name-only", sha)
    commits = []
    for bloco in saida.split("\x00")[1:]:
        linhas = [l for l in bloco.splitlines() if l.strip()]
        commits.append((linhas[0] if linhas else "", linhas[1:]))
    return commits


def _erro(msg):
    print(f"::error::Congelamento do CRM de {INICIO:%d/%m/%Y} a {FIM:%d/%m/%Y} (virada To Do → CRM). {msg}")
    sys.exit(1)


if __name__ == "__main__":
    hoje = dt.datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    if len(sys.argv) > 2 and sys.argv[1] == "--git":
        barrados = commits_barrados(hoje, commits_da_janela(sys.argv[2])) if na_janela(hoje) else []
        if barrados:
            _erro(f"{len(barrados)} commit(s) do CRM sem [urgente] na main, ex.: {barrados[0][:80]}. "
                  "Reverta-os ou aguarde 04/01; correção urgente leva [urgente] no título do PR.")
    else:
        barrados = bloqueia(hoje, sys.argv[1] if len(sys.argv) > 1 else "", [l.strip() for l in sys.stdin if l.strip()])
        if barrados:
            _erro(f"{len(barrados)} arquivo(s) do CRM, ex.: {barrados[0]}. Correção urgente: ponha [urgente] no título do PR.")
    print("congelamento: liberado")
