-- F1258 (parte 2) · roda depois de f662, f678b, f838 e f999z_f1204, que redefinem o que se muda aqui (na ordem
-- alfabética do banco montado do zero, f1258_ viria antes deles e seria sobrescrita). Ver f1258_indicar_ia.sql.

-- origens: as do último check (f678b), as que o CRM e as funções gravam (mcp, zap_promessa) e a nova 'indicar';
-- o que já estiver gravado na tabela entra também, para o check nunca recusar linha existente
do $$
declare v text;
begin
  select string_agg(quote_literal(o), ',' order by o) into v from (
    select unnest(array['app','todo','dou','whatsapp','pat','crps','pje','esaj','eproc','zap_resumo','zap_promessa','mcp','indicar']) o
    union select distinct origem from public.andamentos where origem is not null) t;
  execute 'alter table public.andamentos drop constraint if exists andamentos_origem_check';
  execute format('alter table public.andamentos add constraint andamentos_origem_check check (origem = any (array[%s]))', v);
end $$;

-- a nota "Assistente virtual: respondeu e avisou" era falsa no F893 (nada saiu ao cliente)
do $$
declare d text; n text;
begin
  if to_regprocedure('public.zap_plantao_aplicar(uuid,text,text,text,boolean,text,text,text)') is null then
    raise notice 'F1258: zap_plantao_aplicar ainda não existe; a nota fica como está'; return;
  end if;
  d := pg_get_functiondef('public.zap_plantao_aplicar(uuid,text,text,text,boolean,text,text,text)'::regprocedure);
  if d like '%F1258%' then return; end if;
  n := replace(d, 'else ''respondeu'' end',
    'else case when coalesce(v_txt, '''') = '''' then ''não respondeu (aguarda Indicar à IA)'' else ''respondeu'' end end /* F1258 */');
  if n = d then raise exception 'F1258: zap_plantao_aplicar sem o trecho da nota'; end if;
  execute n;
end $$;

-- F838 + F1204 (40 registros) + F1258 (vigência e validade no JSON)
create or replace function public.zap_andamento_pegar(p_msg uuid)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare m zap_mensagens; c zap_conversas; cl clientes;
begin
  select * into m from zap_mensagens where id = p_msg;
  if not found then return null; end if;
  select * into c from zap_conversas where id = m.conversa_id;
  select * into cl from clientes where id = c.cliente_id;
  if cl.id is null then return null; end if;
  return jsonb_build_object(
    'conversa_id', c.id,
    'contato', coalesce(nullif(trim(c.contato_nome), ''), nullif(trim(c.nome_perfil), ''), ''),
    'relacao', nullif(trim(c.contato_relacao), ''),
    'cliente', cl.nome,
    'casos', (select coalesce(jsonb_agg(jsonb_build_object(
                 'beneficio', coalesce(nullif(trim(k.beneficio), ''), k.titulo), 'fase', k.fase, 'etapa', k.etapa,
                 'etapa_sugerida', k.trilha->'velha'->>'proposta', 'etapa_sugerida_desde', k.trilha->'velha'->>'data',
                 'trf3', case when k.fase in ('judicial', 'outro') and k.trf3->>'ordem' is not null then jsonb_build_object(
                           'ordem', k.trf3->'ordem', 'total', k.trf3->'total', 'orgao', k.trf3->>'orgao',
                           'consultado_em', k.trf3->>'consultado_em', 'previsao', k.trf3->'projecao'->>'previsao') end,
                 'andamentos', (select coalesce(jsonb_agg(jsonb_build_object('em', a.criado_em, 'origem', a.origem,
                                   'texto', left(a.texto, 400), 'vale_ate', a.vale_ate, 'validade', a.validade) order by a.criado_em desc), '[]'::jsonb)
                                  from (select * from andamentos a where a.caso_id = k.id and not coalesce(a.excluir, false)
                                           and a.texto !~ '^\s*(✎|🔎|Etapa:)' and andamento_vigente(a)
                                         order by a.criado_em desc limit 40) a),
                 'expedientes', (select coalesce(jsonb_agg(jsonb_build_object('grau', g.value->>'grau',
                                   'ato', e->>'ato', 'destinatario', e->>'destinatario', 'ciencia_em', e->>'ciencia_em',
                                   'prazo_dias', e->>'prazo_dias', 'limite', coalesce(e->>'limite', e->>'limite_txt'))
                                   order by coalesce(e->>'limite', e->>'limite_txt')), '[]'::jsonb)
                                  from jsonb_each(coalesce(k.ronda->'expedientes', '{}'::jsonb)) g,
                                       jsonb_array_elements(case when jsonb_typeof(g.value->'itens') = 'array' then g.value->'itens' else '[]'::jsonb end) e
                                  where not coalesce((e->>'fechado')::boolean, false))
               ) order by k.criado_em), '[]'::jsonb)
                from casos k where k.cliente_id = cl.id and k.fase <> 'encerrado' and not coalesce(k.pre_caso, false)),
    'mensagens', (select coalesce(jsonb_agg(jsonb_build_object('direcao', x.direcao, 'por_bot', x.por_bot,
                    'tipo', x.tipo, 'texto', x.texto, 'momento', x.momento) order by x.momento, x.seq), '[]'::jsonb)
                    from (select * from zap_mensagens where conversa_id = c.id and direcao in ('entrada', 'saida')
                            and momento <= m.momento order by momento desc, seq desc limit 20) x));
end $$;
revoke execute on function public.zap_andamento_pegar(uuid) from public, anon, authenticated;
grant execute on function public.zap_andamento_pegar(uuid) to service_role;

-- F1134 + F1258: o fato do Indicar é ANOTAÇÃO (nunca OFICIAL) e sai quando vence
create or replace function public.zap_fatos_conversa(p_conversa uuid, p_ate timestamptz default now())
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select coalesce(jsonb_agg(jsonb_build_object('beneficio', coalesce(nullif(trim(k.beneficio), ''), k.titulo),
           'fase', k.fase, 'etapa', k.etapa,
           'fatos', (select coalesce(jsonb_agg(jsonb_build_object('em', a.em, 'origem', a.origem, 'texto', a.texto) order by a.em desc), '[]'::jsonb)
                    from (select a.criado_em em, a.origem, left(a.texto, 600) texto,
                                 row_number() over (partition by a.origem in ('app','todo','mcp','whatsapp','indicar') order by a.criado_em desc) n
                            from andamentos a where a.caso_id = k.id and not coalesce(a.excluir, false) and a.criado_em <= p_ate
                              and a.texto !~ '^\s*(✎|🔎|Etapa:|⇄)' and andamento_vigente(a, p_ate)
                          union all
                          select p_ate, 'trf3', format('Fila de julgamento no TRF3%s: %sº de %s, consulta de %s, previsão estimada %s',
                                   coalesce(' (' || (k.trf3->>'orgao') || ')', ''), k.trf3->>'ordem', coalesce(k.trf3->>'total', '?'),
                                   coalesce(k.trf3->>'consultado_em', '?'), coalesce(left(k.trf3->'projecao'->>'previsao', 7), '?')), 1
                           where k.trf3->>'ordem' is not null) a
                    where a.origem in ('app','todo','mcp','whatsapp','indicar') or a.n <= 40)) order by k.criado_em), '[]'::jsonb)
  from zap_conversas c join casos k on k.cliente_id = c.cliente_id
  where c.id = p_conversa and k.fase <> 'encerrado';
$$;

