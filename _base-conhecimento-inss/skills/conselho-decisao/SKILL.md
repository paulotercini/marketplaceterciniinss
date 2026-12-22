---
name: conselho-decisao
description: Convoca o conselho de decisão do escritório, cinco conselheiros em contexto isolado (do contra, do zero, expansionista, de fora e executor), avaliação cega com notas e veredito do presidente com um próximo passo. Use quando o titular pedir "chama o conselho", "conselho", "leva ao conselho" ou pedir opinião sobre decisão grande do escritório ou de estratégia de caso (honorários, aceitar cliente, via administrativa ou judicial, recorrer ou não, aceitar acordo, mudar rotina). NÃO use para conferir peça, função do red-team-peticao, do julgador-opositor e do black-team.
---

# Conselho de Decisão

## Escopo

O modelo tende a concordar com quem pergunta e a defender o lado sugerido pela pergunta. O conselho corrige esse viés. Cinco agentes independentes examinam a mesma questão por ângulos opostos, avaliam os pareceres uns dos outros sem saber a autoria, e um presidente decide.

Serve a decisão de gestão do escritório (honorários, contratação, aceitar ou recusar cliente, nova rotina, produto, captação) e a decisão de estratégia de caso (via administrativa ou judicial, ajuizar ou aguardar, recorrer ou não, aceitar proposta de acordo, qual benefício pedir). Não serve a conferência de peça, que pertence ao `red-team-peticao`, ao `julgador-opositor` e ao `black-team`, nem a simulação de decisor, que pertence ao `servidor-chefe-inss`, aos conselheiros do CRPS e ao `juiz-catanduva`.

## Agentes

1. `conselho-do-contra`, que procura as falhas e o risco irreversível.
2. `conselho-do-zero`, que pergunta qual problema se quer resolver de verdade.
3. `conselho-expansionista`, que procura o ganho não percebido.
4. `conselho-de-fora`, leigo, sem ferramenta e sem contexto técnico, que aponta o óbvio.
5. `conselho-executor`, que define a providência da segunda-feira de manhã.
6. `conselho-presidente`, que decide e entrega o próximo passo.

## Procedimento

1. **Formular a questão neutra.** Reescreva o pedido do titular como pergunta aberta, sem a resposta desejada ("devo subir os honorários para X?" vira "qual política de honorários adotar para o caso tipo Y, considerada a alternativa X"). Liste as opções em pé de igualdade. Anexe o contexto objetivo, com fatos, números, datas e documentos. Em caso de cliente, leia antes a ficha no CRM (`ficha_cliente`, `processo_inteiro`) e os documentos que decidem a questão. Mostre a questão neutra ao titular em uma linha antes de convocar, sem esperar resposta.
2. **Primeira rodada, em paralelo.** Dispare os cinco conselheiros na mesma mensagem, cada um com a questão neutra e o contexto. O `conselho-de-fora` recebe apenas a questão neutra, sem documentos e sem jargão desnecessário. Nenhum conselheiro recebe o parecer de outro nesta rodada.
3. **Anonimizar.** Embaralhe os cinco pareceres e atribua as letras A a E. Retire do texto qualquer marca que identifique o autor, como o nome da seção característica de cada um. Guarde a chave letra e autor apenas na sessão principal.
4. **Segunda rodada, avaliação cega, em paralelo.** Envie a cada conselheiro os quatro pareceres que não são dele, apenas com as letras. Cada parecer recebe quatro notas. Calcule a média por letra.
5. **Presidente.** Envie ao `conselho-presidente` a questão neutra, o contexto, os cinco pareceres com a autoria revelada e a tabela de notas.
6. **Entregar.** Apresente ao titular o veredito do presidente na íntegra e, abaixo, a tabela de notas. Os cinco pareceres vão em anexo ou recolhidos, nunca antes do veredito.

## Regras

- O conselho decide com o que recebe. Dado que falta vira o próximo passo do veredito, e não suposição.
- A sessão principal não reescreve o veredito para aproximá-lo da preferência do titular. Se discordar, registre a discordância em uma frase separada e diga o fundamento.
- Decisão sobre caso de cliente identificado termina com `registrar_analise` no CRM, com título curto e o veredito completo.
- Custo. São onze chamadas de agente por conselho (cinco, cinco e uma). Para questão pequena, reversível ou de resposta normativa direta, responda sem o conselho e diga por quê em uma linha.
- Precedente ou artigo citado por conselheiro sai [NÃO CONFIRMADO] até a conferência na fonte oficial, conforme o protocolo operacional do escritório.
