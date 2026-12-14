-- F1277 (pedido do Paulo, 14.12.2026): toda confirmação do cliente grava "Confirmado" no Google.
-- A IA já confirma pela zap_confirmacao (Code.gs confirmar). Quando a agenda não é atualizada
-- (aviso "confirme à mão" ou resposta que precisou de alguém), a equipe confirma pelo botão
-- "Confirmar na agenda" do aviso: o CRM chama o Code.gs confirmar e esta função registra na conversa.
-- 'agenda' = 'ok' marca que o Google recebeu a confirmação.

create or replace function public.zap_conf_confirmado(p_conversa uuid, p_ok boolean, p_erro text)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare c zap_conversas;
begin
  select * into c from zap_conversas where id = p_conversa;
  if p_ok then
    update zap_conversas set confirmacao = confirmacao || jsonb_build_object('estado', 'confirmado', 'confirmado_em', now(), 'agenda', 'ok') where id = p_conversa;
    insert into zap_mensagens (conversa_id, direcao, por_bot, texto, status)
    select p_conversa, 'saida', true, zap_conf_preencher(valor, c.confirmacao), 'fila' from config_app where chave = 'zap_conf_sim' and trim(valor) <> '';
    perform zap_nota_sistema(p_conversa, null, '📅 O cliente confirmou o atendimento de ' || (c.confirmacao->>'rotulo') || ', e a agenda foi atualizada.');
  else
    perform zap_conf_avisar(p_conversa, '📅 O cliente confirmou o atendimento de ' || (c.confirmacao->>'rotulo') || ', mas a agenda não foi atualizada (' || left(coalesce(p_erro, ''), 120) || '): confirme à mão.');
  end if;
end $function$;

-- chamada pelo CRM depois que o Code.gs confirmou o evento; não manda mensagem ao cliente
create or replace function public.zap_conf_equipe_confirmou(p_conversa uuid, p_evento text)
 returns text language plpgsql security definer set search_path to 'public' as $function$
declare c zap_conversas; v_eu uuid := eu_colab();
begin
  if not sou_ativo() then raise exception 'sem permissão'; end if;
  select * into c from zap_conversas where id = p_conversa;
  if c.id is null or coalesce(c.confirmacao->>'evento', '') = '' then raise exception 'conversa sem confirmação'; end if;
  if c.confirmacao->>'evento' <> coalesce(p_evento, '') then raise exception 'a confirmação mudou: abra a conversa de novo'; end if;
  update zap_conversas set confirmacao = confirmacao || jsonb_build_object(
      'estado', 'confirmado', 'confirmado_em', coalesce(confirmacao->>'confirmado_em', now()::text), 'agenda', 'ok',
      'ler', false, 'reler', false, 'duvida', false, 'confirmado_por', v_eu)
   where id = p_conversa;
  perform zap_nota_sistema(p_conversa, v_eu, '📅 ' || zap_nome_colab(v_eu) || ' confirmou na agenda o atendimento de '
    || (c.confirmacao->>'rotulo') || '.');
  return 'ok';
end $function$;

revoke all on function public.zap_conf_equipe_confirmou(uuid, text) from public, anon;
grant execute on function public.zap_conf_equipe_confirmou(uuid, text) to authenticated, service_role;

-- confirmações que já atualizaram o Google antes desta marca
update zap_conversas z set confirmacao = confirmacao || jsonb_build_object('agenda', 'ok')
 where confirmacao->>'estado' = 'confirmado' and coalesce(confirmacao->>'agenda', '') <> 'ok'
   and exists (select 1 from zap_mensagens m where m.conversa_id = z.id and m.direcao = 'interna'
                 and m.texto like '%e a agenda foi atualizada.%'
                 and m.criado_em >= coalesce((z.confirmacao->>'enviada_em')::timestamptz, '-infinity'));
