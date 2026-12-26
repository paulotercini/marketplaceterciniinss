"""Autoteste da conferência da leitura (Onda 222). Rodar: python3 teste_conferir_leitura.py"""
import tempfile
from pathlib import Path
import conferir_leitura as c

d = Path(tempfile.mkdtemp())
pag = lambda i: f'Página {i} do laudo fictício. ' + ' '.join(f'achado{i}x{k} descrito' for k in range(20))
(d / 'laudo.txt').write_text('\f'.join(pag(i) for i in range(1, 11)), encoding='utf-8')
(d / 'curto.txt').write_text('Primeira frase do atestado fictício inicial. ' + 'Texto intermediário do atestado com dados médicos. ' * 1 + 'Última frase do atestado fictício, assinada.', encoding='utf-8')
tr = lambda i: f'"Pagina {i} do laudo fictício. achado{i}x0 descrito"'
BOM = f'''DOCUMENTO: laudo.txt
Páginas: 10
Lidas: 1-10
Por imagem: nenhuma
Ilegíveis: nenhuma
Começo (p. 1): {tr(1)}
Meio (p. 5): {tr(5)}
Fim (p. 10): {tr(10)}
'''
CURTO = '''
DOCUMENTO: curto.txt
Páginas: 1
Lidas: 1
Começo (p. 1): "Primeira frase do atestado fictício"
Meio (p. 1): "Texto intermediário do atestado com dados"
Fim (p. 1): "Última frase do atestado fictício, assinada"
'''
reg = d / 'peca.leitura.md'

def roda(txt, pasta=None):
    reg.write_text(txt, encoding='utf-8')
    return c.conferir(reg, pasta)

def falha(txt, motivo, pasta=None):
    ok, _, e = roda(txt, pasta)
    assert not ok and any(motivo in x for x in e), (motivo, e)

ok, _, e = roda(BOM + CURTO, d)
assert ok, e
falha(BOM, 'fora do registro', d)                                              # documento omitido
falha(BOM.replace('1-10', '1-4, 7-10'), 'páginas sem leitura: [5, 6]')          # leitura parcial
falha(BOM.replace('Páginas: 10', 'Páginas: 8'), 'tem 10 páginas')               # arquivo truncado
falha(BOM.replace(tr(10), '"trecho que não existe em página alguma"'), 'não localizado')
falha(BOM.replace(f'Fim (p. 10): {tr(10)}', f'Fim (p. 2): {tr(2)}'), 'não está no fim')
falha(BOM.replace(f'Meio (p. 5): {tr(5)}\n', ''), 'falta o trecho literal do meio')
falha('', 'nenhum DOCUMENTO')
ok, res, e = roda(BOM.replace('Lidas: 1-10', 'Lidas: 1-6, 8-10').replace('Ilegíveis: nenhuma', 'Ilegíveis: 7'))
assert ok and 'laudo.txt, p. 7' in res, (res, e)                                # ilegível é informada
# reexecução não duplica a linha e preserva a segunda leitura
roda(BOM + '\nSEGUNDA LEITURA: CONFIRMADA\nsem divergência\n'); c.conferir(reg)
t = reg.read_text(encoding='utf-8')
assert t.count(c.LINHA) == 1 and 'sem divergência' in t
# página sem camada de texto exige leitura por imagem; documento longo exige trechos intermediários
(d / 'longo.txt').write_text('\f'.join('' if i == 3 else pag(i) for i in range(1, 101)), encoding='utf-8')
L = f'DOCUMENTO: longo.txt\nPáginas: 100\nLidas: 1-100\nPor imagem: 3\nComeço (p. 1): {tr(1)}\nMeio (p. 50): {tr(50)}\nFim (p. 100): {tr(100)}\n'
falha(L.replace('Por imagem: 3\n', ''), 'sem camada de texto')
falha(L, 'mais de 30 páginas')
ok, _, e = roda(L.replace('Meio (p. 50)', f'Meio (p. 30): {tr(30)}\nMeio (p. 75): {tr(75)}\nMeio (p. 50)'))
assert ok, e
print('ok')
