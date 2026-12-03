-- F1022 · exclusão lógica do caso: {em, quem}; o cliente usa clientes.campos.excluido. Nada se apaga.
alter table public.casos add column if not exists excluido jsonb;
