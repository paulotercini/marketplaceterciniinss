"""Toda skill do plugin se liga aos três pilares (Onda 219)."""
import re
from pathlib import Path

SKILLS = Path(__file__).resolve().parents[1] / "_base-conhecimento-inss" / "skills"
SEM_TEXTO = {"carta-servicos-inss", "revisao-peticao"}  # gerador de página e redirecionamento


def test_toda_skill_se_liga_aos_pilares():
    faltam = []
    for arq in SKILLS.glob("*/SKILL.md"):
        nome = arq.parent.name
        if nome in SEM_TEXTO:
            continue
        m = re.search(r"^## Três pilares\n(.+?)(?=^## |\Z)", arq.read_text(encoding="utf-8"), re.M | re.S)
        if not m or "`" not in m[1]:
            faltam.append(nome)
    assert not faltam, faltam


def test_skills_dos_pilares_existem():
    for nome in ("peca-fato-controvertido", "convencimento-juridico", "revisao-gramatical", "peticao-previdenciaria"):
        assert (SKILLS / nome / "SKILL.md").exists(), nome
