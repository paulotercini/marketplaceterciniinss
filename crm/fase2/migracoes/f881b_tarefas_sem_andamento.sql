-- F881 · tarefa do quadro nasce sem andamento e pode não ter data
alter table andamento_tarefas alter column andamento_id drop not null;
alter table andamento_tarefas alter column lembrar_em drop not null;
