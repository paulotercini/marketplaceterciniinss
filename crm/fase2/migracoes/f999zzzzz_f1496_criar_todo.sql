-- F1496 (26.12.2026, decisão do Paulo no card "Aprovar tela e correções"): o botão Criar no To Do da tela
-- "Casos sem tarefa no To Do" grava o pedido aqui ({lista, por, em}); o escrever_todo.py cria a tarefa e limpa o campo.
alter table public.casos add column if not exists criar_todo jsonb;
