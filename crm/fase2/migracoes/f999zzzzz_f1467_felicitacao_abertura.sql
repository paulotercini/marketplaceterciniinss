-- F1467 · a felicitação que abre conversa também espera os 3 minutos (o histórico do celular chega nesse intervalo, com o nome usado pela equipe).
-- Mesma função da F564; muda apenas o ramo da felicitação.
create or replace function public.zap_smb_para_ia(p_conversa uuid, p_msg uuid, p_setor text, p_nota text)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare m zap_mensagens;
begin perform public.exigir_colaborador_ativo(); -- F1291-guarda

  select * into m from zap_mensagens where id = p_msg;
  perform set_config('zap.via_funcao', '1', true);
  update zap_conversas set bot_passo = 'smb:ia', bot_erros = 0, bot_desde = now(), bot_ativo = false,
    setor = p_setor, setor_id = (select s.id from zap_setores s where s.nome = p_setor),
    plantao = coalesce(plantao, '{}'::jsonb) || '{"modo":"conversa"}'::jsonb,
    status = case when status = 'resolvida' then 'aberta' else status end
   where id = p_conversa;
  perform zap_nota_sistema(p_conversa, null, p_nota);
  if zap_so_felicitacao(p_msg) then
    update zap_mensagens set bot_ia = 'plantao:espera' where id = p_msg;
  elsif m.tipo = 'audio' and trim(coalesce(m.texto, '')) = '' then
    update zap_mensagens set bot_ia = 'plantao:agora' where id = p_msg;
  else
    perform zap_plantao_chamar(p_msg);
  end if;
end $function$;
