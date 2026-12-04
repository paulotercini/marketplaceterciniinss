-- F1064 (testes de 04.12.2026): 49 chamadas simultâneas à zap_assistente estouraram o limite de concorrência da
-- API (17 erros 429). A rotina passa a correr em lotes de 6, a cada 5 minutos, das 05:00 às 06:55 de Brasília
-- (até 144 clientes por dia); cada caso é tentado uma vez por dia, inclusive quando a resposta é "nada a retomar".
create table if not exists public.zap_iniciativa_tentativas (
  chave   text primary key,
  caso_id uuid,
  em      timestamptz not null default now()
);
alter table public.zap_iniciativa_tentativas enable row level security;
drop policy if exists zap_iniciativa_tentativas_ativo on public.zap_iniciativa_tentativas;
create policy zap_iniciativa_tentativas_ativo on public.zap_iniciativa_tentativas for select to authenticated
  using ((select sou_ativo()));
drop policy if exists so_colaborador_ativo on public.zap_iniciativa_tentativas;
create policy so_colaborador_ativo on public.zap_iniciativa_tentativas as restrictive for all to authenticated
  using ((select sou_ativo())) with check ((select sou_ativo()));
revoke all on public.zap_iniciativa_tentativas from anon;
grant select on public.zap_iniciativa_tentativas to authenticated;

create or replace function public.zap_iniciativa_vez(p_dia date default null, p_limite int default 6)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare v_dia date := coalesce(p_dia, (now() at time zone 'America/Sao_Paulo')::date); v_n int := 0; r record; v_chave text;
begin
  if coalesce((select valor from config_app where chave = 'zap_iniciativa_ligada'), 'nao') <> 'sim' then return 0; end if;
  -- cliente com telefone na ficha e sem conversa no CRM ganha a conversa (vazia) para receber a sugestão
  for r in select distinct cl.telefone from casos k join clientes cl on cl.id = k.cliente_id
           where k.prazo = v_dia and k.encerrado_em is null and k.excluido is null
             and length(coalesce(fone_chave(cl.telefone), '')) >= 8
             and not exists (select 1 from zap_conversas z where z.cliente_id = k.cliente_id) loop
    begin perform zap_abrir(r.telefone, null); exception when others then null; end;
  end loop;
  -- um caso por cliente (o de criação mais recente), uma tentativa por dia
  for r in select * from (select distinct on (k.cliente_id) k.id from casos k
             where k.prazo = v_dia and k.encerrado_em is null and k.excluido is null
               and exists (select 1 from zap_conversas z where z.cliente_id = k.cliente_id)
             order by k.cliente_id, k.criado_em desc) c
           where not exists (select 1 from zap_iniciativa_tentativas t where t.chave = 'iniciativa:' || c.id || ':' || v_dia)
             and not exists (select 1 from sugestoes_rotina s where s.chave = 'iniciativa:' || c.id || ':' || v_dia)
           limit p_limite loop
    v_chave := 'iniciativa:' || r.id || ':' || v_dia;
    begin
      insert into zap_iniciativa_tentativas (chave, caso_id) values (v_chave, r.id) on conflict do nothing;
      perform net.http_post(url := (select valor from config_app where chave = 'zap_assistente_url'),
                            body := jsonb_build_object('acao', 'iniciativa', 'caso_id', r.id, 'dia', v_dia),
                            headers := zap_fn_cabecalho(), timeout_milliseconds := 150000);
      v_n := v_n + 1;
    exception when others then null;
    end;
  end loop;
  delete from zap_iniciativa_tentativas where em < now() - interval '60 days';
  return v_n;
end $$;
revoke execute on function public.zap_iniciativa_vez(date, int) from public, anon, authenticated;

do $$ begin
  perform cron.unschedule('zap-iniciativa') where exists (select 1 from cron.job where jobname = 'zap-iniciativa');
  perform cron.schedule('zap-iniciativa', '*/5 8-9 * * *', 'select public.zap_iniciativa_vez()');  -- 05:00 a 06:55 de Brasília
end $$;
