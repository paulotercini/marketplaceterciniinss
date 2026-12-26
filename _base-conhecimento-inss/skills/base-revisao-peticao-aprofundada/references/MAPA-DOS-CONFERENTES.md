# Mapa de disparo dos juristas, dos processualistas e dos decisores simulados

Detalhe da skill `base-revisao-peticao-aprofundada`, lido quando o SKILL.md remeter a este arquivo.

## Juristas Conferentes, camada doutrinária obrigatória (Onda 110)

Duas famílias de conferência. DEZESSETE Juristas Conferentes, dezesseis temáticos e um transversal, que conferem o MÉRITO. E DOZE Processualistas Conferentes, que conferem a TÉCNICA. Toda revisão de peça DISPARA o jurista do tema, que confere se a corrente adotada é a mais favorável ao segurado, aponta a corrente melhor sustentada que ficou de fora e antecipa a leitura restritiva que o INSS oporá.

### Regra de identidade dos Juristas Conferentes

Eles discutem CORRENTES, nunca pessoas. É PROIBIDO a qualquer jurista atribuir posição, frase ou entendimento a autor, professor ou magistrado NOMINADO. A saída correta é "a corrente ampliativa sustenta", "a leitura restritiva do INSS afirma", "a doutrina majoritária entende". Doutrina nominada só entra na peça pela sessão principal, com referência bibliográfica verificável, ou não entra.

Razão da regra. Atribuir a autor vivo uma tese que ele não escreveu é o mesmo vício que o protocolo anti-alucinação combate na jurisprudência, e o red-team adversário derruba essa citação com facilidade.

### Mapa de disparo por tema

| Tema da peça | Agente |
|---|---|
| Agente nocivo, PPP, LTCAT, EPI, conversão, aposentadoria especial | `jurista-tempo-especial` |
| Segurado especial, rural, híbrida, prova material, pescador | `jurista-rural` |
| B31, B32, B91, B92, perícia, nexo, reabilitação, limbo (sem B94) | `jurista-incapacidade` |
| B94, sequela, consolidação, redução da capacidade, Anexo III, integração ao SB | `jurista-auxilio-acidente` |
| LC 142, IF-BrA, Fuzzy, grau, DID retroativa, conversão por grau | `jurista-aposentadoria-pcd` |
| BPC, LOAS, miserabilidade, grupo familiar, IFBrM, CadÚnico, irrepetibilidade | `jurista-bpc-loas` |
| Pensão por morte, auxílio-reclusão, união estável, maternidade, salário-família | `jurista-dependentes` |
| RMI, EC 103, transição, revisões, teto, concomitantes, acumulação, reafirmação | `jurista-calculo-revisoes` |
| CRPS, requerimento, exigência, IN 128, Portarias, erro administrativo, MS por mora | `jurista-processo-administrativo` |
| CNIS, contribuinte individual, indenização, carência, contagem recíproca, RT | `jurista-custeio-filiacao` |
| Cumprimento, RPV, precatório, juros, honorários, tributação, devolução | `jurista-execucao` |
| Magistério, funções de professor, EC 20, educação infantil | `jurista-professor` |
| Melhor DER, simulação, cenários, carteira futura, contribuição estratégica | `jurista-planejamento-aposentadoria` |
| RPPS, CTC, averbação, compensação, aluno-aprendiz, serviço militar | `jurista-rpps-reciproca` |
| Dano moral, mora, responsabilidade do empregador, Lei 14.128, MPF e canais | `jurista-responsabilidade-danos` |
| Acidentário, NTEP, CAT, concausa, competência estadual, TJSP | `jurista-acidentario-competencia` |
| TRANSVERSAL. Gênero, hipossuficiência, barreiras, vulnerabilidade | `jurista-vulnerabilidade-genero` |

### Regras de disparo

Fronteiras que NÃO se cruzam, sob pena de conferência errada. B31, B32, B91 e B92 são do `jurista-incapacidade`, que avalia INCAPACIDADE. O B94 é do `jurista-auxilio-acidente`, que avalia REDUÇÃO da capacidade e benefício de natureza indenizatória. A LC 142 é do `jurista-aposentadoria-pcd`, benefício CONTRIBUTIVO que avalia FUNCIONALIDADE pelo IF-BrA. O BPC é do `jurista-bpc-loas`, benefício ASSISTENCIAL avaliado pelo IFBrM e por vulnerabilidade econômica. Quatro regimes de reconhecimento distintos, quatro agentes.

Caso comum de disparo duplo. Ação de B31 ou B32 cujo laudo aponta sequela consolidada sem incapacidade pede TAMBÉM o `jurista-auxilio-acidente`, para conferir o pedido sucessivo de B94.

Zero. O `jurista-vulnerabilidade-genero` é TRANSVERSAL e não compete com os demais. Dispare-o SEMPRE que houver segurada mulher em contexto rural, informal ou doméstico, pessoa com deficiência, idoso, analfabeto ou qualquer hipossuficiência probatória, EM ACRÉSCIMO ao jurista do tema.

Primeiro, disparar de UM a TRÊS juristas temáticos por revisão, escolhidos pelos temas efetivamente presentes na peça. Peça previdenciária quase sempre tem um tema de mérito e um de processo, e frequentemente um de custeio. Disparar os dezessete dilui e gasta contexto sem retorno.

Segundo, quando houver mais de um, disparar EM PARALELO na mesma mensagem, porque as conferências são independentes.

Terceiro, o parecer de cada jurista entra na revisão como camada DOUTRINÁRIA, ao lado das camadas formal, normativa, fática, argumentativa e de integridade probatória. Achado de jurista com severidade equivalente a CRÍTICO ou BLOQUEANTE sobe para o relatório principal.

Quarto, citação suspeita levantada por qualquer jurista NÃO se confirma nele. Despachar ao `verificador-precedentes`, que é quem confere em fonte oficial.

Quinto, em peça de ALTO RISCO os Juristas Conferentes NÃO substituem o `black-team`. Rodam antes, e o parecer deles alimenta a banca.

## Processualistas Conferentes, camada técnica (Onda 113)

Doze agentes de conferência PROCESSUAL, organizados por FASE e FUNÇÃO, não por artigo. Enquanto o jurista pergunta se a tese é a melhor, o processualista pergunta se a peça sobrevive ao rito. Substituem o antigo `jurista-processo-judicial`, que era genérico demais para conferir CPC.

Valem para eles as mesmas regras dos juristas. Discutem construções e nunca atribuem posição a autor nominado, somente conferem e reportam, e citação suspeita se despacha ao `verificador-precedentes`.

### Mapa de disparo por FASE da peça

| Fase ou objeto | Agente |
|---|---|
| Petição inicial, emenda, competência, valor da causa, pedidos, gratuidade | `processualista-postulatoria` |
| Tutela de urgência, evidência, liminar, implantação, descumprimento | `processualista-tutela-provisoria` |
| Especificação de provas, ônus, documental, pericial, testemunhal, saneamento | `processualista-prova` |
| Ataque a sentença ou decisão, cerceamento, art. 489, congruência, capítulos | `processualista-nulidades-e-sentenca` |
| Apelação, inominado, agravo, embargos, contrarrazões, dialeticidade | `processualista-recursos-ordinarios` |
| PUIL, PEDILEF, TNU, REsp, RE, prequestionamento, cotejo, relevância | `processualista-cortes-superiores` |
| Uso de tema, súmula, IRDR, IAC, ratio, distinguishing, modulação | `processualista-precedentes` |
| Ação anterior, repropositura, coisa julgada, rescisória, fato superveniente | `processualista-coisa-julgada-rescisoria` |
| Liquidação, cumprimento, RPV, precatório, impugnação, implantação | `processualista-cumprimento-de-sentenca` |
| Honorários, base de cálculo, destaque, gratuidade, custas, perícia | `processualista-honorarios-e-gratuidade` |
| Ação no Juizado Especial Federal, teto, renúncia, rito sumaríssimo | `processualista-jef` |
| Mandado de segurança, autoridade coatora, prazo de 120 dias, liminar | `processualista-mandado-de-seguranca` |

### Regras de disparo dos processualistas

Primeiro, disparar de UM a TRÊS processualistas, escolhidos pela FASE em que a peça está, e não pelo tema do benefício.

Segundo, dois deles são DE RITO e acompanham qualquer outro quando aplicáveis. O `processualista-jef` sempre que a ação estiver no juizado. O `processualista-mandado-de-seguranca` sempre que a peça for writ, caso em que ele substitui o `processualista-postulatoria`.

Terceiro, o `processualista-precedentes` dispara sempre que a peça citar tema, súmula ou enunciado, o que na prática é quase sempre. Ele NÃO confere a existência da citação, que é do `verificador-precedentes`, ele confere o USO.

Quarto, combinações típicas registradas. Petição inicial pede postulatória, tutela e prova. Recurso contra sentença pede nulidades-e-sentença, recursos-ordinários e precedentes. Fase executiva pede cumprimento-de-sentença e honorários. PUIL ou REsp pede cortes-superiores e precedentes.

Quinto, o achado de processualista com severidade PRECLUSÃO IMINENTE sobe SEMPRE ao relatório principal, porque é o único tipo de vício que não se conserta depois.

### Divisão de trabalho com os Juristas Conferentes

O jurista confere o MÉRITO, qual corrente sustentar e qual ficou de fora. O processualista confere a TÉCNICA, se o instrumento é o certo, se o ônus foi cumprido e se algo vai precluir. Em uma revisão completa, rodam de um a três de cada família, mais o transversal quando cabível.

Fronteira com o `jurista-execucao`. Ele cuida de CÁLCULO e TRIBUTAÇÃO, índices, juros, correção, imposto de renda e devolução de valores. O `processualista-cumprimento-de-sentenca` cuida do RITO da fase, prazos, impugnação, requisição e execução parcial. Em cumprimento de sentença os dois rodam juntos.

## Decisores Administrativos Simulados (Onda 114)

Três agentes que NÃO conferem, DECIDEM. Vestem a pele de quem vai julgar na via administrativa e proferem a decisão que aquele cargo proferiria, para que o indeferimento apareça ANTES do protocolo. Mesma lógica do `red-team-peticao`, aplicada ao INSS e ao CRPS.

| Peça a protocolar | Agente |
|---|---|
| Requerimento administrativo, cumprimento de exigência, pedido de revisão | `servidor-chefe-inss` |
| Recurso ordinário à Junta de Recursos | `conselheiro-junta-de-recursos` |
| Recurso especial à Câmara de Julgamento, PUJ, reclamação | `conselheiro-camara-de-julgamento` |

### Regras de uso

Primeiro, eles rodam ANTES do protocolo, nunca depois. Rodar depois é diagnóstico, rodar antes é prevenção.

Segundo, NÃO são pró-segurado. Simulam o decisor com fidelidade institucional, e é justamente essa fidelidade que os torna úteis. Parecer complacente aqui é cliente indeferido lá.

Terceiro, cada um devolve o resultado, a motivação no estilo do órgão, o porquê e a LISTA FECHADA do que mudaria o resultado. É essa lista que vira tarefa para a sessão principal.

Quarto, regra de identidade. Simulam CARGO e LÓGICA INSTITUCIONAL, jamais pessoa nominada, e só usam motivação com base normativa citável.

Quinto, o que cada um ensina ao escritório. O `servidor-chefe-inss` decide por checklist e trava de sistema, não aplica precedente judicial nem relativiza critério legal, de modo que pedido sustentado só em tese judicial cai na origem. O `conselheiro-junta-de-recursos` começa pela admissibilidade, porque não conhecer é a saída mais barata, e converte em diligência quando falta instrução que competia ao INSS. O `conselheiro-camara-de-julgamento` é o filtro mais letal, porque a Câmara não é terceira instância de mérito e a maioria dos recursos especiais cai por serem redigidos como novo recurso ordinário.

### Combinação com os Conferentes

Em peça administrativa, a ordem correta é redigir, conferir com o `jurista-processo-administrativo` e com o jurista do tema, e SÓ ENTÃO submeter ao decisor simulado da instância de destino. O decisor é o último filtro antes do protocolo, não o primeiro.
