-- F1198 · a cortesia ao agradecimento ("Por nada! ...") não avisa a equipe nem passa a conversa ao responsável
-- (conversa de 11.12.2026: "Obrigada" gerou menção à Dra. Amanda).
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.zap_plantao_aplicar'::regproc);
  if d like '%F1198%' then return; end if;
  n := replace(d,
    'if v_acao in (''lead'', ''conversa'') then return; end if;',
    'if v_acao in (''lead'', ''conversa'') or (v_acao = ''responder'' and p_assunto = ''agradecimento'') then return; end if; /* F1198 */');
  if n = d then raise exception 'F1198: zap_plantao_aplicar sem o trecho esperado'; end if;
  execute n;
end $$;
