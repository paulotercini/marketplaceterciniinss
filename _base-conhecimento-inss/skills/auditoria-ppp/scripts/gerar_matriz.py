"""Gera MATRIZ-ACEITACAO-AGENTES.csv e .md a partir do .json (fonte única). Uso: python3 scripts/gerar_matriz.py"""
import csv, json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent / "references"
INST = [("inss", "INSS"), ("crps", "CRPS"), ("catanduva", "Catanduva (Vara e JEF)"),
        ("recursais_sp", "Turmas Recursais SP"), ("trf3", "TRF3"), ("tnu_stj_stf", "TNU, STJ e STF")]
CAMPOS = ["id", "grupo", "agente", "periodo", "caracteristica"] + [k for k, _ in INST] + ["fundamento", "confirmacao", "providencia"]
SIGLA = {"ACEITA": "Aceita", "NEGA": "**Nega**", "DIVERGE": "Diverge", "CONDICIONAL": "Condicional", "NÃO LOCALIZADO": "Não localizado", "NÃO PESQUISADO": "Não pesquisado"}

dados = json.loads((R / "MATRIZ-ACEITACAO-AGENTES.json").read_text(encoding="utf-8"))
linhas = dados["linhas"]
for l in linhas:  # autoconferência
    assert set(l) == set(CAMPOS), l["id"]
    assert all(l[k] in SIGLA for k, _ in INST), l["id"]
assert len({l["id"] for l in linhas}) == len(linhas)

with open(R / "MATRIZ-ACEITACAO-AGENTES.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=CAMPOS, delimiter=";")
    w.writeheader(); w.writerows(linhas)

md = [dados["cabecalho_md"], ""]
grupo = None
for l in linhas:
    if l["grupo"] != grupo:
        grupo = l["grupo"]
        md += ["", f"## {grupo}", "", "| Id | Agente e característica | Período | " + " | ".join(n for _, n in INST) + " |",
               "|" + "---|" * (3 + len(INST))]
    md.append(f"| {l['id']} | {l['agente']} ({l['caracteristica']}) | {l['periodo']} | "
              + " | ".join(SIGLA[l[k]] for k, _ in INST) + " |")
md += ["", "## Fundamento, grau de confirmação e providência", ""]
for l in linhas:
    md.append(f"- **{l['id']}.** {l['fundamento']} *Confirmação:* {l['confirmacao']} *Providência:* {l['providencia']}")
(R / "MATRIZ-ACEITACAO-AGENTES.md").write_text("\n".join(md) + "\n", encoding="utf-8")
print(len(linhas), "linhas")
