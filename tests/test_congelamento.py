import datetime as dt
import importlib.util
import pathlib

_p = pathlib.Path(__file__).resolve().parents[1] / "crm/fase2/congelamento.py"
_s = importlib.util.spec_from_file_location("congelamento", _p)
c = importlib.util.module_from_spec(_s); _s.loader.exec_module(c)

CRM = ["crm/fase2/src/js/01-prazos.js", "README.md"]


def test_fora_da_janela_libera():
    assert c.bloqueia(dt.date(2026, 12, 23), "x", CRM) == []
    assert c.bloqueia(dt.date(2027, 1, 4), "x", CRM) == []


def test_dentro_da_janela_barra_so_o_crm():
    assert c.bloqueia(dt.date(2026, 12, 24), "x", CRM) == ["crm/fase2/src/js/01-prazos.js"]
    assert c.bloqueia(dt.date(2027, 1, 3), "x", ["docs/crm/index.html"]) == ["docs/crm/index.html"]
    assert c.bloqueia(dt.date(2026, 12, 30), "x", ["docs/portal/x.json", "README.md"]) == []


def test_urgente_libera():
    assert c.bloqueia(dt.date(2026, 12, 28), "Fix [URGENTE] ponte", CRM) == []


def test_pr_de_revert_passa():
    assert c.bloqueia(dt.date(2026, 12, 28), 'Revert "F9999 frio (#1)"', CRM) == []
    # o revert não desliga a barreira: workflow e o próprio script seguem pedindo [urgente]
    barreira = [".github/workflows/crm-sync.yml", "crm/fase2/congelamento.py", "crm/a.js"]
    assert c.bloqueia(dt.date(2026, 12, 28), 'Revert "x"', barreira) == barreira[:2]


def _repo(tmp_path, monkeypatch):
    import os
    import subprocess
    monkeypatch.chdir(tmp_path)

    def g(*a, data=None):
        env = {**os.environ, "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@exemplo.invalido",
               "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@exemplo.invalido"}
        if data:
            env["GIT_AUTHOR_DATE"] = env["GIT_COMMITTER_DATE"] = data
        return subprocess.run(["git", *a], check=True, capture_output=True, text=True, env=env).stdout.strip()

    def commit(arq, txt, msg, data):
        p = tmp_path / arq
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(txt)
        g("add", "-A")
        g("commit", "-q", "-m", msg, data=data)
        return g("rev-parse", "HEAD")
    g("init", "-q", "-b", "main")
    return g, commit


def test_main_pela_arvore_com_git_real(tmp_path, monkeypatch):
    g, commit = _repo(tmp_path, monkeypatch)
    commit("crm/a.js", "1", "base", "2026-12-20T10:00:00-03:00")
    titulos = {}
    tit = lambda sha: titulos.get(sha) or g("log", "-1", "--format=%s", sha)
    d = dt.date(2026, 12, 27)
    portal = commit("docs/portal/x.json", "1", "Portal (#1)", "2026-12-25T10:00:00-03:00")
    _, pa = c.estado_da_main(portal)
    assert c.barrados(d, pa, tit) == []
    frio = commit("crm/a.js", "2", "F9999 CRM (#2)", "2026-12-26T10:00:00-03:00")
    _, pa = c.estado_da_main(frio)
    assert c.barrados(d, pa, tit) == ["crm/a.js"]
    assert c.barrados(dt.date(2027, 1, 4), pa, tit) == []
    g("revert", "--no-edit", frio, data="2026-12-27T10:00:00-03:00")
    rev = g("rev-parse", "HEAD")
    _, pa = c.estado_da_main(rev)
    assert c.barrados(d, pa, tit) == []          # o revert devolve a véspera
    g("revert", "--no-edit", rev, data="2026-12-27T11:00:00-03:00")
    _, pa = c.estado_da_main(g("rev-parse", "HEAD"))
    assert c.barrados(d, pa, tit) == ["crm/a.js"]  # revert do revert volta a barrar
    urg = commit("crm/b.js", "1", "F9998 commit sem marca (#3)", "2026-12-28T10:00:00-03:00")
    titulos[urg] = "[urgente] ponte caiu"               # o título do PR vale, não o do commit
    _, pa = c.estado_da_main(urg)
    assert c.barrados(d, pa, tit) == ["crm/a.js"]
    # frio, revert e depois [urgente] no mesmo arquivo: o urgente passa
    frio2 = commit("crm/b.js", "2", "F9997 frio (#5)", "2026-12-28T11:00:00-03:00")
    g("revert", "--no-edit", frio2, data="2026-12-28T12:00:00-03:00")
    urg2 = commit("crm/b.js", "3", "x (#6)", "2026-12-28T13:00:00-03:00")
    titulos[urg2] = "[URGENTE] conserto"
    _, pa = c.estado_da_main(urg2)
    assert "crm/b.js" not in c.barrados(d, pa, tit)
    # merge commit: os arquivos do ramo contam pelo primeiro pai
    g("checkout", "-q", "-b", "ramo", urg2)
    commit("crm/c.js", "1", "ramo", "2026-12-23T10:00:00-03:00")
    g("checkout", "-q", "main")
    g("merge", "-q", "--no-ff", "-m", "Merge pull request #4", "ramo", data="2026-12-29T10:00:00-03:00")
    _, pa = c.estado_da_main(g("rev-parse", "HEAD"))
    assert "crm/c.js" in c.barrados(d, pa, tit)


def test_falha_fechada_sem_historico(tmp_path, monkeypatch):
    import subprocess

    import pytest
    g, commit = _repo(tmp_path, monkeypatch)
    sha = commit("crm/a.js", "1", "depois", "2026-12-26T10:00:00-03:00")
    with pytest.raises(RuntimeError):
        c.estado_da_main(sha)
    with pytest.raises(subprocess.CalledProcessError):
        c.estado_da_main("0" * 40)


def test_linha_de_comando_git_e_fixar(tmp_path, monkeypatch):
    import os
    import shutil
    import subprocess
    import sys
    g, commit = _repo(tmp_path, monkeypatch)
    (tmp_path / "crm/fase2").mkdir(parents=True)
    shutil.copy(_p, tmp_path / "crm/fase2/congelamento.py")
    commit("crm/a.js", "1", "base", "2026-12-20T10:00:00-03:00")
    commit("crm/a.js", "2", "F9999 frio (#1)", "2026-12-26T10:00:00-03:00")
    commit("crm/novo.js", "1", "F9998 frio (#2)", "2026-12-26T11:00:00-03:00")
    sha = g("rev-parse", "HEAD")
    env = {k: v for k, v in os.environ.items() if k not in ("GITHUB_REPOSITORY", "CONGELAMENTO_DESLIGADO", "CONGELAMENTO_VESPERA")}
    env["CONGELAMENTO_HOJE"] = "2026-12-27"   # sem GITHUB_REPOSITORY o título vem do commit, sem rede
    run = lambda *a, e=env: subprocess.run([sys.executable, "crm/fase2/congelamento.py", *a], capture_output=True, text=True, env=e)
    r = run("--git", sha)
    assert r.returncode == 1 and "crm/a.js" in r.stdout and sha[:8] in r.stdout   # nomeia o commit a reverter
    assert run("--git", sha, e={**env, "CONGELAMENTO_HOJE": "2027-01-04"}).returncode == 0
    r = run("--fixar", sha)
    assert r.returncode == 0 and (tmp_path / "crm/a.js").read_text() == "1" and not (tmp_path / "crm/novo.js").exists()
    # chave de emergência do administrador
    assert run("--git", sha, e={**env, "CONGELAMENTO_DESLIGADO": "sim"}).returncode == 0
    # porteiro da véspera: o PR da janela que desloca INICIO/FIM no próprio script não desliga a barreira
    # (JANELA_PORTEIRO fica de fora de propósito; mexer nele exige [urgente] no PR, limite aceito)
    g("checkout", "-q", "--", ".")
    s = (tmp_path / "crm/fase2/congelamento.py").read_text().replace("dt.date(2026, 12, 24), dt.date(2027, 1, 3)\n", "dt.date(2030, 1, 1), dt.date(2030, 1, 2)\n", 1)
    assert "2030" in s
    sha2 = commit("crm/fase2/congelamento.py", s, "F9996 frio (#3)", "2026-12-26T12:00:00-03:00")
    r = run("--git", sha2)
    assert r.returncode == 1 and "crm/" in r.stdout


def test_renomear_conta_como_mudanca(tmp_path, monkeypatch):
    g, commit = _repo(tmp_path, monkeypatch)
    commit("crm/a.js", "1", "base", "2026-12-20T10:00:00-03:00")
    g("mv", "crm/a.js", "crm/b.js")
    g("commit", "-q", "-m", "F9995 renomeia (#7)", data="2026-12-26T10:00:00-03:00")
    _, pa = c.estado_da_main(g("rev-parse", "HEAD"))
    tit = lambda sha: g("log", "-1", "--format=%s", sha)
    assert c.barrados(dt.date(2026, 12, 27), pa, tit) == ["crm/a.js", "crm/b.js"]


def test_deploy_por_prefixo_e_workflow_proprio(tmp_path, monkeypatch):
    import os
    import shutil
    import subprocess
    import sys
    g, commit = _repo(tmp_path, monkeypatch)
    (tmp_path / "crm/fase2").mkdir(parents=True)
    shutil.copy(_p, tmp_path / "crm/fase2/congelamento.py")
    commit("crm/fase2/ponte/a.js", "1", "base", "2026-12-20T10:00:00-03:00")
    commit("crm/fase2/app.html", "2", "F9999 frio (#1)", "2026-12-26T10:00:00-03:00")
    sha = g("rev-parse", "HEAD")
    env = {k: v for k, v in os.environ.items() if k not in ("GITHUB_REPOSITORY", "CONGELAMENTO_DESLIGADO", "CONGELAMENTO_VESPERA", "GITHUB_WORKFLOW_REF")}
    env["CONGELAMENTO_HOJE"] = "2026-12-27"
    run = lambda *a, e=env: subprocess.run([sys.executable, "crm/fase2/congelamento.py", *a], capture_output=True, text=True, env=e)
    assert run("--git", sha, "crm/fase2/ponte/").returncode == 0     # o app.html frio não segura a ponte
    assert run("--git", sha).returncode == 1
    wf = commit(".github/workflows/crm-sync.yml", "x", "F9998 frio (#2)", "2026-12-26T11:00:00-03:00")
    assert run("--git", wf, "crm/fase2/ponte/").returncode == 1      # workflow frio segura qualquer deploy
    outra = {**env, "GITHUB_WORKFLOW_REF": "x/y/.github/workflows/crm-coletas.yml@refs/heads/main"}
    assert run("--fixar", wf, e=outra).returncode == 0              # outro workflow: só volta à véspera no checkout
    g("checkout", "-q", "--", ".")
    propria = {**env, "GITHUB_WORKFLOW_REF": "x/y/.github/workflows/crm-sync.yml@refs/heads/main"}
    assert run("--fixar", wf, e=propria).returncode == 1            # o próprio workflow frio para a rotina


def test_porteiro_ausente_falha_fechada(tmp_path, monkeypatch):
    import os
    import shutil
    import subprocess
    import sys
    g, commit = _repo(tmp_path, monkeypatch)
    commit("crm/a.js", "1", "base sem o script", "2026-12-20T10:00:00-03:00")
    (tmp_path / "crm/fase2").mkdir(parents=True)
    shutil.copy(_p, tmp_path / "crm/fase2/congelamento.py")
    g("add", "-A"); g("commit", "-q", "-m", "[urgente] script (#1)", data="2026-12-26T10:00:00-03:00")
    env = {k: v for k, v in os.environ.items() if k not in ("GITHUB_REPOSITORY", "CONGELAMENTO_DESLIGADO", "CONGELAMENTO_VESPERA")}
    env["CONGELAMENTO_HOJE"] = "2026-12-27"
    r = subprocess.run([sys.executable, "crm/fase2/congelamento.py", "--git", g("rev-parse", "HEAD")], capture_output=True, text=True, env=env)
    assert r.returncode == 1 and "porteiro" in r.stdout


def test_revert_com_urgente_no_meio(tmp_path, monkeypatch):
    g, commit = _repo(tmp_path, monkeypatch)
    commit("crm/app.html", "1\n2\n3\n", "base", "2026-12-20T10:00:00-03:00")
    frio = commit("crm/app.html", "1f\n2\n3\n", "F9999 frio (#1)", "2026-12-26T10:00:00-03:00")
    commit("crm/app.html", "1f\n2\n3u\n", "[urgente] conserto (#2)", "2026-12-26T11:00:00-03:00")
    g("revert", "--no-edit", frio, data="2026-12-26T12:00:00-03:00")
    _, pa = c.estado_da_main(g("rev-parse", "HEAD"))
    tit = lambda sha: g("log", "-1", "--format=%s", sha)
    assert c.barrados(dt.date(2026, 12, 27), pa, tit) == []   # o revert tira o frio; fica só o urgente


def test_revert_com_edicao_a_mais_continua_barrado(tmp_path, monkeypatch):
    g, commit = _repo(tmp_path, monkeypatch)
    commit("crm/app.html", "1\n2\n3\n", "base", "2026-12-20T10:00:00-03:00")
    frio = commit("crm/app.html", "1f\n2\n3\n", "F9999 frio (#1)", "2026-12-26T10:00:00-03:00")
    commit("crm/app.html", "1\n2\n3x\n", f'Revert "F9999 frio (#1)"\n\nThis reverts commit {frio}.', "2026-12-26T11:00:00-03:00")
    _, pa = c.estado_da_main(g("rev-parse", "HEAD"))
    tit = lambda sha: g("log", "-1", "--format=%s", sha)
    assert c.barrados(dt.date(2026, 12, 27), pa, tit) == ["crm/app.html"]   # o revert que traz edição nova não libera


def test_revert_do_revert_com_urgente_no_meio(tmp_path, monkeypatch):
    g, commit = _repo(tmp_path, monkeypatch)
    commit("crm/app.html", "1\n2\n3\n", "base", "2026-12-20T10:00:00-03:00")
    frio = commit("crm/app.html", "1f\n2\n3\n", "F9999 frio (#1)", "2026-12-26T10:00:00-03:00")
    commit("crm/app.html", "1f\n2\n3u\n", "[urgente] conserto (#2)", "2026-12-26T11:00:00-03:00")
    g("revert", "--no-edit", frio, data="2026-12-26T12:00:00-03:00")
    g("revert", "--no-edit", g("rev-parse", "HEAD"), data="2026-12-26T13:00:00-03:00")
    _, pa = c.estado_da_main(g("rev-parse", "HEAD"))
    tit = lambda sha: g("log", "-1", "--format=%s", sha)
    assert c.barrados(dt.date(2026, 12, 27), pa, tit) == ["crm/app.html"]   # o frio voltou: barra de novo


def test_fixar_sinaliza_urgente_retido(tmp_path, monkeypatch):
    import os
    import shutil
    import subprocess
    import sys
    g, commit = _repo(tmp_path, monkeypatch)
    (tmp_path / "crm/fase2").mkdir(parents=True)
    shutil.copy(_p, tmp_path / "crm/fase2/congelamento.py")
    commit("crm/app.html", "1\n2\n3\n", "base", "2026-12-20T10:00:00-03:00")
    commit("crm/app.html", "1f\n2\n3\n", "F9999 frio (#1)", "2026-12-26T10:00:00-03:00")
    urg = commit("crm/app.html", "1f\n2\n3u\n", "[urgente] conserto (#2)", "2026-12-26T11:00:00-03:00")
    env = {k: v for k, v in os.environ.items() if k not in ("GITHUB_REPOSITORY", "CONGELAMENTO_DESLIGADO", "CONGELAMENTO_VESPERA", "GITHUB_WORKFLOW_REF")}
    env["CONGELAMENTO_HOJE"] = "2026-12-27"
    r = subprocess.run([sys.executable, "crm/fase2/congelamento.py", "--fixar", urg], capture_output=True, text=True, env=env)
    assert r.returncode == 0 and "::error::" in r.stdout and urg[:8] in r.stdout
    assert (tmp_path / "crm/app.html").read_text() == "1\n2\n3\n"


def test_apagar_depois_de_revert_por_mensagem_barra(tmp_path, monkeypatch):
    g, commit = _repo(tmp_path, monkeypatch)
    commit("crm/app.html", "1\n2\n3\n", "base", "2026-12-20T10:00:00-03:00")
    commit("crm/app.html", "1u\n2\n3\n", "[urgente] a (#1)", "2026-12-26T09:00:00-03:00")
    commit("crm/app.html", "1u\n2u\n3\n", "[urgente] b (#2)", "2026-12-26T09:30:00-03:00")
    frio = commit("crm/app.html", "1u\n2u\n3f\n", "F9999 frio (#3)", "2026-12-26T10:00:00-03:00")
    g("revert", "--no-edit", frio, data="2026-12-26T11:00:00-03:00")
    g("rm", "-q", "crm/app.html")
    g("commit", "-q", "-m", "F9998 apaga (#4)", data="2026-12-26T12:00:00-03:00")
    _, pa = c.estado_da_main(g("rev-parse", "HEAD"))
    tit = lambda sha: g("log", "-1", "--format=%s", sha)
    assert c.barrados(dt.date(2026, 12, 27), pa, tit) == ["crm/app.html"]


def test_cancelado_libera_na_linha_de_comando():
    import os, subprocess, sys
    env = {k: v for k, v in os.environ.items() if k not in ("CONGELAMENTO_HOJE", "CONGELAMENTO_DESLIGADO")}
    for a in (["--git", "HEAD"], ["--fixar", "HEAD"], ["Título qualquer"]):
        r = subprocess.run([sys.executable, "crm/fase2/congelamento.py", *a], input="crm/fase2/app.html\n",
                           capture_output=True, text=True, env=env)
        assert r.returncode == 0 and "cancelado" in r.stdout
