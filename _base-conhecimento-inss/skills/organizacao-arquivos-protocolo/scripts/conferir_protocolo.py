#!/usr/bin/env python3
"""Confere a pasta de arquivos para protocolo: nome, tamanho, numeração e ordem.

Uso: conferir_protocolo.py <pasta> --sistema inss|pje|esaj
     conferir_protocolo.py --teste
"""
import os
import re
import sys
import tempfile

MB = 1024 * 1024
# (limite por arquivo, limite por envio); o Meu INSS exige arquivo MENOR que 5 MB
LIMITES = {"inss": (5 * MB, None), "pje": (10 * MB, None), "esaj": (30 * MB, 80 * MB)}
NOME = re.compile(r"^(\d{2})([a-z]?) - ([A-Za-z0-9]+(?: [A-Za-z0-9]+)*) - (\d{8})\.pdf$")
# bloco de qualificação na ordem da seção 2; o documento de terceiro vem logo após o comprovante
POSTOS = [
    (r"declarante|declaracao endereco", 5),
    (r"procuracao", 1),
    (r"hipossuficiencia|pobreza", 2),
    (r"nao recebimento", 3),
    (r"^(rg|cnh|identidade|identificacao)\b", 4),
    (r"comprovante endereco", 5),
]


def posto(tipo):
    t = tipo.lower()
    for padrao, p in POSTOS:
        if re.search(padrao, t):
            return p
    return 9


def conferir(pasta, sistema):
    limite, limite_envio = LIMITES[sistema]
    erros, itens, total = [], [], 0
    for nome in sorted(os.listdir(pasta)):
        caminho = os.path.join(pasta, nome)
        if not os.path.isfile(caminho) or nome.startswith("Indice"):  # o índice é Google Doc, sem número
            continue
        tam = os.path.getsize(caminho)
        total += tam
        if tam >= limite if sistema == "inss" else tam > limite:
            erros.append(f"{nome}: {tam / MB:.1f} MB, acima do limite de {limite // MB} MB; dividir em partes 'NNa', 'NNb'")
        if len(nome) > 50:
            erros.append(f"{nome}: {len(nome)} caracteres, máximo 50; encurtar o tipo")
        m = NOME.match(nome)
        if not m:
            erros.append(f"{nome}: fora do padrão 'NN - Tipo - DDMMAAAA.pdf' (sem acento, parênteses ou caractere especial)")
            continue
        nn, parte, tipo, _ = m.groups()
        if len(tipo.split()) > 4:
            erros.append(f"{nome}: tipo com mais de quatro palavras")
        itens.append((int(nn), parte, tipo, nome))
    if limite_envio and total > limite_envio:
        erros.append(f"envio com {total / MB:.1f} MB, acima de {limite_envio // MB} MB; separar em mais de um envio")
    anexos = [i for i in itens if i[0] != 0]  # 00 é a peça principal
    numeros = sorted({n for n, *_ in anexos})
    if numeros and numeros != list(range(numeros[0], numeros[0] + len(numeros))):
        erros.append(f"numeração com salto: {numeros}")
    if numeros and numeros[0] != 1:
        erros.append("numeração não começa em 01")
    vistos = set()
    for n, parte, _, nome in itens:
        if (n, parte) in vistos:
            erros.append(f"{nome}: número repetido")
        vistos.add((n, parte))
    ultimo = 0
    for n, parte, tipo, nome in sorted(anexos):
        p = posto(tipo)
        if p < ultimo:
            erros.append(f"{nome}: fora da ordem; o bloco procuração, hipossuficiência, não recebimento, identificação e comprovante de endereço vem antes")
        ultimo = max(ultimo, p)
    return erros


def _teste():
    with tempfile.TemporaryDirectory() as d:
        def cria(nome, tam=1000):
            with open(os.path.join(d, nome), "wb") as f:
                f.write(b"0" * tam)
        for nome in ["00 - Peticao Inicial - 26122026.pdf", "Indice - 26122026.pdf", "01 - Procuracao - 24122026.pdf", "02 - Declaracao Hipossuficiencia - 24122026.pdf",
                     "03 - RG - 24122026.pdf", "04 - Comprovante Endereco - 24122026.pdf",
                     "05 - Declaracao Endereco - 24122026.pdf", "06 - RG Declarante - 24122026.pdf",
                     "07 - CNIS - 24122026.pdf", "08a - PPP Cica - 15032001.pdf", "08b - PPP Cica - 15032001.pdf"]:
            cria(nome)
        assert conferir(d, "pje") == [], conferir(d, "pje")
        cria("09 - Laudo Ortopedista - 12032026.pdf", 5 * MB)
        assert conferir(d, "pje") == []
        assert any("limite de 5 MB" in e for e in conferir(d, "inss"))
        cria("10 - Procuracao Substabelecimento - 24122026.pdf")
        assert any("fora da ordem" in e for e in conferir(d, "pje"))
        os.remove(os.path.join(d, "10 - Procuracao Substabelecimento - 24122026.pdf"))
        cria("12 - Relatorio (final).pdf")
        erros = conferir(d, "pje")
        assert any("fora do padrão" in e for e in erros) and not any("salto" in e for e in erros)
        cria("12 - Calculo Valor da Causa Atualizado - 24122026.pdf")
        erros = conferir(d, "pje")
        assert any("salto" in e for e in erros) and any("quatro palavras" in e for e in erros)
    print("teste OK")


if __name__ == "__main__":
    if "--teste" in sys.argv:
        _teste()
        sys.exit(0)
    if len(sys.argv) != 4 or sys.argv[2] != "--sistema" or sys.argv[3] not in LIMITES:
        sys.exit(__doc__)
    erros = conferir(sys.argv[1], sys.argv[3])
    print("OK" if not erros else "\n".join(erros))
    sys.exit(1 if erros else 0)
