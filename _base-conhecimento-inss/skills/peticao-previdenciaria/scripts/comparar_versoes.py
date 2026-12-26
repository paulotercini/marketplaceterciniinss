#!/usr/bin/env python3
"""Compara a peça entregue com a versão final do titular, frase a frase. Onda 224 (26/12/2026).

Uso: python3 comparar_versoes.py entregue.pdf final.pdf   (.pdf, .docx, .md ou .txt)
Regra de registro em references/CORRECOES-DO-TITULAR.md.
"""
import difflib, re, sys, zipfile
from html import unescape
from pathlib import Path


def texto(arq):
    arq = Path(arq)
    ext = arq.suffix.lower()
    if ext == '.pdf':
        from pypdf import PdfReader
        t = '\n'.join(p.extract_text() or '' for p in PdfReader(str(arq)).pages)
    elif ext == '.docx':
        x = zipfile.ZipFile(arq).read('word/document.xml').decode('utf-8')
        # o texto excluído em controle de alterações fica em w:delText e não entra
        t = unescape(re.sub(r'<[^>]+>', '', re.sub(r'<w:delText[ >].*?</w:delText>', '', re.sub(r'</w:p>|<w:(?:br|tab)\b[^>]*/>', ' ', x), flags=re.S)))
    elif ext in ('.md', '.txt'):
        t = re.sub(r'(?m)^(#+|>)\s*|\*+', '', arq.read_text(encoding='utf-8'))
    else:
        raise ValueError(f'formato {ext or "sem extensão"} não comparado')
    if not t.strip():
        raise ValueError(f'{arq.name} não tem camada de texto; compare pela imagem das páginas')
    return t


def frases(t):
    return re.split(r'(?<=[.;?!])\s+(?=[A-ZÀ-Ú0-9"“])', re.sub(r'\s+', ' ', t).strip())


def comparar(a, b):
    a, b = frases(a), frases(b)
    s = difflib.SequenceMatcher(None, a, b, autojunk=False)
    return [(' '.join(a[i:j]), ' '.join(b[k:l])) for op, i, j, k, l in s.get_opcodes() if op != 'equal']


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    try:
        difs = comparar(texto(sys.argv[1]), texto(sys.argv[2]))
    except (ValueError, OSError) as e:
        sys.exit(f'ERRO: {e}')
    for n, (x, y) in enumerate(difs, 1):
        print(f'{n}.\nENTREGUE: {x or "[nada]"}\nFINAL: {y or "[retirado]"}\n')
    print(f'{len(difs)} diferença(s).')
