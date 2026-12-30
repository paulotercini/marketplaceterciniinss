-- F1602 · as divergências já gravadas que eram apenas grafia (letra do tipo, nome repetido, SIM por S, norma já escrita na técnica) saem.
-- As duas leituras permanecem guardadas; sem divergência restante, o PPP fica conferido, como na comparação nova (comparar, em ppp_transcricao)
with d as (
  select t.id, e.d, e.ord, split_part(e.d->>'k', '.', 3) c, coalesce(p.p->'tecnica'->>'valor', '') tec, t.divergencias,
         coalesce(p.p->split_part(e.d->>'k', '.', 3)->>'valor', '') a, coalesce(e.d->>'b', '') b
    from public.ppp_transcricoes t cross join lateral jsonb_array_elements(t.divergencias) with ordinality e(d, ord)
    left join lateral (select t.dados->'periodos'->(substring(e.d->>'k' from '^periodos\.(\d+)\.')::int) p) p on true
   where t.segunda is not null and t.estado = 'a conferir'),
s as (select d.*, regexp_replace(a, '^(NA|[FQBEMA])\s*[-–]\s*', '') sa, regexp_replace(b, '^(NA|[FQBEMA])\s*[-–]\s*', '') sb from d),
n as (select s.*,
    regexp_replace(regexp_replace(translate(lower(sa), 'áàâãéêíóôõúç', 'aaaaeeiooouc'), '\m(\w+)(\W+\1\M)+', '\1', 'g'), '[^a-z0-9]', '', 'g') na,
    regexp_replace(regexp_replace(translate(lower(sb), 'áàâãéêíóôõúç', 'aaaaeeiooouc'), '\m(\w+)(\W+\1\M)+', '\1', 'g'), '[^a-z0-9]', '', 'g') nb,
    ' ' || btrim(regexp_replace(lower(a), '\W+', ' ', 'g')) || ' ' wa, ' ' || btrim(regexp_replace(lower(b), '\W+', ' ', 'g')) || ' ' wb,
    (select string_agg(distinct regexp_replace(m[1], '\W*0*(?=\d)', ''), ',') from regexp_matches(lower(tec || ' ' || a), '\m((?:nr|nho)(?:\W*\d+)?)', 'g') m) ta,
    (select string_agg(distinct regexp_replace(m[1], '\W*0*(?=\d)', ''), ',') from regexp_matches(lower(tec || ' ' || b), '\m((?:nr|nho)(?:\W*\d+)?)', 'g') m) tb
  from s),
f as (select id, d, ord, case
    when c = 'agente' then na = nb or (substring(sa from '^\d\d\.\d\d\.\d{3}') = substring(sb from '^\d\d\.\d\d\.\d{3}') and nb <> '' and (starts_with(na, nb) or starts_with(nb, na)))
    when c in ('epi_eficaz', 'epc_eficaz') then a ~* '^\s*(s|sim|n|n[aã]o)\s*$' and b ~* '^\s*(s|sim|n|n[aã]o)\s*$' and lower(left(btrim(a), 1)) = lower(left(btrim(b), 1))
    when c = 'norma' then ta is not null and ta = tb and (wa = '  ' or wb = '  ' or strpos(wa, wb) > 0 or strpos(wb, wa) > 0)
      and not divergencias @> jsonb_build_array(jsonb_build_object('k', replace(d->>'k', '.norma', '.tecnica')))
    else false end falsa from n),
r as (select id, coalesce(jsonb_agg(d order by ord) filter (where falsa is not true), '[]'::jsonb) resta from f group by id having bool_or(falsa))
update public.ppp_transcricoes t set divergencias = r.resta,
    estado = case when r.resta = '[]'::jsonb and t.conferencia = '{}'::jsonb then 'conferido' else t.estado end,
    conferido_em = case when r.resta = '[]'::jsonb and t.conferencia = '{}'::jsonb then now() else t.conferido_em end,
    texto = case when r.resta = '[]'::jsonb and t.conferencia = '{}'::jsonb then replace(t.texto, '(transcrito pela IA, a conferir)', '(transcrito pela IA, conferido)') else t.texto end
  from r where r.id = t.id;
-- a letra do tipo escondia do dossiê o código do agente e a ausência de agente nocivo
update public.ppp_transcricoes set texto = regexp_replace(regexp_replace(regexp_replace(texto,
    '[A-Z]+ 00\.00\.000 - (?:NA|[FQBEMA]) - (?:\d\d\.\d\d\.\d{3} - )?(?=Aus[êe]ncia)', 'Sem agente nocivo - ', 'g'),
    '([A-Z]+) 00\.00\.000 - (?:NA|[FQBEMA]) - (\d\d\.\d\d\.\d{3}) - ', '\1 \2 - ', 'g'),
    '([A-Z]+ 00\.00\.000 - )(?:NA|[FQBEMA]) - ', '\1', 'g')
 where texto ~ ' 00\.00\.000 - (NA|[FQBEMA]) - ';
