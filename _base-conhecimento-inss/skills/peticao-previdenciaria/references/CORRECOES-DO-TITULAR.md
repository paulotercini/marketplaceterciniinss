# Correções do titular (etapas 0-C, 3 e 4)

A correção que o titular faz depois da entrega vale para as peças seguintes. Registra-se uma vez e se aplica sempre, sem que ele precise repeti-la. Decisão do titular de 26/12/2026.

## 1. Onde fica

No documento **"Correções do titular nas peças"**, do Google Drive do escritório, localizado pelo título. O repositório é público e não recebe esse registro. Documento não localizado se cria uma vez, com esse título exato, e o endereço se informa ao titular.

## 2. Ler, antes de redigir

Na etapa 0-C, lê-se o documento inteiro e copiam-se para o bloco CORREÇÕES DO TITULAR do `peca.dossie.md` as entradas que se aplicam à peça (as gerais, as do tipo de peça e as da espécie de benefício), ou "nenhuma aplicável". Sem acesso ao Drive, o bloco traz "não lidas" e a razão, e a mensagem de entrega informa o fato.

As entradas orientam a redação da etapa 1. Na etapa 3, a revisão confere cada uma no `peca.md`, e a descumprida é achado IMPORTANTE, que se corrige antes da conversão.

## 3. Registrar, depois da entrega

1. **Correção pedida na conversa.** O titular pede a mudança de peça já entregue. A mudança se aplica e se registra no mesmo turno.
2. **Peça alterada ou protocolada por ele.** Na etapa 0-C de nova peça do mesmo cliente, ou quando ele pedir, compara-se a peça entregue com a versão final que estiver na pasta ou nos autos: `python3 scripts/comparar_versoes.py entregue.pdf final.pdf`. O PDF da entrega é a base da comparação e não se sobrescreve.

Registra-se apenas a correção que serve a outra peça. Fato, data, número e nome do caso ficam fora, assim como o ajuste de fecho, de assinatura e de quebra de linha. A razão que o titular não disse se escreve como "não informada", e não se presume.

Cada entrada ocupa quatro linhas, acrescentadas ao fim do documento:

```
[DD/MM/AAAA] [geral, ou tipo de peça, ou espécie]
Antes: [o que a peça trazia, sem dado do cliente]
Regra: [o que fazer nas próximas peças, em uma frase]
Razão: [a que o titular deu, ou "não informada"]
```

**Nenhum dado de cliente entra no registro.** Correção igual a uma existente não se duplica: acrescenta-se a nova data à entrada. A que contraria entrada anterior a substitui, e a mais recente prevalece.

## 4. Limites

A correção registrada prevalece sobre as skills em redação, estrutura e preferência. Não autoriza fato sem prova, precedente não conferido nem tese contrária à lei. Quando houver esse conflito, a questão volta ao titular.

A entrada com duas datas ou mais, ou que valha para toda peça, é regra de redação. A mensagem de entrega propõe, em uma linha, a alteração do `ESTILO-MODELO.md`, que depende da autorização dele. Incorporada ao manual, a entrada recebe a anotação "no manual".

A mensagem ao titular informa em uma frase quantas correções foram aplicadas e qual foi registrada.
