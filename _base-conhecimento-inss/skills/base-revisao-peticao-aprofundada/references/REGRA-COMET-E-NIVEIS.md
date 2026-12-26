# Regra de Comet, situações de dúvida e níveis de conferência da citação

Detalhe da skill `base-revisao-peticao-aprofundada`, lido quando o SKILL.md remeter a este arquivo.

## REGRA DE COMET PARA JULGADOS COM DÚVIDA (Onda 65)

Sempre que houver QUALQUER DÚVIDA sobre um julgado (Tema STF, Tema STJ, Tema TNU, Súmula, Enunciado CRPS, IRDR, IAC, PUIL, PEDILEF, REsp, ARE, RE, HC, AC, acórdão, tese fixada, ementa, número de processo, órgão julgador, relator, data de julgamento, trânsito em julgado, modulação de efeitos), a skill deve ABRIR IMEDIATAMENTE o Comet via `mcp__claude-in-chrome__*` e fazer a conferência em fonte primária, SEM aguardar a falha dos Níveis 2 e 3. Comet é o nome histórico da regra. O navegador hoje é o Claude in Chrome (`mcp__claude-in-chrome__*`) ou o navegador integrado do app (`mcp__Claude_Browser__*`), conforme a skill `pesquisa-jurisprudencia-chrome`.

Situações que ATIVAM automaticamente o gatilho da dúvida.

Primeiro, precedente citado sem confirmação prévia no catálogo local `base-precedentes-catalogo-vinculantes` ou no arquivo `CATALOGO-PEDILEFS-PARADIGMATICOS-TNU.md` daquela skill.

Segundo, precedente cuja tese, número, relator ou data pareça inconsistente com a memória local do escritório.

Terceiro, precedente novo (posterior à última atualização do catálogo local) ou reafirmado após overruling.

Quarto, precedente cuja aplicação depende de modulação, tese complementar ou ADI/ADPF em curso.

Quinto, precedente citado pelo adversário para refutar tese da parte segurada, cuja veracidade deve ser conferida antes do enfrentamento.

Sexto, precedente-paradigma em PUIL/PEDILEF, hipótese em que o cotejo analítico exige transcrição literal e conferência no portal oficial do órgão (STF, STJ, CJF/TNU).

Portais oficiais para conferência direta no Comet.

STF em `https://portal.stf.jus.br` (Jurisprudência, Repercussão Geral, Súmulas).

STJ em `https://www.stj.jus.br` (Jurisprudência, Repetitivos, Súmulas).

TNU em `https://www.cjf.jus.br/cjf/corregedoria-da-justica-federal/turma-nacional-de-uniformizacao` (Temas, Súmulas, Questões de Ordem).

TRFs em `https://www.trf3.jus.br`, `https://www.trf4.jus.br`, `https://www.trf5.jus.br`, `https://www.trf1.jus.br`, `https://www.trf2.jus.br` (Consulta processual e jurisprudência regional).

CRPS em `https://www.gov.br/previdencia/pt-br/assuntos/previdencia-social/conselho-de-recursos-do-seguro-social-crss` (Enunciados, Resoluções, Comunicados).

TJSP em `https://www.tjsp.jus.br` (Jurisprudência da 17ª Câmara e demais órgãos).

Nunca aceitar o precedente citado por presunção quando houver dúvida. Sempre abrir o Comet e conferir. Se a fonte primária divergir da citação da peça, alterar a peça e registrar achado BLOQUEANTE de "dado objetivo fabricado ou incorreto".

Detalhamento operacional em `references/PROTOCOLO-VERIFICACAO-DINAMICA.md`, seção "Regra Comet para Julgados com Dúvida".

### Exemplo Prático de Eliminação de Achados Passivos

ANTES desta atualização, a skill emitia.

```
[IMPORTANTE] Verificação literal dos parágrafos não realizada em fonte primária.
Os §§ 2º, 9º, 10 e 11 do art. 92 vieram da base verificada do escritório, sem
abertura do inteiro teor oficial do RICRPS nesta sessão.
```

DEPOIS desta atualização, a skill executa a cascata e, em 90% dos casos, REGISTRA APROVADO automaticamente. Apenas se TUDO falhar, emite o IMPORTANTE com detalhamento de todas as 4 fontes tentadas.

### Log Estruturado de Verificações

Toda revisão registra ao final.

```
[RELATÓRIO DE VERIFICAÇÃO DINÂMICA]
Total de citações analisadas. 23.
Verificadas no Nível 1 (repositório local). 18.
Verificadas no Nível 2 (WebFetch direto). 4.
Verificadas no Nível 3 (WebSearch + WebFetch). 1.
Verificadas no Nível 4 (Comet/Chrome). 0.
Não verificadas (após cascata). 0.
```

### Nível 1 - Existência

Antes de aceitar qualquer citação, conferir que o artigo, tema ou súmula EXISTE. Procedimento.

Para normas (CF, EC, LC, Lei, Decreto, IN, Portaria) catalogadas em `base-legislacao-fontes-primarias`, abrir o arquivo correspondente em `C:\Users\VAIO\INSS\base-legislacao\` (no sandbox Linux, o mesmo repositório montado sob `/sessions/<sessão>/mnt/INSS/base-legislacao/`). Buscar o artigo com Grep ou Read.

Para precedentes (Tema STF/STJ/TNU, súmula, enunciado CRPS, IRDR, IAC), acionar a skill `precedentes-previdenciarios` para verificação dinâmica.

Para doutrina, exigir referência completa (autor, obra, edição, página) e marcar como NÃO VERIFICADA se não for da lista de doutrinadores reconhecidos do escritório.

### Nível 2 - Vigência

Confirmar que o artigo, tema ou súmula está VIGENTE na data do caso concreto. Procedimento.

Para artigos, ler INTEIRO incluindo notas de rodapé. Verificar marcações de "Revogado pela Lei X.XXX" ou "Vide". Se revogado, alertar expressamente "O artigo X da Lei Y FOI REVOGADO pela Lei Z em ano W. Avaliar direito adquirido ou tempus regit actum se aplicável".

Para precedentes, verificar se houve OVERRULING (Tema 503/STF que superou desaposentação, Súmula 86/TNU cancelada em 26/08/2021, etc).

### Nível 3 - Redação Literal

A citação deve corresponder à redação ATUAL do artigo ou à tese fixada do precedente. Procedimento.

Copiar a redação EXATA do arquivo, sem paráfrase. Preservar marcação "Redação dada pela Lei X.XXX" entre parênteses.

Atenção a artigos com múltiplas redações sucessivas (cf. art. 103 da Lei 8.213/91 que tem 3 redações). Conferir qual versão é aplicável pelo tempus regit actum.

Para precedentes, transcrever a TESE LITERAL fixada no julgamento (não a ementa). Tese vem do dispositivo final do voto-vencedor.

### Nível 4 - Modulação

Verificar se há modulação temporal de efeitos. Procedimento.

Para artigos alterados por lei posterior, verificar se a alteração tem efeitos retroativos ou apenas prospectivos.

Para Temas STF/STJ/TNU, verificar se há ADI ou ADPF que modulou aplicação. Caso clássico. Tema 1102 STF (Revisão da Vida Toda), cuja tese de 2022 foi superada pela cogência do art. 3º da Lei 9.876/1999, com modulação até 05/04/2024 e trânsito em 15/05/2026.

Para artigos da EC 103/2019, atentar à data de promulgação (13/11/2019) como marco temporal.

### Nível 5 - Número de Processo e Precedente

Quando o artigo for citado em conjunto com precedente, verificar.

O número do tema/repetitivo/súmula está correto.
O órgão julgador está correto (STF, STJ, TNU, TRF).
A data de julgamento está correta.
O nome do relator está correto.
A tese fixada está corretamente parafraseada ou transcrita.
O número do REsp/RE/PEDILEF/AgInt corresponde ao tema.

Se QUALQUER destes elementos gerar dúvida, aplicar a REGRA DE COMET PARA JULGADOS COM DÚVIDA (Onda 65) e abrir o Comet via MCP para conferência direta no portal oficial do órgão. Nunca protocolar peça com precedente cuja veracidade não tenha sido confirmada em fonte primária.

Dado objetivo fabricado (número de processo, relator ou data sem origem verificável) é achado **BLOQUEANTE** automático e impede o protocolo da peça.

### Saída Antialucinação

A peça que cite norma ou precedente NÃO VERIFICÁVEL em fonte primária deve ser SUSPENSA até verificação. Não há tolerância para "achismo" jurídico no escritório Tercini.
