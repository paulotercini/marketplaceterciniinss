#!/usr/bin/env python3
"""Tema escuro: gera, no fim de src/css/tema-v10.css, o valor escuro de toda cor da paleta (--p-*) e das variáveis de tema.

A luminosidade (OKLCH) se inverte e a matiz permanece: fundo claro vira fundo escuro e letra escura vira letra clara,
com o contraste preservado. Por isso a folha de estilo NÃO precisa de regra própria para o escuro: basta usar variável.
Cor nova na paleta ou em variável de componente: rode `python3 crm/fase2/tema_escuro.py` e depois o build_app.py.
O que foge da fórmula fica em AJUSTE (aqui) ou no bloco "Ajustes do tema escuro" da folha.

    python3 crm/fase2/tema_escuro.py             # regrava o bloco
    python3 crm/fase2/tema_escuro.py --conferir  # falha se o bloco estiver desatualizado
"""
import math, pathlib, re, sys

CSS = pathlib.Path(__file__).parent / "src/css"
JS = pathlib.Path(__file__).parent / "src/js/08-whatsapp.js"      # PER_CSS: folha da tela Perícias
INI, FIM = "/* TEMA-ESCURO:INICIO (gerado por tema_escuro.py; não edite à mão) */", "/* TEMA-ESCURO:FIM */"
# luminosidade clara -> escura; sempre decrescente, para preservar a ordem e o contraste
CURVA = [(0, .97), (.2, .94), (.3, .91), (.4, .86), (.5, .79), (.6, .71), (.7, .62), (.8, .47), (.85, .41), (.9, .35), (.95, .29), (1, .235)]
# neutros do tema: a página fica mais escura que o cartão, como no claro
AJUSTE = {"--fundo": "#131417", "--lateral": "#131417", "--lateral-ativo": "#26282D", "--lateral-hover": "#212328",
          "--placa": "#26282D", "--borda": "#34373E", "--borda-suave": "#2C2F35", "--borda-campo": "#7C808A",
          "--texto": "#ECEDEF", "--cinza": "#B4B9C2", "--cinza-claro": "#A3A9B4",
          # estrela e amarelo da Amanda continuam amarelos; superfícies neutras seguem a placa
          "--p-ambar-8": "#F5B800", "--p-ambar-9": "#C9A227", "--p-ambar-10": "#D9A400",
          "--p-ambar-3": "#26282D", "--p-cinza-2": "#2F3137", "--p-cinza-4": "#40434A",
          "--p-zap-fundo": "#17181B", "--p-branco": "#1D1E22", "--branco": "#1D1E22",
          "--fd-ficha": "#131417", "--fd-pontos": "#24262B"}


def oklch(h):
    h = h.lstrip("#"); h = "".join(c * 2 for c in h) if len(h) == 3 else h
    r, g, b = (c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
    l = (.4122214708 * r + .5363325363 * g + .0514459929 * b) ** (1 / 3)
    m = (.2119034982 * r + .6806995451 * g + .1073969566 * b) ** (1 / 3)
    s = (.0883024619 * r + .2817188376 * g + .6299787005 * b) ** (1 / 3)
    a, bb = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s
    return .2104542553 * l + .793617785 * m - .0040720468 * s, math.hypot(a, bb), math.atan2(bb, a)


def hexa(L, C, H):
    while True:                                    # fora do sRGB: reduz a saturação até caber
        a, b = C * math.cos(H), C * math.sin(H)
        l, m, s = (L + .3963377774 * a + .2158037573 * b) ** 3, (L - .1055613458 * a - .0638541728 * b) ** 3, (L - .0894841775 * a - 1.291485548 * b) ** 3
        rgb = (4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s)
        if all(-.0005 <= c <= 1.0005 for c in rgb) or C < .002: break
        C *= .96
    f = lambda c: round(255 * (12.92 * c if c <= .0031308 else 1.055 * c ** (1 / 2.4) - .055))
    return "#%02X%02X%02X" % tuple(f(min(1, max(0, c))) for c in rgb)


def escura(h):
    L, C, H = oklch(h)
    for (x0, y0), (x1, y1) in zip(CURVA, CURVA[1:]):
        if L <= x1 or x1 == 1: break
    return hexa(y0 + (y1 - y0) * min(1, (L - x0) / (x1 - x0)), C * (.85 if L < .7 else 1.15), H)


def seletor(s):
    s = s.strip()
    if s == ":root": return '[data-theme="dark"]'   # mesma força de :root: html[data-tema="v10"] continua a vencer
    if s.startswith("html[data-tema"): return s.replace("[data-theme]", "").replace("html", 'html[data-theme="dark"]', 1)
    return 'html[data-theme="dark"] ' + s


def gerar(folhas):
    sai = []
    for css in folhas:
        css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
        for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", css):
            sel = m[1].split(";")[-1].split("<style>")[-1].split('">')[-1] if "<" in m[1] else m[1]
            if "data-theme=" in sel: continue
            v = [(n, AJUSTE.get(n) if n in AJUSTE and ":is" not in sel and "." not in sel else escura(h))
                 for n, h in re.findall(r"(?<![\w-])(--[\w-]+)\s*:\s*(#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3})(?![0-9A-Fa-f])", m[2])]
            if v: sai.append(",".join(seletor(s) for s in sel.split(",")) + "{" + ";".join(f"{n}:{c}" for n, c in v) + "}")
    return "\n".join(sai)


def main():
    arq = CSS / "tema-v10.css"; tema = arq.read_text(encoding="utf-8")
    limpo = re.sub(re.escape(INI) + ".*?" + re.escape(FIM) + "\n", "", tema, flags=re.S)
    per = re.search(r'const PER_CSS = "(.*?\})', JS.read_text(encoding="utf-8"))[1]
    bloco = INI + "\n" + gerar([(CSS / "base.css").read_text(encoding="utf-8"), limpo, per]) + "\n" + FIM + "\n"
    marca = "/* Ajustes do tema escuro */"
    novo = limpo.replace(marca, bloco + marca, 1)
    assert bloco in novo, "falta o comentário " + marca
    if "--conferir" in sys.argv:
        if novo != tema: sys.exit("FALHOU  tema escuro desatualizado: rode python3 crm/fase2/tema_escuro.py")
        return print("PASSOU  tema escuro em dia com a paleta")
    arq.write_text(novo, encoding="utf-8"); print(f"tema escuro: {len(bloco)} bytes")


if __name__ == "__main__": main()
