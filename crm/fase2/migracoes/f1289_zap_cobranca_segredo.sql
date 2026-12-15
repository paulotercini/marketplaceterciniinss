-- F1289 · W1/ZAP-01 (auditoria 14.12.2026): a cobrança passa a mandar o segredo ao zap_plantao,
-- que agora sempre o exige (a chamada sem ele é recusada com 401).
create or replace function public.zap_cobranca_vez() returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if coalesce((select valor from config_app where chave = 'zap_cobranca_ligada'), 'nao') <> 'sim'
     or not dia_util_escritorio((now() at time zone 'America/Sao_Paulo')::date) then return; end if;
  perform net.http_post(
    url := (select valor from config_app where chave = 'zap_plantao_url'),
    body := '{"cobranca":true}'::jsonb,
    headers := zap_fn_cabecalho(),
    timeout_milliseconds := 120000);
exception when others then null;
end $$;
revoke all on function public.zap_cobranca_vez() from public, anon, authenticated;
