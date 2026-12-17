# CLAUDE.md

## Regra primordial da redação

O texto do escritório, peça, parecer ou resposta, passa pelo **teste da função argumentativa** antes da entrega. Para cada parágrafo, pergunta-se o que a argumentação perderia se ele fosse excluído. Se a resposta for nada, o parágrafo sai.

Antes de melhorar a redação, identifica-se a função de cada parágrafo e marcam-se os que podem sair sem prejuízo à tese. Depois, confere-se se a exclusão preserva os fatos, as provas, os fundamentos e os requisitos jurídicos. Cinco vícios saem sempre:

1. **Adjetivo no lugar da prova** ("cristalinamente demonstrado", "flagrante ilegalidade"). Apresenta-se o elemento que demonstra, e o adjetivo sai.
2. **Parágrafo genérico** que explica instituto jurídico e serviria a qualquer petição. Explica-se qual conduta do INSS violou a norma no caso concreto.
3. **Repetição disfarçada de aprofundamento**, que reescreve a mesma conclusão com outras palavras.
4. **Conclusão sem demonstração**, que afirma o direito comprovado sem indicar a prova, o dado e o fato do caso.
5. **Antecipação de defesa não levantada** ("nem se diga que", "não se alegue que", "poder-se-ia objetar"), que refuta argumento ausente da contestação, do recurso e da decisão e entrega à parte contrária a matéria de defesa. A fragilidade se resolve pela prova e pelo fundamento positivo, sem nomear a objeção.

A extensão acompanha a complexidade do caso, e o teste não autoriza retirar fato ligado a prova, requisito legal enfrentado, cálculo ou transição entre frases.

Detalhe e aplicação na revisão: `_base-conhecimento-inss/skills/base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`, seção Regra primordial.

## Regras de leitura (contexto)

- Nunca leia inteiros `crm/fase2/app.html` (60 mil linhas), `docs/crm/index.html` nem `crm/fase2/docs/HISTORICO.md`. Use `grep -n` e janelas de até 200 linhas.
- Toda saída longa passa por `| cut -c1-200 | head -40`.
- Histórico das funcionalidades (F1 a F631 e seguintes) e a versão antiga deste arquivo: `crm/fase2/docs/HISTORICO.md`, consultado por `grep`. Entrada nova vai lá, não aqui.

## Publicação

- **Edite em `crm/fase2/src/` e rode `python3 crm/fase2/build_app.py`** (monta `app.html` e `docs/crm/index.html`; CI roda `--conferir`). Quem editou o `app.html` direto roda `--absorver` antes. Ordem dos módulos: `src/modulos.txt`; `html/` (cabeça, corpo, fim), `css/` (base, tema-v10), `js/NN-área.js` nomeados pelo conteúdo predominante (ficha, casos, prazos, portais, whatsapp, agenda, honorarios, ia, atendimento), cortados entre blocos de topo. Para achar código: `grep -rn` em `src/`.

- `crm/fase2/app.html` é o CRM inteiro; ao mudar, copie para `docs/crm/index.html` (o deploy confere com `cmp`).
- Antes do merge, `git fetch origin main` e confira na main o próximo número F/versão livre (várias threads publicam em paralelo).
- `crm/fase2/migracoes/`: SQL aplicado pelo `supabase-migracoes.yml` ao entrar na main. Edge Functions em `crm/fase2/<função>/index.ts`; ponte do WhatsApp em `crm/fase2/ponte/`; extensões em `crm/fase2/extensao/` e `crm/fase2/dossie/`.
- **Botão e selo em pílula** (raio = altura ÷ 2, regra do Paulo, 16.12.2026): texto na ponta = preenchimento escrito + 0,1073 × altura; ícone na ponta concêntrico, (altura − ícone) ÷ 2. Pílula nova entra no bloco `--ponta-k` do fim de `tema-v10.css` com `calc(Ppx + Hpx * var(--ponta-k))`; o `f839.js` barra a que ficar fora.
- Testes: `crm/fase2/testes/` (tela, banco, funções) e `python3 -m pytest tests/ -q` (portal).

## Sigilo (repositório público)

- Nenhum nome, telefone ou CPF de cliente em código, migração, comentário, teste, commit ou PR. Em teste, telefone `5500000000NN` e nome "Cliente Teste".
- Fichas do portal (`docs/portal/data/`) só por `gravar_ficha()`/`ler_ficha()` em `portal_common.py`, sempre cifradas. `is_internal()` é a barreira de privacidade; classifique só o cabeçalho do bloco.
- Processo `origem: "curado"` nunca é regenerado.

## Outras partes

- Site: `python3 build_site.py`. Portal: `graph_refresh.py` e `build_portal_listas.py`. Base de conhecimento: `_base-conhecimento-inss/` (ondas próprias, não misturar com portal).
- Dossiê do cliente: extensão em `crm/fase2/dossie/` (versão **0.18.0**). Ao subir o `manifest.json`, troque aqui e no marcador. <!-- dossie-versao: 0.18.0 -->
