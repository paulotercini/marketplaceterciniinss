# CLAUDE.md

## Regra primordial da redação

**Três pilares em todo texto do escritório: demonstrar o direito, escrever em português correto e convencer** (titular, 26/12/2026). Todo parágrafo passa pelo teste da função argumentativa: o que nada acrescenta à tese sai, sem retirar fato, prova, requisito e conta do ponto controvertido. Os seis vícios que saem sempre estão no HISTORICO.md, "Revisão semanal do CLAUDE.md (26.12.2026)".

Peça segue o manual único `_base-conhecimento-inss/skills/peticao-previdenciaria/references/ESTILO-MODELO.md` (regra nova altera esse arquivo), com a estratégia definida antes pela skill `convencimento-juridico`. Chat, parecer e relatório seguem `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`. Todo texto em português atende à skill `revisao-gramatical`, em conferência silenciosa.

## Regras de leitura (contexto)

- Nunca leia inteiros `crm/fase2/app.html` (60 mil linhas), `docs/crm/index.html` nem `crm/fase2/docs/HISTORICO.md`. Use `grep -n` e janelas de até 200 linhas.
- Toda saída longa passa por `| cut -c1-200 | head -40`.
- Histórico das funcionalidades (F1 a F631 e seguintes) e a versão antiga deste arquivo: `crm/fase2/docs/HISTORICO.md`, consultado por `grep`. Entrada nova vai lá, não aqui.

## Publicação

- **Edite em `crm/fase2/src/` e rode `python3 crm/fase2/build_app.py`** (monta `app.html` e `docs/crm/index.html`; CI roda `--conferir`). Quem editou o `app.html` direto roda `--absorver` antes. Ordem dos módulos: `src/modulos.txt`; `html/` (cabeça, corpo, fim), `css/` (base, tema-v10), `js/NN-área.js` nomeados pelo conteúdo predominante (ficha, casos, prazos, portais, whatsapp, agenda, honorarios, ia, atendimento), cortados entre blocos de topo. Para achar código: `grep -rn` em `src/`.

- Antes do merge, `git fetch origin main` e confira na main o próximo número F/versão livre (várias threads publicam em paralelo).
- **Merge do PR do CRM: `python3 crm/fase2/trazer_main.py --publicar <PR>`** com a verificação verde (F1438). Traz a main, remonta app.html e a cópia, junta o HISTORICO, põe a versão em main + 1 (também no cabeçalho da entrada) e faz o merge na hora, sem nova rodada, se a main não mexeu nos arquivos do PR; se mexeu, faz o push e pede nova rodada. Falha alheia ao PR (igual na main): `--forcar`. A suíte roda de novo na main, e a falha lá avisa o administrador. Só trazer a main, sem merge: sem argumento. Conflito em código para e lista os arquivos.
- `crm/fase2/migracoes/`: SQL aplicado pelo `supabase-migracoes.yml` ao entrar na main. Edge Functions em `crm/fase2/<função>/index.ts`; ponte do WhatsApp em `crm/fase2/ponte/`; extensões em `crm/fase2/extensao/` e `crm/fase2/dossie/`.
- Cor nova ou alterada na paleta: `python3 crm/fase2/tema_escuro.py` antes do build (gera o valor do tema escuro, F1612); `f1612.js` confere.
- Pílula (botão/selo): regra das pontas no HISTORICO.md (revisão 19.12.2026); `f839.js` confere.
- Testes: `crm/fase2/testes/` (tela, banco, funções) e `python3 -m pytest tests/ -q` (portal).

## Sigilo (repositório público)

- Nenhum nome, telefone ou CPF de cliente em código, migração, comentário, teste, commit ou PR. Em teste, telefone `5500000000NN` e nome "Cliente Teste".
- Fichas do portal (`docs/portal/data/`) só por `gravar_ficha()`/`ler_ficha()` em `portal_common.py`, sempre cifradas. `is_internal()` é a barreira de privacidade; classifique só o cabeçalho do bloco.
- Processo `origem: "curado"` nunca é regenerado.

## Outras partes

- Site: `python3 build_site.py`. Portal: gerado do CRM (F1561) pelo workflow manual `portal-cliente.yml` (`build_portal_listas.py`, depois `build_portal_escritorio.py`). Base de conhecimento: `_base-conhecimento-inss/` (ondas próprias, não misturar com portal).
- Dossiê do cliente: extensão em `crm/fase2/dossie/` (versão **0.21.0**). Ao subir o `manifest.json`, troque aqui e no marcador. <!-- dossie-versao: 0.21.0 -->

## Modo i-have-adhd

Sempre ativo, pela skill `.claude/skills/i-have-adhd` (lista completa no HISTORICO.md, mesma entrada): abrir pela próxima ação, numerar passos, fechar com uma providência de até dois minutos, até 5 itens por lista, sem preâmbulo nem fecho. "Modo normal" desliga até o fim da conversa.
