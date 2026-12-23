-- F1401 · disparo do robô das coletas limitado a um a cada 10 minutos (queda do banco de 22/12/2026)
create or replace function public.coletas_disparo() returns trigger
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  v_tk text;
  v_ult timestamptz;
begin
  if coalesce((select c.valor from config_app c where c.chave = 'coletas_disparo'), 'nao') <> 'sim' then return null; end if;
  select c.valor into v_tk from config_app c where c.chave = 'gh_token';
  if coalesce(btrim(v_tk), '') = '' then return null; end if;
  -- F1401 · uma chamada a cada 10 minutos: em 22/12/2026 a rodada da extensão gravou 84 coletas em 15 min, o disparo
  -- por minuto abriu 12 robôs em fila, cada um carregando o CRM inteiro, e o banco (porte micro) parou às 20h31.
  -- Com o CRM do administrador aberto a coleta já entra na hora (F420); o cron de 10 min do crm-coletas.yml segue valendo.
  select c.valor::timestamptz into v_ult from config_app c where c.chave = 'coletas_disparo_em';
  if v_ult is not null and v_ult > now() - interval '10 minutes' then return null; end if;
  insert into config_app (chave, valor) values ('coletas_disparo_em', now()::text)
    on conflict (chave) do update set valor = excluded.valor;
  perform net.http_post(
    -- F590 · workflow_dispatch: o gh_token do botão "agora" só tem Actions, e o repository_dispatch pede Contents: write (403 calado)
    url := 'https://api.github.com/repos/paulotercini/marketplaceterciniinss/actions/workflows/crm-coletas.yml/dispatches',
    body := '{"ref":"main"}'::jsonb,
    headers := jsonb_build_object('Authorization', 'Bearer ' || btrim(v_tk),
      'Accept', 'application/vnd.github+json', 'User-Agent', 'crm-coletas', 'Content-Type', 'application/json'),
    timeout_milliseconds := 10000);
  return null;
exception when others then
  return null;  -- o aviso ao GitHub nunca impede a gravação da coleta; o cron continua valendo
end $$;
