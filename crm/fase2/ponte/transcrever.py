# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["faster-whisper>=1.1", "av<16", "pillow"]  # av 16+ quebra o decode do faster-whisper 1.2
# ///
"""Transcreve os áudios do WhatsApp que a ponte grava no CRM.

    uv run transcrever.py            # fica ligado, ao lado do node ponte.js
    uv run transcrever.py --teste    # só a prova das regras, sem rede
    uv run transcrever.py --renomear-antigos   # F1262: renomeia pelo conteúdo os já salvos

Roda NESTA máquina (Whisper via faster-whisper): o áudio do cliente, que fala
de doença e de benefício, não sai do escritório. Lê o mesmo .env da ponte.

O que faz: de tempos em tempos procura áudio sem texto em zap_mensagens, baixa
do Storage, transcreve em português e grava a transcrição em `texto` (áudio do
WhatsApp não tem legenda, o campo está livre). Daí em diante a ficha, o
conector do Claude e o "↪ andamento" leem a transcrição sem mudar nada.

Modelo: WHISPER_MODELO no .env (padrão "large-v3-turbo", 20.10.2026: acerta bem mais
que o "small" em português, ~1,6 GB, leva mais ou menos o tempo do áudio; "small" é o
leve, para computador fraco). Na primeira vez baixa o modelo.
"""
import io
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

AQUI = Path(__file__).resolve().parent
TENTATIVAS = 3          # áudio que falha 3 vezes ganha um marcador e sai da fila
SEM_FALA = "[áudio sem fala]"
VOCABULARIO = ("Conversa de cliente com escritório de advocacia previdenciária: INSS, perícia, "
               "auxílio-doença, aposentadoria, BPC, LOAS, CNIS, benefício, recurso, procuração, "
               "Meu INSS, doutor, doutora.")
FALHOU = "[áudio não transcrito]"


def ler_env(arquivo: Path = AQUI / ".env") -> None:
    """Mesmo critério da ponte: o que já está no ambiente vence o .env."""
    if not arquivo.exists():
        return
    for linha in arquivo.read_text(encoding="utf-8").splitlines():
        if "=" in linha and not linha.lstrip().startswith("#"):
            k, v = linha.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip("\"'"))


def juntar(trechos) -> str:
    """Os pedaços do Whisper viram um texto só; nada dito vira o marcador."""
    t = " ".join(s.strip() for s in trechos if s and s.strip())
    return t or SEM_FALA


def log(*a):
    print(time.strftime("%d/%m/%Y, %H:%M:%S"), "·", *a, flush=True)


class Banco:
    def __init__(self):
        self.base = os.environ.get("SUPABASE_URL", "").rstrip("/")
        self.chave = os.environ.get("SUPABASE_SERVICE_KEY", "")
        self.balde = os.environ.get("BUCKET", "anexos")
        if not self.base or not self.chave:
            sys.exit("Falta SUPABASE_URL ou SUPABASE_SERVICE_KEY (no .env da ponte ou no ambiente).")

    def _pedir(self, caminho, metodo="GET", corpo=None, extra=None):
        h = {"apikey": self.chave, "Authorization": f"Bearer {self.chave}", **(extra or {})}
        dados = None
        if corpo is not None:
            dados = json.dumps(corpo).encode()
            h["Content-Type"] = "application/json"
        req = urllib.request.Request(self.base + caminho, data=dados, method=metodo, headers=h)
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.read()

    def pendentes(self, n=5):
        q = "select=id,midia_url&tipo=eq.audio&texto=is.null&midia_url=not.is.null&order=seq&limit=" + str(n)
        return json.loads(self._pedir("/rest/v1/zap_mensagens?" + q))

    def baixar(self, caminho):
        c = "/".join(urllib.parse.quote(p) for p in caminho.split("/"))
        return self._pedir(f"/storage/v1/object/authenticated/{self.balde}/{c}")

    # F191 · foto e documento do cliente que ainda não foram para o Drive
    def para_o_drive(self, desde, n=10):
        q = ("select=id,tipo,midia_url,midia_nome,midia_mime,momento,"
             "zap_conversas!inner(cliente_id,clientes!inner(nome,cpf))"
             "&direcao=eq.entrada&tipo=in.(imagem,documento)&midia_url=not.is.null&drive_em=is.null"
             f"&momento=gte.{desde}&zap_conversas.clientes.cpf=not.is.null&order=seq&limit={n}")
        return json.loads(self._pedir("/rest/v1/zap_mensagens?" + q))

    # F1585 · conversas sem CPF na ficha: documentos de quem agendou, e pastas cujo CPF já se conhece
    def sem_cpf(self, desde):
        return json.loads(self._pedir("/rest/v1/rpc/zap_drive_sem_cpf", "POST", {"p_desde": desde}))

    def com_cpf(self):
        return json.loads(self._pedir("/rest/v1/rpc/zap_drive_com_cpf", "POST", {}))

    def gravar_pasta(self, conversa, pasta):
        self._pedir(f"/rest/v1/zap_conversas?id=eq.{conversa}", "PATCH", {"pasta_drive": pasta}, {"Prefer": "return=minimal"})

    # F1262 · o nome do documento pelo conteúdo (Edge Function zap_nome_doc); "" se não souber
    def nome_doc(self, m):
        try:
            r = self._pedir("/functions/v1/zap_nome_doc", "POST",
                            {"midia_url": m["midia_url"], "midia_mime": m.get("midia_mime")})
            return json.loads(r).get("nome") or ""
        except Exception as e:
            log("nome pelo conteúdo:", e)
            return ""

    def marcar_drive(self, msg_id):
        self._pedir(f"/rest/v1/zap_mensagens?id=eq.{msg_id}", "PATCH",
                    {"drive_em": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}, {"Prefer": "return=minimal"})

    def gravar(self, msg_id, texto):
        # texto=is.null: se alguém escreveu à mão no meio, não passa por cima
        self._pedir(f"/rest/v1/zap_mensagens?id=eq.{msg_id}&texto=is.null", "PATCH",
                    {"texto": texto}, {"Prefer": "return=minimal"})


# ── F191 · foto e documento do cliente vão para a pasta dele no Drive, em PDF ──
# Mesma pasta da extensão do dossiê (achar_ou_criar: pelo #CPF, depois pelo
# nome; só cria se nada casar), na subpasta WhatsApp. Foto vira PDF; PDF vai
# como veio; outro formato (Word, planilha) vai no formato original.
# o antigo fica onde está, a não ser que DRIVE_DESDE (no .env) diga outra data;
# lido na hora, porque o .env só entra no ambiente em principal()
drive_desde = lambda: os.environ.get("DRIVE_DESDE", "2026-10-20")


def raiz_do_drive():
    try:
        with open(AQUI.parent / "dossie" / "host" / "dossie_host.json", encoding="utf-8-sig") as f:
            raiz = json.load(f)["raiz"]
        return raiz if os.path.isdir(raiz) else None
    except Exception:
        return None


def nome_no_drive(m, conteudo=""):
    """2026-10-20 1432 WhatsApp laudo.pdf — a data vem primeiro para ordenar.
    F1262: com o nome lido do conteúdo, "2026-10-20 Conta de luz.pdf" (pedido do Paulo, 14.12.2026)."""
    quando = time.strftime("%Y-%m-%d %H%M", time.localtime(
        time.mktime(time.strptime(m["momento"][:19], "%Y-%m-%dT%H:%M:%S")) - time.timezone))
    base = os.path.splitext(m.get("midia_nome") or "")[0] or ("foto" if m["tipo"] == "imagem" else "documento")
    ext = os.path.splitext(m.get("midia_nome") or "")[1].lower()
    if m["tipo"] == "imagem" or ext in ("", ".pdf"):
        ext = ".pdf"
    if conteudo:
        return f"{quando[:10]} {conteudo}{ext}"
    return f"{quando} WhatsApp {base}{ext}"


def em_pdf(dados, tipo):
    if tipo != "imagem":
        return dados
    from PIL import Image
    saida = io.BytesIO()
    Image.open(io.BytesIO(dados)).convert("RGB").save(saida, "PDF", resolution=150)
    return saida.getvalue()


# ── F1585 · cliente novo, ainda sem CPF: pasta com o nome dito no agendamento; com o CPF, a mesma pasta vira "Nome #CPF" ──
def cpfs_do_texto(textos):
    """CPFs com dígito verificador certo, sem repetir."""
    achados = set()
    for t in textos or []:
        for c in re.findall(r"(?<!\d)\d{3}\.?\s?\d{3}\.?\s?\d{3}[-\s]?\d{2}(?!\d)", t):
            d = re.sub(r"\D", "", c)
            dv = lambda n: str(sum(int(x) * (n + 1 - i) for i, x in enumerate(d[:n])) * 10 % 11 % 10)
            if len(set(d)) > 1 and dv(9) == d[9] and dv(10) == d[10]:
                achados.add(d)
    return achados


def pastas_de(raiz):
    return [p.path for letra in os.scandir(raiz) if letra.is_dir() for p in os.scandir(letra.path) if p.is_dir()]


def livre(destino):
    """O caminho, ou "(2)", "(3)" se já houver arquivo com esse nome."""
    base, ext = os.path.splitext(destino)
    n = 2
    while os.path.exists(destino):
        destino = f"{base} ({n}){ext}"; n += 1
    return destino


def pasta_sem_cpf(raiz, m):
    from dossie_host import capitalizar, chave_nome, seguro, sem_acento
    nome = capitalizar(m.get("nome") or "Cliente")
    iguais = [p for p in pastas_de(raiz) if chave_nome(os.path.basename(p)) == chave_nome(nome)]
    if m.get("pasta_drive"):
        atual = os.path.join(raiz, *m["pasta_drive"].split("/"))
        if os.path.isdir(atual):
            return atual
        if len(iguais) == 1:        # a equipe renomeou a pasta à mão (acrescentou o CPF, por exemplo)
            return iguais[0]
    if iguais or len(nome.split()) < 2:     # homônimo ou só o primeiro nome: nunca mistura documentos de duas pessoas
        nome = f"{nome} (tel. {m['telefone'][-4:]})"
    pasta = os.path.join(raiz, sem_acento(nome)[:1].upper(), seguro(nome))
    os.makedirs(pasta, exist_ok=True)
    return pasta


def ligar_cpf(raiz, c):
    """Devolve o caminho novo da pasta, ou None se ainda não dá para ligar com segurança."""
    from dossie_host import capitalizar, chave_nome, cpf_da_pasta, seguro, sem_acento
    velha = os.path.join(raiz, *c["pasta_drive"].split("/"))
    doc = {re.sub(r"\D", "", c["cpf"]).zfill(11)} if c.get("cpf") else cpfs_do_texto(c.get("textos"))
    if len(doc) != 1 or not os.path.isdir(velha):
        return None
    cpf, nome = doc.pop(), re.sub(r" \(tel\. \d+\)$", "", os.path.basename(velha))
    dona = next((p for p in pastas_de(raiz) if cpf_da_pasta(os.path.basename(p)) == cpf), None)
    if dona:
        if not c.get("cpf") and chave_nome(os.path.basename(dona)) != chave_nome(nome):
            return None         # o CPF escrito na conversa é de outra pessoa
        os.makedirs(os.path.join(dona, "WhatsApp"), exist_ok=True)
        zap = os.path.join(velha, "WhatsApp")
        for a in os.listdir(zap) if os.path.isdir(zap) else []:
            os.rename(os.path.join(zap, a), livre(os.path.join(dona, "WhatsApp", a)))
        for vazia in (zap, velha):
            if os.path.isdir(vazia) and not os.listdir(vazia):
                os.rmdir(vazia)
        return dona
    nome = capitalizar(c["nome"]) if c.get("nome") else nome
    nova = os.path.join(raiz, sem_acento(nome)[:1].upper(), seguro(f"{nome} #{cpf}"))
    os.makedirs(os.path.dirname(nova), exist_ok=True)
    os.rename(velha, nova)
    return nova


def clientes_novos(banco, raiz, falhas):
    rel = lambda p: os.path.relpath(p, raiz).replace(os.sep, "/")
    for c in banco.com_cpf():
        try:
            nova = ligar_cpf(raiz, c)
            if nova:
                banco.gravar_pasta(c["conversa_id"], rel(nova)); log("📁 pasta com CPF:", c["conversa_id"])
        except Exception as e:
            log(f"✗ pasta {c['conversa_id']}: {e}")
    feitas = {}         # o lote traz a pasta como estava antes da primeira foto
    for m in banco.sem_cpf(drive_desde()):
        if falhas.get(m["id"], 0) >= TENTATIVAS:
            continue
        try:
            pasta = feitas.get(m["conversa_id"]) or pasta_sem_cpf(raiz, m)
            if m.get("pasta_drive") != rel(pasta) and m["conversa_id"] not in feitas:
                banco.gravar_pasta(m["conversa_id"], rel(pasta))
            feitas[m["conversa_id"]] = pasta
            salvar_no_drive(banco, m, pasta)
        except Exception as e:
            falhas[m["id"]] = falhas.get(m["id"], 0) + 1
            log(f"✗ Drive {m['id']}: {e}")


def salvar_no_drive(banco, m, pasta):
    from dossie_host import seguro
    destino = os.path.join(pasta, "WhatsApp", seguro(nome_no_drive(m, banco.nome_doc(m))))
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    destino = livre(destino)            # dois documentos iguais no mesmo dia: "(2)", "(3)"
    with open(destino, "wb") as f:
        f.write(em_pdf(banco.baixar(m["midia_url"]), m["tipo"]))
    banco.marcar_drive(m["id"])
    log("📁", destino)


def levar_ao_drive(banco, falhas):
    raiz = raiz_do_drive()
    if not raiz:
        return
    sys.path.insert(0, str(AQUI.parent / "dossie" / "host"))
    from dossie_host import achar_ou_criar
    try:                # antes dos clientes com CPF: a pasta recebe o "#CPF" e achar_ou_criar já a encontra
        clientes_novos(banco, raiz, falhas)
    except Exception as e:
        log("Drive, cliente novo:", e)
    for m in banco.para_o_drive(drive_desde()):
        if falhas.get(m["id"], 0) >= TENTATIVAS:
            continue
        try:
            cli = m["zap_conversas"]["clientes"]
            pasta, _ = achar_ou_criar(raiz, cli["cpf"], cli.get("nome") or "")
            salvar_no_drive(banco, m, pasta)
        except Exception as e:
            falhas[m["id"]] = falhas.get(m["id"], 0) + 1
            log(f"✗ Drive {m['id']}: {e}")


def renomear_antigos(banco):
    """F1262 · uma vez: os arquivos já salvos como "... WhatsApp IMG-1.pdf" ganham o nome pelo conteúdo.
    shortcut: o arquivo "(2)" do mesmo minuto não se liga à mensagem e fica com o nome antigo."""
    raiz = raiz_do_drive()
    if not raiz:
        sys.exit("pasta do Drive não encontrada (dossie_host.json)")
    sys.path.insert(0, str(AQUI.parent / "dossie" / "host"))
    from dossie_host import achar_ou_criar, seguro
    ini, feitos = 0, 0
    while True:
        q = ("select=id,tipo,midia_url,midia_nome,midia_mime,momento,"
             "zap_conversas!inner(cliente_id,clientes!inner(nome,cpf))"
             "&direcao=eq.entrada&tipo=in.(imagem,documento)&midia_url=not.is.null&drive_em=not.is.null"
             f"&order=seq&limit=200&offset={ini}")
        lote = json.loads(banco._pedir("/rest/v1/zap_mensagens?" + q))
        if not lote:
            break
        ini += len(lote)
        for m in lote:
            try:
                cli = m["zap_conversas"]["clientes"]
                pasta, _ = achar_ou_criar(raiz, cli["cpf"], cli.get("nome") or "")
                velho = os.path.join(pasta, "WhatsApp", seguro(nome_no_drive(m)))
                if not os.path.exists(velho):
                    continue
                nome = banco.nome_doc(m)
                if not nome:
                    continue
                novo = os.path.join(pasta, "WhatsApp", seguro(nome_no_drive(m, nome)))
                base, ext = os.path.splitext(novo); n = 2
                while os.path.exists(novo):
                    novo = f"{base} ({n}){ext}"; n += 1
                os.rename(velho, novo); feitos += 1
                log("✎", novo)
            except Exception as e:
                log(f"✗ renomear {m['id']}: {e}")
    log(f"renomeados: {feitos}")


def principal():
    # o console do Windows não é UTF-8: sem isso, o 🎤 do log derruba o programa
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ler_env()
    banco = Banco()
    from faster_whisper import WhisperModel  # só aqui: o --teste não precisa dele
    nome = os.environ.get("WHISPER_MODELO", "large-v3-turbo")
    log(f"carregando o modelo {nome}… (na primeira vez ele é baixado)")
    modelo = WhisperModel(nome, device="cpu", compute_type="int8")
    log("pronto: transcrevendo os áudios que chegarem")
    falhas: dict[str, int] = {}
    falhas_drive: dict[str, int] = {}
    while True:
        try:
            levar_ao_drive(banco, falhas_drive)
        except Exception as e:
            log("Drive:", e)
        try:
            fila = banco.pendentes()
        except Exception as e:
            log("banco:", e); time.sleep(30); continue
        for m in fila:
            try:
                audio = banco.baixar(m["midia_url"])
                # o vocabulário do escritório orienta as palavras raras (INSS, CNIS, BPC);
                # sem condicionar no trecho anterior, um erro não se repete em cascata
                trechos, _ = modelo.transcribe(io.BytesIO(audio), language="pt", vad_filter=True,
                                               initial_prompt=VOCABULARIO, condition_on_previous_text=False)
                texto = juntar(s.text for s in trechos)
                banco.gravar(m["id"], texto)
                log("🎤", len(texto), "letras")
            except Exception as e:
                n = falhas[m["id"]] = falhas.get(m["id"], 0) + 1
                log(f"✗ áudio {m['id']}: {e} (tentativa {n})")
                if n >= TENTATIVAS:
                    try: banco.gravar(m["id"], FALHOU)
                    except Exception: pass
        time.sleep(int(os.environ.get("INTERVALO_TRANSCRICAO", "15")))


def teste():
    assert juntar([" Doutor,", " chegou a carta ", "do INSS. "]) == "Doutor, chegou a carta do INSS."
    assert juntar([]) == SEM_FALA and juntar(["  ", ""]) == SEM_FALA
    # nome no Drive: data e hora de Brasília primeiro; foto e PDF terminam em .pdf
    m = {"momento": "2026-10-20T17:32:00+00:00", "tipo": "imagem", "midia_nome": "IMG-1.jpg"}
    assert nome_no_drive(m) == "2026-10-20 1432 WhatsApp IMG-1.pdf", nome_no_drive(m)
    assert nome_no_drive({**m, "tipo": "documento", "midia_nome": "laudo.PDF"}).endswith("WhatsApp laudo.pdf")
    assert nome_no_drive({**m, "tipo": "documento", "midia_nome": "peticao.docx"}).endswith("peticao.docx")
    assert nome_no_drive(m, "Conta de luz") == "2026-10-20 Conta de luz.pdf"
    assert nome_no_drive({**m, "tipo": "documento", "midia_nome": "x.pdf"}, "RG") == "2026-10-20 RG.pdf"
    # F1585 · cliente novo: pasta pelo nome, homônimo separado, e a mesma pasta com o CPF
    import tempfile
    sys.path.insert(0, str(AQUI.parent / "dossie" / "host"))
    assert cpfs_do_texto(["meu cpf é 529.982.247-25", "52998224725", "111.111.111-11", "123.456.789-00"]) == {"52998224725"}
    with tempfile.TemporaryDirectory() as raiz:
        class Falso:
            fila, cpfs, pasta = [], [], {}
            def sem_cpf(self, d): return self.fila
            def com_cpf(self): return self.cpfs
            def gravar_pasta(self, c, p): self.pasta[c] = p
            def nome_doc(self, m): return "PPP"
            def baixar(self, u): return b"%PDF"
            def marcar_drive(self, i): pass
        b = Falso()
        doc = lambda i, conv, nome, fone, pasta=None: {"id": i, "tipo": "documento", "midia_url": "x", "midia_nome": "a.pdf",
            "momento": m["momento"], "conversa_id": conv, "telefone": fone, "nome": nome, "pasta_drive": pasta}
        b.fila = [doc("1", "c1", "CLIENTE TESTE", "5500000001"), doc("2", "c1", "CLIENTE TESTE", "5500000001"), doc("3", "c2", "Cliente Teste", "5500000002")]
        clientes_novos(b, raiz, {})
        assert b.pasta == {"c1": "C/Cliente Teste", "c2": "C/Cliente Teste (tel. 0002)"}, b.pasta
        assert len(os.listdir(os.path.join(raiz, "C", "Cliente Teste", "WhatsApp"))) == 2
        # o CPF escrito na conversa renomeia a pasta; o da segunda ficha, que já tem pasta, junta os documentos nela
        b.fila, b.cpfs = [], [{"conversa_id": "c1", "pasta_drive": "C/Cliente Teste", "nome": None, "cpf": None, "textos": ["529.982.247-25"]}]
        clientes_novos(b, raiz, {})
        assert b.pasta["c1"] == "C/Cliente Teste #52998224725" and os.path.isdir(os.path.join(raiz, b.pasta["c1"]))
        os.makedirs(os.path.join(raiz, "O", "Outra Pessoa #11144477735"))
        novo = {"conversa_id": "c2", "pasta_drive": "C/Cliente Teste (tel. 0002)", "nome": None, "cpf": None, "textos": ["111.444.777-35"]}
        assert ligar_cpf(raiz, novo) is None, "CPF de outra pessoa não junta"
        dona = ligar_cpf(raiz, {**novo, "nome": "Outra Pessoa", "cpf": "111.444.777-35"})
        assert os.listdir(os.path.join(dona, "WhatsApp")) == ["2026-10-20 PPP.pdf"] and not os.path.exists(os.path.join(raiz, novo["pasta_drive"]))
    print("transcrever.py: regras ok")


if __name__ == "__main__":
    if "--teste" in sys.argv:
        teste()
    elif "--renomear-antigos" in sys.argv:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace"); ler_env(); renomear_antigos(Banco())
    else:
        principal()
