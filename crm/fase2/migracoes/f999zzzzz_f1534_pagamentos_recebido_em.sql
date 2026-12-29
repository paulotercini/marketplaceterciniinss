-- F1534 · Lançar honorários: o dia em que o cliente pagou no balcão (pode ser anterior ao lançamento).
-- O Receber parte desse dia, e o pago_em (que alimenta os totais) recebe a data confirmada. Só acrescenta coluna.
alter table public.pagamentos add column if not exists recebido_em date;
