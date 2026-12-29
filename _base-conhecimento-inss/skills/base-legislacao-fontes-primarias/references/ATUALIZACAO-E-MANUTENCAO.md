# Atualização do repositório e notas de manutenção

Detalhe da skill `base-legislacao-fontes-primarias`, lido quando o SKILL.md remeter a este arquivo.

## ATUALIZAÇÃO DO REPOSITÓRIO

O repositório foi baixado em 31/05/2026 (Onda 31). Índice reconciliado com a pasta na Onda 73 (v1.63.0). Atualizações devem ser registradas em log próprio. A regra é.

- Para Leis e Decretos. Re-baixar do Planalto sempre que houver nova lei de alteração relevante (Lei 8.213 e Lei 8.212 mudam com frequência).
- Para IN 128/2022. Re-baixar quando novas INs alterarem (IN 170/2024 já consolidada, conferir IN 174+).
- Para Portarias. Re-baixar quando novas portarias revogarem ou alterarem.
- Portaria MPS 125/2026 (RICRPS). Conferir alterações posteriores às Portarias 235 e 462/2026.

A reexecução desta atualização deve ser feita em onda corretiva específica no plugin, com bump de versão.

### Notas de manutenção (Onda 73)

Correção de status cruzada. A Portaria 1.309/2025 revoga a 1.056/2022 e a 1.231/2024. Tratamento já corrigido na skill `base-erro-administrativo-iea-13975` na Onda 64 (v1.54.0), com a 1.309/2025 alterada pela 1.318/2025 como norma vigente.

Arquivos avulsos a apagar na pasta, pendentes de exclusão manual pelo escritório (o mount bloqueia exclusão pura pela skill). `04-Decretos/Decreto-83080-1979-quadro-agentes-nocivos.PARCIAL.md`, superado pelo `Decreto-83080-1979.md` completo. E o `.__wtest` na raiz da pasta, artefato de teste de gravação. Nenhum dos dois está no índice, por não serem fontes primárias válidas.

Ainda faltam na pasta, sem fonte oficial acessível na data. Portaria DPMF/INSS 19/2026 (Teleperícia) e Portarias Conjuntas MPS/INSS 13, 14 e 15/2026 (análise documental B31, B91, B94). A Portaria Conjunta MPS/INSS 43/2026, que prorroga por 365 dias o teto de 90 dias da 14/2026, ENTROU no corpus do MCP normas em 22/09/2026 (Onda 154), a partir do PDF do DOU, com hash e URL do in.gov.br no frontmatter. Observação. A Portaria Conjunta 13/2026 já foi conferida por inteiro teor no DOU na Onda 72, mas ainda não foi baixada como arquivo neste repositório. Baixar quando houver PDF oficial ou captura do DOU. A Portaria Conjunta MPS/INSS 54/2026 (DOU de 06/11/2026), que altera os arts. 3º, 8º e 9º da 13/2026 e acrescenta o art. 8º-A, ENTROU no corpus em 06/11/2026 (`Portaria-Conjunta-MPS-INSS-54-2026.md`), com URL do in.gov.br no frontmatter; a 13/2026 está no corpus na redação original, com remissão à 54/2026 no frontmatter.

Segunda prioridade, mapeada mas ainda não baixada. Lei 15.157/2025, Lei 11.301/2006, Lei 15.326/2026, Lei 13.183/2015, Lei 11.718/2008, EC 41/2003, EC 113/2021, IN 164/2024 e IN 188/2025. Acrescida na Onda 74. Portaria MTP 1.467/2022 (consolidação dos RPPS, cujo Anexo X é a Relação das Bases de Cálculo de Contribuição usada na CTC estadual), invocada pela skill base-ctc-estadual-conferencia-e-lancamento-previus e por ora conferida apenas em fonte oficial gov.br, sem arquivo local.

Registro de incidente. A Lei 8.212/91 sumiu da pasta em rodada de gravação de 06/07/2026 e foi restaurada do Planalto na mesma data, causa não confirmada. Conferir periodicamente a integridade da pasta contra este índice.
