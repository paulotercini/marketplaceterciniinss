-- F1246 · + Honorários: quem recebeu o dinheiro no balcão e a forma do pagamento. Só acrescenta colunas; nada se apaga.
-- A conferência continua em pagamentos.conferencias (quem e quando). As políticas de pagamentos valem por linha.
alter table public.pagamentos add column if not exists recebido_por uuid;
alter table public.pagamentos add column if not exists forma text;
