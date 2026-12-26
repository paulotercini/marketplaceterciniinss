"""Autoteste da comparação de versões (Onda 224). Rodar: python3 teste_comparar_versoes.py"""
import tempfile, zipfile
from pathlib import Path
import comparar_versoes as c

d = Path(tempfile.mkdtemp())
(d / 'a.md').write_text('## 1. DOS FATOS\n\nA autora trabalhou. O recurso é **tempestivo**.\n\nPede a reforma.', encoding='utf-8')
corpo = ('<w:p><w:t>1. DOS FATOS</w:t></w:p><w:p><w:t>A autora </w:t><w:t>trabalhou.</w:t></w:p>'
         '<w:p><w:delText>O recurso é tempestivo.</w:delText></w:p><w:p><w:t>Pede a reforma &amp; a DIB.</w:t></w:p>')
with zipfile.ZipFile(d / 'b.docx', 'w') as z:
    z.writestr('word/document.xml', corpo)
a, b = c.texto(d / 'a.md'), c.texto(d / 'b.docx')
assert c.comparar(a, a) == []
assert c.comparar(a, b) == [('O recurso é tempestivo. Pede a reforma.', 'Pede a reforma & a DIB.')], c.comparar(a, b)
(d / 'v.txt').write_text(' ', encoding='utf-8')
try:
    c.texto(d / 'v.txt'); raise SystemExit('arquivo sem texto deveria falhar')
except ValueError:
    pass
print('ok')
