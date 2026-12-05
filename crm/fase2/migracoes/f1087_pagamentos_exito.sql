-- F1087 · honorários de êxito: a natureza do lançamento passa a ser escolhida no formulário (Parcela ou Êxito).
-- Só acrescenta a coluna; nada se apaga. Nulo = lançamento antigo: o CRM continua inferindo (estimado / a calcular).
-- As políticas de pagamentos (RLS) valem por linha e já cobrem a coluna nova.
alter table public.pagamentos add column if not exists natureza text;
do $$ begin
  alter table public.pagamentos add constraint pagamentos_natureza_ck
    check (natureza is null or natureza in ('contrato', 'exito'));
exception when duplicate_object then null; end $$;
