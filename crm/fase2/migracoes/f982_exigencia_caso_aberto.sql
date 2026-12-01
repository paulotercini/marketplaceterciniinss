-- F982 (01.12.2026): a exigência do PAT presa em caso encerrado vai ao caso aberto do mesmo cliente com o mesmo
-- protocolo, quando esse caso não tem exigência própria. Idempotente: depois de movida, a origem fica sem exigência.
with par as (
  select distinct on (a.id) a.id as de, o.id as para, a.exigencia_prazo, a.exigencia_descricao
  from public.casos a
  join public.casos o on o.cliente_id = a.cliente_id and o.fase <> 'encerrado' and o.exigencia_prazo is null
  where a.fase = 'encerrado' and a.exigencia_prazo is not null
    and exists (select 1 from jsonb_array_elements_text(coalesce(o.protocolos, '[]'::jsonb)) x
                join jsonb_array_elements_text(coalesce(a.protocolos, '[]'::jsonb)) y
                  on regexp_replace(x, '\D', '', 'g') = regexp_replace(y, '\D', '', 'g')
                where regexp_replace(x, '\D', '', 'g') <> '')
  order by a.id, o.criado_em desc
), levada as (
  update public.casos c set exigencia_prazo = p.exigencia_prazo, exigencia_descricao = p.exigencia_descricao
  from par p where c.id = p.para and c.exigencia_prazo is null
  returning p.de
)
update public.casos c set exigencia_prazo = null, exigencia_descricao = null
from levada l where c.id = l.de;
