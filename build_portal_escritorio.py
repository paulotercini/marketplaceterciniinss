"""Gera/atualiza no portal do cliente as fichas da lista '🙋 Escritório'.

ADITIVO: nao mexe nas fichas ja publicadas das outras listas (INSS, Judicial,
Conselho de Recursos, Tarefas com Prazo). Apenas acrescenta/atualiza os
clientes cuja tarefa esta na lista Escritorio.

F1561 · a origem é o CRM (portal_common.coletar_crm), e não mais o To Do.

Privacidade: a lista Escritorio tem anotacoes internas sensiveis (senhas
gov.br nos checklists, dados medicos, estrategia). Por isso a ficha publica
do cliente recebe SOMENTE um status limpo inferido do conteudo — nunca o
corpo da tarefa, o checklist ou trechos das anotacoes.

Login: a chave do arquivo (data/<hash>.json) eh derivada de CPF+DN exatamente
como o app.js faz (PBKDF2-SHA256 200k + SHA-256, 16 bytes).

Rode depois do build_portal_listas.py. Com --conferir, conta sem gravar.
"""
import json, datetime, re, sys
from portal_common import (gravar_json, DATA_DIR, coletar_crm, split_blocks,
                           derivar, ler_ficha, gravar_ficha, frase_da_etapa)

LISTA_ESCRITORIO = "🙋 Escritório"


# Frases que indicam, SEM ambiguidade, uma pendência ABERTA do lado do cliente.
# Propositalmente específicas (exigem "cliente"/"documento"/"falta"): evita os
# falsos positivos do match solto antigo ('trazer ', 'procuração', e 'trouxe' —
# que significa o OPOSTO, o cliente já trouxe).
_AGUARDA_CLIENTE = (
    "aguardando documento", "aguardando o cliente", "aguardando a cliente",
    "aguardando providência do cliente", "aguardando providencia do cliente",
    "cliente vai trazer", "cliente irá trazer", "cliente ira trazer",
    "cliente vai enviar", "cliente irá enviar", "cliente ira enviar",
    "cliente precisa trazer", "cliente precisa enviar", "cliente vai providenciar",
    "precisa trazer o", "falta o cliente", "falta a cliente", "falta documento",
    "falta o documento", "faltam documentos", "falta o comprovante",
    "pendente com o cliente", "pendência do cliente", "pendencia do cliente",
    "aguardando o cliente trazer", "cliente ficou de trazer", "ficou de trazer",
    "trazer o comprovante", "enviar o documento", "passar para buscar",
)
# Frases que indicam trabalho EM ANDAMENTO no escritório (petição em elaboração,
# pronta, a protocolar/distribuir) — não é culpa/pendência do cliente.
_ELABORACAO = (
    "montar a inicial", "fazer a inicial", "redigir", "minutar",
    "elaborar a", "inicial pronta",
    "inicial concluíd", "inicial concluido", "pronto para distribuir",
    "pronta para distribuir", "pronto para protocolar", "pronta para protocolar",
    "aguardando assinatura", "revisão/assinatura", "revisão e assinatura",
    "deixar pronto", "deixa pronto", "em elaboração",
)


def _texto_recente(body):
    """Decide o status pela nota MAIS RECENTE (estado atual do caso), não pelo
    histórico inteiro — assim notas antigas de 'cliente vai trazer X' não
    contaminam um caso que já avançou."""
    blocks = split_blocks(body)
    if blocks:
        topo = blocks[0][0]                      # data mais recente
        return " \n ".join(t for d, t in blocks if d == topo
                            and not re.match(r"\W*(mensagem|whatsapp)", t, re.I)).lower()
    return (body or "").lower()


# F1561 · "não falta documento" e "falta documento do INSS" não são pendência do cliente
_NEGA = re.compile(r"\b(n[ãa]o|nem|sem|j[áa]|desist\w+)\b[^.;,\n]{0,30}$")
_DE_OUTREM = re.compile(r"^[^.;,\n]{0,15}\b(inss|empresa|hospital|m[ée]dic|cart[óo]rio|banco|prefeitura)")


def _afirma(frases, texto):
    return any(not _NEGA.search(texto[:m.start()]) and not _DE_OUTREM.search(texto[m.end():])
               for f in frases for m in re.finditer(re.escape(f), texto))


def infer_status(body):
    b = _texto_recente(body)
    if _afirma(_AGUARDA_CLIENTE, b):
        return "Aguardando documento/providência do cliente"
    if _afirma(_ELABORACAO, b):
        return "Em elaboração de petição pelo escritório"
    return "Em análise pelo escritório"


def main():
    meta = json.loads((DATA_DIR / "_meta.json").read_text(encoding="utf-8"))
    salt, iters = meta["salt"], meta["iter"]

    conferir = "--conferir" in sys.argv
    # uma ficha por CPF: o caso de anotação mais recente vem primeiro
    cpf2dn, casos = coletar_crm()
    by_cpf = {}
    for e in casos:
        if e["lista"] == LISTA_ESCRITORIO and e["cpf"] in cpf2dn:
            by_cpf.setdefault(e["cpf"], e)

    agora = datetime.datetime.now().strftime("%d/%m/%Y às %H:%M")
    gerados = 0
    for cpf, e in by_cpf.items():
        dn = cpf2dn[cpf]
        loc = infer_status(e["body"])
        etapa = frase_da_etapa((e.get("crm") or {}).get("etapa"))     # F120 · o que o escritório declarou no CRM
        esc_proc = {
            "lista": LISTA_ESCRITORIO,
            "localizacao": loc,
            "titulo_tarefa": e["nome"],
            # F120 · a etapa declarada no CRM fala mais que a frase fixa
            "status": etapa or "Em atendimento pelo escritório",
            "etapa": etapa or None,
            "proximo_evento": None,
            "timeline": [],
            "notas_publicas": [],
            "links_externos": [{
                "label": "Consultar no Meu INSS",
                "url": "https://meu.inss.gov.br/",
                "obs": "Use seu CPF e sua senha gov.br",
            }],
            "origem": "auto",
        }
        h, chave = derivar(cpf, dn, salt, iters)
        path = DATA_DIR / f"{h}.json"
        try:
            d0 = ler_ficha(path, chave, h) or {}
        except ValueError as err:
            print(f"   ! {err} (NAO regravada)")
            continue      # regravar por cima apagaria os processos das outras listas
        existentes = d0.get("processos", [])
        nome_existente = d0.get("nome")

        # MERGE não-destrutivo: preserva todos os processos de outras listas e os
        # processos Escritório CURADOS; para o Escritório auto, atualiza a
        # localizacao, a situacao e a etapa, mantendo o resto do registro.
        processos, achou = [], False
        for p in existentes:
            if p.get("lista") == LISTA_ESCRITORIO:
                achou = True
                if p.get("origem") == "curado":
                    processos.append(p)            # curado à mão: não toca
                else:
                    p.update({c: esc_proc[c] for c in ("localizacao", "status", "etapa")})
                    p.setdefault("origem", "auto")
                    processos.append(p)
            else:
                processos.append(p)                # INSS/Judicial/Conselho/etc.: intactos
        if not achou:
            processos.append(esc_proc)

        ficha = {
            "nome": nome_existente or e["nome"],
            "atualizado_em": agora,
            "processos": processos,
        }
        if not conferir:
            gravar_ficha(path, ficha, chave, h)
        gerados += 1

    # 3) atualiza _meta.json
    total = len([p for p in DATA_DIR.glob("*.json") if p.name != "_meta.json"])
    meta["total_clientes"] = total
    meta["atualizado_em"] = datetime.datetime.now().strftime("%d/%m/%Y %H:%M")
    if not conferir:
        gravar_json(DATA_DIR / "_meta.json", meta)

    print(f"Escritorio: {gerados} fichas {'conferidas, nada foi gravado' if conferir else 'gravadas'}. Total no portal: {total}.")


if __name__ == "__main__":
    main()
