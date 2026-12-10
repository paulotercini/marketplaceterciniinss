"""F859 · responsável das tarefas do Microsoft To Do -> CRM. Roda no computador do escritório, a cada 30 min.

A Graph v1.0 não expõe a atribuição; o aplicativo To Do do Windows guarda uma cópia sincronizada em todosqlite.db,
com a tabela `assignments`. Este script lê uma CÓPIA desse banco (o original nunca é aberto nem alterado) e manda as
tarefas abertas atribuídas a todo_atribuicoes_aplicar() no Supabase. Nada se escreve no To Do.
Exige SUPABASE_URL e SUPABASE_SERVICE_KEY no ambiente (ou no arquivo .env ao lado deste script).
"""
import datetime, glob, json, os, pathlib, shutil, sqlite3, sys, tempfile, urllib.request

AQUI = pathlib.Path(__file__).resolve().parent
SQL = """select t.online_id, coalesce(m.display_name, a.assignee_display_name)
           from assignments a join tasks t on t.local_id = a.task_local_id
           left join members m on m.online_id = a.assignee_id
          where a.deleted = 0 and t.deleted = 0 and t.status != 'Completed' and t.online_id is not null
          group by 1, 2"""


def meu_dia(con, hoje):
    """F1070 · tarefas abertas no "Meu Dia" do To Do (a Graph não expõe). O app grava o dia em tasks.committed_date."""
    cols = {c[1] for c in con.execute("pragma table_info(tasks)")}
    if "committed_date" not in cols:
        return None
    return [t for (t,) in con.execute(
        "select online_id from tasks where deleted = 0 and status != 'Completed' and online_id is not null"
        " and substr(committed_date, 1, 10) = ?", (hoje,))]


def ler(caminho, hoje=None):
    with tempfile.TemporaryDirectory() as d:
        copia = os.path.join(d, "td.db")
        shutil.copy2(caminho, copia)
        con = sqlite3.connect(copia)
        try:
            return ([{"t": t, "r": r} for t, r in con.execute(SQL) if r],
                    meu_dia(con, hoje or datetime.date.today().isoformat()))
        finally:
            con.close()


def banco():
    achados = glob.glob(os.path.expandvars(r"%LOCALAPPDATA%\Packages\Microsoft.Todos_8wekyb3d8bbwe\LocalState\AccountsRoot\*\todosqlite.db"))
    if not achados:
        sys.exit("todosqlite.db não encontrado: o aplicativo Microsoft To Do está instalado e conectado?")
    return max(achados, key=os.path.getmtime)


def env():
    f = AQUI / ".env"
    if f.exists():
        for l in f.read_text(encoding="utf-8").splitlines():
            if "=" in l and not l.startswith("#"):
                k, v = l.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())
    return os.environ["SUPABASE_URL"].rstrip("/"), os.environ["SUPABASE_SERVICE_KEY"]


def enviar(url, chave, caminho, corpo, prefer=None):
    cab = {"apikey": chave, "Authorization": "Bearer " + chave, "Content-Type": "application/json"}
    if prefer:
        cab["Prefer"] = prefer
    req = urllib.request.Request(url + caminho, json.dumps(corpo).encode(), cab)
    with urllib.request.urlopen(req, timeout=60) as r:
        print(r.read().decode())


def main():
    linhas, md = ler(banco())
    url, chave = env()
    if md is not None:   # F1070 · Meu Dia do To Do vai a config_app (todo_meu_dia), lido pelo contador do CRM
        enviar(url, chave, "/rest/v1/config_app", [{"chave": "todo_meu_dia", "valor": json.dumps(
            {"dia": datetime.date.today().isoformat(), "ids": md,
             "em": datetime.datetime.now().isoformat(timespec="seconds")})}],
            "resolution=merge-duplicates,return=minimal")
    else:
        print("aviso: o banco do To Do não tem committed_date; Meu Dia não enviado")
    if not linhas:  # banco vazio ou app desconectado: não apagar as atribuições do CRM por engano
        sys.exit("nenhuma atribuição lida; nada enviado")
    enviar(url, chave, "/rest/v1/rpc/todo_atribuicoes_aplicar", {"p": linhas})


if __name__ == "__main__":
    main()
