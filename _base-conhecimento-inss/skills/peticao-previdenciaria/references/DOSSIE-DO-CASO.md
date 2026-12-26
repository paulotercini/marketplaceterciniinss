# Dossiê do caso (primeiro passo da etapa 0-C)

"Seria importante verificar também as anotações do escritório, conversas do WhatsApp, pasta do Google Drive, etc., mas sempre partindo que a prova a ser trabalhada deve ser sempre a que está dentro do processo." (titular, 26/12/2026)

O dossiê se monta antes da leitura conferida e do mapa, e acompanha a peça até a auditoria final. **A peça se apoia apenas na Parte A.** Este é o texto único da regra, e as demais skills e os agentes remetem a ele.

## 1. Fontes, nesta ordem

Pelo conector CRM Tercini:

1. `buscar_clientes` e `ficha_cliente`, para os casos, as datas e os números.
2. `processo_inteiro`, para os autos judiciais, e `documentos_caso` com `ler_documento`, para as decisões e os anexos.
3. `documentos_drive` com `listar`, para a relação completa dos PDFs da pasta. Outros formatos se procuram pelo conector do Google Drive.
4. `anotacoes_caso` (`limite` 100), `tarefas_caso` e `analises_caso`.
5. `ler_conversa_whatsapp` pelo cliente (`quantas` 100). A ferramenta devolve as últimas mensagens, e a conversa maior entra em FONTES NÃO LIDAS como parcial.

6. O registro "Correções do titular nas peças", no Google Drive, na forma de `CORRECOES-DO-TITULAR.md`.

Consultam-se apenas as fontes do cliente da peça e o registro do item 6, que não contém dado de cliente. Sem o conector, ou sem o cliente no CRM, a fonte se declara não lida, e o trabalho segue com os autos.

## 2. O registro

Grava-se `peca.dossie.md` ao lado de `peca.md`. Cada item leva a origem (ID, nome do arquivo com a página, data da anotação ou da mensagem).

```
PARTE A, PROVA
[o que consta do processo, com o ID ou a folha]

PARTE B, INFORMAÇÃO INTERNA
[anotação, análise, tarefa, mensagem de WhatsApp e documento da pasta que não está no processo]

DIVERGÊNCIAS
[o que a Parte B contradiz ou acrescenta à Parte A, ou "nenhuma"]

ALERTAS DE JUNTADA
[documento fora do processo que muda um ponto, na forma do item 4, ou "nenhum"]

CORREÇÕES DO TITULAR
[entradas de CORRECOES-DO-TITULAR.md aplicáveis a esta peça, "nenhuma aplicável" ou "não lidas", com a razão]

FONTES NÃO LIDAS
[fonte e razão, ou "nenhuma"]
```

## 3. O que é prova em cada peça

| Peça | Parte A |
|---|---|
| Réplica, recurso, contrarrazões, embargos, manifestação e petição comum | O que está nos autos, incluído o processo administrativo juntado |
| Recurso ao CRPS e cumprimento de exigência | O que está no processo administrativo |
| Petição inicial e mandado de segurança | O processo administrativo e os documentos que serão juntados com a peça |
| Requerimento ao INSS | Os documentos que serão anexados ao pedido |

Nas duas últimas linhas ainda não há autos. O documento da pasta entra na Parte A quando constar da relação de anexos, com a indicação de que já foi ou não apresentado ao INSS, porque disso depende o termo inicial.

Os originais ficam em duas subpastas de trabalho, `autos/` (Parte A) e `fora-dos-autos/`. A leitura conferida alcança as duas.

A Parte B orienta a busca da prova, a escolha do pedido e a pergunta ao cliente. Nunca se cita na peça. O fato que existe apenas nela não se afirma na peça e gera a providência de obter o documento. Quando o relato do cliente contradiz a prova dos autos ou o que a peça afirmaria, a divergência volta ao titular antes da redação.

## 4. Alerta de juntada

O documento que está fora do processo e muda um ponto não entra na peça por iniciativa da sessão. Segue ao titular com quatro dados: o documento e a sua origem, o ponto que ele prova, o risco e a recomendação.

1. **Preclusão.** A juntada posterior à inicial depende das hipóteses e da justificativa do art. 435 do CPC (`base-cpc-prova-documental-juntada`).
2. **Tema 1124/STJ.** Informa-se se o documento foi apresentado ao INSS. A prova levada apenas a juízo pode deslocar o termo inicial dos efeitos financeiros (`tema-1124-instrucao-administrativa`).
3. **Efeito desfavorável.** O documento que também contém dado contrário ao cliente é informado com esse dado.

Autorizada a juntada, o documento passa à Parte A, com a justificativa na peça, e a leitura e o mapa se atualizam. Até lá, a peça se redige sem ele.

## 5. Quem recebe cada parte

| Destinatário | Recebe |
|---|---|
| `red-team-peticao`, `black-team` e juristas do conselho | Partes A e B |
| `julgador-opositor`, `juiz-catanduva` e demais decisores simulados | Apenas a Parte A, porque o julgador conhece apenas o processo |
| `auditor-independente` | Na etapa 0-C, as duas subpastas de originais, sem o dossiê. Na 3-B, também o `peca.dossie.md` |

O dossiê contém dado pessoal do cliente. Permanece na pasta de trabalho, não acompanha o protocolo e não se grava em repositório.

## 6. Retorno ao titular

A mensagem de entrega traz, em até três linhas, os alertas de juntada, as divergências e as fontes não lidas.
