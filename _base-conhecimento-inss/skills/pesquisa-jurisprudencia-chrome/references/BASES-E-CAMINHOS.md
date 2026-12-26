# Bases de pesquisa, endereços e operadores por tribunal

Detalhe da skill `pesquisa-jurisprudencia-chrome`, lido quando o SKILL.md remeter a este arquivo.

## 4. Bases e caminhos

### 4.1 TRF3, base textual (prioritária, nossa região)

Endereço `https://web.trf3.jus.br/jurisprudencia/`, título da página "Busca Jurisprudência".

Três acervos separados, e o padrão é acórdãos do TRF3. Monocráticas em `https://web.trf3.jus.br/jurisprudencia/home/index/2`, Turmas Recursais (JEF) em `https://web.trf3.jus.br/jurisprudencia/home/index/1`. Em matéria de JEF, consultar os três, porque a Turma Recursal decide o que o segurado recebe na prática.

**Passo a passo que funciona no Chrome.** Localizar o campo de pesquisa livre, preencher com `form_input`, e disparar clicando no **ícone de lupa** à direita do campo. O clique pela referência de acessibilidade do botão não submete o formulário, o clique na lupa submete. O resultado abre em `https://web.trf3.jus.br/jurisprudencia/Home/ListaResumida/1?np=0`, com contador de resultados, paginação e o seletor de 10, 30 ou 50 por página.

Campo de pesquisa livre `txtPesqLivre`, limite de 255 caracteres, formulário postando em `/jurisprudencia/Home/ResultadoTotais`.

Pesquisa avançada abre pelo botão `+` ao lado da lupa. Campos, `numero` (número do processo), `data_inicial` e `data_final` (com escolha entre publicação e julgamento), `numclasse`, `ementa`, `indexacao`, `legislacao`, mais os seletores de relator, classe processual e órgão julgador. Ementa, indexação e legislação não aceitam conectores.

Operadores da pesquisa livre, `"..."` para expressão exata, `e`, `ou`, `adj`, `não`, `prox`, `mesmo`, `com` e `$` para truncamento. O operador padrão é `e`.

Inteiro teor de acórdão em `https://web.trf3.jus.br/acordaos/Acordao/BuscarDocumentoGedpro/{id}`. Esse endereço é estável e pode ser raspado depois pelo Firecrawl local, o que serve para arquivar o texto na pasta do cliente.

Consulta de partida sugerida para tempo especial, expressão exata do agente combinada com o dispositivo, por exemplo `"aposentadoria especial" e "ruído" e "EPI"`.

### 4.2 TRU da 3ª Região

Não tem site próprio. A TRU está dentro do acervo das Turmas Recursais, em `https://web.trf3.jus.br/jurisprudencia/home/index/1`. Abrir a pesquisa avançada e escolher, no seletor **Órgão Julgador**, a opção **"Turma Regional de Uniformização"**. O mesmo seletor lista as 15 Turmas Recursais de São Paulo e as 2 de Mato Grosso do Sul, o que permite isolar a turma do caso.

### 4.3 Súmulas do TRF3

`https://www.trf3.jus.br/diretoria-geral/biblioteca/setor-de-apoio-a-jurisprudencia/sumulas-do-trf3`, repositório oficial. Antes de citar súmula regional, conferir o texto e se está cancelada.

### 4.4 CJF, Jurisprudência Unificada e TNU

Portal de consultas do CJF em `https://jurisprudencia.cjf.jus.br/`, que reúne Jurisprudência Unificada, TNU, TRF1 e Colegiado do CJF.

Jurisprudência Unificada em `https://www2.cjf.jus.br/jurisprudencia/unificada/`.

TNU em `https://jurisprudencia.cjf.jus.br/tnu`, com aviso da própria base de que julgados a partir de julho de 2017 estão em `https://eproctnu-jur.cjf.jus.br`. Para PEDILEF e PUIL recentes, ir direto na base nova, sob pena de conclusão errada por acervo incompleto.

Página institucional da TNU em `https://www.cjf.jus.br/cjf/corregedoria-da-justica-federal/turma-nacional-de-uniformizacao/jurisprudencia-1`, útil para representativos e temas.

Atalho, a própria página do TRF3 tem botões para Jurisprudência Unificada do CJF, Jurisprudência Unificada da TNU e Súmulas do TRF3.

### 4.5 STJ

Porta de entrada em `https://www.stj.jus.br/sites/portalp/paginas/Sob-medida/Advogado/Jurisprudencia/Pesquisa-de-Jurisprudencia.aspx`, que reúne acórdãos, súmulas, decisões monocráticas, Informativo e Pesquisa Pronta.

Base de acórdãos em `https://scon.stj.jus.br/SCON/` e íntegra em `https://processo.stj.jus.br/SCON/acordaos/`.

Tema repetitivo exige a redação literal da tese e a situação do trânsito. Nunca citar tese de repetitivo por resumo de portal jurídico.

### 4.6 STF

São duas bases distintas, e a confusão entre elas é fonte de citação errada.

**Jurisprudência (acórdãos e decisões)** em `https://jurisprudencia.stf.jus.br/`. Operadores exibidos na própria página, `e`, `ou`, `não`, `""`, `"..."~`, `~`, `$`, `?` e `()`. Tem pesquisa avançada e tesauro.

**Repercussão geral e temas** em `https://portal.stf.jus.br/jurisprudenciaRepercussao/pesquisarProcesso.asp`. Filtros de situação do tema, palavra-chave, número do tema, análise de repercussão geral (com repercussão, sem repercussão, matéria infraconstitucional, julgamento de mérito no Plenário presencial), intervalo de datas e classe processual. Operadores `e`, `ou`, `adj`, `não`, `prox`, `mesmo` e `$`. A tese do tema vinculante sai daqui, com a situação atual marcada.

Atenção, `https://portal.stf.jus.br/jurisprudenciaRepercussao/` sem o `pesquisarProcesso.asp` devolve erro 403.

### 4.7 TRF4

`https://jurisprudencia.trf4.jus.br/pesquisa/pesquisa.php`. Usar como persuasivo, sinalizando na peça que é de outra Região, e apenas quando o TRF3 for omisso ou desfavorável.
