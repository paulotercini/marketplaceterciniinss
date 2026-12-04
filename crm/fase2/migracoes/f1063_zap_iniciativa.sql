-- F1063d (pedido do Paulo de 04.12.2026): às 05:00 de Brasília, todo dia, a mensagem de iniciativa nasce pronta
-- para cada cliente com retorno do To Do (casos.prazo) no dia e telefone na ficha (a conversa é aberta se faltar). A Edge Function
-- zap_assistente (acao "iniciativa", esforço médio) lê as anotações, os andamentos e os honorários vencidos e
-- devolve "nada a retomar" quando o retorno é ato interno (recurso, petição); senão grava por rotina_sugerir,
-- que põe o texto em zap_conversas.sugestao_ia (modo iniciativa) quando o campo está livre. Nada é enviado.
insert into public.config_app (chave, valor) values
  ('zap_assistente_url', 'https://bhdyatqaebpzufridwkh.supabase.co/functions/v1/zap_assistente')
on conflict (chave) do nothing;

create or replace function public.zap_iniciativa_vez(p_dia date default null, p_limite int default 80)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare v_dia date := coalesce(p_dia, (now() at time zone 'America/Sao_Paulo')::date); v_n int := 0; r record;
begin
  if coalesce((select valor from config_app where chave = 'zap_iniciativa_ligada'), 'nao') <> 'sim' then return 0; end if;
  -- cliente com telefone na ficha e sem conversa no CRM ganha a conversa (vazia) para receber a sugestão
  for r in select distinct cl.telefone from casos k join clientes cl on cl.id = k.cliente_id
           where k.prazo = v_dia and k.encerrado_em is null and k.excluido is null and coalesce(k.pre_caso, false) = false
             and length(coalesce(fone_chave(cl.telefone), '')) >= 8
             and not exists (select 1 from zap_conversas z where z.cliente_id = k.cliente_id) loop
    begin perform zap_abrir(r.telefone, null); exception when others then null; end;
  end loop;
  -- um caso por cliente (o de criação mais recente); quem já tem a sugestão do dia não é chamado de novo
  for r in select distinct on (k.cliente_id) k.id from casos k
           where k.prazo = v_dia and k.encerrado_em is null and k.excluido is null and coalesce(k.pre_caso, false) = false
             and exists (select 1 from zap_conversas z where z.cliente_id = k.cliente_id)
             and not exists (select 1 from sugestoes_rotina s where s.chave = 'iniciativa:' || k.id || ':' || v_dia)
           order by k.cliente_id, k.criado_em desc
           limit p_limite loop
    begin
      perform net.http_post(url := (select valor from config_app where chave = 'zap_assistente_url'),
                            body := jsonb_build_object('acao', 'iniciativa', 'caso_id', r.id, 'dia', v_dia),
                            headers := zap_fn_cabecalho(), timeout_milliseconds := 150000);
      v_n := v_n + 1;
    exception when others then null;
    end;
  end loop;
  return v_n;
end $$;
revoke execute on function public.zap_iniciativa_vez(date, int) from public, anon, authenticated;

do $$ begin
  perform cron.unschedule('zap-iniciativa') where exists (select 1 from cron.job where jobname = 'zap-iniciativa');
  perform cron.schedule('zap-iniciativa', '0 8 * * *', 'select public.zap_iniciativa_vez()');  -- 05:00 de Brasília
end $$;
