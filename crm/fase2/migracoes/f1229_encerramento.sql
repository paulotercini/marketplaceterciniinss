-- F1229 · dados do encerramento para a produção: motivo, instância, espécie e acompanhamento
alter table public.casos add column if not exists encerramento jsonb;
