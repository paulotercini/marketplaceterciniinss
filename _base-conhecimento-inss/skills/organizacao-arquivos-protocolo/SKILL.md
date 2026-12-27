---
name: organizacao-arquivos-protocolo
description: "Organização dos arquivos para protocolo no PJe (JEF e Vara Federal do TRF3), no e-SAJ (TJSP) e no Meu INSS. Use SEMPRE em requerimento novo ao INSS, em ação judicial e em mandado de segurança, depois da peça pronta, no preenchimento do cadastro no PJe, quando o processo for distribuído, e sempre que o pedido for organizar, numerar, ordenar, separar, fatiar, renomear ou preparar os documentos para protocolar, distribuir ou juntar, e sempre que a skill inicial, a peticao-previdenciaria ou outra skill de peça chegar à montagem dos anexos. Define a ordem fixa dos documentos, a regra do documento assinado por terceiro, a renomeação no Google Drive, o nome curto de cada arquivo, os limites de tamanho de cada sistema, o script de conferência e o relatório de prontidão. Não redige peça e não protocola."
---

# Organização dos Arquivos para Protocolo

## 1. Escopo

Esta skill prepara, dentro do Google Drive, o jogo de arquivos que acompanha a peça no PJe, no e-SAJ ou no Meu INSS. Ela não redige a peça, não escolhe a prova de mérito e não protocola. A escolha do que juntar é da skill da peça (inicial, inicial-inss, peticao-previdenciaria ou a skill do ato), e esta skill recebe a lista, ordena, renomeia, divide e confere. Nada é protocolado, enviado ou apagado.

## 2. Ordem fixa dos documentos

A peça é o documento principal e recebe o número 00 (`00 - Peticao Inicial - DDMMAAAA.pdf`, `00 - Requerimento Administrativo - DDMMAAAA.pdf`). Os anexos seguem esta ordem, definida pelo titular em 24/12/2026:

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

`NN - <Tipo> - DDMMAAAA.pdf`, com NN de dois dígitos e a data do documento ou, na falta dela, a da montagem. É o padrão do escritório (nome mais DDMMAAAA) já usado na inicial e na inicial-inss.

O PJe recusa nome extenso ou com caractere especial, e a orientação dos tribunais é nome sucinto, de até cinco palavras, sem `% $ & ( ) @ !` e sem espaço duplo. Por isso:

- **Tipo com até quatro palavras**, sem acento, sem cedilha, sem parênteses e sem barra.
- **Nome inteiro com até 50 caracteres**, extensão incluída.
- O qualificador que identifica o documento vai no tipo de forma curta: `PPP Cica`, `Laudo Ortopedista`, `CTPS 1`.

| Ruim | Bom |
|------|-----|
| `Procuração Judicial assinada pelo cliente (versão final).pdf` | `01 - Procuracao - 24122026.pdf` |
| `PPP - Indústria Cica Ltda. (10/1995 a 03/2001).pdf` | `09 - PPP Cica - 15032001.pdf` |
| `scan0003.pdf` | `05 - Comprovante Endereco - 10122026.pdf` |
| `RG e CPF do declarante.pdf` | `07 - RG Declarante - 24122026.pdf` |

## 5. Limites de cada sistema

| Sistema | Por arquivo | Por envio | Por página, média | Fonte |
|---------|-------------|-----------|-------------------|-------|
| Meu INSS | **menos de 5 MB** | | | regra da casa, inicial-inss e base-meu-inss-pat-gerid-fluxo |
| PJe do TRF3 (Vara Federal e JEF) | 10 MB em PDF | sem limite de quantidade | 250 KB | FAQ do PJe do TRF3 e manual do peticionamento dos JEFs da 3ª Região |
| e-SAJ do TJSP | 30 MB | 80 MB | 300 KB | manual de petição inicial de 1º grau do e-SAJ e comunicado do TJSP |

No Meu INSS, todo arquivo de 5 MB ou mais é dividido. No PJe e no e-SAJ, o arquivo acima de 5 MB é aceito até o limite da tabela, e a atenção recai sobre o nome. A parte recebe o mesmo NN com letra: `09a - PPP Cica - 15032001.pdf`, `09b - PPP Cica - 15032001.pdf`. No e-SAJ, o conjunto acima de 80 MB segue em mais de um envio, e o relatório indica o que vai em cada um. Os limites mudam por ato do tribunal: antes do protocolo, confira o campo de arquivos suportados do sistema.

## 6. Subpasta de protocolo no Google Drive

Em todo requerimento novo ao INSS e em toda ação judicial, inclusive mandado de segurança, a skill cria, na pasta do cliente, uma subpasta com **todos** os arquivos do protocolo já renomeados e na ordem da seção 2: a peça final, os documentos e o cálculo do valor da causa. Os originais permanecem na pasta do cliente, intactos, e a subpasta recebe cópias. Fora desses dois casos (petição intercorrente, recurso, cumprimento de exigência), a subpasta é criada quando o pedido for organizar os arquivos.

1. Localize a pasta do cliente no Drive (`search_files`) e a lista de documentos definida pela skill da peça.
2. Crie a subpasta `Protocolo <INSS, PJe ou eSAJ> - DDMMAAAA`.
3. Documento que vai inteiro: copie-o para a subpasta já com o nome da seção 4 (`copy_file`).
4. Documento que precisa ser separado ou dividido: baixe-o (`download_file_content`), separe com `pypdf` um arquivo por documento, divida pelo limite da seção 5 e suba cada parte com o nome final (`create_file`).
5. Grave na subpasta a peça final em PDF (`00 - ...`) e o cálculo do valor da causa, quando houver.
6. Confira legibilidade e orientação; página em branco, girada ou ilegível é corrigida antes da subida.
7. Rode o script da seção 7 sobre a cópia local da subpasta. Arquivo reprovado é corrigido antes da entrega.
8. Arquivo que o conector do Drive recusar pelo tamanho (na prática, acima de cerca de 7,5 MB em `create_file`) é entregue como anexo da mensagem, com o nome final, e o titular é informado de que ele falta na subpasta. O original que já está no Drive se copia por `copy_file`, sem esse limite.
9. Apague os arquivos temporários locais.

## 7. Script de conferência

`scripts/conferir_protocolo.py <pasta> --sistema inss|pje|esaj` confere, antes da subida:

- tamanho de cada arquivo contra o limite do sistema, e o total do envio no e-SAJ;
- nome no padrão `NN - Tipo - DDMMAAAA.pdf`, até 50 caracteres, tipo com até quatro palavras e sem caractere especial;
- numeração sem salto e sem repetição;
- bloco de qualificação na ordem da seção 2.

Devolve `OK` ou a lista de reprovações, com o arquivo e a correção. `--teste` roda a autoverificação do script.

## 8. Tipo de documento no sistema

Cada arquivo recebe no sistema o tipo que corresponde a ele, e nunca "outros documentos" quando houver tipo próprio: procuração, declaração de hipossuficiência, documento de identificação, comprovante de residência, documentos diversos para as provas e planilha de cálculo para o valor da causa.

## 9. Relatório de prontidão

Na subpasta, `Indice - DDMMAAAA` (Google Doc, sem número), em duas partes:

- **Índice.** Tabela com NN, nome novo, nome do original na pasta do cliente, tamanho, tipo no sistema e, para a prova, o fato que ela demonstra e o item da peça que a cita.
- **Pronto para protocolar? SIM ou NÃO.** Sistema, foro e a lista de bloqueios, cada um com quem providencia: procuração sem assinatura, declaração sem documento do signatário, arquivo acima do limite, documento da ordem da seção 2 que falta (procuração, declaração, RG, comprovante, cálculo), documento citado na peça e ausente da pasta, documento na pasta e não citado na peça.

O documento que falta é informado ao titular antes do protocolo. No chat, a entrega segue as listas "Já temos" e "Falta", cada item com quem providencia ou onde obter.

## 10. Regras

- Todo documento juntado é citado na peça, e todo documento citado na peça está na subpasta. Antes da entrega, busca-se na peça cada ocorrência de "em anexo", e cada uma corresponde a um arquivo.
- Documento que prejudica o pedido não entra; a exclusão vai para a seção "NÃO JUNTAR" do parecer da skill da peça.
- O original na pasta do cliente não é renomeado, movido nem apagado. A subpasta recebe cópias renomeadas.
- Não protocolar, não distribuir e não enviar mensagem.
- Dado de cliente (nome, CPF, número de benefício) nunca vai para o repositório.

## 11. Cadastro no PJe, quando o titular pedir

Feito no navegador do titular, com a sessão já iniciada por ele. O preenchimento termina no rascunho gravado, e o protocolo é ato dele.

1. **Dados iniciais.** Matéria, jurisdição e classe, conforme o endereçamento da peça. No mandado de segurança, classe 120 (Mandado de Segurança Cível).
2. **Assunto** igual ao objeto da peça.
3. **Polo passivo.** No mandado de segurança, a autoridade coatora com o mesmo nome da peça e o INSS como pessoa jurídica interessada.
4. **Características.** Justiça gratuita, pedido de liminar (apenas em mandado de segurança), prioridade, quando houver, e valor da causa.
5. **Conferir** cada campo com a peça, gravar e informar o que resta ao titular: digitar o CPF da parte, anexar os arquivos na ordem da subpasta, assinar e protocolar.

Claude não digita CPF, senha nem certificado, não assina, não protocola e não exclui rascunho. Campo sem opção correspondente à peça volta ao titular em pergunta.

## 12. Conferência depois da distribuição

Quando o titular informar a distribuição, confere-se o processo na tela no mesmo dia:

1. número, vara e classe;
2. partes, autoridade coatora, gratuidade, liminar e valor da causa, comparados com a peça;
3. **lista de documentos protocolados, um a um, com o índice da seção 9 e com cada "em anexo" da peça**. O que faltou é informado de imediato, com o arquivo e o texto curto da petição de juntada;
4. anotação no CRM, com número, vara, data e pendências;
5. em mandado de segurança, consulta ao DJEN sobre como a vara sorteada decide a mesma matéria (concessão, denegação, liminar e motivo de extinção), com a indicação de que a contagem é automática quando não houver leitura integral.

## Três pilares

A demonstração do direito depende da correspondência entre cada documento e o fato que ele prova, conferida no índice da seção 9. O português correto dos nomes e do índice atende à `revisao-gramatical`. O convencimento foi definido antes, pela `convencimento-juridico`, e a ordem dos arquivos facilita ao julgador localizar a prova que decide.
