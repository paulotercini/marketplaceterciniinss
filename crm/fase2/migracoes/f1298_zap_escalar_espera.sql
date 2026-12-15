-- F1298 · auditoria W2 (ZAP-04, ZAP-16): cliente aguardando sem resposta humana sobe ao gestor do WhatsApp e ao administrador.
-- Nível 1: 2 h no expediente (passagem à equipe sem retorno). Nível 2: 48 h. Uma menção por nível e por mensagem do cliente;
-- a marca fica em zap_conversas.plantao (escalado_n, escalado_de) e reinicia quando o cliente escreve de novo.
create or replace function public.zap_alerta_escalar(p_agora timestamptz default now())
returns integer language plpgsql security definer set search_path to 'public' as $$
declare c record; v_n int; v_txt text; n int := 0;
begin
  if coalesce((select valor from config_app where chave = 'zap_alerta_ligado'), 'sim') <> 'sim'
     or not push_no_expediente(p_agora) then return 0; end if;
  for c in
    select z.* from zap_conversas z
     where z.status = 'aberta' and not coalesce(z.automatica, false)
       and not zap_despedida(coalesce(substring(z.ultimo_texto from '^\[(\w+)\]$'), 'texto'), z.ultimo_texto)
       and z.ultima_entrada_em is not null
       and z.ultima_entrada_em > coalesce(z.ultima_resposta_em, '-infinity')
       and z.ultima_entrada_em <= p_agora - interval '2 hours'
       and not exists (select 1 from clientes cl where cl.id = z.cliente_id and cl.campos ? 'contato')
  loop
    v_n := case when c.ultima_entrada_em <= p_agora - interval '48 hours' then 2 else 1 end;
    continue when c.plantao->>'escalado_de' = c.ultima_entrada_em::text
              and coalesce((c.plantao->>'escalado_n')::int, 0) >= v_n;
    v_txt := 'Cliente aguardando resposta há mais de ' || case v_n when 2 then '48 horas' else '2 horas' end || '. Confira a conversa.';
    insert into mencoes (para_id, conversa_id, cliente_id, texto)
    select k.id, c.id, c.cliente_id, v_txt from colaboradores k where k.ativo and (k.gestor_zap or k.papel = 'admin');
    update zap_conversas set plantao = coalesce(plantao, '{}'::jsonb)
           || jsonb_build_object('escalado_n', v_n, 'escalado_de', c.ultima_entrada_em::text)
     where id = c.id;
    n := n + 1;
  end loop;
  return n;
end $$;
-- o acúmulo anterior (mais de 48 h) fica no filtro "Sem resposta 24 h" da lista, sem uma menção por conversa de uma vez
update zap_conversas set plantao = coalesce(plantao, '{}'::jsonb)
       || jsonb_build_object('escalado_n', 2, 'escalado_de', ultima_entrada_em::text)
 where status = 'aberta' and ultima_entrada_em <= now() - interval '48 hours'
   and ultima_entrada_em > coalesce(ultima_resposta_em, '-infinity')
   and coalesce(plantao->>'escalado_de', '') <> ultima_entrada_em::text;
revoke execute on function public.zap_alerta_escalar(timestamptz) from public, anon, authenticated;
select cron.schedule('zap-alerta-escalar', '*/15 * * * *', 'select public.zap_alerta_escalar()')
 where not exists (select 1 from cron.job where jobname = 'zap-alerta-escalar');
