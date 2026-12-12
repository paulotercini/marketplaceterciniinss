-- F1204 · a IA do WhatsApp dizia "vai verificar" sobre assunto já resolvido (semana de 05 a 11.12.2026):
-- (1) zap_plantao_pegar passa a mandar o histórico do escritório anterior ao último atendimento encerrado (30 dias, 12 mensagens);
-- (2) zap_andamento_pegar traz até 40 registros por caso, para que as anotações não disputem as 12 vagas dos portais.
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.zap_plantao_pegar(uuid)'::regprocedure);
  if position('''historico''' in d) = 0 then
    n := replace(d, '''sessao'', c.ia_sessao,', '''sessao'', c.ia_sessao,
    ''historico'', (select coalesce(jsonb_agg(jsonb_build_object(''texto'', left(h.texto, 400), ''momento'', h.momento) order by h.momento), ''[]''::jsonb)
                    from (select texto, momento from zap_mensagens where conversa_id = c.id and direcao = ''saida''
                            and coalesce(trim(texto), '''') <> '''' and momento > now() - interval ''30 days''
                            and momento <= coalesce((select max(a.encerrado_em) from zap_atendimentos a
                                                     where a.conversa_id = c.id and a.encerrado_em < m.momento), ''-infinity'')
                          order by momento desc limit 12) h),');
    if n = d then raise exception 'F1204: trecho de zap_plantao_pegar não encontrado'; end if;
    execute n;
  end if;
  d := pg_get_functiondef('public.zap_andamento_pegar(uuid)'::regprocedure);
  n := replace(d, 'order by a.criado_em desc limit 12) a)', 'order by a.criado_em desc limit 40) a)');
  if n <> d then execute n; end if;
end $$;
