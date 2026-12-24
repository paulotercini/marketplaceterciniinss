-- F1454 · felicitação de Natal ou Ano Novo: a resposta automática sai também na conversa assumida (nas demais mensagens segue como sugestão),
-- sem passar a conversa ao advogado nem avisar a equipe
do $m$
declare d text := pg_get_functiondef('public.zap_plantao_aplicar(uuid,text,text,text,boolean,text,text,text)'::regprocedure);
begin
  if position('felicitação' in d) > 0 then return; end if;
  if position('if c.atendente_id is not null and not zap_ia_segue(c.id)' in d) = 0
     or position('p_assunto = ''agradecimento''' in d) = 0 then
    raise exception 'F1454: zap_plantao_aplicar mudou; rever os pontos de troca';
  end if;
  d := replace(d, 'if c.atendente_id is not null and not zap_ia_segue(c.id)',
                  'if p_assunto is distinct from ''felicitação'' /* F1454 */ and c.atendente_id is not null and not zap_ia_segue(c.id)');
  d := replace(d, 'p_assunto = ''agradecimento''', 'p_assunto in (''agradecimento'', ''felicitação'')');
  execute d;
end $m$;
