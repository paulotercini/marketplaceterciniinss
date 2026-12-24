-- F1448 (24.12.2026): a IA do WhatsApp recebe o representante legal da ficha (nome e qualidade, sem o CPF).
-- Procurador não entra: o cliente é capaz e escreve por si. Rodar de novo não muda nada.
do $$
declare d text; n text;
begin
  select pg_get_functiondef('public.zap_plantao_pegar(uuid)'::regprocedure) into d;
  if d like '%''representante''%' then return; end if;
  n := replace(d, $q$'mesmo_telefone', v_mesmo, 'casos', coalesce(v_casos, '[]'::jsonb))$q$,
    $q$'mesmo_telefone', v_mesmo, 'casos', coalesce(v_casos, '[]'::jsonb),
                 'representante', case when nullif(trim(cl.campos->'representante'->>'nome'), '') is not null
                    and coalesce(cl.campos->'representante'->>'qualidade', '') !~* 'procurador'
                   then jsonb_build_object('nome', trim(cl.campos->'representante'->>'nome'),
                                           'qualidade', nullif(trim(cl.campos->'representante'->>'qualidade'), '')) end)$q$);
  if n = d then raise exception 'F1448: zap_plantao_pegar mudou; trecho do cliente não encontrado'; end if;
  execute n;
end $$;
