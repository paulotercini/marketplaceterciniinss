#!/usr/bin/env python3
"""Conferência da leitura integral dos documentos do caso. Onda 222 (26/12/2026), etapa 0-C.

Compara peca.leitura.md com os arquivos: total de páginas, cobertura das páginas lidas e trecho literal
do começo, do meio e do fim. Grava no próprio registro a linha CONFERÊNCIA DA LEITURA.
Formato do registro em references/LEITURA-DOS-DOCUMENTOS.md.

Uso:  python3 conferir_leitura.py peca.leitura.md [--pasta <pasta dos documentos do caso>]
Saída: código 0 se PASSA e 1 se FALHA. Aceita PDF, imagem e texto (.txt ou .md, com \\f entre as páginas).
"""
import argparse, re, sys, unicodedata
from pathlib import Path

IMAGENS = {'.jpg', '.jpeg', '.png', '.tif', '.tiff', '.webp'}
MIN_TRECHO = 25          # letras e números do trecho literal
INTERVALO = 30           # páginas, no máximo, entre um trecho literal e o seguinte
FAIXA = {'Começo': (0, .34), 'Meio': (.2, .8), 'Fim': (.66, 1)}
LINHA = 'CONFERÊNCIA DA LEITURA:'


def norm(s):
    s = unicodedata.normalize('NFKD', s.lower())
    return ''.join(c for c in s if c.isalnum())


def paginas(arq):
    ext = arq.suffix.lower()
    if ext == '.pdf':
        from pypdf import PdfReader
        return [p.extract_text() or '' for p in PdfReader(str(arq)).pages]
    if ext in IMAGENS:
        return ['']
    if ext in ('.txt', '.md'):
        return arq.read_text(encoding='utf-8', errors='replace').rstrip('\f\n').split('\f')
    raise ValueError(f'formato {ext or "sem extensão"} não conferido, converta em PDF')


def intervalo(s):
    """'1-3, 5' vira {1, 2, 3, 5}; vazio ou 'nenhuma' vira conjunto vazio."""
    fora = set()
    for a, b in re.findall(r'(\d+)(?:\s*(?:-|–|a)\s*(\d+))?', s):
        fora.update(range(int(a), int(b or a) + 1))
    return fora


def conferir_doc(bloco, base):
    """Devolve (arquivo, erros, total, páginas por imagem, ilegíveis)."""
    arq = Path(bloco.split('\n', 1)[0].strip())
    arq = arq if arq.is_absolute() else base / arq
    campo = lambda n: (re.search(rf'^{n}:(.*)$', bloco, re.M) or [None, ''])[1]
    if not arq.is_file():
        return arq, ['arquivo não encontrado'], 0, set(), set()
    try:
        pags = [norm(p) for p in paginas(arq)]
    except Exception as e:
        return arq, [f'não foi possível abrir: {e}'], 0, set(), set()
    total, erros = len(pags), []
    lidas, imagem, ileg = (intervalo(campo(n)) for n in ('Lidas', 'Por imagem', 'Ilegíveis'))
    decl = intervalo(campo('Páginas'))
    if decl != {total}:
        erros.append(f'o arquivo tem {total} páginas, e o registro informa {campo("Páginas").strip() or "nada"}')
    todas = set(range(1, total + 1))
    if todas - lidas - ileg:
        erros.append(f'páginas sem leitura: {sorted(todas - lidas - ileg)}')
    if lidas & ileg:
        erros.append(f'páginas declaradas lidas e ilegíveis: {sorted(lidas & ileg)}')
    if (lidas | imagem | ileg) - todas:
        erros.append(f'páginas inexistentes no registro: {sorted((lidas | imagem | ileg) - todas)}')
    sem_texto = {i for i, p in enumerate(pags, 1) if len(p) < MIN_TRECHO}
    if (sem_texto & lidas) - imagem:
        erros.append(f'páginas sem camada de texto, a ler por OCR ou imagem e indicar em "Por imagem": {sorted((sem_texto & lidas) - imagem)}')
    if ileg == todas:
        return arq, erros, total, imagem, ileg
    # posição relativa de cada trecho no documento, com a página pesando igual
    vistos, usadas = set(), []
    for rot, (ini, fim) in FAIXA.items():
        achados = re.findall(rf'^{rot} \(p\. ?(\d+)\):\s*["“](.+?)["”]\s*$', bloco, re.M)
        if not achados:
            erros.append(f'falta o trecho literal do {rot.lower()}')
        for n, trecho in achados:
            n, t = int(n), norm(trecho)
            if n not in lidas or n not in todas:
                erros.append(f'{rot}: a p. {n} não consta das páginas lidas')
                continue
            if len(t) < MIN_TRECHO:
                erros.append(f'{rot} (p. {n}): trecho curto, com menos de {MIN_TRECHO} letras')
            if t in vistos:
                erros.append(f'{rot} (p. {n}): trecho repetido')
            vistos.add(t)
            usadas.append(n)
            if n in imagem:              # sem texto para comparar; a segunda leitura abre a imagem
                onde = [((n - 1) / total, n / total)]
            else:
                p = pags[n - 1]
                onde = [((n - 1 + m.start() / len(p)) / total, (n - 1 + (m.start() + len(t)) / len(p)) / total)
                        for m in re.finditer(f'(?={re.escape(t)})', p)] if t and p else []
                if not onde:
                    erros.append(f'{rot} (p. {n}): trecho não localizado na página')
                    continue
            if not any(a <= fim and b >= ini for a, b in onde):
                erros.append(f'{rot} (p. {n}): o trecho não está no {rot.lower()} do documento')
    marcos = [0] + sorted(usadas) + [total + 1]
    for a, b in zip(marcos, marcos[1:]):
        if usadas and b - a > INTERVALO + 1:
            erros.append(f'mais de {INTERVALO} páginas sem trecho literal, entre a p. {max(a, 1)} e a p. {min(b, total)}: acrescente linha Meio')
    return arq, erros, total, imagem, ileg


def conferir(reg, pasta=None):
    """Devolve (passou, linha de resultado, erros)."""
    txt = re.sub(rf'\n*^{LINHA}.*$', '', reg.read_text(encoding='utf-8').replace('\r', ''), flags=re.M).rstrip()
    corpo = re.split(r'^\W*SEGUNDA LEITURA\b', txt, flags=re.M)[0]
    blocos = re.split(r'^DOCUMENTO:', corpo, flags=re.M)[1:]
    erros, vistos, tot, img, ileg = [], set(), 0, 0, []
    for b in blocos:
        arq, e, n, i, g = conferir_doc(b, reg.parent)
        erros += [f'{arq.name}: {x}' for x in e]
        vistos.add(arq.resolve())
        tot, img = tot + n, img + len(i)
        if g:
            ileg.append(f'{arq.name}, p. {", ".join(map(str, sorted(g)))}')
    if not blocos:
        erros.append('nenhum DOCUMENTO no registro')
    if pasta:
        if not pasta.is_dir():
            erros.append(f'pasta não encontrada: {pasta}')
        for f in sorted(pasta.rglob('*')):
            if f.is_file() and not f.name.startswith(('peca.', '.')) and f.name.lower() != 'desktop.ini' and f.resolve() not in vistos:
                erros.append(f'{f.relative_to(pasta)}: documento da pasta fora do registro')
    res = f'{LINHA} {"FALHA" if erros else "PASSA"}, {len(blocos)} documentos, {tot} páginas, {img} por imagem'
    res += '. Ilegíveis, a informar ao titular: ' + '; '.join(ileg) if ileg else ', nenhuma ilegível'
    # a linha fica antes do bloco SEGUNDA LEITURA, que é preservado
    reg.write_text(corpo.rstrip() + '\n\n' + res + '\n' + ('\n' + txt[len(corpo):].strip() + '\n' if txt[len(corpo):].strip() else ''), encoding='utf-8')
    return not erros, res, erros


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('registro', type=Path)
    ap.add_argument('--pasta', type=Path)
    a = ap.parse_args()
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    ok, res, erros = conferir(a.registro, a.pasta)
    for e in erros:
        print('-', e)
    print(res)
    sys.exit(0 if ok else 1)
