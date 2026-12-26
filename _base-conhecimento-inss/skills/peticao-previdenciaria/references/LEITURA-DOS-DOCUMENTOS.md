# Leitura dos documentos e dupla verificação (etapa 0-C)

"O item da prova e mapa deve retornar se foi lido o começo, meio e fim. É importante a dupla verificação para evitarmos uma leitura incompleta que contaminaria todo o restante." (titular, 26/12/2026)

O mapa da controvérsia se escreve apenas depois da primeira verificação, e a redação começa apenas depois da segunda. A declaração de que tudo foi lido não prova a leitura.

## 1. Obter o arquivo inteiro

1. Reúnem-se em uma pasta de trabalho os arquivos do caso, nas subpastas `autos/` e `fora-dos-autos/` do dossiê (`DOSSIE-DO-CASO.md`), e a leitura parte deles.
2. O `read_file_content` do Drive devolve no máximo 80 páginas de PDF, sem avisar. Usa-se o `download_file_content`, que traz o arquivo original.
3. O `ler_documento` e o `processo_inteiro` do CRM devolvem partes de 40 mil caracteres. Repete-se a chamada com `inicio` até o fim, e o texto completo se grava em `.txt`. Quando o original estiver no Drive, prefere-se o PDF, porque o `.txt` não permite conferir o total de páginas.
4. PDF sem camada de texto passa por OCR em português ou é lido como imagem, página a página.
5. Arquivo que não abre ou não pode ser baixado interrompe a etapa e é informado ao titular.

## 2. Primeira verificação, por script

Durante a leitura, grava-se `peca.leitura.md` ao lado de `peca.md`, com um bloco por documento:

```
DOCUMENTO: caminho/do/arquivo.pdf
Páginas: 42
Lidas: 1-6, 8-42
Por imagem: 3, 5
Ilegíveis: 7
Começo (p. 1): "trecho literal, de cinco palavras ou mais"
Meio (p. 21): "trecho literal"
Fim (p. 42): "trecho literal"
Achados: [o que decide, com a página, e o que for desfavorável]
```

Cada trecho ocupa uma linha e se copia do ponto lido, e não do cabeçalho repetido. Documento com mais de 30 páginas entre dois trechos recebe outras linhas `Meio`. Documento de uma página traz os três trechos da mesma página. Página lida como imagem entra em `Lidas` e em `Por imagem`. Página ilegível entra apenas em `Ilegíveis`.

Depois, roda-se `python3 scripts/conferir_leitura.py peca.leitura.md --pasta <pasta dos documentos>`. O script abre cada arquivo, compara o total real de páginas com as páginas lidas, localiza os trechos na página e na posição indicadas, aponta documento da pasta fora do registro e grava a linha `CONFERÊNCIA DA LEITURA`. FALHA se corrige com a leitura que faltou, nunca com ajuste do registro.

## 3. Segunda verificação, pelo auditor independente

O agente `base-conhecimento-inss:auditor-independente` roda duas vezes por peça e abre os originais nas duas. A mensagem de despacho traz apenas os caminhos dos arquivos, a espécie do benefício e o momento da auditoria. Quando houver as subpastas, informa que `fora-dos-autos/` não é prova. Não traz resumo, achado, tese nem conclusão de quem executou.

1. **Etapa 0-C, leitura e mapa.** Escrito o mapa, o agente relê os documentos e apenas depois confere o mapa com eles. Recebe os originais e o `peca.controversia.md`. O `peca.leitura.md` não segue, porque contém os achados da primeira leitura.
2. **Etapa 3-B, peça final.** Depois do conselho, o agente confere cada fato, data, valor e transcrição com o original e o cumprimento das etapas. Recebe os originais, o `peca.md` e todos os registros.

REPROVADA se corrige no mapa ou na peça, com releitura da página indicada, e volta ao mesmo agente para conferência dos trechos alterados. A divergência que persistir volta ao titular. O achado não se descarta sem a razão registrada.

O parecer se grava em `peca.auditoria.md`, com as linhas `AUDITORIA DA LEITURA: APROVADA` e `AUDITORIA FINAL: APROVADA, peca.md [12 caracteres]`, na forma devolvida pelo agente. Os 12 caracteres identificam o texto auditado, e o conversor recusa a peça alterada depois da auditoria. Por isso a data do `@fecho` se define antes da etapa 3-B.

Sem o agente disponível, a sessão executa o mesmo roteiro e informa ao titular que a auditoria não foi independente.

Alterado o registro ou recebido documento novo, repetem-se as duas verificações.

## 4. Retorno ao titular

A mensagem de entrega informa, em uma frase, o número de documentos e de páginas e a confirmação da leitura do começo, do meio e do fim nas duas verificações, com o resultado da auditoria final. Página ilegível é informada com o nome do documento e o número. Quando ela puder conter o fato que decide, a pergunta segue antes da redação.
