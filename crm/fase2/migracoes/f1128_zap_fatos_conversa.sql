-- F1128 · fatos da conversa para o verificador da IA do WhatsApp: todas as anotações e os 40 andamentos oficiais
-- mais recentes de cada caso ativo do cliente, até p_ate (a simulação lê o que existia na data da resposta)
create or replace function public.zap_fatos_conversa(p_conversa uuid, p_ate timestamptz default now())
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('beneficio', coalesce(nullif(trim(k.beneficio), ''), k.titulo),
           'fase', k.fase, 'etapa', k.etapa,
           'fatos', (select coalesce(jsonb_agg(jsonb_build_object('em', a.criado_em, 'origem', a.origem, 'texto', left(a.texto, 600))
                      order by a.criado_em desc), '[]'::jsonb)
                    from (select a.*, row_number() over (partition by a.origem in ('app','todo','mcp','whatsapp') order by a.criado_em desc) n
                            from andamentos a where a.caso_id = k.id and not coalesce(a.excluir, false) and a.criado_em <= p_ate
                              and a.texto !~ '^\s*(✎|🔎|Etapa:|⇄)') a
                    where a.origem in ('app','todo','mcp','whatsapp') or a.n <= 40)) order by k.criado_em), '[]'::jsonb)
  from zap_conversas c join casos k on k.cliente_id = c.cliente_id
  where c.id = p_conversa and k.fase <> 'encerrado';
$$;
revoke all on function public.zap_fatos_conversa(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.zap_fatos_conversa(uuid, timestamptz) to service_role;
