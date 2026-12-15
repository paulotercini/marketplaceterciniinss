-- F1322 · pedido do Paulo (15.12.2026): "Bom dia, Dr. Paulo? Obrigado, estou aguardando", logo depois da resposta da equipe,
-- é agradecimento e não cobrança: o amparo (F599/F623) não envia "Recebemos a sua mensagem" e nada pede resposta.
-- O cumprimento inicial com o nome ("bom dia, dr. Fulano") sai antes da análise; com agradecimento, o "?" do cumprimento
-- não conta como pergunta; "estou aguardando", "fico no aguardo" e afins entram no rol de palavras de cortesia.
create or replace function public.zap_conf_agradece(p_tipo text, p_texto text)
returns boolean language plpgsql immutable as $$
declare t text;
begin
  if p_tipo = 'figurinha' then return true; end if;
  if p_tipo <> 'texto' then return false; end if;
  t := lower(trim(coalesce(p_texto, '')));
  -- F1322 · cumprimento de abertura, com tratamento e um nome, não pesa na análise
  if t ~ '(obrigad|agrade[cç]|grat[oa])' then
    t := regexp_replace(t, '^(bom dia|boa tarde|boa noite|oi|ol[aá])[\s,!.?]*((dr|dra|doutor|doutora)\.?\s+[[:alpha:]áàâãéêíóôõúç]+)?[\s,!.?]*', '');
    if t !~ '\m(quando|qual|quais|quanto|como|onde|porque|por que|tem|h[aá]|j[aá] saiu|saiu)\M' then t := replace(t, '?', ''); end if;
  end if;
  t := trim(t);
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
  -- F1322 · "estou aguardando" sem agradecimento continua cobrança
  if t ~ '(aguard|esper)' and t !~ '(obrigad|agrade|grat)' then return false; end if;
  return not exists (select 1 from regexp_split_to_table(t, '\s+') w
    where w <> '' and w !~ '^(grat|agradec|obrigad|brigad)' and w not in ('ok','okay','obg','muito','valeu','vlw','beleza','blz',
      'combinado','certo','ta','tá','bom','está','esta','até','ate','lá','la','show','perfeito','isso','sim','amém','amem',
      'deus','abençoe','abencoe','graças','gracas','a','o','e','confirmado','entendi','entendido','doutor','doutora','dr','dra',
      'então','entao','tchau','dia','tarde','noite','boa','vou','estarei','eu','tudo','bem','ótimo','otimo','legal','joia','jóia',
      'tranquilo','abraço','abraços','abraco','abracos','agradeço','agradeco','de','nada','pela','pelo','atenção','atencao',
      'estou','to','tô','fico','sigo','aguardando','esperando','aguardo','no','fico','ficamos','estamos'));
end $$;
