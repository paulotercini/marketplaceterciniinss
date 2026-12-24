"""F1320 (T2 · AGD-04): congelamento de publicações do CRM no recesso da virada To Do → CRM.

De 24/12/2026 a 03/01/2027 (horário de Brasília) nada do CRM vai ao ar, salvo o PR com "[urgente]" no título.
- PR (congelamento-crm.yml): python3 crm/fase2/congelamento.py "<título>" < arquivos.txt
- publicação a partir da main (supabase-migracoes, supabase-funcoes, ponte-deploy, agenda-deploy):
  python3 crm/fase2/congelamento.py --git <sha> [prefixos do que o deploy publica]. Compara a árvore com a da véspera da janela: arquivo do CRM que
  mudou e foi tocado por commit da janela sem [urgente] barra a publicação. Revert devolve o arquivo à véspera e
  libera; título vem do PR (API do GitHub), senão do assunto do commit. Falha fechada no erro do git.
- rotinas que rodam o código da main (deploy-pages no job deploy, crm-sync, crm-coletas, crm-claude, crm-copia,
  consultas-publicas, inss-fila, crm-dossie, crm-lote-honorarios, crm-lote-organizar, crm-resumo-lote, dou-monitor,
  teste-marca-todo): python3 crm/fase2/congelamento.py --fixar <sha>: os arquivos barrados voltam à versão da
  véspera e a rotina segue (site e portal continuam publicando); o próprio workflow barrado para a rotina, porque
  a cópia da véspera no checkout não muda o workflow que já está rodando.
- saída de emergência: variável do repositório CONGELAMENTO_DESLIGADO=sim desliga --git e --fixar.
CANCELADO (24/12/2026, ordem do Paulo): a linha de comando libera tudo; a lógica fica só para o teste (CONGELAMENTO_HOJE).
"""
import datetime as dt
import functools
import os
import re
import subprocess
import sys
from zoneinfo import ZoneInfo

CANCELADO = True   # 23.12.2026: o Paulo cancelou o congelamento de publicações
INICIO, FIM = dt.date(2026, 12, 24), dt.date(2027, 1, 3)
# cópia fixa da janela só para decidir rodar o porteiro da véspera: mudar INICIO/FIM num PR da janela não o desliga
JANELA_PORTEIRO = (dt.date(2026, 12, 24), dt.date(2027, 1, 3))
PASTAS = ("crm/", "docs/crm/", ".github/workflows/", "graph_refresh.py")
PORTEIRO = (".github/workflows/", "crm/fase2/congelamento.py")   # só com [urgente], nem por revert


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
    fora = do_crm(arquivos)
    if (titulo or "").startswith('Revert "'):
        # o revert passa no PR (na main, --git confere que o conteúdo voltou à véspera), salvo o que desliga a barreira
        fora = [a for a in fora if a.startswith(PORTEIRO)]
    return fora


def barrados(dia, por_arquivo, titulo):
    """main: arquivos do CRM diferentes da véspera cuja mudança vem de commit da janela sem [urgente].
    por_arquivo = {arquivo: [commits que formam o conteúdo atual, descontados os revertidos]};
    titulo(sha) devolve o título do PR. Assim o revert apaga o commit frio e o [urgente] seguinte passa."""
    if not na_janela(dia):
        return []
    return sorted(a for a, shas in por_arquivo.items() if any(not urgente(titulo(c)) for c in shas))


def _git(*a):
    return subprocess.run(["git", "-c", "core.quotepath=off", *a], check=True, capture_output=True, text=True).stdout


@functools.lru_cache(maxsize=None)
def _titulo(sha):
    try:
        t = subprocess.run(["gh", "api", f"repos/{os.environ['GITHUB_REPOSITORY']}/commits/{sha}/pulls",
                            "--jq", '.[0].title // ""'], check=True, capture_output=True, text=True, timeout=30).stdout.strip()
    except Exception:   # noqa: BLE001  sem API, vale o assunto do commit (o squash traz o título do PR)
        t = ""
    return t or _git("log", "-1", "--format=%s", sha)   # só o assunto: o corpo do squash traz mensagens do ramo


def _blob(c, arq):
    r = subprocess.run(["git", "rev-parse", "-q", "--verify", f"{c}:{arq}"], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else None


def vespera_de(sha, inicio=None):
    """Último commit da main (primeiro pai) antes da janela; busca histórico no clone raso. Falha fechada."""
    inicio = inicio or INICIO
    raso = _git("rev-parse", "--is-shallow-repository").strip() == "true"
    if raso:
        _git("fetch", "-q", f"--shallow-since={inicio - dt.timedelta(days=23)}", "origin", sha)
    v = _git("rev-list", "-1", "--first-parent", f"--before={inicio}T00:00:00-03:00", sha).strip()
    if not v and raso:   # main parada antes de 01/12: aprofunda uma vez
        _git("fetch", "-q", "--deepen=1000", "origin", sha)
        v = _git("rev-list", "-1", "--first-parent", f"--before={inicio}T00:00:00-03:00", sha).strip()
    if not v:
        raise RuntimeError("sem commit anterior à janela")
    return v


def _patch(de, para, arq):
    """patch-id sem contexto da mudança de `de` para `para` no arquivo (revert = mesma mudança ao contrário)."""
    d = _git("diff", "-U0", "--no-renames", de, para, "--", arq)
    r = subprocess.run(["git", "patch-id", "--stable"], input=d, capture_output=True, text=True, check=True)
    return r.stdout.split()[0] if r.stdout.strip() else None


def estado_da_main(sha):
    """(véspera, {arquivo do CRM mudado: commits que decidem}). Erro do git propaga (falha fechada)."""
    vespera = vespera_de(sha)
    mudados = do_crm(_git("diff", "--no-renames", "--name-only", vespera, sha).splitlines())
    commits = [(c, set(_git("diff", "--no-renames", "--name-only", f"{c}^1", c).splitlines()))
               for c in reversed(_git("rev-list", "--first-parent", f"{vespera}..{sha}").split())]
    revertidos = {c: set(re.findall(r"This reverts commit ([0-9a-f]{40})", _git("log", "-1", "--format=%B", c)))
                  for c, _ in commits}
    por_arquivo = {}
    for a in mudados:
        base, hist = _blob(vespera, a), []           # hist = [(conteúdo depois do commit, commit)]
        for c, arqs in commits:
            if a not in arqs:
                continue
            alvo = [h for _, h in hist if h in revertidos[c] and _patch(c, c + "^1", a) == _patch(h + "^1", h, a)]
            if alvo:   # revert por mensagem que desfaz exatamente o revertido neste arquivo, mesmo com outro no meio
                # os conteúdos gravados incluíam o revertido e não existem mais: só o atual vale para comparar depois
                hist = [(object(), h) for _, h in hist if h not in alvo]   # marca que não iguala blob nem arquivo apagado
                if hist:
                    hist[-1] = (_blob(c, a), hist[-1][1])
                continue
            b = _blob(c, a)
            if b == base:                            # revert pelo conteúdo: volta à véspera
                hist = []
            elif b in [x for x, _ in hist]:          # ou a um estado anterior: esquece o que veio depois
                hist = hist[:[x for x, _ in hist].index(b) + 1]
            else:
                hist.append((b, c))
        por_arquivo[a] = [h for _, h in hist]
    return vespera, por_arquivo


def _erro(msg):
    print(f"::error::Congelamento do CRM de {INICIO:%d/%m/%Y} a {FIM:%d/%m/%Y} (virada To Do → CRM). {msg}")
    sys.exit(1)


if __name__ == "__main__":
    # CONGELAMENTO_HOJE (AAAA-MM-DD) existe só para o teste; nenhum workflow o define
    hoje = (dt.date.fromisoformat(os.environ["CONGELAMENTO_HOJE"]) if os.environ.get("CONGELAMENTO_HOJE")
            else dt.datetime.now(ZoneInfo("America/Sao_Paulo")).date())
    modo = sys.argv[1] if len(sys.argv) > 1 else ""
    if CANCELADO and not os.environ.get("CONGELAMENTO_HOJE"):
        if not any(x.startswith("--") for x in sys.argv[1:]) and not sys.stdin.isatty():
            sys.stdin.read()   # sem ler a lista do gh api, o pipefail do workflow acusa SIGPIPE (141)
        print("congelamento: cancelado, liberado")
        sys.exit(0)
    if modo in ("--git", "--fixar") and len(sys.argv) > 2:
        if os.environ.get("CONGELAMENTO_DESLIGADO", "").strip().lower() == "sim":
            # variável do repositório (Settings › Variables), que só o administrador define: saída de emergência
            print("::warning::Congelamento desligado pela variável CONGELAMENTO_DESLIGADO.")
            sys.exit(0)
        if JANELA_PORTEIRO[0] <= hoje <= JANELA_PORTEIRO[1] and not os.environ.get("CONGELAMENTO_VESPERA"):
            # o porteiro é o da véspera: um PR da janela que mude este arquivo não desliga a própria barreira
            v = vespera_de(sys.argv[2], JANELA_PORTEIRO[0])
            antigo = subprocess.run(["git", "show", f"{v}:crm/fase2/congelamento.py"], capture_output=True, text=True)
            if antigo.returncode != 0:
                _erro(f"não achei o porteiro da véspera ({v[:8]}): {antigo.stderr.strip()[:200]}")   # falha fechada
            if antigo.stdout != open(__file__, encoding="utf-8").read():
                sys.exit(subprocess.run([sys.executable, "-", *sys.argv[1:]], input=antigo.stdout, text=True,
                                        env={**os.environ, "CONGELAMENTO_VESPERA": "1"}).returncode)
        if na_janela(hoje):
            vespera, por_arquivo = estado_da_main(sys.argv[2])
            fora = barrados(hoje, por_arquivo, _titulo)
            prefixos = tuple(sys.argv[3:])   # o deploy só responde pelo que publica (e pelo porteiro)
            if prefixos:
                fora = [a for a in fora if a.startswith(prefixos + PORTEIRO)]
            frios = sorted({c[:8] for a in fora for c in por_arquivo[a] if not urgente(_titulo(c))})
            # o workflow em execução já foi lido pelo GitHub: barrado, a rotina para (sem a variável, qualquer workflow)
            ref = os.environ.get("GITHUB_WORKFLOW_REF", "")
            proprio = [a for a in fora if a.startswith(PORTEIRO[0]) and (not ref or f"/{a}@" in ref)]
            if fora and modo == "--fixar" and not proprio:
                existiam = set(_git("ls-tree", "-r", "--name-only", vespera).splitlines())
                for a in fora:
                    if a in existiam:
                        _git("checkout", vespera, "--", a)
                    elif os.path.exists(a):
                        os.remove(a)
                print(f"::warning::Congelamento: {len(fora)} arquivo(s) do CRM rodam na versão de {vespera[:8]} (véspera): "
                      f"{', '.join(fora[:5])}. Commits sem [urgente] ainda não revertidos: {', '.join(frios)}.")
                presos = sorted({c[:8] for a in fora for c in por_arquivo[a] if urgente(_titulo(c))})
                if presos:   # o urgente que divide o arquivo com um frio não sai até o frio ser revertido
                    print(f"::error::Congelamento: os commits [urgente] {', '.join(presos)} ficaram retidos junto com "
                          f"os frios {', '.join(frios)}; reverta os frios para publicá-los.")
            elif fora:
                _erro(f"{len(fora)} arquivo(s) do CRM mudados sem [urgente] na main, ex.: {fora[0]} (commits {', '.join(frios)}). "
                      "Reverta o PR ou aguarde 04/01 (deploy-pages e migrações rodam sozinhos às 08h; ponte, agenda e funções, por Run workflow); "
                      "correção urgente leva [urgente] no título do PR.")
    else:
        fora = bloqueia(hoje, modo, [l.strip() for l in sys.stdin if l.strip()])
        if fora:
            _erro(f"{len(fora)} arquivo(s) do CRM, ex.: {fora[0]}. Correção urgente: ponha [urgente] no título do PR.")
    print("congelamento: liberado")
