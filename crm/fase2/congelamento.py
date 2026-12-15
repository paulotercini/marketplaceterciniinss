"""F1297 (T2 · AGD-04): congelamento de publicações do CRM no recesso da virada To Do → CRM.

De 24/12/2026 a 03/01/2027 (horário de Brasília) nenhum PR que toque o CRM entra na main,
salvo o marcado "[urgente]" no título. Uso no CI: python3 crm/fase2/congelamento.py "<título>" < arquivos.txt
"""
import datetime as dt
import sys
from zoneinfo import ZoneInfo

INICIO, FIM = dt.date(2026, 12, 24), dt.date(2027, 1, 3)
PASTAS = ("crm/", "docs/crm/", ".github/workflows/supabase-")


def bloqueia(dia, titulo, arquivos):
    """Devolve os arquivos do CRM que o congelamento barra (lista vazia = liberado)."""
    if not (INICIO <= dia <= FIM) or "[urgente]" in (titulo or "").lower():
        return []
    return [a for a in arquivos if a.startswith(PASTAS)]


if __name__ == "__main__":
    hoje = dt.datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    barrados = bloqueia(hoje, sys.argv[1] if len(sys.argv) > 1 else "", [l.strip() for l in sys.stdin if l.strip()])
    if barrados:
        print(f"::error::Congelamento do CRM de {INICIO:%d/%m/%Y} a {FIM:%d/%m/%Y} (virada To Do → CRM). "
              f"{len(barrados)} arquivo(s) do CRM, ex.: {barrados[0]}. Correção urgente: ponha [urgente] no título do PR.")
        sys.exit(1)
    print("congelamento: liberado")
