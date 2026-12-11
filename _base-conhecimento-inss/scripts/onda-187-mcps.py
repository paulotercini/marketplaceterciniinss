# scripts/onda-187-mcps.py
# Onda 187 (29/11/2026). Troca o bloco "MCPs da casa" de skills e agentes pela remissão ao texto
# único de base-legislacao-fontes-primarias, seção "Protocolo de pesquisa obrigatória nas MCPs".
# A remissão preserva a consulta obrigatória e o controle da tese por decisões paradigma.
# Idempotente. Roda de qualquer pasta. Mudança futura de conector se faz no texto único, e não aqui.
import re, pathlib, sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SECAO = '`base-legislacao-fontes-primarias`, seção "Protocolo de pesquisa obrigatória nas MCPs"'

BLOCO_SKILL = ("## MCPs da casa\n\n"
    "Consulta obrigatória aos MCPs `normas`, `superiores`, `trf3`, `iurisprudencia` e `acervo` antes da redação, "
    "com as decisões paradigma como controle da tese e [NÃO CONFIRMADO] para o que não for lido na fonte oficial, "
    f"na forma de {SECAO}.\n\n")

BLOCO_AGENTE = ("## MCPs da casa\n\n"
    "Consulta obrigatória aos MCPs `normas`, `superiores`, `trf3`, `iurisprudencia` e `acervo` antes de WebSearch e de WebFetch, "
    "com as decisões paradigma como controle da tese, na ordem e com as ferramentas de "
    f"{SECAO} (arquivo `skills/base-legislacao-fontes-primarias/SKILL.md` do plugin). "
    "No parecer, todo achado de MCP sai marcado [NÃO CONFIRMADO] com o id devolvido pelo servidor, "
    "para a sessão principal conferir na fonte oficial, e nunca sobe a [CONFERIDO] dentro do agente.\n\n")

BLOCO = re.compile(r'^## MCPs da casa\n.*?(?=^## |\Z)', re.M | re.S)

def trocar(p, bloco):
    s = p.read_text(encoding='utf-8')
    if '## MCPs da casa' not in s:
        return False
    n = BLOCO.sub(lambda m: bloco if m.end() < len(s) else bloco.rstrip('\n') + '\n', s, count=1)
    if n != s:
        p.write_text(n, encoding='utf-8')
        return True
    return False

def main():
    alvo = RAIZ / 'skills' / 'base-legislacao-fontes-primarias' / 'SKILL.md'
    t = 0
    for p in sorted((RAIZ / 'skills').rglob('*.md')):
        t += trocar(p, BLOCO_SKILL)
    for p in sorted((RAIZ / 'agents').glob('*.md')):
        t += trocar(p, BLOCO_AGENTE)
    # conferência: nenhum bloco antigo e o texto único presente
    restos = [str(p) for p in RAIZ.rglob('*.md') if 'buscar_acordaos_trf3_jef' in p.read_text(encoding='utf-8')]
    assert 'Ordem única de consulta' in alvo.read_text(encoding='utf-8'), 'texto único ausente'
    print(f'{t} arquivos alterados; restos de buscar_acordaos_trf3_jef: {len(restos)}')
    for r in restos: print('  ', r)
    return 0

if __name__ == '__main__':
    sys.exit(main())
