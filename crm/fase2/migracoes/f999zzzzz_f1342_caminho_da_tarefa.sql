-- F1342 · o caminho por onde a tarefa nasceu (tarefa, escrever, rapida, whatsapp, passo, conector), para a contagem que decide
-- após 04/01/2027 a retirada do Atribuir a e do Próximo passo do Escrever. Nulo nas tarefas antigas e nas das rotinas.
alter table public.andamento_tarefas add column if not exists caminho text;
