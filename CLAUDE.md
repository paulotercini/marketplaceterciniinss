# CLAUDE.md

## Regra primordial da redação

**Três pilares, em todo texto do escritório: demonstrar o direito, escrever em português correto e convencer** (titular, 26/12/2026).

O texto do escritório, peça, parecer ou resposta, passa pelo **teste da função argumentativa** antes da entrega. Para cada parágrafo, pergunta-se o que a argumentação perderia se ele fosse excluído. Se a resposta for nada, o parágrafo sai.

Antes de melhorar a redação, identifica-se a função de cada parágrafo e marcam-se os que podem sair sem prejuízo à tese. Depois, confere-se se a exclusão preserva os fatos, as provas, os fundamentos e os requisitos jurídicos. Seis vícios saem sempre:

1. **Adjetivo no lugar da prova** ("cristalinamente demonstrado", "flagrante ilegalidade"). Apresenta-se o elemento que demonstra, e o adjetivo sai.
2. **Parágrafo genérico** que explica instituto jurídico e serviria a qualquer petição. Explica-se qual conduta do INSS violou a norma no caso concreto.
3. **Repetição disfarçada de aprofundamento**, que reescreve a mesma conclusão com outras palavras.
4. **Conclusão sem demonstração**, que afirma o direito comprovado sem indicar a prova, o dado e o fato do caso.
5. **Antecipação de defesa não levantada** ("nem se diga que", "não se alegue que", "poder-se-ia objetar"), que refuta argumento ausente da contestação, do recurso e da decisão e entrega à parte contrária a matéria de defesa. A fragilidade se resolve pela prova e pelo fundamento positivo, sem nomear a objeção.
6. **Densidade**, com data, ID, artigo e transcrição que não mudam a decisão. O ID aparece uma vez por ponto, e na dúvida o elemento sai da peça e fica no mapa.

O teste não autoriza retirar o fato, a prova, o requisito e a conta do ponto controvertido.

**A redação de peça segue um manual único**, que prevalece em conflito: `_base-conhecimento-inss/skills/peticao-previdenciaria/references/ESTILO-MODELO.md`. Regra nova de redação altera esse arquivo e nunca cria outra skill. A estratégia (quem decide, onde está a dúvida e qual fundamento abre) se define antes, pela skill `convencimento-juridico`, que não contém regra de redação. Chat, parecer e relatório seguem `base-protocolo-operacional-escritorio/references/PADRAO-DE-ESCRITA.md`. Todo texto em português, resposta de chat incluída, atende à skill `revisao-gramatical`, em conferência silenciosa.

## Regras de leitura (contexto)

- Nunca leia inteiros `crm/fase2/app.html` (60 mil linhas), `docs/crm/index.html` nem `crm/fase2/docs/HISTORICO.md`. Use `grep -n` e janelas de até 200 linhas.
- Toda saída longa passa por `| cut -c1-200 | head -40`.
- Histórico das funcionalidades (F1 a F631 e seguintes) e a versão antiga deste arquivo: `crm/fase2/docs/HISTORICO.md`, consultado por `grep`. Entrada nova vai lá, não aqui.

## Publicação

- **Edite em `crm/fase2/src/` e rode `python3 crm/fase2/build_app.py`** (monta `app.html` e `docs/crm/index.html`; CI roda `--conferir`). Quem editou o `app.html` direto roda `--absorver` antes. Ordem dos módulos: `src/modulos.txt`; `html/` (cabeça, corpo, fim), `css/` (base, tema-v10), `js/NN-área.js` nomeados pelo conteúdo predominante (ficha, casos, prazos, portais, whatsapp, agenda, honorarios, ia, atendimento), cortados entre blocos de topo. Para achar código: `grep -rn` em `src/`.

- Antes do merge, `git fetch origin main` e confira na main o próximo número F/versão livre (várias threads publicam em paralelo).
- **Merge do PR do CRM: `python3 crm/fase2/trazer_main.py --publicar <PR>`** com a verificação verde (F1438). Traz a main, remonta app.html e a cópia, junta o HISTORICO, põe a versão em main + 1 (também no cabeçalho da entrada) e faz o merge na hora, sem nova rodada, se a main não mexeu nos arquivos do PR; se mexeu, faz o push e pede nova rodada. Falha alheia ao PR (igual na main): `--forcar`. A suíte roda de novo na main, e a falha lá avisa o administrador. Só trazer a main, sem merge: sem argumento. Conflito em código para e lista os arquivos. Prova que falha na rodada paralela roda de novo sozinha e, se passar, fica como instável.
- `crm/fase2/migracoes/`: SQL aplicado pelo `supabase-migracoes.yml` ao entrar na main. Edge Functions em `crm/fase2/<função>/index.ts`; ponte do WhatsApp em `crm/fase2/ponte/`; extensões em `crm/fase2/extensao/` e `crm/fase2/dossie/`.
- Pílula (botão/selo): regra das pontas no HISTORICO.md (revisão 19.12.2026); `f839.js` confere.
- Testes: `crm/fase2/testes/` (tela, banco, funções) e `python3 -m pytest tests/ -q` (portal).

## Sigilo (repositório público)

- Nenhum nome, telefone ou CPF de cliente em código, migração, comentário, teste, commit ou PR. Em teste, telefone `5500000000NN` e nome "Cliente Teste".
- Fichas do portal (`docs/portal/data/`) só por `gravar_ficha()`/`ler_ficha()` em `portal_common.py`, sempre cifradas. `is_internal()` é a barreira de privacidade; classifique só o cabeçalho do bloco.
- Processo `origem: "curado"` nunca é regenerado.

## Outras partes

- Site: `python3 build_site.py`. Portal: `graph_refresh.py` e `build_portal_listas.py`. Base de conhecimento: `_base-conhecimento-inss/` (ondas próprias, não misturar com portal).
- Dossiê do cliente: extensão em `crm/fase2/dossie/` (versão **0.21.0**). Ao subir o `manifest.json`, troque aqui e no marcador. <!-- dossie-versao: 0.21.0 -->

## Modo i-have-adhd

Sempre ativo, em toda resposta:

1. Abrir pela próxima ação: comando, caminho, documento ou providência.
2. Numerar o trabalho de mais de um passo, uma ação por passo.
3. Fechar com uma única providência concreta, possível em até dois minutos.
4. Concluir o assunto atual antes de abrir outro.
5. Informar a cada resposta em que etapa o trabalho está.
6. Estimar tempo em unidade concreta, nunca "um pouco".
7. Mostrar o que passou a funcionar ou ficou pronto.
8. Erro: dizer onde, a causa e a correção, sem dramatizar.
9. Até 5 itens por lista, o mais relevante primeiro, sem omitir o que for necessário.
10. Sem preâmbulo, sem resumo final, sem fecho.

Exceções: explicar por inteiro quando o titular pedir explicação; confirmar antes de ação destrutiva; após três tentativas falhas, apontar a premissa duvidosa; pergunta curta se o pedido for ambíguo. "Modo normal" desliga até o fim da conversa.
