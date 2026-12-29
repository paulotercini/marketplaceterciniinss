"""Autoteste da trava do alerta de Catanduva no md2docx.js (Onda 234).
Rodar: python3 teste_trava_catanduva.py (exige `npm install` nesta pasta)."""
import hashlib, os, subprocess, sys, tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
if not os.path.isdir(os.path.join(AQUI, 'node_modules', 'docx')):
    sys.exit('rode npm install em ' + AQUI)
LOGO = os.path.join(AQUI, '..', '..', 'base-peticao-previdenciaria-padrao-visual', 'assets', 'logo-tercini.PNG')
BASE = 'PONTOS CONTROVERTIDOS\nCONVENCIMENTO\nAplicação direta\n'

def converte(endereco, mapa):
    w = tempfile.mkdtemp()
    g = lambda n, t: open(os.path.join(w, n), 'w', encoding='utf-8').write(t)
    peca = f'@endereco: {endereco}\n\nTexto.\n'
    g('peca.md', peca)
    sha = hashlib.sha256(peca.encode()).hexdigest()[:12]
    g('peca.dossie.md', 'PARTE A, PROVA\nPARTE B, INFORMAÇÃO INTERNA\nDIVERGÊNCIAS\nALERTAS DE JUNTADA\nCORREÇÕES DO TITULAR\nFONTES NÃO LIDAS\n')
    g('peca.leitura.md', 'CONFERÊNCIA DA LEITURA: PASSA\n')
    g('peca.auditoria.md', f'AUDITORIA DA LEITURA: APROVADA\nAUDITORIA FINAL: APROVADA, peca.md {sha}\n')
    g('peca.cadeia.md', 'CADEIA DOS PEDIDOS\nO QUE ESCLARECER, CONECTAR OU REORGANIZAR\nADERÊNCIA À CONTROVÉRSIA\nLINGUAGEM DO JUÍZO\n')
    g('peca.revisao.md', 'REVISÃO APROFUNDADA\nVEREDITO DO CONSELHO\nMEDIÇÃO FINAL: PASSA\n')
    g('peca.controversia.md', BASE + mapa)
    r = subprocess.run(['node', os.path.join(AQUI, 'md2docx.js'), os.path.join(w, 'peca.md'), os.path.join(w, 's.docx'), '--logo', LOGO], capture_output=True, text=True)
    return r.returncode, r.stderr

JEF = 'Juizado Especial Federal de Catanduva/SP'
assert converte(JEF, '')[0] == 3                                  # sem o bloco, bloqueia
assert converte(JEF, 'ALERTA DE CATANDUVA\n')[0] == 3             # título sem alerta, bloqueia
assert converte(JEF, 'ALERTA DE CATANDUVA\n**Alerta de Catanduva: LTCAT.**\n')[0] == 0
assert converte(JEF, 'ALERTA DE CATANDUVA\nCatanduva: requisito de ruído atendido por PPP.\n')[0] == 0
assert converte('Juízo Federal de Ribeirão Preto/SP', '')[0] == 0  # outro foro não exige
print('ok')
