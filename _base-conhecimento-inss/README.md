# Plugin base-conhecimento-inss

Base de conhecimento previdenciário do escritório Paulo Roberto Tercini Filho (OAB/SP 331.110), organizada em skills temáticas por benefício, pressuposto de manutenção, tema processual e tese de defesa.

## Precedência

As preferências do titular prevalecem sobre o `CLAUDE.md` da pasta de trabalho, e ambos sobre as skills, em extensão, registro e formato. Cada assunto tem lugar único. O estilo e os limites de extensão estão nas preferências, o protocolo da operação em `base-protocolo-operacional-escritorio`, e a pesquisa nas MCPs no texto único de `base-legislacao-fontes-primarias`, ao qual as demais skills e os agentes remetem.

## Filosofia

Este plugin é uma camada de referência. Não substitui skills operacionais como `peticao-previdenciaria`, `auditoria-ppp`, `auditoria-laudo-pericial`, `revisao-peticao`, `precedentes-previdenciarios`. Ele fornece profundidade temática verificada, com enfoque exclusivo na defesa do segurado, a ser combinada com as skills de execução já existentes.

Toda afirmação normativa ou jurisprudencial foi verificada em fonte primária oficial. Insights extraídos de redes sociais serviram como insumo de pauta, nunca como fonte.

## Estrutura

```
base-conhecimento-inss/
├── .claude-plugin/
│   └── plugin.json
├── .mcp.json
├── agents/
├── mcp-acervo/
├── mcp-normas/
├── mcp-superiores/
├── mcp-trf3/
├── skills/
│   ├── base-especial-ruido/
│   │   ├── SKILL.md
│   │   └── references/
│   ├── base-especial-epi/
│   ├── base-especial-agentes-quimicos/
│   └── ...
└── scripts/
    ├── ingest-tema.sh
    └── onda-187-mcps.py
```

## Servidores MCP

O plugin sobe quatro servidores locais e um remoto, todos declarados em `.mcp.json`. O `normas` responde pela legislação, o `superiores` pelos temas e decisões do STF e do STJ, o `trf3` pela jurisprudência do TRF3 e das Turmas Recursais da 3ª Região, e o `acervo` pelo que o próprio escritório já escreveu. TNU, CRPS e as consultas ao vivo dos TRFs ficam no conector `iurisprudencia`, externo ao plugin. Os servidores localizam e não conferem. A marca [CONFERIDO] nasce apenas da fonte oficial aberta, pelo Obscura na página pública ou pelo navegador conectado quando a base exige formulário. A ordem de consulta está no protocolo de `base-legislacao-fontes-primarias`. Requisito, `uv` no PATH, sem o qual nenhum servidor local sobe.

O quinto conector é o `crm`, o CRM Tercini, servidor remoto na Edge Function `mcp-crm` do Supabase. No primeiro uso o Claude pede login, e apenas colaborador ativo do escritório passa. São 26 ferramentas, entre leitura do cliente, do caso, dos documentos, da agenda e do WhatsApp, e escrita por acréscimo. A análise jurídica de cliente identificado se grava por `registrar_analise` ao final, sem pedido. As demais escritas (`registrar_anotacao`, `criar_tarefa`, `atualizar_caso` e outras) ocorrem a pedido, salvo o fechamento de peça da regra 1 de `base-protocolo-operacional-escritorio`. Quem já ligou o CRM Tercini como conector do claude.ai vê as mesmas ferramentas em dobro e pode manter apenas um dos dois.

## Governança editorial

Cada skill observa os princípios a seguir.

Primeiro, estilo e extensão pelas preferências do titular, sem regra concorrente na skill.

Segundo, hierarquia normativa rigorosa, começando pela Constituição Federal, passando por leis complementares, leis ordinárias, decretos, IN 128/2022, portarias, enunciados do CRPS e orientações internas do INSS.

Terceiro, jurisprudência apenas após checagem em fonte primária oficial com link, e apenas quando apoiar a tese do segurado.

Quarto, honestidade radical ao sinalizar controvérsia, ausência de precedente ou posição minoritária.

Quinto, teses sempre posicionadas a favor do segurado, jamais da Fazenda ou da autarquia.

## Fluxo de ingestão

O script `scripts/ingest-tema.sh` automatiza o processamento dos ZIPs temáticos.

1. Descompactação do ZIP em pasta de trabalho
2. OCR em português de todas as imagens com Tesseract
3. Consolidação em arquivo `_ocr_bruto.txt`
4. Triagem manual ou assistida das teses e referências
5. Validação em fonte primária de cada alegação relevante
6. Redação do `SKILL.md` e dos `references/*.md`
7. Destruição do material bruto após consolidação

## Repositório e rotina de Onda

O plugin vive em `_base-conhecimento-inss/` do repositório `paulotercini/marketplaceterciniinss`. Cada alteração entra como Onda numerada, em ramo próprio e pull request, com a versão elevada em três arquivos (`_base-conhecimento-inss/.claude-plugin/plugin.json`, `.claude-plugin/plugin.json` e `.claude-plugin/marketplace.json`) e o registro no `CHANGELOG.md`. Antes do merge, confira na main o próximo número livre, porque várias frentes publicam em paralelo. Alteração em massa se faz por script em `scripts/`, idempotente e com asserção.

## Como pedir alteração

Descreva o problema, o arquivo e o trecho, e a regra que deve prevalecer. Pedido que depende de decisão do titular fica separado dos apontamentos de correção, para que a Onda aplique o que é certo e devolva apenas a decisão.

## Modelo mínimo de CLAUDE.md da pasta de trabalho

O `CLAUDE.md` da pasta trata apenas da operação local e não repete as preferências nem as skills.

```
# CLAUDE.md
- Pasta dos clientes e Modelos Ouro 3.0 (caminho local).
- Computador e navegador conectados ativos.
- Ferramentas locais disponíveis (Obscura, Prévius, scripts do Graph em transição).
- Remissão às preferências do titular (estilo) e à base-protocolo-operacional-escritorio (operação).
```
