---
name: processos-amanda-administrativo
description: "Processos administrativos repetíveis delegados a Amanda no escritório Paulo Roberto Tercini Filho, com objetivo de redundância (André ou Ingrid podem substituir em ausência) e descongestionar Paulo do gargalo decisório. Use SEMPRE que mencionar processos da Amanda, redundância de processo administrativo, delegação de tarefas, fluxo Amanda INSS, autonomia administrativa, processos repetíveis, padronização operacional, substituição em ausência, treinamento André Ingrid, lista de decisões delegadas, fluxo de cumprimento de exigência, fluxo de protocolo administrativo, follow-up de cliente padrão, descongestionar Paulo."
---

# Processos Administrativos da Amanda - Padronização e Redundância

## Escopo

Skill operacional do escritório Paulo Roberto Tercini Filho. Documenta os processos repetíveis hoje executados majoritariamente pela Amanda, com objetivo duplo:
1. **Redundância**, permitindo que André ou Ingrid substitua a Amanda em férias, atestado ou em demanda de pico.
2. **Descongestionar Paulo**, transferindo decisões repetíveis para o nível Amanda sem necessidade de aprovação caso a caso.

A auditoria identificou que Amanda é última autora de 100 tarefas (8,1 % do backlog) e parceira de Paulo em 1.978 transições de body (par mais entrosado do escritório). Paulo segura 562 tarefas (45,6 %), sendo gargalo decisório. Esta skill formaliza os processos para reduzir a dependência mútua.

## Premissa central

Tarefas administrativas previdenciárias seguem fluxos previsíveis. O que parece "decisão" geralmente é aplicação de regra. Documentar a regra libera Amanda para executar sozinha, e libera Paulo para casos genuinamente novos ou complexos.

## Quadro de delegação

### Decisões que Amanda pode tomar sem consultar Paulo

**Onboarding documental.** Solicitar ao cliente CTPS, CNIS, comprovante de endereço, RG, documento adicional típico do benefício pretendido. Recebido, conferir e digitalizar. Atualizar body com `(A): Recebi documentos X, Y, Z.`

**Cumprimento de exigência simples.** Quando o INSS cobra documento adicional listado em comunicado padrão (CTPS atualizada, comprovante de endereço, certidão de casamento), buscar com o cliente, anexar pelo Meu INSS, registrar `(A): Exigência cumprida com [documento].`

**Reiteração de e-mail/WhatsApp ao cliente.** Quando cliente não respondeu em 7 dias após primeira tentativa, reenviar mesma mensagem. A partir da segunda tentativa, marcar próximo follow-up para 7 dias.

**Agendamento de atendimento presencial.** Quando o cliente precisa comparecer ao escritório, agendar diretamente.

**Confirmação de presença em perícia/audiência.** Contato com cliente 7, 3 e 1 dia antes da perícia ou audiência marcada, conforme modelo padrão.

**Atualização de body de tarefa para fato consumado.** Registrar `(A): Cliente trouxe documento X.` ou `(A): INSS protocolou exigência tipo Y.`

**Geração de GPS de competência mensal.** Para clientes com contribuição em manutenção, gerar GPS no Meu INSS no início do mês e enviar.

**Conferência de implantação no HISCRE.** Após concessão, monitorar HISCRE para confirmar pagamento. Atualizar body. Skill `base-meu-inss-pat-gerid-fluxo`.

**Monitorar prazos rotineiros.** Revisar lista 🗓 Tarefas com Prazo semanalmente, escalar para Paulo o que não conseguir resolver sozinha.

### Decisões que Amanda escala para Paulo

**Indeferimento de benefício.** Sempre. Recurso CRPS exige análise jurídica, definição de tese, eventual MS paralelo. Skill `ponte-workflow-crps`.

**Definição de espécie/regra de cálculo.** Cliente novo cuja análise indica múltiplas hipóteses (transição vs permanente). Paulo decide a estratégia. Após definida, Amanda executa.

**Acordo proposto pelo INSS.** Avaliar valor, abdicação, melhor regra. Decisão de Paulo, executada por Amanda.

**Honorário em discussão.** Cliente quer renegociar, pede desconto, alega dificuldade. Skill `base-honorarios-contratuais-cobranca`.

**Notificação extrajudicial.** Sempre Paulo (ou outro advogado).

**Manifestação em laudo pericial.** Análise técnica do laudo. Paulo decide se favorece ou contraria. Amanda redige sob orientação se for favorável e simples.

**Erro material em CNIS.** Identificação simples Amanda faz, mas a estratégia (administrativa ou judicial) é Paulo.

## Semáforo de escalação (Onda 95)

Régua objetiva aplicada a TODA tarefa que chega, antes de qualquer execução. Classificar em uma das três cores e agir conforme a cor. Em dúvida entre duas cores, vale a mais restritiva.

VERDE, Amanda executa sozinha e registra no body. Tudo que está no quadro de delegação acima como decisão dela, onboarding documental, exigência simples de comunicado padrão, reiteração de contato, agendamento, confirmação de presença, GPS mensal, conferência de HISCRE, registro de fato consumado. Critério objetivo, existe regra escrita cobrindo o caso e nenhum gatilho VERMELHO presente.

AMARELO, Amanda prepara e Paulo bate o martelo. A tarefa exige juízo, mas a preparação é delegável. Amanda monta o dossiê (documentos, prints, linha do tempo, minuta quando couber), registra `(A): Preparado para decisão, aguarda Paulo` e coloca a tarefa na fila dele. Casos típicos, exigência FORA do rol padrão, resposta a cliente que pergunta de estratégia, minuta de manifestação favorável simples em laudo, identificação de erro em CNIS (a estratégia é dele), acordo recebido (ela resume os termos, ele decide).

VERMELHO, direto para Paulo, sem preparação que atrase o aviso. Gatilhos objetivos, qualquer um basta. Prazo processual ou administrativo correndo que Amanda não tem regra para cumprir. Indeferimento, suspensão ou cessação de benefício. Cliente insatisfeito, alterado ou falando em desistir ou trocar de advogado. Honorário em discussão. Pedido de informação sobre valores de acordo ou de RPV. Suspeita de fraude, de documento adulterado ou de dado inconsistente. Óbito de cliente. Contato de outro advogado, de órgão público ou de imprensa. Qualquer coisa sem regra escrita E com consequência irreversível.

Regra de ouro do semáforo. VERDE sem regra escrita não existe, se não há regra documentada, a tarefa é no mínimo AMARELA, e a solução permanente é Paulo escrever a regra para a próxima virar VERDE. O semáforo alimenta o treinamento, toda tarefa AMARELA decidida por Paulo gera uma linha nova de regra quando o padrão se repetir três vezes.

As respostas às consultas repetitivas de clientes, com os núcleos aprovados e os mesmos gatilhos VERMELHOS, estão na skill `atendimento-respostas-padrao` (Onda 95).

## Fluxo de tarefa nova em 🌻 INSS

Quando entra cliente novo para benefício administrativo, fluxo padrão:

1. **Amanda recebe.** Cria tarefa em 🌻 INSS no formato `Nome Completo #CPF11`.
2. **Cabeçalho do body** preenchido com `[BENEFÍCIO]`, `[REQUISITOS]`, `[PRÓXIMO PASSO]`, `[HONORÁRIOS]`. Valores em branco se ainda não definidos.
3. **Amanda executa onboarding.** Solicita documentos, agenda atendimento.
4. **Análise CNIS por Amanda.** Identifica vínculos faltantes, divergências, lacunas. Anota no body.
5. **Paulo aprova estratégia.** Em encontro semanal de 30 min, Paulo revisa as novas e define enquadramento.
6. **Amanda protocola DER.** Após aprovação, no Meu INSS.
7. **Amanda monitora.** Acompanha PAT/Meu INSS quinzenalmente. Atualiza body.
8. **Resultado.** Concedido vai para 💵 Pagamentos. Indeferido vai para 🖥 Conselho de Recursos com escalação para Paulo.

## Fluxo de redundância (André ou Ingrid substitui Amanda)

**André pode substituir Amanda em.** Onboarding documental, cumprimento de exigência, monitoramento PAT, conferência HISCRE, geração de GPS. Já demonstra competência (mediana de 15 dias de posse, indica que pega rápido).

**Ingrid pode substituir Amanda em.** Digitalização, cadastro inicial no sistema, contato preventivo de aniversário, confirmação de comparecimento (perícia/audiência D-7, D-3, D-1).

**Ingrid NÃO pode substituir.** Análise de CNIS, cumprimento de exigência (juízo sobre completude), redação técnica.

## Treinamento

Para garantir a redundância, sessões periódicas:

**André semanal, 30 min.** Acompanhamento de fluxos do INSS (PAT, Meu INSS, INFBEN). Revisão de tarefas que ele assumiu na semana.

**Ingrid quinzenal, 30 min.** Padronização de cadastro, digitalização, modelo de mensagens de aniversário e confirmação.

**Amanda mensal com Paulo, 1 hora.** Revisão de exceções, calibração de quando escalar.

## Documentação por checklist

Para cada processo da Amanda, deve haver checklist do To Do nas tarefas-modelo:

```
[ ] Conferir CTPS legível e completa
[ ] Conferir CNIS atualizado
[ ] Conferir comprovante de endereço (até 90 dias)
[ ] Conferir RG vigente
[ ] Validar telefone do cliente
[ ] Validar e-mail do cliente
[ ] Confirmar acordo de honorários por escrito
[ ] Anotar forma preferida de contato
```

## Diagnóstico atual

A auditoria identificou:
- Amanda é última autora de 100 tarefas abertas (8,1 % do backlog)
- Especializada em 🌻 INSS (27 % das entradas dela), seguida de 🙋 Escritório (17 %) e 🙏 Aposentadorias Futuras (15 %)
- Mediana de tempo de posse 73 dias (mesma que Paulo) - bom indicador
- Há 256 tarefas em que Amanda atuou junto com Marcos sem precisar de Paulo - prova de autonomia operacional já existente

Recomendação principal é formalizar mais o que já acontece informalmente, e construir gradualmente a redundância.

## Hipóteses-armadilha

**Amanda assume tarefa fora do quadro de delegação por iniciativa.** Risco de erro estratégico. Conduta recomendada, comunicar Paulo em até 24h via tag `(A) -> Paulo: ...` no body, para validação retroativa.

**Paulo assume tarefa do quadro de delegação por interferência.** Reduz autonomia. Recomenda-se evitar e treinar Amanda gradualmente em casos limítrofes.

**André assume tarefa avançada sem treinamento.** Risco de cumprimento errado de exigência ou indeferimento. Conduta, sempre confirmar com Amanda ou Paulo em caso de dúvida.

**Ingrid faz contato com cliente em conflito.** Tarefas de cobrança, distrato, retomada de caso indeferido NÃO devem ir para Ingrid (estagiária ensino médio). Sempre Amanda ou Paulo.

## Estratégia de descongestionamento

Meta operacional, reduzir a taxa de "Paulo último autor" de 45,6 % para 30 %.

Caminhos:
1. Triagem em massa das 169 tarefas abertas há mais de 180 dias com Paulo. Decidir em sessão Paulo+Amanda. Várias podem ir para Amanda ou para arquivo.
2. Política do "Paulo segura no máximo 24h". Toda tarefa que entra com Paulo é registrada com data de entrada e tem que ter próxima ação ou passar para outro em 24h.
3. Aumentar volume de Amanda em INSS administrativo simples. Skill `base-meu-inss-pat-gerid-fluxo` orienta os passos.
4. Aumentar volume de André em verificações sistemáticas e onboarding básico.

## Integração com outras skills do escritório

- `base-meu-inss-pat-gerid-fluxo` (sistemas que Amanda opera)
- `base-aposentadoria-futura-pipeline` (Amanda executa o D-60 e D-90)
- `base-honorarios-contratuais-cobranca` (Amanda monitora 💵 Pagamentos)
- `base-pericia-medica-federal-telepericia` (Amanda agenda e acompanha perícia)
- `base-cnis-acerto-indicadores` (Amanda faz auditoria CNIS)
- `ponte-workflow-crps` (recurso é Paulo, mas Amanda executa após decisão)

## Métrica de sucesso

- % de tarefas em que Paulo é último autor (meta < 30 %, hoje 45,6 %)
- Quantidade de tarefas que Amanda fecha sem precisar de Paulo (meta crescente)
- Quantidade de tarefas que André assume sob delegação (meta crescente)
- Tempo médio de resposta do escritório a cliente (meta < 48h em horário comercial)
- Quantidade de tarefas paradas por ausência de uma única pessoa (meta zero - prova de redundância)

## Link operacional

Microsoft To Do, listas 🌻 INSS, 🙋 Escritório, 🙏 Aposentadorias Futuras, 💵 Pagamentos.

Encontros semanais Amanda+André de 30 min, segunda 9h.
Encontros mensais Amanda+Paulo de 1 hora, primeira segunda do mês 14h.

## Transcrição de atendimento (Onda 125)

Atendimento gravado ou anotado de forma corrida vira anotação padronizada pela skill `transcricao-atendimento`, que entrega a linha datada no formato do escritório, a lista sugerida e os alertas disparados.

Regra que ela carrega e que vale para a equipe. A anotação NÃO é gravada automaticamente. O texto vem para conferência antes de ir ao To Do, porque entrada gravada não se apaga.

## MCPs da casa

Consulta obrigatória aos MCPs `normas`, `superiores`, `iurisprudencia`, `trf3` e `acervo` antes de analisar o caso, redigir ou citar norma, súmula, tema, enunciado ou acórdão nesta skill. O que o INSS exige e como o CRPS julga se leem sempre no `iurisprudencia`: a IN 128/2022 e o Livro pertinente das Normas Procedimentais em `norma_inss`, e a IN CRPS 1/2022 e o Regimento em `norma_inss_crps` e `regimento_inss_crps` (`base-legislacao-fontes-primarias`, seção "Norma do INSS e do CRPS, consulta obrigatória"). As decisões já proferidas sobre a mesma questão servem de controle da tese, com a indicação da corrente dominante, da divergente ou da ausência de julgado. O achado leva [NÃO CONFIRMADO] até a leitura na fonte oficial ou até a coincidência em dois MCPs. As ferramentas de cada MCP, a vedação de reaproveitamento do acervo e a forma de entrega no chat estão em `base-legislacao-fontes-primarias`, seções "MCPs da casa" e "Protocolo de pesquisa obrigatória nas MCPs".

## Três pilares

O texto que sai daqui demonstra cada afirmação com a prova ou a norma. Ele convence porque começa pela conclusão e pela providência, na linguagem de quem lê, conforme o `PADRAO-DE-ESCRITA.md` da `base-protocolo-operacional-escritorio`. A língua se confere pela `revisao-gramatical`.
