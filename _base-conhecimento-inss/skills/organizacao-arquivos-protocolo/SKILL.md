---
name: organizacao-arquivos-protocolo
description: "Organização dos arquivos para protocolo no PJe (JEF e Vara Federal do TRF3) e no e-SAJ (TJSP). Use SEMPRE que o pedido for organizar, numerar, ordenar, separar, fatiar, renomear ou preparar os documentos para protocolar, distribuir ou juntar, e sempre que a skill inicial, a peticao-previdenciaria ou outra skill de peça chegar à montagem dos anexos. Define a ordem fixa dos documentos, a regra do documento assinado por terceiro, o nome de cada arquivo, os limites de tamanho de cada sistema e o relatório de prontidão. Não redige peça e não protocola."
---

# Organização dos Arquivos para Protocolo

## 1. Escopo

Esta skill prepara o jogo de arquivos que acompanha a peça no PJe ou no e-SAJ. Ela não redige a peça, não escolhe a prova de mérito e não protocola. A escolha do que juntar é da skill da peça (inicial, peticao-previdenciaria ou a skill do ato), e esta skill recebe a lista e a organiza. Nada é protocolado, enviado ou apagado.

## 2. Ordem fixa dos documentos

A peça é o documento principal e não recebe número. Os anexos seguem esta ordem, definida pelo titular em 24/12/2026:

| NN | Documento | Observação |
|----|-----------|------------|
| 01 | Procuração judicial | |
| 02 | Declaração de hipossuficiência | |
| 03 | Declaração de não recebimento de benefício | apenas quando existir |
| 04 | Documento de identificação (RG ou CNH) | |
| 05 | Comprovante de endereço | |
| 06 | CNIS | |
| 07 | Carteira de trabalho | |
| 08 | Processo administrativo | |
| 09 em diante | Documentos de prova | na ordem em que a peça os cita |
| último | Cálculo do valor da causa | |

O bloco de qualificação (procuração judicial, declaração de hipossuficiência, declaração de não recebimento de benefício, documento de identificação e comprovante de endereço) abre o jogo sempre, nessa ordem, em todo caso. Documento que o caso exigir fora desta tabela (termo de curatela, certidão de casamento, documento do representante legal, entre outros) é posicionado conforme o caso, mas nunca antes do bloco de qualificação, e os documentos de comprovação dos fatos vêm somente depois dele.

O número acompanha a posição real do arquivo. Documento ausente não deixa número vago: o seguinte ocupa a posição, e a numeração corre sem salto.

## 3. Documento assinado por terceiro

O documento firmado por pessoa diversa do segurado vem logo depois do documento que ele complementa e é seguido do documento de identificação de quem o assinou.

- **Declaração de endereço.** Comprovante de endereço em nome do terceiro, depois a declaração de endereço, depois o documento de identificação do declarante.
- **Outro documento de terceiro** (declaração de testemunha, de empregador ou de vizinho). Aplica-se a mesma regra: o documento e, em seguida, a identificação do signatário. Caso diverso dos descritos aqui vai ao titular em pergunta curta antes da montagem.

## 4. Nome de cada arquivo

`NN - <Tipo do Documento> - DDMMAAAA.pdf`, com NN de dois dígitos e a data da montagem. Exemplos:

- `01 - Procuracao Judicial - 24122026.pdf`
- `05 - Comprovante de Endereco - 24122026.pdf`
- `06 - Declaracao de Endereco - 24122026.pdf`
- `07 - Documento de Identificacao do Declarante - 24122026.pdf`

O nome vai sem acento e sem caractere especial, porque o PJe recusa ou corrompe nome longo e acentuado. O tipo nomeia o documento por extenso, com o qualificador que o identifica (perfil profissiográfico previdenciário, laudo médico de 12/03/2026), e nunca por nome genérico (documento, anexo, scan).

## 5. Limites de cada sistema

| Sistema | Por arquivo | Por envio | Por página, média | Fonte |
|---------|-------------|-----------|-------------------|-------|
| PJe do TRF3 (Vara Federal e JEF) | 10 MB em PDF | sem limite de quantidade | 250 KB | FAQ do PJe do TRF3 e manual do peticionamento dos JEFs da 3ª Região |
| e-SAJ do TJSP | 30 MB | 80 MB | 300 KB | manual de petição inicial de 1º grau do e-SAJ e comunicado do TJSP |

O arquivo acima do limite é dividido em partes que caibam, nomeadas `NN - <Tipo> - DDMMAAAA (parte 1 de N).pdf`, e as partes mantêm o mesmo NN. No e-SAJ, o conjunto acima de 80 MB segue em mais de um envio, e o relatório indica o que vai em cada um. Os limites mudam por ato do tribunal: antes do protocolo, confira o campo de arquivos suportados do sistema.

## 6. Montagem

1. Localize a pasta do cliente no Drive e a lista de documentos definida pela skill da peça.
2. Crie a subpasta `Documentos para Protocolo - DDMMAAAA` (na inicial, `Documentos da Peticao Inicial`). Os originais ficam intactos na pasta principal.
3. Separe o PDF que reúne vários documentos em um arquivo por documento, com `pypdf` (`PdfReader` e `PdfWriter` por faixa de páginas), e suba cada parte na subpasta.
4. Confira tamanho, legibilidade e orientação de cada página; página em branco, girada ou ilegível é corrigida antes da subida.
5. Nomeie e ordene pelas seções 2 a 4 e divida pelo limite da seção 5.
6. Apague os arquivos temporários locais.

## 7. Tipo de documento no sistema

Cada arquivo recebe no sistema o tipo que corresponde a ele, e nunca o tipo genérico "outros documentos" quando houver tipo próprio: procuração, declaração de hipossuficiência, documento de identificação, comprovante de residência, documentos diversos para as provas e planilha de cálculo para o valor da causa. O nome do arquivo repete o tipo para que a ordem se leia também na árvore de documentos dos autos.

## 8. Relatório de prontidão

Primeiro arquivo da subpasta, `00 - Indice de Protocolo - DDMMAAAA` (Google Doc), em duas partes:

- **Índice.** Tabela com NN, nome do arquivo, tamanho, tipo no sistema e, para a prova, o fato que ela demonstra e o item da peça que a cita.
- **Pronto para protocolar? SIM ou NÃO.** Sistema (PJe ou e-SAJ), foro e a lista de bloqueios, cada um com quem providencia: procuração sem assinatura, declaração sem documento do signatário, arquivo acima do limite, documento citado na peça e ausente da pasta, documento na pasta e não citado na peça.

No chat, a entrega segue as listas "Já temos" e "Falta", cada item com quem providencia ou onde obter.

## 9. Regras

- Todo documento juntado é citado na peça, e todo documento citado na peça está na subpasta.
- Documento que prejudica o pedido não entra; a exclusão vai para a seção "NÃO JUNTAR" do parecer da skill da peça.
- Não renomear, mover ou apagar original no Drive. Apenas criar na subpasta.
- Não protocolar, não distribuir e não enviar mensagem.
- Dado de cliente (nome, CPF, número de benefício) nunca vai para o repositório.
