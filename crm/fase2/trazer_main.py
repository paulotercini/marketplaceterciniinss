#!/usr/bin/env python3
"""Traz a main para o branch do PR e resolve sozinho os conflitos que não são de código (F1421).

    python3 crm/fase2/trazer_main.py           # fetch, merge, resolve, monta e faz o commit
    python3 crm/fase2/trazer_main.py --teste   # roda as provas deste arquivo

Por que existe: toda mudança do CRM mexe nos mesmos quatro pontos (app.html, a cópia docs/crm/index.html,
o número da versão em src/html/corpo.html e o fim do HISTORICO.md). Quando um PR entra na main, os outros
abertos ficam em conflito nesses pontos, e cada thread resolvia à mão. Aqui:
- app.html e docs/crm/index.html: remontados de src/ (build_app.py), nunca editados;
- HISTORICO.md: as duas entradas ficam (merge=union no .gitattributes);
- versão: o PR que subiu a versão fica com a da main + 1 (16.51 na main → 16.52);
- conflito em qualquer outro arquivo: para, lista os arquivos e deixa o merge aberto para resolver à mão;
- número F repetido (o mesmo F na main e no PR): avisa e diz o próximo livre (renumerar é decisão do PR).
"""
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
CORPO = "crm/fase2/src/html/corpo.html"
HIST = "crm/fase2/docs/HISTORICO.md"
GERADOS = {"crm/fase2/app.html", "docs/crm/index.html"}
VER = re.compile(r"versão (\d+)\.(\d+)")


def git(*a, ok=True):
    r = subprocess.run(["git", *a], cwd=RAIZ, capture_output=True, text=True)
    if ok and r.returncode:
        sys.exit(f"git {' '.join(a)} falhou:\n{r.stderr or r.stdout}")
    return r.stdout


def versao(texto):
    m = VER.search(texto or "")
    return (int(m[1]), int(m[2])) if m else None


def mais_um(v):
    return (v[0], v[1] + 1)


def com_versao(texto, v):
    return VER.sub(f"versão {v[0]}.{v[1]:02d}", texto, count=1)


def resolver_versao(texto):
    """Desfaz os blocos de conflito que diferem apenas no número da versão (fica o maior). None se sobrar conflito."""
    padrao = re.compile(r"<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n", re.S)

    def troca(m):
        a, b = m[1], m[2]
        if VER.sub("V", a) != VER.sub("V", b):
            raise ValueError
        return a if versao(a) >= versao(b) else b
    try:
        return padrao.sub(troca, texto)
    except ValueError:
        return None


def numeros_f(texto):
    return set(re.findall(r"^## F(\d+)", texto or "", re.M))


def principal():
    git("fetch", "origin", "main")
    if git("status", "--porcelain", "--untracked-files=no").strip():
        sys.exit("há mudanças sem commit: faça o commit antes de trazer a main.")
    base = git("merge-base", "HEAD", "origin/main").strip()
    mostrar = lambda ref, f: git("show", f"{ref}:{f}", ok=False)
    v_base, v_main, v_meu = (versao(mostrar(r, CORPO)) for r in (base, "origin/main", "HEAD"))
    f_meus = numeros_f(mostrar("HEAD", HIST)) - numeros_f(mostrar(base, HIST))
    f_main = numeros_f(mostrar("origin/main", HIST))

    r = subprocess.run(["git", "merge", "--no-ff", "--no-commit", "origin/main"], cwd=RAIZ, capture_output=True, text=True)
    if "Already up to date" in r.stdout:
        print("o branch já tem a main.")
        return 0
    conflitos = [f for f in git("diff", "--name-only", "--diff-filter=U").split() if f]
    sobra = []
    for f in conflitos:
        if f in GERADOS:
            git("checkout", "--theirs", "--", f)
        elif f == CORPO:
            texto = resolver_versao((RAIZ / f).read_text(encoding="utf-8"))
            if texto is None:
                sobra.append(f)
            else:
                (RAIZ / f).write_text(texto, encoding="utf-8")
        else:
            sobra.append(f)
    if sobra:
        print("conflito de código, resolva à mão e rode build_app.py antes do commit:\n  " + "\n  ".join(sobra))
        return 1

    # o PR que subiu a versão passa à frente da main; o que não subiu fica com a da main
    if v_meu and v_base and v_main and v_meu > v_base:
        alvo = mais_um(v_main) if v_meu <= v_main else v_meu
        corpo = RAIZ / CORPO
        corpo.write_text(com_versao(corpo.read_text(encoding="utf-8"), alvo), encoding="utf-8")
        print(f"versão: {v_meu[0]}.{v_meu[1]} → {alvo[0]}.{alvo[1]} (main em {v_main[0]}.{v_main[1]})")
    subprocess.run([sys.executable, str(RAIZ / "crm/fase2/build_app.py")], cwd=RAIZ, check=True)
    git("add", "--", CORPO, *GERADOS)
    git("commit", "--no-edit")
    repetidos = sorted(f_meus & f_main, key=int)
    if repetidos:
        livre = max(int(x) for x in f_main | f_meus) + 1
        print(f"AVISO: F{', F'.join(repetidos)} já existe na main; o próximo livre é F{livre}.")
    print("main trazida; falta o push.")
    return 0


def teste():
    assert versao("x versão 16.51 y") == (16, 51)
    assert com_versao("a versão 16.51 b", (16, 52)) == "a versão 16.52 b"
    c = "x\n<<<<<<< HEAD\n<span>versão 16.52</span>\n=======\n<span>versão 16.51</span>\n>>>>>>> origin/main\ny\n"
    assert resolver_versao(c) == "x\n<span>versão 16.52</span>\ny\n"
    assert resolver_versao(c.replace("<span>versão 16.51", "<b>versão 16.51")) is None
    assert numeros_f("## F1409 · a\n## F1411 · b\ntexto F1500") == {"1409", "1411"}
    print("trazer_main: 5/5 provas passaram")


if __name__ == "__main__":
    sys.exit(teste() if "--teste" in sys.argv else principal())
