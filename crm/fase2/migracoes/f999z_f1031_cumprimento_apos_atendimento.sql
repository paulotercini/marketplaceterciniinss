-- F1031 · "Boa tarde tudo bem" três dias depois do atendimento confirmado ficou sem resposta (03.12.2026):
-- a confirmação vencida ainda contava como contexto e o cumprimento era lido como agradecimento.
-- 1) cumprimento sozinho (bom dia, boa tarde, tudo bem) não é agradecimento;
-- 2) a confirmação só é contexto até o dia do atendimento;
-- 3) o agradecimento silencioso exige mensagem do escritório nas últimas 12 horas.
create or replace function public.zap_conf_agradece(p_tipo text, p_texto text)
 returns boolean language plpgsql immutable as $function$
declare t text;
begin
  if p_tipo = 'figurinha' then return true; end if;
  if p_tipo <> 'texto' then return false; end if;
  t := lower(trim(coalesce(p_texto, '')));
  if t = '' or length(t) > 40 or t like '%?%' then return false; end if;
  if regexp_replace(t, '[[:alnum:]]', '', 'g') = t then return true; end if;
  t := trim(regexp_replace(t, '[^[:alnum:][:space:]áàâãéêíóôõúç]', ' ', 'g'));
  if t ~ '(^|\s)(obrigad[oa]s?|grat[oa]s?|agrade[cç]o)$'
     and t !~ '(^|\s)(quer|precis|pod|poss|gostari|favor|remarc|desmarc|cancel|n[aã]o|ajud|mand|envi|lig)' then
    return true;
  end if;
  -- F1031 · só cumprimento abre conversa: vai a quem responde
  if not exists (select 1 from regexp_split_to_table(t, '\s+') w
    where w <> '' and w not in ('bom','boa','dia','tarde','noite','tudo','bem','e','a','o','oi','olá','ola','doutor','doutora','dr','dra')) then
    return false;
  end if;
  return not exists (select 1 from regexp_split_to_table(t, '\s+') w
    where w <> '' and w !~ '^(grat|agradec|obrigad|brigad)' and w not in ('ok','okay','obg','muito','valeu','vlw','beleza','blz',
      'combinado','certo','ta','tá','bom','está','esta','até','ate','lá','la','show','perfeito','isso','sim','amém','amem',
      'deus','abençoe','abencoe','graças','gracas','a','o','e','confirmado','entendi','entendido','doutor','doutora','dr','dra',
      'então','entao','tchau','dia','tarde','noite','boa','vou','estarei','eu','tudo','bem','ótimo','otimo','legal','joia','jóia',
      'tranquilo','abraço','abraços','abraco','abracos','agradeço','agradeco','de','nada','pela','pelo','atenção','atencao'));
end $function$;

do $$
declare d text; n text;
begin
  if to_regproc('public.zap_smb_bot') is null then return; end if;
  d := pg_get_functiondef('public.zap_smb_bot'::regproc);
  if d like '%F1031%' then return; end if;
  n := replace(d,
    'v_ctx := c.confirmacao->>''estado'' in (''aguardando'', ''confirmado'', ''remarcando'', ''sim'')',
    'v_ctx := (c.confirmacao->>''estado'' in (''aguardando'', ''confirmado'', ''remarcando'', ''sim'') /* F1031 */
      and coalesce((c.confirmacao->>''data'')::date >= (now() at time zone ''America/Sao_Paulo'')::date, true))');
  n := replace(n,
    'if zap_conf_agradece(m.tipo, m.texto) then',
    'if zap_conf_agradece(m.tipo, m.texto) and exists (select 1 from zap_mensagens where conversa_id = c.id and por_bot
           and direcao = ''saida'' and criado_em > now() - interval ''12 hours'') then');
  if n = d or n not like '%12 hours%' or n not like '%F1031%' then raise warning 'F1031: zap_smb_bot sem os trechos esperados'; return; end if;
  execute n;
end $$;
