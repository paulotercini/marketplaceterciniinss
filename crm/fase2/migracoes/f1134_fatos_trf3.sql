-- F1134 · os fatos do verificador incluem a fila de julgamento do TRF3 (casos.trf3), que a IA já recebe
create or replace function public.zap_fatos_conversa(p_conversa uuid, p_ate timestamptz default now())
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('beneficio', coalesce(nullif(trim(k.beneficio), ''), k.titulo),
           'fase', k.fase, 'etapa', k.etapa,
           'fatos', (select coalesce(jsonb_agg(jsonb_build_object('em', a.em, 'origem', a.origem, 'texto', a.texto) order by a.em desc), '[]'::jsonb)
                    from (select a.criado_em em, a.origem, left(a.texto, 600) texto,
                                 row_number() over (partition by a.origem in ('app','todo','mcp','whatsapp') order by a.criado_em desc) n
                            from andamentos a where a.caso_id = k.id and not coalesce(a.excluir, false) and a.criado_em <= p_ate
                              and a.texto !~ '^\s*(✎|🔎|Etapa:|⇄)'
                          union all
                          select p_ate, 'trf3', format('Fila de julgamento no TRF3%s: %sº de %s, consulta de %s, previsão estimada %s',
                                   coalesce(' (' || (k.trf3->>'orgao') || ')', ''), k.trf3->>'ordem', coalesce(k.trf3->>'total', '?'),
                                   coalesce(k.trf3->>'consultado_em', '?'), coalesce(left(k.trf3->'projecao'->>'previsao', 7), '?')), 1
                           where k.trf3->>'ordem' is not null) a
                    where a.origem in ('app','todo','mcp','whatsapp') or a.n <= 40)) order by k.criado_em), '[]'::jsonb)
  from zap_conversas c join casos k on k.cliente_id = c.cliente_id
  where c.id = p_conversa and k.fase <> 'encerrado';
$$;
