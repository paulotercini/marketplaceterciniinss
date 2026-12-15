"""F1320 (T2 · AGD-04): congelamento de publicações do CRM no recesso da virada To Do → CRM.

De 24/12/2026 a 03/01/2027 (horário de Brasília) nada do CRM vai ao ar, salvo o PR com "[urgente]" no título.
- PR (congelamento-crm.yml): python3 crm/fase2/congelamento.py "<título>" < arquivos.txt
- publicação a partir da main (deploy-pages, supabase-migracoes, supabase-funcoes, ponte-deploy, agenda-deploy):
  python3 crm/fase2/congelamento.py --git <sha>. Compara a árvore com a da véspera da janela: arquivo do CRM que
  mudou e foi tocado por commit da janela sem [urgente] barra a publicação. Revert devolve o arquivo à véspera e
  libera; título vem do PR (API do GitHub), senão da mensagem inteira do commit. Falha fechada no erro do git.
- rotinas que rodam o código da main (crm-sync, crm-coletas, crm-claude, crm-copia, consultas-publicas, inss-fila,
  crm-dossie, crm-lote-honorarios, crm-lote-organizar, crm-resumo-lote):
  python3 crm/fase2/congelamento.py --fixar <sha>: os arquivos barrados voltam à versão da véspera e a rotina segue.
"""
import datetime as dt
import os
import subprocess
import sys
from zoneinfo import ZoneInfo

INICIO, FIM = dt.date(2026, 12, 24), dt.date(2027, 1, 3)
PASTAS = ("crm/", "docs/crm/", ".github/workflows/", "graph_refresh.py")


def na_janela(dia):
    return INICIO <= dia <= FIM


def urgente(titulo):
    return "[urgente]" in (titulo or "").lower()


def do_crm(arquivos):
    return [a for a in arquivos if a.startswith(PASTAS)]


def bloqueia(dia, titulo, arquivos):
    """PR: devolve os arquivos do CRM que o congelamento barra (lista vazia = liberado)."""
    if not na_janela(dia) or urgente(titulo):
        return []
    return do_crm(arquivos)


def barrados(dia, por_arquivo, titulo):
    """main: arquivos do CRM diferentes da véspera cuja mudança vem de commit da janela sem [urgente].
    por_arquivo = {arquivo: [commits que formam o conteúdo atual, descontados os revertidos]};
    titulo(sha) devolve o título do PR. Assim o revert apaga o commit frio e o [urgente] seguinte passa."""
    if not na_janela(dia):
        return []
    return sorted(a for a, shas in por_arquivo.items() if any(not urgente(titulo(c)) for c in shas))


def _git(*a):
    return subprocess.run(["git", *a], check=True, capture_output=True, text=True).stdout


def _titulo(sha):
    try:
        t = subprocess.run(["gh", "api", f"repos/{os.environ['GITHUB_REPOSITORY']}/commits/{sha}/pulls",
                            "--jq", '.[0].title // ""'], check=True, capture_output=True, text=True, timeout=30).stdout.strip()
    except Exception:   # noqa: BLE001  sem API, vale a mensagem inteira do commit (o squash traz o título do PR)
        t = ""
    return t or _git("log", "-1", "--format=%B", sha)


def _blob(c, arq):
    r = subprocess.run(["git", "rev-parse", "-q", "--verify", f"{c}:{arq}"], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else None


def estado_da_main(sha):
    """(véspera, {arquivo do CRM mudado: commits que decidem}). Erro do git propaga (falha fechada)."""
    if _git("rev-parse", "--is-shallow-repository").strip() == "true":
        _git("fetch", "-q", f"--shallow-since={INICIO - dt.timedelta(days=23)}", "origin", sha)
    vespera = _git("rev-list", "-1", "--first-parent", f"--before={INICIO}T00:00:00-03:00", sha).strip()
    if not vespera:
        raise RuntimeError("sem commit anterior à janela")
    mudados = do_crm(_git("diff", "--name-only", vespera, sha).splitlines())
    commits = [(c, set(_git("diff", "--name-only", f"{c}^1", c).splitlines()))
               for c in reversed(_git("rev-list", "--first-parent", f"{vespera}..{sha}").split())]
    por_arquivo = {}
    for a in mudados:
        estados, decide = [_blob(vespera, a)], []   # estados[i] = conteúdo antes de decide[i]
        for c, arqs in commits:
            if a in arqs:
                b = _blob(c, a)
                if b in estados:                     # revert: volta ao estado anterior e esquece o que veio depois
                    k = estados.index(b); estados, decide = estados[:k + 1], decide[:k]
                else:
                    estados.append(b); decide.append(c)
        por_arquivo[a] = decide
    return vespera, por_arquivo


def _erro(msg):
    print(f"::error::Congelamento do CRM de {INICIO:%d/%m/%Y} a {FIM:%d/%m/%Y} (virada To Do → CRM). {msg}")
    sys.exit(1)


if __name__ == "__main__":
    # CONGELAMENTO_HOJE (AAAA-MM-DD) existe só para o teste; nenhum workflow o define
    hoje = (dt.date.fromisoformat(os.environ["CONGELAMENTO_HOJE"]) if os.environ.get("CONGELAMENTO_HOJE")
            else dt.datetime.now(ZoneInfo("America/Sao_Paulo")).date())
    modo = sys.argv[1] if len(sys.argv) > 1 else ""
    if modo in ("--git", "--fixar") and len(sys.argv) > 2:
        if na_janela(hoje):
            vespera, por_arquivo = estado_da_main(sys.argv[2])
            # o porteiro é o da véspera: um PR da janela que mude este arquivo não desliga a própria barreira
            antigo = subprocess.run(["git", "show", f"{vespera}:crm/fase2/congelamento.py"], capture_output=True, text=True)
            if (not os.environ.get("CONGELAMENTO_VESPERA") and antigo.returncode == 0
                    and antigo.stdout != open(__file__, encoding="utf-8").read()):
                sys.exit(subprocess.run([sys.executable, "-", *sys.argv[1:]], input=antigo.stdout, text=True,
                                        env={**os.environ, "CONGELAMENTO_VESPERA": "1"}).returncode)
            fora = barrados(hoje, por_arquivo, _titulo)
            if fora and modo == "--fixar":
                existiam = set(_git("ls-tree", "-r", "--name-only", vespera).splitlines())
                for a in fora:
                    if a in existiam:
                        _git("checkout", vespera, "--", a)
                    elif os.path.exists(a):
                        os.remove(a)
                print(f"::warning::Congelamento: {len(fora)} arquivo(s) do CRM rodam na versão de {vespera[:8]} (véspera).")
            elif fora:
                _erro(f"{len(fora)} arquivo(s) do CRM mudados sem [urgente] na main, ex.: {fora[0]}. "
                      "Reverta o PR ou aguarde 04/01 (deploy-pages e migrações rodam sozinhos às 08h; ponte e agenda, por Run workflow); "
                      "correção urgente leva [urgente] no título do PR.")
    else:
        fora = bloqueia(hoje, modo, [l.strip() for l in sys.stdin if l.strip()])
        if fora:
            _erro(f"{len(fora)} arquivo(s) do CRM, ex.: {fora[0]}. Correção urgente: ponha [urgente] no título do PR.")
    print("congelamento: liberado")
