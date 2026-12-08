-- F1150 · "Obrigada" depois do agendamento confirmado ficava sem resposta e virava sugestão (Paulo, 08.12.2026):
-- o agradecimento vai ao zap_plantao, que responde sozinho com a cortesia (respostaCortesia) e silencia depois dela.
do $$
declare d text; n text;
begin
  if to_regproc('public.zap_smb_bot') is null then return; end if;
  d := pg_get_functiondef('public.zap_smb_bot'::regproc);
  if d like '%F1150%' then return; end if;
  n := replace(d,
    'update zap_mensagens set bot_ia = ''conf:agradeceu'' where id = m.id;
        return;',
    'perform zap_smb_para_ia(c.id, m.id, ''Atendimento'', ''Agradecimento: a IA responde a cortesia.''); /* F1150 */
        return;');
  if n = d then raise warning 'F1150: zap_smb_bot sem o trecho esperado'; return; end if;
  execute n;
end $$;
