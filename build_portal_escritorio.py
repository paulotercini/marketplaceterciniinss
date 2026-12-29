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

Rode sempre depois do build_portal_listas.py, que deixa sem processo a ficha do
caso que voltou ao Escritório. Ficha de quem não tem uma só nasce com
ESCRITORIO_NOVAS=true. Com --conferir, conta sem gravar.
"""
import json, datetime, os, re
from portal_common import (gravar_json, DATA_DIR, coletar_crm, split_blocks,
                           derivar, ler_ficha, gravar_ficha, frase_da_etapa,
                           prioridade_do_caso, so_conferir)
from build_portal_listas import _RESTO, _oracoes, anotacao, proximo_evento

LISTA_ESCRITORIO = "🙋 Escritório"


# F1561 · como na linha do tempo, a situação só sai da nota conhecida por inteiro. O trecho solto
# imputava ao cliente pendência já cumprida, de terceiro ou apenas a verificar ("ficou de trazer e já
# trouxe", "aguardando documentos do sindicato", "verificar se falta documento").
_COISA = r"(?:(?:o|a|os|as|com|e|de|do|da) |documentos?|relatorios?|laudos?|exames?|comprovantes?|endereco|residencia|medicos?|rg|cpf|ctps|cnis|ppp|carteira|trabalho|procuracao|assinad[oa]s?| )+"
_AGUARDA_CLIENTE = re.compile(
    rf"aguardando (?:os )?documentos? d[oa] cliente|aguardando (?:o |a )?cliente(?: (?:trazer|enviar|providenciar|retornar) {_COISA})?|"
    rf"(?:o |a )?cliente (?:vai|ira|precisa|ficou de) (?:trazer|enviar|providenciar) {_COISA}|falta(?:m)? (?:o |os )?documentos? d[oa] cliente")
_ELABORACAO = re.compile(
    r"(?:montar|fazer|redigir|minutar|elaborar|preparar) (?:a )?(?:peticao )?inicial|"
    r"(?:peticao )?inicial (?:pronta|concluida|em elaboracao)(?: para (?:distribuir|protocolar))?")
_RESTO_ELABORACAO = re.compile(r"pront[oa] para (?:distribuir|protocolar)|falta (?:so |somente |apenas )?(?:a )?revisao/assinatura(?: do paulo)?")


def _situacao(nota):
    primeira, *resto = _oracoes(nota[:400])
    if "?" not in nota and all(_RESTO.fullmatch(x) or _RESTO_ELABORACAO.fullmatch(x) for x in resto):
        if _AGUARDA_CLIENTE.fullmatch(primeira):
            return "Aguardando documento/providência do cliente"
        if _ELABORACAO.fullmatch(primeira):
            return "Em elaboração de petição pelo escritório"
    return "Em análise pelo escritório"


def infer_status(body):
    """A situação pelas notas do dia mais recente. Se elas divergem (o To Do grava todas com a mesma
    hora), a neutra."""
    blocos = split_blocks(body)
    ditas = {_situacao(anotacao(t)) for d, t in blocos if d == blocos[0][0]}
    return ditas.pop() if len(ditas) == 1 else "Em análise pelo escritório"


def main():
    meta = json.loads((DATA_DIR / "_meta.json").read_text(encoding="utf-8"))
    salt, iters = meta["salt"], meta["iter"]

    conferir, criar = so_conferir(), os.environ.get("ESCRITORIO_NOVAS") == "true"
    cpf2dn, casos = coletar_crm()
    by_cpf = {}
    for e in sorted(casos, key=prioridade_do_caso):
        if e["lista"] == LISTA_ESCRITORIO and e["cpf"] in cpf2dn:
            by_cpf.setdefault(e["cpf"], e)

    agora = datetime.datetime.now().strftime("%d/%m/%Y às %H:%M")
    gerados = novas = com_escritorio_novo = mudou = 0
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
            "proximo_evento": proximo_evento(e["pericia"]),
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
                    mudou += any(p.get(c) != esc_proc[c] for c in ("localizacao", "status"))
                    p.update({c: esc_proc[c] for c in ("localizacao", "status", "etapa", "proximo_evento")})
                    p.setdefault("origem", "auto")
                    processos.append(p)
            else:
                processos.append(p)                # INSS/Judicial/Conselho/etc.: intactos
        if not achou:
            processos.append(esc_proc)

        novas += not d0
        if not (d0 or criar or conferir):
            continue
        com_escritorio_novo += bool(d0) and not achou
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
    # na conferência, a ficha que o gerador das listas criaria também conta aqui como nova
    print(f"Escritorio: {novas} fichas novas{'' if criar or conferir else ' (não criadas)'}, {com_escritorio_novo} passam a ter o Escritório, {mudou} com situação diferente.")


if __name__ == "__main__":
    main()
